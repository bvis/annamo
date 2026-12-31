"""Parking: the city's own list of bays, moved onto the kerb, then rows of motorbikes on the cut corners."""
import collections as C,math,numpy as np,shapely
from shapely.geometry import Point,Polygon
from shapely.ops import unary_union
from square.base import Q, SV, loc, log, rnd
from square.room import CYCB, DS, ONROAD, RING, ROADB, ZCAR, inn, kerbat, on, rect, stat, used, width
from square.posts import heading
from square.furniture import NP_
from square.streets import XF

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
