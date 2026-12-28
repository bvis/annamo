"""Play equipment for the play areas of the city. Usage: python tools/playgrounds.py WORK [--write]     (needs shapely, numpy)
WORK/playgrounds.json is fetched if it is missing: the city's list of play equipment (Open Data BCN, culturailleure-espaisinfantils, CC BY 4.0), one row for
every swing, slide or rocker, with its place and the outline of its play area. What stands where is therefore what the city says; size and turn are not
in the list. A thing moves up to 3 m, or becomes a smaller one, to stay clear of its neighbors, trees, benches, lamps, houses, water, lanes and walks.
  1. Areas the squares do not have yet get their ground (green: playground), if there is open ground in that place.
  2. Every area gets its equipment. Play areas of the map that the city does not list (schools, neighboring towns) get that of a listed area of like size.
The squares then hold `play`: [x, z in decimetres, turn in hundredths, kind, tone]; kinds are the order of KINDS, as in src/street/playPlaces.js. May be run again:
it replaces what it set. Another city (CITY=<city>) has no such list and WORK is not read: its play areas are those of its map, and each gets what a play
area of like size has in Barcelona's finished squares. That is an estimate. Run it after anything that changes pavements, lawns or furniture, such as tools/clear_lanes.py."""
import collections as C,glob,json,math,os,sys,urllib.request
import numpy as np,shapely
from shapely import STRtree
from shapely.affinity import affine_transform
from shapely.geometry import LineString,Point,Polygon,box
from shapely.ops import unary_union
WORK=sys.argv[1]; WRITE='--write' in sys.argv; ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); WORLD=os.path.join(ROOT,'public','world',''); CITY=os.environ.get('CITY') or 'barcelona'; HOME=CITY=='barcelona'
MODEL=WORLD; WORLD=WORLD if HOME else os.path.join(ROOT,'cities',CITY,'public','world','')
URL='https://opendata-ajuntament.barcelona.cat/data/api/3/action/datastore_search?resource_id=c3ed4130-0cbb-4f7d-96b4-45dc43cd7353&limit=5000&sort=_id'
# name: length along local x, depth along local z, and the air it wants before and behind (swings, slides)
KINDS=dict(tower=(4.9,2.7,.6),bridge=(7,2.8,.6),toddler=(3.7,1.6,.5),rider=(1,.55,.3),swing=(3.7,1.7,1.7),basket=(3.2,1.7,1.7),seesaw=(3.2,.6,.4),slide=(3.9,.9,.4),highslide=(5.2,1.7,.5),
  dome=(3.2,3.2,.4),beams=(4.4,1.1,.3),carousel=(2,2,.6),chimes=(1.7,.4,.5),sandbox=(3,3,0),sandtable=(1.5,.8,.4),zipline=(16.6,2.6,.4),table=(1.7,1.7,.2),pyramid=(5.6,5.6,.4),
  house=(1.9,1.7,.4),panel=(1.4,.35,.5),arch=(2.3,1.5,.4),swings=(6.9,1.7,1.7))
NAMES=list(KINDS); SMALLER=dict(bridge='tower',tower='toddler',highslide='slide',swings='swing',swing='basket',pyramid='dome',dome='arch',zipline='beams',sandbox='sandtable',beams='panel')
FIXED={'BALANCÍ':'rider','VA I VÉ':'seesaw','TOBOGAN':'slide','TORRE TOBOGAN':'highslide','EQUILIBRI':'beams','CARRUSEL':'carousel','MUSICAL':'chimes','SORRALET':'sandbox','TAULA SORRAL':'sandtable','SORRA I AIGUA':'sandtable','TIROLINA':'zipline','TAULA':'table','PIRÀMIDE':'pyramid','ILLA DE CECS':'panel'}

path=os.path.join(WORK,'playgrounds.json')
if HOME and not os.path.exists(path): os.makedirs(WORK,exist_ok=True); urllib.request.urlretrieve(URL,path)
rows=json.load(open(path))['result']['records'] if HOME else []; assert len(rows)>3000 or not HOME,'the list of the city is not whole'
FILES={f:json.load(open(f)) for f in sorted(glob.glob(WORLD+'[-0-9]*_*.json'))}; W={k:t for d in FILES.values() for k,t in d.items()}
org=lambda k:np.array([int(v)*400. for v in k.split('_')]); run=lambda r,o:np.array(r,float).reshape(-1,2).cumsum(0)/10+o
def poly(p,o):
    try: a=Polygon(run(p[0],o),[run(h,o) for h in p[1:] if len(h)>5]); return a if a.is_valid else a.buffer(0)
    except Exception: return Polygon()
# degrees to the metres of the game; the list lies .4 m east of the map the game is made from, measured on the areas both have
MOVE=[83531,0,0,-111130,-2.16096*83531-.44,41.38204*111130-.12]

