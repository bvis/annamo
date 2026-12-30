"""Ground heights round Barcelona from the open Terrain Tiles on AWS (Mapzen/Tilezen, from EU-DEM and others), for the hills beyond the map.
usage: python fetch_relief.py out.npy zoom W S E N      writes heights with their corner and step in degrees of web mercator"""
import sys,math,io,urllib.request,numpy as np,cv2,concurrent.futures as F
out,z=sys.argv[1],int(sys.argv[2]); W,S,E,N=map(float,sys.argv[3:7]); n=2**z
X=lambda lo:(lo+180)/360*n; Y=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
x0,x1,y0,y1=int(X(W)),int(X(E)),int(Y(N)),int(Y(S)); A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
def one(a):
    x,y=a; b=urllib.request.urlopen(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',timeout=40).read(); i=cv2.imdecode(np.frombuffer(b,np.uint8),1).astype(np.float32); A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=i[...,2]*256+i[...,1]+i[...,0]/256-32768
with F.ThreadPoolExecutor(6) as ex: list(ex.map(one,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]))
np.savez_compressed(out,h=A,x0=x0,y0=y0,z=z); print(A.shape,A.min(),A.max())
