"""Where things can stand: everything that needs a place of its own asks here, at the kerb, on the pavement or in the open."""
import collections as C,math,numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from square.base import R, area, linemerge, lines, nearest
from square.houses import BUILT
from square.ground import FREE, ROAD, cyc, drive, soft
from square.crossings import ZP, ZU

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
