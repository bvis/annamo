"""Saves the City of Barcelona's street inventories through its public data API (Open Data BCN, CC BY 4.0).
usage: python fetch_city.py outdir   -> one json of rows per table, newest edition of each"""
import json,sys,os,time,urllib.request,concurrent.futures as F
B='https://opendata-ajuntament.barcelona.cat/data/api/3/action/'
T='trams-aparcament-superficie infraestructures-inventari-pas-vianants infraestructures-tipologia-pas-vianants infraestructures-inventari-bancs infraestructures-inventari-pilones infraestructures-inventari-semafors infraestructures-tipologia-semafors infraestructures-inventari-senyalitzacio arbrat-zona arbrat-parcs estacions-bus taula-segimon'.split()
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
def get(u):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(B+u,timeout=60))['result']
        except Exception as e: err=e; time.sleep(2+3*i)
    raise err
def one(n):
    try:
        if os.path.exists(f'{out}/{n}.json'): return n,'kept'
        a=[x for x in get('package_show?id='+n)['resources'] if x.get('datastore_active')]; a.sort(key=lambda x:x.get('last_modified') or x.get('created') or ''); r=[]; total=1
        while len(r)<total:
            d=get(f"datastore_search?resource_id={a[-1]['id']}&limit=10000&offset={len(r)}&sort=_id"); total=d['total']; r+=d['records']
            if not d['records']: break
        json.dump(dict(name=a[-1]['name'],rows=r),open(f'{out}/{n}.json','w'),ensure_ascii=False); return n,a[-1]['name'],len(r)
    except Exception as e: return n,'FAILED',str(e)[:120]
with F.ThreadPoolExecutor(2) as ex:
    for r in ex.map(one,T): print(*r,flush=True)
