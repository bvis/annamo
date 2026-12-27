# every chosen photo flattened onto every front it is chosen for, one photo at a time
from views import *
from multiprocessing import Pool
import time
PPM=40; UP=1.6; DOWN=.2; SIDE=1.2
V=poses(); XY=np.array([(v['x'],v['z']) for v in V]); F,S=fronts(); W_=np.array([v['w'] for v in V])
ONLY=set(json.load(open(D+'only.json'))) if os.path.exists(D+'only.json') else None
def choose(most=22):
    """for every front the photos that between them show each part of it best"""
    J=C.defaultdict(list); info={}
    for f in F:
        if f['L']<3 or f['h']<6 or ONLY is not None and f['i'] not in ONLY: continue
        e=(f['q']-f['p'])/f['L']; n=np.array([e[1],-e[0]]); nu=int(np.clip(f['L']/1.5,5,14)); u=np.linspace(.05,.95,nu)*f['L']; v=np.array([1.2,f['h']*.35,f['h']*.65,f['h']*.95]); foot=f['p']+u[:,None]*e; R=[]
        for o,s,i in pick(f,V,XY,S):
            p=V[i]; d=foot-XY[i]; dh=np.hypot(*d.T); obl=o/dh; free=np.array([obl[a]>.2 and len(S.query(LineString([tuple(XY[i]),tuple(foot[a]+n*.4)]),predicate='intersects'))==0 for a in range(nu)])
            if not free.any(): continue
            up=f['y']+v-p['y']; dist=np.sqrt(dh[:,None]**2+up[None]**2); g=free[:,None]*np.minimum(1,p['ppr']/dist*obl[:,None]/32)*np.sqrt(obl[:,None])*(dh[:,None]/dist)**.6
            if p['cam']:
                q=[p['R'][k,0]*d[:,0,None]-p['R'][k,1]*d[:,1,None]+p['R'][k,2]*up[None] for k in range(3)]; g=g*project(p['cam'],q,p['w'],p['h'])[2]
            if g.mean()>.03: R.append((o,s,i,g))
        G=[]; have=np.zeros((nu,4)); left=list(range(len(R)))
        while left and len(G)<most:
            sc=[(R[a][3]/(1+have)).mean() for a in left]; b=int(np.argmax(sc)); a=left.pop(b); r=R[a]
            if sc[b]<.012: break
            if any(math.hypot(r[0]-R[g][0],r[1]-R[g][1])<.9 for g in G): continue
            G.append(a); have+=r[3]
        n2=np.zeros((nu,4))
        for a in G: n2+=R[a][3]>.12
        if len(G)>=2 and (n2>=2).mean()>.5:
            info[f['i']]=[(V[i]['id'],round(o,2),round(s,2),round(float(g.mean()),3),V[i]['u'],round(V[i]['ppr'])) for o,s,i,g in (R[a] for a in G)]
            for a in G: J[R[a][2]].append(f['i'])
    return J,info
def run(a):
    i,L=a; im=load(V[i]['id'],(V[i]['w'],V[i]['h'])); n=0
    if im is None: return 0
    for q in L:
        f=F[q]; d=f'{D}v/{q}'; os.makedirs(d,exist_ok=True); o=flatv(V[i],im,f,PPM,f['h']+UP,-DOWN,0,-SIDE,f['L']+SIDE); cv2.imwrite(f"{d}/{V[i]['id']}.jpg",o,[cv2.IMWRITE_JPEG_QUALITY,93]); n+=1
    return n
if __name__=='__main__':
    t0=time.time(); J,info=choose(); json.dump(info,open(D+'info.json','w')); print(len(info),'fronts',sum(map(len,J.values())),'views from',len(J),'photos',round(time.time()-t0),'s',flush=True); print('views each',np.percentile([len(v) for v in info.values()],[5,25,50,75]),'length',round(sum(F[i]['L'] for i in info)),'m',flush=True)
    json.dump([V[i]['id'] for i in J],open(D+'want.json','w')); n=0
    if 'list' in sys.argv: sys.exit()
    with Pool(4) as p:
        for k,x in enumerate(p.imap_unordered(run,J.items(),chunksize=4)):
            n+=x
            if k%200==0: print(k,n,round(time.time()-t0),'s',flush=True)
    print('done',n,round(time.time()-t0),'s',flush=True)
