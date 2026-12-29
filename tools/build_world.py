"""Builds one 800 m square of the game's world, as four 400 m tiles, from the city's own 1:1000 map and inventories, with Overture for the roads.
usage: python build_world.py I J cut_dir mtm_dir heights.npz plan.json out_dir      (tools/build_all.sh does the whole city)
A survey.pkl in place of mtm_dir brings houses with measured heights and roadway as areas, already in the game's frame (cities/roma/tools/survey.py).
Space: metres, x east, z south, from Sepúlveda with Villarroel (tools/frame.py). Lengths are written in decimetres, from each tile's corner.
Every object has a footprint and must find a free place of its own kind (pavement, or roadway along the kerb): never on a crossing, in a
building, in a traffic lane or on top of something else. What finds none is left out. tools/audit.py checks the result."""
import os,sys,json,math,glob,re,zlib,pickle,collections as C,time
import numpy as np, shapely
from shapely.geometry import Polygon,LineString,Point,MultiLineString,box,shape
from shapely.ops import unary_union,polygonize,linemerge,substring
from shapely.strtree import STRtree
_lm=linemerge
def linemerge(g): return g if getattr(g,'is_empty',False) or getattr(g,'geom_type','')=='LineString' else _lm(g if not hasattr(g,'geom_type') else MultiLineString([l for l in parts(g,'LineString') if l.length>0]))   # one line needs no joining
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import fetch_mtm as M, frame as G0, heights
CI,CJ=int(sys.argv[1]),int(sys.argv[2]); OV=CITY=f'{sys.argv[3]}/{CI}_{CJ}'; MTM,HTS,PLAN,OUT=sys.argv[4:8]
SV=pickle.load(open(MTM,'rb')) if MTM.endswith('.pkl') else None; NAME=G0.CITY; CORE=400; R=CORE+130.; CX,CZ=CI*800+400,CJ*800+400   # the middle of the square; all is worked out round it, and handed over from the tiles' corners
t0=time.time(); log=lambda *a:print(f'{time.time()-t0:5.0f}s',*a,flush=True)
plan=json.load(open(PLAN)); MINE=[(i,j) for i,j in plan['tiles'] if i//2==CI and j//2==CJ]; LAND=shapely.transform(Polygon(plan['land']).buffer(35),lambda c:c-(CX,CZ)); RELIEF=heights.Ground(HTS); ground=lambda x,z:RELIEF(np.asarray(x)+CX,np.asarray(z)+CZ)
loc=lambda a:G0.loc(a)-(CX,CZ)
llp=lambda r:shapely.transform(G0.geom(r),lambda c:c-(CX,CZ))
def nearest(T,p,far):   # nothing near, nothing at all, or a line without length: no answer
    return T.query_nearest(p,max_distance=far) if T is not None and len(T.geometries) and math.isfinite(p.x+p.y) else []
area=box(-R,-R,R,R); wide=box(-R-40,-R-40,R+40,R+40)
rnd=lambda *k:((zlib.crc32(repr(k).encode())*2654435761>>7)%100003)/100003
dm=lambda v:int(round(v*10)); flat=lambda cs:[dm(v) for p in cs for v in p[:2]]
def parts(g,t):
    if g is None or g.is_empty: return []
    if g.geom_type==t: return [g]
    return [p for x in getattr(g,'geoms',[]) for p in parts(x,t)]
def firm(name):   # the odd outline touches itself: mend it and go on
    was=getattr(shapely.geometry.base.BaseGeometry,name)
    def f(a,b,*k,**kw):
        try: return was(a,b,*k,**kw)
        except shapely.errors.GEOSException: return was(shapely.set_precision(shapely.make_valid(a),.002),shapely.set_precision(shapely.make_valid(b),.002),*k,**kw)
    setattr(shapely.geometry.base.BaseGeometry,name,f)
for _n in('intersection','difference','union'): firm(_n)
polys=lambda g:parts(g,'Polygon'); lines=lambda g:parts(g,'LineString')
name=lambda r:(r.get('names') or {}).get('primary') or ''; tags=lambda r:dict(tuple(t) for t in (r.get('source_tags') or []))
_c={}
def L(n):
    if n not in _c: _c[n]=json.load(open(f'{OV}/{n}.json'))['rows'] if os.path.exists(f'{OV}/{n}.json') or not SV else []
    return _c[n]
Q=L
H=lambda n:4.6+(n-1)*3.2

# ---- the city's map: lines are cut at each tile's edge, areas are put together again across it
raw=C.defaultdict(list)
for f in glob.glob(MTM+'/*.json') if not SV else ():
    i,j=map(int,os.path.basename(f)[:-5].split('_')); b=(i*M.S,j*M.S,(i+1)*M.S,(j+1)*M.S)
    if not Polygon(loc([(b[0],b[1]),(b[2],b[1]),(b[2],b[3]),(b[0],b[3])])).intersects(wide): continue
    T=json.load(open(f)); bx=box(*b); inn=lambda p:b[0]<=p[0]<b[2] and b[1]<=p[1]<b[3]
    for k in('curb','front'):
        for g in T[k]:
            for r in g:
                if len(r)>1: raw[k]+=lines(LineString(r).intersection(bx.buffer(.03)))
    for k in('mass','plot','green'):
        for g in T[k]:
            r=[x for x in g if len(x)>2]
            if not r: continue
            q=Polygon(r[0]).buffer(0)
            for h in r[1:]: q=q.symmetric_difference(Polygon(h).buffer(0))
            for p in polys(q.intersection(bx)):
                if p.area>.2: raw[k].append(p)
    for k in('tree','lamp'): raw[k]+=[p for p in T[k] if inn(p)]
    for k in('floors','level'): raw[k]+=[p for p in T[k] if inn(p)]
def rejoin(P):   # pieces of one area that a tile edge has cut: they meet along the same stretch of it
    seam=C.defaultdict(list)
    for n,p in enumerate(P):
        x0,y0,x1,y1=p.bounds
        for ax,val in((0,x0),(0,x1),(1,y0),(1,y1)):
            if abs(val/M.S-round(val/M.S))*M.S>.02: continue
            s=round(val/M.S)*M.S; e=p.boundary.intersection(LineString([(s,y0-1),(s,y1+1)] if ax==0 else [(x0-1,s),(x1+1,s)]))
            for l in lines(linemerge(e) if e.geom_type=='MultiLineString' else e):
                bb=l.bounds
                if l.length>.05: seam[ax,s].append((round(bb[1-ax],1),round(bb[3-ax],1),n))
    par=list(range(len(P)))
    def root(a):
        while par[a]!=a: a=par[a]
        return a
    for l in seam.values():
        l.sort()
        for a,b in zip(l,l[1:]):
            if abs(a[0]-b[0])<.11 and abs(a[1]-b[1])<.11: par[root(a[2])]=root(b[2])
    G=C.defaultdict(list)
    for n in range(len(P)): G[root(n)].append(P[n])
    return [polys(unary_union([p.buffer(.01,join_style=2) for p in g]).buffer(-.01,join_style=2))[0] if len(g)>1 else g[0] for g in G.values() if g]
to=lambda g:shapely.transform(g,loc)
MASS,PLOT,GREEN=[[to(p) for p in rejoin(raw[k])] for k in('mass','plot','green')]; CURB,FRONT=[[to(p) for p in raw[k]] for k in('curb','front')]
near=lambda P,m=40:[p for p in P if p.intersects(box(-R-m,-R-m,R+m,R+m))]
MASS,PLOT,GREEN,CURB,FRONT=map(near,(MASS,PLOT,GREEN,CURB,FRONT))
pts=lambda k:[tuple(p) for p in loc([p[:2] for p in raw[k]])]
TREES=pts('tree'); LAMPS=list(dict.fromkeys((round(x,1),round(z,1)) for x,z in pts('lamp'))); FLOORS=[(*p,t[2]) for p,t in zip(loc([(p[0]+.45*len(p[2]),p[1]+.6) for p in raw['floors']]),raw['floors'])]; LEVELS=[(*p,t[2]) for p,t in zip(pts('level'),raw['level'])]
if SV:
    mv=lambda g:shapely.transform(g,lambda c:c-(CX,CZ)); mine=lambda P,m=40:[g for g in map(mv,P) if g.intersects(box(-R-m,-R-m,R+m,R+m))]; dots=lambda P:[(x-CX,z-CZ) for x,z in P if abs(x-CX)<R+40 and abs(z-CZ)<R+40]
    HIGH=[(b,p,c,l) for b,p,c,l in ((b,p,c,[(mv(g),h) for g,h in l]) for b,p,c,l in SV['houses'] if abs(c[0]-CX)<R+400 and abs(c[1]-CZ)<R+400) if any(g.intersects(wide) for g,_ in l)]; PLOT,GREEN=mine(SV['plot']),mine(SV['green']); TREES,LAMPS=dots(SV['tree']),dots(SV['lamp']); RIVER=mv(SV['river']).intersection(wide.buffer(60))
else: RIVER=Polygon()
shapely.prepare(RIVER)
log('map',len(MASS),'volumes',len(PLOT),'plots',len(CURB),'kerb lines',len(TREES),'trees',len(LAMPS),'lamps')

# ---- buildings: every volume of the map, as many floors as it says there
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

# ---- the ground: areas closed by kerbs and by houses; where a road runs, it is roadway
seg=[r for r in L('segment') if r.get('subtype')=='road']; DR=('primary','secondary','tertiary','residential','unclassified','trunk','motorway')
tun=lambda r:any('is_tunnel' in (f.get('values') or []) for f in r.get('road_flags') or [])
SEG=[(r,llp(r)) for r in seg]; SEG=[(r,g) for r,g in SEG if g.geom_type=='LineString' and g.intersects(wide)]
drive=[(r,g) for r,g in SEG if r.get('class') in DR and not tun(r)]; soft=[(r,g) for r,g in SEG if r.get('class') in('living_street','service','unknown') and not tun(r)]; cyc=[g for r,g in SEG if r.get('class')=='cycleway' and not tun(r)]
# promenades the city's map leaves without a kerb, traced from its aerial photograph (lat, lon)
WALKS=[[(41.4053862,2.1743677),(41.4053862,2.1744778),(41.4060116,2.1744707),(41.4060116,2.1743593)]]   # Avinguda de Gaudí, north end of the first stretch
WALKS=[] if SV else WALKS; WALKS=[Polygon([np.subtract(G0.ll(b,a),(CX,CZ)) for a,b in w]) for w in WALKS]; WALKS=[w for w in WALKS if w.intersects(area)]
GREEN_=GREEN; GREEN=[] if SV else GREEN
net=unary_union([shapely.set_precision(w.exterior,.01) for w in WALKS]+[shapely.set_precision(l,.01) for l in CURB]+[shapely.set_precision(l,.01) for g in GREEN for l in lines(g.boundary)]);   # a hedge's outline is often the only edge drawn for a median
ends=C.Counter(); LS=lines(linemerge(net) if net.geom_type!='LineString' else net)
for l in LS: ends[l.coords[0]]+=1; ends[l.coords[-1]]+=1
other=STRtree(LS); wall=PRIV.boundary; extra=[]
for p,c in ends.items():
    if c>1: continue
    P=Point(p); best=(1.6,None); q=wall.interpolate(wall.project(P)) if wall.distance(P)<1.6 else None
    if q is not None: best=(P.distance(q),q)
    for i in other.query(P.buffer(1.6),predicate='intersects'):
        l=LS[i]
        if p in(l.coords[0],l.coords[-1]) and l.length>3: continue
        q=l.interpolate(l.project(P)); d=P.distance(q)
        if 0<d<best[0]: best=(d,q)
    if best[1] is not None and best[0]>0: x,y=best[1].x-p[0],best[1].y-p[1]; k=1+.03/best[0]; extra.append(LineString([p,(p[0]+x*k,p[1]+y*k)]))
kerb=unary_union([net]+extra); faces=[f for f in polygonize(unary_union([kerb,wall,wide.boundary])) if not f.representative_point().within(PRIV)]
KL=lines(kerb); KLT=STRtree(KL); WL=lines(wall); WLT=STRtree(WL)
def along(f,P,T): n=T.query(f,predicate='intersects'); return f.boundary.intersection(unary_union([P[i] for i in n]).buffer(.05)).length if len(n) else 0
SEAT=[]
for r in Q('infraestructures-inventari-bancs'):
    try: q=Point(loc([(float(r['x_etrs89']),float(r['y_etrs89']))])[0])
    except Exception: continue
    if str(r['data_baixa']).startswith('9999') and wide.contains(q): SEAT.append(q)
SEATS=STRtree(SEAT)
def sat(f):   # benches stand on promenades, never on a roadway
    if any(w.contains(f.representative_point()) for w in WALKS): return True
    g=f.buffer(-.5); n=sum(g.contains(SEAT[i]) for i in SEATS.query(g)) if not g.is_empty else 0; return n>=2 and n>f.area/600
DT=STRtree([g for _,g in drive]); ST=STRtree([g for _,g in soft]); CT=STRtree(cyc) if cyc else None; road=[];rest=[]
for f in faces:
    kf=along(f,KL,KLT)/f.length; w=2*f.area/f.length
    d=sum(drive[i][1].intersection(f).length for i in DT.query(f,predicate='intersects')); s=sum(soft[i][1].intersection(f).length for i in ST.query(f,predicate='intersects')); c=sum(cyc[i].intersection(f).length for i in CT.query(f,predicate='intersects')) if CT else 0
    wl=along(f,WL,WLT)/f.length; need=max(2,.25*math.sqrt(f.area))
    (road if kf>.45 and wl<.35 and not sat(f) and (d>need or s>need*1.5 or c>need*2 and w<2.8 and wl<.02) else rest).append(f)
if SV: road,rest,GREEN=[p for p in mine(SV['road'])],[],GREEN_
RT=STRtree(road); add=[]
for f in rest:   # small gaps between pieces of roadway: a crossing over a bus lane, a corner the centre line misses
    if f.area>90 or not len(road): continue
    e=sum(f.boundary.intersection(road[i].buffer(.03)).length for i in RT.query(f.buffer(.1),predicate='intersects'))
    if e>.4*f.length and e<.9*f.length and len(road): add.append(f)
road+=add; ROAD=unary_union([f.buffer(.02,join_style=2) for f in road]).buffer(-.02,join_style=2).intersection(area); ROAD=unary_union([p for p in polys(ROAD)]) if ROAD.geom_type=='GeometryCollection' else ROAD; shapely.prepare(ROAD)
PAVE=area.difference(ROAD).difference(RIVER); PAVE=unary_union(polys(PAVE)) if PAVE.geom_type=='GeometryCollection' else PAVE; raised=[p for p in polys(PAVE.simplify(.05).intersection(LAND)) if p.area>.8]; RU=unary_union(raised); FREE=PAVE.difference(BUILT.buffer(.35)); shapely.prepare(FREE); shapely.prepare(RU)
log('ground: roadway',round(ROAD.area),'pavement',round(FREE.area),'faces',len(road),len(rest))

# ---- crossings: the pieces of roadway the map fences off with two lines across it
zeb=[];ZP=[];RT=STRtree(road)
for f in road:
    if f.area>260 or f.area<6 or not inside(f): continue
    inner=unary_union([f.boundary.intersection(road[i].buffer(.04)) for i in RT.query(f.buffer(.1),predicate='intersects') if road[i] is not f]); inn=[l for l in lines(linemerge(inner) if inner.geom_type=='MultiLineString' else inner) if l.length>2]
    if len(inn)<2: continue
    inn.sort(key=lambda l:-l.length); a,b=inn[:2]; da,db=[np.subtract(l.coords[-1],l.coords[0]) for l in(a,b)]
    if min(np.hypot(*da),np.hypot(*db))<.3: continue
    na,nb=da/np.hypot(*da),db/np.hypot(*db); gap=a.distance(b)
    if abs(na@nb)<.9 or not 1.8<gap<9: continue
    d=na if na@nb>0 else na; c=np.array(f.centroid.coords[0]); P=np.array(f.exterior.coords)-c; s=P@d; w=P@np.array([-d[1],d[0]]); ln=(s.max()-s.min()); wd=min(gap,w.max()-w.min())
    if ln<2.6: continue
    zeb.append([c-d*ln/2,c+d*ln/2,wd]); ZP.append(f)
if SV:   # the map does not know them, OpenStreetMap draws each as a line from kerb to kerb
    for g in mine(SV['walk'],0):
        for l in lines(LineString([g.coords[0],g.coords[-1]]).intersection(ROAD)):
            if not 2.6<l.length<26 or not inside(l): continue
            a,b=np.array(l.coords[0]),np.array(l.coords[-1])
            if any(z.distance(l)<2.5 for z in ZP): continue
            f=l.buffer(1.8,cap_style=2).intersection(ROAD); f=max(polys(f),key=lambda p:p.area,default=None)
            if f is not None and f.area>6: zeb.append([a,b,3.6]); ZP.append(f)
ZU=unary_union([z.buffer(.05) for z in ZP]) if ZP else Polygon(); shapely.prepare(ZU); log('crossings',len(zeb))

# ---- things that need a place of their own
class Taken:
    def __init__(s): s.g=C.defaultdict(list)
    def keys(s,p): x0,y0,x1,y1=p.bounds; return [(i,j) for i in range(int(x0//6),int(x1//6)+1) for j in range(int(y0//6),int(y1//6)+1)]
    def free(s,p): return not any(q.intersects(p) for k in s.keys(p) for q in s.g[k])
    def add(s,p):
        for k in s.keys(p): s.g[k].append(p)
DS=STRtree([g for _,g in drive]+[g for r,g in soft if r.get('class')=='living_street']); ONROAD=[]; used=Taken(); stat=C.Counter()
def rect(x,z,dx,dz,l,w): a,b,c,d=dx*l/2,dz*l/2,-dz*w/2,dx*w/2; return Polygon([(x-a-c,z-b-d),(x+a-c,z+b-d),(x+a+c,z+b+d),(x-a+c,z-b+d)])
RB=ROAD.boundary.difference(area.boundary.buffer(.5)); RING=[l for l in lines(linemerge(RB)) if l.length>1]; RGT=STRtree(RING)
def on(ring,s,sp=1.2):   # point, direction and the way into the roadway
    n=ring.length; closed=ring.is_ring; s=s%n if closed else min(max(s,0),n); g=lambda t:ring.interpolate(t%n if closed else min(max(t,0),n)); a,b,p=g(s-sp),g(s+sp),g(s); d=math.hypot(b.x-a.x,b.y-a.y) or 1; dx,dz=(b.x-a.x)/d,(b.y-a.y)/d; nx,nz=-dz,dx
    if not shapely.contains_xy(ROAD,p.x+nx*.25,p.y+nz*.25): nx,nz=-nx,-nz
    return p.x,p.y,dx,dz,nx,nz
def kerbat(x,z,far=14):
    P=Point(x,z); i=nearest(RGT,P,far)
    return (RING[i[0]],RING[i[0]].project(P),RING[i[0]].distance(P)) if len(i) else None
ZKEEP=ZU.buffer(1.2) if ZP else Polygon(); shapely.prepare(ZKEEP); ZCAR=ZU.buffer(2.6) if ZP else Polygon(); shapely.prepare(ZCAR)
def width(x,z,nx,nz,far=30):   # clear roadway from here
    r=LineString([(x+nx*.15,z+nz*.15),(x+nx*far,z+nz*far)]).intersection(ROAD); return max([l.length for l in lines(r) if Point(x+nx*.15,z+nz*.15).distance(l)<.1] or [0])
CYCB=unary_union([g.buffer(1.05) for g in cyc]) if cyc else Polygon(); shapely.prepare(CYCB)
ROADW=ROAD.buffer(.4); shapely.prepare(ROADW)
def settle(kind,x,z,l,w,side,shift=8,gap=.35,far=14,keep=None,across=0,lane=3.0,pad=.12):
    """finds the nearest free stretch of kerb for a footprint l along it by w deep; side +1 in the roadway, -1 on the pavement"""
    k=kerbat(x,z,far)
    if not k: stat[kind,'no kerb']+=1; return None
    ring,s,_=k; bad=keep or (ZCAR if side>0 else ZKEEP)
    for t in sorted(np.arange(-shift,shift+.1,.5),key=abs):
        px,pz,dx,dz,nx,nz=on(ring,s+t,min(1.5,l/2+.2)); o=(w/2+(.1 if side>0 else gap))*side; X,Z=px+nx*o,pz+nz*o; p=rect(X,Z,dx,dz,l,w)
        if side>0 and (not ROADW.contains(p) or width(px,pz,nx,nz)<w+lane or CYCB.intersects(p)): continue
        if side<0 and not FREE.contains(p): continue
        q=p.buffer(pad)
        if bad.intersects(p) or not used.free(q): continue
        used.add(p); stat[kind,'placed']+=1
        if side>0: ONROAD.append(p)
        return X,Z,dx,dz,nx,nz,ring,s+t
    stat[kind,'left out']+=1
BB=BUILT.boundary; BL=lines(BB) ; BLT=STRtree(BL)
def facade(x,z,far): 
    i=nearest(BLT,Point(x,z),far); return (lambda l:l.interpolate(l.project(Point(x,z))))(BL[i[0]]) if len(i) else None
yaw=lambda dx,dz:math.atan2(dz,dx)
def open_(kind,x,z,l,w,shift=9,clear=1.5):   # in streets and squares without kerbs: along the nearest house front, a passage away from it
    f=facade(x,z,40)
    if f is None: return None
    i=nearest(BLT,Point(x,z),40)[0]; b=BL[i]; s=b.project(f); a,c=b.interpolate(max(0,s-1.5)),b.interpolate(min(b.length,s+1.5)); d=math.hypot(c.x-a.x,c.y-a.y) or 1; dx,dz=(c.x-a.x)/d,(c.y-a.y)/d; nx,nz=-dz,dx
    if (x-f.x)*nx+(z-f.y)*nz<0: nx,nz=-nx,-nz
    for t in sorted(((abs(p)+abs(q),p,q) for p in np.arange(-shift,shift+.1,1) for q in np.arange(-3,3.1,1))):
        X,Z=x+dx*t[1]+nx*t[2],z+dz*t[1]+nz*t[2]; p=rect(X,Z,dx,dz,l,w)
        if FREE.contains(p) and BUILT.distance(p)>clear and used.free(p.buffer(.15)) and not ZKEEP.intersects(p): used.add(p); stat[kind,'placed in the open']+=1; return X,Z,dx,dz,nx,nz,None,0
    return None
ROADB=ROAD.buffer(.12); shapely.prepare(ROADB)
stuff=C.defaultdict(list); inn=lambda x,z:abs(x)<R-1 and abs(z)<R-1
# trees and lamps stand where the city has them
trees=[]; kindof={}
SP=[]
for n in('arbrat-zona','arbrat-parcs'):
    for r in Q(n):
        try: E,N=float(r['x_etrs89']),float(r['y_etrs89'])
        except Exception: continue
        SP.append((E,N,r['cat_nom_cientific'] or '',r['tipus_element']))
SPL=loc([s[:2] for s in SP]); keep=(np.abs(SPL)<R+5).all(1); SPN=[SP[i] for i in np.flatnonzero(keep)]; SPL=SPL[keep]; SPT=STRtree([Point(p) for p in SPL]) if len(SPL) else None; KINDS=[(x-CX,z-CZ,k) for x,z,k in SV['kinds']] if SV else []; KT=STRtree([Point(p[:2]) for p in KINDS])
PALM=re.compile('Phoenix|Washingtonia|Trachycarpus|Chamaerops|Butia|Syagrus|Livistona|Brahea'); PINE=re.compile('Pinus|Cupressus|Cedrus|Araucaria|Abies|Picea|Casuarina|Cupressocyparis')
def species(x,z):
    if SV: i=nearest(KT,Point(x,z),5); return KINDS[i[0]][2] if len(i) else 0
    if SPT is None: return 0
    i=nearest(SPT,Point(x,z),3); 
    if not len(i): return 0
    s=SPN[i[0]]; return 2 if PALM.search(s[2]) or 'PALM' in s[3] else 3 if PINE.search(s[2]) else 0 if 'Platanus' in s[2] else 1
def nudge(x,z,r,most):   # a point thing on the roadway side of its kerb goes back over it
    if shapely.contains_xy(FREE,x,z) and not Point(x,z).buffer(r).intersects(ROAD): return x,z
    k=kerbat(x,z,most)
    if not k: return None
    px,pz,dx,dz,nx,nz=on(k[0],k[1]); X,Z=px-nx*(r+.08),pz-nz*(r+.08); return (X,Z) if shapely.contains_xy(FREE,X,Z) else None
for x,z in TREES:
    if not inn(x,z): continue
    q=nudge(x,z,.55,1.8)
    if not q: stat['tree','left out']+=1; continue
    p=Point(q).buffer(.5)
    if ZKEEP.intersects(Point(q).buffer(.1)) and not FREE.contains(p) or not used.free(p): stat['tree','left out']+=1; continue
    used.add(p); trees.append([*q,species(*q)]); stat['tree','placed']+=1
lamps=[]
for x,z in LAMPS:
    if not inn(x,z): continue
    w=facade(x,z,1.1)
    if w is not None:   # fixed to a house front, as in the old town
        d=math.hypot(x-w.x,z-w.y); a=None
        for t in range(16):
            c,s=math.cos(t*math.pi/8),math.sin(t*math.pi/8)
            if not shapely.contains_xy(BUILT,w.x+c*.8,w.y+s*.8) and (a is None or BUILT.distance(Point(w.x+c*1.5,w.y+s*1.5))>a[0]): a=(BUILT.distance(Point(w.x+c*1.5,w.y+s*1.5)),c,s)
        if a and all(math.dist((w.x,w.y),q[:2])>4 for q in lamps[-40:]): lamps.append([w.x,w.y,math.atan2(a[1],a[2]),1]); stat['lamp','on a wall']+=1
        continue
    q=nudge(x,z,.2,1.8)
    if not q or not used.free(Point(q).buffer(.18)): stat['lamp','left out']+=1; continue
    k=kerbat(*q,12); a=rnd(q)*6.28
    if k: px,pz,dx,dz,nx,nz=on(k[0],k[1]); a=math.atan2(nx,nz)
    used.add(Point(q).buffer(.2)); lamps.append([*q,a,0]); stat['lamp','placed']+=1
if SV:   # hardly a lamp is on the map: one every 27 m along streets, where none is known
    for ring in RING:
        for s in np.arange(9,ring.length-6,27):
            px,pz,dx,dz,nx,nz=on(ring,s); q=(px-nx*.55,pz-nz*.55)
            if not shapely.contains_xy(FREE,*q) or not used.free(Point(q).buffer(.4)) or ZKEEP.intersects(Point(q)) or not inn(*q) or width(px,pz,nx,nz)<4.5 or not len(DS.query(Point(q),predicate='dwithin',distance=22)) or any(math.dist(q,l[:2])<17 for l in lamps): continue
            used.add(Point(q).buffer(.2)); lamps.append([*q,math.atan2(nx,nz),0]); stat['lamp','supposed']+=1
log('trees',len(trees),'lamps',len(lamps))
# signals: heads for traffic, on their real posts; which way they look comes from the street
SEM=[(r['Codi_Semafor'],float(r['X_ETRS89']),float(r['Y_ETRS89'])) for r in Q('infraestructures-inventari-semafors') if r['X_ETRS89'] and not r['Codi_Semafor'].startswith(('Arq','Sse','Det','Esc','Reg','Col'))]
SL=loc([s[1:] for s in SEM]) if SEM else []; SEM=[(s[0],*p) for s,p in zip(SEM,SL) if inn(*p)]
if SV:
    for x,z in dots(SV['signal']):
        k=kerbat(x,z,14)
        if not k: continue
        for t in(0,3,-3,6,-6):
            px,pz,*_,nx,nz=on(k[0],k[1]+t); q=(px-nx*.45,pz-nz*.45)
            if shapely.contains_xy(FREE,*q) and used.free(Point(q).buffer(.2)): SEM+=[('13-200 RA',*q)]+([('11-200 A',*q)] if ZU.distance(Point(q))<6 else []); break
arm=[s[1:] for s in SEM if s[0]=='Baculo']
def heading(x,z):   # the nearest stretch of street and which way traffic runs on it
    i=nearest(DT,Point(x,z),25)
    if not len(i): return None
    r,g=drive[i[0]]; s=g.project(Point(x,z)); a,b=g.interpolate(max(0,s-2)),g.interpolate(min(g.length,s+2)); d=math.hypot(b.x-a.x,b.y-a.y) or 1; dx,dz=(b.x-a.x)/d,(b.y-a.y)/d
    ow=way(r); 
    if ow<0: dx,dz=-dx,-dz
    if ow==0 and ((x-a.x)*-dz+(z-a.y)*dx)<0: dx,dz=-dx,-dz
    return dx,dz
def way(r):
    for x in r.get('access_restrictions') or []:
        w=x.get('when') or {}
        if x.get('access_type')=='denied' and set(w)<={'heading'} and w: return 1 if w['heading']=='backward' else -1
    return 0
posts=[]
for k,x,z in SEM:
    t=0 if re.match(r'(13-200 RA|13-\d+ RAV)',k) else 1 if re.match(r'V(Inv|B)',k) else 2 if k=='11-200 A' else None
    if t is None: continue
    o=next((p for p in posts if math.dist(p[:2],(x,z))<1.3),None)
    if o: o[2].add(t)
    else: posts.append([x,z,{t}])
for x,z,ts in posts:
    q=nudge(x,z,.15,3)
    if q and not used.free(Point(q).buffer(.16)):   # a tree or a lamp has the spot: a step along the kerb
        k=kerbat(*q,5); q=next((c for t in(.7,-.7,1.2,-1.2,1.8) for px,pz,dx,dz,nx,nz in[on(k[0],k[1]+t)] for c in[(px-nx*.3,pz-nz*.3)] if shapely.contains_xy(FREE,*c) and used.free(Point(c).buffer(.16))),None) if k else None
    if not q or BUILT.distance(Point(q))<.3: stat['signal','left out']+=1; continue
    h=heading(*q) or (1,0); k=kerbat(*q,8); a=0
    if k: px,pz,dx,dz,nx,nz=on(k[0],k[1]); a=math.atan2(nx,nz)
    used.add(Point(q).buffer(.16)); stuff['signal'].append([*q,math.atan2(-h[0],-h[1]),(1 if 0 in ts else 0)+(2 if 1 in ts else 0)+(4 if 2 in ts else 0)+(8 if any(math.dist(b,(x,z))<1.5 for b in arm) and 0 in ts else 0),round(a,2)]); stat['signal','placed']+=1
I=[(r.get('class'),llp(r),r) for r in L('infrastructure')]; I=[(c,g,r) for c,g,r in I if g.geom_type=='Point' and inn(g.x,g.y)]
def cluster(P,d):
    out=[]
    for p in P:
        o=next((o for o in out if any(math.dist(q[:2],p[:2])<d for q in o)),None)
        if o: o.append(p)
        else: out.append([p])
    return out
# metro stairs, then bus stops with the kerb before them kept clear
for c,g,r in I:
    if c!='subway_station': continue
    k=settle('metro',g.x,g.y,4.9,2.6,-1,shift=14,gap=.7,far=30)
    k=k or open_('metro',g.x,g.y,4.9,2.6,14)
    if k: stuff['metro'].append([k[0],k[1],yaw(k[2],k[3]),name(r)])
NOPARK=[]
for o in cluster([(g.x,g.y) for c,g,r in I if c=='bus_stop'],13):
    x,z=np.mean([p[:2] for p in o],0); k=settle('bus',x,z,3.9,1.35,-1,shift=9,gap=.55,far=12)
    k=k or open_('bus',x,z,3.9,1.35)
    if k: stuff['bus'].append([k[0],k[1],yaw(k[2],k[3]),1 if k[4]*-k[3]+k[5]*k[2]>0 else -1]); NOPARK.append(rect(k[0]+k[4]*2.6,k[1]+k[5]*2.6,k[2],k[3],20,3.6))
NP_=unary_union(NOPARK) if NOPARK else Polygon(); shapely.prepare(NP_)
# red bikes: the city lists each station's cabinet; docks stand along the kerb, in the roadway where there is room, else on a broad pavement
cap=[(g.x,g.y,int(re.sub(r'\D','',str(tags(r).get('capacity') or '')) or 21),name(r)) for c,g,r in I if c=='bicycle_rental']; st=[(x,z) for k,x,z in SEM if k=='EstacioBicing']; st+=[c[:2] for c in cap if all(math.dist(c[:2],s)>45 for s in st)]
for x,z in st:
    c=min(cap,key=lambda c:math.dist(c[:2],(x,z)),default=None); n,nm=(c[2],c[3]) if c and math.dist(c[:2],(x,z))<45 else (21,'')
    for m in sorted({min(n,27),18,14,10},reverse=True):
        if m>n: continue
        k=settle('dock',x,z,m*.72+1.4,2.05,1,shift=26,lane=3.0) or settle('dock',x,z,m*.72+1.4,2.05,-1,shift=26,gap=.45) or open_('dock',x,z,m*.72+1.4,2.05,14)
        if k: break
    if k: f=1 if k[4]*-k[3]+k[5]*k[2]>0 else -1; stuff['dock'].append([k[0]-k[4]*.8,k[1]-k[5]*.8,yaw(k[2]*f,k[3]*f),nm,m])
# containers: one box a container, in banks along the kerb
KIND=(('recycling:waste',0),('recycling:organic',1),('recycling:plastic',2),('recycling:plastic_packaging',2),('recycling:paper',3),('recycling:glass',4),('recycling:glass_bottles',4))
bins=[]
for c,g,r in I:
    t=tags(r)
    if c=='recycling' and t.get('recycling_type')!='centre' or c=='waste_disposal': bins.append((g.x,g.y,next((v for k,v in KIND if t.get(k)=='yes'),0)))
for o in cluster(bins,9):
    x,z=np.mean([p[:2] for p in o],0); ks=sorted({p[2] for p in o}); ks=list(range(5)) if len(ks)>2 else ks; 
    k=settle('bins',x,z,len(ks)*1.5+.2,1.2,1,shift=10,lane=3.0) or settle('bins',x,z,len(ks)*1.5+.2,1.2,-1,shift=6,gap=.45) or open_('bins',x,z,len(ks)*1.5+.2,1.2,10)
    if k:
        for i,t in enumerate(ks): s=(i-(len(ks)-1)/2)*1.5; stuff['bins'].append([k[0]+k[2]*s,k[1]+k[3]*s,math.atan2(-k[4],-k[5]),t])
for c,g,r in I:
    if c=='bicycle_parking':
        k=settle('rack',g.x,g.y,3.4,1.85,-1,shift=5,gap=.4) if rnd(g.x)<.75 else settle('rack',g.x,g.y,3.4,1.85,1,shift=6)
        k=k or open_('rack',g.x,g.y,3.4,1.85,5)
        if k: stuff['rack'].append([k[0],k[1],yaw(k[2],k[3])])
def stand(kind,x,z,l,w,most=2.5,extra=()):   # stays where it is if it can, turned to the kerb; else to the kerb
    k=kerbat(x,z,40); f=None
    if k: _,_,dx,dz,nx,nz=on(k[0],k[1])
    else: dx,dz,nx,nz=1,0,0,1
    p=rect(x,z,dx,dz,l,w)
    if FREE.contains(p) and used.free(p) and not ZKEEP.intersects(p): used.add(p); stat[kind,'placed']+=1; stuff[kind].append([x,z,yaw(dx,dz),1 if nx*-dz+nz*dx>0 else -1,*extra]); return
    k=settle(kind,x,z,l,w,-1,shift=4,gap=.4,far=most+2)
    if k: stuff[kind].append([k[0],k[1],yaw(k[2],k[3]),1 if k[4]*-k[3]+k[5]*k[2]>0 else -1,*extra])
for r in Q('infraestructures-inventari-bancs'):
    try: x,z=loc([(float(r['x_etrs89']),float(r['y_etrs89']))])[0]
    except Exception: continue
    if inn(x,z) and str(r['data_baixa']).startswith('9999'): d=r['descripcio'] or ''; stand('bench',x,z,1.8,.6,extra=(2 if 'Neobarcino' in d or 'Barcino' in d or 'Montseny' in d else 1,)) 
for x,z in dots(SV['bench']) if SV else ():
    if inn(x,z): stand('bench',x,z,1.8,.6,extra=(1,))
for c,g,r in I:
    if c=='drinking_water': stand('fount',g.x,g.y,.7,.7)
    if c=='waste_basket': stand('basket',g.x,g.y,.6,.45)
log('things',{k:len(v) for k,v in stuff.items()})

# ---- streets for cars: each centre line is brought to the middle of its real roadway, which also says how many lanes fit
nodes=C.defaultdict(list)
for r,g in drive:
    for k in r.get('connectors') or []: nodes[k['connector_id']].append(r)
nid={};npos=[];edges=[];EG=[]
def node(k,p):
    if k not in nid: nid[k]=len(npos); npos.append([dm(p.x),dm(p.y)])
    return nid[k]
for r,g in drive:
    ow=way(r); ks=sorted((k for k in r.get('connectors') or [] if len(nodes[k['connector_id']])>1 or k['at'] in(0,1)),key=lambda k:k['at'])
    for a,b2 in zip(ks,ks[1:]):
        s=substring(g,a['at'],b2['at'],normalized=True)
        if s.length<1 or not s.centroid.within(area): continue
        A,Z=node(a['connector_id'],Point(s.coords[0])),node(b2['connector_id'],Point(s.coords[-1]))
        if ow<0: A,Z,s=Z,A,LineString(s.coords[::-1])
        EG.append([A,Z,abs(ow),name(r),s,r.get('class')])
ET=STRtree([e[4] for e in EG])
def section(e,t):   # kerb to kerb across the street, less any cycle track and any other street in the same roadway
    s=e[4]; p=s.interpolate(t); a,b=s.interpolate(max(0,t-2)),s.interpolate(min(s.length,t+2)); d=math.hypot(b.x-a.x,b.y-a.y) or 1; dx,dz=(b.x-a.x)/d,(b.y-a.y)/d; out=[]
    if not shapely.contains_xy(ROAD,p.x,p.y): return None
    for sg in(-1,1):
        nx,nz=-dz*sg,dx*sg; w=width(p.x-nx*.14,p.y-nz*.14,nx,nz,24); ray=LineString([(p.x+nx*.3,p.y+nz*.3),(p.x+nx*max(.4,w),p.y+nz*max(.4,w))])
        if CT is not None:
            for i in CT.query(ray,predicate='intersects'):
                q=ray.intersection(cyc[i]).representative_point(); w=min(w,math.hypot(q.x-p.x,q.y-p.y)-1.15)
        for i in ET.query(ray,predicate='intersects'):
            if EG[i] is e: continue
            q=ray.intersection(EG[i][4]).representative_point(); w=min(w,math.hypot(q.x-p.x,q.y-p.y)/2)
        out.append(w)
    return out
info=[]
for e in EG:
    s=e[4]; T_=[t for t in np.arange(6,s.length-5,5)] or [s.length/2]; S=[(t,q) for t in T_ for q in [section(e,t)] if q and 3<=q[0]+q[1]<=24 and not ZU.contains(s.interpolate(t))]
    if not S: info.append(None); continue
    W=np.median([q[0]+q[1] for _,q in S]); S=[x for x in S if abs(x[1][0]+x[1][1]-W)<2.5] or S; off=float(np.median([(q[1]-q[0])/2 for _,q in S])); info.append((float(W),off))
def shifted(s,o):
    if abs(o)<.05: return s
    q=s.simplify(.1).offset_curve(o,join_style=2); q=max(lines(q),key=lambda l:l.length,default=s)
    return q if q.length>.5*s.length else s
NN=C.defaultdict(set); XF=[]
for e in EG: NN[e[0]].add(e[3]); NN[e[1]].add(e[3])
RT=STRtree(road)
for i,ns in NN.items():
    if len(ns)<2: continue
    p=Point(npos[i][0]/10,npos[i][1]/10); XF.append(p.buffer(9))
    for j in RT.query(p,predicate='within'):
        q=road[j].minimum_rotated_rectangle; c=q.exterior.coords; a,b=math.dist(c[0],c[1]),math.dist(c[1],c[2])
        if max(a,b)<2*min(a,b)+8: XF.append(road[j])
# ---- parking: the city's own list of bays, moved onto the kerb, then rows of motorbikes on the cut corners
park=C.defaultdict(list); side=C.Counter(); PCOL=C.Counter()
def fits(p): return ROADB.contains(p) and not ZCAR.intersects(p) and not NP_.intersects(p) and not CYCB.intersects(p) and used.free(p)
CARS=(('hatch',4.2,1.8),('suv',4.5,1.85),('van',5.0,1.95))
def rowofcars(ring,s0,s1,dum,seed):
    if s1<s0: s0,s1=s1,s0
    s=s0+.3
    while s<s1-3.6:
        q=rnd(seed,round(s)); k,l,w=CARS[2] if dum and q<.6 else CARS[0] if q<.62 else CARS[1] if q<.9 else CARS[2]
        if rnd(seed,round(s),'gap')<(.45 if dum else .1): s+=2.5; continue
        x,z,dx,dz,nx,nz=on(ring,s+l/2,l/2-.3); X,Z=x+nx*(w/2+.18),z+nz*(w/2+.18); p=rect(X,Z,dx,dz,l+.35,w+.1)
        if fits(p) and width(x,z,nx,nz)>=w+3.1:
            used.add(p); ONROAD.append(p); h=heading(X,Z); f=1 if not h or h[0]*dx+h[1]*dz>0 else -1; park[k].append([X,Z,math.atan2(-dx*f,-dz*f)]); s+=l+.55; stat['car','placed']+=1
        else: s+=.6
bays=0
for r in Q('trams-aparcament-superficie'):
    if r['TIPUS_TRAM']=='BUS': continue
    try: a,b=loc([(float(r['UTM_IX']),float(r['UTM_IY'])),(float(r['UTM_FX']),float(r['UTM_FY']))])
    except Exception: continue
    if not(inn(*a) or inn(*b)): continue
    m=(a+b)/2; k=kerbat(*m,9)
    if not k: continue
    s0,s1=[k[0].project(Point(*p)) for p in(a,b)]; ln=math.dist(a,b)
    if abs(abs(s1-s0)-ln)>max(3,.35*ln): s0,s1=k[1]-ln/2,k[1]+ln/2
    bays+=1; rowofcars(k[0],s0,s1,r['TIPUS_TRAM']=='DUM',r['ID_TRAM'])
if SV:   # nobody publishes the bays: cars stand along the kerb wherever the street is wide enough. An estimate
    NOX=unary_union(XF) if XF else Polygon(); shapely.prepare(NOX)
    for ri,ring in enumerate(RING):
        if ring.length<14: continue
        a=None
        for s in np.arange(1,ring.length,2.):
            px,pz,dx,dz,nx,nz=on(ring,s); ok=not shapely.contains_xy(NOX,px,pz) and len(DS.query(Point(px,pz),predicate='dwithin',distance=11)) and width(px,pz,nx,nz)>5.6 and rnd('kerb',ri,int(s//45))<.62
            if ok and a is None: a=s
            if a is not None and (not ok or s>ring.length-3.1):
                if s-a>6: rowofcars(ring,a,s,False,ri)
                a=None
JX=unary_union([f for f in XF if f.area>420]) if XF else Polygon()
for ri,ring in enumerate(RING):
    s=2.0
    while s<ring.length-2:
        x,z,dx,dz,nx,nz=on(ring,s)
        corner=JX.distance(Point(x+nx*.5,z+nz*.5))<.1 and width(x,z,nx,nz)>16
        if not corner or rnd(ri,int(s//14))<.62: s+=2; continue
        X,Z=x+nx*1.12,z+nz*1.12; p=rect(X,Z,dx,dz,.92,2.0)
        if fits(p): used.add(p); ONROAD.append(p); park['moto'].append([X,Z,math.atan2(nx,nz)+.12*(rnd(ri,s)-.5)]); s+=.98; stat['moto','placed']+=1
        else: s+=.7
log('parking bays',bays,{k:len(v) for k,v in park.items()})
CP=STRtree(ONROAD) if ONROAD else None
marks=[];stop=[]; dash_ok=ROAD.difference(ZU.buffer(1.4)).difference(unary_union(XF))
for e,f in zip(EG,info):
    s=e[4]; W,o=f or (0,0); s2=shifted(s,o) if f else s; pl=pr=0
    if f and CP is not None and s.length>25:
        for sg in(-1,1):
            mid=substring(s2,9,s2.length-9); n=len(CP.query(shifted(mid,sg*(W/2-1)).buffer(1.05),predicate='intersects'))
            if n: pl,pr=(1,pr) if sg<0 else (pl,1)
    lo,hi=-W/2+pl*2.15,W/2-pr*2.15; n=max(1,min(5,int((hi-lo+.25)//2.75))) if f else 1; lw=(hi-lo)/n if f else 3; cen=[lo+lw*(i+.5) for i in range(n)] if f else [0]
    if not e[2]: cen=[c for c in cen if c>0] or [min(2,W/4)]
    edges.append([e[0],e[1],e[2],dm(W or 6),e[3],flat(s2.simplify(.08).coords),[dm(c) for c in cen]])
    if f and s.length>20:
        for i in range(1,n):
            c=lo+lw*i
            for l in lines(shifted(s2,c).intersection(dash_ok)):
                if l.length>6: marks.append([1 if not e[2] and abs(c)<lw/2 else 0]+flat(l.simplify(.1).coords))
LANE=STRtree([LineString([(e[5][i]/10,e[5][i+1]/10) for i in range(0,len(e[5]),2)]).offset_curve(c/10).buffer(1.05) for e in edges for c in e[6]] or [Point(9e9,0)])
def clear(x,z,a,l,w): return not len(LANE.query(rect(x,z,math.sin(a),math.cos(a),l-.1,w-.1),predicate='intersects'))
SZ=dict(hatch=(4.2,1.8),suv=(4.5,1.85),van=(5,1.95),moto=(1.9,.7))
for k in park: park[k]=[c for c in park[k] if clear(*c,*SZ[k])]
stuff['dock']=[c for c in stuff['dock'] if shapely.contains_xy(PAVE,c[0],c[1]) or not len(LANE.query(rect(c[0]-math.sin(c[2])*.8,c[1]+math.cos(c[2])*.8,math.cos(c[2]),math.sin(c[2]),c[4]*.72,1.8),predicate='intersects'))]
stuff['rack']=[c for c in stuff['rack'] if shapely.contains_xy(PAVE,c[0],c[1]) or not len(LANE.query(rect(c[0],c[1],math.cos(c[2]),math.sin(c[2]),3.3,1.75),predicate='intersects'))]
stuff['bins']=[c for c in stuff['bins'] if shapely.contains_xy(PAVE,c[0],c[1]) or clear(c[0],c[1],c[2],1.1,1.4)]
for (a,b,w),f in zip(zeb,ZP):
    c=(a+b)/2; d=(b-a)/max(1e-6,np.hypot(*(b-a))); h=heading(*c)
    if not h: continue
    n=np.array([-d[1],d[0]]); n=n if n@h>0 else -n
    if not any(math.dist(c-n*3,s[:2])<13 and s[3]&5 for s in stuff['signal']): continue
    q=c-n*(w/2+1.1); l=LineString([q-d*30,q+d*30]).intersection(ROAD); l=[x for x in lines(l) if x.distance(Point(*q))<.3]
    if l and l[0].length<24: stop.append(flat(l[0].coords))
bars=[]
for (a,b,w),f in zip(zeb,ZP):   # each stripe is cut to the roadway
    ln=np.hypot(*(b-a)); d=(b-a)/ln; n=np.array([-d[1],d[0]]); fi=f.buffer(-.12)
    for t in np.arange(.55,ln-.2,1.0):
        q=a+d*t; l=LineString([q-n*w*.42,q+n*w*.42]).intersection(fi)
        for l in lines(l):
            if l.length>1: bars.append(flat(l.coords))
cycle=[]; okc=area.difference(ZU).difference(BUILT.buffer(1.1))
for g in cyc:
    for l in lines(g.simplify(.15).intersection(okc)):
        if l.length>4 and not any(q.intersects(l.buffer(.7)) for k in used.keys(l) for q in used.g[k]): cycle.append(flat(l.coords))
log('streets',len(edges),'lanes',C.Counter(len(e[6]) for e in edges),'dashes',len(marks),'stop lines',len(stop))
# café tables on broad pavements, a pavement's width from the kerb and clear of the doors
for ri,ring in enumerate(RING):
    s=6.0
    while s<ring.length-4:
        x,z,dx,dz,nx,nz=on(ring,s)
        if rnd(NAME,CI,CJ,ri,int(s//14))>.1: s+=14-s%14; continue
        X,Z=x-nx*1.75,z-nz*1.75; p=rect(X,Z,dx,dz,2.1,2.1); w=facade(X,Z,9)
        if w is not None and math.dist((X,Z),(w.x,w.y))>2.6 and FREE.contains(p) and used.free(p) and not ZKEEP.intersects(p): used.add(p); stuff['table'].append([X,Z,rnd(ri,s)*6.28]); s+=2.5
        else: s+=1
# ---- walls: what each side of each volume looks on to
A=[];meta=[]
for i,(q,h,n,b,k) in enumerate(units):
    for ring,ext in[(q.exterior,True)]+[(x,False) for x in q.interiors]:
        c=np.array(ring.coords)
        if ring.is_ccw!=ext: c=c[::-1]
        d=c[1:]-c[:-1]; l=np.hypot(d[:,0],d[:,1])
        for a,dd,ll in zip(c[:-1],d,l):
            if ll<.05: continue
            dd=dd/ll; m=max(1,round(ll/1.6)); t=(np.arange(m)+.5)/m*ll; o=np.array([dd[1],-dd[0]]); A.append(a+dd*t[:,None]+o*.45); meta.append((i,a,dd,ll,m,o))
P=np.concatenate(A) if A else np.empty((0,2)); O=np.concatenate([np.repeat(m[5][None],m[4],0) for m in meta] or [np.empty((0,2))]); own=np.concatenate([np.full(m[4],m[0]) for m in meta] or [np.empty(0,int)]); pi,ui=UT.query(shapely.points(P),predicate='within'); hs=np.array([u[1] for u in units]); bs=np.array([u[3] for u in units])
PUB=[p for p in polys(area.buffer(30).difference(PRIV)) if p.area>400 and (any(p.intersects(drive[i][1]) for i in DT.query(p)) or any(p.intersects(soft[i][1]) for i in ST.query(p)) or p.area>3000)]; PUB=unary_union(PUB); shapely.prepare(PUB)
seen=shapely.contains_xy(PUB,P[:,0],P[:,1]); shut=np.zeros(len(P),bool)
GP=ground(P[:,0],P[:,1]); base={}; o_=np.argsort(bs[own],kind='stable'); cut=np.flatnonzero(np.diff(bs[own][o_]))+1
for g in np.split(o_,cut) if len(o_) else ():
    f=g[seen[g]]; base[int(bs[own[g[0]]])]=round(float(np.median(GP[f if len(f) else g])),1)
bh=np.array([base[int(b)] for b in bs]); y=np.zeros(len(P)); same=np.zeros(len(P),bool); beside=np.zeros(len(P),bool)
for a,b in zip(pi,ui):   # the neighbour's roof, measured from this house's own floor
    if b==own[a]: continue
    beside[a]=True; t=hs[b]+bh[b]-bh[own[a]]
    if t>max(.4,y[a]): y[a]=t; same[a]=bs[b]==bs[own[a]]
seen&=~beside
for k in np.arange(2,20,2.):   # over a front garden to the street
    q=P+O*k; shut|=shapely.contains_xy(BUILT,q[:,0],q[:,1]); seen|=~shut&(y<=0)&shapely.contains_xy(PUB,q[:,0],q[:,1])
walls=[];j=0
for i,a,dd,ll,m,o in meta:
    h=hs[i]; runs=[]
    for s in range(m):
        yy=y[j]; kind=None if yy>=h-.3 else (2 if same[j] else 3) if yy>0 else 0 if seen[j] and h>3 else 1; key=(kind,yy); j+=1
        if runs and runs[-1][0]==key: runs[-1][2]=(s+1)/m*ll
        else: runs.append([key,s/m*ll,(s+1)/m*ll])
    for (kind,yy),s,e in runs:
        if kind is not None: walls.append([dm(a[0]+dd[0]*s),dm(a[1]+dd[1]*s),dm(a[0]+dd[0]*e),dm(a[1]+dd[1]*e),dm(yy),dm(h),kind,i])
log('walls',C.Counter(w[6] for w in walls))
blocks=[p.buffer(1.5,join_style=2).buffer(-1.5,join_style=2).simplify(1) for p in polys(unary_union([p.buffer(.3,join_style=2) for p in PLOT]+[BUILT]).buffer(-.25,join_style=2).intersection(area)) if p.area>250]
BB2=BUILT.buffer(.2); LU=[(r.get('class'),llp(r).buffer(0)) for r in L('land_use') if r['geometry']['type'] in('Polygon','MultiPolygon')]
WAT=[(r.get('class') or r.get('subtype'),llp(r).buffer(0)) for r in L('water') if r['geometry']['type'] in('Polygon','MultiPolygon') and r.get('subtype')!='ocean' and not (SV and (r.get('subtype')=='river' or llp(r).intersects(RIVER)))]; WATER=unary_union([g for _,g in WAT])
# ---- everything goes to the tile it stands in
T_=G0.TILE; tiles={k:C.defaultdict(list) for k in MINE}
def of(x,z): k=(math.floor((x+CX)/T_),math.floor((z+CZ)/T_)); return tiles.get(k),k
def rel(cs,k): return [dm(v) for p in cs for v in (p[0]+CX-k[0]*T_,p[1]+CZ-k[1]*T_)]
def run(cs,k):   # a line as its first point and then steps
    a=np.array(rel(cs,k)).reshape(-1,2); d=np.diff(a,axis=0); d=d[(d!=0).any(1)]; return [int(v) for v in a[0]]+[int(v) for v in d.ravel()]
PG=lambda p,k:[run(p.exterior.coords[:-1],k)]+[run(x.coords[:-1],k) for x in p.interiors if Polygon(x).area>.8]
HOOD=[(h[0],shapely.transform(Polygon(h[2]).buffer(0),lambda c:c-(CX,CZ))) for h in plan['hoods'] if h[1]!='macrohood']; HOOD=[h for h in HOOD if h[1].intersects(area)]; hood={}
def quarter(b,p):
    if b not in hood: hood[b]=next((n for n,g in sorted(HOOD,key=lambda h:h[1].area) if g.contains(p)),'')
    return hood[b]
wl=C.defaultdict(list)
for w in walls: wl[w[7]].append(w)
def chain(W,k):   # walls one after another: x z then dx dz y0 kind each; a break starts again with 9999
    o=[];last=None; ox,oz=dm(CX-k[0]*T_),dm(CZ-k[1]*T_)
    for a in W:
        if (a[0],a[1])!=last: o+=([9999] if o else [])+[a[0]+ox,a[1]+oz]
        o+=[a[2]-a[0],a[3]-a[1],a[4],a[6]]; last=(a[2],a[3])
    return o
HC=C.defaultdict(lambda:[0,0,0])   # a house stays in one piece: all of it goes where its middle is
for q,h,n,b,k in units: c=q.centroid; v=HC[b]; v[0]+=c.x*q.area; v[1]+=c.y*q.area; v[2]+=q.area
for i,(q,h,n,b,k) in enumerate(units):
    p=q.representative_point(); t,key=of(*HOME.get(b,(HC[b][0]/HC[b][2],HC[b][1]/HC[b][2])))
    if t is None: continue
    hd=quarter(b,p); hh=t.setdefault('hoods',[]); 
    if hd not in hh: hh.append(hd)
    t['units'].append([dm(h),n,b,2 if k=='pavilion' else int(k in('church','grandstand','stadium','school','public')),dm(base.get(b,float(ground(p.x,p.y)))),hh.index(hd),PG(q,key),chain(wl[i],key)])
class Cut(dict):
    pass
SOLID=raised; ST_=STRtree(raised) if raised else None
for key,t in tiles.items():
    x0,z0=key[0]*T_-CX,key[1]*T_-CZ; bx=box(x0,z0,x0+T_,z0+T_); dry=(LAND.intersection(bx).difference(WATER.buffer(0)) if not WATER.is_empty else LAND.intersection(bx)).difference(RIVER)
    if dry.area<T_*T_-1: t['floor']=[PG(p,key) for p in polys(dry) if p.area>1]
    for i in (ST_.query(bx) if ST_ else ()): t['raised']+=[PG(p,key) for p in polys(raised[i].intersection(bx).difference(WATER)) if p.area>.5]
    for c,g in LU:
        if c in('park','garden','grass','playground','flowerbed','dog_park','pitch','forest','meadow','scrub','cemetery','beach','sand','earth','grave_yard') and g.intersects(bx):
            for p in polys(g.intersection(bx).difference(ROAD).difference(BB2).difference(RIVER).intersection(LAND)):
                if p.area>10: t['green'].append([c,PG(p.simplify(.25),key)])
    for g in GREEN:
        if g.intersects(bx):
            for p in polys(g.intersection(bx).difference(ROAD).difference(BUILT)):
                if p.area>1.5: t['green'].append(['grass' if SV else 'flowerbed',PG(p.simplify(.1),key)])
    for c,g in WAT:
        for p in polys(g.intersection(bx).intersection(LAND)):
            if p.area>8: t['pond'].append([PG(p,key),dm(float(ground(p.representative_point().x,p.representative_point().y)))])
    nm={}
    for r,g in SEG:
        if name(r) and r.get('class') in(*DR,'living_street','pedestrian'):
            for x in lines(g.intersection(bx)): nm.setdefault(name(r),[]).append(run(x.simplify(1).coords,key))
    t['names']=[[a,b] for a,b in nm.items()]
def mid(cs): return cs[len(cs)//2] if len(cs)>2 else ((cs[0][0]+cs[1][0])/2,(cs[0][1]+cs[1][1])/2)
unflat=lambda f:[(f[i]/10,f[i+1]/10) for i in range(0,len(f)-1,2)]
def give(kind,cs,make):
    t,k=of(*mid(cs))
    if t is not None: t[kind].append(make(k))
for b in blocks:
    for q in polys(b):
        c=q.representative_point(); t,k=of(c.x,c.y)
        if t is not None: t['blocks'].append(run(q.exterior.coords[:-1],k))
for e in edges:
    cs=unflat(e[5]); c=LineString(cs).interpolate(.5,normalized=True); t,k=of(c.x,c.y)
    if t is not None: a,z=npos[e[0]],npos[e[1]]; t['edges'].append([[a[0]+dm(CX),a[1]+dm(CZ)],[z[0]+dm(CX),z[1]+dm(CZ)],e[2],e[3],e[4],run(cs,k),e[6]])
for m in marks: give('marks',unflat(m[1:]),lambda k:[m[0]]+run(unflat(m[1:]),k))
for n,l in(('stop',stop),('bars',bars),('cycle',cycle)):
    for m in l: give(n,unflat(m),lambda k:run(unflat(m),k))
for a,b,w in zeb: give('zebra',[tuple(a),tuple(b)],lambda k:rel([a,b],k)+[dm(w)])
for x,z,k in trees: give('trees',[(x,z)]*3,lambda q:rel([(x,z)],q)+[k])
for x,z,a,k in lamps: give('lamps',[(x,z)]*3,lambda q:rel([(x,z)],q)+[round(a,2),k])
for kind,src in(('things',stuff),('park',park)):
    for n,l in src.items():
        for r in l:
            t,k=of(r[0],r[1])
            if t is not None: t.setdefault(kind,{}).setdefault(n,[]).append(rel([r[:2]],k)+[round(r[2],2)]+list(r[3:]))
os.makedirs(OUT,exist_ok=True); full={f'{i}_{j}':t for (i,j),t in tiles.items()}
json.dump(full,open(f'{OUT}/{CI}_{CJ}.json','w'),separators=(',',':'),ensure_ascii=False)
log('written',round(os.path.getsize(f'{OUT}/{CI}_{CJ}.json')/1e6,2),'MB',{k:(len(t['units']),len(t['edges'])) for k,t in full.items()})
for k in sorted({a for a,_ in stat}): print('  ',k,{b:n for (a,b),n in stat.items() if a==k})
