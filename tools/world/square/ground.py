"""The ground: areas closed by kerbs and by houses; where a road runs, it is roadway."""
import collections as C,frame as G0,math,numpy as np,shapely
from repo import known
from shapely.geometry import LineString,Point,Polygon
from shapely.ops import polygonize,unary_union
from shapely.strtree import STRtree
from square.base import CX, CZ, L, LAND, Q, SV, area, linemerge, lines, llp, loc, log, polys, wide
from square.sources import CURB, GREEN, RIVER, mine
from square.houses import BUILT, PRIV

seg=[r for r in L('segment') if r.get('subtype')=='road']; DR=('primary','secondary','tertiary','residential','unclassified','trunk','motorway')
tun=lambda r:any('is_tunnel' in (f.get('values') or []) for f in r.get('road_flags') or [])
SEG=[(r,llp(r)) for r in seg]; SEG=[(r,g) for r,g in SEG if g.geom_type=='LineString' and g.intersects(wide)]
drive=[(r,g) for r,g in SEG if r.get('class') in DR and not tun(r)]; soft=[(r,g) for r,g in SEG if r.get('class') in('living_street','service','unknown') and not tun(r)]; cyc=[g for r,g in SEG if r.get('class')=='cycleway' and not tun(r)]
# promenades the city's map leaves without a kerb, traced from its aerial photograph (lat, lon), in the city's known.json
WALKS=known('walks',[])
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
