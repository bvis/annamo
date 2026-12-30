"""What the open map leaves out along the waterfront of Badalona: the kinds of its trees, palms and tamarisks, what its promenade is paved with, the pier without the bridge that the map has there, and that the quays of the canal are for walking.

python cities/barcelona/tools/badalona.py        from the top of the repository; may be run again, after harbor.py

Which places have palms and which tamarisks was read off photographs; the kind of each single tree is a guess. The map has a street
for cars on the quay of the canal, closed to everybody: it goes, with the cars parked along it. Writes botany.json and the tiles of the canal."""
import json
from pathlib import Path
import numpy as np,shapely
from shapely.geometry import LineString,Polygon,box
W=Path('public/world'); T=400; load=lambda f:json.loads((W/f).read_text()); B=load('botany.json')
SEASIDE=LineString([(6990,-6120),(6975,-6260),(7040,-6440),(7132,-6598),(7230,-6790),(7420,-7110),(7640,-7440),(7990,-7870)]).buffer(75)   # the promenade
SQUARE=Polygon([(6700,-6330),(6870,-6400),(6990,-6260),(6990,-6120),(6800,-6110),(6760,-6200)])                                       # the squares behind the marina: tamarisks in rows
QUAYS=Polygon([(6690,-6170),(6880,-6120),(6900,-6080),(6700,-6120),(6540,-5880),(6680,-5600),(6640,-5570),(6500,-5880)])
BANK=Polygon([(6535.395+u*np.cos(.90915)+v*np.sin(.90915),-6225.443-u*np.sin(.90915)+v*np.cos(.90915)) for u,v in[(-81,-385),(-61,-385),(-61,168),(-81,168)]])   # evergreens on the street along the west bank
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
# the promenade: ochre concrete from the houses to the sand, and a walk of boards along the edge of it. In metres along the shore from the hotel, and out from the houses
C,S=np.cos(1.0056),np.sin(1.0056); at=lambda l:[(6834.35+x*C+z*S,-6189.17-x*S+z*C) for x,z in l]
along=lambda p:(p.x-6834.35)*C-(p.y+6189.17)*S
EDGE=[(62,47.5),(116,41),(190,32),(262,22),(283,21),(429,20),(482,19),(514,23),(560,23),(637,17)]; seawards=LineString(at(EDGE)).buffer(6).contains
CONCRETE=Polygon(at([(-60,8),(60,8),(84,-3.5),(117,-3.5),(117,-17),(135,-17),(135,-3.5),(566,-3.5),(566,8.3),(634,7.3),(634,40),(-60,55)])).buffer(0); BOARDS=LineString(at(EDGE)).buffer(5.2,cap_style=2).union(Polygon(at([(496,18),(514,18),(512,48),(498,48)])))
rings=lambda g,o:[[np.diff(np.round((np.array(r.coords)[:-1]-o)*10).astype(int),axis=0,prepend=0).ravel().tolist() for r in(p.exterior,*p.interiors)] for p in shapely.get_parts(g) if p.geom_type=='Polygon' and p.area>1]
for k in('17_-17','17_-16'):
    i,j=map(int,k.split('_')); f=f'{i//2}_{j//2}.json'; body=load(f); t=body[k]; o=np.array([i*400.,j*400.])
    def poly(p): r=[np.array(r,float).reshape(-1,2).cumsum(0)/10+o for r in p]; return Polygon(r[0],r[1:]).buffer(0)
    t['green']=[[c,p] for c,p in t['green'] if c not in('earth','boards') or not CONCRETE.buffer(8).contains(poly(p).representative_point())]
    land=shapely.unary_union([poly(p) for p in t['raised']]); hole=Polygon(at([(488,34),(522,34),(522,66),(488,66)])).intersection(box(*o,*(o+400))).difference(land)   # under the pier the map has nothing: sand
    t['green']=[[c,p] for c,p in t['green'] if c!='beach' or not hole.contains(poly(p).representative_point())]
    free=land.intersection(box(*o,*(o+400))).difference(shapely.unary_union([poly(p) for _,p in t['green']]).buffer(.05)); walk=free.intersection(BOARDS)
    t['green']+=[['beach',r] for r in rings(hole,o)]+[['boards',r] for r in rings(walk,o)]+[['earth',r] for r in rings(free.intersection(CONCRETE).difference(BOARDS),o)]
    (W/f).write_text(json.dumps(body,separators=(',',':'),ensure_ascii=False))
