# many views of one front -> one clean picture of it
from lib import *
import maxflow,time
np.seterr(all='ignore')
from maxflow.fastmin import aexpansion_grid
F,S=fronts(); INFO={int(k):v for k,v in json.load(open(D+'info.json')).items()}; PPM=40; UP=1.6; DOWN=.2; SIDE=1.2
def grad(g): g=cv2.GaussianBlur(g,(0,0),1); gx=cv2.Sobel(g,cv2.CV_32F,1,0); gy=cv2.Sobel(g,cv2.CV_32F,0,1); return np.stack([np.abs(gx),np.abs(gy)],-1)
def green(im):   # leaves: greener than anything a wall is
    x=im.astype(np.float32); b,g,r=x[...,0],x[...,1],x[...,2]; mx=x.max(-1)+1; return np.clip((g-np.maximum(b,r*.98))/mx*9,0,1)
def sky(im): x=im.astype(np.float32); return (x.min(-1)>236)|((x[...,0]>x[...,2]*1.12)&(x[...,0]>150)&(x[...,1]>x[...,2]))
def merge(q,dbg=False):
    f=F[q]; info=INFO[q]; A=[];M=[]
    for id_,o,s,sc,u,ppr in info:
        im=cv2.imread(f'{D}v/{q}/{id_}.jpg')
        if im is not None: A.append(im); M.append((o,s,sc,u,id_,ppr))
    H,W=A[0].shape[:2]; n=len(A); h2,w2=H//2,W//2; B=[cv2.resize(a,(w2,h2),interpolation=cv2.INTER_AREA) for a in A]
    # how well each view can see each spot: distance and slant
    yy=f['h']+UP-(np.arange(H//4)+.5)*4/PPM; xx=(np.arange(W//4)+.5)*4/PPM-SIDE; Q=[]
    for o,s,sc,u,_,ppr in M:
        along=f['L']/2-s; dx=xx[None]-along; dy=yy[:,None]-2; d=np.sqrt(dx**2+dy**2+o*o); Q.append(np.minimum(1,(ppr/d)*(o/d)/40)*(o/d)**.5)
    Q=np.stack(Q)   # 1 best
    # one exposure for all, then: only the wall stays put while the camera walks, so what far-apart photos agree on is wall
    w4,h4=W//4,H//4; PO=np.array([(m[0],m[1]) for m in M]); base_=np.hypot(*(PO[:,None]-PO[None]).transpose(2,0,1)); bw=np.clip((base_-.9)/2.6,0,1); T=[np.eye(3,dtype=np.float32)[:2] for _ in range(n)]; K=None; sm=lambda a,s:cv2.GaussianBlur(a,(0,0),s); fit=[1.]*n
    # the front's true depth: where the views agree best. In flattened pictures a deeper wall is a plain stretch about the camera's foot
    ey=(f['h']+UP-2.0)*20; fx=[(f['L']/2-m[1]+SIDE)*20 for m in M]
    def deep(i,dl,k=1.): r=M[i][0]/max(.6,M[i][0]+dl); r=1/r; return np.float32([[r,0,fx[i]*(1-r)*k],[0,r,ey*(1-r)*k]])
    P8=sorted(range(n),key=lambda i:-Q[i].mean()*(1-green(cv2.resize(B[i],(w4,h4))).mean()))[:9]; gs={i:grad(cv2.cvtColor(cv2.resize(B[i],(w4,h4),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)).sum(-1) for i in P8}; bestd=(-1,0); prof=[]
    for dl in np.arange(-1.5,1.51,.15):
        Zs={}
        for i in P8: z=cv2.warpAffine(gs[i],deep(i,dl,.5),(w4,h4),borderMode=cv2.BORDER_CONSTANT); z=np.minimum(z,np.percentile(z,96)); m=cv2.blur(z,(13,13)); Zs[i]=(z,m,np.sqrt(np.maximum(cv2.blur(z*z,(13,13))-m*m,0)+4))
        t=0; tw_=1e-6
        for a_ in range(len(P8)):
            for b_ in range(a_+1,len(P8)):
                i,j=P8[a_],P8[b_]; w_=bw[i,j]*min(1,Q[i].mean()+Q[j].mean())
                if w_<.05: continue
                nc=(cv2.blur(Zs[i][0]*Zs[j][0],(13,13))-Zs[i][1]*Zs[j][1])/(Zs[i][2]*Zs[j][2]); t+=w_*float((np.clip(nc-.1,0,1)**1.5).mean()); tw_+=w_
        t=t/tw_*(1-.05*abs(dl)); prof.append(t); bestd=max(bestd,(t,float(dl)))
    dl=bestd[1]; T=[deep(i,dl) for i in range(n)]
    for rnd in range(3):
        X=[]; 
        for i in range(n): b=cv2.warpAffine(B[i],T[i],(w2,h2),borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0)); X.append(cv2.resize(b,(w4,h4),interpolation=cv2.INTER_AREA).astype(np.float32))
        X=np.stack(X); val=X.max(-1)>2; Gn=np.stack([green(x) for x in X])
        if K is None: K=np.stack([90/(np.median(X[i][val[i]&(Gn[i]<.3)] if (val[i]&(Gn[i]<.3)).sum()>50 else X[i].reshape(-1,3),0)+4) for i in range(n)])
        for it in range(2 if rnd<2 else 3):
            Y=X*K[:,None,None]; bl=[2.2,1.2,.8][rnd]; Z=np.stack([sm(y,bl) for y in Y]); L_=Z.mean(-1); m_=np.stack([cv2.blur(l,(9,9)) for l in L_]); v_=np.stack([cv2.blur(l*l,(9,9)) for l in L_])-m_**2; sup=np.zeros((n,3,h4,w4),np.float32)
            for i in range(n):
                for j in range(i+1,n):
                    if bw[i,j]<=.05: continue
                    d=cv2.blur(np.abs(Z[i]-Z[j]).mean(-1),(5,5))/(6+.13*(m_[i]+m_[j])/2); cv_=cv2.blur(L_[i]*L_[j],(9,9))-m_[i]*m_[j]; nc=(cv_+6)/np.sqrt((np.maximum(v_[i],0)+6)*(np.maximum(v_[j],0)+6)); ag=np.exp(-(d/1.15)**2)*np.clip((nc-.15)/.6,0,1)*bw[i,j]*(val[i]&val[j])
                    for p,o_ in((i,j),(j,i)):
                        z=ag*(.35+.65*np.sqrt(Q[o_])); s3=sup[p]; k=z>s3[0]; s3[2]=np.where(k,s3[1],np.maximum(s3[2],np.where(z>s3[1],s3[1],z))); s3[1]=np.where(k,s3[0],np.maximum(s3[1],z)); s3[0]=np.maximum(s3[0],z)
            su=(sup[:,0]+sup[:,1]+.8*sup[:,2])/2.8; su=np.stack([sm(x,1.5) for x in su])*(1-.85*Gn); top=su.max(0); wt=(Q+.05)*(su+.02)**3*val; cons=wmed(Y,wt)
            for i in range(n):
                m=val[i]&(su[i]>.6*top)&(cons.max(-1)<232)&(X[i].max(-1)<246)&(X[i].max(-1)>8)
                if m.sum()>80: K[i]=np.clip(np.median((cons[m]+3)/(X[i][m]+3),0),.2,8)
        if rnd<2:
            cb=cv2.resize(cons,(w2,h2),interpolation=cv2.INTER_LINEAR) if rnd==0 else None; tw=cv2.resize(np.clip(top/ (np.percentile(top,80)+1e-3),0,1),(w2,h2))
            # a crisp picture of the wall to line up on: the best supported view at every spot
            bi=np.argmax(su*np.sqrt(Q),0); bi=cv2.resize(bi.astype(np.uint8),(w2,h2),interpolation=cv2.INTER_NEAREST); crisp=np.zeros((h2,w2,3),np.float32)
            for i in np.unique(bi): m=bi==i; crisp[m]=(cv2.warpAffine(B[i],T[i],(w2,h2),borderMode=cv2.BORDER_REPLICATE).astype(np.float32)*K[i])[m]
            Gb=grad(cv2.cvtColor(np.clip(sm(crisp,.8),0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY)); Gb=np.minimum(Gb,np.percentile(Gb,97))*tw[...,None]
            for i in range(n):
                g=cv2.cvtColor(np.clip(B[i].astype(np.float32)*K[i],0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY); own=cv2.resize(np.clip(su[i]/(top+1e-3),0,1)**2,(w2,h2)); r=[10,5][rnd]
                def warped(t): z=grad(cv2.warpAffine(g,t,(w2,h2),borderMode=cv2.BORDER_REPLICATE)); return np.minimum(z,np.percentile(z,97))*own[...,None]
                Gi=warped(T[i]); res=cv2.matchTemplate(Gb,Gi[r:-r,r:-r],cv2.TM_CCOEFF_NORMED); dd=np.hypot(*np.meshgrid(np.arange(-r,r+1),np.arange(-r,r+1))); res=res-.006*dd; _,mx,_,loc=cv2.minMaxLoc(res); t=T[i].copy(); t[0,2]+=loc[0]-r; t[1,2]+=loc[1]-r; Gi=warped(t); ps=[];ds=[]; s_=50
                for y in range(0,h2-s_,s_//2+5):
                    for x in range(0,w2-s_,s_//2+5):
                        p=Gi[y:y+s_,x:x+s_]
                        if own[y:y+s_,x:x+s_].mean()<.45 or p.std()<4: continue
                        y0,x0,y1,x1=max(0,y-7),max(0,x-7),min(h2,y+s_+7),min(w2,x+s_+7); _,m_1,_,l_=cv2.minMaxLoc(cv2.matchTemplate(Gb[y0:y1,x0:x1],p,cv2.TM_CCOEFF_NORMED))
                        if m_1>.5: ps.append((x+s_/2,y+s_/2)); ds.append((x0+l_[0]+s_/2,y0+l_[1]+s_/2))
                if len(ps)>=8:
                    E_,inl=cv2.estimateAffine2D(np.float32(ps),np.float32(ds),ransacReprojThreshold=1.5)
                    if E_ is not None and inl.sum()>=7 and abs(E_[0,0]-1)<.05 and abs(E_[1,1]-1)<.05 and abs(E_[0,1])<.04 and abs(E_[1,0])<.04: t=(np.vstack([E_,[0,0,1]])@np.vstack([t,[0,0,1]]))[:2].astype(np.float32)
                sc_=lambda t:float(cv2.matchTemplate(Gb[8:-8,8:-8],warped(t)[8:-8,8:-8],cv2.TM_CCOEFF_NORMED)[0,0])
                if sc_(t)>sc_(T[i])+.015: T[i]=t
                Gi=warped(T[i]); fit[i]=float(cv2.matchTemplate(Gb[8:-8,8:-8],Gi[8:-8,8:-8],cv2.TM_CCOEFF_NORMED)[0,0])
    X0=X; X=Y; ref=int(np.argmax([(su[i]*Q[i]).mean() for i in range(n)])); blown=np.stack([sm(np.clip((x.max(-1)-240)/12,0,1).astype(np.float32),1) for x in X0]); occ=np.clip((.8-su/(top+.04))/.8,0,1); occ=np.maximum(occ,blown*.55); occ=np.maximum(occ,np.stack([sm(g,1.5) for g in Gn])*.9); conf=top
    # which view gives which piece
    c=3; gh,gw=h4//c,w4//c; cell=lambda a:cv2.resize(a.astype(np.float32),(gw,gh),interpolation=cv2.INTER_AREA); far=np.array([0 if m[3]==M[ref][3] else .22 for m in M]); sharp=np.array([1-max(.05,x) for x in fit])
    Dc=np.stack([1.7*(1-np.minimum(1,cell(Q[i])/.75))+3.2*cell(occ[i])+far[i]+.25*sharp[i]+4*(1-cell(val[i])) for i in range(n)],-1).astype(np.float64); use=np.arange(n)
    for turn in range(3):   # few views, big pieces
        m=len(use); Vp=np.full((m,m),.95); np.fill_diagonal(Vp,0); lab=aexpansion_grid(Dc[...,use],Vp,max_cycles=4) if m>1 else np.zeros((gh,gw),int); cnt=np.bincount(lab.ravel(),minlength=m)/lab.size; keep=cnt>[.02,.04,0][turn]
        if turn==2 or keep.all(): break
        use=use[keep]
    lab=use[lab]
    # put together in full size: each view brought to the common tone, soft joints
    out=np.zeros((H,W,3),np.float32); ws=np.zeros((H,W,1),np.float32); cl=sm(cons,9)
    for i in np.unique(lab):
        t=T[i].copy(); t[:,2]*=2; a=cv2.warpAffine(A[i],t,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)*K[i]; m=cv2.GaussianBlur(cv2.resize((lab==i).astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR),(0,0),3)[...,None]
        k=np.clip((cl+6)/(sm(X[i],9)+6),.6,1.6); a=a*cv2.resize(k,(W,H),interpolation=cv2.INTER_LINEAR); out+=a*m; ws+=m
    out=np.clip(out/np.maximum(ws,1e-3),0,255).astype(np.uint8); bad=np.take_along_axis(np.stack([cell(o) for o in occ],-1),lab[...,None],2)[...,0]; qual=np.take_along_axis(np.stack([cell(o) for o in Q],-1),lab[...,None],2)[...,0]
    return out,dict(bad=bad,qual=qual,blown=np.take_along_axis(np.stack([cell(o) for o in blown],-1),lab[...,None],2)[...,0],lab=lab,ref=ref,n=n,fit=fit,cons=cons,conf=cell(conf),K=K,su=np.array([float((su[i]*Q[i]).mean()) for i in range(n)]),ids=[m[4] for m in M],dl=dl,gain=bestd[0]/(np.median(prof)+1e-6))
def wmed(X,w):   # weighted middle value at every spot
    n=len(X); L=X.mean(-1); o=np.argsort(L,0); ws=np.take_along_axis(w,o,0)+1e-6; c=np.cumsum(ws,0); k=(c<c[-1]*.5).sum(0); out=0; tot=0
    for d,g in((-1,.5),(0,1),(1,.5)):
        j=np.clip(k+d,0,n-1); i=np.take_along_axis(o,j[None],0)[0]; ww=np.take_along_axis(ws,j[None],0)[0]*g; out=out+np.take_along_axis(X,i[None,...,None],0)[0]*ww[...,None]; tot=tot+ww
    return (out/tot[...,None]).astype(np.float32)
if __name__=='__main__':
    from multiprocessing import Pool
    rng=np.random.default_rng(int(sys.argv[1])); K=[k for k,v in INFO.items() if len(v)>=5 and F[k]['L']>8 and F[k]['h']>15] if len(sys.argv)<3 else None; J=[int(k) for k in rng.choice(K,12,replace=False)] if K else [int(v) for v in sys.argv[2].split(',')]; t0=time.time()
    with Pool(4) as p: R=p.map(merge,J,chunksize=1)
    rows=[]
    for q,(o,i) in zip(J,R): print(q,'views',i['n'],'L',round(F[q]['L'],1),F[q]['h'],'spoiled',round(float((i['bad']>.35).mean()),3),'sharpness',round(float(i['qual'].mean()),2),'agreed',round(float((i['conf']>.35).mean()),2),'depth',round(i['dl'],2),round(i['gain'],1),'joined',round(float(np.mean(i['fit'])),2),len(np.unique(i['lab']))); rows.append(cv2.resize(o,None,fx=.42,fy=.42,interpolation=cv2.INTER_AREA))
    print(round(time.time()-t0,1),'s'); L=[];cur=[];w=0
    for r in rows:
        if w+r.shape[1]>1500 and cur: L.append(cur); cur=[]; w=0
        cur.append(r); w+=r.shape[1]+6
    L.append(cur); Z=[]
    for l in L: hh=max(r.shape[0] for r in l); Z.append(np.hstack([np.pad(r,((hh-r.shape[0],0),(0,6),(0,0))) for r in l]))
    w=max(z.shape[1] for z in Z); cv2.imwrite(D+'m.jpg',np.vstack([np.pad(z,((0,6),(0,w-z.shape[1]),(0,0))) for z in Z]))
