"""Checks the built squares, seams included: nothing in a lane, on a crossing, inside a building or on top of another thing.
usage: python tools/world/audit.py squares_dir [--fix] [I_J ...]      all squares when none is named; --fix takes the faulty things away"""
import json,sys,math,os,glob,collections as C
from concurrent.futures import ProcessPoolExecutor
import shapely
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree
pt=lambda r:[(r[i]/10,r[i+1]/10) for i in range(0,len(r)-1,2)]
PG=lambda q:Polygon(pt(q[0]),[pt(h) for h in q[1:]]).buffer(0)
def rc(x,z,a,l,w): dx,dz=math.cos(a),math.sin(a); return Polygon([(x+dx*s*l/2-dz*t*w/2,z+dz*s*l/2+dx*t*w/2) for s,t in((-1,-1),(1,-1),(1,1),(-1,1))])
SIZE=dict(bench=(1.8,.6),rack=(3.4,1.8),bus=(3.9,1.3),flag=(.1,.1),metro=(4.9,2.6),fount=(.6,.6),basket=(.5,.4),table=(1.4,1.4),kiosk=(3.5,2.1),bins=(1.35,1.1),signal=(.2,.2)); CAR=dict(hatch=(4.2,1.8),suv=(4.5,1.85),van=(5,1.95),moto=(1.9,.7))
def run(r):
    o=[];x=z=0
    for i in range(0,len(r)-1,2): x+=r[i]; z+=r[i+1]; o+=[x,z]
    return o
def load(D,sq):   # the square and a strip of its neighbours, in decimetres from its corner
    I,J=map(int,sq.split('_')); W=dict(floor=[],units=[],raised=[],zebra=[],things=C.defaultdict(list),trees=[],lamps=[],park=C.defaultdict(list),edges=[]); lo,hi=-150,8150
    for a in(-1,0,1):
        for b in(-1,0,1):
            f=f'{D}/{I+a}_{J+b}.json'
            if not os.path.exists(f): continue
            for key,t in json.load(open(f)).items():
                i,j=map(int,key.split('_')); ox,oz=(i-2*I)*4000,(j-2*J)*4000
                if ox<-4000 or ox>8000 or oz<-4000 or oz>8000: continue
                S=lambda r:[v+(oz if k%2 else ox) for k,v in enumerate(r)]; near=lambda x,z:lo<x<hi and lo<z<hi; P=lambda q:[S(run(r)) for r in q]
                b=shapely.box(ox/10,oz/10,ox/10+400,oz/10+400).intersection(shapely.box(0,0,800,800)); W['floor']+=[b] if not t.get('floor') else [PG(P(q)).intersection(b) for q in t['floor']] if not b.is_empty else []
                for u in t.get('units',[]):
                    p=P(u[6]); near(*p[0][:2]) and W['units'].append([u[0],u[1],u[2],u[3],p])
                for q in t.get('raised',[]):
                    p=P(q); 
                    if any(near(p[0][k],p[0][k+1]) for k in range(0,len(p[0]),2)): W['raised'].append(p)
                for q in t.get('zebra',[]): near(q[0]+ox,q[1]+oz) and W['zebra'].append(S(q[:4])+[q[4]])
                for n in('trees','lamps'):
                    for q in t.get(n,[]): near(q[0]+ox,q[1]+oz) and W[n].append([q[0]+ox,q[1]+oz,*q[2:]])
                for n in('things','park'):
                    for k,l in (t.get(n) or {}).items():
                        for q in l: near(q[0]+ox,q[1]+oz) and W[n][k].append([q[0]+ox,q[1]+oz,*q[2:]])
                for e in t.get('edges',[]): W['edges'].append([0,0,e[2],e[3],e[4],S(run(e[5])),e[6]])
    return W
