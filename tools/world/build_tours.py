"""The guided tours: stops picked by hand, joined along the streets, one-way streets respected.

python tools/world/build_tours.py Barcelona.osm.pbf     writes public/world/tours.json (streets: OpenStreetMap, ODbL)
Stops are metres from Sepúlveda with Villarroel, x east, z south, as in city.json. Each is moved to the nearest street that can be left again.
"""
import collections,heapq,json,math,sys
from pathlib import Path
import numpy as np,osmium
import frame
TOURS=[
 ('modernisme','Modernisme Loop','Gaudí, Domènech i Montaner and their rivals, round the Eixample',[
  ('Casa Batlló',329,-1073,'Gaudí’s dragon-backed house, next door to Casa Amatller'),('La Pedrera',87,-1474,'Stone waves and warrior chimneys'),('Casa de les Punxes',438,-1807,'Puig i Cadafalch’s castle with six pointed towers'),
  ('Sagrada Família',1122,-2396,'Under construction since 1882'),('Sant Pau',1122,-3285,'A hospital laid out as a garden city'),('Plaça Monumental',1682,-2007,'The bullring with blue and white eggs on top'),
  ('Arc de Triomf',1640,-1007,'The gateway to the 1888 World’s Fair'),('Palau de la Música',1189,-618,'A concert hall under a stained-glass sun'),('Casa Batlló again',329,-1073,'Back where the loop began')]),
 ('oldtown','Old Town to Barceloneta','Down the Rambla, through the Gothic quarter and out to the beach',[
  ('Plaça de Catalunya',763,-551,'Where the old town meets the Eixample'),('Gran Teatre del Liceu',1069,191,'The opera house on the Rambla'),('Columbus Monument',1398,694,'Pointing out to sea, though not to America'),
  ('Cathedral of Barcelona',1265,-251,'Thirteen white geese live in the cloister'),('Mercat de Santa Caterina',1446,-429,'A market under a roof of colored tiles'),('El Born',1887,-401,'An iron market hall over the ruins of 1714'),
  ('Santa Maria del Mar',1757,-206,'Built by the dockers of the Ribera'),('Barceloneta market',2335,193,'The heart of the fishermen’s quarter'),('Barceloneta beach',2635,338,'Time for a swim')]),
 ('montjuic','Montjuïc Climb','From Plaça d’Espanya to the castle above the harbor',[
  ('Plaça d’Espanya',-1007,771,'Two Venetian towers open the way up'),('Magic Fountain',-774,1204,'Water and light since 1929'),('Palau Nacional',-648,1449,'A thousand years of Catalan art'),
  ('Olympic Stadium',-400,1800,'The 1992 Games opened here with an arrow of fire'),('Fundació Joan Miró',-96,1526,'White walls, bright colors'),('Montjuïc Castle',429,2072,'The whole city at your feet')]),
 ('heights','Gràcia and the Heights','Casa Vicens, Park Güell and the best view in town',[
  ('Mercat de la Llibertat',-640,-1968,'The iron market of Gràcia'),('Casa Vicens',-857,-2385,'Gaudí’s first house'),('Plaça de Lesseps',-915,-2719,'The way up starts here'),
  ('Park Güell',-656,-3463,'A garden suburb that never sold'),('Bunkers del Carmel',62,-4130,'An old battery with the whole city below')]),
 ('seafront','Seafront to the Fòrum','Along the water and back through Poblenou’s towers',[
  ('Estació de França',2008,-273,'The grand station of 1929'),('Barceloneta beach',2635,338,'Sand since the Olympics, sea since forever'),('Port Olímpic',3135,-551,'Two towers and a copper fish'),
  ('Rambla del Poblenou',3510,-2107,'The quarter’s own Rambla'),('Diagonal Mar',4679,-2996,'Where the Diagonal meets the sea'),('Fòrum',4950,-3290,'A blue triangle and a giant solar panel')]),

 ('collserola','Collserola Ridge','Woods, a reservoir and the summit of the hills behind the city',[
  ('Vil·la Joana',-5101,-4192,'The poet Verdaguer spent his last days in this farmhouse'),('Pantà de Vallvidrera',-5293,-3609,'A small reservoir hidden among the pines'),('Vallvidrera',-4610,-3573,'A hill village where the funicular arrives'),
  ('Torre de Collserola',-3898,-3916,'Built for the 1992 Games'),('Tibidabo',-3516,-4447,'A church and a funfair on the highest hill'),('Observatori Fabra',-3074,-4042,'Watching the sky since 1904')]),
 ('noubarris','Horta and Nou Barris','A maze, big parks and the castle that watches the north of the city',[
  ('Laberint d’Horta',-1270,-6465,'A garden maze from the 1790s'),('Parc Central de Nou Barris',564,-6141,'The big green heart of the district'),('Can Dragó',1830,-6030,'A sports park where the railway yards were'),
  ('Parc de la Trinitat',2850,-7459,'A park inside a highway junction'),('Casa de l’Aigua',2361,-8054,'The old waterworks of the Montcada main'),('Castell de Torre Baró',1280,-7703,'A castle that was never finished')]),
]
def off(s,p,q):
    l=math.dist(p,q)**2 or 1; t=max(0,min(1,((s[0]-p[0])*(q[0]-p[0])+(s[1]-p[1])*(q[1]-p[1]))/l)); return math.dist(s,(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))
