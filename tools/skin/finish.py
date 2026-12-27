# from merged pictures to finished ones: true colour, roofline, hidden spots filled from the floor above or below, and a mark for each
from lib import *
import time
from multiprocessing import Pool
np.seterr(all='ignore')
F,S=fronts(); INFO={int(k):v for k,v in json.load(open(D+'info.json')).items()}; PPM=40; UP=1.6; DOWN=.2; SIDE=1.2
def tones():
    """every photo has one exposure and tint for each side of the street, every house one colour: solved together"""
    Y=[];fi=[];gi=[];w=[]; gk={}; fs=[int(f[:-4]) for f in os.listdir(D+'o') if f.endswith('.npz')]
    for q in fs:
        try: z=np.load(f'{D}o/{q}.npz'); K,su,ids=z['K'],z['su'],z['ids']
        except Exception: continue
        f=F[q]; e=(f['q']-f['p']); dr=round(math.atan2(e[1],e[0])/(math.pi/4))%8
        for k,s,i in zip(K,su,ids):
            if s>.02: Y.append(-np.log(k)); fi.append(q); gi.append(gk.setdefault((str(i),dr),len(gk))); w.append(float(s))
    Y=np.array(Y); fu,fi=np.unique(fi,return_inverse=True); gi=np.array(gi); w=np.array(w); a=np.zeros((len(fu),3)); G=np.zeros((len(gk),3)); mu=np.median(Y,0)
    for it in range(60):
        r=Y-a[fi]; W=np.bincount(gi,w,len(gk))+.05; G=np.stack([(np.bincount(gi,w*r[:,c],len(gk))+.05*mu[c])/W for c in range(3)],1); r=Y-G[gi]; W=np.bincount(fi,w,len(fu)); lam=.12; a=np.stack([np.bincount(fi,w*r[:,c],len(fu))/(W+lam) for c in range(3)],1); a-=np.median(a,0)
    return {int(q):v.tolist() for q,v in zip(fu,a)}