# ---- the ground
SOFT=[]; PLAY=[]; PAVE=[]; HOUSE=[]; WET=[]; BAR=[]
FURN=dict(bench=1.1,bus=2.4,flag=.5,rack=2,fount=.9,basket=.6,table=1.5,kiosk=2.3,signal=.6,bins=1.2,dock=1.2); CAR=2.2
for k,t in W.items():
    o=org(k); t.pop('play',None)
    for c,p in t.get('green',[]):
        g=poly(p,o)
        if not g.is_empty: (PLAY if c=='playground' else SOFT).append(g)
    PAVE+=[g for p in t.get('raised',[]) if not(g:=poly(p,o)).is_empty]; HOUSE+=[g.buffer(.5) for u in t.get('units',[]) if not(g:=poly(u[6],o)).is_empty]; WET+=[g.buffer(.4) for p in t.get('pond',[]) if not(g:=poly(p[0],o)).is_empty]
    for kind,l in t.get('things',{}).items(): BAR+=[Point(r[0]/10+o[0],r[1]/10+o[1]).buffer(FURN.get(kind,1),quad_segs=3) for r in l]
    for r in t.get('trees',[]): BAR.append(Point(r[0]/10+o[0],r[1]/10+o[1]).buffer(.6,quad_segs=3))
    for name,r0 in(('lamps',.5),('signs',.4)): BAR+=[Point(r[0]/10+o[0],r[1]/10+o[1]).buffer(r0,quad_segs=3) for r in t.get(name,[])]
    for e in t.get('edges',[]):
        if len(e)>8 and e[8]: continue
        p=run(e[5],o)
        if len(p)>1:
            for v in e[6]: BAR.append((LineString(p).offset_curve(v/10) if v else LineString(p)).buffer(CAR,cap_style='flat'))
            if not e[2]: BAR+=[LineString(p).offset_curve(-v/10).buffer(CAR,cap_style='flat') for v in e[6] if v]
    for l in t.get('cycle',[]): BAR+=[LineString(run(l,o)).buffer(1.5)] if len(l)>3 else []
    for w,*r in t.get('walks',[]): BAR+=[LineString(run(r,o)).buffer(min(w/10,1.2))] if len(r)>3 else []
BAR=[b for b in BAR if not b.is_empty]
class Near:
    def __init__(s,l): s.l=np.array(l,object); s.t=STRtree(l)
    def __call__(s,g): return unary_union(s.l[s.t.query(g,predicate='intersects')])
soft,pave,house,wet,bars=map(Near,(SOFT,PAVE,HOUSE,WET,BAR))
import re
park=Polygon(np.array(json.loads(re.search(r'PARK ?= ?(\[[^\]]*\])',open(os.path.join(ROOT,'cities/barcelona/drawings/gloriesPlan.js')).read())[1])).reshape(-1,2)).buffer(1) if HOME else Polygon()   # drawn by hand, with its own playgrounds

# ---- 1. areas the squares lack
areas=C.defaultdict(list); ring={}
for r in rows:
    if not(w:=r['area_joc_geom_wgs84']): continue
    if w not in ring: g=affine_transform(shapely.from_wkt(w),MOVE); ring[w]=g if g.is_valid else g.buffer(0)
    areas[w].append((r['tipus'],float(r['longitud'])*MOVE[0]+MOVE[4],float(r['latitud'])*MOVE[3]+MOVE[5]))
stat=C.Counter(); tree=STRtree(PLAY); sites=[]
parts=lambda g:[p for p in shapely.get_parts(g) if p.geom_type=='Polygon' and p.area>4]
def delta(r,o):
    q=np.round((np.array(r.coords)[:-1]-o)*10).astype(int); q=q[np.r_[True,np.any(np.diff(q,axis=0),axis=1)]]; return np.diff(q,axis=0,prepend=0).ravel().tolist()
