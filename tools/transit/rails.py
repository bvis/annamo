"""Laying the route shapes of a timetable onto the rails of the map. Shared by tools/world/build_transit.py and cities/barcelona/tools/tram_tracks.py."""
import math
import numpy as np
from shapely.geometry import LineString,Point
from shapely.ops import substring
from shapely.strtree import STRtree
def follower(segs):
    """segs: straight pieces of rail as (from, to, whether they run one way only). Gives follow(path)."""
    A=np.array([s[0] for s in segs]); B=np.array([s[1] for s in segs]); one=np.array([s[2] for s in segs]); D=B-A; LEN=np.hypot(*D.T); D/=LEN[:,None]; tree=STRtree([LineString(s[:2]) for s in segs])
    def sample(p,step=4):
        l=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p,axis=0).T))]); s=np.linspace(0,l[-1],max(2,int(l[-1]/step)+1)); return np.stack([np.interp(s,l,p[:,k]) for k in(0,1)],1),s,l
    def follow(p):
        """The likeliest run along the rails: near the shape, in its direction, without jumping between tracks."""
        q,s,l=sample(p); head=np.gradient(q,axis=0); head/=np.maximum(np.hypot(*head.T),1e-6)[:,None]; right=np.stack([-head[:,1],head[:,0]],1)
        prev=None; back=[]; cand=[]
        for i,x in enumerate(q):
            k=tree.query(Point(x).buffer(16)); C=[(x,30.,0)]   # no rail near: the shape itself
            if len(k):
                t=np.clip(((x-A[k])*D[k]).sum(1),0,LEN[k]); Y=A[k]+D[k]*t[:,None]; d=np.hypot(*(Y-x).T); al=D[k]@head[i]; ok=(d<15)&(abs(al)>.75)&~(one[k]&(al<0))
                c=d*.35-np.clip((Y-x)@right[i],-1.5,1.5)*.3; best=[j for j in np.argsort(c) if ok[j]][:8]; C+=[(Y[j],float(c[j]),1) for j in best]
            P=np.array([c[0] for c in C]); c=np.array([c[1] for c in C]); step=0 if i==0 else math.hypot(*(x-q[i-1]))
            if prev is None: cost=c; back.append(None)
            else:
                v=P[:,None]-prev[0][None]; go=np.hypot(v[...,0],v[...,1]); side=np.abs(v@right[i]); m=prev[1][None]+np.abs(go-step)*.8+side*2.2; b=m.argmin(1); back.append(b); cost=c+m[np.arange(len(P)),b]
            prev=(P,cost); cand.append(C)
        j=int(prev[1].argmin()); out=[]
        for i in range(len(q)-1,-1,-1): out.append(cand[i][j]); j=int(back[i][j]) if back[i] is not None else j
        out=out[::-1]; o=np.array([c[0] for c in out]); on=np.mean([c[2] for c in out]); line=LineString(o).simplify(.08); return q,o,np.array(line.coords),on
    return follow
def refit(stops,old,new):
    """The distances of the stops along a path that has moved."""
    old=LineString(old); L=LineString(new); r=old.length and L.length/old.length; last=0; offs=[]
    for d in stops:
        x=old.interpolate(d); g=max(last,d*r-60); piece=substring(L,g,min(L.length,d*r+60)); last=g+piece.project(x) if piece.length else g; offs.append(round(float(last),1))
    return offs
