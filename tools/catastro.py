"""Plots, buildings and measured heights past Barcelona's city line, where its 1:1000 map ends: from the land registry (Dirección General del
Catastro, INSPIRE) and from the ICGC's 2021-2023 LiDAR of Catalonia at 1 m (CC BY 4.0).
usage: python tools/catastro.py fetch W S E N out_dir        a box in UTM 31N; keeps what it has already fetched
       python tools/catastro.py whole W S E N out_dir A.ES.SDGC.BU.08015.zip A.ES.SDGC.CP.08015.zip    the same from the files of a whole town
           (https://www.catastro.hacienda.gob.es/webinspire/index.html), much faster; adds to what out_dir has
       python tools/catastro.py heights out_dir plan.json    how high each part stands above the ground, and the ground on a grid; only within the plan's tiles; a few minutes
Writes parts.json, houses.json and plots.json, then tall.json and level.json. survey_registry.py takes it from there."""
import sys,os,re,json,time,zipfile,threading,numpy as np,requests,shapely
from concurrent.futures import ThreadPoolExecutor
from shapely.geometry import Polygon
BU='https://ovc.catastro.meh.es/INSPIRE/wfs%s.aspx?service=WFS&version=2.0.0&request=GetFeature&typenames=%s&bbox=%d,%d,%d,%d&srsname=EPSG::25831'
KIND=dict(parts=('BU','BU:BuildingPart','BuildingPart'),houses=('BU','BU:Building','Building'),plots=('CP','CP:CadastralParcel','CadastralParcel')); STEP=400
WMS='https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms'; TALL='model-alcaries-catalunya-lidar-1m-2021-2023'; BARE='model-elevacions-terreny-catalunya-lidar-1m-2021-2023'
here=threading.local()
def get(url,**k):
    if not hasattr(here,'s'): here.s=requests.Session(); here.s.headers['User-Agent']='map-tool/1.0'
    for n in range(5):
        try: r=here.s.get(url,timeout=60,**k); r.raise_for_status(); return r.text
        except requests.RequestException:
            if n==4: raise
            time.sleep(2**n)
def rings(s):
    """Every patch of a feature: its outline, then its holes."""
    o=[]
    for p in re.findall(r'<gml:PolygonPatch>(.*?)</gml:PolygonPatch>',s,re.S) or [s]:
        r=[np.array(q.split(),float).reshape(-1,2).round(2).tolist() for q in re.findall(r'<gml:posList[^>]*>([^<]*)<',p)]
        if r and len(r[0])>3: o.append(r)
    return o
def features(tag,t):
    """What a file holds of one kind, by its reference in the register."""
    o={}
    for m in re.finditer(rf'<(?:[\w-]+:)?{tag} gml:id="ES\.SDGC\.\w+\.([^"]+)".*?</(?:[\w-]+:)?{tag}>',t,re.S):
        ref,s=m[1],m[0]; q=lambda p:(re.search(p,s) or [0,None])[1]; r=rings(s)
        if r: o[ref]=dict(ref=ref,rings=r,floors=int(q(r'numberOfFloorsAboveGround>(\d+)') or 0),year=int(q(r'beginning>(\d{4})') or 0),use=(q(r'currentUse[^>]*>([^<]*)') or '').split('_',1)[-1])
    return o
def whole(w,s,e,n,out,*zips):
    found={k:{r['ref']:r for r in (json.load(open(f'{out}/{k}.json')) if os.path.exists(f'{out}/{k}.json') else [])} for k in KIND}
    for z in map(zipfile.ZipFile,zips):
        for f in z.namelist():
            for k,(_,_,tag) in KIND.items():
                if f.endswith(f'.{tag.lower()}.gml'):
                    got=features(tag,z.read(f).decode('utf-8','replace')); found[k].update({r:d for r,d in got.items() if any(w<x<e and s<y<n for q in d['rings'] for x,y in q[0])})
    for k,d in found.items(): json.dump(list(d.values()),open(f'{out}/{k}.json','w'),separators=(',',':')); print(k,len(d))
