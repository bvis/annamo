from paths import *
import osmium,json,sys,glob,numpy as np
sys.path.insert(0,TOOLS); import frame as G
T={k for f in glob.glob(WORLD+'[-0-9]*_*.json') for k in json.load(open(f))}
TS={tuple(map(int,k.split('_'))) for k in T}; near={(i+a,j+b) for i,j in TS for a in(-1,0,1) for b in(-1,0,1)}
BIG=('motorway','trunk','motorway_link','trunk_link'); MID=('primary','secondary','tertiary','residential','unclassified','primary_link','secondary_link','tertiary_link','living_street','busway')
out=[]
class H(osmium.SimpleHandler):
    def way(s,w):
        t=dict(w.tags); h=t.get('highway')
        if not h or h in('proposed','construction','platform','corridor','elevator','raceway','rest_area','services') : return
        if t.get('area')=='yes': return
        br=t.get('bridge') not in(None,'no'); tu=t.get('tunnel') in('yes','covered')
        if not (h in BIG or h in MID or br): return
        try: n=[(x.ref,x.lon,x.lat) for x in w.nodes]
        except Exception: return
        a=np.array([q[1:] for q in n]); p=G.many(a[:,0],a[:,1])
        if not any((int(x//400),int(z//400)) in near for x,z in p): return
        out.append(dict(id=w.id,n=[q[0] for q in n],p=np.round(p,2).tolist(),t=t))
H().apply_file(WORK+'Barcelona.osm.pbf',locations=True)
json.dump(out,open(WORK+'ways.json','w'),ensure_ascii=False); print(len(out),len(T))