def check(a):
    D,f=a; W=load(D,f); bad=0; out=[]; I0,J0=(int(v)*8000 for v in f.split('_')); print=lambda *k:out.append(' '.join(map(str,k)))
    U=[PG(u[4]) for u in W['units']]; UT=STRtree(U); RA=unary_union([PG(p).buffer(.01) for p in W['raised']]); shapely.prepare(RA)
    Z=[LineString([(q[0]/10,q[1]/10),(q[2]/10,q[3]/10)]).buffer(q[4]/20,cap_style=2) for q in W['zebra']]; ZT=STRtree(Z); th=[]
    for k,v in W['things'].items():
        for a in v:
            if k=='dock': nx,nz=-math.sin(a[2]),math.cos(a[2]); th.append((k,rc(a[0]/10+nx*.8,a[1]/10+nz*.8,a[2],a[4]*.72,1.9)))
            else: th.append((k,rc(a[0]/10,a[1]/10,a[2],*SIZE[k])))
    th+=[('tree',Point(t[0]/10,t[1]/10).buffer(.2)) for t in W['trees']]+[('lamp',Point(t[0]/10,t[1]/10).buffer(.1)) for t in W['lamps'] if not t[3]]
    th+=[(k,rc(a[0]/10,a[1]/10,math.atan2(-math.cos(a[2]),-math.sin(a[2])),*CAR[k])) for k,v in W['park'].items() for a in v]
    at=[(a[0],a[1]) for v in W['things'].values() for a in v]+[(t[0],t[1]) for t in W['trees']]+[(t[0],t[1]) for t in W['lamps'] if not t[3]]+[(a[0],a[1]) for v in W['park'].values() for a in v]
    P=[p for _,p in th]; foul=set(); T=STRtree(P); n=C.Counter(k for k,_ in th); r=C.defaultdict(C.Counter)
    lanes=STRtree([LineString(pt(e[5])).simplify(.01).offset_curve(c/10).buffer(1.05) for e in W['edges'] if len(e[5])>3 for c in e[6]] or [Point(9e9,0)])
    for q,(k,p) in enumerate(th):
        was=sum(r[k].values()); i=RA.intersection(p).area/p.area; road=k in CAR
        if road and i>.12 or not road and k not in('bins','dock','rack') and i<.9 or k in('bins','dock','rack') and .08<i<.92: r[k]['wrong side of the kerb']+=1
        if len(UT.query(p.buffer(-.05),predicate='intersects')): r[k]['in a building']+=1
        if any(Z[j].intersection(p).difference(RA).area>.02 for j in ZT.query(p)): r[k]['on a crossing']+=1
        if len(lanes.query(p.buffer(-.1),predicate='intersects')) and i<.5: r[k]['in a lane']+=1
        if sum(r[k].values())>was: foul.add(q)
    a,b=T.query(P,predicate='intersects') if P else ((),())
    for i,j in zip(a,b):
        if i<j and P[i].intersection(P[j]).area>.03: r[th[i][0]]['on top of a '+th[j][0]]+=1; foul.add(i)
    road=unary_union(W['floor']).buffer(.05).buffer(-.6).difference(RA); shapely.prepare(road); ob=[(round(u.intersection(road).area,1),round(u.centroid.x),round(u.centroid.y)) for u in U if u.intersects(road) and u.intersection(road).area>.5]
    print('==',f,dict(n)); print('  buildings on the roadway',len(ob),sorted(ob)[-4:]); k0=sum(sum(c.values()) for c in r.values()); bad+=k0+len(ob)
    for k,c in r.items(): print('  ',k,dict(c))
    print('  faults',k0+len(ob),'of',len(th)+len(U)); return f,k0+len(ob),len(th)+len(U),len(ob),{k+': '+q:v for k,c in r.items() for q,v in c.items()},out,[(th[q][0],round(at[q][0]+I0),round(at[q][1]+J0)) for q in foul]
def mend(D,foul):
    for f in glob.glob(D+'/*_*.json'):
        w=json.load(open(f)); n=0
        for key,t in w.items():
            i,j=map(int,key.split('_'))
            def keep(k,l):
                nonlocal n
                o=[v for v in l if (k,round(v[0]+i*4000),round(v[1]+j*4000)) not in foul]; n+=len(l)-len(o); return o
            for a,k in(('trees','tree'),('lamps','lamp')):
                if t.get(a): t[a]=keep(k,t[a])
            for a in('things','park'):
                if t.get(a): t[a]={k:keep(k,l) for k,l in t[a].items()}
        if n: json.dump(w,open(f,'w'),ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':
    D=sys.argv[1]; fix='--fix' in sys.argv; L=[a for a in sys.argv[2:] if a!='--fix'] or [os.path.basename(f)[:-5] for f in glob.glob(D+'/*_*.json')]; T=C.Counter(); n=m=0; worst=[]; F=set()
    with ProcessPoolExecutor(4) as ex:
        for f,b,a,h,c,out,foul in ex.map(check,[(D,f) for f in L]): T.update(c); T['building on the roadway']+=h; n+=b; m+=a; F|=set(foul); worst.append((b,f)); len(L)<5 and print(*out,sep='\n')
    print('squares',len(L),'faults',n,'of',m,'worst',sorted(worst)[-6:]); [print('  ',k,v) for k,v in T.most_common()]
    if fix: mend(D,F); print('taken away',len(F))
    sys.exit(n>0 and not fix)
