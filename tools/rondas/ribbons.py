# stage B: surfaces, holes, walls, barriers and paint
from paths import *
import sys,json,pickle,collections,math,time,numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon,box
from shapely.strtree import STRtree
from shapely.ops import unary_union
import scipy.sparse as sp, scipy.sparse.linalg as sl
S=WORK; t0=time.time(); d=pickle.load(open(S+'a.pkl','rb')); X,px,h,g,GR=d['X'],d['px'],d['h'].copy(),d['g'],d['NEW']; nx,nz,x0,z0,TS=d['nx'],d['nz'],d['x0'],d['z0'],d['T']; M=len(px); C=16
def H(x,z,A=GR):
    x=np.asarray(x,float)/16-x0; z=np.asarray(z,float)/16-z0; i=np.clip(np.floor(x).astype(int),0,nx-2); j=np.clip(np.floor(z).astype(int),0,nz-2); a,b=np.clip(x-i,0,1),np.clip(z-j,0,1); p,q,r,t=A[j,i],A[j,i+1],A[j+1,i],A[j+1,i+1]
    return np.where(a>=b,p+a*(q-p)+b*(t-q),p+b*(r-p)+a*(t-r))
polys=lambda q:[] if q.is_empty else [q] if q.geom_type=='Polygon' else [p for a in getattr(q,'geoms',[]) for p in polys(a)]
# round the corners of the drawn centre lines
E3=d['E3']; r=np.arange(len(E3)); l1=np.hypot(*(px[E3[:,1]]-px[E3[:,0]]).T).clip(1); l2=np.hypot(*(px[E3[:,2]]-px[E3[:,1]]).T).clip(1)
D3=sp.csr_matrix((np.r_[1/l1,-1/l1-1/l2,1/l2],(np.r_[r,r,r],E3.T.ravel())),shape=(len(E3),M)); w=np.ones(M); w[d['street']]=1e4
A=(sp.diags(w)+D3.T@D3*260).tocsc(); lu=sl.splu(A); px=np.stack([lu.solve(w*px[:,k]) for k in(0,1)],1); print('lines moved by at most',np.hypot(*(px-d['px']).T).max().round(2)); g=H(*px.T); g=np.where(g<1.5,np.maximum(g,2.6),g)
near_street=np.full(M,1e9); near_street[d['street']]=0; end=np.zeros(M,bool); deg=collections.Counter(n for w in X for n in w['s'][1:-1] for _ in(0,1)); [deg.update((w['s'][0],w['s'][-1])) for w in X]
st=set(d['street'])
for w in X:
    s=np.array(w['s']); seg=np.r_[0,np.cumsum(np.hypot(*np.diff(px[s],axis=0).T))]; w['L']=seg
for _ in range(3):
    for w in X:
        s=w['s']; a,b=near_street[s[0]],near_street[s[-1]]; L=w['L']; near_street[s]=np.minimum(near_street[s],np.minimum(a+L,b+L[-1]-L))
# where a street goes down it leaves the ground gently
rel=h-g; ld=d['ld'].copy()
for w in X:
    if w['k']=='lead': ld[w['s']]=True
for w in X:
    if w['k']!='lead': ld[w['s'][1:-1]]=False
rel=np.where(ld&(np.abs(rel)<9),np.sign(rel)*np.maximum(0,np.abs(rel)-.18),rel); rel[[n for n in st]]*=0; k=np.clip(near_street/14,0,1); rel*=k; h=g+rel
# ribbons
strong=collections.defaultdict(list)
for w in X: strong[w['s'][0]].append((w['s'][1],w)); strong[w['s'][-1]].append((w['s'][-2],w))
UND=lambda t:t.get('tunnel') in('yes','covered')
segs=[]   # way, a, b, corners
# A road that forks (or takes in another) is shared out side by side among its branches, which then draw apart: lanes peel off, as they do.
FORK={}; at_=collections.defaultdict(list)
for j,w in enumerate(X): at_[w['s'][0]].append((j,1)); at_[w['s'][-1]].append((j,-1))
def along(j,e,m=None):   # points of a way walking away from one of its ends, and how far
    w=X[j]; s=np.array(w['s'])[::e]; L=w['L'] if e>0 else w['L'][-1]-w['L'][::-1]; return px[s],L