# the pier is drawn by hand (petroli.js): the plain bridge that the map puts in its place goes
PIER=LineString([(7125,-6602.3),(7350,-6458.8)]).buffer(9)
for k in('17_-17','18_-17'):
    i,j=map(int,k.split('_')); f=f'{i//2}_{j//2}.json'; body=load(f); t=body[k]; road=t.get('road')
    if not road: continue
    v=np.reshape(road['v'],(-1,3))[:,:2]/100+[i*T,j*T]; on=lambda x,z:PIER.contains(shapely.Point(x,z))
    road['s']={c:l for c,q in road['s'].items() if(l:=[a for n in range(0,len(q),3) if not on(*v[q[n:n+3]].mean(0)) for a in q[n:n+3]])}
    road['w']=[r for r in road.get('w',[]) if not on((r[1]+r[3])/200+i*T,(r[2]+r[4])/200+j*T)]
    if not road['s']: del t['road']
    (W/f).write_text(json.dumps(body,separators=(',',':'),ensure_ascii=False))
# pavement that the kerb lines leave lying across the lanes of a street, too narrow a case for open_roads.py
for k,name,x,z,reach in(('17_-20','Carrer de la Costa',7164,-7710,9),('15_-16','Passatge del Riu Ebre',6172,-6115,9),('16_-18','Plaça de Pep Ventura',6636,-7103,5)):
    i,j=map(int,k.split('_')); f=f'{i//2}_{j//2}.json'; body=load(f); t=body[k]; o=np.array([i*400.,j*400.])
    lane=[LineString(np.cumsum(np.reshape(e[5],(-1,2)),0)/10+o).offset_curve(s*v/10).buffer(1.7) for e in t['edges'] if e[4]==name for v in e[6] for s in((-1,) if e[2] else (1,-1))]
    gap=shapely.unary_union(lane).intersection(shapely.Point(x,z).buffer(reach))
    def poly(p): r=[np.array(r,float).reshape(-1,2).cumsum(0)/10+o for r in p]; return Polygon(r[0],r[1:]).buffer(0)
    t['raised']=[q for p in t['raised'] for q in(rings(poly(p).difference(gap),o) if poly(p).intersection(gap).area>.5 else [p])]
    (W/f).write_text(json.dumps(body,separators=(',',':'),ensure_ascii=False))
for k in sorted({f'{i}_{j}' for i in range(16,20) for j in range(-20,-12)}):
    i,j=map(int,k.split('_')); f=W/f'{i//2}_{j//2}.json'
    if not f.exists() or not (t:=json.loads(f.read_text()).get(k)) or not t.get('trees'): continue
    code=list(B[k]) if len(B.get(k,''))==len(t['trees']) else ['-']*len(t['trees'])
    for a,(x,z,*_) in enumerate(t['trees']):
        p=shapely.Point(i*T+x/10,j*T+z/10); h=(int(x)*73+int(z)*151)%100
        if QUAYS.contains(p): code[a]='w'
        elif BANK.contains(p): code[a]='q'
        elif SQUARE.contains(p): code[a]='r' if along(p)<62 else 'd' if h<60 else 'w'
        elif SEASIDE.contains(p): code[a]='r' if seawards(p) else 'd' if h<45 else 'w' if h<85 else 'r'
        else: continue
        n+=1
    B[k]=''.join(code)
(W/'botany.json').write_text(json.dumps(B,separators=(',',':'))+'\n'); print(n,'trees,',cars,'streets and cars off the quays')