def lay(g):
    a,b,c,d=g.bounds
    for i in range(int(a//400),int(c//400)+1):
        for j in range(int(b//400),int(d//400)+1):
            if (t:=W.get(f'{i}_{j}')) is None: continue
            for p in parts(g.intersection(box(i*400,j*400,i*400+400,j*400+400))): t.setdefault('green',[]).append(['playground',[delta(p.exterior,org(f'{i}_{j}')),*(delta(h,org(f'{i}_{j}')) for h in p.interiors)]])
for n,g in sorted(ring.items()):
    c=g.centroid
    if park.intersects(g): stat['areas in the Parc de les Glòries, drawn by hand']+=1; continue
    if f'{math.floor(c.x/400)}_{math.floor(c.y/400)}' not in W: stat['areas outside the map']+=1; continue
    seen=unary_union([PLAY[i] for i in tree.query(g)]); had=g.intersection(seen)
    if had.area>.3*g.area: sites.append((n,g.intersection(seen.buffer(.06).buffer(-.05)))); stat['areas already there']+=1; continue
    ground=soft(g).union(pave(g)); free=g.intersection(ground).difference(house(g)).difference(wet(g)); road=bars(g); free=unary_union(parts(free.buffer(-.2).buffer(.2)))
    if free.area<max(25,.6*g.area): stat['areas left out, no open ground there']+=1; continue
    free=free.simplify(.08); sites.append((n,free)); lay(free); PLAY.append(free); stat['areas added']+=1

# ---- 2. what stands in them
def models():
    """Play areas of Barcelona's squares with what stands in them: [outline, kinds]. Those cut by the edge of a square are left out."""
    out=[]
    for f in sorted(glob.glob(MODEL+'[-0-9]*_*.json')):
        for t in json.load(open(f)).values():
            if not t.get('play'): continue
            at=[Point(r[0]/10,r[1]/10) for r in t['play']]
            for c,p in t['green']:
                if c!='playground' or (g:=poly(p,np.zeros(2))).is_empty or g.bounds[0]<.5 or g.bounds[1]<.5 or g.bounds[2]>399.5 or g.bounds[3]>399.5: continue
                if l:=[NAMES[r[3]] for r,q in zip(t['play'],at) if g.contains(q)]: out.append((g,l))
    return out
def gear(rows,seed):
    """The rows of the list as things to build: [kind, x, z, turn or None]. A swing is listed as a frame and its seats, which tell how it stands."""
    rnd=np.random.default_rng(seed); c=C.Counter(r[0] for r in rows); out=[]; small=c['BALANCÍ']>=3
    seats=[r[1:] for r in rows if r[0]=='SEIENT GRONXADOR']; frames=[[r[1:],[]] for r in rows if r[0]=='GRONXADOR']; lone=[]
    for q in seats:
        f=min(frames,key=lambda f:math.dist(f[0],q),default=None)
        if f and math.dist(f[0],q)<4.5: f[1].append(q)
        else: lone.append(q)
    while lone:                                                       # seats without a frame in the list: two that hang side by side share one
        q=lone.pop(0); near=[v for v in lone if math.dist(v,q)<2.6][:1]
        for v in near: lone.remove(v)
        frames.append([tuple(np.mean([q,*near],axis=0)),[q,*near]])
    for at,l in frames:
        far=max(((a,b) for a in l for b in l),key=lambda v:math.dist(*v),default=None); turn=-math.atan2(far[1][1]-far[0][1],far[1][0]-far[0][0]) if far and math.dist(*far)>.7 else None
        out.append(('basket' if len(l)==1 else 'swing' if len(l)<4 else 'swings',*at,turn))
    for kind,x,z in rows:
        if 'GRONXADOR' in kind: continue
        if kind=='MULTIJOC': k=['tower','bridge','toddler'][rnd.choice(3,p=[.3,.15,.55] if small else [.42,.28,.3])]
        elif kind=='GRIMPAR': k=['dome','arch'][int(rnd.random()<.55)]
        elif kind=='ALTRES JOCS': k=['house','panel','beams','arch'][rnd.choice(4,p=[.34,.3,.2,.16])]
        else: k=FIXED[kind]
        out.append((k,x,z,None))
    return out
LIKE=[] if HOME else models(); listed=[ring[n] for n in ring] if HOME else [g for g,_ in LIKE]; listing=STRtree(listed if HOME else []); names=list(ring) if HOME else list(range(len(LIKE))); size=np.array([g.area for g in listed]); extra=[]
for g in shapely.get_parts(unary_union([p.buffer(.06) for p in PLAY]).buffer(-.05)):   # areas on the edge of a square lie in two parts
    if g.area<20 or park.intersects(g) or sum(g.intersection(listed[i]).area for i in listing.query(g))>.15*g.area: continue
    x,z=map(round,g.representative_point().coords[0]); like=np.argsort(abs(size-min(g.area,900)))[:25]; n=names[like[abs(x*31+z*17)%25]]; extra.append((n,g)); stat['areas the city does not list']+=1
def foot(kind,x,z,a,air=0.,ahead=0.):
    l,w,_=KINDS[kind]; l,w=l/2+air,w/2+max(air,ahead); c,s=math.cos(a),math.sin(a); return Polygon([(x+u*c+v*s,z-u*s+v*c) for u,v in((-l,-w),(l,-w),(l,w),(-l,w))])
def main_way(g):
    q=np.array(g.minimum_rotated_rectangle.exterior.coords); d=np.diff(q,axis=0); i=np.argmax(np.hypot(*d.T)); return -math.atan2(d[i][1],d[i][0])
FREE=('rider','carousel','pyramid','dome','sandbox','house','table')
def place(kind,area,room,set_,way,rnd):
    """The roomiest of many spots, first with all the air the thing should have, then with less."""
    a,b,c,d=room.bounds
    if room.is_empty: return None
    for air,share in((1.,1),(.6,.7),(.25,.35)):
        ok=room.buffer(-min(KINDS[kind][:2])/2)
        if ok.is_empty: return None
        shapely.prepare(ok); shapely.prepare(room); P=rnd.uniform((a,b),(c,d),(500,2)); P=P[shapely.contains_xy(ok,P)][:90]; best=None
        for x,z in P:
            for turn in((rnd.uniform(0,math.tau),) if kind in FREE else (way,way+math.pi/2)):
                turn+=rnd.integers(2)*math.pi
                if not room.contains(foot(kind,x,z,turn)): continue
                f=foot(kind,x,z,turn,air,KINDS[kind][2]*share+.3); 
                if any(f.intersects(q) for q in set_): continue
                p=foot(kind,x,z,turn); gap=min([p.distance(q) for q in set_],default=3); score=min(gap,3)+min(area.exterior.distance(p) if area.geom_type=='Polygon' else 1,1.2)+rnd.random()*.8
                if best is None or score>best[0]: best=(score,x,z,turn)
        if best: return best[1:]
    return None
SHIFTS=[(0,0)]+[(r*math.cos(a),r*math.sin(a)) for r in(.35,.7,1.1,1.6,2.2,3.) for a in np.arange(0,math.tau,math.tau/max(8,int(r*8)))]
def settle(kind,at,turn,room,set_,way,rnd):
    """The free spot nearest to where the city has it."""
    if room.is_empty: return None
    turns=[turn,turn+.25,turn-.25] if turn is not None else [rnd.uniform(0,math.tau) for _ in range(3)] if kind in FREE else [way,way+math.pi/2,way+math.pi,way-math.pi/2]
    if turn is None and kind not in FREE: rnd.shuffle(turns)
    shapely.prepare(room)
    for dx,dz in SHIFTS:
        x,z=at[0]+dx,at[1]+dz
        if not shapely.contains_xy(room,x,z): continue
        for a in turns:
            f=foot(kind,x,z,a)
            if room.contains(f) and not any(f.distance(q)<.3 for q in set_): return x,z,a
borrowed={(n,g) for n,g in extra}; wide=lambda k:-KINDS[k][0]*KINDS[k][1]; count=C.Counter(); out=C.defaultdict(list); moved=[]
for n,g in sites+extra:
    x,z=g.representative_point().coords[0]; seed=[abs(round(x)),abs(round(z))]; rnd=np.random.default_rng(seed); things=sorted(gear(areas[n],seed) if HOME else [(k,0,0,None) for k in LIKE[n][1]],key=lambda q:wide(q[0])); known=(n,g) not in borrowed; set_=[]
    room=g.buffer(-.1).difference(bars(g)).difference(house(g)).difference(wet(g))
    ground=max(parts(g),key=lambda p:p.area,default=None)
    if ground is None: continue
    way=main_way(ground)
    for want,X0,Z0,turn in things:
        kind=want; at=None
        while known and kind and not(at:=settle(kind,(X0,Z0),turn,room,set_,way,rnd)): kind=SMALLER.get(kind)
        if at: moved.append(math.dist(at[:2],(X0,Z0)))
        else:
            kind=want
            while kind and not(at:=place(kind,ground,room,set_,way,rnd)): kind=SMALLER.get(kind)
            stat['  not near its place']+=bool(at and known)
        if not at: count['no room: '+want]+=1; continue
        if kind!=want: count[f'smaller: {want}']+=1
        x,z,a=at; i,j=math.floor(x/400),math.floor(z/400); X,Z=round((x-i*400)*10),round((z-j*400)*10); A=round((a%math.tau)*100)
        if f'{i}_{j}' not in W: continue
        out[f'{i}_{j}'].append([X,Z,A,NAMES.index(kind),int(rnd.integers(3))]); set_.append(foot(kind,x,z,a)); stat['placed']+=1; stat['  '+kind]+=1
for k,l in out.items(): W[k]['play']=l
for k,v in stat.items(): v and print(v,k)
print(dict(count)); moved and print('moved, in metres: half less than %.1f, nine of ten less than %.1f'%tuple(np.quantile(moved,(.5,.9)))); print('of',len(rows),'rows; most in a square',max(map(len,out.values())),'; bytes',sum(len(json.dumps(l,separators=(',',':'))) for l in out.values()))
if WRITE:
    for f,d in FILES.items():
        s=json.dumps(d,ensure_ascii=False,separators=(',',':'))
        old=open(f).read()
        if old.endswith('\n'): s+='\n'
        if s!=old: open(f,'w').write(s)
