"""What the open map leaves out along the waterfront of Badalona: the kinds of its trees, palms and tamarisks, and that the quays of the canal are for walking.

python tools/badalona.py        from the top of the repository; may be run again, after harbor.py

Which places have palms and which tamarisks was read off photographs; the kind of each single tree is a guess. The map has a street
for cars on the quay of the canal, closed to everybody: it goes, with the cars parked along it. Writes botany.json and the tiles of the canal."""
import json
from pathlib import Path
import numpy as np,shapely
from shapely.geometry import LineString,Polygon
W=Path('public/world'); T=400; load=lambda f:json.loads((W/f).read_text()); B=load('botany.json')
SEASIDE=LineString([(6990,-6120),(6975,-6260),(7040,-6440),(7132,-6598),(7230,-6790),(7420,-7110),(7640,-7440),(7990,-7870)]).buffer(75)   # the promenade
SQUARE=Polygon([(6700,-6330),(6870,-6400),(6990,-6260),(6990,-6120),(6880,-6165),(6760,-6200)])                                       # the squares behind the marina: tamarisks in rows
QUAYS=Polygon([(6690,-6170),(6880,-6120),(6900,-6080),(6700,-6120),(6540,-5880),(6680,-5600),(6640,-5570),(6500,-5880)])
CANAL=Polygon(np.reshape(load('harbor.json')['canal']['ring'],(-1,2))); shapely.prepare(CANAL); n=cars=0
for f in('7_-8.json','8_-8.json'):
    body=load(f)
    for k,t in body.items():
        o=[int(v)*T for v in k.split('_')]
        def quay(e):
            p=np.cumsum(np.reshape(e[5],(-1,2)),0)/10+o; return len(e)<9 and shapely.contains_xy(CANAL,*p.T).mean()>.6
        for l,out in[(t.get('edges',[]),quay)]+[(l,lambda c:CANAL.contains(shapely.Point(o[0]+c[0]/10,o[1]+c[1]/10))) for l in t.get('park',{}).values()]:
            keep=[r for r in l if not out(r)]; cars+=len(l)-len(keep); l[:]=keep
    (W/f).write_text(json.dumps(body,separators=(',',':'),ensure_ascii=False))
for k in sorted({f'{i}_{j}' for i in range(16,20) for j in range(-20,-12)}):
    i,j=map(int,k.split('_')); f=W/f'{i//2}_{j//2}.json'
    if not f.exists() or not (t:=json.loads(f.read_text()).get(k)) or not t.get('trees'): continue
    code=list(B[k]) if len(B.get(k,''))==len(t['trees']) else ['-']*len(t['trees'])
    for a,(x,z,*_) in enumerate(t['trees']):
        p=shapely.Point(i*T+x/10,j*T+z/10); h=(int(x)*73+int(z)*151)%100
        if QUAYS.contains(p): code[a]='w'
        elif SQUARE.contains(p): code[a]='q'
        elif SEASIDE.contains(p): code[a]='d' if h<45 else 'w' if h<75 else 'q'
        else: continue
        n+=1
    B[k]=''.join(code)
(W/'botany.json').write_text(json.dumps(B,separators=(',',':'))+'\n'); print(n,'trees,',cars,'streets and cars off the quays')
