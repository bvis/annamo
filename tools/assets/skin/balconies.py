"""Find what stands out from the wall in the rectified sheets: balconies, by the row of bars or balusters over a slab.
Run from the project root (Pillow, NumPy, SciPy). With --look DIR it also draws what it found, to be checked by eye.
Writes src/buildings/balconies.json: sheet -> [x, y, w, h], in pixels; y is the handrail and y+h the underside of the slab."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

world = Path('public/world')

# Read off the drawings of --look by eye. Sheet -> number of the picture on it -> how wide, in metres, a balcony has to be there
# to be believed: 99 for a house that has none, less for one whose windows were taken for balconies.
LEAST = {
    0: {2: 3, 8: 99}, 1: {0: 99, 2: 99, 3: 4, 4: 99, 5: 99}, 2: {0: 99, 1: 99, 2: 99, 3: 99, 5: 99, 6: 99, 7: 99}, 3: {1: 99},
    4: {2: 99, 3: 99, 4: 99, 5: 99, 7: 99, 8: 99}, 5: {0: 2.5, 1: 2.2, 2: 99, 6: 99}, 6: {1: 99, 2: 99, 9: 3, 10: 99}, 7: {9: 99, 10: 99},
    8: {0: 99, 1: 2}, 9: {5: 99, 6: 99, 7: 99, 8: 99, 9: 99}, 10: {3: 99}, 12: {1: 99, 3: 3, 8: 2}, 13: {0: 99, 1: 2.5}, 14: {1: 3},
    16: {4: 99}, 17: {0: 99, 3: 99, 7: 99, 8: 99}, 18: {0: 99}, 19: {0: 99, 1: 99, 7: 99, 8: 99}, 20: {1: 99, 9: 99},
    28: {2: 99}, 29: {7: 99}, 35: {1: 99, 9: 99}, 36: {4: 99}, 37: {0: 2, 2: 1.5, 29: 99}, 38: {5: 99, 17: 99, 22: 99, 24: 2, 25: 99},
}

def pictures():
    """Every picture on the sheets once: [x, y, right, bottom], pixels in a metre, height of its foot."""
    sheets = {}
    for tile in json.loads((world/'skins.json').read_text())['tiles'].values():
        for r in tile:
            x, y, X, Y = r[7:11]
            rect = (min(x, X), y, max(x, X), Y)
            foot = r[12]/10 if len(r) > 12 else 0
            sheets.setdefault(r[6], {}).setdefault(rect, ((Y-y)/(r[5]/10-foot), foot))
    for n, rects in sheets.items():
        keep = {}
        for a, v in sorted(rects.items(), key=lambda t: -(t[0][2]-t[0][0])*(t[0][3]-t[0][1])):
            if not any(a[0] >= b[0]-2 and a[1] >= b[1]-2 and a[2] <= b[2]+2 and a[3] <= b[3]+2 for b in keep): keep[a] = v
        yield n, keep

def smooth(a, h, w): return ndi.uniform_filter(a, (max(1, int(h)), max(1, int(w))), mode='nearest')

def scores(im, s):
    """For each pixel, how much it looks like the underside of a balcony, with bars above it and none below."""
    g = im.astype(np.float32)
    ix = np.abs(g-ndi.uniform_filter1d(g, max(3, int(.2*s)), axis=1, mode='nearest'))
    iy = np.abs(np.diff(ndi.uniform_filter1d(g, max(3, int(.5*s)), axis=1, mode='nearest'), axis=0, prepend=g[:1]))
    # strokes that run upright: smoothing along them keeps them, and takes leaves and noise away
    up = ndi.uniform_filter1d(g, max(3, int(.28*s)), axis=0, mode='nearest')
    bars = np.abs(up-ndi.uniform_filter1d(up, max(3, int(.22*s)), axis=1, mode='nearest'))
    bars = np.minimum(bars, 40)
    W = .7*s
    band = smooth(bars, .72*s, W)
    shift = lambda a, d: ndi.shift(a, (d*s, 0), order=0, mode='nearest')
    rail = shift(band, .62)              # bars from .98 to .26 m over the underside
    under = shift(smooth(bars, .3*s, W), -.25)
    over = shift(smooth(bars, .35*s, W), 1.3)
    edge = ndi.maximum_filter1d(smooth(iy, 1, W), max(1, int(.14*s)), axis=0)
    level = smooth(g, .12*s, W)
    shade = shift(smooth(g, .14*s, W), .13)-shift(smooth(g, .2*s, W), -.16)  # the slab is lighter than what it shades
    contrast = max(8, g.std())
    return (rail-.8*np.maximum(under, .35*over))/contrast*2.2+np.clip(edge/contrast*2.2, 0, .6)+np.clip(shade/contrast, -.25, .5)*.7

def find(im, s, foot, limit):
    h, w = im.shape
    v = scores(im, s)
    v[int(max(0, h-(3.7-foot)*s)):] = -9           # below that hang the signs of the shops
    v[:int(1.9*s)] = -9                             # nor in the parapet of the roof
    peak = (v == ndi.maximum_filter1d(v, int(1.5*s), axis=0)) & (v > limit)
    # peaks of neighbouring columns make one balcony
    lab, _ = ndi.label(ndi.binary_dilation(peak, np.ones((max(3, int(.2*s)), max(3, int(.12*s))))))
    out = []
    for i, box in enumerate(ndi.find_objects(lab), 1):
        ys, xs = np.nonzero((lab[box] == i) & peak[box])
        if not len(xs): continue
        x0, x1, y = xs.min()+box[1].start, xs.max()+1+box[1].start, int(np.median(ys))+box[0].start
        x0, x1 = max(0, x0-int(.1*s)), min(w, x1+int(.1*s))
        if (x1-x0)/s < 1.05 or len(np.unique(xs))/(x1-x0) < .6: continue
        out.append([x0, x1, y, float(v[ys+box[0].start, xs+box[1].start].mean())])
    return out

def floors(found, s, h):
    """The heights of the balconies in the picture: rows at least 2.7 m apart that together hold the most of them."""
    row = np.zeros(h+1)
    for x0, x1, y, v in found: row[y] += (x1-x0)/s*max(0, v-.35)
    row = ndi.gaussian_filter1d(row, .1*s)
    gap, best, back = int(2.7*s), np.zeros(h+1), np.full(h+1, -1)
    top = np.zeros(h+1, int)                      # where the best sum up to here is
    for y in range(h+1):
        best[y] = row[y]
        if y >= gap and best[top[y-gap]] > 0: best[y] += best[top[y-gap]]; back[y] = top[y-gap]
        top[y] = y if y == 0 or best[y] > best[top[y-1]] else top[y-1]
    y, out = top[h], []
    while y >= 0: out.append(y); y = back[y]
    least = .22*np.median(row[out]) if out else 0
    return [y for y in out if row[y] > least and row[y] > 0]

def regular(found, s, h):
    """One row of balconies on each floor; pieces of one balcony joined."""
    rows, out = floors(found, s, h), []
    for y in rows:
        line = sorted(f for f in found if abs(f[2]-y) < .42*s)
        done = []
        for f in line:
            if done and f[0]-done[-1][1] < .3*s and abs(f[2]-done[-1][2]) < .3*s:
                d = done[-1]; a, b = d[1]-d[0], f[1]-f[0]
                done[-1] = [d[0], max(d[1], f[1]), int((d[2]*a+f[2]*b)/(a+b)), (d[3]*a+f[3]*b)/(a+b)]
            elif not done or f[0] >= done[-1][1]-2: done.append(list(f))
            elif f[3]*(f[1]-f[0]) > done[-1][3]*(done[-1][1]-done[-1][0]): done[-1] = list(f)
        out += done
    # a balcony has others over or under it, or is plain to see
    mate = lambda a, b: b is not a and abs(a[2]-b[2]) > 2*s and min(a[1], b[1])-max(a[0], b[0]) > .6*min(a[1]-a[0], b[1]-b[0])
    out = [a for a in out if a[3] > 1.2 or sum(mate(a, b) for b in out) >= 2 and a[3] > .72]
    # one half hidden takes the ends of those over and under it, where they agree
    ends = []
    for a in out:
        over = [b for b in out if b is not a and abs(a[2]-b[2]) > 2*s and b[0] < a[0]+.3*s and b[1] > a[1]-.3*s and a[1]-a[0] > .3*(b[1]-b[0])]
        m0, m1 = (np.median([b[k] for b in over]) if over else 0 for k in (0, 1))
        alike = [b for b in over if abs(b[0]-m0) < .8*s and abs(b[1]-m1) < .8*s]
        ends.append((min(a[0], int(m0)), max(a[1], int(m1)), *a[2:]) if len(alike) >= 2 else tuple(a))
    out = []
    for a in sorted(ends, key=lambda a: a[0]-a[1]):
        if not any(abs(a[2]-b[2]) < 1.5*s and a[0] < b[1] and a[1] > b[0] for b in out): out.append(a)
    return out

if __name__ == '__main__':
    look = Path(sys.argv[sys.argv.index('--look')+1]) if '--look' in sys.argv else None
    out, total = {}, 0
    for n, rects in sorted(pictures()):
        full = Image.open(world/'skin'/f'{n}.webp').convert('RGB')
        grey, draw = np.asarray(full.convert('L')), ImageDraw.Draw(full)
        rows = []
        for k, ((x, y, X, Y), (s, foot)) in enumerate(sorted(rects.items())):
            least = LEAST.get(n, {}).get(k, 0)
            for a, b, c, v in regular(find(grey[y:Y, x:X], s, foot, .62), s, Y-y):
                if (b-a)/s < least: continue
                rows.append([int(x+a), int(y+c-1.02*s), int(b-a), int(1.05*s)])
                draw.rectangle([x+a, y+c-1.02*s, x+b, y+c], outline='#0f0', width=3)
            draw.rectangle([x, y, X, Y], outline='#00f', width=2)
            draw.rectangle([x, y, x+110, y+70], fill='#000'); draw.text((x+8, y), str(k), fill='#ff0', font_size=62)
        out[n] = rows; total += len(rows)
        if look: full.save(look/f'{n}.jpg', quality=85)
    print(total, 'balconies')
    Path('src/buildings/balconies.json').write_text(json.dumps(out, separators=(',', ':'))+'\n')
