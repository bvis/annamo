# where one house ends and the next begins, in the photos against the map: a shift along the street for each block face
from lib import *
F,S=fronts(); PPM=40; SIDE=1.2; UP=1.6; DOWN=.2; R=.05; DL=np.arange(-3,3.01,R)
have={int(f[:-4]) for f in os.listdir(D+'o') if f.endswith('.npz')}
def sig(q):   # how much the look changes across each upright line; u runs from the left end (as seen) in steps of 5 cm, starting at -SIDE
    im=cv2.imread(f'{D}o/{q}.png'); z=np.load(f'{D}o/{q}.npz'); H,W=im.shape[:2]; f=F[q]; r0=int(max(0,(UP+1.5)*PPM)); r1=H-int((DOWN+4.3)*PPM)
    if r1-r0<200: return None
    w=int(round(W/PPM/R)); a=cv2.resize(cv2.cvtColor(im[r0:r1],cv2.COLOR_BGR2LAB),(w,max(8,(r1-r0)//40)),interpolation=cv2.INTER_AREA).astype(np.float32); hd=cv2.resize(np.maximum(z['bad'],(z['conf']<.2)*.8).astype(np.float32),(W,H))[r0:r1]; wt=np.clip(1-cv2.resize(hd,(w,a.shape[0]),interpolation=cv2.INTER_AREA)*1.4,0.02,1)
    n=int(1.1/R); g=int(.15/R); out=np.zeros(w); cs=np.cumsum(np.pad(a*wt[...,None],((0,0),(1,0),(0,0))),1); cw=np.cumsum(np.pad(wt,((0,0),(1,0))),1)
    for x in range(w):
        l0,l1,r_0,r_1=max(0,x-g-n),max(0,x-g),min(w,x+g),min(w,x+g+n)
        if l1-l0<8 or r_1-r_0<8: continue
        A=(cs[:,l1]-cs[:,l0])/(cw[:,l1]-cw[:,l0])[:,None]; B=(cs[:,r_1]-cs[:,r_0])/(cw[:,r_1]-cw[:,r_0])[:,None]; d=B-A; v=np.minimum(cw[:,l1]-cw[:,l0],cw[:,r_1]-cw[:,r_0]); m=(d*v[:,None]).sum(0)/v.sum(); out[x]=np.hypot(.6*m[0],1.3*np.hypot(m[1],m[2]))
    return out
def main(quiet=False):
    G={q:sig(q) for q in have}; ends=C.defaultdict(list)
    for q in have:
        if G[q] is None: continue
        f=F[q]; e=(f['q']-f['p'])/f['L']; ends[tuple(np.round(f['q'],1))].append((q,'l',e)); ends[tuple(np.round(f['p'],1))].append((q,'r',e))   # l: the end that is on the left in the picture
    E=[]
    for pt,l in ends.items():
        for q1,s1,e1 in l:
            for q2,s2,e2 in l:
                if s1=='r' and s2=='l' and q1!=q2 and e1@e2>.995:   # q1 on the left of q2
                    c=np.zeros(len(DL)); n=np.zeros(len(DL))
                    for q,x0 in((q1,F[q1]['L']+SIDE),(q2,SIDE)):
                        g=G[q]; x=np.round((x0+DL)/R).astype(int); ok=(x>10)&(x<len(g)-10); s=g/(np.percentile(g,75)+1.5); c[ok]+=s[x[ok]]; n[ok]+=1
                    c=np.where(n>0,c/np.maximum(n,1),0); E.append((pt,q1,q2,e1,c))
    return E
if __name__=='__main__':
    E=main(); print(len(E),'joints between houses'); face=C.defaultdict(list)
    for pt,q1,q2,e,c in E: n=np.array([e[1],-e[0]]); face[(round(math.degrees(math.atan2(e[1],e[0]))/6),round(float(np.dot(pt,n))/4))].append((float(np.dot(pt,e)),pt,q1,q2,e,c))
    out=[]
    for k,l in face.items():
        l.sort(key=lambda a:a[0]); run=[l[0]]; runs=[run]
        for a in l[1:]:
            if a[0]-run[-1][0]>45: run=[]; runs.append(run)
            run.append(a)
        for r in runs:
            if len(r)<3: continue
            s=sum(np.minimum(a[5],4) for a in r)/len(r); s=cv2.GaussianBlur(s.reshape(1,-1),(0,0),4)[0]; s=s-.06*np.abs(DL); i=int(s.argmax()); far=np.abs(DL-DL[i])>.7; out.append(dict(n=len(r),shift=round(float(DL[i]),2),peak=round(float(s[i]),2),rest=round(float(s[far].max()),2),mean=round(float(s.mean()),2),e=r[0][4].tolist(),at=[round(float(v)) for v in np.mean([a[1] for a in r],0)],ends=[r[0][1],r[-1][1]],q=[a[2] for a in r]))
    json.dump(out,open(D+'edges.json','w'),default=float)
    for o in sorted(out,key=lambda o:-o['n']): print(o['at'],'n',o['n'],'shift',o['shift'],'peak',o['peak'],'next',o['rest'],'mean',o['mean'])
