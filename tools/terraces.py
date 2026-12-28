"""Sets the café terraces where the city has allowed them, and the street kiosks. Usage: python tools/terraces.py WORK [--write]
Terraces  Open Data BCN, terrasses-comercos-vigents (CC BY 4.0): address, place and number of tables of every permit. The permit stands at the door
          of the café; its tables take the nearest free pavement, in rows along the house, clear of doors, lanes, bike lanes, crossings, trees and what
          else stands there. In a narrow street without a kerb they keep to the side, so that the middle stays open, and no terrace lies across a
          roadway from its door, except on a rambla or
          another strip of pavement wide enough for one. No table stands on a narrow strip with a roadway on both sides. A row of `things.table` is [x, z, turn, which terrace, parasol]. Towns outside Barcelona keep the tables they had.
Kiosks    data/kiosks.json: press kiosks that go by a name in Overture Maps, and those of the Rambla, where the municipal map draws them.
Walks     The long islands of pavement between two roadways, the ramblas: `walks` holds loops down their middle, [half the width, ring], for those
          who stroll there. Tables and kiosks keep to the sides.
          A row of `things.kiosk` is [x, z, turn, kind], turned like a bench; kind 0 press, 1 flowers.
May be run again: it lays everything anew. Afterwards run tools/clear_lanes.py --write and tools/build_lamps.py. WORK keeps the download."""
import collections as C,glob,json,math,os,subprocess,sys,urllib.request
from concurrent.futures import ProcessPoolExecutor
import cv2,numpy as np,shapely
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import frame
WORK=sys.argv[1]; WRITE='--write' in sys.argv; WORLD=os.path.join(HERE,'..','public','world',''); API='https://opendata-ajuntament.barcelona.cat/data/api/3/action/'
T=400; M=40; R=4; N=(T+2*M)*R          # a tile, what is looked at round it, points a metre
STEP=(2.15,2.05); MOST=36; REACH=26    # from table to table, tables of one terrace at most, how far from the door
WALL,KERB,THING,LANE,BIKE=3.35,1.15,1.0,2.1,1.9
NARROW,SIDE_OF,SIDEWAY,BROAD=7,(1.0,2.4),3.0,4   # half the width of a narrow street, how far off the wall its tables stand, no kerb this near
FILES={f:json.load(open(f)) for f in glob.glob(WORLD+'[-0-9]*_*.json')}; W={k:t for d in FILES.values() for k,t in d.items()}; HOME={k:f for f,d in FILES.items() for k in d}
org=lambda k:np.array([int(v)*T for v in k.split('_')],float); run=lambda r:np.array(r,float).reshape(-1,2).cumsum(0)/10

AROUND=np.array([np.outer(f(np.arange(16)*math.pi/8),np.arange(1,7.5,.25)) for f in(np.cos,np.sin)])   # rays of 7 m, 16 ways

def permits():
    f=os.path.join(WORK,'terraces.json')
    if not os.path.exists(f):
        get=lambda u:json.load(urllib.request.urlopen(API+u,timeout=90))['result']; i=[r for r in get('package_show?id=terrasses-comercos-vigents')['resources'] if r.get('datastore_active')][0]['id']   # newest first
        os.makedirs(WORK,exist_ok=True); json.dump(get(f'datastore_search?resource_id={i}&limit=32000&sort=_id')['records'],open(f,'w'))
    P=C.defaultdict(int)
    for r in json.load(open(f)):
        n=int(float(r['TAULES'] or 0)) or round(int(float(r['CADIRES'] or 0))/4)
        if n: P[(float(r['LONGITUD']),float(r['LATITUD']))]+=n
    q=frame.many(np.array([p[0] for p in P]),np.array([p[1] for p in P])); return [(float(x),float(z),n) for (x,z),n in zip(q,P.values())]
def rails():
    js="import {readFileSync} from 'node:fs';import {tramNetwork} from './src/transit/tramNetwork.js';const {timetable}=tramNetwork(JSON.parse(readFileSync('public/world/tram.json')));console.log(JSON.stringify(timetable.paths.map(p=>p.flatMap(q=>[q[0],q[1]]))))"
    return [np.array(p).reshape(-1,2) for p in json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=os.path.join(HERE,'..')))]
