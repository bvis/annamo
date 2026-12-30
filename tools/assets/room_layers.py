"""Estimate foreground and hidden surfaces for a 512px square BGR room."""
import cv2,numpy as np

def nearness(im,s):   # both ways round, and the mean
    x=(cv2.resize(im,(518,518),interpolation=cv2.INTER_AREA)[:,:,::-1]/255.-[.485,.456,.406])/[.229,.224,.225]; run=lambda x:s.run(None,{'pixel_values':x.transpose(2,0,1)[None].astype(np.float32)})[0][0]
    return cv2.resize((run(x)+run(x[:,::-1])[:,::-1])/2,(512,512),interpolation=cv2.INTER_AREA)

def layers(im,D,L):
    disc=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
    d=nearness(im,D); lo,hi=np.quantile(d,[.01,.995]); d=np.clip((d-lo)/(hi-lo),0,1).astype(np.float32)
    # what stands free: nearer than anything one meets round it
    P=170; e=np.pad(d,P,'edge'); e=cv2.morphologyEx(e,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(P,1))); e=np.minimum(e,cv2.morphologyEx(np.pad(d,P,'edge'),cv2.MORPH_OPEN,disc(151)))[P:-P,P:-P]
    m=cv2.dilate((d-e>.075).astype(np.uint8),disc(17)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,disc(15))
    x=im[:,:,::-1].transpose(2,0,1)[None].astype(np.float32)/255; o=L.run(None,{'image':x,'mask':m[None,None].astype(np.float32)})[0][0].transpose(1,2,0)[:,:,::-1]; o=np.clip(o if o.max()>2 else o*255,0,255); soft=cv2.GaussianBlur(m.astype(np.float32),(0,0),2)[...,None]; b=(o*soft+im*(1-soft)).astype(np.uint8)
    q=nearness(b,D); same=m==0; a,k=np.polyfit(q[same],d[same],1); q=np.minimum(np.clip(q*a+k,0,1),np.where(m>0,np.maximum(d-.02,0),1)); q=np.where(m>0,q,d).astype(np.float32)
    return b,d,q
