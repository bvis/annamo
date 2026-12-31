"""Trees, lamps and signals, where the city has them."""
import math,numpy as np,re,shapely
from shapely.geometry import Point
from shapely.strtree import STRtree
from square.base import CX, CZ, Q, R, SV, loc, log, nearest, rnd
from square.sources import LAMPS, TREES, dots
from square.houses import BUILT
from square.ground import DT, FREE, ROAD, drive
from square.crossings import ZU
from square.room import DS, RING, ZKEEP, facade, inn, kerbat, on, stat, stuff, used, width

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
