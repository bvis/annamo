import sys,json,math,collections as C,numpy as np,cv2,os; sys.dont_write_bytecode=True; cv2.setNumThreads(1)
D=os.environ['SKIN_WORK'].rstrip('/')+'/'; import walls; G=walls.G
from shapely.geometry import LineString
from shapely.strtree import STRtree
SQ=os.environ.get('SKIN_SQ','0_-3 1_-3 0_-2 1_-2 2_-3 2_-2 1_-4 0_-4 2_-4').split()
def panos():
    P=[p for p in json.load(open(D+'panos.json')) if p.get('computed_rotation')]; L=np.array([p['computed_geometry']['coordinates'] for p in P]); xy=G.many(L[:,0],L[:,1])
    for p,q in zip(P,xy): p['x'],p['z']=map(float,q); p['R']=cv2.Rodrigues(np.array(p['computed_rotation'],float))[0]; p['u']=p['creator']['username'][:3]+('' if p.get('is_pano',True) else '*')
    return P
def fronts():
    """street fronts: straight runs of one house's street walls. a is the left end as seen from the street"""
    W=walls.fronts(SQ); by=C.defaultdict(list)
    for w in W:
        if w[5]==0 and w[4]<20 and math.dist(w[:2],w[2:4])>.05: by[w[8]].append(w)
    F=[]
    for b,l in by.items():
        st=C.defaultdict(list); [st[w[0],w[1]].append(w) for w in l]; en={(w[2],w[3]) for w in l}; used=set()
        for w in [w for w in l if (w[0],w[1]) not in en]+l:
            if id(w) in used: continue
            c=[w]; used.add(id(w)); a0=math.atan2(w[3]-w[1],w[2]-w[0])
            while (n:=next((q for q in st.get((c[-1][2],c[-1][3]),[]) if id(q) not in used and abs((math.atan2(q[3]-q[1],q[2]-q[0])-a0+math.pi)%(2*math.pi)-math.pi)<.1),None)): c.append(n); used.add(id(n))
            L=math.dist(c[0][:2],c[-1][2:4]); h=max(q[6] for q in c)
            if L>2.5: F.append(dict(b=b,p=np.array(c[0][:2]),q=np.array(c[-1][2:4]),L=L,h=h,n=max(q[7] for q in c),y=c[0][9],steps=[(math.dist(c[0][:2],q[:2]),math.dist(c[0][:2],q[2:4]),q[6]) for q in c],key=c[0][10]))
    for i,f in enumerate(F): f['i']=i
    solid=STRtree([LineString([w[:2],w[2:4]]) for w in W if w[5]!=3 and w[4]<20 and math.dist(w[:2],w[2:4])>.3])
    return F,solid
def project(cam,q,w,h):
    """where directions q (right, down, ahead) fall in the picture of an ordinary or a wide lens, and whether they are in it"""
    X,Y,Z=q; l=np.hypot(X,Y)+1e-9; f,k1,k2=cam['f'],cam['k1'],cam['k2']
    if cam['type']=='fisheye': t=np.arctan2(l,Z); ok=t<1.35; s=t*(1+t*t*(k1+t*t*k2))/l
    else: ok=Z>.12*np.hypot(l,Z); z=np.where(ok,Z,1.); r2=np.minimum((l/z)**2,1.8); s=(1+r2*(k1+r2*k2))/z
    m=max(w,h); px=np.where(ok,f*s*X*m+w/2-.5,-9e3); py=np.where(ok,f*s*Y*m+h/2-.5,-9e3); return px,py,ok&(px>2)&(px<w-3)&(py>2)&(py<h-3)
def flat(p,img,a,e,L,y0,y1,ppm,eye,off=0,pos=None,side=0):
    """image of the upright plane through a along e, from y0 to y1 above the ground at the wall; off pushes the plane away"""
    n=np.array([e[1],-e[0]]); cx,cz=pos if pos is not None else (p['x'],p['z'])
    W=int(round((L+2*side)*ppm)); H=int(round((y1-y0)*ppm)); u=(np.arange(W)+.5)/ppm-side; v=y1-(np.arange(H)+.5)/ppm
    X=a[0]+e[0]*u-n[0]*off-cx; Y=-(a[1]+e[1]*u-n[1]*off-cz); R=p['R']; q=[R[k,0]*X[None]+R[k,1]*Y[None]+R[k,2]*(v-eye)[:,None] for k in range(3)]
    h,w=img.shape[:2]
    if p.get('cam'): px,py,_=project(p['cam'],q,w,h); return cv2.remap(img,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
    px=(np.arctan2(q[0],q[2])/(2*np.pi)+.5)*w-.5; py=(np.arctan2(q[1],np.hypot(q[0],q[2]))/np.pi+.5)*h-.5
    return cv2.remap(img,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR if ppm>w/2/np.pi/14 else cv2.INTER_AREA,borderMode=cv2.BORDER_WRAP)
def load(i,w=None):
    im=cv2.imread(f'{D}img/{i}.jpg')
    if im is not None and w and (im.shape[1]>im.shape[0])!=(w[0]>w[1]): im=cv2.imread(f'{D}img/{i}.jpg',cv2.IMREAD_COLOR|cv2.IMREAD_IGNORE_ORIENTATION)   # as the point cloud knows it
    return im
