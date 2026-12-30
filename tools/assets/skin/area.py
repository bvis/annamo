# the fronts of one neighborhood and the open street photographs near them:  area.py "Sant Antoni"   -> only.json, panos.json
from lib import *
import time,urllib.request,concurrent.futures as X_; from scipy.spatial import cKDTree
F,S=fronts(); B=set()
for s in SQ:
    for k,t in json.load(open(f'{walls.R}/public/world/{s}.json')).items():
        if isinstance(t,dict) and 'hoods' in t: B|={u[2] for u in t['units'] if t['hoods'][u[5]]==sys.argv[1]}
J=[q for q,f in enumerate(F) if f['b'] in B and f['L']>2.8]; json.dump(J,open(D+'only.json','w')); print(len(B),'houses,',len(J),'street fronts,',round(sum(F[q]['L'] for q in J)),'m')
M=np.concatenate([np.linspace(F[q]['p'],F[q]['q'],4) for q in J]); o=G.many(np.array([2.16,2.17,2.16]),np.array([41.39,41.39,41.40])); I=np.linalg.inv(np.array([(o[1]-o[0])/.01,(o[2]-o[0])/.01]).T); L=(M-o[0])@I.T+[2.16,41.39]
lo,la=L.min(0)-.0005; hi,ha=L.max(0)+.0005; N=8; boxes=[(lo+(hi-lo)*a/N,la+(ha-la)*b/N,lo+(hi-lo)*(a+1)/N,la+(ha-la)*(b+1)/N) for a in range(N) for b in range(N)]
FL='id,captured_at,width,height,is_pano,camera_type,camera_parameters,computed_geometry,computed_rotation,compass_angle,quality_score,creator,sequence,sfm_cluster,make,model'
def ask(b):
    for t in range(5):
        try: return json.load(urllib.request.urlopen(f'https://graph.mapillary.com/images?fields={FL}&limit=2000&bbox='+','.join('%.6f'%v for v in b),timeout=50))['data']
        except Exception as e:
            if t==4: raise
            time.sleep(1+t)
with X_.ThreadPoolExecutor(8) as ex: P=list({p['id']:p for r in ex.map(ask,boxes) for p in r if p.get('computed_rotation') and p.get('computed_geometry')}.values())
g=np.array([p['computed_geometry']['coordinates'] for p in P]); d=cKDTree(M).query(G.many(g[:,0],g[:,1]))[0]; P=[p for p,a in zip(P,d) if a<42]; json.dump(P,open(D+'panos.json','w')); print(len(P),'photographs')
