import os,json,urllib.request,zlib,gzip,collections as C,concurrent.futures as F
os.chdir(os.environ['SKIN_WORK']); os.makedirs('sfm',exist_ok=True); P=json.load(open('panos.json')); K=C.defaultdict(list)
for p in P: K[(p.get('sfm_cluster') or {}).get('id')].append(p)
print(len(K),'clusters',[(k,len(v),v[0]['creator']['username'][:3]) for k,v in sorted(K.items(),key=lambda a:-len(a[1]))][:30])
def g(k):
    if not k: return
    u=K[k][0]['sfm_cluster']['url']
    try:
        b=urllib.request.urlopen(u,timeout=60).read(); s=len(b)
        for f in(zlib.decompress,gzip.decompress,lambda x:x):
            try: d=json.loads(f(b)); break
            except Exception as e: d=None
        json.dump(d,open(f'sfm/{k}.json','w')); r=d[0] if isinstance(d,list) else d
        return k,s,len(d) if isinstance(d,list) else 0,list(r.keys()),len(r['shots']),len(r['points']),r.get('reference_lla')
    except Exception as e: return k,u.split('/')[2],str(e)[:100]
with F.ThreadPoolExecutor(8) as ex:
    for r in ex.map(g,list(K)): print(r)
