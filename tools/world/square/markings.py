"""Lanes and what is painted on the road; what stands in a lane goes. Then the café tables, which come last."""
import collections as C,math,numpy as np,shapely
from shapely.geometry import LineString,Point
from shapely.ops import substring,unary_union
from shapely.strtree import STRtree
from square.base import CI, CJ, NAME, area, dm, flat, lines, log, rnd
from square.houses import BUILT
from square.ground import FREE, PAVE, ROAD, cyc
from square.crossings import ZP, ZU, zeb
from square.room import ONROAD, RING, ZKEEP, facade, on, rect, stuff, used
from square.posts import heading
from square.streets import EG, XF, edges, info, shifted
from square.parking import park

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
