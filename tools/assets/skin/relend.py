"""Hangs the lent photographs on houses of their own time. Run it from the top of the repository after build_uses.py: python tools/assets/skin/relend.py

skins.json lends 101 pictures to houses that nobody photographed. pack.py chose them by size; this step looks at the year in ages.json too.
Which pictures are modern was judged by eye. A house from 1960 to 1981 with an old front, or one from before 1960 with a modern front, gets
the best fitting picture of its time, none twice within 90 metres. If none fits, the photograph goes and src/buildings/quarters.js draws the house after its period."""
import collections,glob,json,math
STEPS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
NEW={1,2,3,13,14,18,36,41,51,56,69,77,80}; PLAIN={9,10,20,31,40,91,96,98,99}   # slabs and strips; plain windows, right from the forties on
APART,MOST=90,26
skins=json.load(open('public/world/skins.json')); ages=json.load(open('public/world/ages.json')); year={}
for f in glob.glob('public/world/[-0-9]*_*.json'):
    for k,t in json.load(open(f)).items():
        for b,c in zip(dict.fromkeys(u[2] for u in t.get('units',[])),ages.get(k,'')): year[b]=1838+3*STEPS.index(c) if c!='0' else 0
rows=[(k,r) for k,l in skins['tiles'].items() for r in l if len(r)>14 and r[14]]
key=lambda r:(r[6],round(min(r[7],r[9]),-1),min(r[8],r[10]))
pics=collections.defaultdict(list)
for k,r in rows: pics[key(r)].append(r)
pics=sorted(pics.items()); assert len(pics)==101,'the list of modern pictures belongs to another skins.json'
age={k:'new' if i in NEW else 'plain' if i in PLAIN else 'old' for i,(k,_) in enumerate(pics)}
def fits(y,a): return not y or y>=1982 or (a!='new' if 1940<=y<1960 else a!='old' if y>=1960 else a=='old')
spot=lambda k,r:(int(k.split('_')[0])*400+(r[1]+r[3])/20,int(k.split('_')[1])*400+(r[2]+r[4])/20)
cuts={p:{(abs(r[9]-r[7]),r[10]) for r in l} for p,l in pics}; left={p:min(min(r[7],r[9]) for r in l) for p,l in pics}; col={p:l[0][13] for p,l in pics}
used=collections.defaultdict(list)
for k,r in rows:
    if fits(year.get(r[0],0),age[key(r)]): used[key(r)].append((*spot(k,r),r[0]))
count=collections.Counter(); size=lambda r:math.hypot(r[3]-r[1],r[4]-r[2])/10
todo=[(k,r) for k,r in rows if not fits(year.get(r[0],0),age[key(r)])]; chosen={}
for k,r in sorted(todo,key=lambda q:-size(q[1])):
    y=year[r[0]]; w=size(r); h=(r[5]-r[12])/10; x,z=spot(k,r); best=None
    for p,l in pics:
        if not fits(y,age[p]) or len(used[p])>=MOST or any(b!=r[0] and math.hypot(a-x,c-z)<APART for a,c,b in used[p]): continue
        for a,v1 in cuts[p]:
            sx=a/25/w; sy=(v1-p[2])/25/h
            if not(.8<sx<1.22 and .8<sy<1.22): continue
            c=2*abs(math.log(sy))+1.5*abs(math.log(sx))+.02*len(used[p])-(5 if chosen.get(r[0])==p else 0)
            if best is None or c<best[0]: best=c,p,a,v1
    if not best: count['gone']+=1; skins['tiles'][k].remove(r); continue
    _,p,a,v1=best; flip=r[7]>r[9]; u=[left[p],left[p]+a]; r[6],r[7],r[9]=p[0],*(u[::-1] if flip else u); r[8],r[10],r[13]=p[2],v1,col[p]; used[p].append((x,z,r[0])); chosen[r[0]]=p; count['changed']+=1
skins['tiles']={k:l for k,l in skins['tiles'].items() if l}
if todo: json.dump(skins,open('public/world/skins.json','w'),separators=(',',':'))
print(len(rows),'lent fronts,',dict(count),'uses per picture at most',max(map(len,used.values())))
