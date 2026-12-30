"""Which jets a fountain's basin has, by its shape: an estimate. For tools/world/build_water.py and cities/barcelona/tools/water.py."""
import math,re
import numpy as np,shapely
from shapely.geometry import Point
def spouts(jet,g,name,most=6):
    """Calls jet(x, z, height, dx, dz) for each. `most`: how high the one in the middle of a round basin may go."""
    g=max(shapely.get_parts(g),key=lambda q:q.area); A=g.area; c=g.centroid; inner=g.buffer(-.5)
    if inner.is_empty: return
    if not inner.contains(c): c=inner.representative_point()
    q=np.array(g.minimum_rotated_rectangle.exterior.coords); a,b=q[1]-q[0],q[2]-q[1]
    if np.hypot(*a)<np.hypot(*b): a,b=b,a
    L,B=np.hypot(*a),np.hypot(*b); u=a/L; v=b/B
    if 'Màgica' in name:
        for n,r,h,lean in((1,0,15,0),(6,2.6,11,.3),(16,7,6.5,-2.4),(24,12.5,3.6,3.4),(36,19,2.4,-3.6)):
            for i in range(n):
                t=i/n*2*math.pi; d=np.array([math.cos(t),math.sin(t)]); p=np.array([c.x,c.y])+d*r
                if inner.contains(Point(p)) and inner.contains(Point(p+d*lean)): jet(*p,h,*(d*lean),1)
        return
    low=bool(re.search('cascad',name,re.I))
    if B/L>.55:
        R=B/2; h=.7 if low else min(most,.9+.42*R)
        jet(c.x,c.y,h*(1.25 if R>5 else 1))
        if R>1.7:
            n=int(min(24,max(6,round(2*math.pi*R/2)))); n-=n%2
            for i in range(n):
                t=i/n*2*math.pi; d=np.array([math.cos(t),math.sin(t)]); r=.78*R
                p=np.array([c.x,c.y])+d*r; e=-d*r*.55
                if inner.contains(Point(p)) and inner.contains(Point(p+e)): jet(*p,h*.45,*e)
    else:
        n=int(min(16,max(2,round(L/(2.6 if L<30 else L/14))))); h=.5 if low else min(2.4,.8+.16*B)
        for i in range(n):
            p=np.array([c.x,c.y])+u*((i+.5)/n-.5)*(L-1.2)
            if inner.contains(Point(p)): jet(*p,h*(1.3 if i%2 else 1))
