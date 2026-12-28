"""The squares and the park of la Catalana, which the open data only outline: paths, benches, tall lamps, a row of saplings, the kinds of the trees and
the looks of the six blocks of one development. Usage: python tools/catalana.py     from the top of the repository; may be run again.
Outlines were read off the ICGC orthophoto, looks and kinds off photographs. The kind of the trees in the paved square and the size of the benches are estimates.
Run it after the squares are built and before tools/playgrounds.py. It writes only to the tiles named in `tiles`, to botany.json, facades.json and ages.json."""
import json
from pathlib import Path
import numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon,box
W=Path('public/world'); T=400
load=lambda n:json.loads((W/n).read_text())
def save(n,d): (W/n).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
way=lambda l,w:LineString(l).buffer(w/2,cap_style='flat')
POPLARS=[[(4892.1,-4575.3),(4895.9,-4567.9),(4902.4,-4557.3),(4907.4,-4551.3),(4913,-4545.5),(4922.4,-4538.9),(4932,-4532.7),(4942.3,-4526),(4949,-4521.7),(4960.2,-4516.8),(4975.4,-4512.6),(4987,-4512.1),(4998,-4508.7),(5010.5,-4507.8)],
  [(4922.4,-4538.9),(4933.3,-4536.6),(4947.3,-4532.5),(4962.4,-4528.5),(4973.5,-4524.1),(4987.8,-4515.3),(5001.8,-4513.2)]]
PINES=way([(4992,-4553),(5036.5,-4589.5)],14)
SQUARE=Polygon([(5035.9,-4586.3),(5052.3,-4584),(5067.2,-4569.7),(5056.6,-4560.7),(5040.1,-4575.5)]).buffer(1)
GROUND=[('earth',Polygon([(4990.8,-4548.5),(5037.1,-4592.3),(5039.9,-4587.9),(5035.1,-4582.9),(5009.9,-4559),(5005.7,-4561.1),(4994,-4549.7)])), # under the pines
  ('earth',Polygon([(5013.8,-4525.4),(5053.3,-4564.2),(5058.9,-4566.5),(5015.4,-4523.8)])),                                                     # the straight path by the lawn
  ('grass',Polygon([(5015.4,-4523.8),(5054.9,-4562.7),(5058.4,-4559.2),(5018.9,-4520.4)])),                                                     # and the strip beside it
  ('earth',Polygon([(4966.9,-4673.4),(4919.3,-4626.6),(4922.3,-4623.7),(4969.9,-4670.5)])),
  ('earth',Polygon([(4995.9,-4644.7),(4948.3,-4597.1),(4946.6,-4598.6),(4994.3,-4646.3)])),
  ('earth',way([(4894.8,-4579.3),(4908,-4571.4),(4933.6,-4556.8),(4950.9,-4546.1),(4970.7,-4533.4),(4993.8,-4521.5),(5018.6,-4506.4)],2.6))]      # through the park
SAPLINGS=[(5018.7,-4524.7),(5023.2,-4529.2),(5027.7,-4533.6),(5032.2,-4538.1),(5036.7,-4542.5),(5041.3,-4546.9),(5045.8,-4551.4),(5050.3,-4555.8)]
BENCHES=[(5053.2,-4570.5),(5056.9,-4574.2),(5047.4,-4576.2),(5051.1,-4579.8)]; LAMPS=[(5046,-4569.5),(5020.6,-4548),(5055.6,-4565.2)]
# openings, stuff, balconies (tools/facades.md): long pale balconies before light brick; glass rails and concrete on the avenue
LOOKS={8095824:('Wpr',3.6,'#d6d1c6'),6936088:('WpS',3.7,'#ddd5c6'),3903067:('WbS',3.7,'#dcc7ae'),3443918:('WpS',3.7,'#d9d2c4'),3472987:('WbS',3.7,'#dcc7ae')}
files=['6_-6.json']; sq={f:load(f) for f in files}; tiles={k:t for d in sq.values() for k,t in d.items() if k in('12_-12','12_-11')}
org=lambda k:np.array([int(v)*400. for v in k.split('_')])
def poly(p,o): r=[np.array(r,float).reshape(-1,2).cumsum(0)/10+o for r in p]; return Polygon(r[0],r[1:]).buffer(0)
def delta(r,o): q=np.round((np.array(r.coords)[:-1]-o)*10).astype(int); q=q[np.r_[True,np.any(np.diff(q,axis=0),axis=1)]]; return np.diff(q,axis=0,prepend=0).ravel().tolist()
def rings(g,o): return [[delta(p.exterior,o),*(delta(h,o) for h in p.interiors)] for p in shapely.get_parts(g) if p.geom_type=='Polygon' and p.area>1]
botany=load('botany.json'); near=lambda p,rows,r:any((a-p[0])**2+(b-p[1])**2<r*r for a,b in rows)
for k,t in tiles.items():
    o=org(k); tile=box(*o,*(o+T)); own=[(c,g) for c,p in GROUND if not (g:=p.intersection(tile)).is_empty]
    fresh=shapely.unary_union([g for _,g in own]); play=shapely.unary_union([poly(p,o) for c,p in t['green'] if c=='playground']); green=[]
    if not fresh.is_empty:
        for c,p in t['green']:
            if c=='playground' or not poly(p,o).intersects(fresh): green.append([c,p]); continue
            green+=[[c,r] for r in rings(poly(p,o).difference(fresh),o)]
        green+=[[c,r] for c,g in own for r in rings(g.difference(play),o)]; t['green']=green
    at=lambda r:(r[0]/10+o[0],r[1]/10+o[1]); dm=lambda p:[round((p[0]-o[0])*10),round((p[1]-o[1])*10)]
    inside=lambda l:[p for p in l if tile.contains(Point(p))]; new=inside(SAPLINGS)
    if new: t['trees']=[r for r in t['trees'] if not near(at(r),new,.3)]+[[*dm(p),0] for p in new]
    if new:=inside(LAMPS): t['lamps']=[r for r in t['lamps'] if not near(at(r),new,.3)]+[[*dm(p),-.79,0] for p in new]
    if new:=inside(BENCHES): b=t.setdefault('things',{}).setdefault('bench',[]); b[:]=[r for r in b if not near(at(r),new,.3)]+[[*dm(p),.79,-1,1] for p in new]
    def kind(r):
        p=Point(at(r)); return 'o' if near(at(r),SAPLINGS,.3) else 'n' if PINES.contains(p) else 'r' if SQUARE.contains(p) else 'e' if any(LineString(l).distance(p)<2.2 for l in POPLARS) else '-'
    botany[k]=''.join(map(kind,t['trees'])); print(k,{c:botany[k].count(c) for c in 'onre'})
assert all(botany[k].count(c)>3 for k,c in(('12_-12','n'),('12_-12','r'),('12_-12','o'),('12_-12','e')))
for f,d in sq.items(): save(f,d)
save('botany.json',botany)
seen=load('facades.json'); ages=load('ages.json'); years=dict(zip(sorted(map(int,seen)),ages['seen']))
for b,(look,bay,color) in LOOKS.items():
    u=[(k,u) for k,t in tiles.items() for u in t['units'] if u[2]==b]; assert u,b
    c=np.mean([np.array(poly(x[6],org(k)).centroid.coords[0]) for k,x in u],0); seen[str(b)]=[look,bay,max(x[1] for _,x in u),'f',0,color,*(int(round(v)) for v in c),max(x[1] for _,x in u)]; years[b]='0'
save('facades.json',seen); ages['seen']=''.join(years[b] for b in sorted(years)); save('ages.json',ages)
