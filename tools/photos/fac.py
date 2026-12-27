import json,math,collections,datetime,os
import numpy as np
from shapely.geometry import LineString
from shapely.strtree import STRtree
W=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/world-data.json')))
U=W['units']; G=collections.defaultdict(list); solid=[]
for i,(ax,az,bx,bz,y0,y1,k,u) in enumerate(W['walls']):
    if y0<20 and k!=3: solid.append(LineString([(ax/10,az/10),(bx/10+.001,bz/10)]))
    if k==0 and y0<20: G[u].append((i,ax/10,az/10,bx/10,bz/10,y1/10))
# facades: chain walls of one unit that run on in nearly the same direction
F=[]
for u,l in G.items():
    l=[w for w in l if math.hypot(w[3]-w[1],w[4]-w[2])>.05]; used=set()
    st={(w[1],w[2]):w for w in l}; en={(w[3],w[4]) for w in l}
    order=[w for w in l if (w[1],w[2]) not in en]+l
    for w in order:
        if w[0] in used: continue
        ch=[w]; used.add(w[0])
        while True:
            c=ch[-1]; n=st.get((c[3],c[4]))
            if not n or n[0] in used: break
            a=math.atan2(ch[0][4]-ch[0][2],ch[0][3]-ch[0][1]); b=math.atan2(n[4]-n[2],n[3]-n[1])
            if abs((b-a+math.pi)%(2*math.pi)-math.pi)>.3: break
            ch.append(n); used.add(n[0])
        L=math.hypot(ch[-1][3]-ch[0][1],ch[-1][4]-ch[0][2])
        if L>3.5 and max(c[5] for c in ch)>5: F.append(dict(u=u,b=U[u][2],w=[c[0] for c in ch],a=[ch[0][1],ch[0][2]],z=[ch[-1][3],ch[-1][4]],L=L,h=max(c[5] for c in ch),n=U[u][1]))
print('facades',len(F),'units',len({f['u'] for f in F}),'buildings',len({f['b'] for f in F}),'len',sum(f['L'] for f in F))
T=STRtree(solid)
A=json.load(open('mapillary.json')); k=math.cos(math.radians(41.4036))*111320
import inspect
P=[]
for x in A:
    g=x.get('computed_geometry');
    if not g: continue
    lo,la=g['coordinates']; y=datetime.datetime.fromtimestamp(x['captured_at']/1e3).year
    P.append((x['id'],(lo-2.1744)*k,-(la-41.4036)*111132*1.0005,x['is_pano'],y,x.get('computed_compass_angle',0),x['width'],x['creator']['username']))
XY=np.array([[p[1],p[2]] for p in P]); pano=np.array([p[3] for p in P]); yr=np.array([p[4] for p in P]); comp=np.radians([p[5] for p in P]); wd=np.array([p[6] for p in P])
cov=collections.Counter()
for f in F:
    a=np.array(f['a']); z=np.array(f['z']); d=(z-a)/f['L']; n=np.array([d[1],-d[0]]); m=(a+z)/2
    r=XY-m; o=r@n; s=r@d; dist=np.hypot(o,s); ok=(o>4)&(o<40)&(dist<48)&(o/np.maximum(dist,.1)>np.where(pano,.42,.36))
    look=np.arctan2(np.sin(np.arctan2(-r[:,0],r[:,1])-comp),np.cos(np.arctan2(-r[:,0],r[:,1])-comp))
    fr=np.where(pano,1,(abs(look)<.5)*.6)
    sc=ok*fr*(np.maximum(o,0)/np.maximum(dist,.1))**1.6*np.exp(-((dist-16)/20)**2)*np.where(yr>=2024,1,np.where(yr>=2016,.75,.3))
    c=[]
    for i in np.argsort(-sc)[:40]:
        if sc[i]<.03 or len(c)>=7: break
        if any(np.hypot(*(XY[i]-XY[j]))<3 for j,_ in c): continue
        hit=0
        for t in (.15,.5,.85):
            q=a+(z-a)*t+n*.6; ln=LineString([tuple(XY[i]),tuple(q)])
            hit+=len(T.query(ln,predicate='intersects'))>0
        if hit<=1: c.append((int(i),float(sc[i])))
    f['c']=[(P[i][0],s) for i,s in c]; cov['pano' if c and pano[c[0][0]] else 'flat' if c else 'none']+=1; cov['m_'+('pano' if c and pano[c[0][0]] else 'flat' if c else 'none')]+=int(f['L'])
print(cov); ids={i for f in F for i,_ in f['c']}; print('photos needed',len(ids))
json.dump(F,open('fac.json','w')); json.dump({p[0]:p for p in P if p[0] in ids},open('pose.json','w'))
