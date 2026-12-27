"""Set Carrer de Sepúlveda between Villarroel and Urgell as it is painted, planted and furnished.

The map knows two plain lanes here. Street photographs of April 2026 (Mapillary, CC BY-SA 4.0), straightened onto the road, show a bus and
taxi lane, two more lanes and a row of bays, crossings marked by two rows of squares, and trees older than their neighbors. This writes them
into the shipped tile: run it from the repo root after build_world.py, build_botany.py and fill_gaps.py. It can be run twice.
Along the block `s` runs from Villarroel to Urgell and `w` across from the axis; odd numbers are at negative w. All in metres."""
import json
from pathlib import Path
W=Path('public/world'); KEY='-1_0'; F=W/'-1_0.json'; Q=.5**.5; ORG=(-400,0)
world=json.loads(F.read_text()); T=world[KEY]; botany=json.loads((W/'botany.json').read_text())
at=lambda s,w:((w-s)*Q-ORG[0],(w+s)*Q-ORG[1])
sw=lambda x,z:((z+ORG[1]-x-ORG[0])*Q,(x+ORG[0]+z+ORG[1])*Q)
dm=lambda s,w:[round(v*10) for v in at(s,w)]
def line(l):
    x=z=0; o=[]
    for a,b in zip(l[::2],l[1::2]): x+=a; z+=b; o.append(sw(x/10,z/10))
    return o
here=lambda p,a=20,b=110,c=8:a<p[0]<b and abs(p[1])<c

# lanes: buses and taxis on the odd side, two for everyone, then the bays
for e in T['edges']:
    q=line(e[5])
    if e[4]=='Carrer de Sepúlveda' and abs(q[0][0])<3 and 125<q[-1][0]<140: e[6:]=[[-22,4,34],2]
T['marks']=[m for m in T['marks'] if not all(here(p) for p in line(m[1:]))]
T['stop']=[l for l in T['stop'] if not all(here(p,18,25) for p in line(l))]
T['dotted']=[i for i,l in enumerate(T['bars']) if all(here(p) for p in line(l))]

# paint: short strokes [x0,z0,x1,z1,width,color] in centimetres; 0 white, 1 blue, 2 yellow, 3 dark
paint=[]
def stroke(s0,w0,s1,w1,t,c=0): paint.append([round(v*100) for v in (*at(s0,w0),*at(s1,w1))]+[round(t*100),c])
for a,b in [(28.5,37),(38.3,40.2),(41.5,43.5),(45,63),(64.4,66.5),(67.9,70),(71.4,87),(89,92.5),(94,97),(98.6,101.2)]: stroke(a,-1.85,b,-1.85,.3)
for a in (31,41,51,61,69,75,81,87,93,98): stroke(a,.95,min(a+4,101.2),.95,.12)
def bay(a,b,c,ends=(1,1)):
    s=a
    while s<b-.3: stroke(s,3.35,min(s+1.3,b),3.35,.1,c); s+=2.2
    for k,o in zip(ends,(a,b)):
        if k: stroke(o,3.35,o+(.9 if o==a else -.9)*0,4.95,.1,c)
bay(44,52,2); bay(53,63.4,1); bay(71,84,1); bay(87.5,91.5,1)
for a in (64,92):  # the hatched ends of the bays
    for p,q in [((0,3.35),(3.4,3.35)),((0,3.35),(.9,4.95)),((.9,4.95),(1.7,3.35)),((1.7,3.35),(2.6,4.95)),((2.6,4.95),(3.4,3.35))]: stroke(a+p[0],p[1],a+q[0],q[1],.11)
# lettering, read by a driver bound for Urgell: x to the right (toward the odd side), y ahead
GLYPH={'B':[(0,0,0,1),(0,1,.8,1),(.8,1,.8,.5),(0,.5,1,.5),(1,.5,1,0),(1,0,0,0)],'U':[(0,1,0,0),(0,0,1,0),(1,0,1,1)],'S':[(1,1,0,1),(0,1,0,.5),(0,.5,1,.5),(1,.5,1,0),(1,0,0,0)],
 'T':[(0,1,1,1),(.5,1,.5,0)],'A':[(0,0,.5,1),(.5,1,1,0),(.2,.38,.8,.38)],'X':[(0,0,1,1),(0,1,1,0)],'I':[(.5,0,.5,1)],
 '3':[(0,1,1,1),(1,1,1,0),(1,0,0,0),(.2,.5,1,.5)],'0':[(0,0,0,1),(0,1,1,1),(1,1,1,0),(1,0,0,0)]}
