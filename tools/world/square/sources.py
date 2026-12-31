"""The city's map: lines are cut at each tile's edge, areas are put together again across it. A survey.pkl brings the same things ready made."""
import collections as C,fetch_mtm as M,glob,json,os,shapely
from shapely.geometry import LineString,Polygon,box
from shapely.ops import unary_union
from square.base import CX, CZ, MTM, R, SV, linemerge, lines, loc, log, polys, wide

raw=C.defaultdict(list)
for f in glob.glob(MTM+'/*.json') if not SV else ():
    i,j=map(int,os.path.basename(f)[:-5].split('_')); b=(i*M.S,j*M.S,(i+1)*M.S,(j+1)*M.S)
    if not Polygon(loc([(b[0],b[1]),(b[2],b[1]),(b[2],b[3]),(b[0],b[3])])).intersects(wide): continue
    T=json.load(open(f)); bx=box(*b); inn=lambda p:b[0]<=p[0]<b[2] and b[1]<=p[1]<b[3]
    for k in('curb','front'):
        for g in T[k]:
            for r in g:
                if len(r)>1: raw[k]+=lines(LineString(r).intersection(bx.buffer(.03)))
    for k in('mass','plot','green'):
        for g in T[k]:
            r=[x for x in g if len(x)>2]
            if not r: continue
            q=Polygon(r[0]).buffer(0)
            for h in r[1:]: q=q.symmetric_difference(Polygon(h).buffer(0))
            for p in polys(q.intersection(bx)):
                if p.area>.2: raw[k].append(p)
    for k in('tree','lamp'): raw[k]+=[p for p in T[k] if inn(p)]
    for k in('floors','level'): raw[k]+=[p for p in T[k] if inn(p)]
def rejoin(P):   # pieces of one area that a tile edge has cut: they meet along the same stretch of it
    seam=C.defaultdict(list)
    for n,p in enumerate(P):
        x0,y0,x1,y1=p.bounds
        for ax,val in((0,x0),(0,x1),(1,y0),(1,y1)):
            if abs(val/M.S-round(val/M.S))*M.S>.02: continue
            s=round(val/M.S)*M.S; e=p.boundary.intersection(LineString([(s,y0-1),(s,y1+1)] if ax==0 else [(x0-1,s),(x1+1,s)]))
            for l in lines(linemerge(e) if e.geom_type=='MultiLineString' else e):
                bb=l.bounds
                if l.length>.05: seam[ax,s].append((round(bb[1-ax],1),round(bb[3-ax],1),n))
    par=list(range(len(P)))
    def root(a):
        while par[a]!=a: a=par[a]
        return a
    for l in seam.values():
        l.sort()
        for a,b in zip(l,l[1:]):
            if abs(a[0]-b[0])<.11 and abs(a[1]-b[1])<.11: par[root(a[2])]=root(b[2])
    G=C.defaultdict(list)
    for n in range(len(P)): G[root(n)].append(P[n])
    return [polys(unary_union([p.buffer(.01,join_style=2) for p in g]).buffer(-.01,join_style=2))[0] if len(g)>1 else g[0] for g in G.values() if g]
to=lambda g:shapely.transform(g,loc)
MASS,PLOT,GREEN=[[to(p) for p in rejoin(raw[k])] for k in('mass','plot','green')]; CURB,FRONT=[[to(p) for p in raw[k]] for k in('curb','front')]
near=lambda P,m=40:[p for p in P if p.intersects(box(-R-m,-R-m,R+m,R+m))]
MASS,PLOT,GREEN,CURB,FRONT=map(near,(MASS,PLOT,GREEN,CURB,FRONT))
pts=lambda k:[tuple(p) for p in loc([p[:2] for p in raw[k]])]
TREES=pts('tree'); LAMPS=list(dict.fromkeys((round(x,1),round(z,1)) for x,z in pts('lamp'))); FLOORS=[(*p,t[2]) for p,t in zip(loc([(p[0]+.45*len(p[2]),p[1]+.6) for p in raw['floors']]),raw['floors'])]; LEVELS=[(*p,t[2]) for p,t in zip(pts('level'),raw['level'])]
mv=lambda g:shapely.transform(g,lambda c:c-(CX,CZ)); mine=lambda P,m=40:[g for g in map(mv,P) if g.intersects(box(-R-m,-R-m,R+m,R+m))]; dots=lambda P:[(x-CX,z-CZ) for x,z in P if abs(x-CX)<R+40 and abs(z-CZ)<R+40]   # for a survey.pkl: moved to the square's middle, only what is near
if SV:
    HIGH=[(b,p,c,l) for b,p,c,l in ((b,p,c,[(mv(g),h) for g,h in l]) for b,p,c,l in SV['houses'] if abs(c[0]-CX)<R+400 and abs(c[1]-CZ)<R+400) if any(g.intersects(wide) for g,_ in l)]; PLOT,GREEN=mine(SV['plot']),mine(SV['green']); TREES,LAMPS=dots(SV['tree']),dots(SV['lamp']); RIVER=mv(SV['river']).intersection(wide.buffer(60))
else: RIVER=Polygon(); HIGH=[]
shapely.prepare(RIVER)
log('map',len(MASS),'volumes',len(PLOT),'plots',len(CURB),'kerb lines',len(TREES),'trees',len(LAMPS),'lamps')
