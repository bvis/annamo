"""Which roadways are laid with sampietrini, and what grows where. Runs on the finished squares, and may run again.
usage: CITY=roma python cities/roma/tools/dress.py overture_dir
overture_dir comes from tools/fetch_overture.py with the layers `segment` and `land`. Writes `setts` into the squares' `green` and botany.json.

Paving    `road_surface` of OpenStreetMap, through Overture. A stretch without one takes that of most of its street. Asphalt keeps its crossings.
Trees     genus or kind of leaf from OpenStreetMap where a mapped tree stands within 3 m. In parks and woods the others are shared out by hand between
          stone pine, holm oak and the rest: an estimate. Everywhere else they stay planes, as along the river."""
import sys,os,json,glob,math,collections as C,numpy as np,shapely
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union,substring
from shapely.affinity import scale
from shapely.strtree import STRtree
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..'); sys.path.insert(0,os.path.join(ROOT,'tools'))
import frame as G
OV=sys.argv[1]; W=os.path.join(ROOT,'cities','roma','public','world'); T=G.TILE
rows=lambda n:json.load(open(f'{OV}/{n}.json'))['rows']
def ring(r): a=np.cumsum(np.array(r,float).reshape(-1,2),0)*.1; return a
def poly(p):
    p=[ring(r) for r in p if len(r)>=6]; g=Polygon(p[0],p[1:]) if p else Polygon(); return g if g.is_valid else g.buffer(0)
parts=lambda g:[g] if g.geom_type=='Polygon' else [p for q in getattr(g,'geoms',[]) for p in parts(q)]
def pack(g):   # tenths of a metre, each corner counted from the one before
    o=[]
    for r in (g.exterior,*g.interiors):
        a=np.round(np.asarray(r.coords)[:-1]*10).astype(int); d=np.vstack([a[:1],np.diff(a,axis=0)]); d=d[np.r_[True,np.abs(d[1:]).sum(1)>0]]
        if len(d)>2: o.append(d.ravel().tolist())
    return o
files={f:json.load(open(f)) for f in glob.glob(W+'/[-0-9]*_*.json')}
tiles={k:v for d in files.values() for k,v in d.items()}
DRIVEN={'primary','secondary','tertiary','residential','living_street','unclassified','service','pedestrian'}; names=C.defaultdict(C.Counter); roads=[]
for r in rows('segment'):
    if r.get('class') not in DRIVEN: continue
    g=G.geom(r); n=(r.get('names') or {}).get('primary'); s=r.get('road_surface') or [{'value':None}]
    for v in s:
        a,b=v.get('between') or (0,1); p=substring(g,a,b,normalized=True)
        if p.length>.5: roads.append((p,v['value'],n,r['class'])); names[n][v['value']]+=p.length
usual={n:max((k for k in c if k),key=c.get,default=None) for n,c in names.items() if n}
roads=[(p,s or usual.get(n),c) for p,s,n,c in roads]; tree=STRtree([r[0] for r in roads]); laid=0
OVAL=scale(Point(-716,684.5).buffer(1,64),74,98)   # the inside of the colonnade, by eye
for key,t in tiles.items():
    i,j=map(int,key.split('_')); at=box(0,0,T,T); here=lambda g:shapely.transform(g,lambda c:c-(i*T,j*T))
    raised=unary_union([poly(p) for p in t['raised']]); land=unary_union([poly(p) for p in t['floor']]) if t.get('floor') else at
    walls=unary_union([poly(u[6]) for u in t.get('units',[])]); near=[roads[k] for k in tree.query(shapely.transform(at,lambda c:c+(i*T,j*T)).buffer(20))]
    asphalt=unary_union([here(p).buffer(5 if c!='service' else 2.5,cap_style='flat') for p,s,c in near if s!='paving_stones' and c!='pedestrian']); low,high=[],[]
    for p,s,c in near:
        if s!='paving_stones': continue
        p=here(p).intersection(at.buffer(15)); 
        if p.is_empty: continue
        foot=c=='pedestrian'; edge=walls if foot else raised; q=[p.interpolate(k,normalized=True) for k in np.linspace(.1,.9,9)]
        w=np.median([edge.distance(x) for x in q]) if not edge.is_empty else 4; w=float(np.clip(w*1.15+.4,2,12)); (high if foot else low).append(p.buffer(w,join_style='mitre',mitre_limit=2))
    oval=here(OVAL); street=(at.difference(raised)).intersection(land); low=unary_union(low).difference(asphalt).union(oval).intersection(street)
    high=unary_union(high).union(oval).intersection(raised).intersection(at).difference(walls); out=[]
    for kind,g in (('setts',low),('settsup',high)):
        g=g.buffer(-.5,join_style='mitre').buffer(.5,join_style='mitre').buffer(0).intersection(at).simplify(.12)
        for q in parts(g):
            if q.area>12 and (r:=pack(q)): out.append([kind,r]); laid+=q.area
    t['green']=out+[g for g in t.get('green',[]) if not g[0].startswith('setts')]
KIND={'Ginkgo':'G','Morus':'R','Citrus':'O','Schinus':'P','Platanus':'p','Celtis':'h','Robinia':'s','Cercis':'r','Prunus':'r','Quercus':'q','Magnolia':'M','Olea':'i','Cupressus':'y','Populus':'c','Pinus':'n','Cedrus':'z','Phoenix':'d','Jubaea':'d','Butia':'d','Washingtonia':'w','Tilia':'l','Ulmus':'l','Acer':'l'}
LEAF={'palm':'d','needleleaved':'n'}; seen=[]
for r in rows('land'):
    if r.get('class')!='tree': continue
    s=dict(r.get('source_tags') or []); g=(s.get('genus') or s.get('species') or '').split(' ')[0]; k=KIND.get(g) or LEAF.get(s.get('leaf_type'))
    if k: seen.append((*np.asarray(G.geom(r).coords[0]),k))
from scipy.spatial import cKDTree
known=cKDTree([s[:2] for s in seen]); rng=np.random.default_rng(22); botany={}; count=C.Counter()
woods=[G.geom(r).buffer(0) for r in rows('land') if r.get('class') in('forest','wood') and 'olygon' in r['geometry']['type']]; wood=STRtree(woods)
for key,t in sorted(tiles.items()):
    i,j=map(int,key.split('_')); at=box(i*T,j*T,(i+1)*T,(j+1)*T); parks=unary_union([poly(p) for k,p in t['green'] if k in('park','garden')]+[shapely.transform(woods[k].intersection(at),lambda c:c-(i*T,j*T)) for k in wood.query(at)]); code=''
    for x,z,k in t.get('trees',[]):
        d,n=known.query((x*.1+i*T,z*.1+j*T)); luck=rng.random()
        c=seen[n][2] if d<3 else 'pcdn'[k] if k in(2,3) else ('n' if luck<.4 else 'q' if luck<.75 else 'a') if parks.contains(Point(x*.1,z*.1)) else 'p'
        code+=c; count[c]+=1
    if code: botany[key]=code
for f,d in files.items(): json.dump(d,open(f,'w'),separators=(',',':'),ensure_ascii=False)
json.dump(botany,open(W+'/botany.json','w'),separators=(',',':')); print(f'{laid:.0f} m2 of sampietrini; trees',dict(count))
