"""One grid of ground heights for the whole city, 16 m apart, from the municipal map's spot heights; beyond the map, from fetch_relief.py.
usage: python heights.py mtm_dir relief.npz plan.json out.npz [land.json]        height(x,z) reads it the way the game does: flat triangles, cut along x-z"""
import sys,os,json,glob,math,numpy as np
import frame as G
STEP=16
TOP=float(os.environ.get('TOP') or 530)   # nothing in Barcelona stands higher; inland towns do
class Ground:
    def __init__(s,f): z=np.load(f); s.h,s.x0,s.z0=z['h'],int(z['x0']),int(z['z0'])
    def __call__(s,x,z):
        x=np.asarray(x,float)/STEP-s.x0; z=np.asarray(z,float)/STEP-s.z0; i=np.clip(np.floor(x).astype(int),0,s.h.shape[1]-2); j=np.clip(np.floor(z).astype(int),0,s.h.shape[0]-2); a,b=x-i,z-j; h=s.h; p,q,r,t=h[j,i],h[j,i+1],h[j+1,i],h[j+1,i+1]
        return np.where(a>=b,p+a*(q-p)+b*(t-q),p+b*(r-p)+a*(t-r))
if __name__=='__main__':
    from scipy.interpolate import LinearNDInterpolator
    from scipy.spatial import cKDTree
    from scipy.ndimage import gaussian_filter,distance_transform_edt
    import shapely
    from shapely.geometry import Polygon,box
    mtm,rel,plan,out=sys.argv[1:5]; P=[]
    for f in glob.glob(mtm+'/*.json'):
        for e,n,t in json.load(open(f))['level']:
            try: v=float(t.replace(',','.'))
            except ValueError: continue
            if -6<v<TOP: P.append((e,n,v))
    P=np.unique(np.array(P),axis=0); xy=G.loc(P[:,:2]); v=P[:,2]
    for k in range(2):   # a bridge, a stair, a slip of the pen: far from what all its neighbours say
        d,i=cKDTree(xy).query(xy,k=min(13,len(xy))); m=np.median(v[i],1); r=np.median(np.abs(v[i]-m[:,None]),1); ok=np.abs(v-m)<np.maximum(2.2,4*r); xy,v=xy[ok],v[ok]
    pl=json.load(open(plan)); T=pl['tiles']; x0=min(t[0] for t in T)*400//STEP-15; x1=(max(t[0] for t in T)+1)*400//STEP+15; z0=min(t[1] for t in T)*400//STEP-15; z1=(max(t[1] for t in T)+1)*400//STEP+15
    X,Z=np.meshgrid(np.arange(x0,x1+1)*STEP,np.arange(z0,z1+1)*STEP); h=LinearNDInterpolator(xy,v)(X,Z); near=cKDTree(xy).query(np.stack([X.ravel(),Z.ravel()],1))[0].reshape(X.shape)
    r=np.load(rel); n=2**int(r['z']); lon=G.lon0+X/G.kx; lat=G.lat0-Z/G.ky; Y=((lon+180)/360*n-int(r['x0']))*256; W=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n-int(r['y0']))*256
    dem=gaussian_filter(r['h'],2.5)[np.clip(W.astype(int),0,r['h'].shape[0]-1),np.clip(Y.astype(int),0,r['h'].shape[1]-1)]; dem=np.where(dem>8,dem-8,dem*.5)
    land=Polygon(pl['land']).buffer(48); inland=shapely.contains_xy(land,X,Z); bad=np.isnan(h)|(near>150)
    if (~bad).any():
        idx=distance_transform_edt(bad,return_distances=True,return_indices=True); w=np.clip(idx[0]*STEP/300,0,1); h0=np.where(bad,0,h); h=np.where(bad,h0[idx[1][0],idx[1][1]]*(1-w)+dem*w,h0)
    h=np.maximum(gaussian_filter(h,.75),1.2); sea=~inland&(dem<3)
    if len(sys.argv)>5:   # Overture's land says where the sea begins; by height alone a low coast would lie under water. From the shore the ground rises gently to 5 m
        near_=box(X[0,0],Z[0,0],X[-1,-1],Z[-1,-1]); shore=shapely.union_all([G.geom(r).intersection(near_) for r in json.load(open(sys.argv[5]))['rows'] if r.get('subtype')=='land' and r['geometry']['type']!='Point']); assert shore.area>1e6
        dry=shapely.contains_xy(shore,X,Z); sea=~inland&~dry; h=np.where(~inland&dry,np.maximum(h,np.clip(distance_transform_edt(dry)*STEP/50,1.2,5)),h)
    h[sea]=-5
    np.savez_compressed(out,h=np.round(h,2),x0=x0,z0=z0); print('spots',len(v),'of',len(P),'grid',h.shape,'from',h.min(),'to',h.max(),'steepest',round(float(np.abs(np.diff(h[ :,:],axis=1))[inland[:,1:]&inland[:,:-1]].max()/STEP),2))
