"""Pack 16 alternate shops and 16 flats into the existing five textures.

python tools/assets/room_variants.py WORK BASE shops.png homes.png
BASE contains the five original sheets from c64b72b (or the base room scripts).
WORK holds depth.onnx (onnx-community/depth-anything-v2-small, onnx/model.onnx)
and lama.onnx (Carve/LaMa-ONNX, lama_fp32.onnx) from Hugging Face.
Each source is a 4x4 square grid. Use a fresh cache when changing inputs.
"""
from repo import ROOT
from pathlib import Path
import sys
import cv2
import numpy as np
import onnxruntime as ort
from room_layers import layers

work, base, shops, homes = map(Path, sys.argv[1:])
out = Path(ROOT) / 'public'
cv2.setNumThreads(2)
models = []

def rooms(source, kind):
    sheet = cv2.imread(str(source))
    assert sheet.shape[0] == sheet.shape[1]
    step = sheet.shape[0]/4
    for i in range(16):
        path = work / f'{kind}{i}.npz'
        if not path.exists():
            if not models:
                opts = ort.SessionOptions()
                opts.intra_op_num_threads = 2
                models.extend(ort.InferenceSession(str(work/n),opts) for n in ('depth.onnx','lama.onnx'))
            y,x = divmod(i,4)
            cell = sheet[round(y*step)+2:round((y+1)*step)-2,round(x*step)+2:round((x+1)*step)-2]
            im = cv2.resize(cell,(512,512),interpolation=cv2.INTER_CUBIC)
            b,d,q = layers(im,*models)
            np.savez(path,im=im,b=b,d=d,q=q)
        with np.load(path) as a:
            yield a['im'],a['b'],a['d'],a['q']

def read(name,shape):
    im = cv2.imread(str(base/(name+'.webp')))
    assert im.shape[:2] == shape, f'Expected original sheet for {name}'
    return im

def save(name,im,quality):
    assert cv2.imwrite(str(out/(name+'.webp')),im,[cv2.IMWRITE_WEBP_QUALITY,quality])

def small(a,n):
    return cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)

def depth(d,q,n):
    return (np.stack([np.zeros((n,n)),small(q,n),small(d,n)],axis=-1)*255).round().astype(np.uint8)

# Original shops keep their 512px resolution. One 256px column adds 16
# alternatives. Both 256px support sheets get two columns of eight.
rgb = read('shopRooms',(4096,2048))
behind = read('shopBehind',(2048,1024))
dep = read('shopDepth',(2048,1024))
front,back,maps = [],[],[]
for im,b,d,q in rooms(shops,'shop'):
    front.append(small(im,256))
    back.append(small(b,256))
    maps.append(depth(d,q,256))
def columns(items):
    return np.hstack([np.vstack(items[:8]),np.vstack(items[8:])])
save('shopRooms',np.hstack([rgb,np.vstack(front)]),90)
save('shopBehind',np.hstack([behind,columns(back)]),88)
save('shopDepth',np.hstack([dep,columns(maps)]),101)

# Keep the offices last. Each colour row has four rooms then four backgrounds.
rgb = read('homeRooms',(1600,2560))
dep = read('homeDepth',(800,640))
front,back,maps = [],[],[]
for im,b,d,q in rooms(homes,'home'):
    front.append(small(im,320))
    back.append(small(b,320))
    maps.append(depth(d,q,160))
def grid(items):
    return np.vstack([np.hstack(items[i:i+4]) for i in range(0,16,4)])
save('homeRooms',np.vstack([rgb[:960],np.hstack([grid(front),grid(back)]),rgb[960:]]),90)
save('homeDepth',np.vstack([dep[:480],grid(maps),dep[480:]]),101)
