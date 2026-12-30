"""Puts the trams on their real tracks and finds their platforms.

python tools/world/build_transit.py tracks Barcelona.osm.pbf     after its part `trams`; safe to run again

1. The route shapes of the timetable cut corners and run through platforms. Every path follows the rails of OpenStreetMap instead.
2. The municipal map holds platforms and their canopies as buildings, so they stood there as houses. They leave the tiles, and
   public/world/platforms.json keeps their true outlines: [stop, outline in dm, canopies [x, z, yaw, length, depth]], +z of a canopy
   faces the track. The long strips by the Gran Via are its noise barriers and stay.
"""
import collections,glob,json,math,sys
from pathlib import Path
import numpy as np,osmium,shapely
from shapely.geometry import LineString,Point,Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
import frame
from rails import follower,refit
from skyline import refresh
W=Path('public/world'); T=400
put=lambda p,d:Path(p).write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False))
tram=json.loads((W/'tram.json').read_text())
paths=[np.cumsum(np.array(p,float).reshape(-1,2),0)/10 for p in tram['paths']]
# ---- 1. rails
segs=[]
class Rails(osmium.SimpleHandler):
    def way(s,w):
        if w.tags.get('railway')!='tram' or w.tags.get('service') in('yard','siding','spur','crossover'): return
        p=[(n.lon,n.lat) for n in w.nodes if n.location.valid()]
        if len(p)<2: return
        q=frame.many(np.array([a for a,_ in p]),np.array([b for _,b in p])); one=w.tags.get('oneway')=='yes' or w.tags.get('railway:preferred_direction')=='forward'
        for a,b in zip(q,q[1:]):
            if np.hypot(*(b-a))>.05: segs.append((a,b,one))
if sys.argv[1].endswith('.pbf'):   # only the ways with rails need their nodes looked up
    keep=osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('railway')); h=Rails()
    for w in keep: h.way(w)
print(len(segs),'pieces of rail',flush=True)
follow=follower(segs)
new=[]; off=[]
for p in paths:
    q,o,n,on=follow(p); new.append(n); d=np.hypot(*(o-q).T); off.append((round(on,2),round(float(np.median(d)),2),round(float(d.max()),1)))
print('paths: share on rails, median and largest move'); print(*off)
if '--dry' not in sys.argv:
    done=[]
    for row in tram['patterns']:
        i=row[2]; row[3]=refit(row[3],paths[i],new[i])
    tram['paths']=[[int(v) for v in np.diff(np.round(n*10).astype(int),axis=0,prepend=0).ravel()] for n in new]
line=[LineString(n) for n in new]; tracks=shapely.MultiLineString(line); near_tracks=unary_union([l.simplify(.3).buffer(9.8,quad_segs=3) for l in line]); shapely.prepare(near_tracks); print('rails done',flush=True)
# ---- 2. platforms
stops=collections.defaultdict(list)
for op,ln,i,o,names in tram['patterns']:
    for d,n in zip(o,names): stops[n].append(line[i].interpolate(d))
old=json.loads((W/'platforms.json').read_text()) if (W/'platforms.json').exists() else []
def dims(g):
    c=np.array(g.minimum_rotated_rectangle.exterior.coords); e=[c[1]-c[0],c[2]-c[1]]; e.sort(key=lambda v:np.hypot(*v)); return np.hypot(*e[0]),np.hypot(*e[1]),e[1]/np.hypot(*e[1])
group=collections.defaultdict(list); touched=set()
def close(f):   # a file holds four tiles; only those by the tracks are opened
    i,j=map(int,Path(f).stem.split('_')); return near_tracks.intersects(shapely.box(i*2*T,j*2*T,(i*2+2)*T,(j*2+2)*T))
for f in filter(close,sorted(glob.glob(str(W/'[-0-9]*_*.json')))):
    d=json.loads(Path(f).read_text()); before=len(touched)
    for k,t in d.items():
        o=np.array([int(v)*T for v in k.split('_')],float); keep=[]
        for u in t.get('units',[]):
            r=np.cumsum(np.array(u[6][0],float).reshape(-1,2),0)/10+o; take=False
            if len(r)>2 and u[2]<20_000_000:
                g=Polygon(r)
                if u[1]<20 and near_tracks.intersects(g) and (g:=shapely.make_valid(g)).distance(tracks)<9:
                    far=g.distance(tracks)
                    wide,long,_=dims(g); n,near=min(((n,min(q.distance(g) for q in qs)) for n,qs in stops.items()),key=lambda x:x[1])
                    strip=long>15 and long/wide>3.4 or 4.5<long<5.4 and wide<2.7   # platforms and canopies; the short ones are at Glòries
                    take=strip and near<75 and long<100 and wide<6.2 and (u[1]==1 and (far<6 or near<10) or wide<4.1 and far<3 and near<40)
            if take: group[n,u[2]].append((g,u[0])); touched.add(k)
            else: keep.append(u)
        if 'units' in t: t['units']=keep
    if len(touched)>before and '--dry' not in sys.argv: put(f,d)
