"""Buildings: every volume of the map, as many floors as it says there."""
import collections as C,numpy as np,shapely,zlib
from shapely.geometry import LineString,Point,Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from square.base import CX, CZ, H, L, SV, area, llp, log, name, polys, wide
from square.sources import FLOORS, FRONT, HIGH, MASS, PLOT

ROMAN=dict(I=1,V=5,X=10,L=50)
def roman(s):
    if not s or set(s)-set(ROMAN): return None
    v=[ROMAN[c] for c in s]; return sum(-a if a<b else a for a,b in zip(v,v[1:]+[0]))
order=sorted(range(len(MASS)),key=lambda i:MASS[i].area); T=STRtree(MASS); lab={}
hit=T.query(np.array([Point(p[:2]) for p in FLOORS],dtype=object),predicate='within')
for a,b in zip(*hit):
    if a not in lab or MASS[b].area<MASS[lab[a]].area: lab[a]=b
LB=C.defaultdict(list)
for a,b in lab.items(): LB[b].append(FLOORS[a][2])
OB=[(llp(r),r) for r in L('building') if not r.get('is_underground')]; OP=[(llp(r),r) for r in L('building_part') if not r.get('is_underground') and (r.get('min_height') or 0)<3]
def cad(r): n=r.get('num_floors'); h=r.get('height'); return n or (max(1,round((h-1.4)/3.2)) if h else None)
OV_=[(g,cad(r),r.get('class') or '',name(r)) for g,r in OP+OB if g.geom_type!='Point']; OT=STRtree([o[0] for o in OV_]); NP=len(OP)
def record(p):   # floors the land registry gives at a point, the finer part first
    c=sorted(OT.query(p,predicate='within')); return next((OV_[i][1] for i in c if OV_[i][1]),None),next((OV_[i][2] for i in c if OV_[i][2]),''),next((OV_[i][3] for i in c if OV_[i][3]),'')
PT=STRtree(PLOT); cell=[]
for i in range(len(MASS)):   # a smaller volume drawn inside a bigger one is cut out of it
    p=MASS[i]; ins=[MASS[j] for j in T.query(p,predicate='intersects') if j!=i and (MASS[j].area,j)<(p.area,i) and MASS[j].intersection(p).area>.5*MASS[j].area]
    q=p.difference(unary_union(ins)) if ins else p; l=LB[i]; r=max([roman(s) or 0 for s in l] or [0]); k='open' if not r and any(s in('Pi','Pe','J') for s in l) else 'n' if r else 'T' if 'T' in l else '?'
    for q in polys(q.buffer(0)):
        if q.area>.3: cell.append([q,k,r])
log('volumes',C.Counter(c[1] for c in cell))
byplot=C.defaultdict(list)
for c in cell:
    p=c[0].representative_point(); w=[i for i in PT.query(p,predicate='within')]; byplot[min(w,key=lambda i:PLOT[i].area) if w else None].append(c)
frontL=unary_union(FRONT) if FRONT else LineString(); shapely.prepare(frontL); frontU=frontL.buffer(.4); shapely.prepare(frontU)
def solve(cs):   # floors of the volumes that carry no number
    top=max([c[2] for c in cs]+[0]); reg=[record(c[0].representative_point()) for c in cs]
    if not top: top=max([r[0] or 0 for r in reg]+[0]) or (1 if sum(c[0].area for c in cs)<70 else 0)
    for c,r in zip(cs,reg):
        if c[1]=='T' or c[1]=='?' and c[0].area>45:
            n=r[0]; atfront=c[0].intersects(frontU)
            if n and top: n=min(n,top)
            if not n: n=max(1,top-1) if atfront or c[0].distance(frontL)<11 else 1
            elif atfront and n==top and c[1]=='T' and any(d[1]=='n' and d[2]==top and d[0].area>30 for d in cs): n=max(1,top-1)
            c[2]=n
    known=[c for c in cs if c[1]!='?' or c[2]]
    for c in cs:
        if c[1]=='?' and not c[2]:   # a stair head or a lift shaft on the roof
            nb=[(c[0].buffer(.1).intersection(d[0]).area,d[2]) for d in known if d is not c and d[1]!='open' and d[0].distance(c[0])<.1]
            c[2]=max(nb)[1] if nb else (record(c[0].representative_point())[0] or 1); c.append(1 if nb and 2<c[0].area<40 else 0)
units=[];uplot=[];bid={}; FIRST,STOREY=(SV or {}).get('storey',(5.2,3.7)); floors=lambda h:max(1,1+round((h-FIRST)/STOREY))   # of a house whose height was measured: the ground floor and those above it
HOME={}
def mint(p):
    c=p.centroid; k=zlib.crc32(f'{round(c.x+CX)}|{round(c.y+CZ)}'.encode())%9000000+1000
    while k in bid: k+=1
    bid[k]=p; return k
