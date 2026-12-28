"""Bus stops as they really are: a shelter where there is one, elsewhere only a post with its sign. Usage: python tools/bus_stops.py infrastructure.json [--write]
infrastructure.json comes from tools/fetch_overture.py (OpenStreetMap contributors, ODbL) and says of most stops whether they have a shelter. Of the
others, those without a bench are posts, and the room decides on the rest: no shelter in the old town, in a street under 20 m from house to house or on a pavement under 4.6 m.
Takes the shelters that do not exist out of things.bus in public/world and writes things.flag, which src/transit/busPosts.js draws:
  [x, z, yaw, "code#name#lines"]   dm and radians; the post's -z looks at the road
A stop that has a shelter in reality but found no room for one gets a post too. May be run again."""
import collections as C,glob,json,math,os,sys
import numpy as np,shapely
from scipy.spatial import cKDTree
from shapely import STRtree
from shapely.geometry import LineString,Point,Polygon
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import frame as G
WORLD=os.path.join(HERE,'..','public','world',''); NEAR=14; KERB=.55
FILES={f:json.load(open(f)) for f in glob.glob(WORLD+'[-0-9]*_*.json')}; W={k:t for d in FILES.values() for k,t in d.items()}
org=lambda k:np.array([int(v)*400 for v in k.split('_')]); run=lambda r,o:np.array(r,float).reshape(-1,2).cumsum(0)/10+o; key=lambda x,z:f'{math.floor(x/400)}_{math.floor(z/400)}'
def ring(p,o): return Polygon(run(p[0],o),[run(h,o) for h in p[1:] if len(h)>5]).buffer(0)
S=[]
for r in json.load(open(sys.argv[1]))['rows']:
    if r.get('class')!='bus_stop': continue
    p=G.geom(r).centroid; t=dict(r.get('source_tags') or [])
    if key(p.x,p.y) in W: S.append((p.x,p.y,t,(r.get('names') or {}).get('primary') or ''))
XY=np.array([s[:2] for s in S]); by=C.defaultdict(set)   # only the squares round a stop are read in full
for k in W:
    o=org(k)
    if np.any(np.all((XY>o-60)&(XY<o+460),1)): by['use'].add(k)
house=[]; raised=[]; streets=[]; width=[]; lanes=[]; things=[]
for k in by['use']:
    t=W[k]; o=org(k); house+=[ring(u[6],o) for u in t.get('units',[]) if len(u[6][0])>5]; raised+=[ring(p,o) for p in t.get('raised',[]) if len(p[0])>5]
    for e in t.get('edges',[]):
        if len(e)>8 and e[8]: continue   # a tunnel or a Ronda
        p=run(e[5],o)
        if len(p)<2 or LineString(p).length<.5: continue
        l=LineString(p); own=[v/10 for v in e[6]]; streets.append(l); width.append(e[3]/10); lanes+=[l.offset_curve(v) if v else l for v in own+([] if e[2] else [-v for v in own])]
    things+=[o+np.array(a[:2])/10 for l in(t.get('trees',[]),t.get('lamps',[]),t.get('signs',[]),*(v for n,v in t.get('things',{}).items() if n not in('bus','flag'))) for a in l]
    for r in t.get('posts',[]): things+=list(run(r[1:],o))
lanes=[l for l in lanes if not l.is_empty]; HT,RT,ST,LT=map(STRtree,(house,raised,streets,lanes)); OT=cKDTree(np.array(things))
paved=lambda x,z:len(RT.query(Point(x,z),predicate='intersects'))>0
def toward(x,z):   # the way to the street, how far its middle is, and which street
    p=Point(x,z); i=ST.nearest(p); q=streets[i].interpolate(streets[i].project(p)); d=math.hypot(q.x-x,q.y-z)
    if d<.05: a=streets[i].interpolate(max(0,streets[i].project(p)-1)); return -(q.y-a.y),q.x-a.x,d,i
    return (q.x-x)/d,(q.y-z)/d,d,i
def wall(x,z,dx,dz,far=40):
    ray=LineString([(x,z),(x+dx*far,z+dz*far)]); p=Point(x,z); return min((ray.intersection(house[i]).distance(p) for i in HT.query(ray,predicate='intersects')),default=far)