out=[]; rail=unary_union([l.buffer(1.4) for l in line])
for (n,b),us in sorted(group.items(),key=lambda r:str(r[0])):
    high=[g for g,h in us if 65<h<100 and dims(g)[0]<3]; roof=high or [g for g,h in us if 14<dims(g)[1]<17.5 and dims(g)[0]<2.7 or dims(g)[1]<6]
    whole=unary_union([g.buffer(.15,join_style=2) for g,_ in us]).buffer(-.15,join_style=2)
    for p in getattr(whole,'geoms',[whole]):
        if p.area<8 or p.intersection(rail).area>.5*p.area: continue   # a leftover on the rails themselves
        p=max(getattr(p.difference(rail),'geoms',[p.difference(rail)]),key=lambda g:g.area)
        wide,long,ax=dims(p); mine=[g for g in roof if g.intersects(p)]; sheds=[]
        def shed(c,ax,l,w):
            t=tracks.interpolate(tracks.project(c)); z=np.array([-ax[1],ax[0]])
            if z@np.array([t.x-c.x,t.y-c.y])<0: z=-z
            if t.distance(c)>9: return   # no track there
            sheds.append([round(c.x,2),round(c.y,2),round(math.atan2(z[0],z[1]),4),round(l,1),round(w,1)])
        for g in mine: w,l,a=dims(g); shed(g.centroid,a,l,w)
        if not mine and long>30:
            # across the platform from the track, by the stop but a canopy's length from the ends
            s=min(stops[n],key=lambda q:q.distance(p)); best=None   # some lines end at the stop, so each one near is tried
            for step,l in((a,l) for a in range(0,45,3) for l in line if l.distance(s)<8):
                at=l.project(s)
                for e in(at-step,at+step):
                    if not 1<e<l.length-1: continue
                    g0,g1,q=l.interpolate(e-1),l.interpolate(e+1),l.interpolate(e); v=np.array([g1.x-g0.x,g1.y-g0.y]); v/=max(np.hypot(*v),1e-6); nn=np.array([-v[1],v[0]]); q=np.array([q.x,q.y])
                    cut=p.intersection(LineString([q-9*nn,q+9*nn])); cut=max(getattr(cut,'geoms',[cut]),key=lambda g:g.length)
                    if cut.length<1.8: continue
                    c=np.array(cut.centroid.coords[0]); room=sum(p.buffer(.4).contains(Point(c+v*o)) for o in(-8,-4,4,8))
                    if best is None or room>best[0]: best=(room,c,v)
                if best and best[0]==4: break
            if best: shed(Point(best[1]),best[2],16.2,2.4)
        ring=np.round(np.array(p.simplify(.12).exterior.coords)[:-1]*10).astype(int); out.append([n,[int(v) for v in np.diff(ring,axis=0,prepend=0).ravel()] if long>18 else [],sheds])
        print(f'{n:26}{b:9} {wide:5.1f} x {long:5.1f}  canopies {len(sheds)}{"" if mine else " (placed)"}  overlap with trams {p.intersection(tracks.buffer(1.32)).area:6.1f}')
# stops the map does not draw: a short platform on the right of the track, or on its left, where neither houses nor roads are
have=[Point(c[0],c[1]) for _,_,cs in out+old for c in cs]; spots=[]
for op,ln,i,o,names in tram['patterns']:
    for d,n in zip(o,names):
        q=line[i].interpolate(d); a,b=line[i].interpolate(max(0,d-8)),line[i].interpolate(d+8); v=np.array([b.x-a.x,b.y-a.y]); v/=max(np.hypot(*v),1e-6)
        if any(q.distance(h)<45 for h in have) or any(m==n and q.distance(Point(x))<2.5 for m,x,_ in spots): continue
        spots.append((n,(q.x,q.y),v))
zone=unary_union([Point(x).buffer(40) for _,x,_ in spots]); solid=[]
for f in filter(close,sorted(glob.glob(str(W/'[-0-9]*_*.json')))):
    for k,t in json.loads(Path(f).read_text()).items():
        o=np.array([int(v)*T for v in k.split('_')],float)
        if not zone.intersects(shapely.box(*o,*(o+T))): continue
        for u in t.get('units',[]):
            r=np.cumsum(np.array(u[6][0],float).reshape(-1,2),0)/10+o
            if len(r)>2 and zone.intersects(g:=shapely.make_valid(Polygon(r))): solid.append(g)
        for e in t.get('edges',[]):
            r=np.cumsum(np.array(e[5],float).reshape(-1,2),0)/10+o
            if len(r)>1 and zone.intersects(g:=LineString(r)): solid.append(g.buffer(e[3]/20,cap_style=2))
for _,r,_ in out+old:
    if r: solid.append(Polygon(np.cumsum(np.array(r,float).reshape(-1,2),0)/10))
free=STRtree(solid); added=0; placed=[]
for n,x,v in spots:
    for side in(1,-1):
        z=np.array([-v[1],v[0]])*side; c=np.array(x)+z*2.75; R=Polygon([c+v*a+z*b for a,b in((-15,-1.3),(15,-1.3),(15,1.3),(-15,1.3))])
        if R.intersection(rail).area>1 or len(free.query(R,predicate='intersects')) or any(R.intersects(g) for g in placed): continue
        placed.append(R); ring=np.round(np.array(R.exterior.coords)[:-1]*10).astype(int); added+=1
        out.append([n,[int(v) for v in np.diff(ring,axis=0,prepend=0).ravel()],[[round(c[0],2),round(c[1],2),round(math.atan2(-z[0],-z[1]),4),16.2,2.4]]]); break
print(added,'of',len(spots),'undrawn stops got a platform of their own')
print(len(out),'platforms from',sum(map(len,group.values())),'volumes in',len(touched),'tiles')
if '--dry' not in sys.argv:
    put(W/'tram.json',tram)
    if out: put(W/'platforms.json',old+out)
    refresh(W,touched)
