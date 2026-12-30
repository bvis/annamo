"""Barcelona lists its play equipment, piece by piece: it overrides what tools/passes/playgrounds.py borrows elsewhere, which runs this.
WORK/playgrounds.json is fetched if it is missing: the city's list (Open Data BCN, culturailleure-espaisinfantils, CC BY 4.0), one row for
every swing, slide or rocker, with its place and the outline of its play area."""
import collections as C,json,math,os,re,urllib.request
import numpy as np,shapely
from shapely.affinity import affine_transform
from shapely.geometry import Polygon
from repo import ROOT
URL='https://opendata-ajuntament.barcelona.cat/data/api/3/action/datastore_search?resource_id=c3ed4130-0cbb-4f7d-96b4-45dc43cd7353&limit=5000&sort=_id'
FIXED={'BALANCÍ':'rider','VA I VÉ':'seesaw','TOBOGAN':'slide','TORRE TOBOGAN':'highslide','EQUILIBRI':'beams','CARRUSEL':'carousel','MUSICAL':'chimes','SORRALET':'sandbox','TAULA SORRAL':'sandtable','SORRA I AIGUA':'sandtable','TIROLINA':'zipline','TAULA':'table','PIRÀMIDE':'pyramid','ILLA DE CECS':'panel'}
# degrees to the metres of the game; the list lies .4 m east of the map the game is made from, measured on the areas both have
MOVE=[83531,0,0,-111130,-2.16096*83531-.44,41.38204*111130-.12]

def drawn():
    """The Parc de les Glòries, drawn by hand."""
    with open(os.path.join(ROOT,'cities/barcelona/drawings/gloriesPlan.js')) as f: text=f.read()
    return Polygon(np.array(json.loads(re.search(r'PARK ?= ?(\[[^\]]*\])',text)[1])).reshape(-1,2)).buffer(1)

def areas(work):
    """({outline: polygon}, {outline: rows of the list}, how many rows there are)"""
    path=os.path.join(work,'playgrounds.json')
    if not os.path.exists(path): os.makedirs(work,exist_ok=True); urllib.request.urlretrieve(URL,path)
    with open(path) as f: rows=json.load(f)['result']['records']
    assert len(rows)>3000,'the list of the city is not whole'
    areas=C.defaultdict(list); ring={}
    for r in rows:
        if not(w:=r['area_joc_geom_wgs84']): continue
        if w not in ring: g=affine_transform(shapely.from_wkt(w),MOVE); ring[w]=g if g.is_valid else g.buffer(0)
        areas[w].append((r['tipus'],float(r['longitud'])*MOVE[0]+MOVE[4],float(r['latitud'])*MOVE[3]+MOVE[5]))
    return ring,areas,len(rows)

def gear(rows,seed):
    """The rows of the list as things to build: [kind, x, z, turn or None]. A swing is listed as a frame and its seats, which tell how it stands."""
    rnd=np.random.default_rng(seed); c=C.Counter(r[0] for r in rows); out=[]; small=c['BALANCÍ']>=3
    seats=[r[1:] for r in rows if r[0]=='SEIENT GRONXADOR']; frames=[[r[1:],[]] for r in rows if r[0]=='GRONXADOR']; lone=[]
    for q in seats:
        f=min(frames,key=lambda f:math.dist(f[0],q),default=None)
        if f and math.dist(f[0],q)<4.5: f[1].append(q)
        else: lone.append(q)
    while lone:                                                       # seats without a frame in the list: two that hang side by side share one
        q=lone.pop(0); near=[v for v in lone if math.dist(v,q)<2.6][:1]
        for v in near: lone.remove(v)
        frames.append([tuple(np.mean([q,*near],axis=0)),[q,*near]])
    for at,l in frames:
        far=max(((a,b) for a in l for b in l),key=lambda v:math.dist(*v),default=None); turn=-math.atan2(far[1][1]-far[0][1],far[1][0]-far[0][0]) if far and math.dist(*far)>.7 else None
        out.append(('basket' if len(l)==1 else 'swing' if len(l)<4 else 'swings',*at,turn))
    for kind,x,z in rows:
        if 'GRONXADOR' in kind: continue
        if kind=='MULTIJOC': k=['tower','bridge','toddler'][rnd.choice(3,p=[.3,.15,.55] if small else [.42,.28,.3])]
        elif kind=='GRIMPAR': k=['dome','arch'][int(rnd.random()<.55)]
        elif kind=='ALTRES JOCS': k=['house','panel','beams','arch'][rnd.choice(4,p=[.34,.3,.2,.16])]
        else: k=FIXED[kind]
        out.append((k,x,z,None))
    return out
