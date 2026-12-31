"""Moves the eastern, western or southern edge of a world, so that a town past it can be built: the aerial photograph and the paper map grow, and city.json's `rect` with them.
usage: python tools/world/widen.py base_dir 8000 land.json      base_dir: a copy of public/world, changed in place before town.sh; 8000: the new edge, a border of tiles; west of the old west edge
it moves that one; s12000 moves the southern edge: the photograph gets a column of pieces there, the others are renamed one along, and the whole paper map is cut anew
Pieces of the pictures that end short of the old edge stay as they are, byte for byte. The photograph is the city's own service, which reaches past its line
(Ajuntament / ICGC, CC BY 4.0); land.json is Overture's, for what is sea on the paper. Then tools/assets/ktx2.py packs the new pieces of the photograph."""
import sys,os,json,urllib.parse,urllib.request,numpy as np,cv2,shapely
from concurrent.futures import ThreadPoolExecutor
import frame as G, pieces as P
W,EDGE,LAND=sys.argv[1],sys.argv[2],sys.argv[3]; south=EDGE.startswith('s'); X1=int(EDGE.lstrip('s')); city=json.load(open(W+'/city.json')); R=city['rect']; west=not south and X1<R[0]; old=R[3] if south else R[0] if west else R[2]; assert (west or X1>old) and X1%P.TILE==0
paper=P.read_map(W); now=[R[0],R[1],R[2],X1] if south else [X1,R[1],R[2],R[3]] if west else [R[0],R[1],X1,R[3]]
def photograph(x0,z0,x1,z1,w,h):
    """The ground between those corners, w by h pixels, fetched in squares of a kilometre pixels."""
    m=(x1-x0)/w; c=[G.utm(x,z) for x in(x0,x1) for z in(z0,z1)]; e0=min(p[0] for p in c)-50; e1=max(p[0] for p in c)+50; n0=min(p[1] for p in c)-50; n1=max(p[1] for p in c)+50; K=1000; S=K*m
    nx,ny=int((e1-e0)//S)+1,int((n1-n0)//S)+1; A=np.zeros((ny*K,nx*K,3),np.uint8)
    def one(a):
        i,j=a; q=dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetMap',LAYERS='ORTO',STYLES='',SRS='EPSG:25831',BBOX=f'{e0+i*S},{n1-(j+1)*S},{e0+(i+1)*S},{n1-j*S}',WIDTH=K,HEIGHT=K,FORMAT='image/jpeg')
        A[j*K:(j+1)*K,i*K:(i+1)*K]=cv2.imdecode(np.frombuffer(urllib.request.urlopen('https://geo.bcn.cat/mapproxy/service?'+urllib.parse.urlencode(q),timeout=90).read(),np.uint8),1)
    with ThreadPoolExecutor(3) as ex: list(ex.map(one,[(i,j) for i in range(nx) for j in range(ny)]))
    u=G.utm(x0,z0); M=np.array([[G.F[0,0],G.F[0,1]*(z1-z0)/h/m,(u[0]-e0)/m],[-G.F[1,0],-G.F[1,1]*(z1-z0)/h/m,(n1-u[1])/m]]); return cv2.warpAffine(A,M,(w,h),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP)
o=city['ortho']
if west:
    assert old-X1<=o['cell'] and o['x0']==old,'one column of pieces at a time'
    nx=o['nx']+1; rects=[]
    for b in range(o['nz']):
        for a in reversed(range(o['nx'])):
            for e in ('webp','ktx2'):
                if os.path.exists(f'{W}/ortho-{a}_{b}.{e}'): os.replace(f'{W}/ortho-{a}_{b}.{e}',f'{W}/ortho-{a+1}_{b}.{e}')
        row=o['rects'][b*o['nx']:(b+1)*o['nx']]; _,z0,_,z1=row[0]; h=cv2.imread(f'{W}/ortho-1_{b}.webp').shape[0]; x1=old+P.RIM*3.4; w=round((x1-X1)/((z1-z0)/h))
        im=photograph(X1,z0,x1,z1,w,h); P.put(f'{W}/ortho-0_{b}.webp',im,72); rects+=[[X1,z0,x1,z1],*row]; print(b,im.shape)
    city['ortho']={**o,'x0':o['x0']-o['cell'],'nx':nx,'rects':rects}
elif south:
    nz=-(-(X1-o['z0'])//o['cell']); rects=[]
    for b in range(nz):
        for a in range(o['nx']):
            have=o['rects'][b*o['nx']+a] if b<o['nz'] else None
            if have and have[3]<old: rects.append(have); continue
            f=f'{W}/ortho-{a}_{b}.webp'; x0,_,x1,_=o['rects'][a]; z0=have[1] if have else o['z0']+b*o['cell']-P.RIM*3.4; z1=min(X1,o['z0']+(b+1)*o['cell']+P.RIM*3.4)
            w=cv2.imread(f'{W}/ortho-{a}_0.webp').shape[1]; h=round((z1-z0)/((x1-x0)/w)); im=photograph(x0,z0,x1,z1,w,h); P.put(f,im,72); rects.append([x0,z0,x1,z1]); print(f,im.shape)
    city['ortho']={**o,'nz':nz,'rects':rects}
else:
    rects=[]; nx=-(-(X1-o['x0'])//o['cell'])
    for b in range(o['nz']):
        for a in range(nx):
            have=o['rects'][b*o['nx']+a] if a<o['nx'] else None
            if have and have[2]<old: rects.append(have); continue
            f=f'{W}/ortho-{a}_{b}.webp'; x0,z0,_,z1=have or [o['x0']+a*o['cell']-P.RIM*3.4,*[o['rects'][b*o['nx']][k] for k in(1,0,3)]]; h,w=cv2.imread(f).shape[:2] if have else (cv2.imread(f'{W}/ortho-0_{b}.webp').shape[0],0)
            x1=min(X1,o['x0']+(a+1)*o['cell']+P.RIM*3.4); w=round((x1-x0)/((z1-z0)/h)); im=photograph(x0,z0,x1,z1,w,h); P.put(f,im,72); rects.append([x0,z0,x1,z1]); print(f,im.shape)
    city['ortho']={**o,'nx':nx,'rects':rects}
H,V=round((now[3]-now[1])/P.PX),round((now[2]-now[0])/P.PX); M=np.empty((H,V,3),np.uint8); M[:]=(0xcf,0xc0,0x8f); at=round((R[0]-now[0])/P.PX); M[:paper.shape[0],at:at+paper.shape[1]]=paper
dry=np.zeros((H,V),np.uint8); added=shapely.box(R[0],old-50,R[2],X1) if south else shapely.box(X1,R[1],old+50,R[3]) if west else shapely.box(old-50,R[1],X1,R[3])
for r in json.load(open(LAND))['rows']:
    if r.get('subtype')=='land' and 'olygon' in r['geometry']['type']:
        for p in shapely.get_parts(G.geom(r).buffer(0).intersection(added)):
            if p.geom_type=='Polygon' and p.area>1: cv2.fillPoly(dry,[np.round((np.array(p.exterior.coords)[:,:2]-now[:2])/P.PX).astype(np.int32)],1)
dry[:paper.shape[0],at:at+paper.shape[1]]=0; M[dry>0]=(0xda,0xe6,0xea)
was=city['paper']; meta,cuts=P.layout(now,M.shape,2); n=0
if west: P.clear(W,'paper-*.webp')   # the pieces are counted from the west edge
for (a,b,u0,v0,u1,v1),r in zip(cuts,meta['rects']):
    if not west and a<was['nx'] and b<was['nz'] and was['rects'][b*was['nx']+a][3 if south else 2]<old: assert np.allclose(r,was['rects'][b*was['nx']+a],atol=.02); continue
    P.put(f'{W}/paper-{a}_{b}.webp',M[v0:v1,u0:u1],60); n+=1
s=P.small(M); P.put(W+'/paper.webp',s,60); meta['over']=s.shape[1]; city.update(rect=now,paper=meta); json.dump(city,open(W+'/city.json','w'),separators=(',',':'),ensure_ascii=False); P.thumbs(W,city['ortho'])
print('edge',old,'->',X1,'| pieces of the map painted',n)
