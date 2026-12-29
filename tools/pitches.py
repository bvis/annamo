"""The soccer pitches of a city. Usage: [CITY=<city>] python tools/pitches.py WORK     (needs shapely, numpy, pyarrow, requests)
WORK/land_use.json is Overture's land use (OpenStreetMap, ODbL) and is fetched if it is missing. Writes cities/<city>/pitches.js: one row per pitch,
[x, z, angle, length, width, fence]: the middle in metres, the turn of the long side in radians, and the size of the rectangle that fits the outline.
`fence` has a character for each stretch of fence round it (order as in src/street/pitchPlan.js): 1 where it stands, 0 where a house or a street is in
the way. The fence and the sizes of the markings are estimates; the outlines are the map's. Pitches on roofs are left out."""
import glob,json,math,os,subprocess,sys
import frame as F
from shapely import STRtree
from shapely.geometry import LineString,Polygon
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); CITY=F.CITY
WORLD=os.path.join(ROOT,'public','world') if CITY=='barcelona' else os.path.join(ROOT,'cities',CITY,'public','world')
W={k:t for f in glob.glob(os.path.join(WORLD,'[-0-9]*_*.json')) for k,t in json.load(open(f)).items()}
def run(r,o):
    x=z=0; out=[]
    for i in range(0,len(r)-1,2): x+=r[i]; z+=r[i+1]; out.append((x/10+o[0],z/10+o[1]))
    return out
HOUSES=[]; STREETS=[]
for k,t in W.items():
    o=[int(v)*400 for v in k.split('_')]
    HOUSES+=[Polygon(run(u[6][0],o)).buffer(0) for u in t.get('units',[]) if len(u[6][0])>5]
    STREETS+=[LineString(p).buffer(max(e[3]/20,1.5)) for e in t.get('edges',[]) if len(p:=run(e[5],o))>1 and not(len(e)>8 and e[8])]
HT=STRtree(HOUSES); ST=STRtree(STREETS)
path=os.path.join(sys.argv[1],'land_use.json')
if not os.path.exists(path):
    xy=[(int(k.split('_')[0])*400,int(k.split('_')[1])*400) for k in W]; x0,z0=map(min,zip(*xy)); x1,z1=(v+400 for v in map(max,zip(*xy)))
    box=[F.lon0+x0/F.kx,F.lat0-z1/F.ky,F.lon0+x1/F.kx,F.lat0-z0/F.ky]
    subprocess.run([sys.executable,os.path.join(ROOT,'tools','fetch_overture.py'),sys.argv[1],*map(str,box),'land_use'],check=True)
found=[]
for r in json.load(open(path))['rows']:
    sport=dict(r.get('source_tags') or {}).get('sport','')
    if r.get('class')!='pitch' or not('soccer' in sport or 'futsal' in sport or sport=='multi'): continue
    g=F.geom(r)
    if sport=='multi' and g.area<4000: continue   # so large a ground for many games is a soccer field
    if g.geom_type not in('Polygon','MultiPolygon') or f'{int(g.centroid.x//400)}_{int(g.centroid.y//400)}' not in W: continue
    m=g.minimum_rotated_rectangle
    if g.area<.7*m.area: continue
    p=list(m.exterior.coords); a,b=math.dist(p[0],p[1]),math.dist(p[1],p[2])
    q=(p[0],p[1]) if a>=b else (p[1],p[2])
    length,width=max(a,b),min(a,b)
    if length<18 or width<10 or length>130: continue
    if sum(HOUSES[i].intersection(m).area for i in HT.query(m))>.25*m.area: continue   # on a roof, or in a hall
    ang=math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0])%math.pi
    found.append((m,[round(m.centroid.x,1),round(m.centroid.y,1),round(ang,3),round(length,1),round(width,1)]))
found.sort(key=lambda f:(-f[0].area,f[1]))
kept=[]
for m,row in found:   # small pitches drawn across a large one are left to the large one
    if all(m.intersection(n).area<.3*m.area for n,_ in kept): kept.append((m,row))
def stretches(row):   # as fenceStretches() in src/street/pitchPlan.js
    x,z,a,L,Wd=row[:5]; c,s=math.cos(a),math.sin(a); hl,hw=L/2+1.5,Wd/2+1.5
    at=lambda u,v:(x+u*c-v*s,z+u*s+v*c)
    for A,B in(((-hl,-hw),(hl,-hw)),((hl,-hw),(hl,hw)),((hl,hw),(-hl,hw)),((-hl,hw),(-hl,-hw))):
        n=math.ceil(math.dist(A,B)/4)
        for i in range(n): yield LineString([at(*(A[j]+(B[j]-A[j])*(i+k)/n for j in(0,1))) for k in(0,1)])
rows=[]
for k,(m,row) in enumerate(kept):
    others=[n for i,(n,_) in enumerate(kept) if i!=k]
    free=lambda l:not(len(HT.query(l,predicate='intersects')) or len(ST.query(l,predicate='intersects')) or any(l.intersects(n) for n in others))
    rows.append(row+[''.join('1' if free(l) else '0' for l in stretches(row))])
rows.sort()
with open(os.path.join(ROOT,'cities',CITY,'pitches.js'),'w') as f:
    f.write('// Soccer pitches: [x, z, angle, length, width, fence]. Made by tools/pitches.py from OpenStreetMap (ODbL); do not edit.\nexport default [\n'+''.join(json.dumps(r,separators=(',',':'))+',\n' for r in rows)+'];\n')
print(len(rows),'pitches,',sum(r[3]>=75 for r in rows),'full size,',sum(r[3]<40 for r in rows),'small')
