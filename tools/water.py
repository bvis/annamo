"""Where the water is, and which of it jumps.

python tools/fetch_overture.py overture 2.10 41.33 2.26 41.48 water
python tools/water.py overture/water.json fountains.json [--write]

fountains.json is the city's own list, "Fonts ornamentals" of Open Data BCN (CC BY 4.0), as its data API gives it:
https://opendata-ajuntament.barcelona.cat/data/api/3/action/datastore_search?resource_id=e395404f-371f-4908-bea1-a5383f6eebc5&limit=1000
Swimming pools come from OpenStreetMap through Overture Maps (ODbL).

Writes public/world/water.json: for each tile the kind of every pond in the order of the tile's file (0 pond, 1 fountain, 2 swimming pool, 3 the sea in the
harbor),
its jets and its bowls. And public/world/shore.png, 8 m a dot: red the way to the shore, green where waves break on sand, blue how open the
sea is. Where a fountain stands is the city's; how many jets it has, how high they go and the bowls without an outline are estimates.
With --write, lawns that the map lays right across a pond are cut out round it, in the tiles; running that again changes nothing.
Run it again whenever ponds, beaches or heights change."""
import glob,json,math,re,sys
from pathlib import Path
import cv2,numpy as np,shapely
from shapely.geometry import Point,Polygon,box
from shapely.ops import unary_union
import frame
W=Path('public/world'); T=frame.TILE; SEA=.3; LIFT=.17
pts=lambda r,o:np.cumsum(np.array(r,float).reshape(-1,2),0)/10+o
org=lambda k:np.array([int(v)*T for v in k.split('_')],float)
poly=lambda p,o:shapely.make_valid(Polygon(pts(p[0],o),[pts(r,o) for r in p[1:] if len(r)>5])) if p and len(p[0])>5 else Polygon()
tiles={}
for f in W.glob('*_*.json'):
    if re.fullmatch(r'-?\d+_-?\d+',f.stem): tiles.update(json.loads(f.read_text()))
ponds=[(k,i,poly(p,org(k)),y/10) for k,t in tiles.items() for i,(p,y) in enumerate(t.get('pond',[]))]

# ---- kinds
rows=json.load(open(sys.argv[1]))['rows']
pools=[frame.geom(r) for r in rows if r.get('class')=='swimming_pool' and 'Polygon' in r['geometry']['type']]
tree=shapely.STRtree(pools); kind={}
for k,i,g,y in ponds: kind[k,i]=2 if any(pools[j].intersection(g).area>.4*g.area for j in tree.query(g)) else 0
# the harbor and the mouths of the rivers: what hangs together with the open sea, under bridges too
open_sea=unary_union([frame.geom(r).buffer(0) for r in rows if r.get('subtype') in('ocean','physical') and 'Polygon' in r['geometry']['type']])
left=[(k,i,g) for k,i,g,y in ponds if y<10 and g.area>400 and kind[k,i]!=2]; found=[open_sea]
while found:
    edge=unary_union(found).buffer(45); shapely.prepare(edge); found=[g for k,i,g in left if edge.intersects(g)]
    for k,i,g in left:
        if edge.intersects(g): kind[k,i]=3
    left=[q for q in left if kind[q[0],q[1]]!=3]
if '--write' in sys.argv:
    def rings(p,o):
        out=[]
        for r in(p.exterior,*p.interiors):
            a=np.rint((np.array(r.coords)[:-1]-o)*10).astype(int); a=a[np.any(a!=np.roll(a,1,0),1)]
            if len(a)>2: out.append(np.diff(a,axis=0,prepend=[[0,0]]).ravel().tolist())
        return out
    n=0
    for f in W.glob('*_*.json'):
        if not re.fullmatch(r'-?\d+_-?\d+',f.stem): continue
        d=json.loads(f.read_text()); was=n
        for k,t in d.items():
            wet=unary_union([g for q,i,g,y in ponds if q==k and kind[k,i]!=3]); o=org(k); new=[]
            for c,p in t.get('green',[]):
                g=poly(p,o)
                if wet.is_empty or g.intersection(wet).area<1.5: new.append([c,p]); continue
                n+=1; new+=[[c,r] for q in shapely.get_parts(g.difference(wet)) if q.geom_type=='Polygon' and q.area>1 and (r:=rings(q,o))]
            if 'green' in t: t['green']=new
        if n>was: f.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))); tiles.update(d)
    print(n,'lawns cut')

