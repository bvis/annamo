"""Which ponds of the map are fountains and which swimming pools, and the fountains' jets: water.json beside the city's squares.

CITY=<city> python tools/world/build_water.py DATA...

Every city can take them from OpenStreetMap (ODbL) through Overture: DATA is a folder with water.json and infrastructure.json of
tools/fetch/fetch_overture.py. Jets are an estimate from the shape of the basin (tools/lib/spouts.py). Fountains that are drawn by hand get none here:
those of cities/<city>/basins.json and at `drawn_water` in its known.json. water.json holds for each square the kind of every pond in the order of
its file (0 pond, 1 fountain, 2 swimming pool) and its jets. Run it again after every rebuild of the squares.
A city that knows more overrides it in cities/<city>/tools/water.py, with a function build(DATA), DATA being the list of arguments.
"""
import collections as C,glob,json,math,os,re,sys
import numpy as np,shapely
from shapely.geometry import Polygon
from repo import ROOT,known,own,world
import frame as G
from spouts import spouts

def from_map(data):
    WORLD=os.path.join(world(),''); T=G.TILE
    org=lambda k:np.array([int(v)*T for v in k.split('_')],float)
    run=lambda r,o:np.cumsum(np.array(r,float).reshape(-1,2),0)/10+o
    rows=lambda n:json.load(open(os.path.join(data,n+'.json')))['rows']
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
    basins=os.path.join(ROOT,'cities',G.CITY,'basins.json')
    drawn=[shapely.Point(x,z).buffer(r*.6) for l in (json.load(open(basins)).values() if os.path.exists(basins) else ()) for x,z,r,*_ in l]
    drawn+=[shapely.Point(p).buffer(3) for p in known('drawn_water')]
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

def main(*data):
    found=own(G.CITY,'water')
    if found: return found.build(list(data))
    if not data: sys.exit(__doc__)
    from_map(data[0])
if __name__=='__main__': main(*sys.argv[1:])
