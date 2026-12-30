import json,urllib.request,urllib.error,concurrent.futures as F,collections
from urllib.parse import urlsplit
def get(u):
    try: return json.load(urllib.request.urlopen(u,timeout=30))
    except urllib.error.HTTPError as e: return {'error':f'{e.code} {e.read()[:300]}'}
    except Exception as e: return {'error':str(e)[:200]}
fl='id,computed_geometry,geometry,computed_compass_angle,compass_angle,captured_at,is_pano,camera_type,width,height,quality_score,sequence,creator'
t=get('https://graph.mapillary.com/images?bbox=2.174,41.403,2.1745,41.4035&limit=2&fields='+fl+',thumb_2048_url'); print(json.dumps(t)[:900])
if 'error' in t: raise SystemExit
X0,Y0,X1,Y1=2.1660,41.3974,2.1828,41.4098; n=12; dx=(X1-X0)/n; dy=(Y1-Y0)/n
J=[(X0+i*dx,Y0+j*dy) for i in range(n) for j in range(n)]
def one(p): return get(f'https://graph.mapillary.com/images?bbox={p[0]:.6f},{p[1]:.6f},{p[0]+dx:.6f},{p[1]+dy:.6f}&limit=2000&fields={fl}')
A={};err=collections.Counter();full=0
with F.ThreadPoolExecutor(6) as ex:
    for r in ex.map(one,J):
        if 'error' in r: err[str(r['error'])[:120]]+=1; continue
        full+=len(r['data'])>=2000
        for x in r['data']: A[x['id']]=x
json.dump(list(A.values()),open('mapillary.json','w'))
import datetime
y=collections.Counter((datetime.datetime.fromtimestamp(x['captured_at']/1e3).year,x.get('is_pano')) for x in A.values())
print(len(A),'full cells',full,err); print(sorted(y.items()))