city=[(r['NOM'].strip(),*frame.ll(float(r['LONGITUD']),float(r['LATITUD']))) for r in json.load(open(sys.argv[2]))['result']['records'] if r['LATITUD']]
STILL=re.compile(r'estany|llac|bassa|l[àa]mina|piscin|canal|aig[uü]amoll|refugi|refre?sc|refesc|abeurador|pou ',re.I); JUMPS=re.compile(r'eix m|brollador|font sobre|gu[èe]iser|neptú',re.I)
# a basin cut by the edge of a tile is one again
whole=[(g,[(k,i)]) for k,i,g,y in ponds if kind[k,i]!=3]
def join():
    t=shapely.STRtree([g for g,_ in whole]); seen=set()
    for a,(g,ids) in enumerate(whole):
        if a in seen: continue
        todo=[a]; mine=[]
        while todo:
            b=todo.pop()
            if b in seen: continue
            seen.add(b); mine.append(b); todo+=[c for c in t.query(whole[b][0].buffer(.12)) if c not in seen and whole[c][0].distance(whole[b][0])<.1]
        yield unary_union([whole[b][0].buffer(.06) for b in mine]),[i for b in mine for i in whole[b][1]]
basins=list(join()); index=shapely.STRtree([g for g,_ in basins]); jets={}; bowls={}; taken=set(); lost=[]
key=lambda x,z:f'{math.floor(x/T)}_{math.floor(z/T)}'
def jet(x,z,h,dx=0,dz=0,tone=0):
    """Rises h metres over the water and comes down (dx, dz) further on. tone 1 is the Magic Fountain, which changes."""
    k=key(x,z); o=org(k); jets.setdefault(k,[]).append([round((x-o[0])*10),round((z-o[1])*10),round(h*10),round(dx*10),round(dz*10),tone])
def spouts(g,name):
    g=max(shapely.get_parts(g),key=lambda q:q.area); A=g.area; c=g.centroid; inner=g.buffer(-.5)
    if inner.is_empty: return
    if not inner.contains(c): c=inner.representative_point()
    q=np.array(g.minimum_rotated_rectangle.exterior.coords); a,b=q[1]-q[0],q[2]-q[1]
    if np.hypot(*a)<np.hypot(*b): a,b=b,a
    L,B=np.hypot(*a),np.hypot(*b); u=a/L; v=b/B
    if 'Màgica' in name:
        for n,r,h,lean in((1,0,15,0),(6,2.6,11,.3),(16,7,6.5,-2.4),(24,12.5,3.6,3.4),(36,19,2.4,-3.6)):
            for i in range(n):
                t=i/n*2*math.pi; d=np.array([math.cos(t),math.sin(t)]); p=np.array([c.x,c.y])+d*r
                if inner.contains(Point(p)) and inner.contains(Point(p+d*lean)): jet(*p,h,*(d*lean),1)
        return
    low=bool(re.search('cascad',name,re.I))
    if B/L>.55:
        R=B/2; h=.7 if low else min(6,.9+.42*R)
        jet(c.x,c.y,h*(1.25 if R>5 else 1))
        if R>1.7:
            n=int(min(24,max(6,round(2*math.pi*R/2)))); n-=n%2
            for i in range(n):
                t=i/n*2*math.pi; d=np.array([math.cos(t),math.sin(t)]); r=.78*R
                p=np.array([c.x,c.y])+d*r; e=-d*r*.55
                if inner.contains(Point(p)) and inner.contains(Point(p+e)): jet(*p,h*.45,*e)
    else:
        n=int(min(16,max(2,round(L/(2.6 if L<30 else L/14))))); h=.5 if low else min(2.4,.8+.16*B)
        for i in range(n):
            p=np.array([c.x,c.y])+u*((i+.5)/n-.5)*(L-1.2)
            if inner.contains(Point(p)): jet(*p,h*(1.3 if i%2 else 1))
