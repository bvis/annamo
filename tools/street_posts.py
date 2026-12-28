"""Bollards, bike lane separators and dog areas at their real spots. Usage: python tools/street_posts.py WORK [--write]
WORK keeps what is fetched through the portal's data API: the city's inventories of bollards and bike lane separators and its list of dog areas
(Open Data BCN, infraestructures-inventari-pilones, infraestructures-inventari-separa-carrils-bici and arees-esbarjo-gossos-bcn, CC BY 4.0).
Writes three lists into the squares of public/world and may be run again. src/street/streetPosts.js draws them.
  posts   [kind, x, z, dx, dz, ...] in dm, each post counted from the one before; kinds are the rows of BOLLARD
  seps    [kind, x, z, yaw, dx, dz, yaw, ...] in dm and 1/100 rad; kinds are the rows of SEPARATOR. The inventory does not give the way they
          lie, so each follows the line it forms with its neighbours
  dogs    [[x, z, dx, dz, ...], ...] outlines in dm. An area belongs to the square its middle lies in
What would stand in a lane that cars drive in, or inside a house, is left out.
Another city (CITY=<city>) has no such inventories: WORK then holds infrastructure.json and land_use.json from tools/fetch_overture.py, and bollards
and dog areas are those that OpenStreetMap has. Separators are not mapped there."""
import collections as C,glob,json,math,os,re,sys,urllib.request
import numpy as np,shapely
from scipy.spatial import cKDTree
from shapely import STRtree
from shapely.geometry import LineString,Point,Polygon
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import frame as G
WORK=sys.argv[1]; WRITE='--write' in sys.argv; HOME=G.CITY=='barcelona'; WORLD=os.path.join(HERE,'..',*(() if HOME else ('cities',G.CITY)),'public','world',''); API='https://opendata-ajuntament.barcelona.cat/data/api/3/action/'
def table(name):
    p=os.path.join(WORK,name+'.json')
    if not os.path.exists(p):
        get=lambda u:json.load(urllib.request.urlopen(API+u,timeout=90))['result']; i=[r for r in get('package_show?id='+name)['resources'] if r.get('datastore_active')][-1]['id']; r=[]; n=1
        while len(r)<n: d=get(f'datastore_search?resource_id={i}&limit=32000&offset={len(r)}&sort=_id'); n=d['total']; r+=d['records']
        json.dump(r,open(p,'w'),ensure_ascii=False)
    return json.load(open(p))
# the city's model codes, by the shape that stands for them
BOLLARD=[('Barcelona 92',r'BCN92|HA$|B\?'),('stainless steel',r'INOX|P592|P609M|RBC|H55'),('Passeig de Gràcia',r'PG|OR|VO|BVI'),('Via Júlia',r'VJ|BS|FT|HO'),('ball',r'BH|BF'),('stone',''),('Barcelona, large',r'BCN$|VA$')]
SEPARATOR=[('baguette',r'BCN2|BCN4|BCN6|BCN3|BCN5|SC'),('skate',r'Bcn7|Zipper'),('disc',r'BCN1'),('drop',r'BCN-8')]
# the same shapes for what OpenStreetMap says of a bollard: `bollard`, `material` and `colour`; a city may draw them its own way (PROPS.bollards)
MAPPED=[('rock',4),('ball',4),('rising',1),('removable',1),('foldable',1),('travertine',5),('stone',5),('marble',5),('granite',5),('concrete',5),('silver',1)]
def mapped():
    """Bollards of the map, those drawn as a row set out every metre and a half, and the dog areas."""
    read=lambda n:json.load(open(os.path.join(WORK,n+'.json')))['rows']; P=[]
    for r in read('infrastructure'):
        if r.get('class')!='bollard': continue
        g=G.geom(r); t=dict(r.get('source_tags') or []); said={t.get(k,'').lower() for k in('bollard','material','colour')}; k=next((n for w,n in MAPPED if w in said),0)
        if g.geom_type=='Point': P.append((g.x,g.y,k))
        elif g.geom_type=='LineString': n=max(1,round(g.length/1.5)); P+=[(*g.interpolate(i/n,normalized=True).coords[0],k) for i in range(n+1)]
    P.sort(); near=cKDTree([p[:2] for p in P]).query_pairs(.6); drop={b for a,b in near}
    return [p for i,p in enumerate(P) if i not in drop],[G.geom(r) for r in read('land_use') if r.get('class')=='dog_park']
def kind(rows,code,plain):
    for i,(_,r) in reversed(list(enumerate(rows))):
        if r and re.match(r,code): return i
    return plain
stat=C.Counter()
FILES={f:json.load(open(f)) for f in glob.glob(WORLD+'[-0-9]*_*.json')}; W={k:t for d in FILES.values() for k,t in d.items()}
run=lambda r,o:np.array(r,float).reshape(-1,2).cumsum(0)/10+o
lanes=[]; house=[]; walls=set()
for k,t in W.items():
    o=np.array([int(v)*400 for v in k.split('_')])
    for e in t.get('edges',[]):
        if len(e)>8 and e[8]: continue                                     # the Rondas and tunnels run on another level
        p=run(e[5],o)
        if len(p)<2 or LineString(p).length<.5: continue
        own=[v/10 for v in e[6]]; two=not e[2]
        for v in own+([-v for v in own] if two else []): lanes.append(LineString(p).offset_curve(v) if v else LineString(p))
    house+=[Polygon(run(u[6][0],o)).buffer(0) for u in t.get('units',[]) if len(u[6][0])>=6]
