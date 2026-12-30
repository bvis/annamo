import json,cv2,math,numpy as np
from multiprocessing import Pool
from rect import rect,k
F=json.load(open('fac.json'));M=json.load(open('meta.json'));cv2.setNumThreads(1)
def geo(f,i):
    d=M[i];g=d['computed_geometry']['coordinates'];cx=(g[0]-2.1744)*k;cz=-(g[1]-41.4036)*111130;a=np.array(f['a']);z=np.array(f['z']);D=np.array([cx,cz])-(a+z)/2;t=(z-a)/f['L'];n=np.array([t[1],-t[0]])
    return abs(D@n),abs(D@t)   # metres away, metres aside
def one(j):
    f=F[j];out=[]
    if f['L']<4: return []
    for i,_ in f['c']:
        if i not in M or not M[i].get('computed_rotation'): continue
        d=M[i]
        if d.get('quality_score',1) is None: pass
        n,t=geo(f,i); pano=d['camera_type'] in('spherical','equirectangular'); w=d['width']; px=(w/(2*math.pi) if pano else d['camera_parameters'][0]*max(d['width'],d['height']))/max(n,2)
        if n>16 or n<4 or t>f['L']/2+2 or px<70: continue
        im=cv2.imread(f'img/{i}.jpg')
        if im is None: continue
        g=dict(f); L=f['L']; o,q=rect(dict(f,h=9.6),i,d,im,ppm=30,side=0,up=0)
        if q<.6: continue
        h=cv2.cvtColor(o,cv2.COLOR_BGR2HSV); green=((h[...,0]>30)&(h[...,0]<85)&(h[...,1]>60)).mean(); l=cv2.cvtColor(o,cv2.COLOR_BGR2GRAY)
        out.append((cv2.Laplacian(l,cv2.CV_32F).std()*min(px,160)/100-90*green-60*(1-q)-25*(l.mean()<70),j,i,round(px),d['captured_at'],o))
    out.sort(key=lambda r:-r[0]); return out[:1]
if __name__=='__main__':
    with Pool(4) as p: R=[r for l in p.imap_unordered(one,range(len(F)),16) for r in l]
    R.sort(key=lambda r:-r[0]); print(len(R)); json.dump([r[:5] for r in R],open('near.json','w'))
    x=y=0;s=0;c=np.zeros((1500,1960,3),np.uint8)
    for r in R:
        o=r[5];o=o[:, :620]
        if x+o.shape[1]>1960: x=0;y+=300
        if y>=1500: cv2.imwrite(f'N{s}.jpg',c);s+=1;c[:]=0;y=0
        if s>7: break
        c[y:y+288,x:x+o.shape[1]]=o;cv2.putText(c,str(r[1]),(x+3,y+20),0,.7,(0,255,255),2);x+=o.shape[1]+6