def spot(j,e,m): p,L=along(j,e); m=min(m,L[-1]); return np.array([np.interp(m,L,p[:,0]),np.interp(m,L,p[:,1])])
forks=0
for n,ws in at_.items():
    if len(ws)<3 or len({j for j,e in ws})<len(ws): continue
    ws=sorted(ws,key=lambda q:-X[q[0]]['hw']); W0=ws[0]; rest=ws[1:]; d0=spot(*W0,14)-px[n]; d0/=np.hypot(*d0)+1e-9
    ds=[spot(*q,14)-px[n] for q in rest]; ds=[v/(np.hypot(*v)+1e-9) for v in ds]
    if any(-(v@d0)<.88 for v in ds) or X[W0[0]]['lanes']<2 or near_street[n]<2: continue
    if sum(X[q[0]]['lanes'] for q in rest)<X[W0[0]]['lanes'] and sum(X[q[0]]['hw'] for q in rest)<.8*X[W0[0]]['hw']: continue
    r=np.array([d0[1],-d0[0]]); lat=[(spot(*q,45)-px[n])@r for q in rest]; o=np.argsort(lat); HW=X[W0[0]]['hw']; hs=np.array([X[rest[i][0]]['hw'] for i in o]); f=np.clip(HW/hs.sum(),.86,1.5); hs=hs*f; edge=np.r_[0,np.cumsum(2*hs)]; mid=(edge[1:]+edge[:-1])/2-hs.sum()
    if hs.sum()>HW+.05: k_=(HW-hs)/np.where(np.abs(mid)>.01,np.abs(mid),1); mid=np.clip(mid,-(HW-hs),HW-hs)   # too many lanes for it: they overlap a little
    FORK[(W0[0],W0[1])]=(HW,0,None,0); forks+=1; order=[rest[i] for i in o]
    for m,q in enumerate(order):   # the nearest neighbour decides how soon it may go back to its own line
        nb=[order[t] for t in (m-1,m+1) if 0<=t<len(order)]; need=[abs(mid[t]-mid[m]) for t in (m-1,m+1) if 0<=t<len(order)]
        FORK[q]=(hs[m],mid[m]*(1 if q[1]>0 else -1),list(zip(nb,need)),0)
print('forks',forks)
def shift(j,w):
    L=w['L']; sh=np.zeros(len(L))
    for e in (1,-1):
        f=FORK.get((j,e))
        if not f or f[2] is None or not f[1]: continue
        p,D=along(j,e); far=np.zeros(len(D))+1; 
        for q,need in f[2]:
            other=LineString(along(*q)[0]); sep=shapely.distance(shapely.points(p),other); far=np.minimum(far,np.where(D>=0,np.clip(1-sep/max(need,.5),0,1),0))
        R_=min(110,L[-1]); t=np.clip(1-D/R_,0,1); v=np.minimum(far,t*t*(3-2*t)); v=np.minimum.accumulate(v)*f[1]; sh+=v if e>0 else v[::-1]
    return sh
