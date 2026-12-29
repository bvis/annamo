"""A city's one frame: metres, x east, z south, from the point in cities/<city>/frame.json (Barcelona: Sepúlveda with Villarroel).
CITY=<city> picks another city; `zone` is its UTM zone."""
import json,math,os,numpy as np,shapely
from shapely.geometry import shape
import fetch_mtm as M
CITY=os.environ.get('CITY') or 'barcelona'; _c=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','cities',CITY,'frame.json')))
lat0,lon0,MERIDIAN=_c['lat'],_c['lon'],_c['zone']*6-183; TILE=400
kx=111320*math.cos(math.radians(lat0)); ky=111130
e0,n0=M.utm(lat0,lon0,MERIDIAN); _u=M.utm(lat0,lon0+4000/kx,MERIDIAN); _v=M.utm(lat0-4000/ky,lon0,MERIDIAN); F=np.array([[_u[0]-e0,_v[0]-e0],[_u[1]-n0,_v[1]-n0]])/4000; J=np.linalg.inv(F)
loc=lambda a:((np.asarray(a,float).reshape(-1,2)-(e0,n0))@J.T).round(6)   # to the micron: on a Mac equal points came out unequal in their last digits, and rings no longer closed
utm=lambda x,z:tuple(F@np.array([x,z])+(e0,n0))
def many(lon,lat):   # the same projection for whole arrays
    a=6378137.;f=1/298.257222101;k0=.9996;e2=f*(2-f);ep=e2/(1-e2);p=np.radians(lat);l=np.radians(np.asarray(lon)-MERIDIAN);s,c=np.sin(p),np.cos(p);N=a/np.sqrt(1-e2*s*s);T=np.tan(p)**2;C=ep*c*c;A=c*l
    m=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*np.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*np.sin(4*p)-(35*e2**3/3072)*np.sin(6*p))
    return loc(np.stack([k0*N*(A+(1-T+C)*A**3/6)+500000,k0*(m+N*np.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24))],1))
ll=lambda lon,lat:tuple(many(np.array([lon],float),np.array([lat],float))[0])
geom=lambda r:shapely.transform(shape(r['geometry']) if r['geometry']['type']=='Point' else shapely.force_2d(shape(r['geometry'])),lambda c:many(c[:,0],c[:,1]))