SIDE=dict(primary=2.2,secondary=2.2,tertiary=2,residential=1.1,unclassified=1.1)   # keep right where traffic comes the other way
COST=dict(primary=1,primary_link=1,secondary=1,secondary_link=1,tertiary=1,tertiary_link=1,residential=1,unclassified=1,living_street=1.1,pedestrian=1.25,service=2.5)   # no expressways, steps or footpaths
SHUT=[(1530,-353),(1546,-347),(1562,-407),(1808,-224),(1829,-162),(1802,-211),(1819,-200),(-3490,-4375)]   # passages under arches, which are walls in the game
out=collections.defaultdict(list); lines=[]; ways=[]; use=collections.Counter()
class Read(osmium.SimpleHandler):
    def way(s,w):
        t=w.tags; k=t.get('highway')
        if k not in COST or t.get('tunnel')=='yes' or t.get('area')=='yes' or t.get('access') in('no','private') or t.get('service') in('parking_aisle','driveway'): return
        try: P=[(n.ref,n.lon,n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if not(2.04<P[0][1]<2.24 and 41.31<P[0][2]<41.475): return
        one=t.get('oneway'); one=-1 if one=='-1' else 1 if one=='yes' or t.get('junction')=='roundabout' else 0
        if one<0: P=P[::-1]
        ways.append(([p[0] for p in P],[p[1:] for p in P],abs(one),COST[k],t.get('name') or k,0 if one else SIDE.get(k.split('_link')[0],0))); use.update(p[0] for p in P); use.update((P[0][0],P[-1][0]))
Read().apply_file(sys.argv[1],locations=True)
side=[]
for ids,ll,one,cost,name,keep in ways:   # split where streets meet
    xy=[tuple(map(float,p)) for p in frame.many(np.array([p[0] for p in ll]),np.array([p[1] for p in ll]))]; a=0
    for i in range(1,len(ids)):
        if use[ids[i]]<2 and i<len(ids)-1: continue
        P=xy[a:i+1]; L=sum(math.dist(*q) for q in zip(P,P[1:])); n=len(lines); u,v=ids[a],ids[i]; a=i
        if any(off(s,p,q)<4 for s in SHUT for p,q in zip(P,P[1:])): continue
        lines.append((u,v,one,P,L,name)); side.append(keep); out[u].append((v,L*cost,n,1))
        if not one: out[v].append((u,L*cost,n,-1))
back=collections.defaultdict(list)
for a,l in out.items():
    for b,*_ in l: back[b].append(a)
def reach(s,g):
    seen={s}; q=[s]
    while q:
        for n in g(q.pop()):
            if n not in seen: seen.add(n); q.append(n)
    return seen
where={u:P[0] for u,_,_,P,*_ in lines}; hub=min((k for k in where if len(out[k])>2),key=lambda k:math.hypot(*where[k])); core=reach(hub,lambda n:[e[0] for e in out[n]])&reach(hub,lambda n:back[n])   # from everywhere to everywhere
print(len(lines),'stretches,',len(core),'of',len(out),'corners joined both ways')
def snap(x,z):
    best=(1e9,)
    for n,(a,b,_,P,L,name) in enumerate(lines):
        if a not in core or b not in core or L<8 or name=='service': continue
        s=0
        for p,q in zip(P,P[1:]):
            l=math.dist(p,q)
            if l<.1: continue
            t=max(0,min(1,((x-p[0])*(q[0]-p[0])+(z-p[1])*(q[1]-p[1]))/l/l)); c=(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t); d=math.dist(c,(x,z))
            if d<best[0]: best=(d,n,s+l*t,c)
            s+=l
    return best
def cut(P,a,b):   # the stretch from a to b metres along
    o=[]; s=0
    for p,q in zip(P,P[1:]):
        l=math.dist(p,q)
        if l>0 and s+l>a and s<b:
            u=max(0,(a-s)/l); v=min(1,(b-s)/l)
            if not o: o.append((p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u))
            o.append((p[0]+(q[0]-p[0])*v,p[1]+(q[1]-p[1])*v))
        s+=l
    return o
def right(P,d):   # the line moved d metres to the right of its direction
    if not d or len(P)<2: return P
    N=[]
    for i in range(len(P)):
        a=P[max(0,i-1)]; b=P[min(len(P)-1,i+1)]; l=math.dist(a,b) or 1; N.append((P[i][0]-(b[1]-a[1])/l*d,P[i][1]+(b[0]-a[0])/l*d))
    return N
def route(A,B,back=None):   # back: the way we came, which costs a turn to take again
    (_,na,sa,ca),(_,nb,sb,cb)=A,B; a,b,one,P,L,_=lines[na]; a2,b2,one2,P2,L2,_=lines[nb]
    if na==nb and (sb>=sa or not one): r=cut(P,min(sa,sb),max(sa,sb)); return right(r if sb>=sa else r[::-1],side[na]),1 if sb>=sa else -1
    turn=lambda w: 160 if back==(na,-w) else 0
    start=[(L-sa+turn(1),b,right(cut(P,sa,L),side[na]))]+([] if one else [(sa+turn(-1),a,right(cut(P,0,sa)[::-1],side[na]))]); end={a2:(sb,right(cut(P2,0,sb),side[nb]),1)}
    if not one2: end[b2]=(L2-sb,right(cut(P2,sb,L2)[::-1],side[nb]),-1)
    q=[]; far={}; came={}
    for d,n,r in start:
        if d<far.get(n,1e9): far[n]=d; came[n]=(None,r); heapq.heappush(q,(d,n))
    goal=(1e9,None)
    while q:
        d,n=heapq.heappop(q)
        if d>goal[0]: break
        if d>far[n]: continue
        if n in end and d+end[n][0]<goal[0]: goal=(d+end[n][0],n)
        for m,c,k,way in out[n]:
            if d+c<far.get(m,1e9): far[m]=d+c; came[m]=(n,(k,way)); heapq.heappush(q,(d+c,m))
    n=goal[1]; way=end[n][2]; parts=[end[n][1]]
    while True:
        prev,r=came[n]
        if prev is None: parts.append(r); break
        P=lines[r[0]][3]; parts.append(right(P if r[1]>0 else P[::-1],side[r[0]])); n=prev
    o=[]
    for p in reversed(parts): o+=[c for c in p if not o or math.dist(c,o[-1])>.5]
    return o,way
def thin(P,e=1):
    if len(P)<3: return P
    (ax,az),(bx,bz)=P[0],P[-1]; l=math.hypot(bx-ax,bz-az) or 1
    d=[abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/l if l>1 else math.dist((x,z),(ax,az)) for x,z in P[1:-1]]; m=max(range(len(d)),key=d.__getitem__)
    return [P[0],P[-1]] if d[m]<e else thin(P[:m+2],e)[:-1]+thin(P[m+1:],e)
res=[]
for id,name,about,stops in TOURS:
    S=[snap(x,z) for _,x,z,_ in stops]; legs=[]; L=0; back=None
    for A,B in zip(S,S[1:]):
        r,way=route(A,B,back); back=(B[1],way); L+=sum(math.dist(*q) for q in zip(r,r[1:])); legs.append([round(v) for p in thin(r) for v in p])
    print(f'{name}: {L/1000:.1f} km;',', '.join(f'{s[0]} {A[0]:.0f} m off on {lines[A[1]][5]}' for s,A in zip(stops,S)))
    res.append(dict(id=id,name=name,about=about,km=round(L/1000,1),stops=[[s[0],round(A[3][0]),round(A[3][1]),s[3],s[1],s[2]] for s,A in zip(stops,S)],legs=legs))
Path('public/world/tours.json').write_text(json.dumps(res,separators=(',',':'),ensure_ascii=False)+'\n')
