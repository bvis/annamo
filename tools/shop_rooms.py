"""The rooms behind the shop windows. Usage: python tools/shop_rooms.py SHEET.webp WORK
SHEET holds 32 pictures of 256 px, four to a row (public/shopRooms.webp as of commit 494b100). WORK holds the three models and keeps the steps in between:
  sr.onnx     Real-ESRGAN x4plus for 128 px pieces (BSD-3-Clause)   sharpens each picture to 512 px, some 45 s a picture on one core
  depth.onnx  Depth Anything V2 Small (Apache 2.0)                   says how near each point stands
  lama.onnx   LaMa, 512 px (Apache 2.0)                              paints what is hidden behind the furniture
Writes shopRooms.webp (512 px a room), shopBehind.webp (256 px: the same rooms without what stands or hangs in front) and shopDepth.webp
(256 px; red for the first, green for the second: 1 at the nearest point, 0 at the back, linear in one over the distance, which keeps flat walls flat)."""
from room_layers import layers
import sys,os,cv2,numpy as np,onnxruntime as ort
SHEET,W=sys.argv[1:3]; A=cv2.imread(SHEET)[:,:,::-1]; tile=lambda i:A[i//4*256:i//4*256+256,i%4*256:i%4*256+256]; at=lambda n,i:os.path.join(W,f'{n}{i}.png'); have=lambda n,i:os.path.exists(at(n,i)); model=lambda n:ort.InferenceSession(os.path.join(W,n+'.onnx'))
def sharpen(i,s):
    t=np.pad(tile(i),((8,8),(8,8),(0,0)),'reflect'); O=np.zeros((1088,1088,3),np.float32); w=np.zeros((1088,1088,1),np.float32)
    k=np.clip(np.minimum(np.minimum(np.arange(512)+1,512-np.arange(512)),48)-8,.01,None); k=(k[:,None]*k[None])[...,None]
    for y in(0,72,144):
        for x in(0,72,144):
            u=s.run(None,{s.get_inputs()[0].name:(t[y:y+128,x:x+128]/255.).transpose(2,0,1)[None].astype(np.float32)})[0][0].transpose(1,2,0)
            O[4*y:4*y+512,4*x:4*x+512]+=u*k; w[4*y:4*y+512,4*x:4*x+512]+=k
    cv2.imwrite(at('sr',i),(np.clip(O/w,0,1)[32:-32,32:-32,::-1]*255).round().astype(np.uint8))
todo=[i for i in range(32) if not have('sr',i)]
if todo: s=model('sr'); [sharpen(i,s) for i in todo]
D=model('depth'); L=model('lama'); rgb=np.zeros((4096,2048,3),np.uint8); back=np.zeros((2048,1024,3),np.uint8); dep=np.zeros((2048,1024,3),np.uint8)
for i in range(32):
    r,c=divmod(i,4); im=cv2.resize(cv2.imread(at('sr',i)),(512,512),interpolation=cv2.INTER_AREA)
    b,d,q=layers(im,D,L)
    rgb[r*512:r*512+512,c*512:c*512+512]=im; back[r*256:r*256+256,c*256:c*256+256]=cv2.resize(b,(256,256),interpolation=cv2.INTER_AREA)
    for ch,v in((2,d),(1,q)): dep[r*256:r*256+256,c*256:c*256+256,ch]=(cv2.resize(v,(256,256),interpolation=cv2.INTER_AREA)*255).round()
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','')
for n,v,q in(('shopRooms',rgb,80),('shopBehind',back,78),('shopDepth',dep,101)): cv2.imwrite(P+n+'.webp',v,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,round(os.path.getsize(P+n+'.webp')/1e6,2),'MB')