def finish(q,tone):
    z=np.load(f'{D}o/{q}.npz'); im=cv2.imread(f'{D}o/{q}.png').astype(np.float32); f=F[q]; H,W=im.shape[:2]; up=lambda a:cv2.resize(a.astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR); bad=up(z['bad']); conf=up(z['conf']); ql=up(z['qual']); bl=up(z['blown'])
    x0=int(SIDE*PPM); x1=W-x0; im=im[:,x0:x1]; bad,conf,ql,bl=[a[:,x0:x1] for a in(bad,conf,ql,bl)]; W=im.shape[1]
    # sky from the top down
    g=cv2.GaussianBlur(im,(0,0),2); b_,g_,r_=g[...,0],g[...,1],g[...,2]; lum=g.mean(-1); gr=cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.cvtColor(np.clip(im,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY),cv2.CV_32F)),(0,0),4); med=np.median(lum[H//2:])
    sk=((b_>r_*1.1)&(lum>med*.85)|(lum>med*1.45))&(gr<5.5); down=np.cumprod(cv2.erode(sk.astype(np.uint8),np.ones((3,9)))[::4],0); fr=down.mean(1); n=int((fr>.55).sum())*4; roof=f['h']+UP-n/PPM; seen=n>4
    top=max(0,int((f['h']+UP-(f['h']+.9))*PPM)) if not seen else n; bot=H-int(DOWN*PPM); real=(bot-top)/PPM
    im,bad,conf,ql,bl=[a[top:bot] for a in(im,bad,conf,ql,bl)]; H=im.shape[0]
    void=im.max(-1)<7; void=cv2.morphologyEx(void.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9)))   # what no photograph reached
    grn=np.clip((im[...,1]-np.maximum(im[...,0],im[...,2]*.98))/(im.max(-1)+1)*9,0,1); grn=cv2.GaussianBlur(grn,(0,0),5)
    hide=np.maximum(bad,np.clip((.3-conf)/.3,0,1)); hide=np.maximum(hide,(grn>.45)*.8*(gr[top:bot]>3)); hide=np.maximum(hide,cv2.dilate(void,np.ones((7,7),np.uint8)).astype(np.float32)); before=float((hide>.45).mean())
    # the floors repeat: find by how much
    y=np.arange(H)[::-1]/PPM; lo,hi=4.2,real-1.2; fill=0.; per=0
    if hi-lo>6.5:
        d4=lambda a:cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA); s=d4(im); L=cv2.GaussianBlur(s.mean(-1),(0,0),1); ok=(d4(hide)<.35).astype(np.float32); a0,a1=int((real-hi)*10),int((real-lo)*10); best=(-1,0); sc_=[]
        for p in range(27,43):
            A,B=L[a0:a1-p],L[a0+p:a1]; m=ok[a0:a1-p]*ok[a0+p:a1]; ms=m.sum()
            if ms<300: continue
            A=A-(A*m).sum()/ms; B=B-(B*m).sum()/ms; c=(A*B*m).sum()/math.sqrt((A*A*m).sum()*(B*B*m).sum()+1); best=max(best,(c,p)); sc_.append(c)
        if best[0]>.28:
            per=best[1]*4; out=im.copy(); hid=(hide>.38).astype(np.uint8); hid=cv2.dilate(hid,np.ones((9,9),np.uint8)); r0,r1=int((real-hi-.3)*PPM),int((real-lo+.6)*PPM); need=np.zeros_like(hid); need[max(0,r0):r1]=hid[max(0,r0):r1]; cost=np.full((H,W),9.,np.float32); src=np.zeros_like(im); own=cv2.GaussianBlur(im,(0,0),40)
            for k in(1,-1,2,-2,3,-3,4,-4,5,-5,6,-6):
                sh=k*per; M=np.float32([[1,0,0],[0,1,sh]]); h2=cv2.warpAffine(hide,M,(W,H),borderValue=1.); yy=np.arange(H)-sh; inr=((yy>=max(0,r0))&(yy<r1))[:,None]; c=cv2.GaussianBlur(h2,(0,0),8)*2.5+.12*abs(k); c=np.where(inr,c,9)
                # joints fall where they do least harm: whole pieces of a metre
                c=cv2.blur(c.astype(np.float32),(41,41)); t=c<cost; cost[t]=c[t]; w_=cv2.warpAffine(im,M,(W,H),borderMode=cv2.BORDER_REPLICATE); src[t]=w_[t]
            use=need*(cost<1.0); 
            if use.sum():
                gain=np.array([np.median(im[...,c][(hide<.3)]) for c in range(3)])*0+1; al=cv2.GaussianBlur(cv2.dilate(use,np.ones((5,5),np.uint8)).astype(np.float32),(0,0),4)[...,None]; im=im*(1-al)+src*al; fill=float(use.mean()); hide=np.where(use>0,np.minimum(hide,.25),hide)
    void=(im.max(-1)<7).astype(np.uint8); void=cv2.dilate(cv2.morphologyEx(void,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)),np.ones((13,13),np.uint8))
    if 0<void.mean()<.12: s4=lambda a:cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA); f4=cv2.inpaint(np.clip(s4(im),0,255).astype(np.uint8),(s4(void.astype(np.float32))>0).astype(np.uint8),5,cv2.INPAINT_TELEA); al=cv2.GaussianBlur(void.astype(np.float32),(0,0),2)[...,None]; im=im*(1-al)+cv2.GaussianBlur(cv2.resize(f4,(W,H)),(0,0),2).astype(np.float32)*al
    left=float((hide[:max(1,int((real-1.6)*PPM))]>.45).mean()); t=np.exp(np.array(tone.get(q,[0,0,0]))); 
    # brightness settled across the front, colour given back
    im=im*t*1.0; r=dict(q=q,real=real,seen=seen,h=f['h'],before=before,left=left,fill=fill,per=per/PPM,qual=float(ql.mean()),blown=float(bl.mean()),conf=float(conf.mean()),good=float((conf>.35).mean()),fit=float(np.median(z['fit'])),gain=float(z['gain']),L=f['L'])
    x=im*1.72; x=np.where(x>190,190+(1-np.exp(-(x-190)/62))*62,x); cv2.imwrite(f'{D}f/{q}.png',np.clip(x,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,2]); return r
def mark(r): return 1.-r['left']*2.2-max(0,.42-r['qual'])*1.6-r['blown']*1.6-max(0,.55-r['conf'])*.9-max(0,.3-r['fit'])*1.0-.35*r['fill']
def go(a):
    try: return finish(*a)
    except Exception as e: return dict(q=a[0],err=repr(e)[:150])
if __name__=='__main__':
    os.makedirs(D+'f',exist_ok=True); t0=time.time(); T=tones(); print(len(T),'houses toned',round(time.time()-t0,1)); print('tone spread',np.std(np.array(list(T.values())),0).round(2))
    with Pool(4) as p: R=p.map(go,[(q,T) for q in T],chunksize=4)
    print([r for r in R if 'err' in r][:3]); R=[r for r in R if 'err' not in r]
    for r in R: r['mark']=mark(r)
    json.dump(R,open(D+'marks.json','w')); m=np.array([r['mark'] for r in R]); print(len(R),'mark pct',np.percentile(m,[10,25,50,75,90]).round(2),'roof seen',np.mean([r['seen'] for r in R]).round(2),'real/h',np.percentile([r['real']/(r['h']+.9) for r in R if r['seen']],[10,50,90]).round(2),'filled',np.mean([r['fill']>0 for r in R]).round(2),round(time.time()-t0),'s')