for j,w in enumerate(X):
    s=np.array(w['s']); p=px[s]; L=w['L']; hw=np.full(len(s),w['hw'])
    def on(n,o):
        u=px[n]-px[o]; best=(-.85,None)
        for m,x in strong[n]:
            if x is w: continue
            v=px[m]-px[n]; c=(u@v)/(np.hypot(*u)*np.hypot(*v)+1e-9)
            if c>.85 and (best[1] is None or c>best[0]): best=(c,(m,x))
        return best[1]
    a=on(s[0],s[1]); b=on(s[-1],s[-2]); R=min(40,L[-1]/2)
    if a and abs(a[1]['hw']-w['hw'])<8: hw=hw+(a[1]['hw']-w['hw'])/2*np.clip(1-L/max(R,1),0,1)
    if b and abs(b[1]['hw']-w['hw'])<8: hw=hw+(b[1]['hw']-w['hw'])/2*np.clip(1-(L[-1]-L)/max(R,1),0,1)
    for e_,at0 in ((1,L),(-1,L[-1]-L)):
        f=FORK.get((j,e_))
        if f: hw0=np.full(len(s),w['hw']) if (a if e_>0 else b) else hw; R2=min(60,L[-1]/2); hw=np.where(at0<max(R,R2),w['hw']+(f[0]-w['hw'])*np.clip(1-at0/max(R2,1),0,1),hw)
    P0=px[a[0]] if a else p[0]-(p[1]-p[0]); P1=px[b[0]] if b else p[-1]+(p[-1]-p[-2]); q=np.vstack([P0,p,P1]); u=np.diff(q,axis=0); u/=np.hypot(*u.T)[:,None]+1e-9; t=u[:-1]+u[1:]; t/=np.hypot(*t.T)[:,None]+1e-9; cs=np.clip((t*u[1:]).sum(1),.6,1); N=np.stack([-t[:,1],t[:,0]],1)   # to the right of the run (z is south)
    p=p+N*shift(j,w)[:,None]; w['q']=p; w['N']=N; w['hws']=hw; Rr=p+N*(hw/cs)[:,None]; Ll=p-N*(hw/cs)[:,None]; w['R'],w['Lf']=Rr,Ll
    for i in range(len(s)-1): segs.append((j,s[i],s[i+1],Polygon([Ll[i],Rr[i],Rr[i+1],Ll[i+1]]),hw[i],hw[i+1]))
PA=np.vstack([w['q'][:-1] for w in X]); PB=np.vstack([w['q'][1:] for w in X]); Q=np.array([shapely.make_valid(x[3]) for x in segs]); QT=STRtree(Q); SA=np.array([x[1] for x in segs]); SB=np.array([x[2] for x in segs]); SJ=np.array([x[0] for x in segs]); SH=np.array([(x[4]+x[5])/2 for x in segs]); tunnel=np.array([UND(w['t']) for w in X]); brid=np.array([w['t'].get('bridge') not in(None,'no') and w['k']=='way' or bool(w['over']) for w in X]); fast=np.array([w['t']['highway'] in('trunk','motorway') for w in X]); lead=np.array([w['k']=='lead' for w in X])
SR=np.array([(rel[a]+rel[b])/2 for a,b in zip(SA,SB)]); hm=(h[SA]+h[SB])/2
# a street leading down only leaves the ordinary ground where it is really lower
live=~(lead[SJ]&(np.minimum(rel[SA],rel[SB])>-.02)&(np.maximum(rel[SA],rel[SB])<.02))
live|=H(*((px[SA]+px[SB])/2).T)<1.5
# beside the tram's own strip the lanes go on as one surface, also where a street joins them on the ground
ql=np.array([bool(w['t'].get('quiet') and not w.get('apart')) for w in X])[SJ]&lead[SJ]&live; dr=px[SB]-px[SA]; dr=dr/(np.hypot(*dr.T)+1e-9)[:,None]
if ql.any():
    QL=np.flatnonzero(ql); c_=np.flatnonzero(~live&lead[SJ]); a_,b_=STRtree(Q[QL]).query(Q[c_],predicate='dwithin',distance=5); live[c_[a_[np.abs((dr[c_[a_]]*dr[QL[b_]]).sum(1))>.95]]]=True
raisedlead=lead[SJ]&(np.maximum(rel[SA],rel[SB])>=.02)&~np.array([False]*len(SJ))
near_over=set(); 
for w in X:
    if w['over']: near_over|={w['s'][0],w['s'][-1]}
print('ribbons',len(segs),'live',int(live.sum()),round(time.time()-t0,1))
# medians: what lies between two carriageways on one level
def gaps(sel,rad): 
    U=unary_union([Q[i].buffer(.01) for i in np.flatnonzero(sel)]); F=U.buffer(rad,quad_segs=3,join_style=2,mitre_limit=2).buffer(-rad-.02,quad_segs=3,join_style=2,mitre_limit=2).difference(U.buffer(.005)); return [p for p in polys(F) if p.area>.6]