lanes=[l for l in lanes if not l.is_empty]; LT=STRtree(lanes); HT=STRtree(house)
def clear(xy,room):
    """Which of these points stand neither in a lane, `room` metres to its middle, nor in a house."""
    p=shapely.points(xy); bad=np.zeros(len(p),bool); lane=LT.query(p,predicate='dwithin',distance=room)[0]; bad[lane]=True; stat['in a lane']+=len(set(lane))
    inside=HT.query(p,predicate='within')[0]; stat['in a house']+=len(set(inside)-set(lane)); bad[inside]=True; return ~bad
def spots(name):
    r=[q for q in table(name) if (q.get('data_baixa') or '9999')[:4]=='9999' and q['x_etrs89']]; xy=G.loc([(float(q['x_etrs89']),float(q['y_etrs89'])) for q in r])
    _,one=np.unique(np.round(xy/.3),axis=0,return_index=True); stat[name+', twice at one spot']+=len(r)-len(one); one=np.sort(one)
    return [r[i]['codi'] or '' for i in one],xy[one]
out=C.defaultdict(list); TILE=lambda x,z:f'{math.floor(x/400)}_{math.floor(z/400)}'
def lay(name,rows):
    """Rows of (tile, kind, whole numbers); the first two numbers are places and counted from the row before."""
    by=C.defaultdict(list)
    for k,n,*v in rows: by[k,n].append(v)
    for (k,n),l in sorted(by.items()):
        l.sort(key=lambda v:(v[0]//400,v[1]//400,v[0],v[1])); r=[n]; a=b=0
        for x,z,*more in l: r+=[x-a,z-b,*more]; a,b=x,z
        out[k,name].append(r)
def place(x,z): k=TILE(x,z); i,j=map(int,k.split('_')); return k,round((x-i*400)*10),round((z-j*400)*10)
if HOME: code,xy=spots('infraestructures-inventari-pilones'); like=[kind(BOLLARD,c,5) for c in code]
else: B,DOGS=mapped(); xy=np.array([p[:2] for p in B]); like=[p[2] for p in B]
ok=clear(xy,1.15); rows=[]
for n,(x,z),good in zip(like,xy,ok):
    k,a,b=place(x,z)
    if not good or k not in W: stat['bollards left out']+=1; continue
    rows.append((k,n,a,b)); stat['bollard: '+BOLLARD[n][0]]+=1
lay('posts',rows)
code,xy=spots('infraestructures-inventari-separa-carrils-bici') if HOME else ([],np.zeros((0,2))); rows=[]
if HOME: ok=clear(xy,.95); T=cKDTree(xy); D,I=T.query(xy,k=5,distance_upper_bound=14)
else: ok=[]
for n,(c,(x,z),good) in enumerate(zip(code,xy,ok)):
    k,a,b=place(x,z)
    if not good or k not in W: stat['separators left out']+=1; continue
    near=[xy[i] for d,i in zip(D[n],I[n]) if d<14]
    if len(near)<2: stat['separators on their own']+=1; continue
    q=np.array(near)-np.mean(near,0); d=np.linalg.svd(q)[2][0]; s=kind(SEPARATOR,c,0)
    rows.append((k,s,a,b,round(math.atan2(d[0],d[1])%math.pi*100))); stat['separator: '+SEPARATOR[s][0]]+=1
lay('seps',rows)
big=lambda g:max(getattr(g,'geoms',[g]),key=lambda p:p.area)
if HOME: DOGS=[shapely.transform(big(shapely.from_wkt(r['geom'])),G.loc) for r in table('arees-esbarjo-gossos-bcn')]
for p in DOGS:
    p=big(p).buffer(0)
    p=big(p).simplify(.4); c=p.representative_point(); k=TILE(c.x,c.y)
    if k not in W or p.area<25: stat['dog areas outside']+=1; continue
    i,j=map(int,k.split('_')); v=np.round((shapely.get_coordinates(p.exterior)[:-1]-(i*400,j*400))*10).astype(int); v=np.vstack([v[:1],np.diff(v,axis=0)])
    out[k,'dogs'].append(v.ravel().tolist()); stat['dog areas']+=1
for a,n in sorted(stat.items()): print(f'{n:7} {a}')
print('most posts in a square',max(((sum((len(r)-1)//2 for r in v),k) for (k,n),v in out.items() if n=='posts'),default=0)); print('added',sum(len(json.dumps(v,separators=(',',':'))) for v in out.values())/1e6,'MB')
if WRITE:
    for k,t in W.items():
        for n in('posts','seps','dogs'):
            t.pop(n,None)
            if (k,n) in out: t[n]=out[k,n]
    for f,d in FILES.items(): json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':'))
