"""Streets for cars: each centre line is brought to the middle of its real roadway, which also says how many lanes fit."""
import collections as C,math,numpy as np,shapely
from shapely.geometry import LineString,Point
from shapely.ops import substring
from shapely.strtree import STRtree
from square.base import area, dm, lines, name
from square.ground import CT, ROAD, cyc, drive, road
from square.crossings import ZU
from square.room import width
from square.posts import way

nodes=C.defaultdict(list)
for r,g in drive:
    for k in r.get('connectors') or []: nodes[k['connector_id']].append(r)
nid={};npos=[];edges=[];EG=[]
def node(k,p):
    if k not in nid: nid[k]=len(npos); npos.append([dm(p.x),dm(p.y)])
    return nid[k]
for r,g in drive:
    ow=way(r); ks=sorted((k for k in r.get('connectors') or [] if len(nodes[k['connector_id']])>1 or k['at'] in(0,1)),key=lambda k:k['at'])
    for a,b2 in zip(ks,ks[1:]):
        s=substring(g,a['at'],b2['at'],normalized=True)
        if s.length<1 or not s.centroid.within(area): continue
        A,Z=node(a['connector_id'],Point(s.coords[0])),node(b2['connector_id'],Point(s.coords[-1]))
        if ow<0: A,Z,s=Z,A,LineString(s.coords[::-1])
        EG.append([A,Z,abs(ow),name(r),s,r.get('class')])
ET=STRtree([e[4] for e in EG])
def section(e,t):   # kerb to kerb across the street, less any cycle track and any other street in the same roadway
    s=e[4]; p=s.interpolate(t); a,b=s.interpolate(max(0,t-2)),s.interpolate(min(s.length,t+2)); d=math.hypot(b.x-a.x,b.y-a.y) or 1; dx,dz=(b.x-a.x)/d,(b.y-a.y)/d; out=[]
    if not shapely.contains_xy(ROAD,p.x,p.y): return None
    for sg in(-1,1):
        nx,nz=-dz*sg,dx*sg; w=width(p.x-nx*.14,p.y-nz*.14,nx,nz,24); ray=LineString([(p.x+nx*.3,p.y+nz*.3),(p.x+nx*max(.4,w),p.y+nz*max(.4,w))])
        if CT is not None:
            for i in CT.query(ray,predicate='intersects'):
                q=ray.intersection(cyc[i]).representative_point(); w=min(w,math.hypot(q.x-p.x,q.y-p.y)-1.15)
        for i in ET.query(ray,predicate='intersects'):
            if EG[i] is e: continue
            q=ray.intersection(EG[i][4]).representative_point(); w=min(w,math.hypot(q.x-p.x,q.y-p.y)/2)
        out.append(w)
    return out
info=[]
for e in EG:
    s=e[4]; T_=[t for t in np.arange(6,s.length-5,5)] or [s.length/2]; S=[(t,q) for t in T_ for q in [section(e,t)] if q and 3<=q[0]+q[1]<=24 and not ZU.contains(s.interpolate(t))]
    if not S: info.append(None); continue
    W=np.median([q[0]+q[1] for _,q in S]); S=[x for x in S if abs(x[1][0]+x[1][1]-W)<2.5] or S; off=float(np.median([(q[1]-q[0])/2 for _,q in S])); info.append((float(W),off))
def shifted(s,o):
    if abs(o)<.05: return s
    q=s.simplify(.1).offset_curve(o,join_style=2); q=max(lines(q),key=lambda l:l.length,default=s)
    return q if q.length>.5*s.length else s
NN=C.defaultdict(set); XF=[]
for e in EG: NN[e[0]].add(e[3]); NN[e[1]].add(e[3])
RT=STRtree(road)
for i,ns in NN.items():
    if len(ns)<2: continue
    p=Point(npos[i][0]/10,npos[i][1]/10); XF.append(p.buffer(9))
    for j in RT.query(p,predicate='within'):
        q=road[j].minimum_rotated_rectangle; c=q.exterior.coords; a,b=math.dist(c[0],c[1]),math.dist(c[1],c[2])
        if max(a,b)<2*min(a,b)+8: XF.append(road[j])
