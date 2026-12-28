"""How busy each street is, an estimate: the city publishes no open counts. Usage: CITY=roma python cities/roma/tools/traffic.py OVERTURE_DIR [--write]     (needs shapely, numpy)
OVERTURE_DIR comes from tools/fetch_overture.py with the layer `segment`. Run it again after every rebuild of the squares.
A street gets the vehicles a day that usually go in one direction on a road of its class and lanes (LANE). Two reports of Roma Servizi per la Mobilità correct that:
  GATES    counted: vehicles a day in one lane at the gates of the inner ring, mean of 2018 (Rapporto Mobilità 2019, p. 87: share of 300,000 a day);
           those in the outer part of Via Aurelia Antica lie off the map
  SAMPLED  thousands of cars with a satellite box in 2022 on one stretch of each road (Rapporto Annuale Mobilità 2023, p. 105, read off the bars). Where
           on the road is not said, so they only nudge its main stretches up or down
public/world/traffic.json then holds, by street name, rows of [x, z, vehicles a day], as few as src/traffic/flow.js needs to find the right one for every
stretch, and under * what a street without a row has, by its lanes."""
import collections as C,glob,json,math,os,sys
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','..','..','tools')); import frame as G
WORLD=os.path.join(HERE,'..','public','world',''); T=G.TILE; REACH=1500   # as in src/traffic/flow.js
LANE=dict(motorway=12000,trunk=12000,primary=11000,secondary=8000,tertiary=4000,unclassified=1500,residential=1000,living_street=300,pedestrian=200,service=300,unknown=600)
REST=[1000,1800,2600]   # one, two, three or more lanes
MAIN=('motorway','trunk','primary','secondary')
GATES=[('Ponte del Risorgimento',None,14000),('Via Cristoforo Colombo',(12.4945,41.8733),14700),('Lungotevere della Vittoria',None,12400),
    ('Lungotevere Arnaldo da Brescia',None,12000),('Piazzale Clodio',None,10200),('Ponte Giacomo Matteotti',None,9900),('Via della Piramide Cestia',None,9400),('Via San Martino della Battaglia',None,9400)]
SAMPLED={'Via Cristoforo Colombo':91,'Via Flaminia':88,'Viale del Muro Torto':68,'Via dei Prati Fiscali':57,'Via Ardeatina':53,'Via Nomentana':50,'Via Laurentina':44,'Via Aurelia':44,'Corso di Francia':40,
    'Viale Isacco Newton':30,'Via Salaria':28,'Via Tuscolana':27,'Via Appia Nuova':26,'Viale Palmiro Togliatti':24,'Viale di Tor di Quinto':24,'Viale Guglielmo Marconi':23,'Via Prenestina':22,'Via Casilina':21,
    'Via di Boccea':18,"Lungotevere dell'Acqua Acetosa":17,'Via Portuense':16,'Via Tiburtina':13,'Via Trionfale':12,'Via del Mare':8}
usual=float(np.median(list(SAMPLED.values())))

segs=[]
for r in json.load(open(sys.argv[1]+'/segment.json'))['rows']:
    if r.get('subtype')!='road' or r.get('class') not in LANE: continue
    if any('is_tunnel' in f['values'] and not f.get('between') for f in r.get('road_flags') or []): continue
    segs.append((G.geom(r),r['class'],(r.get('names') or {}).get('primary') or ''))
tree=STRtree([s[0] for s in segs])
def way(l,d):
    a,b=l.interpolate(max(0,d-4)),l.interpolate(min(l.length,d+4)); return math.atan2(b.y-a.y,b.x-a.x)
def road(l,name):
    """The class of most of a stretch, from the mapped roads that run along it."""
    votes=C.Counter()
    for f in(.2,.5,.8):
        p=l.interpolate(f,normalized=True); w=way(l,f*l.length); best=None
        for i in tree.query(p.buffer(16)):
            g,c,n=segs[i]; d=g.distance(p)
            if d>16 or abs(math.sin(way(g,g.project(p))-w))>.4: continue
            d+=(0 if name and n==name else 5)+(4 if c in('service','unknown') else 0)
            if best is None or d<best[0]: best=(d,c)
        if best: votes[best[1]]+=1
    return votes.most_common(1)[0][0] if votes else None

edges=[]; kinds=C.Counter()
for f in sorted(glob.glob(WORLD+'[-0-9]*_*.json')):
    for key,t in json.load(open(f)).items():
        if not isinstance(t,dict): continue
        ox,oz=(int(v)*T for v in key.split('_'))
        for a,b,one,w,name,run,lanes,*_ in t.get('edges',[]):
            p=np.cumsum(np.array(run).reshape(-1,2),0)/10+(ox,oz)
            if len(p)<2 or not lanes: continue
            l=LineString(p); kind=road(l,name); n=len(lanes) if one else max(1,len(lanes)//2); kinds[kind]+=l.length
            c=(p.min(0)+p.max(0))/2; per=LANE.get(kind,LANE['residential'])
            if kind in MAIN and name in SAMPLED: per*=min(1.5,max(.7,math.sqrt(SAMPLED[name]/usual)))
            for street,at,counted in GATES:
                if name==street and kind in(*MAIN,'tertiary') and (at is None or math.dist(c,G.ll(*at))<500): per=counted
            edges.append((name,c[0],c[1],per,n,l.length,(name or key,kind,one)))
print('km by class',{k:round(v/1000) for k,v in kinds.most_common()})

# a street widens at its lights but carries the same cars: its lanes are the mean along it
room=C.defaultdict(lambda:[0,0])
for e in edges: room[e[6]][0]+=min(e[4],3)*e[5]; room[e[6]][1]+=e[5]
edges=[(*e[:3],round(e[3]*room[e[6]][0]/room[e[6]][1],-2),*e[4:]) for e in edges]

out={'*':REST}; by=C.defaultdict(list); quiet=lambda e:REST[min(e[4],3)-1]; far=lambda a,b:abs(a-b)>.3*max(a,b)
for e in edges: by[e[0]].append(e)
for name,l in sorted(by.items()):
    rows=[]
    if any(far(e[3],quiet(e)) for e in l):
        for e in sorted(l,key=lambda e:-e[5]):   # the long stretches first, then whatever they do not explain
            near=min((r for r in rows if math.dist(r[:2],e[1:3])<REACH),key=lambda r:math.dist(r[:2],e[1:3]),default=None)
            if far(near[2] if near else quiet(e),e[3]): rows.append([round(float(e[1])),round(float(e[2])),int(e[3])])
    if rows: out[name]=rows
text=json.dumps(out,separators=(',',':'),ensure_ascii=False); print(len(by),'streets,',len(out)-1,'with rows,',sum(map(len,out.values()))-3,'rows,',len(text.encode())//1000,'kB')
if '--write' in sys.argv: open(WORLD+'traffic.json','w').write(text)
