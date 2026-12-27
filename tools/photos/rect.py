import json,math,cv2,numpy as np
k=math.cos(math.radians(41.4036))*111320
def rect(f,i,d,img,ppm=14,side=1.5,up=4,eye=1.9,dx=0):
    """the facade f as seen from photo i, flattened: metres along it by metres up"""
    g=d['computed_geometry']['coordinates']; cx=(g[0]-2.1744)*k; cy=(g[1]-41.4036)*111130
    a=np.array(f['z']); z=np.array(f['a']); L=f['L']; e=(z-a)/L  # seen from the street the wall's end is on the left
    W=int((L+2*side)*ppm); H=int((f['h']+up)*ppm); u=(np.arange(W)+.5)/ppm-side+dx; v=(f['h']+up)-(np.arange(H)+.5)/ppm
    X=a[0]+e[0]*u; Y=-(a[1]+e[1]*u); P=np.stack([np.broadcast_to(X-cx,(H,W)),np.broadcast_to(Y-cy,(H,W)),np.broadcast_to((v-eye)[:,None],(H,W))],-1)
    R,_=cv2.Rodrigues(np.array(d['computed_rotation'],float)); C=P@R.T; h,w=img.shape[:2]; x,y,zz=C[...,0],C[...,1],C[...,2]
    if d['camera_type'] in('spherical','equirectangular'):
        px=(np.arctan2(x,zz)/(2*np.pi)+.5)*w; py=(np.arctan2(y,np.hypot(x,zz))/np.pi+.5)*h; ok=np.ones_like(px,bool)
    else:
        F,k1,k2=(d.get('camera_parameters') or [.85,0,0])[:3]; zz2=np.where(zz>.1,zz,np.nan); X_=x/zz2; Y_=y/zz2; r2=X_*X_+Y_*Y_
        if d['camera_type']=='fisheye': r=np.sqrt(r2); t=np.arctan(r); q=np.where(r>0,t/np.maximum(r,1e-6),1)*(1+t*t*(k1+t*t*k2))
        else: q=1+r2*(k1+r2*k2)
        s=max(w,h); px=F*q*X_*s+w/2; py=F*q*Y_*s+h/2; ok=(r2<2.2)&(px>0)&(px<w)&(py>0)&(py<h)
    o=cv2.remap(img,np.nan_to_num(px,nan=-9).astype(np.float32),np.nan_to_num(py,nan=-9).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT); o[~ok]=0
    return o,float(ok.mean())