def word(t,s,w,wide,high,size,c=0):
    step=wide/len(t); g=step*.66
    for i,ch in enumerate(t):
        x=-wide/2+i*step+(step-g)/2
        for a,b,p,q in GLYPH[ch]: stroke(s+b*high,w-(x+a*g),s+q*high,w-(x+p*g),size,c)
word('TAXI',30.3,-3.45,2.5,1.7,.17); word('BUS',34.4,-3.45,2,1.8,.17); word('BUS',70.6,-3.45,2,1.8,.17)
def arrow(s,w,right=False):
    stroke(s,w,s+2.3,w,.16)
    for k in range(6): stroke(s+2.3+k*.2,w-.45*(1-k/6),s+2.3+k*.2,w+.45*(1-k/6),.21)
    if right:
        stroke(s+.9,w,s+1.5,w-.6,.15)
        for k in range(4): stroke(s+1.5-.32*(1-k/4),w-.6-k*.14,s+1.5+.32*(1-k/4),w-.6-k*.14,.15)
arrow(83.6,-.45); arrow(84.5,-3.2,True); arrow(96,-.45)
for k in range(9): stroke(73,.12+k*.21,75.3,.12+k*.21,.22)   # the 30 on its white square
word('30',73.55,.95,1.2,1.15,.23,3)
T['paint']=paint

# trees: the hackberries here are old and nearly meet over the street
code=list(botany[KEY]); trees=T['trees']; near=lambda s,w:[i for i,(x,z,_) in enumerate(trees) if abs(sw(x/10,z/10)[0]-s)<1 and abs(sw(x/10,z/10)[1]-w)<1]
if not near(41,5.7): trees.append([*dm(41,5.7),0]); code.append('h')
for i,(x,z,_) in enumerate(trees):
    s,w=sw(x/10,z/10)
    if here((s,w),28,108) and code[i]=='h' and not (abs(s-41)<1 and w>0): code[i]='k'
botany[KEY]=''.join(code)
# lamps: pale posts with a round head on a fork
for l in T['lamps']:
    if here(sw(l[0]/10,l[1]/10),20,112): l[3:]=[3]
# furniture: the stop before the gyms, no tables where the pavement is bare, containers on the corner
th=T['things']; keep=lambda k,f:[r for r in th.get(k,[]) if f(*sw(r[0]/10,r[1]/10))]
th['bus']=[[*dm(53.5,-6.6),*r[2:]] if here(sw(r[0]/10,r[1]/10),45,62) and r[3]<0 else r for r in th['bus']]
th['table']=keep('table',lambda s,w:not(here((s,w),75,100) and (w>0 or s<82)))
th['bins']=[r for r in th.get('bins',[]) if not here(sw(r[0]/10,r[1]/10),12,17,14)]+[[*dm(15.7,-11),-1.571,0],[*dm(14.3,-12.4),-1.571,0]]
pk=T['park']; along,across=2.356,.785
for k in list(pk): pk[k]=[r for r in pk[k] if not here(sw(r[0]/10,r[1]/10),45,100)]
for k,s,w,a in [('hatch',60.5,4.3,along),('suv',75,4.3,along),('hatch',80.6,4.25,along),('moto',53.9,5.95,across),('moto',54.8,5.95,across),('moto',88.3,4.1,across),('moto',89.2,4.1,across),('moto',90.2,4.1,across)]:
    pk[k].append([*dm(s,w),a])
put=lambda p,d:p.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False))
old=(W/'botany.json').read_text(); put(F,world); (W/'botany.json').write_text(json.dumps(botany,separators=(',',':'))+('\n' if old.endswith('\n') else ''))
print(len(paint),'strokes,',len(T['dotted']),'bars as squares,',''.join(code).count('k'),'old hackberries')