METRO=json.load(open(WORLD+'metro.json')); PLATFORMS=json.load(open(WORLD+'platforms.json'))
RAILS=rails(); SIZE=dict(bench=.9,rack=1.8,bus=2.6,flag=1.6,fount=.7,basket=.3,signal=.3,bins=.9)

ISLES=[]; SIDE=4.3     # the middles of the ramblas, and how much of either side is for trees, tables and kiosks
def isles():
    pave=[]; house=[]
    for k,t in W.items():
        o=org(k)
        pave+=[shapely.make_valid(shapely.Polygon(run(r[0])+o,[run(h)+o for h in r[1:] if len(h)>5])) for r in t.get('raised',[]) if len(r[0])>5]
        house+=[shapely.make_valid(shapely.Polygon(run(u[6][0])+o)) for u in t.get('units',[]) if u[6] and len(u[6][0])>5]
    H=shapely.STRtree(house); out=[]
    alone=lambda p:450<p.area<40000 and not any(house[i].intersection(p).area>60 for i in H.query(p,predicate='intersects'))
    whole=shapely.get_parts(shapely.union_all(shapely.buffer(pave,.06))); fine=[p for p in whole if alone(p)]; F=shapely.STRtree(fine)
    # one that runs into a square at its end counts from the edge of a tile on
    for p in fine+[q for p in pave for r in shapely.get_parts(p) for q in shapely.get_parts(r) if q.geom_type=='Polygon' and q.area>1500 and alone(q) and not len(F.query(q.representative_point(),predicate='intersects'))]:
        for m in shapely.get_parts(shapely.Polygon(p.exterior).buffer(-SIDE,join_style=2).buffer(-.45).buffer(.45)):
            r=m.minimum_rotated_rectangle
            if m.is_empty or r.geom_type!='Polygon': continue
            c=np.array(r.exterior.coords); a,b=sorted((math.dist(c[0],c[1]),math.dist(c[1],c[2])))
            if b<45 or m.area/b>22: continue
            # in lengths that one can see the end of
            e=(c[1]-c[0]) if math.dist(c[0],c[1])>a+1e-6 else (c[2]-c[1]); e=e/np.hypot(*e); n=math.ceil(b/150); mid=c[:4].mean(0); nrm=np.array([-e[1],e[0]])
            for i in range(n):
                u,v=-b/2+b*i/n,-b/2+b*(i+1)/n; cut=shapely.Polygon([mid+e*u-nrm*99,mid+e*v-nrm*99,mid+e*v+nrm*99,mid+e*u+nrm*99])
                for q in shapely.get_parts(m.intersection(cut)):
                    q=q.simplify(.4) if q.geom_type=='Polygon' else q
                    if q.geom_type=='Polygon' and q.length>70 and len(q.exterior.coords)<40: out.append((q,2*q.area/q.length))
    return out

