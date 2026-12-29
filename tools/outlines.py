"""What `catastro.py heights` asks of the ICGC point by point, read off pictures of its 1 m LiDAR instead (CC BY 4.0): a few dozen requests for a
whole town instead of some hundred thousand.
usage: python tools/outlines.py tall W S E N out_dir     after `catastro.py whole`: how high each part stands; the box in UTM 31N
       python tools/outlines.py level out_dir plan.json  the ground on a grid"""
import sys,os,json,math,numpy as np,requests,cv2,shapely
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from shapely.geometry import Polygon,box
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import catastro as C
SIDE=1000; STEP=.2309   # metres of height to one step of grey in the service's picture, which ends at 255
def picture(a):
    e,n,cache=a; f=f'{cache}/{e}_{n}.tif'
    if not os.path.exists(f):
        r=requests.get(C.WMS,params=dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetMap',LAYERS=C.TALL,STYLES='',SRS='EPSG:25831',BBOX=f'{e},{n},{e+SIDE},{n+SIDE}',WIDTH=SIDE,HEIGHT=SIDE,FORMAT='image/tiff'),timeout=180)
        r.raise_for_status(); assert r.headers['content-type']=='image/tiff',r.text[:200]; open(f,'wb').write(r.content)
    return e,n,np.array(Image.open(f))[...,0]
def tall(W,S,E,N,out):
    os.makedirs(out+'/pictures',exist_ok=True); H=np.zeros((N-S,E-W),np.uint8)
    boxes=[(e,n,out+'/pictures') for e in range(W,E,SIDE) for n in range(S,N,SIDE)]
    with ThreadPoolExecutor(4) as ex:
        for e,n,a in ex.map(picture,boxes):
            w,h=min(SIDE,E-e),min(SIDE,N-n); H[N-n-h:N-n,e-W:e-W+w]=a[SIDE-h:,:w]
    parts=[p for p in json.load(open(out+'/parts.json')) if p['floors']>0]; o={}
    for p in parts:
        for r in p['rings']:
            x,y=np.array(r[0]).T; x0,y0,x1,y1=x.min(),y.min(),x.max(),y.max()
            if x0<W or x1>E-1 or y0<S+1 or y1>N: continue
            px0,py0=int(x0-W),int(N-y1); m=np.zeros((int(math.ceil(N-y0))-py0+1,int(math.ceil(x1-W))-px0+1),np.uint8)
            for i,q in enumerate(r): cv2.fillPoly(m,[np.round((np.array(q)-(W+px0+.5,N-py0-.5))*(1,-1)*4).astype(np.int32)],0 if i else 1,8,2)
            z=H[py0:py0+m.shape[0],px0:px0+m.shape[1]]; v=z[(m[:z.shape[0],:z.shape[1]]>0)]
            if not len(v): continue
            g=np.percentile(v,60); o.setdefault(p['ref'],[]).append(round(float(g*STEP if g<255 else 1.2+3.05*p['floors']),1))   # past what the picture holds: by the floors
    json.dump(o,open(out+'/tall.json','w')); print('heights for',len(o),'of',len(parts),'parts')
def level(out,planned,grid=24):
    """The ground on a grid, as catastro.py heights asks for it."""
    import frame as G; T=G.TILE
    area=shapely.union_all([Polygon([G.utm(x,z) for x,z in box(i*T-130,j*T-130,i*T+T+130,j*T+T+130).exterior.coords]) for i,j in json.load(open(planned))['tiles']]); shapely.prepare(area)
    w,s,e,n=area.bounds; w,s=w//grid*grid,s//grid*grid; P=[(x,y) for x in np.arange(w,e,grid) for y in np.arange(s,n,grid) if area.contains(shapely.Point(x,y))]; print(len(P),'points of ground',flush=True)
    with ThreadPoolExecutor(16) as ex: json.dump([[x,y,v] for (x,y),v in zip(P,ex.map(lambda q:C.ask(C.BARE,*q),P)) if v is not None],open(out+'/level.json','w'))
if __name__=='__main__':
    if sys.argv[1:2]==['level']: level(*sys.argv[2:4])
    elif sys.argv[1:2]==['tall']: tall(*map(int,sys.argv[2:6]),sys.argv[6])
    else: sys.exit(__doc__)
