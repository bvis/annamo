"""The houses of the finished squares and their street fronts."""
import collections as C,glob,json,math
import numpy as np,shapely
from shapely.geometry import LineString,Polygon
import frame as G
T=G.TILE
def ring(r,o): a=np.cumsum(np.array(r,float).reshape(-1,2),0)/10+o; return a
def survey(OUT):   # the houses of the finished squares, their street fronts, and which square each is in
    units=[]; walls=C.defaultdict(list); where={}
    for f in glob.glob(OUT+'/[-0-9]*_*.json'):
        for k,t in json.load(open(f)).items():
            i,j=map(int,k.split('_')); o=np.array([i*T,j*T])
            for u in t.get('units',[]):
                r=ring(u[6][0],o)
                if len(r)<3: continue
                units.append((u[2],u[0]/10,shapely.make_valid(Polygon(r)))); where[u[2]]=k; c=u[7]; a=0; fresh=True
                while a<len(c):
                    if fresh: x,z=c[a],c[a+1]; a+=2; fresh=False; continue
                    if c[a]==9999: a+=1; fresh=True; continue
                    dx,dz,lo,kd=c[a:a+4]; a+=4
                    if kd==0 and lo<5 and math.hypot(dx,dz)>25: walls[u[2]].append((x/10+o[0],z/10+o[1],(x+dx)/10+o[0],(z+dz)/10+o[1]))
                    x+=dx; z+=dz
    return units,walls,where
def fronts(walls,OUT):   # the street fronts as (house, wall), a tree of them in that order, and whether a point lies within the squares
    front=[(b,w) for b,l in walls.items() for w in l]; tree=shapely.STRtree([LineString([w[:2],w[2:]]) for _,w in front])
    L=np.array([list(map(int,k.split('_'))) for f in glob.glob(OUT+'/[-0-9]*_*.json') for k in json.load(open(f))]); X0,Z0=L.min(0)*T; X1,Z1=(L.max(0)+1)*T
    return front,tree,lambda p:X0<p.x<X1 and Z0<p.y<Z1