big=np.array([w['t']['highway'] in('trunk','motorway','trunk_link','motorway_link') for w in X])[SJ]
gp=gaps(live&big&~brid[SJ],4)+gaps(live&big&(SR<-2.5)&fast[SJ],7.5)+gaps(live&~big&~brid[SJ],1.2)+gaps(live&brid[SJ],.7)
AP=np.array([bool(w.get('apart')) for w in X]); qt=np.array([bool(w['t'].get('quiet') and not w.get('apart')) for w in X])[SJ]&live
if qt.any(): one_=qt|live&~big&~AP[SJ]&shapely.dwithin(Q,unary_union(list(Q[qt])),5); gp=[p for p in gp if not one_[QT.query(p.buffer(.3),predicate='intersects')].any()]+gaps(live&brid[SJ]&~one_,.7)+gaps(one_,2.7)   # the parts of one bridge and what leads onto it: one deck from railing to railing
print('gaps',len(gp),round(sum(p.area for p in gp)),round(time.time()-t0,1)); GT=STRtree(gp)
# the bridges of ordinary streets over a cutting: from wall to wall, and joined where only a slit would be left between them
low=np.flatnonzero(live&~tunnel[SJ]&((h[SA]-g[SA]+h[SB]-g[SB])/2<-2)); LQ=STRtree(Q[low]); OBp=[]; ids_={w['id'] for w in X}
for o in d['OB']:
    if o['id'] in ids_: continue
    p=np.array(LineString(o['p']).coords); hw=max(1.6,o['hw']-.4); near_=low[LQ.query(LineString(p).buffer(hw+14))]
    if len(near_):
        tr=unary_union(list(Q[near_])+[f for f in gp if f.distance(LineString(p))<hw+10]).buffer(.05)
        for e_ in (0,1):
            q=p if e_ else p[::-1]; u=q[-1]-q[-2]; u/=np.hypot(*u)+1e-9; n_=np.array([-u[1],u[0]]); ext=0
            for t in np.arange(0,9,.5):
                if any(tr.contains(Point(*(q[-1]+u*t+n_*k*hw*.9))) for k in(-1,0,1)): ext=t+.6
                else: break
            else: ext=0
            if ext: p=np.vstack([q,q[-1]+u*ext]); p=p if e_ else p[::-1]
    OBp.append(LineString(p).buffer(hw,cap_style=2))
OT=STRtree(OBp); add=[]
for i,p in enumerate(OBp):
    k=[j for j in OT.query(p.buffer(4.9)) if j>i]
    for j in k:
        q=unary_union([p,OBp[j]]); f=q.buffer(2.4,join_style=2).buffer(-2.42,join_style=2).difference(q); add+=[z.buffer(.03) for z in polys(f) if z.area>.4]
