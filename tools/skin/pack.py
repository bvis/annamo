# finished fronts -> photo sheets, and the list that hangs them on the houses:  pack.py ../../public/world area
# areas/<area>.json, judged by eye: yes and no overrule the mark (min); street: only the ground floor is good; lend, lend_<other area>: fronts clean enough
# to stand in, above the ground floor, for houses that nobody has photographed
from lib import *
import rectpack,glob
OUT,AREA=sys.argv[1:3]; HERE=os.path.dirname(os.path.abspath(__file__))+'/areas/'; CF=json.load(open(HERE+AREA+'.json')); PP=36; Z=2048; PAD=6; CUT=4.6; rnd=lambda *a:(hash(a)%100003)/100003
F,S=fronts(); R={r['q']:r for r in json.load(open(D+'marks.json'))}; no,yes,street=set(CF['no']),set(CF['yes']),[q for q in CF.get('street',[]) if q in R]
K=[q for q,r in R.items() if q not in no and (r['mark']>=CF['min'] or q in yes) and F[q]['L']>2.8]
def even(a):   # takes the purple cast off some cameras' pictures, and brings very dark and very pale ones halfway to the rest
    L=cv2.cvtColor(a.astype(np.float32)/255,cv2.COLOR_BGR2LAB); m=np.median(L.reshape(-1,3),0); cast=max(0,m[1]-1.5) if m[2]<6 else 0
    if cast: L[...,1]-=cast; L[...,2]+=min(cast,max(0,3-m[2]))
    t=np.clip(m[0],56,74); g=np.log(np.clip((m[0]+t)/200,.05,.97))/np.log(np.clip(m[0]/100,.05,.97)); L[...,0]=100*np.clip(L[...,0]/100,0,1)**g
    return np.clip(cv2.cvtColor(L,cv2.COLOR_LAB2BGR)*255,0,255).astype(np.uint8)
