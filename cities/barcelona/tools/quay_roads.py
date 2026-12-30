"""Lifts the road that comes down from the Pont de la Cros onto the ground that tools/passes/harbor.py measured.

python cities/barcelona/tools/quay_roads.py [--write]     after harbor.py; running it twice changes nothing

build_rondas laid the foot of the ramp on the old grid of 16 m, which ran halfway between the quay and the square above it. The square
now stands at its real height, so the road lay up to two metres under the pavements beside it and one looked through the gap at the sea."""
import glob,json,sys
from pathlib import Path
import numpy as np
BOX=(6498,-5662,6575,-5500); W=Path('public/world'); L=json.loads((W/'heights.json').read_text()); nx,nz=L['nx'],L['nz']
G=np.array(L['d'][:nx*nz]).reshape(nz,nx); G[:,0]=np.cumsum(G[:,0]); G=np.cumsum(G,1)/10
for b in json.loads((W/'harbor.json').read_text()).values():
    for n,v in b['up']: G[n//nx,n%nx]=v/10
def ground(x,z):
    u=x/16-L['x0']; v=z/16-L['z0']; i,j=int(u),int(v); a,b=u-i,v-j; p,q,r,t=G[j,i],G[j,i+1],G[j+1,i],G[j+1,i+1]
    return p+a*(q-p)+b*(t-q) if a>=b else p+b*(r-p)+a*(t-r)
for f in sorted(glob.glob(str(W/'[0-9]*_-[0-9]*.json'))):
    D=json.loads(Path(f).read_text()); n=0
    for key,t in D.items():
        r=t.get('road'); ox,oz=(int(v)*400 for v in key.split('_'))
        if not r or ox+400<BOX[0] or ox>BOX[2] or oz+400<BOX[1] or oz>BOX[3]: continue
        def up(l,x,z,y):
            global n
            X,Z=ox+l[x]/100,oz+l[z]/100
            if BOX[0]<X<BOX[2] and BOX[1]<Z<BOX[3] and l[y]<(h:=round(ground(X,Z)*100)): l[y]=h; n+=1
        for i in range(0,len(r['v']),3): up(r['v'],i,i+1,i+2)
        # the traffic keeps its own heights beside the surface (decimetres along the way, centimetres up): they go up with it
        for e in t.get('edges',[]):
            if len(e)<9 or not e[8]: continue
            x=z=0
            for i in range(len(e[8])):
                x+=e[5][2*i]; z+=e[5][2*i+1]; X,Z=ox+x/10,oz+z/10
                if BOX[0]<X<BOX[2] and BOX[1]<Z<BOX[3] and e[8][i]<(h:=round(ground(X,Z)*100)): e[8][i]=h; n+=1
        for e in r.get('w',[]): up(e,1,2,7); up(e,3,4,8)
        for e in r.get('p',[]):
            for i in range(2,len(e)-2,3): up(e,i,i+1,i+2)
        for e in r.get('lamps',[]): up(e,0,1,2)
    if n: print(f,n,'heights lifted')
    if n and '--write' in sys.argv: Path(f).write_text(json.dumps(D,ensure_ascii=False,separators=(',',':')))
