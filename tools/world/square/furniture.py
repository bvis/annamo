"""Metro stairs, bus stops, bike docks, containers, benches and the other things of the pavement."""
import math,numpy as np,re,shapely
from shapely.geometry import Polygon
from shapely.ops import unary_union
from square.base import L, Q, SV, llp, loc, log, name, rnd, tags
from square.sources import dots
from square.ground import FREE
from square.room import ZKEEP, inn, kerbat, on, open_, rect, settle, stat, stuff, used, yaw
from square.posts import SEM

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