raised=[(k,poly(p,org(k))) for k,t in tiles.items() for p in t.get('raised',[])]; paved=shapely.STRtree([g for _,g in raised])
green=shapely.STRtree(gg:=[poly(p,org(k)) for k,t in tiles.items() for _,p in t.get('green',[])])
houses=shapely.STRtree(hh:=[poly(u[6],org(k)) for k,t in tiles.items() for u in t.get('units',[])])
things=shapely.STRtree(tt:=[Point(r[0]/10+org(k)[0],r[1]/10+org(k)[1]) for k,t in tiles.items() for l in(t.get('trees',[]),t.get('lamps',[]),*t.get('things',{}).values()) for r in l])
for name,x,z in city:
    p=Point(x,z); near=sorted((basins[i][0].distance(p),i) for i in index.query(p.buffer(6))); near=[n for n in near if n[0]<6]
    dry=STILL.search(name) and not JUMPS.search(name)
    if near:
        i=near[0][1]
        if i in taken: continue
        taken.add(i); g,ids=basins[i]
        for q in ids: kind[q]=0 if dry else 1
        if not dry: spouts(g,name)
        continue
    # No basin on the map. A bowl goes where there is open pavement or lawn for it.
    if dry or key(x,z) not in tiles: lost.append(name); continue
    for r in(2.2,1.5,1.):
        ring=p.buffer(r+.5); on=any(raised[i][1].contains(ring) for i in paved.query(ring)) or any(gg[i].contains(ring) for i in green.query(ring))
        if on and not any(hh[i].intersects(ring) for i in houses.query(ring)) and not any(tt[i].within(ring) for i in things.query(ring)): break
    else: lost.append(name); continue
    k=key(x,z); o=org(k); bowls.setdefault(k,[]).append([round((x-o[0])*10),round((z-o[1])*10),round(r*10)]); jet(x,z,.7+.5*r)
    if r>1.4:
        for i in range(6): t=i/6*2*math.pi; jet(x+math.cos(t)*r*.72,z+math.sin(t)*r*.72,.5,-math.cos(t)*r*.42,-math.sin(t)*r*.42)
out={}
for k in sorted(tiles):
    n=len(tiles[k].get('pond',[])); e={}
    if n: e['k']=[kind[k,i] for i in range(n)]
    if k in jets: e['j']=jets[k]
    if k in bowls: e['b']=bowls[k]
    if e: out[k]=e
(W/'water.json').write_text(json.dumps(out,separators=(',',':')))
print(len(city),'fountains in the list,',len(taken),'in a basin,',sum(map(len,bowls.values())),'bowls,',len(lost),'left out,',sum(map(len,jets.values())),'jets; pools',sum(v==2 for v in kind.values()))

# ---- the shore
# from the north end of the coast to all the sea that reaches the built tiles, in steps of 16 m; the game reads the rectangle from water.json
keys=np.array([org(k) for k in tiles]); ground=box(*keys.min(0),*(keys.max(0)+T))
wet=unary_union([frame.geom(r).buffer(0).intersection(ground) for r in rows if r.get('subtype') in('ocean','physical') and 'Polygon' in r['geometry']['type']])
x0,z0,x1,z1=(0,-5600,7168,4640) if wet.is_empty else (min(0,wet.bounds[0]-200),-5600,max(7168,wet.bounds[2]+200),max(4640,wet.bounds[3]+200))
X0,Z0,X1,Z1,S=math.floor(x0/16)*16,z0,math.ceil(x1/16)*16,math.ceil((z1+5600)/16)*16-5600,4
out['shore']=[X0,Z0,X1,Z1]; (W/'water.json').write_text(json.dumps(out,separators=(',',':')))
w,h=(X1-X0)//S,(Z1-Z0)//S; land=np.ones((h,w),np.uint8); px=lambda g:[np.rint((np.array(r.coords)-(X0,Z0))/S-.5).astype(np.int32) for r in(g.exterior,*g.interiors)]
def fill(im,g,v):
    for p in shapely.get_parts(g):
        if p.geom_type=='Polygon' and p.area>1: m=np.zeros_like(im); cv2.fillPoly(m,px(p),1); im[m>0]=v
