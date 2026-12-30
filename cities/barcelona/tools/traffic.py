"""Barcelona counts its traffic: it overrides the estimate of tools/world/build_traffic.py, which runs this. How many vehicles a day the city counts on
its streets. DATA is a folder: counts.json in it is fetched if missing, the measuring points (aforaments-descriptiu) and their daily means
(aforaments-detall) of 2025, both Open Data BCN, CC BY 4.0. A point is given to the street of the squares that runs beside it and is named in its
description. traffic.json then holds, by the street name the squares use, rows of [x, z, vehicles on a working day]."""
from repo import world
import collections as C,glob,json,os,re,sys,unicodedata,urllib.request
from shapely import STRtree
from shapely.geometry import LineString,Point
from frame import ll
API='https://opendata-ajuntament.barcelona.cat/data/api/3/action/datastore_search?limit=30000&resource_id='
POINTS,VALUES='36d41387-a4e5-48fa-801d-698257e3a106','45fc3faa-cdc6-4ac3-83e9-d019c8a629b9'

def fetched(resource):
    out=[]
    while True:
        page=json.load(urllib.request.urlopen(f'{API}{resource}&offset={len(out)}&sort=_id',timeout=120))['result']['records']
        out+=page
        if len(page)<30000: return out

def records(work):
    if not work: raise SystemExit(__doc__)
    path=os.path.join(work,'counts.json')
    if not os.path.exists(path):
        os.makedirs(work,exist_ok=True); json.dump(dict(points=fetched(POINTS),values=fetched(VALUES)),open(path,'w'))
    data=json.load(open(path))
    months=C.defaultdict(list)
    for r in data['values']:
        try:
            if r['Desc_tipus_dia']=='laborables': months[r['Id_aforament']].append(float(r['Valor_IMD']))
        except ValueError: pass   # "Mesura no disponible"

    SKIP=set('CARRER C AV AVINGUDA PG PASSEIG PL PLACA RDA RONDA RBLA RAMBLA TRAV TRAVESSERA DE DEL DELS LA LES EL L D I LATERAL MAR MUNTANYA SANT SANTA'.split())
    def words(s):
        s=unicodedata.normalize('NFD',s.upper()).encode('ascii','ignore').decode()
        all_=re.findall(r'[A-Z0-9]+',s); own={w for w in all_ if w not in SKIP}
        return own or set(all_)-{'DE','DEL','LA','LES','L','D','CARRER'}

    lines,names=[],[]
    for f in sorted(glob.glob(os.path.join(world(),'[-0-9]*_*.json'))):
        d=json.load(open(f))
        for key,t in (d.items() if isinstance(d,dict) else []):
            if not isinstance(t,dict) or 'edges' not in t: continue
            ox,oz=(int(v)*400 for v in key.split('_'))
            for e in t.get('edges',[]):
                if not e[4]: continue
                x=z=0; p=[]
                for i in range(0,len(e[5]),2): x+=e[5][i]; z+=e[5][i+1]; p.append((x/10+ox,z/10+oz))
                if len(p)>1: lines.append(LineString(p)); names.append(e[4])
    tree=STRtree(lines)

    out=C.defaultdict(list); seen=C.Counter()
    for r in data['points']:
        kind=r['Desc_tipus_aforament']
        if kind=='Bicis' or r['Id_aforament'] not in months: continue
        x,z=ll(float(r['Longitud']),float(r['Latitud'])); here=Point(x,z)
        near=sorted(tree.query(here.buffer(45)),key=lambda i:lines[i].distance(here))
        if not near: seen['off the map']+=1; continue
        found=None
        for part in re.split(r'\s*-\s*',r['Desc_aforament']):   # the counted street is named first, mostly
            w=words(re.sub(r'\(.*?\)','',part))
            found=next((names[i] for i in near if w&words(names[i].split(' (')[0])),None)
            if found: break
        if not found: seen['no street of that name']+=1; continue
        v=months[r['Id_aforament']]; out[found].append([round(float(x)),round(float(z)),round(sum(v)/len(v))]); seen['placed']+=1
    print(dict(seen),len(out),'streets')
    for n in ('Carrer d\'Aragó','Carrer del Comte d\'Urgell','Carrer de Villarroel','Gran Via de les Corts Catalanes','Carrer de Sepúlveda'):
        print(n,sorted(q[2] for q in out.get(n,[])))
    return dict(sorted(out.items()))
