"""The city's own aerial photograph (Ajuntament / ICGC, CC BY 4.0), laid out in the game's frame at a few metres a pixel, for what is seen from afar.
usage: python fetch_ortho.py plan.json out.webp metres_per_pixel [more.json ...]
The rectangle holds the tiles of the plan and of every further file with a list `tiles`: for a plan of what is new alone, add public/world/city.json.
The picture is kept without loss; build_far.py cuts it into pieces and packs those (tools/world/pieces.py)."""
import sys,os,json,urllib.request,urllib.parse,numpy as np,cv2,concurrent.futures as F
import frame as G
# The city's own service stops short of the towns further off: ORTHO=icgc asks the Cartographic Institute of Catalonia instead.
URL,LAYER=dict(bcn=('https://geo.bcn.cat/mapproxy/service?','ORTO'),icgc=('https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?','ortofoto_color_vigent'))[os.environ.get('ORTHO') or 'bcn']
T=[t for f in [sys.argv[1],*sys.argv[4:]] for t in json.load(open(f))['tiles']]; m=float(sys.argv[3]); x0,x1=min(t[0] for t in T)*400-800,max(t[0] for t in T)*400+1200; z0,z1=min(t[1] for t in T)*400-800,max(t[1] for t in T)*400+1200
c=[G.utm(x,z) for x in(x0,x1) for z in(z0,z1)]; e0,e1=min(p[0] for p in c)-50,max(p[0] for p in c)+50; n0,n1=min(p[1] for p in c)-50,max(p[1] for p in c)+50; K=1000; S=K*m
nx,ny=int((e1-e0)//S)+1,int((n1-n0)//S)+1; A=np.zeros((ny*K,nx*K,3),np.uint8)
def one(a):
    i,j=a; q=dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetMap',LAYERS='ORTO',STYLES='',SRS='EPSG:25831',BBOX=f'{e0+i*S},{n1-(j+1)*S},{e0+(i+1)*S},{n1-j*S}',WIDTH=K,HEIGHT=K,FORMAT='image/jpeg')
    for t in range(4):
        try: b=urllib.request.urlopen(URL+urllib.parse.urlencode({**q,'LAYERS':LAYER}),timeout=90).read(); im=cv2.imdecode(np.frombuffer(b,np.uint8),1); assert im is not None; A[j*K:(j+1)*K,i*K:(i+1)*K]=im; return
        except Exception as e: err=e
    print('missing',a,err)
with F.ThreadPoolExecutor(3) as ex: list(ex.map(one,[(i,j) for i in range(nx) for j in range(ny)]))
W,H=round((x1-x0)/m),round((z1-z0)/m); u=np.array(G.utm(x0,z0)); M=np.array([[0,0,u[0]],[0,0,u[1]]],float); M[:,:2]=G.F*m   # game pixel -> utm -> photograph pixel
P=np.array([[M[0,0]/m,M[0,1]/m,(M[0,2]-e0)/m],[-M[1,0]/m,-M[1,1]/m,(n1-M[1,2])/m]]); R=cv2.warpAffine(A,P,(W,H),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP); cv2.imwrite(sys.argv[2],R,[cv2.IMWRITE_WEBP_QUALITY,101]); json.dump([x0,z0,x1,z1],open(sys.argv[2]+'.json','w')); print(R.shape,os.path.getsize(sys.argv[2])/1e6,'MB',[x0,z0,x1,z1])
