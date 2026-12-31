"""Barcelona's trees have the plaza they stand in for an address (Open Data BCN, arbrat-zona, CC BY 4.0): this reads them for
tools/passes/squares.py, which does the rest. WORK keeps what is fetched."""
import json,os,re,unicodedata,urllib.request
import frame as G
API='https://opendata-ajuntament.barcelona.cat/data/api/3/action/'
def table(work,name):
    p=os.path.join(work,name+'.json')
    if not os.path.exists(p):
        get=lambda u:json.load(urllib.request.urlopen(API+u,timeout=90))['result']; i=[r for r in get('package_show?id='+name)['resources'] if r.get('datastore_active')][-1]['id']; r=[]; n=1
        while len(r)<n: d=get(f'datastore_search?resource_id={i}&limit=32000&offset={len(r)}&sort=_id'); n=d['total']; r+=d['records']
        json.dump(r,open(p,'w'),ensure_ascii=False)
    return json.load(open(p))
# one plaza, one key: the map writes "Plaça de Sant Agustí Vell", the tree list "Pl Sant Agustí Vell, 3"
def key(n):
    n=unicodedata.normalize('NFD',n.split(',')[0].lower()); n=''.join(c for c in n if not unicodedata.combining(c)); n=re.sub(r"^(placa|placeta|pla|pl|plta)\b\.?",'',n)
    return ' '.join(w for w in re.split(r"[^a-z0-9]+",n) if w not in('','de','del','d','la','el','les','los','l','dels','en','i'))
def records(work):
    """[(address, x, z)] of the trees in a plaza"""
    r=[q for q in table(work,'arbrat-zona') if re.match(r'(Pl|Pla|Plta|Placeta|Plaça)\b',q.get('adreca') or '') and q['x_etrs89']]
    return [(q['adreca'],*p) for q,p in zip(r,G.loc([(float(q['x_etrs89']),float(q['y_etrs89'])) for q in r]))]
