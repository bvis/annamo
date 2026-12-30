# stage C: triangles, edges (walls, barriers, mouths) and paint, per square of 400 m
from paths import *
from ribbons import *
import mapbox_earcut as ec
b=pickle.load(open(S+'b.pkl','rb')); parts=b['parts']; T0=time.time()
GEO=[p[6] for p in parts]; TREE=STRtree(GEO); EV=[None]*len(parts); REF=[p[2] for p in parts]
def ev(i,P):
    if EV[i] is None: EV[i]=Cell(parts[i][1],parts[i][7])
    return EV[i](P,REF[i])
def ceil(P,y): gh=H(*np.asarray(P).T); return np.where(gh-y<6.4,np.maximum(gh-.75,y+2.7),y+5.55)
OPEN=[i for i,p in enumerate(parts) if not p[3]]; OPT=STRtree([GEO[i] for i in OPEN])
def ring(r):   # a cell's outline with no step longer than 4.1 m
    c=np.array(r.coords); o=[]
    for a,b_ in zip(c,c[1:]):
        l=np.hypot(*(b_-a)); 
        if l<1e-4: continue
        n=max(1,int(np.ceil(l/8.2))); o+= [a+(b_-a)*k/n for k in range(n)]
    return np.array(o)
def work2(rg):
    V=[];S0=[]
    for i in range(*rg):
        cell,near,ref,cov,br,kind,p,_=parts[i]; p=shapely.set_precision(p,.01)
        for p in polys(p):
            R=[ring(p.exterior)]+[ring(r) for r in p.interiors]; R=[r for r in R if len(r)>2]
            if not R: continue
            v=np.vstack(R); e=np.cumsum([len(r) for r in R]).astype(np.uint32); t=ec.triangulate_float64(v,e).reshape(-1,3)
            if not len(t): continue
            y=ev(i,v); c=ceil(v,y) if cov else None; sh=None
            if cov: dd=np.array([shapely.distance(shapely.points(*q),GEO[OPEN[OPT.nearest(shapely.points(*q))]]) for q in v[::1]]); sh=np.round(100*np.exp(-dd/11)).astype(int)
            A=((v[t[:,1]]-v[t[:,0]])[:,0]*(v[t[:,2]]-v[t[:,0]])[:,1]-(v[t[:,1]]-v[t[:,0]])[:,1]*(v[t[:,2]]-v[t[:,0]])[:,0]); t=np.where((A<0)[:,None],t[:,[0,2,1]],t)[np.abs(A)>1e-4]
            V.append((i,v,y,c,sh,t))
        # edges
        q=parts[i][6]
        for ri,r in enumerate([q.exterior,*q.interiors]):
            c=np.array(shapely.geometry.polygon.orient(Polygon(r)).exterior.coords); inner=ri>0
            for a,b_ in zip(c,c[1:]):
                l=np.hypot(*(b_-a)); 
                if l<.05: continue
                n=max(1,int(np.ceil(l/8.2))); nn=np.array([b_[1]-a[1],-(b_[0]-a[0])])/l   # outward, of a ring that runs counter-clockwise in x,z
                if inner: nn=-nn
                for k in range(n): S0.append((i,*(a+(b_-a)*k/n),*(a+(b_-a)*(k+1)/n),*nn))
    S0=np.array(S0); mid=(S0[:,1:3]+S0[:,3:5])/2+S0[:,5:7]*.12; W_=[]
    hit=collections.defaultdict(list)
    for a,b_ in TREE.query(shapely.points(mid),predicate='intersects').T: hit[a].append(b_)
    for a,b_ in TREE.query(shapely.points(mid+S0[:,5:7]*.4),predicate='intersects').T:
        if a not in hit and b_!=S0[a,0]: hit[a].append(b_)   # a slit that a foot would not fit in is no edge
    for k,s in enumerate(S0):
        skip=False
        i=int(s[0]); A,B_=s[1:3],s[3:5]; y=ev(i,[A,B_]); cov=parts[i][3]; br=parts[i][4]; o=hit.get(k,[]); same=None; low=None
        m=mid[k:k+1]; ym=float(y.mean())
        for j in o:
            if j==i: same=j; continue
            z=float(ev(j,m)[0])
            if abs(z-ym)<.9 and (same is None or not parts[j][3]): same=j
            elif not parts[j][3] and (low is None or z<low) and z<ym: low=z
            elif not parts[j][3] and not parts[j][4] and .9<=z-ym<7: skip=True
        gh=H(*np.array([A,B_]).T)
        if same is not None:
            if cov and not parts[same][3]: c=ceil([A,B_],y); W_.append((4,A,B_,s[5:7],c,gh,y))
            elif br and not parts[same][4] and not parts[same][3]: W_.append((8,A,B_,s[5:7],y-1.1,y,y))
            continue
        if skip and not cov: continue
        if cov: W_.append((3,A,B_,s[5:7],y,ceil([A,B_],y),y)); continue
        go=gh if low is None else np.array([low,low])
        W_.append((9,A,B_,s[5:7],y,go,np.array([br,low is not None],float)))
    return V,W_
def job(a): return work2(a)
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as pool: R=pool.map(job,[(i,min(i+700,len(parts))) for i in range(0,len(parts),700)],chunksize=1)
    V=[v for r in R for v in r[0]]; E=[w for r in R for w in r[1]]
    print('triangles',sum(len(v[5]) for v in V),'corners',sum(len(v[1]) for v in V),'edges',collections.Counter(e[0] for e in E),round(time.time()-T0,1)); pickle.dump((V,E),open(S+'c.pkl','wb'))