OLD=Polygon(G.many(*map(np.array,zip((2.1645,41.3853),(2.1700,41.3863),(2.1745,41.3885),(2.1800,41.3900),(2.1832,41.3882),(2.1840,41.3838),(2.1775,41.3772),(2.1745,41.3760),(2.1695,41.3760),(2.1630,41.3800)))))   # Ciutat Vella within its Rondes, roughly
stat=C.Counter()
def kind(x,z,t):
    s,b=t.get('shelter'),t.get('bench')
    if s in('yes','no'): return s=='yes','mapped'
    if b=='no': return False,'by its bench'
    dx,dz,d,i=toward(x,z); back=wall(x,z,-dx,-dz); return not(OLD.contains(Point(x,z)) or back+wall(x,z,dx,dz)<20 or back+d-width[i]/2<4.6),'by the room'
K=[]
for x,z,t,n in S: k,why=kind(x,z,t); K.append(k); stat[('shelter ' if k else 'post ')+why]+=1
T=cKDTree(XY); keep=C.defaultdict(list); left=[]
for k,t in W.items():
    for a in t.get('things',{}).get('bus',[]):
        p=org(k)+np.array(a[:2])/10; near=T.query_ball_point(p,NEAR)
        if near and not any(K[i] for i in near): stat['shelters taken away']+=1; continue
        keep[k].append(a); left.append(p)
stat['shelters that stay']=len(left); LEFT=cKDTree(np.array(left)); done=[]; flags=C.defaultdict(list)
def spot(x,z):
    """The nearest free place by the kerb, or as mapped where the street has none."""
    p=Point(x,z); near=raised[RT.nearest(p)]; off=near.distance(p)
    if off>12 or toward(x,z)[2]>40: stat['stops beyond the streets of the game']+=1; return None
    if 0<off<6: q=near.boundary.interpolate(near.boundary.project(p)); x+=(q.x-x)*(1+.3/off); z+=(q.y-z)*(1+.3/off)   # onto the pavement
    for s in sorted(np.arange(-8,8.1,.5),key=abs):
        dx,dz,d,i=toward(x,z); X,Z=x-dz*s,z+dx*s; dx,dz,d,i=toward(X,Z)
        if paved(X,Z): c=next((c for c in np.arange(0,9,.1) if not paved(X+dx*c,Z+dz*c)),None)
        else: c=next((-c for c in np.arange(.1,5,.1) if paved(X-dx*c,Z-dz*c)),None)
        shift=[c-KERB,c-KERB-.5] if c is not None else [0,-.6,-1.2,-1.8]
        for m in shift:
            a,b=X+dx*m,Z+dz*m; p=Point(a,b); q=Point(a-dx*.35,b-dz*.35)   # the sign hangs away from the road
            if key(a,b) not in W or len(LT.query(p,predicate='dwithin',distance=1.45)) or len(HT.query(q,predicate='dwithin',distance=.4)) or OT.query((a,b))[0]<.55: continue
            if any(math.dist((a,b),f)<1 for f in done): continue
            return a,b,math.atan2(-dx,-dz)
for n,(x,z,t,name) in enumerate(S):
    near=LEFT.query((x,z))[0]
    if K[n] and near<NEAR or not K[n] and near<(3.5 if t.get('shelter')=='no' else NEAR): continue
    at=spot(x,z)
    if not at: stat['stops without a post']+=1; continue
    a,b,yaw=at; done.append((a,b)); k=key(a,b); o=org(k); lines=' '.join((t.get('route_ref') or '').replace(';',' ').replace(',',' ').split()[:9])
    flags[k].append([round((a-o[0])*10),round((b-o[1])*10),round(yaw,2),'#'.join((v or '').replace('#',' ') for v in(t.get('ref'),name,lines))]); stat['posts']+=1
    if K[n]: stat['posts where a shelter found no room']+=1
    if OLD.contains(Point(x,z)): stat['posts in the old town']+=1
for k,v in sorted(stat.items()): print(f'{v:6} {k}')
print('shelters in the old town',sum(OLD.contains(Point(p)) for p in left)); [print('  ',*np.round(p,1),S[T.query(p)[1]][2].get('shelter'),S[T.query(p)[1]][3]) for p in left if OLD.contains(Point(p))]
if '--write' in sys.argv:
    for k,t in W.items():
        if 'things' not in t:
            if k in flags: t['things']={}
            else: continue
        t['things']['bus']=keep[k]; t['things'].pop('flag',None)
        if k in flags: t['things']['flag']=sorted(flags[k])
        if not t['things']['bus']: t['things'].pop('bus')
    for f,d in FILES.items(): json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':'))