print('street bridges',len(OBp),'joints',len(add)); OBp+=add; OT=STRtree(OBp)
class Cell:
    __slots__=('q','a','b','hw','j','own')
    def __init__(s,q,own=None):
        q=np.asarray(q); k=np.hypot(*(PB[q]-PA[q]).T)>.05; q=q[k] if k.any() else q   # a piece without length seems to lie next to everything
        s.q=q; s.a=PA[q]; s.b=PB[q]; s.hw=SH[q]; s.j=SJ[q]; s.own=None
        m=np.isin(s.j,own) if own else np.zeros(len(q),bool)
        if m.any(): on=np.r_[SA[q[m]],SB[q[m]]]; s.own=m|np.isin(SA[q],on)|np.isin(SB[q],on)   # and what they go on into
    def __call__(s,P,ref):
        """height of the road at points P: that of the road one is on, eased into those beside it that lie less than a metre higher or lower"""
        P=np.asarray(P,float).reshape(-1,2); m=s.own
        if m is None: m=np.abs(hm[s.q]-ref)<2.1
        if not m.any(): m=np.abs(hm[s.q]-ref)<=np.abs(hm[s.q]-ref).min()+.5
        a,b,q,hw=s.a,s.b,s.q,s.hw; ab=b-a; l2=(ab**2).sum(1)+1e-9; t=((P[:,None]-a)*ab).sum(2)/l2; tc=t.clip(0,1); l=np.sqrt(l2); side=np.abs((P[:,None]-a)[...,0]*ab[:,1]-(P[:,None]-a)[...,1]*ab[:,0])/l; over=np.maximum(0,np.maximum(-t,t-1))*l; dd=np.maximum(0,side-hw)+over
        hs=h[SA[q]]+(h[SB[q]]-h[SA[q]])*tc; me=np.where(m,dd+.3*side/hw,1e9).argmin(1); k=np.clip((np.abs(hs-hs[np.arange(len(P)),me][:,None])-.1)/.5,0,1)
        wt=(1-k*k*(3-2*k))/(1+(dd/.6)**4); # one voice for each road: the nearest of its pieces speaks loudest
        for k in np.unique(s.j): c=s.j==k; best=dd[:,c].min(1,keepdims=True); wt[:,c]*=np.exp(-(dd[:,c]-best)*3)
        wt[np.arange(len(P)),me]+=1e-9
        W=wt.sum(1); f=(wt*hs).sum(1)/W; gg=(wt*(g[SA[q]]+(g[SB[q]]-g[SA[q]])*tc)).sum(1)/W; ns=(wt*(near_street[SA[q]]+(near_street[SB[q]]-near_street[SA[q]])*tc)).sum(1)/W; le=(wt*lead[s.j]).sum(1)/W
        r=f-gg; k=np.clip((np.abs(r)-.25)/2,0,1); k=1-k*k*(3-2*k); lim=np.maximum(.3,np.where(le>.5,5,5*np.clip(1-ns/22,0,1))); gh=H(*P.T); y=f+k*np.where(gh<1.5,0,np.clip(gh-gg,-lim,lim))   # off the edge of the city's map there is no ground to follow
        return y