for r in rows:
    if r.get('subtype') in('ocean','physical') and 'Polygon' in r['geometry']['type']: fill(land,frame.geom(r),0)
sand=np.zeros_like(land)
for k,t in tiles.items():
    o=org(k); i,j=(o-(X0,Z0))/S; n=T//S; i,j=int(i),int(j)
    if i<0 or j<0 or i+n>w or j+n>h: continue
    if t.get('floor') is not None:
        m=np.zeros_like(land)
        for p in t['floor']: cv2.fillPoly(m,px(g) if (g:=poly(p,o)).geom_type=='Polygon' else [q for s in shapely.get_parts(g) if s.geom_type=='Polygon' for q in px(s)],1)
        land[j:j+n,i:i+n]=m[j:j+n,i:i+n]
    else: land[j:j+n,i:i+n]=1
for k,i,g,y in ponds:   # a pond in a park is no sea
    if kind[k,i]!=3: fill(land,g,1)
D=json.loads((W/'heights.json').read_text()); G=np.cumsum(np.array(D['d'],float).reshape(D['nz'],D['nx']),1); first=np.cumsum(G[:,0]); G=(G-G[:,:1]+first[:,None])/10
xs=((np.arange(w)+.5)*S+X0)/16-D['x0']; zs=((np.arange(h)+.5)*S+Z0)/16-D['z0']; mx,mz=np.meshgrid(xs,zs); H=cv2.remap(G.astype(np.float32),mx.astype(np.float32),mz.astype(np.float32),cv2.INTER_LINEAR)
for k,t in tiles.items():
    for c,p in t.get('green',[]):
        if c=='beach': fill(sand,poly(p,org(k)).buffer(3),1)
land[(sand>0)&(H+LIFT<SEA)]=0   # sand that lies under the sea
for d in D.get('dry',[]): fill(land,Polygon(np.array(d,float).reshape(-1,2)),1)
sea=cv2.distanceTransform(1-land,cv2.DIST_L2,5)*S-S/2; inland=cv2.distanceTransform(land,cv2.DIST_L2,5)*S-S/2; way=np.where(land>0,-inland,sea)
beach=cv2.distanceTransform(1-((sand>0)&(land>0)).astype(np.uint8),cv2.DIST_L2,5)*S-S/2
surf=np.clip(1-(beach-np.maximum(sea,0)-4)/22,0,1)
# how open: the share of the directions from east to south-west that reach 900 m without land
q=cv2.resize(land,(w//4,h//4),interpolation=cv2.INTER_AREA).astype(bool); free=np.zeros(q.shape,np.float32); A=np.linspace(-.35,2.2,9)
for a in A:
    ok=~q
    for r in range(1,57): M=np.float32([[1,0,-math.cos(a)*r],[0,1,-math.sin(a)*r]]); ok&=cv2.warpAffine(q.astype(np.uint8),M,(q.shape[1],q.shape[0]),flags=cv2.INTER_NEAREST)==0
    free+=ok
wide=cv2.GaussianBlur(cv2.resize(np.clip(free/len(A)*1.5-.1,0,1),(w,h)),(0,0),12); wide=np.maximum(wide,.1); surf*=np.clip(wide*1.6,0,1)
im=np.stack([np.clip(wide*255,0,255),np.clip(surf*255,0,255),np.clip(30+way*2,0,255)],2); im=cv2.resize(im,(w//2,h//2),interpolation=cv2.INTER_AREA)
cv2.imwrite(str(W/'shore.png'),np.rint(im).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9]); print('shore',im.shape,(W/'shore.png').stat().st_size>>10,'KB; rect',X0,Z0,X1,Z1); print('left out:',lost)