def fetch(w,s,e,n,out):
    os.makedirs(out+'/raw',exist_ok=True); box=[(k,x,y) for k in KIND for x in range(w,e,STEP) for y in range(s,n,STEP)]
    def one(b):
        k,x,y=b; f=f'{out}/raw/{k}_{x}_{y}.xml'
        if not os.path.exists(f):
            t=get(BU%(*KIND[k][:2],x,y,x+STEP,y+STEP))
            if 'FeatureCollection' not in t and 'No se han encontrado' not in t and 'ExceptionReport' not in t: raise SystemExit(f'{f}: {t[:200]}')
            open(f,'w').write(t)
        return k,open(f).read()
    found={k:{} for k in KIND}
    with ThreadPoolExecutor(4) as ex:
        for i,(k,t) in enumerate(ex.map(one,box)):
            tag=KIND[k][2]
            found[k].update(features(tag,t))
            if i%20==0: print(i,'of',len(box),flush=True)
    for k,d in found.items(): json.dump(list(d.values()),open(f'{out}/{k}.json','w'),separators=(',',':')); print(k,len(d))
def ask(layer,e,n):
    t=get(WMS,params=dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetFeatureInfo',LAYERS=layer,QUERY_LAYERS=layer,STYLES='',SRS='EPSG:25831',BBOX=f'{e-1.5},{n-1.5},{e+1.5},{n+1.5}',WIDTH=3,HEIGHT=3,X=1,Y=1,INFO_FORMAT='text/plain'))
    v=re.search(r"value_0\s*=\s*'?(-?[\d.]+)",t); v=float(v[1]) if v else -9999; return v if v>-50 else None
def heights(out,planned,grid=24):
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import frame as G; T=G.TILE
    mine=[Polygon([G.utm(x,z) for x,z in shapely.box(i*T-130,j*T-130,i*T+T+130,j*T+T+130).exterior.coords]) for i,j in json.load(open(planned))['tiles']]; area=shapely.union_all(mine); shapely.prepare(area)
    parts=[p for p in json.load(open(out+'/parts.json')) if p['floors']>0 and area.intersects(shapely.Point(p['rings'][0][0][0]))]; Q=[]
    for p in parts:
        g=max((Polygon(r[0],r[1:]).buffer(0) for r in p['rings']),key=lambda g:g.area)
        if g.is_empty: continue
        q=[g.representative_point()]
        if g.area>40: b=g.buffer(-1.2); x0,y0,x1,y1=g.bounds; q+=[c for a in(.25,.5,.75) for d in(.25,.5,.75) for c in[shapely.Point(x0+a*(x1-x0),y0+d*(y1-y0))] if b.contains(c)][:4]
        Q+=[(p['ref'],c.x,c.y) for c in q]
    print(len(parts),'parts',len(Q),'points',flush=True); tall={}; t0=time.time()
    with ThreadPoolExecutor(24) as ex:
        for i,(q,v) in enumerate(zip(Q,ex.map(lambda q:ask(TALL,*q[1:]),Q))):
            if v is not None: tall.setdefault(q[0],[]).append(v)
            if i%2000==1999: print(i+1,round(time.time()-t0),'s',flush=True)
        json.dump(tall,open(out+'/tall.json','w'))
        w,s,e,n=area.bounds; w,s=w//grid*grid,s//grid*grid; P=[(x,y) for x in np.arange(w,e,grid) for y in np.arange(s,n,grid) if area.contains(shapely.Point(x,y))]; print(len(P),'points of ground',flush=True)
        json.dump([[x,y,v] for (x,y),v in zip(P,ex.map(lambda q:ask(BARE,*q),P)) if v is not None],open(out+'/level.json','w'))
    print('done',round(time.time()-t0),'s')
if __name__=='__main__':
    if sys.argv[1]=='fetch': fetch(*map(int,sys.argv[2:6]),sys.argv[6])
    elif sys.argv[1]=='whole': whole(*map(int,sys.argv[2:6]),*sys.argv[6:])
    elif sys.argv[1]=='heights': heights(*sys.argv[2:4])
    else: sys.exit(__doc__)
