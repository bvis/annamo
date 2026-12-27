"""Rebuild the distant skyline for tiles with surveyed height changes."""
import collections as C
import json
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union

def pts(r): return np.cumsum(np.array(r,float).reshape(-1,2),0)/10
def polys(g): return [g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']

def skyline(t):
    by=C.defaultdict(list)
    for h,n,b,pub,base,hd,rings,ch in t.get('units',[]):
        try: p=Polygon(pts(rings[0])).buffer(0)
        except Exception: continue
        if h>22 and p.area>14: by[round(h/30)].append(p.buffer(.25,join_style=2))
    far=[]
    for h in sorted(by,reverse=True):   # tallest first; a lower roof does not run under a higher one
        g=unary_union(by[h]).buffer(1.2,join_style=2).buffer(-1.4,join_style=2).simplify(1.6)
        for p in polys(g):
            if p.area<30 or len(p.exterior.coords)<4: continue
            q=np.round(np.array(p.exterior.coords[:-1])*2).astype(int); q=q[np.r_[True,(np.diff(q,axis=0)!=0).any(1)]]
            if len(q)<3: continue
            if Polygon(q).exterior.is_ccw: q=q[::-1]
            far.append([h*6,[int(v) for v in np.concatenate([q[:1],np.diff(q,axis=0)]).ravel()]])
    return far


def refresh(world,keys):
    for file in world.glob('far-*.json'):
        far=json.loads(file.read_text())
        changed=False
        for key in keys.intersection(far):
            i,j=map(int,key.split('_'))
            source=world/f'{i>>1}_{j>>1}.json'
            tile=json.loads(source.read_text())[key]
            far[key]=skyline(tile)
            changed=True
        if changed:
            file.write_text(json.dumps(far,separators=(',',':')))


if __name__=='__main__':
    import sys
    refresh(Path('public/world'),set(Path(sys.argv[1]).read_text().split()))