def wall(a): h=a.shape[0]; b=a[int(h*.12):max(int(h*.8),int(h*.12)+1)].reshape(-1,3); l=b.mean(-1); m=np.median(b[l>=np.percentile(l,45)],0); return '#%02x%02x%02x'%tuple(int(v) for v in m[::-1])
def order(l):   # neighbors one after another: halved again and again across the longer side
    if len(l)<3: return list(l)
    P=np.array([mid[q] for q in l]); l=[l[i] for i in np.argsort(P[:,int(np.ptp(P[:,1])>np.ptp(P[:,0]))])]; return order(l[:len(l)//2])+order(l[len(l)//2:])
def lay(items,bins):
    """items {key: picture}, in the order they should share sheets; gives (sheet, x, y) of each"""
    todo=list(items); pos={}
    while todo:
        n=min(len(todo),3); best=[]
        while n<=len(todo):
            p=rectpack.newPacker(rotation=False,mode=rectpack.PackingMode.Offline,pack_algo=rectpack.MaxRectsBssf); p.add_bin(Z,Z)
            for q in todo[:n]: p.add_rect(items[q].shape[1]+2*PAD,items[q].shape[0]+2*PAD,q)
            p.pack(); got=p.rect_list(); best=best or got
            if len(got)<n: break
            best=got; n+=1
        im=np.full((Z,Z,3),(120,136,148),np.uint8)
        for _,x,y,w,h,q in best: Y=Z-y-h; im[Y:Y+h,x:x+w]=cv2.copyMakeBorder(items[q],PAD,PAD,PAD,PAD,cv2.BORDER_REPLICATE); pos[q]=(len(bins),x+PAD,Y+PAD)
        bins.append(im); todo=[q for q in todo if q not in pos]
    return pos
def shrink(im,pp): k=min(pp/40,(Z-2*PAD)/im.shape[1],(Z-2*PAD)/im.shape[0]); return cv2.resize(im,(max(4,round(im.shape[1]*k)),max(4,round(im.shape[0]*k))),interpolation=cv2.INTER_AREA)
dm=lambda *v:[round(float(x)*10) for x in v]
bins=[]; mid={q:(F[q]['p']+F[q]['q'])/2 for q in range(len(F))}; pics={}
for q in order(K+[q for q in street if q not in K]):
    im=cv2.imread(f'{D}f/{q}.png'); pics[q]=even(shrink(im if q in K else im[-int(CUT*40):],PP))
pos=lay(pics,bins); tiles=C.defaultdict(list); own=len(bins); fr={}
for q,(n,x,y) in pos.items():
    f=F[q]; r=R[q]; h,w=pics[q].shape[:2]; true=q in K and r['seen'] and .72<r['real']/(f['h']+.9)<1.15; top=CUT if q not in K else r['real'] if true else f['h']+.9; drop=0 if q not in K else f['h']+.9-top
    tiles[f['key']].append([f['b'],*dm(*f['q'],*f['p'],top),n,x,y,x+w,y+h,*dm(drop,0),wall(pics[q]) if q in K else 0,0]); fr[q]=1
# ---- stand-ins
lent=0; LENT=[]
if 'lend' in CF:
    ONLY=json.load(open(D+'only.json')); seen=json.load(open(walls.R+'/public/world/facades.json')); pub={}; LD={}
    for s in SQ:
        for k,t in json.load(open(f'{walls.R}/public/world/{s}.json')).items():
            for u in t.get('units',[]): pub[u[2]]=max(pub.get(u[2],0),u[3])
    def lend(a,q,W,r):
        im=cv2.imread(f'{W}f/{q}.png'); H=im.shape[0]; per=r['per'] or 3.2; im=even(im[:H-int(4.8*40)]); g=cv2.GaussianBlur(im.astype(np.float32).mean(-1),(0,0),3); c=g.mean(0); c=(c-c.min())/(np.ptp(c)+1); LD[a,q]=dict(im=shrink(im,25),L=im.shape[1]/40,h=im.shape[0]/40,per=per,c=c,used=[])
    for q in CF['lend']: lend('',q,D,R[q])
    for k in CF:
        if k.startswith('lend_'):
            W=os.environ['SKIN_'+k[5:].upper()].rstrip('/')+'/'; O={r['q']:r for r in json.load(open(W+'marks.json'))}
            for q in CF[k]: lend(k[5:],q,W,O[q])
    byb=C.defaultdict(list); mine=C.defaultdict(list)
    for q in ONLY:
        f=F[q]; (mine if q in K else byb)[f['b']].append(q)
    use=[]
    def match(d,f,m):
        """how a front would wear the picture: cost, where it is cut from below, and from left to right"""
        want=f['h']+.9-CUT; k=max(0,round((d['h']-want)/d['per'])); h=d['h']-k*d['per']; sv=want/h
        if h<3 or not .8<sv<1.22: return None
        w=f['L']; sh=w/d['L']
        if not .34<sh<1.25: return None
        u=1.
        if sh<.88:   # cut where there is wall, not a window
            a=np.arange(max(.3,sh*.9),min(1,sh*1.13),.01); i=np.minimum((a*len(d['c'])).astype(int),len(d['c'])-1); u=float(a[np.argmax(d['c'][i]-1.2*np.abs(np.log(a/sh)))])
        return abs(math.log(sv))*2+abs(math.log(sh/u))*1.5+(1-u)*.35+.03*k,k*d['per']/d['h'],u
    for b in sorted(byb,key=lambda b:(-sum(F[q]['L'] for q in byb[b]),b)):
        if pub.get(b) or (str(b) in seen and b not in mine): continue
        Q=[q for q in byb[b] if 8<F[q]['h']<36 and F[q]['L']<24]; m=mid[Q[0]] if Q else None
        if not Q: continue
        best=None
        for key,d in LD.items():
            M=[match(d,F[q],m) for q in Q]; ok=[x for x in M if x]
            if not ok: continue
            c=sum(x[0] if x else 1.2 for x in M)/len(M)+.16*len(d['used'])**.8+sum(1.2 if (r_:=math.hypot(*(m-o)))<60 else .5 if r_<130 else .12 if r_<220 else 0 for o in d['used'])+.15*rnd(b,key[1])
            if key[0]=='' and F[key[1]]['b']==b: c-=9
            if best is None or c<best[0]: best=(c,key,M)
        if best and best[0]<3: 
            d=LD[best[1]]; d['used'].append(m); use+=[(q,best[1],x,b) for q,x in zip(Q,best[2]) if x]
    LENT=keys=[k for k,d in LD.items() if d['used']]; pp=lay({k:LD[k]['im'] for k in sorted(keys,key=lambda k:-LD[k]['im'].shape[0])},bins)
    for q,k,(c,v,u),b in use:
        f=F[q]; n,x,y=pp[k]; h,w=LD[k]['im'].shape[:2]; u0,u1=x,x+w*u; flip=rnd(b,5)<.5; u0,u1=(u1,u0) if flip else (u0,u1); tiles[f['key']].append([f['b'],*dm(*f['q'],*f['p'],f['h']+.9),n,round(u0),y,round(u1),round(y+h*(1-v)),*dm(0,CUT),wall(LD[k]['im']),1+int(rnd(b,9)*254)]); lent+=1
    print('lent fronts',lent,'from',len(keys),'pictures, each used',np.percentile([len(LD[k]['used']) for k in keys],[10,50,90,100]))
at=[]
for n in range(len(bins)):
    P=np.array([[ (r[1]+r[3])/20,(r[2]+r[4])/20] for l in tiles.values() for r in l if r[6]==n]); c=(P.min(0)+P.max(0))/2; at.append([round(float(c[0])),round(float(c[1])),round(float(np.hypot(*(P-c).T).max()))+8])
first=CF['first']; [os.remove(f'{OUT}/skin/{i}.webp') for i in range(first,first+60) if os.path.exists(f'{OUT}/skin/{i}.webp') and AREA!='sagrada']; tot=0
for n,im in enumerate(bins): cv2.imwrite(f'{OUT}/skin/{first+n}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,82]); tot+=os.path.getsize(f'{OUT}/skin/{first+n}.webp')
for l in tiles.values():
    for r in l: r[6]+=first
json.dump(dict(first=first,at=at,tiles=tiles),open(HERE+AREA+'.out.json','w'),separators=(',',':')); json.dump(dict({'':sorted(set(K+street)|{q for a,q in LENT if not a})},**{a:sorted(q for b,q in LENT if b==a) for a in {a for a,_ in LENT if a}}),open(D+'packed.json','w'))
# all areas together
at=[];tiles=C.defaultdict(list)
for f in sorted(glob.glob(HERE+'*.out.json'),key=lambda f:json.load(open(f)).get('first',0)):
    d=json.load(open(f)); at+=[None]*(d.get('first',0)-len(at))+d['at']
    for k,l in d['tiles'].items(): tiles[k]+=l
json.dump(dict(at=at,tiles=tiles),open(OUT+'/skins.json','w'),separators=(',',':'))
print(AREA,len(K),'whole fronts',round(sum(F[q]['L'] for q in K)),'m,',len([q for q in street if q not in K]),'ground floors; sheets',own,'+',len(bins)-own,round(tot/1e6,1),'MB; walls in area',round(sum(F[q]['L'] for q in json.load(open(D+'only.json')))) if os.path.exists(D+'only.json') else '')
