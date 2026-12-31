"""Match Open Data BCN trees to their MTM trunk positions. Run from repo root.

python tools/world/build_botany.py WORK                      the city's inventories; WORK keeps them
python tools/world/build_botany.py towns OVERTURE [BASE]     past the city line: the kinds that OpenStreetMap names, from Overture's land.json. Only
trees without a kind get one. BASE is public/world from before the town was built: the trees of its squares keep the kind they had there."""
import csv
import json
import re
import sys
import urllib.request
from collections import Counter
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import frame

# City CSV archived in October 2026. Street inventory has no CKAN datastore.
street = 'https://raw.githubusercontent.com/ariannabalducci/barcelona-heat-relief-kg/13eb03b766d51b657cd6c7d68bbf5be5944eafa0/csv/arbrat-viari.csv'
sources = {'park':'23076aaa-4f0e-4045-b4e5-61d5e651b5a6','zone':'29cd5c1f-11b1-404b-b3a5-ae29940b8c55'}
towns = sys.argv[1]=='towns'
cache = Path(sys.argv[2 if towns else 1])
cache.mkdir(exist_ok=True,parents=True)
if not towns and not (cache/'street.csv').exists():
    urllib.request.urlretrieve(street,cache/'street.csv')
def rows():
    yield from csv.DictReader((cache/'street.csv').open(encoding='utf-8-sig'))
    for name,key in sources.items():
        path = cache/(name+'.json')
        if not path.exists():
            result = []
            while True:
                url = f'https://opendata-ajuntament.barcelona.cat/data/api/3/action/datastore_search?resource_id={key}&limit=5000&offset={len(result)}&sort=_id&fields=x_etrs89,y_etrs89,cat_nom_cientific'
                with urllib.request.urlopen(url,timeout=60) as f:
                    data = json.load(f)['result']
                result.extend(data['records'])
                if len(result)>=data['total']: break
                if not data['records']: raise ValueError('incomplete inventory')
            path.write_text(json.dumps(result))
        yield from json.loads(path.read_text())

# One letter a shape; src/nature/nature.js says what each looks like.
groups = {
 'p':'Platanus', 'h':'Celtis', 's':'Styphnolobium Sophora Robinia Gleditsia',
 't':'Tipuana Albizia', 'm':'Melia Koelreuteria', 'b':'Brachychiton', 'x':'Pyrus',
 'j':'Jacaranda', 'r':'Prunus Cercis', 'o':'Ligustrum Hibiscus',
 'q':'Quercus', 'i':'Olea', 'c':'Populus Casuarina', 'y':'Cupressus Cupressocyparis',
 'n':'Pinus', 'z':'Cedrus Araucaria Abies Picea', 'g':'Ceiba Chorisia', 'f':'Phytolacca Ficus',
 'w':'Washingtonia', 'd':'Phoenix Trachycarpus Chamaerops Butia Syagrus Livistona Brahea',
 'l':'Tilia Ulmus Fraxinus Acer', 'e':'Eucalyptus Grevillea',
 'G':'Ginkgo', 'M':'Magnolia', 'R':'Morus', 'O':'Citrus', 'P':'Schinus'
}
codes = {g:k for k,names in groups.items() for g in names.split()}
def code(name):
    # Only the stone pine spreads into an umbrella; the other pines that are named are drawn like the Aleppo pine.
    if name[0]=='Pinus' and len(name)>1 and name[1] not in ('pinea','sp.','spp.'): return 'v'
    if name[:2]==['Brachychiton','rupestris']: return 'B' # the one kind that swells like a bottle
    if name[:2]==['Salix','babylonica']: return 'W' # only the weeping one of the willows hangs
    return codes.get(name[0],'a')
def fill(land,base):
    """Kinds for the trees that have none: as in BASE, else as the open map names them."""
    P,K = [],[]
    for r in json.loads(land.read_text())['rows']:
        if r.get('class')!='tree': continue
        t = dict(r.get('source_tags') or []); name = (t.get('species') or t.get('genus') or '').replace('×','x').split()
        if name and code(name)!='a': P.append(r['geometry']['coordinates'][:2]); K.append(code(name))
    named = cKDTree(frame.many(*np.array(P,float).T)); world = Path('public/world')
    squares = lambda w: {k:t for p in w.glob('*_*.json') if re.fullmatch(r'-?\d+_-?\d+\.json',p.name) for k,t in json.loads(p.read_text()).items()}
    out = json.loads((world/'botany.json').read_text()); old = squares(base) if base else {}; was = json.loads((base/'botany.json').read_text()) if base else {}; n = Counter()
    for k,t in squares(world).items():
        T = np.asarray(t.get('trees',[]),float)
        if not len(T): out.pop(k,None); continue
        have = out.get(k,'')
        if len(have)!=len(T):
            have = '-'*len(T); O = old.get(k,{}).get('trees',[])
            if len(O) and len(was.get(k,''))==len(O):
                d,i = cKDTree(np.asarray(O,float)[:,:2]).query(T[:,:2]); have = ''.join(was[k][j] if e<3 else '-' for e,j in zip(d,i))
        d,i = named.query(np.array(list(map(int,k.split('_'))))*400+T[:,:2]/10,distance_upper_bound=2.6)
        new = ''.join(K[j] if h=='-' and j<len(K) else h for h,j in zip(have,i)); n.update(b for a,b in zip(have,new) if a!=b); out[k] = new
    print(n.total(),'trees named',n); (world/'botany.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
if towns: fill(cache/'land.json',Path(sys.argv[3]) if len(sys.argv)>3 else None); sys.exit()
points,kind = [],[]
for row in rows():
    name = (row['cat_nom_cientific'] or '').split()
    if not name or not row['x_etrs89'] or not row['y_etrs89']: continue
    points.append((float(row['x_etrs89']),float(row['y_etrs89'])))
    kind.append(code(name))
index = cKDTree(frame.loc(points))
world=Path('public/world')
out={}
for path in sorted(world.glob('*_*.json')):
    if not re.fullmatch(r'-?\d+_-?\d+\.json',path.name): continue
    for tile,body in json.loads(path.read_text()).items():
        trees = body.get('trees',[])
        if not trees: continue
        origin = np.array(list(map(int,tile.split('_'))))*400
        d,i = index.query(origin+np.asarray(trees)[:,:2]/10,distance_upper_bound=2.6)
        out[tile] = ''.join(kind[j] if j<len(kind) else '-' for j in i)
print(Counter(''.join(out.values())))
(world/'botany.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