cells=collections.defaultdict(list)
bb=shapely.bounds(Q)
for i in np.flatnonzero(live):
    a=bb[i]
    for u in range(int(a[0]//C),int(a[2]//C)+1):
        for v in range(int(a[1]//C),int(a[3]//C)+1):
            if (u*C//400,v*C//400) in TS: cells[u,v].append(i)
for k,p in enumerate(gp):
    a=p.bounds
    for u in range(int(a[0]//C),int(a[2]//C)+1):
        for v in range(int(a[1]//C),int(a[3]//C)+1):
            if (u*C//400,v*C//400) in TS and p.intersects(box(u*C,v*C,u*C+C,v*C+C)): cells[u,v]
keys=sorted(cells); print('cells',len(keys),round(time.time()-t0,1))
parts=[]   # cell key, eval, ref height, covered, bridge, median, polygon
def work(ks):
    out=[]
    for u,v in ks:
        B=box(u*C,v*C,u*C+C,v*C+C); near=QT.query(B.buffer(9)); near=near[live[near]]
        if not len(near): continue
        E=Cell(near); P=collections.defaultdict(list)
        for i in cells[u,v]: P[SJ[i]].append(i)
        L=[]
        for j,q in P.items():
            p=shapely.intersection(unary_union(Q[q]),B)
            if p.area<.02: continue
            L.append([float(np.mean(hm[q])),j,p,Cell(np.array(q))])
        L.sort(key=lambda a:a[0]); up=list(range(len(L)))
        def root(i):
            while up[i]!=i: i=up[i]
            return i
        for i in range(len(L)):
            for k in range(i):
                if AP[L[i][1]]!=AP[L[k][1]]: continue
                if shapely.distance(L[i][2],L[k][2])>.3: continue
                x=shapely.intersection(L[i][2],L[k][2]); c=x.representative_point() if x.area>.05 else shapely.shortest_line(L[i][2],L[k][2]).centroid; c=[[c.x,c.y]]
                if abs(L[i][3](c,L[i][0])[0]-L[k][3](c,L[k][0])[0])<.5: up[root(i)]=root(k)
        G=collections.defaultdict(list); [G[root(i)].append(a) for i,a in enumerate(L)]; G=list(G.values())
        fill=[shapely.intersection(gp[k].buffer(.06),B) for k in GT.query(B,predicate='intersects')]; fill=[f for f in fill if f.area>.02]
        refs=[float(np.mean([a[0] for a in c])) for c in G]
        extra=[[] for _ in G]
        for f in fill:
            q=near[shapely.distance(Q[near],f)<3]; 
            if not len(q): q=near
            hs=hm[q]
            if np.ptp(hs)>1.8: 
                lo=q[hs<hs.min()+1.5]; q=lo
            r=float(np.mean(hm[q])); k=sorted((i for i,x in enumerate(refs) if abs(x-r)<2),key=lambda i:min((shapely.distance(a[2],f) for a in G[i]),default=9))
            if k: extra[k[0]].append((f,q))
            else: refs.append(r); G.append([]); extra.append([(f,q)])
        cu_cut=1; every=near
        for c,r,ex in zip(G,refs,extra):
            near=every[AP[SJ[every]]==(bool(c) and bool(AP[c[0][1]]))]; near=near if len(near) else every; own=[a[1] for a in c]; E=Cell(near,own)   # a walkway with a height of its own and the cars beside it do not share theirs
            cov=[a[2] for a in c if tunnel[a[1]]]+[f for f,q in ex if tunnel[SJ[q]].mean()>.5]; opn=[a[2] for a in c if not tunnel[a[1]]]; med=[f for f,q in ex if tunnel[SJ[q]].mean()<=.5]
            if cu_cut is not None and len(G)>1:
                me=[a[2] for a in c]; up_=[a[2] for x,rr in zip(G,refs) if x is not c and 0<rr-r<4 for a in x]
                if up_ and me:
                    z=unary_union(up_); cov=[q.difference(z) for q in cov]; opn=[q.difference(z) for q in opn]; med=[q.difference(z) for q in med]
            cu=unary_union(cov) if cov else Polygon(); ou=unary_union(opn).difference(cu) if opn else Polygon(); mu=unary_union(med).difference(cu).difference(ou) if med else Polygon()
            if qt[near].any() and not mu.is_empty: z=mu.buffer(2,join_style=2).buffer(-2,join_style=2).intersection(ou); mu=unary_union([mu,z]); ou=ou.difference(z)   # the strip beside the tram is not nibbled by its bends
            ctr=np.array([[u*C+C/2,v*C+C/2]]); y=E(ctr,r)[0]; lids=[]
            for k in OT.query(B,predicate='intersects'):
                z=OBp[k].intersection(unary_union([ou,mu]))
                if z.area>.3:
                    z=[[z.centroid.x,z.centroid.y]]
                    if E(z,r)[0]-H(*z[0])<-2.3: lids.append(OBp[k])
            br=bool(c) and np.mean([brid[a[1]] for a in c])>.5
            for kind,p in((0,ou),(2,mu)):
                if p.is_empty: continue
                if lids: 
                    l=unary_union(lids); x=p.intersection(l); p=p.difference(l)
                    out+=[((u,v),near,r,True,False,kind,q,own) for q in polys(x) if q.area>.02]
                out+=[((u,v),near,r,False,br,kind,q,own) for q in polys(p) if q.area>.02]
            out+=[((u,v),near,r,True,False,0,q,own) for q in polys(cu) if q.area>.02]
    return out
if __name__=='__main__':
    from multiprocessing import Pool,cpu_count
    n=cpu_count(); chunks=[keys[i:i+300] for i in range(0,len(keys),300)]
    with Pool(n) as pool: parts=[p for q in pool.map(work,chunks,chunksize=1) for p in q]
    print('parts',len(parts),round(time.time()-t0,1),n)
    pickle.dump(dict(parts=parts,X=[{k:v for k,v in w.items()} for w in X],px=px,h=h,g=g,rel=rel,near_street=near_street),open(S+'b.pkl','wb')); print(round(time.time()-t0,1))
