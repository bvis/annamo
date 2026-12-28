"""Find dark, rectangular panes in the rectified sheets. Run from project root."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

world = Path('public/world')
tiles = json.loads((world/'skins.json').read_text())['tiles']
sheets = {}
for tile in tiles.values():
    for row in tile:
        sheet = sheets.setdefault(row[6], {})
        if len(row)<15 or not row[14]: sheet[tuple(row[7:11])] = (row[5]/10, row[12]/10 if len(row)>12 else 0)

def find_panes(im, rect, top, base, light=False):
    x,y,r,b = rect
    x,r = sorted((x,r))
    scale = (b-y)/(top-base)
    crop = im[y:b,x:r]
    # Avoid signs, grilles and broad shade under balconies. Only accept
    # compact, relatively uniform regions surrounded by a brighter frame.
    dark = crop < min(104, np.median(crop)*.64)
    if light: dark = crop < min(155, np.median(crop)*.84)
    opened = ndi.binary_opening(dark, np.ones((max(3,int(.32*scale)), max(3,int(.18*scale)))))
    labels,_ = ndi.label(opened)
    for i, (ys,xs) in enumerate(ndi.find_objects(labels),1):
        w,h = xs.stop-xs.start,ys.stop-ys.start
        bottom = base+(b-y-ys.stop)/scale
        shop = bottom < 1.25 and base == 0
        if not (.30 < w/scale < (3 if shop else 1.65) and .65 < h/scale < 2.8): continue
        if not (.24 < w/h < (1.7 if shop else 1.04)): continue
        if (labels[ys,xs] == i).mean() < .78: continue
        if not shop and bottom < 2.8: continue
        pad = max(3,int(.12*scale))
        frame = crop[max(0,ys.start-pad):ys.stop+pad,max(0,xs.start-pad):xs.stop+pad]
        if np.percentile(frame,88)-np.median(crop[ys,xs]) < 42: continue
        yield [x+xs.start,y+ys.start,w,h,int(shop)]

def aligned(p, q, scale):
    x,y,w,h,_ = p
    a,b,c,d,_ = q
    if abs(w-c) > .4*w or abs(h-d) > .32*h: return False
    return (abs(x-a)<.2*w and 2.45<abs(y-b)/scale<4.6 or
            abs(y-b)<.14*h and 1.3<abs(x-a)/scale<5)

def detect(im, rect, top, base):
    scale = (rect[3]-rect[1])/(top-base)
    found = list(find_panes(im,rect,top,base))
    # A lighter threshold recovers shuttered bays. Require a repeating
    # row or column and never replace the original higher-contrast panes.
    extra = list(find_panes(im,rect,top,base,True))
    for p in extra:
        x,y,w,h,shop = p
        if shop or not any(aligned(p,q,scale) for q in extra): continue
        if any(x<a+c and x+w>a and y<b+d and y+h>b for a,b,c,d,_ in found): continue
        found.append(p)
    return found

out = {}
for n,rects in sheets.items():
    im = np.asarray(Image.open(world/'skin'/f'{n}.webp').convert('L'))
    out[n] = [p for rect,(top,base) in rects.items() for p in detect(im,rect,top,base)]
print(sum(map(len,out.values())), 'panes')
Path('src/buildings/panes.json').write_text(json.dumps(out, separators=(',',':'))+'\n')
