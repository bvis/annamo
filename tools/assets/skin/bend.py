# the last decimetres: every few steps the walk may shift and turn a little so that its points settle on the walls
from fit3 import *
from multiprocessing import Pool
FI=json.load(open(D+'fit3.json')); A_=np.array([s[0] for s in SEG]); B_=np.array([s[1] for s in SEG]); LS=np.hypot(*(B_-A_).T); EE=(B_-A_)/LS[:,None]; NN=np.stack([EE[:,1],-EE[:,0]],1); TH=np.arctan2(EE[:,1],EE[:,0])%math.pi
def go(k):
    r=FI.get(k)
    if not r: return k,None
    ids,R,O,X,_=cluster(k); g=r['g']; o=place(r,O); order=np.argsort([i[1] for i in ids]); pos=np.empty(len(ids),int); pos[order]=range(len(ids))
    q=pts(X,O)
    if q is None: return k,None
    p,w,th=q; p=place(r,p); th=(th+r['a'])%math.pi; d,j=cKDTree(o).query(p); s=pos[j].astype(float)
    nk=max(2,len(ids)//8+1); ks=np.linspace(0,len(ids)-1,nk); oo=o[order]
    def basis(s): t=np.clip(s/(len(ids)-1)*(nk-1),0,nk-1-1e-6); i=t.astype(int); f=t-i; return i,f
    cen=np.stack([np.interp(ks,range(len(ids)),oo[:,0]),np.interp(ks,range(len(ids)),oo[:,1])],1); U=np.zeros((nk,3)); near=np.flatnonzero((np.minimum(A_,B_)<p.max(0)+5).all(1)&(np.maximum(A_,B_)>p.min(0)-5).all(1))
    def warp(P,s,U): 
        i,f=basis(s); out=0
        for a,wt in((i,1-f),(i+1,f)): v=P-cen[a]; out=out+wt[:,None]*(np.stack([v[:,0]-U[a,2]*v[:,1],v[:,1]+U[a,2]*v[:,0]],1)+U[a,:2]+cen[a])
        return out
    hist=[]
    for it in range(14):
        lim=1.6 if it<4 else 1.0 if it<9 else .6; P=warp(p,s,U); best=np.full(len(P),9.); bi=np.zeros(len(P),int); sg=np.zeros(len(P))
        for m in near:
            v=P-A_[m]; u=v@EE[m]; n=v@NN[m]; ok=(u>-.5)&(u<LS[m]+.5)&(np.abs((th-TH[m]+math.pi/2)%math.pi-math.pi/2)<.3)&(np.abs(n)<best); best[ok]=np.abs(n[ok]); bi[ok]=m; sg[ok]=n[ok]
        ok=best<lim; W=w[ok]*(1-(best[ok]/lim)**2)**2; hist.append((ok.mean(),np.average(best[ok],weights=W) if ok.any() else 9)); i,f=basis(s[ok]); J=np.zeros((ok.sum(),nk*3)); n=NN[bi[ok]]; rows=np.arange(ok.sum())
        for a,wt in((i,1-f),(i+1,f)): v=p[ok]-cen[a]; J[rows,a*3]+=wt*n[:,0]; J[rows,a*3+1]+=wt*n[:,1]; J[rows,a*3+2]+=wt*(-v[:,1]*n[:,0]+v[:,0]*n[:,1])
        y=-(sg[ok]-(J@U.ravel())); H=J.T@(J*W[:,None]); b=J.T@(y*W)
        def pen(row,wt,t=0): nonlocal H,b; row=np.array(row); H+=wt*np.outer(row,row); b+=wt*row*t
        for a in range(nk):
            for c in range(3):
                e=np.zeros(nk*3); e[a*3+c]=1; pen(e,.6 if c<2 else 400)
                if a+1<nk:
                    e=np.zeros(nk*3); e[a*3+c]=1; e[a*3+3+c]=-1
                    if c<2: pen(e,25)
                    else: pen(e,6000)
        U=np.linalg.solve(H,b).reshape(nk,3)
    S=pos.astype(float); o2=warp(o,S,U); i,f=basis(S); turn=r['a']+U[i,2]*(1-f)+U[i+1,2]*f
    # height of the camera above the ground beside it
    Xp=place(r,X); hh=(X[:,2]); eye=[]; T=cKDTree(Xp)
    for n in range(len(ids)):
        nb=np.array(T.query_ball_point(o[n],7)); z=(hh[nb]-O[n,2])*g if len(nb) else np.array([]); z=z[(z<-.95)&(z>-3.6)]
        if len(z)>25: H_,e=np.histogram(z,np.arange(-3.6,-1,.1)); H_=np.convolve(H_,[1,1,1],'same'); eye.append(-(e[H_.argmax()]+.05))
        else: eye.append(np.nan)
    e=np.array(eye); 
    return k,dict(ids=[list(i) for i in ids],pos=o2.tolist(),turn=turn.tolist(),eye=[None if np.isnan(v) else float(v) for v in eye],g=g,before=hist[0],after=hist[-1],shift=float(np.abs(U[:,:2]).max()),near=float(np.median(best[best<.6])) if (best<.6).any() else 9)
if __name__=='__main__':
    t0=time.time(); K=[k for k in FI]; out={}
    with Pool(4) as p:
        for k,r in p.imap_unordered(go,K):
            if r: out[k]=r; e=np.array([v for v in r['eye'] if v]); print(k[:4],FI[k]['u'],len(r['ids']),'on a wall',round(float(r['before'][0]),2),'→',round(float(r['after'][0]),2),'mean gap',round(float(r['after'][1]),2),'largest bend',round(r['shift'],2),'eye',np.percentile(e,[20,50,80]).round(2) if len(e) else None,len(e),'size',round(r['g'],3))
    json.dump(out,open(D+'pose.json','w')); print(round(time.time()-t0),'s')
