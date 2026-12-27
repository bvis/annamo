# the clearest view of each facade: little foliage, little missing, sharp
import json,cv2,sys,os,numpy as np
from multiprocessing import Pool
from rect import rect
F=json.load(open('fac.json')); M=json.load(open('meta.json'))
def score(f,o,s):
    ppm=14; x0=int(1.5*ppm); y0=int(4*ppm); q=o[y0:int(o.shape[0]-3.5*ppm),x0:-x0]
    if q.size==0: return None
    blk=(q.max(2)==0).mean(); h=cv2.cvtColor(q,cv2.COLOR_BGR2HSV); g=((h[...,0]>28)&(h[...,0]<88)&(h[...,1]>45)).mean(); l=cv2.cvtColor(q,cv2.COLOR_BGR2GRAY)
    tex=cv2.Laplacian(l,cv2.CV_32F).std(); mb=l.mean(); return -(1.6*blk+1.8*g)+.5*min(1,tex/25)+.35*s-.4*(mb<55)
def one(j):
    f=F[j]; r=[]
    for i,s in f['c']:
        if i not in M or not M[i].get('computed_rotation') or not os.path.exists(f'img/{i}.jpg'): continue
        im=cv2.imread(f'img/{i}.jpg')
        if im is None: continue
        o,q=rect(f,i,M[i],im)
        if q<.45: continue
        c=score(f,o,s)
        if c is not None: r.append((c,i,o))
    if not r: return None
    r.sort(key=lambda t:-t[0]); cv2.imwrite(f'fc/{j}.jpg',r[0][2],[1,88]); return [j,round(r[0][0],2),r[0][1],[t[1] for t in r[:3]]]
if __name__=='__main__':
    os.makedirs('fc',exist_ok=True); cv2.setNumThreads(1)
    with Pool(4) as p: R=[r for r in p.imap_unordered(one,range(len(F)),16) if r]
    json.dump(R,open('best.json','w')); s=np.array([r[1] for r in R]); print(len(R),np.percentile(s,[5,25,50,75,95]), (s>.0).sum(),(s>.3).sum())