def fields(k):
    """How far it is from each point to a wall, to where the pavement ends, to the nearest thing, lane and bike lane."""
    o=org(k); img={n:Image.new('1',(N,N)) for n in('house','pave','soft','thing','lane','bike','isle','way')}; D={n:ImageDraw.Draw(i) for n,i in img.items()}
    px=lambda q,s:[tuple(v) for v in (np.asarray(q)+s+M)*R]
    def area(n,rings,s):
        q=[run(r) for r in rings if len(r)>5]
        if not q: return
        D[n].polygon(px(q[0],s),fill=1)
        for h in q[1:]: D[n].polygon(px(h,s),fill=0)
    def disc(p,r,s): (x,z),=px([p],s); D['thing'].ellipse((x-r*R,z-r*R,x+r*R,z+r*R),fill=1)
    def line(n,q,w,s): D[n].line(px(q,s),fill=1,width=max(1,round(w*R)))
    i,j=map(int,k.split('_')); near=[(f'{i+a}_{j+b}',np.array([a*T,b*T],float)) for a in(-1,0,1) for b in(-1,0,1) if f'{i+a}_{j+b}' in W]
    for m,s in near:
        for r in W[m].get('raised',[]): area('pave',r,s)
    for m,s in near:
        t=W[m]
        for u in t.get('units',[]): area('house',u[6],s)
        for g in t.get('green',[]): area('soft',g[1],s)
        for g in t.get('pond',[]): area('soft',g[0],s)
        for r in t.get('dogs',[]): area('soft',[r],s)
        for x,z,*_ in t.get('trees',[]): disc((x/10,z/10),.25,s)
        for x,z,*_ in t.get('lamps',[]): disc((x/10,z/10),.2,s)
        for x,z,q,*_ in t.get('signs',[]):
            if q in(1,5): disc((x/10,z/10),.1,s)
        for n,l in t.get('things',{}).items():
            for r in l:
                if n=='dock':
                    for v in np.arange(-r[4]*.36-.6,r[4]*.36+.1,.6): disc((r[0]/10+math.cos(r[2])*v-math.sin(r[2])*.8,r[1]/10+math.sin(r[2])*v+math.cos(r[2])*.8),1.1,s)
                elif n in SIZE: disc((r[0]/10,r[1]/10),SIZE[n],s)
        for n,w in(('posts',2),('seps',3)):
            for row in t.get(n,[]):
                for p in np.array(row[1:]).reshape(-1,w)[:,:2].cumsum(0)/10: disc(p,.1,s)
        for b in t.get('bars',[]): line('thing',run(b),4.5,s)
        for c in t.get('cycle',[]): line('bike',run(c),.3,s)
        for e in t.get('edges',[]):
            if len(e)>8 and e[8]: continue
            q=run(e[5]); q=q[np.r_[True,np.any(np.diff(q,axis=0),axis=1)]]
            if len(q)<2: continue
            g=shapely.LineString(q); off=[v/10 for v in e[6]]
            for v in off if e[2] else [w for v in off for w in(max(v,min(1.5,e[3]/40)),-max(v,min(1.5,e[3]/40)))]:
                l=g.offset_curve(v) if v else g
                for h in shapely.get_parts(l): 
                    if not h.is_empty: line('lane',shapely.get_coordinates(h),.3,s); line('way',shapely.get_coordinates(h),.6,s)
    away=lambda p:(p[0]<o[0]-M or p[0]>o[0]+T+M or p[1]<o[1]-M or p[1]>o[1]+T+M)
    for r in METRO:
        for a in((r[0],r[1]),*(((r[5],r[6]),) if len(r)>5 else ())):
            if not away(a): disc(np.array(a)-o,2.9,np.zeros(2))
    for p in RAILS:
        if not(p[:,0].max()<o[0]-M or p[:,0].min()>o[0]+T+M or p[:,1].max()<o[1]-M or p[:,1].min()>o[1]+T+M): line('lane',p-o,2.4,np.zeros(2))
    for _,ring,sheds in PLATFORMS:
        q=run(ring) if len(ring)>5 else None
        if q is not None and not all(away(p) for p in q): D['soft'].polygon(px(q-o,np.zeros(2)),fill=1)
    for q,_ in ISLES:
        b=q.bounds
        if not(b[2]<o[0]-M or b[0]>o[0]+T+M or b[3]<o[1]-M or b[1]>o[1]+T+M): D['isle'].polygon(px(np.array(q.exterior.coords)-o,np.zeros(2)),fill=1)
    A={n:np.array(v,bool) for n,v in img.items()}; far=lambda a:np.minimum(cv2.distanceTransform((~a).astype(np.uint8),cv2.DIST_L2,5)/R,40) if a.any() else np.full(a.shape,40,np.float32)
    # open ground that no disk of NARROW metres fits into, between the houses
    disk=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*NARROW*R+1,)*2); narrow=~A['house']&~cv2.morphologyEx((~A['house']).astype(np.uint8),cv2.MORPH_OPEN,disk).astype(bool)
    return A['house'],far(A['house']),far(~(A['pave']|A['house'])|A['soft']),far(A['thing']),far(A['lane']),far(A['bike']),far(A['isle']),narrow,A['way'],cv2.morphologyEx((A['pave']&~A['house']).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*BROAD*R+1,)*2)).astype(bool)

