"""Crossings: the pieces of roadway the map fences off with two lines across it."""
import numpy as np,shapely
from shapely.geometry import LineString,Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from square.base import SV, linemerge, lines, log, polys
from square.sources import mine
from square.houses import inside
from square.ground import ROAD, road

zeb=[];ZP=[];RT=STRtree(road)
for f in road:
    if f.area>260 or f.area<6 or not inside(f): continue
    inner=unary_union([f.boundary.intersection(road[i].buffer(.04)) for i in RT.query(f.buffer(.1),predicate='intersects') if road[i] is not f]); inn=[l for l in lines(linemerge(inner) if inner.geom_type=='MultiLineString' else inner) if l.length>2]
    if len(inn)<2: continue
    inn.sort(key=lambda l:-l.length); a,b=inn[:2]; da,db=[np.subtract(l.coords[-1],l.coords[0]) for l in(a,b)]
    if min(np.hypot(*da),np.hypot(*db))<.3: continue
    na,nb=da/np.hypot(*da),db/np.hypot(*db); gap=a.distance(b)
    if abs(na@nb)<.9 or not 1.8<gap<9: continue
    d=na if na@nb>0 else na; c=np.array(f.centroid.coords[0]); P=np.array(f.exterior.coords)-c; s=P@d; w=P@np.array([-d[1],d[0]]); ln=(s.max()-s.min()); wd=min(gap,w.max()-w.min())
    if ln<2.6: continue
    zeb.append([c-d*ln/2,c+d*ln/2,wd]); ZP.append(f)
if SV:   # the map does not know them, OpenStreetMap draws each as a line from kerb to kerb
    for g in mine(SV['walk'],0):
        for l in lines(LineString([g.coords[0],g.coords[-1]]).intersection(ROAD)):
            if not 2.6<l.length<26 or not inside(l): continue
            a,b=np.array(l.coords[0]),np.array(l.coords[-1])
            if any(z.distance(l)<2.5 for z in ZP): continue
            f=l.buffer(1.8,cap_style=2).intersection(ROAD); f=max(polys(f),key=lambda p:p.area,default=None)
            if f is not None and f.area>6: zeb.append([a,b,3.6]); ZP.append(f)
ZU=unary_union([z.buffer(.05) for z in ZP]) if ZP else Polygon(); shapely.prepare(ZU); log('crossings',len(zeb))
