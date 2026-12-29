"""Which ponds of the map are fountains and which swimming pools, and the fountains' jets. Usage: CITY=roma python cities/roma/tools/fountains.py OVERTURE_DIR
OVERTURE_DIR comes from tools/fetch_overture.py with the layers `water` and `infrastructure`. Run it again after every rebuild of the squares.
Fountains and pools are OpenStreetMap's (ODbL). Jets are an estimate from the shape of the basin (tools/spouts.py). Those that the city draws by hand
(basins.json and the last lines of water.js) get none here: their water is in water.js.
Writes public/world/water.json: for each square the kind of every pond in the order of its file (0 pond, 1 fountain, 2 swimming pool) and its jets."""
import collections as C,glob,json,math,os,re,sys
import numpy as np,shapely
from shapely.geometry import Polygon
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','..','..','tools')); import frame as G
from spouts import spouts
WORLD=os.path.join(HERE,'..','public','world',''); T=G.TILE
org=lambda k:np.array([int(v)*T for v in k.split('_')],float)
run=lambda r,o:np.cumsum(np.array(r,float).reshape(-1,2),0)/10+o
rows=lambda n:json.load(open(os.path.join(sys.argv[1],n+'.json')))['rows']
name=lambda r:(r.get('names') or {}).get('primary') or ''
ponds=[]
for f in sorted(glob.glob(WORLD+'*_*.json')):
    if not re.fullmatch(r'-?\d+_-?\d+\.json',os.path.basename(f)): continue
    for k,t in json.load(open(f)).items():
        for i,(p,y) in enumerate(t.get('pond',[])): ponds.append((k,i,shapely.make_valid(Polygon(run(p[0],org(k)),[run(r,org(k)) for r in p[1:] if len(r)>5]))))
tree=shapely.STRtree([g for _,_,g in ponds]); kind=C.Counter(); jets=C.defaultdict(list)
for r in rows('water'):
    if r.get('class')!='swimming_pool' or 'Polygon' not in r['geometry']['type']: continue
    g=shapely.make_valid(G.geom(r))
    for j in tree.query(g):
        if ponds[j][2].intersection(g).area>.4*ponds[j][2].area: kind[ponds[j][:2]]=2
drawn=[shapely.Point(x,z).buffer(r*.6) for l in json.load(open(HERE+'/../basins.json')).values() for x,z,r,*_ in l]
drawn+=[shapely.Point(p).buffer(3) for p in [(-716,744.3),(-716,624.7),(1443,827.5),(-133.8,2172)]]   # St Peter's Square, the Trevi Fountain, the Acqua Paola
drawn=shapely.unary_union(drawn)
def jet(x,z,h,dx=0,dz=0,tone=0):
    k=f'{math.floor(x/T)}_{math.floor(z/T)}'; o=org(k); jets[k].append([round((x-o[0])*10),round((z-o[1])*10),round(h*10),round(dx*10),round(dz*10),tone])
done=[]; many=0
for r in sorted((r for r in rows('infrastructure') if r.get('class')=='fountain'),key=lambda r:r['geometry']['type']=='Point'):   # outlines before points
    g=G.geom(r); hit=[j for j in tree.query(g,predicate='dwithin',distance=1.5) if g.geom_type=='Point' or ponds[j][2].intersection(g).area>.3*min(ponds[j][2].area,g.area)]
    if not hit: continue
    for j in hit: kind[ponds[j][:2]]=1
    # a basin cut by the edge of a square is one again
    whole=shapely.union_all([ponds[j][2].buffer(.06) for j in hit])
    if whole.intersects(drawn) or any(whole.intersects(d) for d in done) or whole.area>1500: continue
    done.append(whole); many+=1; spouts(jet,whole,name(r),2.6)
out={}
for k,i,_ in ponds: out.setdefault(k,{'k':[]})['k'].append(kind[k,i])
for k,l in jets.items(): out.setdefault(k,{'k':[]})['j']=l
json.dump(out,open(WORLD+'water.json','w'),separators=(',',':'))
print(many,'fountains play,',sum(map(len,jets.values())),'jets;',sum(v==2 for v in kind.values()),'swimming pools')
