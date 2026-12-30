"""Says how the streets lie on the ground: how far they lean sideways, and how bumpy and steep they are.

usage: python tools/passes/measure_roads.py"""
from repo import ROOT
import json,re,glob,os
from pathlib import Path
import numpy as np

class Grid:
    """The ground as H() in src/shared/land.js: a 16 m grid of flat triangles, cut along x-z."""
    def __init__(s,world):
        L=json.loads((world/'heights.json').read_text()); nx,nz,s.x0,s.z0=L['nx'],L['nz'],L['x0'],L['z0']
        D=np.array(L['d'][:nx*nz]).reshape(nz,nx); D[:,0]=np.cumsum(D[:,0]); s.h=np.cumsum(D,1)/10
    def weights(s,x,z):
        """The three nodes under each place, and how much of the height each gives."""
        nz,nx=s.h.shape; x=x/16-s.x0; z=z/16-s.z0
        i=np.clip(np.floor(x).astype(int),0,nx-2); j=np.clip(np.floor(z).astype(int),0,nz-2); a=np.clip(x-i,0,1); b=np.clip(z-j,0,1); k=j*nx+i
        u=a>=b
        return [(k,np.where(u,1-a,1-b)),(np.where(u,k+1,k+nx),np.abs(a-b)),(k+nx+1,np.where(u,b,a))]
    def __call__(s,x,z): return sum(s.h.ravel()[k]*v for k,v in s.weights(x,z))

def squares(world):
    for f in sorted(glob.glob(str(world/'*_*.json'))):
        if not re.match(r'-?\d+_-?\d+\.json$',os.path.basename(f)): continue
        for key,t in json.loads(Path(f).read_text()).items():
            yield tuple(map(int,key.split('_'))),t

_streets={}
def streets(world):
    """A place every 4 m along every street on the ground: x, z, its direction, half its width."""
    if world not in _streets:
        S=[]
        for (i,j),t in squares(world):
            for e in t.get('edges',[]):
                if len(e)>8 and e[8]: continue
                a=np.array(e[5],float).reshape(-1,2).cumsum(0)*.1+(i*400,j*400)
                for p,q in zip(a[:-1],a[1:]):
                    d=q-p; l=np.hypot(*d)
                    if l<1: continue
                    S+=[(*(p+d*s/l),*(d/l),max(e[3]*.05,2)) for s in np.arange(min(2,l/2),l,4)]
        _streets[world]=np.array(S)
    return _streets[world]

def report(G,world):
    x,z,ux,uz,half=streets(world).T
    tilt=np.abs(G(x-uz*half,z+ux*half)-G(x+uz*half,z-ux*half))/(2*half)
    bump=np.abs(G(x-ux*8,z-uz*8)-2*G(x,z)+G(x+ux*8,z+uz*8))
    grade=np.abs(G(x+ux*8,z+uz*8)-G(x-ux*8,z-uz*8))/16
    hill=grade+tilt>.06
    print(' places on streets',len(x),'on slopes',int(hill.sum()))
    for n,v in (('lean',tilt),('bump m',bump),('climb',grade)):
        print(' ',n,'on slopes, half/9 in 10/99 in 100 under',np.round(np.percentile(v[hill],[50,90,99]),3))
    print('  lean over 8%',int((tilt>.08).sum()),'over 15%',int((tilt>.15).sum()),'bumps over half a metre',int((bump>.5).sum()))

if __name__=='__main__':
    world=Path(ROOT)/'public'/'world'
    report(Grid(world),world)