def lay(a):
    k,cafes,kiosks=a; house,wall,edge,thing,lane,bike,isle,narrow,way,broad=fields(k); o=org(k); G=lambda x,z:(np.clip(((np.asarray(z)-o[1]+M)*R).astype(int),0,N-1),np.clip(((np.asarray(x)-o[0]+M)*R).astype(int),0,N-1))
    stands=[]; taken=[]; tables=[]; stat=C.Counter()
    inside=lambda x,z:(x>=o[0]+1)&(x<o[0]+T-1)&(z>=o[1]+1)&(z<o[1]+T-1)
    # kiosks first: near the kerb, with their back to it
    for x,z,kind,most in kiosks:
        g=np.arange(-most,most+.1,.5); X,Z=(v.ravel()+c for v,c in zip(np.meshgrid(g,g),(x,z))); X,Z=np.round(X,1),np.round(Z,1); q=G(X,Z); ok=inside(X,Z)&(edge[q]>=1.75)&(wall[q]>=4)&(thing[q]>=1.75)&(lane[q]>=2.9)&(bike[q]>=2.6)&(isle[q]>=1.9)&(edge[q]<14)
        if stands: ok&=cKDTree([s[:2] for s in stands]).query(np.c_[X,Z])[0]>6
        d=np.hypot(X-x,Z-z); ok&=d<=most; cost=np.where(ok,d+1.6*np.maximum(0,edge[q]-2.2),1e9); i=int(cost.argmin())
        if cost[i]>1e8: stat['kiosks without room']+=1; continue
        x,z=float(X[i]),float(Z[i]); h=np.arange(-3,3.1,.5); a,b=(v.ravel() for v in np.meshgrid(h,h)); e=edge[G(x+a,z+b)]; gx,gz=float((a*e).sum()),float((b*e).sum())   # away from the kerb
        yaw=math.atan2(gx,gz) if math.hypot(gx,gz)>1e-3 else 0.; stands.append((x,z,-yaw,kind)); stat['kiosks']+=1
    for x,z,n,name in cafes:
        want=n; n=min(n,MOST); stat['tables allowed']+=want
        q=G([x],[z]); turn=0.
        # rows run along the nearest wall
        ys,xs=np.mgrid[-24:25,-24:25]; r,c=int(q[0][0]),int(q[1][0]); r_=np.clip(ys.ravel()+r,1,N-2); c_=np.clip(xs.ravel()+c,1,N-2); H=house.astype(np.int8); gx=H[r_,c_+1]-H[r_,c_-1]; gz=H[r_+1,c_]-H[r_-1,c_]
        if np.any(gx|gz): t4=np.arctan2(gz,gx)*4; turn=math.atan2(np.sin(t4).sum(),np.cos(t4).sum())/4
        ca,sa=math.cos(turn),math.sin(turn); I=np.arange(-13,14); u,v=(w.ravel() for w in np.meshgrid(I,I)); best=None
        for du,dv in((0,0),(.5,0),(0,.5),(.5,.5),(.25,.25),(.75,.25),(.25,.75),(.75,.75)):
            a,b=(u+du)*STEP[0],(v+dv)*STEP[1]; X,Z=np.round(x+a*ca-b*sa,1),np.round(z+a*sa+b*ca,1); d=np.hypot(X-x,Z-z); s=G(X,Z)
            side=narrow[s]&(edge[s]>SIDEWAY); ok=(d<=REACH)&inside(X,Z)&np.where(side,(wall[s]>=SIDE_OF[0])&(wall[s]<=SIDE_OF[1]),wall[s]>=WALL)&(edge[s]>=KERB)&(thing[s]>=THING)&(lane[s]>=LANE)&(bike[s]>=BIKE)&(isle[s]>=.9)
            if stands: ok&=cKDTree([s_[:2] for s_ in stands]).query(np.c_[X,Z])[0]>3.6
            if taken: ok&=cKDTree(taken).query(np.c_[X,Z])[0]>2.0
            for e in np.flatnonzero(ok):      # no house between the door and the table; the permit itself may lie a little inside
                f=np.linspace(0,1,int(d[e]*2)+2); w=house[G(X[e]+(x-X[e])*f,Z[e]+(z-Z[e])*f)]
                if w.any() and d[e]*(1-f[np.argmax(w)])>4: ok[e]=False
                if not(isle[s[0][e],s[1][e]]<=SIDE+1 or broad[s[0][e],s[1][e]] and wall[s[0][e],s[1][e]]>=6) and way[G(X[e]+(x-X[e])*f,Z[e]+(z-Z[e])*f)][d[e]*(1-f)>4].any(): ok[e]=False
            for e in np.flatnonzero(ok&~broad[s]):      # nor on a narrow strip with a roadway on either side of it
                hit=way[G(X[e]+AROUND[0],Z[e]+AROUND[1])].any(1)
                if (hit&np.roll(hit,len(hit)//2)).any(): ok[e]=False
            e=np.flatnonzero(ok); e=e[np.argsort(d[e],kind='stable')][:n]
            if len(e): 
                # close to the first table rather than round about the door
                f=e[0]; e=np.flatnonzero(ok); e=e[np.argsort(np.hypot(X[e]-X[f],Z[e]-Z[f])+.35*d[e],kind='stable')][:n]; cost=(len(e),-float(d[e].mean()))
                if best is None or cost>best[0]: best=(cost,[(float(X[i]),float(Z[i]),int(u[i]+v[i])%2) for i in e])
        if not best: stat['terraces without room']+=1; continue
        rnd=np.random.default_rng(name); shade=rnd.random()<.72; stat['terraces']+=1
        for X,Z,odd in best[1]: taken.append((X,Z)); tables.append([round((X-o[0])*10),round((Z-o[1])*10),round(float(turn+rnd.integers(4)*math.pi/2+rnd.normal()*.12)%6.283,2),name%997,int(shade and not odd)]); stat['tables']+=1
    return k,tables,[[round((x-o[0])*10),round((z-o[1])*10),round(a,2),kind] for x,z,a,kind in stands],stat

if __name__=='__main__':
    ISLES[:]=isles(); P=permits(); near=cKDTree([p[:2] for p in P]); K=json.load(open(os.path.join(HERE,'..','data','kiosks.json'))); jobs=C.defaultdict(lambda:([],[])); key=lambda x,z:f'{math.floor(x/T)}_{math.floor(z/T)}'
    for n,(x,z,m) in enumerate(sorted(P,key=lambda p:(p[2],p[0],p[1]))):
        if key(x,z) in W: jobs[key(x,z)][0].append((x,z,m,n+1))
    for x,z,kind,most in K['kiosks']:
        if key(x,z) in W: jobs[key(x,z)][1].append((x,z,kind,most))
    stat=C.Counter(); dirty=set()
    # what stood there by chance goes, wherever the city's list reaches
    for k,t in W.items():
        th=t.get('things',{}); l=th.get('table',[]); o=org(k); stat['tables before']+=len(l)
        if l: keep=[r for r,d in zip(l,near.query(np.array([r[:2] for r in l])/10+o)[0]) if d>400]; th['table']=keep; stat['tables of other towns']+=len(keep); len(keep)<len(l) and dirty.add(k)
        if [v for v in (th.pop('kiosk',None),t.pop('walks',None)) if v]: dirty.add(k)
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        for k,tables,stands,s in ex.map(lay,[(k,*v) for k,v in sorted(jobs.items())],chunksize=2):
            th=W[k].setdefault('things',{}); th['table']=th.get('table',[])+tables; stat+=s; dirty.add(k)
            if stands: th['kiosk']=stands
    for q,half in ISLES:
        c=q.representative_point(); k=key(c.x,c.y)
        if k in W: v=np.round((np.array(q.exterior.coords)[:-1]-org(k))*10).astype(int); W[k].setdefault('walks',[]).append([round(half*10),*np.diff(v,axis=0,prepend=[[0,0]]).ravel().tolist()]); dirty.add(k); stat['walks along ramblas']+=1
    for k in dirty:
        if (th:=W[k].get('things')) and not th.get('table'): th.pop('table',None)
    for a,n in stat.items(): print(f'{n:6} {a}')
    if WRITE:
        for f in {HOME[k] for k in dirty}: json.dump(FILES[f],open(f,'w'),ensure_ascii=False,separators=(',',':'))
        print('now run tools/clear_lanes.py --write and tools/build_lamps.py')
