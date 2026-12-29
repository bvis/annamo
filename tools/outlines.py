"""What tools/catastro.py writes, from two open sources, for when the registry's own service will not serve a whole town: the registry's houses as
EUBUCCO v0.2 collected them (outline, floors, year, use; ODbL, eubucco.com), cut into parts of different heights by the ICGC's 1 m LiDAR (CC BY 4.0).
usage: python tools/outlines.py W S E N town.parquet out_dir     a box in UTM 31N; town.parquet: EUBUCCO's rows of one town (city_id ES08101 is L'Hospitalet)
There are no plots here, so each house stands for its own. `catastro.py whole`, from the registry's files of a town, is the better source; then
       python tools/outlines.py tall out_dir out_dir/pictures     reads its parts' heights off the pictures this tool fetched, and
       python tools/outlines.py level out_dir plan.json           the ground, as `catastro.py heights` does."""
import sys,os,io,json,math,numpy as np,requests,cv2,shapely
import pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
from PIL import Image
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import catastro as C
SIDE=1000; STEP=.2309   # metres of height to one step of grey in the service's picture, which ends at 255
USE={'industrial':'industrial','public':'3_publicServices','commercial':'2_retail'}
def picture(a):
    e,n,cache=a; f=f'{cache}/{e}_{n}.tif'
    if not os.path.exists(f):
        r=requests.get(C.WMS,params=dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetMap',LAYERS=C.TALL,STYLES='',SRS='EPSG:25831',BBOX=f'{e},{n},{e+SIDE},{n+SIDE}',WIDTH=SIDE,HEIGHT=SIDE,FORMAT='image/tiff'),timeout=180)
        r.raise_for_status(); assert r.headers['content-type']=='image/tiff',r.text[:200]; open(f,'wb').write(r.content)
    return e,n,np.array(Image.open(f))[...,0]
def polygons(g): return [g] if g.geom_type=='Polygon' else [p for q in getattr(g,'geoms',[]) for p in polygons(q)]
def main(W,S,E,N,town,out):
    os.makedirs(out+'/pictures',exist_ok=True); H=np.zeros((N-S,E-W),np.uint8)
    boxes=[(e,n,out+'/pictures') for e in range(W,E,SIDE) for n in range(S,N,SIDE)]
    with ThreadPoolExecutor(4) as ex:
        for e,n,a in ex.map(picture,boxes):
            w,h=min(SIDE,E-e),min(SIDE,N-n); H[N-n-h:N-n,e-W:e-W+w]=a[SIDE-h:,:w]
    t=pq.read_table(town); to=Transformer.from_crs(3035,25831,always_xy=True)
    rows=t.select(['id','floors','construction_year','subtype','geometry']).to_pylist()
    parts=[];houses=[];plots=[];tall={}
    for n,r in enumerate(rows):
        g=shapely.transform(shapely.from_wkb(r['geometry']),lambda c:np.column_stack(to.transform(c[:,0],c[:,1])))
        floors=max(1,round(float(r['floors'] or 1))); ref=f'E{n}'
        for p in polygons(shapely.make_valid(g)):
            x0,y0,x1,y1=p.bounds
            if p.area<4 or x0<W+1 or x1>E-1 or y0<S+1 or y1>N-1: continue
            px0,px1=int(x0-W),int(math.ceil(x1-W)); py0,py1=int(N-y1),int(math.ceil(N-y0))
            ring=lambda q:np.round((np.array(q.coords)-(W+px0+.5,N-py0-.5))*(1,-1)*4).astype(np.int32)   # quarter metres
            m=np.zeros((py1-py0,px1-px0),np.uint8); cv2.fillPoly(m,[ring(p.exterior)],1,8,2)
            for h in p.interiors: cv2.fillPoly(m,[ring(h)],0,8,2)
            z=H[py0:py1,px0:px1]*STEP
            # storeys by the laser; what it sees as next to nothing under a house is a newer house or a yard: the registry's floors then
            lv=np.clip(np.rint((z-1.2)/3.05),1,40).astype(np.uint8); seen=(z>2.2)&(m>0)
            if seen.sum()<.5*max(1,m.sum()): lv[:]=min(floors,40)
            else: lv[~seen]=1
            lv=cv2.medianBlur(lv,3); lv[m==0]=0
            pieces=[];done=Polygon()
            levels,count=np.unique(lv[lv>0],return_counts=True)
            for k in levels[np.argsort(-count)][1:]:
                c,_=cv2.findContours(cv2.resize((lv==k).astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_NEAREST),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
                for q in c:
                    q=cv2.approxPolyDP(q,5,True)[:,0]
                    if len(q)<3 or cv2.contourArea(q)<25*16: continue
                    s=shapely.make_valid(Polygon(np.column_stack((W+px0+(q[:,0]+.5)/4,N-py0-(q[:,1]+.5)/4)))).intersection(p).difference(done)
                    for s in polygons(s):
                        if s.area>20 and s.area/s.length>.8: pieces.append((s,int(k))); done=unary_union([done,s])
            main_=int(levels[np.argmax(count)]) if len(levels) else floors
            for s in polygons(p.difference(done.buffer(.05)) if not done.is_empty else p):
                if s.area>4: pieces.append((s,main_))
            for i,(s,k) in enumerate(pieces):
                key=f'{ref}_part{i}'; rings=[[[round(x,2),round(y,2)] for x,y in q.coords] for q in (s.exterior,*s.interiors)]
                if len(rings[0])<4: continue
                parts.append(dict(ref=key,rings=[rings],floors=k,year=0,use='')); tall[key]=[round(1.2+3.05*k,1)]
            outline=[[[round(x,2),round(y,2)] for x,y in q.coords] for q in (p.exterior,*p.interiors)]
            houses.append(dict(ref=ref,rings=[outline],floors=floors,year=r['construction_year'] or 0,use=USE.get(r['subtype'],'')))
            plots.append(dict(ref=ref,rings=[outline],floors=0,year=0,use=''))
        if n%2000==1999: print(n+1,'of',len(rows),flush=True)
    for k,d in dict(parts=parts,houses=houses,plots=plots,tall=tall).items(): json.dump(d,open(f'{out}/{k}.json','w'),separators=(',',':'))
    print('houses',len(houses),'parts',len(parts))
def tall(out,cache):
    """What catastro.py heights asks point by point, read off the same pictures for the registry's own parts."""
    parts=[p for p in json.load(open(out+'/parts.json')) if p['floors']>0]; pics={}; o={}
    for f in os.listdir(cache):
        if f.endswith('.tif'): e,n=map(int,f[:-4].split('_')); pics[e//SIDE,n//SIDE]=(e,n,np.array(Image.open(f'{cache}/{f}'))[...,0])
    e0=min(e for e,_,_ in pics.values()); n0=min(n for _,n,_ in pics.values()); e1=max(e for e,_,_ in pics.values())+SIDE; n1=max(n for _,n,_ in pics.values())+SIDE
    H=np.zeros((n1-n0,e1-e0),np.uint8)
    for e,n,a in pics.values(): H[n1-n-a.shape[0]:n1-n,e-e0:e-e0+a.shape[1]]=a
    for p in parts:
        for r in p['rings']:
            x,y=np.array(r[0]).T; x0,y0,x1,y1=x.min(),y.min(),x.max(),y.max()
            if x0<e0 or x1>e1-1 or y0<n0+1 or y1>n1: continue
            px0,py0=int(x0-e0),int(n1-y1); m=np.zeros((int(math.ceil(n1-y0))-py0+1,int(math.ceil(x1-e0))-px0+1),np.uint8)
            for i,q in enumerate(r): cv2.fillPoly(m,[np.round((np.array(q)-(e0+px0+.5,n1-py0-.5))*(1,-1)*4).astype(np.int32)],0 if i else 1,8,2)
            z=H[py0:py0+m.shape[0],px0:px0+m.shape[1]]; v=z[(m[:z.shape[0],:z.shape[1]]>0)]
            if not len(v): continue
            h=float(np.percentile(v,60))*STEP
            if np.percentile(v,60)>=255: h=1.2+3.05*p['floors']   # past what the picture holds
            o.setdefault(p['ref'],[]).append(round(h,1))
    json.dump(o,open(out+'/tall.json','w')); print('heights for',len(o),'of',len(parts),'parts')
def level(out,planned,grid=24):
    """The ground on a grid, as catastro.py heights asks for it."""
    import frame as G; T=G.TILE
    area=shapely.union_all([Polygon([G.utm(x,z) for x,z in box(i*T-130,j*T-130,i*T+T+130,j*T+T+130).exterior.coords]) for i,j in json.load(open(planned))['tiles']]); shapely.prepare(area)
    w,s,e,n=area.bounds; w,s=w//grid*grid,s//grid*grid; P=[(x,y) for x in np.arange(w,e,grid) for y in np.arange(s,n,grid) if area.contains(shapely.Point(x,y))]; print(len(P),'points of ground',flush=True)
    with ThreadPoolExecutor(16) as ex: json.dump([[x,y,v] for (x,y),v in zip(P,ex.map(lambda q:C.ask(C.BARE,*q),P)) if v is not None],open(out+'/level.json','w'))
if __name__=='__main__':
    if sys.argv[1]=='level': level(*sys.argv[2:4])
    elif sys.argv[1]=='tall': tall(*sys.argv[2:4])
    else: main(*map(int,sys.argv[1:5]),*sys.argv[5:7])
