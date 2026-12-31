"""The rings of a finished square: whole decimetres, each point a step from the one before, from the corner of its 400 m tile."""
import numpy as np
from shapely.geometry import Polygon

def origin(key):
    """The corner of the tile `3_-2`, in metres."""
    return np.array([int(v)*400. for v in key.split('_')])

def points(steps,x=0,z=0):
    """A ring of a square as a list of points in metres, from the corner (x, z)."""
    return [(a/10+x,b/10+z) for a,b in np.array(steps[:len(steps)//2*2]).reshape(-1,2).cumsum(0).tolist()]

def run(steps,origin):
    """A ring of a square as points of the city in metres."""
    return np.array(steps,float).reshape(-1,2).cumsum(0)/10+origin

def poly(rings,origin):
    """The polygon of an outline and its holes, mended if need be. Empty if it cannot be one."""
    try:
        a=Polygon(run(rings[0],origin),[run(h,origin) for h in rings[1:] if len(h)>5]); return a if a.is_valid else a.buffer(0)
    except Exception: return Polygon()

def pack(polygon,origin):
    """A polygon back to the file's short whole numbers, or None if nothing of its outline is left."""
    out=[]
    for r in [polygon.exterior,*polygon.interiors]:
        a=np.round((np.array(r.coords)[:-1]-origin)*10).astype(int); a=a[np.r_[True,np.any(np.diff(a,axis=0),axis=1)]]
        if len(a)>2: out.append(np.diff(a,axis=0,prepend=[[0,0]]).flatten().tolist())
        elif not out: return None
    return out
