"""Match Open Data BCN trees to their MTM trunk positions. Run from repo root."""
import csv
import json
import sys
import urllib.request
from collections import Counter
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import frame
from ckan import records
from finished import each
from tiles import origin

# City CSV archived in October 2026. Street inventory has no CKAN datastore.
street = 'https://raw.githubusercontent.com/ariannabalducci/barcelona-heat-relief-kg/13eb03b766d51b657cd6c7d68bbf5be5944eafa0/csv/arbrat-viari.csv'
sources = {'park':'23076aaa-4f0e-4045-b4e5-61d5e651b5a6','zone':'29cd5c1f-11b1-404b-b3a5-ae29940b8c55'}
cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
if not (cache/'street.csv').exists():
    urllib.request.urlretrieve(street,cache/'street.csv')
def rows():
    yield from csv.DictReader((cache/'street.csv').open(encoding='utf-8-sig'))
    for name,key in sources.items():
        path = cache/(name+'.json')
        if not path.exists():
            path.write_text(json.dumps(records(key,'x_etrs89,y_etrs89,cat_nom_cientific')))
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
points,kind = [],[]
for row in rows():
    name = (row['cat_nom_cientific'] or '').split()
    if not name or not row['x_etrs89'] or not row['y_etrs89']: continue
    points.append((float(row['x_etrs89']),float(row['y_etrs89'])))
    kind.append(code(name))
index = cKDTree(frame.loc(points))
world=Path('public/world')
out={}
for tile,body in each(world):
    trees = body.get('trees',[])
    if not trees: continue
    d,i = index.query(origin(tile)+np.asarray(trees)[:,:2]/10,distance_upper_bound=2.6)
    out[tile] = ''.join(kind[j] if j<len(kind) else '-' for j in i)
print(Counter(''.join(out.values())))
(world/'botany.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
