from lib import *
sys.path.insert(0,walls.R+'/tools'); import heights
GR=heights.Ground(os.environ['CITY_RAW']+'/heights.npz'); EYE=dict(fra=1.95,qui=2.35,cco=2.6)   # others: measured on the ground points of their clouds
def poses():
    """every photo with its corrected place, turn and height"""
    PZ=json.load(open(D+'pose.json')); by={(p['sequence'],p['captured_at']):p for p in panos()}; import cloud; V=[]; see=C.defaultdict(list)
    for r in PZ.values():
        for i,e in zip(r['ids'],r['eye']):
            if e and tuple(i) in by: see[by[tuple(i)]['u']].append(e)
    eye={u:EYE.get(u) or (float(np.median(l)) if len(l)>15 else 1.6) for u,l in see.items()}; print('eyes',{u:(round(e,2),len(see[u])) for u,e in eye.items()})
    for k,r in PZ.items():
        ids,R,O,X,_=cloud.cluster(k); o=np.array(r['pos']); t=np.array([i[1] for i in r['ids']]); s=np.argsort(t); z=O[:,2]*r['g']; gz=GR(o[:,0],o[:,1]); u=next((by[tuple(i)]['u'] for i in r['ids'] if tuple(i) in by),None); cam=cloud.cams(k)
        if not u: continue
        d=(gz+eye.get(u,1.6)-z)[s]; n=len(d); sm=np.array([np.median(d[max(0,i-9):i+10]) for i in range(n)]); sm=np.convolve(np.pad(sm,4,'edge'),np.ones(9)/9,'valid'); y=np.empty(n); y[s]=z[s]+sm
        for i,key in enumerate(r['ids']):
            p=by.get(tuple(key))
            if not p: continue
            a=r['turn'][i]; c_,s_=math.cos(a),math.sin(a); Z=np.array([[c_,s_,0],[-s_,c_,0],[0,0,1.]])  # game turn is x east z south; the photo's world is x east y north
            V.append(dict(id=p['id'],u=u,k=k,t=p['captured_at'],x=float(o[i,0]),z=float(o[i,1]),y=float(y[i]),R=R[ids[i]]@Z.T,w=p['width'],h=p['height'],cam=cam.get(tuple(key)),ppr=p['width']/2/math.pi if tuple(key) not in cam else cam[tuple(key)]['f']*max(p['width'],p['height'])))
    return V
def pick(f,V,XY,S,reach=32,maxn=60):
    e=(f['q']-f['p'])/f['L']; n=np.array([e[1],-e[0]]); m=(f['p']+f['q'])/2; r=XY-m; o=r@n; s=r@e; gap=np.maximum(np.abs(s)-f['L']/2,0); d=np.hypot(o,gap); C=[]
    for i in np.flatnonzero((o>1.3)&(d<reach)&(o/np.maximum(d,.1)>.3)):
        c=tuple(XY[i]); t=[len(S.query(LineString([c,tuple(f['p']+e*f['L']*a+n*.4)]),predicate='intersects'))==0 for a in(.1,.5,.9)]
        if sum(t)>=1: C.append((float(o[i]),float(s[i]),int(i)))
    return C
def flatv(v,img,f,ppm,y1,y0=0,off=0,x0=0,x1=None):
    e=-(f['q']-f['p'])/f['L']; x1=f['L'] if x1 is None else x1; return flat(v,img,f['q']+e*x0,e,x1-x0,y0,y1,ppm,v['y']-f['y'],off)
if __name__=='__main__':
    V=poses(); XY=np.array([(v['x'],v['z']) for v in V]); F,S=fronts(); print(len(V),'photos placed'); T=[]
    for f in F:
        if f['L']<6 or f['h']<14: continue
        C=pick(f,V,XY,S)
        if len(C)>=12: T.append((f,C))
    print(len(T),'fronts seen well'); rng=np.random.default_rng(int(sys.argv[1])); rows=[]
    for q in rng.choice(len(T),5,replace=False):
        f,C=T[q]; C.sort(key=lambda c:abs(c[1])); far=[c for c in C if c[0]>9][:3]; nr=[c for c in C if c[0]<=9][:4]; r=[]
        for o,s,i in nr+far: r.append(cv2.resize(flatv(V[i],load(V[i]['id']),f,30,f['h']+2,-1),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
        print(f['i'],'L',round(f['L'],1),'h',f['h'],'views',len(C),[(round(o,1),round(s,1),V[i]['u']) for o,s,i in nr+far]); row=np.hstack(r)
        for y in range(0,row.shape[0],15): row[y:y+1,::40]=(0,0,255)
        rows.append(row)
    w=max(r.shape[1] for r in rows); cv2.imwrite('sk/t4.jpg',np.vstack([np.pad(r,((0,6),(0,w-r.shape[1]),(0,0))) for r in rows]))