for pi,cs in byplot.items():
    groups=[cs] if pi is not None else [[c for c in cs if c[0].intersects(g)] for g in polys(unary_union([c[0].buffer(.05) for c in cs]))]
    for cs in groups:
        solve(cs)
        big=[c for c in cs if c[0].area>=(10 if c[1]=='open' else 14)]
        for c in cs:   # light wells and odd corners too small to be seen from the street go with the volume they touch most
            if c in big or not big: continue
            if len(c)>3 and c[3]:
                if c[0].area>=8: continue
                c[3]=0
            e=c[0].buffer(.1); nb=[(e.intersection(d[0]).area,d[2],d[1]) for d in big if d[0].distance(c[0])<.1]
            if nb: m=max(nb); c[2]=m[1]; c[1]='open' if m[2]=='open' else 'n'
        built=[c for c in cs if c[1]!='open']
        if not built: continue
        whole=unary_union([c[0] for c in built])
        if not whole.representative_point().within(wide) or whole.area<9: continue
        if whole.area<45 and max(c[2] for c in built)<=1 and pi is None: continue   # kiosks and sheds standing alone in the open
        b=mint(whole); kind=C.Counter(); 
        for c in built: kind[record(c[0].representative_point())[1]]+=c[0].area
        kind=kind.most_common(1)[0][0]; kind='pavilion' if pi is None and whole.area<400 and max(c[2] for c in built)<=1 else kind; lev=C.defaultdict(list)
        for c in built: lev[(c[2],len(c)>3 and c[3])].append(c[0])
        for (n,hut),g in sorted(lev.items()):
            u=unary_union([x.buffer(.04,join_style=2) for x in g]).buffer(-.04,join_style=2)
            for q in polys(u):
                q=Polygon(q.exterior,[x for x in q.interiors if Polygon(x).area>4]).simplify(.12)
                if q.area<1.5 or not q.is_valid: q=q.buffer(0)
                for q in polys(q):
                    if q.area>=1.5: units.append([q,H(n)+(2.5 if hut else 0),n,b,kind])
if SV:
    for b,plot,at,grp in HIGH:
        area_=sum(g.area for g,_ in grp); top=max(h for _,h in grp)
        if area_<9 or area_<45 and top<4.5 and not plot: continue
        HOME[b]=(at[0]-CX,at[1]-CZ); kind=C.Counter()
        for g,h in grp: kind[record(g.representative_point())[1]]+=g.area
        kind=kind.most_common(1)[0][0]; kind='pavilion' if not plot and area_<400 and top<5 else kind; lev=C.defaultdict(list)
        for g,h in grp: lev[round(h,1)].append(g)
        for h,g in sorted(lev.items()):
            for q in polys(unary_union([x.buffer(.04,join_style=2) for x in g]).buffer(-.04,join_style=2)):
                q=Polygon(q.exterior,[x for x in q.interiors if Polygon(x).area>4]).simplify(.12)
                for q in polys(q if q.is_valid else q.buffer(0)):
                    if q.area>=1.5: units.append([q,h,floors(h),b,kind])
inside=lambda g:g.representative_point().within(area)
units=[u for u in units if SV or inside(u[0])]; log('units',len(units),'houses',len({u[3] for u in units}),'floors',sorted(C.Counter(u[2] for u in units).items()))
UT=STRtree([u[0] for u in units]); BUILT=unary_union([u[0].buffer(.02,join_style=2) for u in units])
basil=next((llp(r) for r in L('building') if name(r).startswith('Basílica de la Sagrada')),Polygon()); basil=basil if basil.intersects(area) else Polygon()
if not basil.is_empty: units=[u for u in units if u[0].intersection(basil).area<.3*u[0].area]; UT=STRtree([u[0] for u in units]); BUILT=unary_union([u[0].buffer(.02,join_style=2) for u in units]+[basil])
for u in units:   # workshops and ticket booths round the temple are no shops either
    if u[2]<=1 and not basil.is_empty and u[0].distance(basil)<45 and u[0].area<400: u[4]='pavilion'
PRIV=unary_union([p.buffer(.03,join_style=2) for p in PLOT]+[BUILT]+[c[0].buffer(.03) for c in cell if c[1]=='open' and any(c[0].within(p) for p in [PLOT[i] for i in PT.query(c[0],predicate='intersects')])]); shapely.prepare(PRIV); shapely.prepare(BUILT)
