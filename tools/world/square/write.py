"""Everything goes to the tile it stands in, and the square is written."""
import collections as C,frame as G0,json,math,numpy as np,os,shapely
from shapely.geometry import LineString,Polygon,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from square.base import CI, CJ, CX, CZ, L, LAND, MINE, OUT, SV, area, dm, ground, lines, llp, log, name, plan, polys
from square.sources import PLOT, RIVER
from square.houses import BUILT, HOME, units
from square.ground import DR, GREEN, ROAD, SEG, raised
from square.crossings import zeb
from square.room import stat, stuff
from square.posts import lamps, trees
from square.streets import edges, npos
from square.parking import park
from square.markings import bars, cycle, marks, stop
from square.walls import base, walls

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
ST_=STRtree(raised) if raised else None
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
