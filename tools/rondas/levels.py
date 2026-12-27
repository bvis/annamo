# spot heights and kerb lines of the municipal map for every 400 m sheet the expressways touch
from paths import *
import sys,json,re,time,os,concurrent.futures as F,numpy as np; sys.path.insert(0,TOOLS); import fetch_mtm as M, frame as G
S=WORK; D=S+'mtm/'; os.makedirs(D,exist_ok=True); X=[w for w in json.load(open(S+'ways.json')) if w['t']['highway'] in('motorway','trunk','motorway_link','trunk_link') or w['t'].get('tunnel') in('yes','covered')]; C=set()
for o in X:
    p=np.array(o['p']); 
    for a,b in zip(p,p[1:]):
        n=max(1,int(np.hypot(*(b-a))//20)); 
        for k in range(n+1):
            q=a+(b-a)*k/n
            for d in((0,0),(30,0),(-30,0),(0,30),(0,-30)): e=G.utm(q[0]+d[0],q[1]+d[1]); C.add((int(e[0]//400),int(e[1]//400)))
def one(a):
    i,j=a; f=f'{D}{i}_{j}.json'
    if os.path.exists(f): return 0
    x0,y0=i*400,j*400; g=lambda x,y:(round(x0+x/4,2),round(y0+400-y/4,2))
    s=M.ask('WMSOROGRAFIA','Text_cota',x0,y0); L=[(*g(float(a),float(b)),t.strip()) for a,b,t in re.findall(r'<text x="([-\d.]+)" y="([-\d.]+)"[^>]*>([^<]*)',s)]
    s=M.ask('WMSVIALITAT','Linies_comunicacions',x0,y0); K=[[[g(*p) for p in r] for r in M.path(d)] for d in re.findall(r'<path id="[^"]*" d="([^"]*)"',s)]
    json.dump(dict(level=L,curb=K),open(f+'.p','w')); os.replace(f+'.p',f); return 1
print(len(C),'sheets',flush=True); t=time.time()
with F.ThreadPoolExecutor(3) as ex:
    for n,r in enumerate(ex.map(lambda a:(one(a)),sorted(C))): n%20 or print(n,round(time.time()-t),flush=True)
print('done',round(time.time()-t))
