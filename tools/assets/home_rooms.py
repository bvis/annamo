"""The rooms behind the windows of homes and offices. Usage: python tools/assets/home_rooms.py WORK [--look sheet.jpg]
tools/assets/home_rooms.json lists the pictures, homes first, then offices, in the order of the sheet: views into the indoor
panoramas of ambientCG (CC0), towards `yaw` degrees across them, tilted by `pitch` and `fov` degrees wide.
WORK holds their tone-mapped pictures, IndoorEnvironmentHDRI001_4K_TONEMAPPED.jpg and so on, from ambientcg.com, and
  depth.onnx  Depth Anything V2 Small (Apache 2.0), from github.com/fabio-sim/Depth-Anything-ONNX, v2.0.0, depth_anything_v2_vits.onnx
  lama.pt     LaMa (Apache 2.0), from github.com/enesmsahin/simple-lama-inpainting, v0.1.0, big-lama.pt: paints what the furniture hides (needs PyTorch 2.9 or older)
Writes homeRooms.webp (320 px a room: on the left as pictured, on the right without what stands or hangs in front) and homeDepth.webp
(160 px; red for the first, green for the second: 1 at the glass, 0 at the back, linear in one over the distance)."""
from repo import ROOT
import sys,os,json,cv2,torch,numpy as np,onnxruntime as ort
W=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(ROOT,'public'); LIST=json.load(open(os.path.join(HERE,'home_rooms.json'))); N,D,ACROSS=320,160,4
def panorama(r,n=768):
    im=cv2.imread(os.path.join(W,f"IndoorEnvironmentHDRI{r['pano']}_4K_TONEMAPPED.jpg")); H,L=im.shape[:2]; f=n/2/np.tan(np.radians(r['fov']/2)); y,x=np.mgrid[:n,:n]
    d=np.stack([(x-n/2+.5)/f,-(y-n/2+.5)/f,np.ones((n,n))],-1); d/=np.linalg.norm(d,axis=-1,keepdims=True); a=np.radians(r['pitch']); Y=d[...,1]*np.cos(a)+d[...,2]*np.sin(a); Z=-d[...,1]*np.sin(a)+d[...,2]*np.cos(a)
    lon=np.arctan2(d[...,0],Z)+np.radians(r['yaw']); lat=np.arcsin(np.clip(Y,-1,1)); return cv2.remap(im,(lon/2/np.pi*L%L).astype(np.float32),((.5-lat/np.pi)*H).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def even(im): # all as bright as each other: the game lights them. Most of a colour cast goes too.
    v=(im/255.)**2.2; m=np.median(v.reshape(-1,3),0); v*=(m.mean()/m)**.6; g=v@[.07,.72,.21]; v*=.26/max(.02,g.mean()); v=v/(1+np.maximum(0,v-.55)*.9); return (np.clip(v,0,1)**(1/2.2)*255).round().astype(np.uint8)
S=ort.InferenceSession(os.path.join(W,'depth.onnx')); I=S.get_inputs()[0].name
def nearness(im): # both ways round, and the mean
    x=(cv2.resize(im,(518,518),interpolation=cv2.INTER_AREA)[:,:,::-1]/255.-[.485,.456,.406])/[.229,.224,.225]; run=lambda x:S.run(None,{I:x.transpose(2,0,1)[None].astype(np.float32)})[0][0]
    return cv2.resize((run(x)+run(x[:,::-1])[:,::-1])/2,(768,768))
L=torch.jit.load(os.path.join(W,'lama.pt'),map_location='cpu').eval(); disc=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)); small=lambda v,n:cv2.resize(v,(n,n),interpolation=cv2.INTER_AREA)
R=-(-len(LIST)//ACROSS); rgb=np.zeros((R*N,2*ACROSS*N,3),np.uint8); dep=np.zeros((R*D,ACROSS*D,3),np.uint8)
for i,r in enumerate(LIST):
    a,b=divmod(i,ACROSS); im=even(panorama(r)); d=nearness(im); lo,hi=np.quantile(d,[.01,.995]); d=np.clip((d-lo)/(hi-lo),0,1).astype(np.float32)
    # what stands free: nearer than anything one meets round it (as in shop_rooms.py)
    P=256; e=np.pad(d,P,'edge'); e=np.minimum(cv2.morphologyEx(e,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(P,1))),cv2.morphologyEx(e,cv2.MORPH_OPEN,disc(227)))[P:-P,P:-P]
    m=cv2.morphologyEx(cv2.dilate((d-e>.075).astype(np.uint8),disc(25)),cv2.MORPH_CLOSE,disc(23))
    with torch.no_grad(): o=L(torch.from_numpy(im[:,:,::-1].transpose(2,0,1)[None]/255.).float(),torch.from_numpy(m[None,None]).float())[0].numpy().transpose(1,2,0)[:,:,::-1]*255
    soft=cv2.GaussianBlur(m.astype(np.float32),(0,0),3)[...,None]; back=(np.clip(o,0,255)*soft+im*(1-soft)).astype(np.uint8)
    q=nearness(back); same=m==0; k,c=np.polyfit(q[same],d[same],1); q=np.where(m>0,np.minimum(np.clip(q*k+c,0,1),np.maximum(d-.02,0)),d).astype(np.float32)
    rgb[a*N:a*N+N,b*N:b*N+N]=small(im,N); rgb[a*N:a*N+N,(b+ACROSS)*N:(b+ACROSS+1)*N]=small(back,N)
    for ch,v in((2,d),(1,q)): dep[a*D:a*D+D,b*D:b*D+D,ch]=(small(v,D)*255).round()
for n,v,q in(('homeRooms',rgb,80),('homeDepth',dep,101)): p=os.path.join(OUT,n+'.webp'); cv2.imwrite(p,v,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,round(os.path.getsize(p)/1e6,2),'MB')
if '--look' in sys.argv: cv2.imwrite(sys.argv[-1],rgb,[cv2.IMWRITE_JPEG_QUALITY,85])
