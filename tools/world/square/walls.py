"""Walls: what each side of each volume looks on to."""
import collections as C,numpy as np,shapely
from shapely.ops import unary_union
from square.base import area, dm, ground, log, polys
from square.houses import BUILT, PRIV, UT, units
from square.ground import DT, ST, drive, soft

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
