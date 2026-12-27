from lib import *
import glob
SEQ={(p['sfm_cluster']['id'],p['captured_at']):p['sequence'] for p in panos() if p.get('sfm_cluster')}; AT=C.defaultdict(list); [AT[k].append(t) for k,t in SEQ]
def key(k,x):
    """(sequence, time in ms) of a shot; the clouds write times in seconds, in ms or as the digits of the date"""
    import calendar; t=x['capture_time']
    if t>1e15: d=str(int(round(t))); t=calendar.timegm(tuple(int(d[a:b]) for a,b in((0,4),(4,6),(6,8),(8,10),(10,12),(12,14))))*1000+int(d[14:17])
    elif t<1e11: t*=1000
    t=round(t); n=min(AT[k],key=lambda a:abs(a-t),default=t); t=n if abs(n-t)<=12 else t; return SEQ.get((k,t)) or x.get('skey'),t
def clusters():
    """the point clouds that hold photographs of the area"""
    n=C.Counter(k for k,_ in SEQ); return [k for k,v in n.items() if v>1 and os.path.exists(f'{D}sfm/{k}.json')]
def cams(k):
    """the lens of every shot that is not a full round one"""
    d=json.load(open(f'{D}sfm/{k}.json'))[0]; o={}
    for x in d['shots'].values():
        c=d['cameras'][x['camera']]; t=c['projection_type']
        if t in('perspective','fisheye'): o[key(k,x)]=dict(type=t,w=c['width'],h=c['height'],f=c.get('focal',.85),k1=c.get('k1',0),k2=c.get('k2',0))
    return o
def cluster(k):
    d=json.load(open(f'{D}sfm/{k}.json'))[0]; r=d['reference_lla']; la0,lo0=r['latitude'],r['longitude']
    e2=.00669438; a=6378137; s=math.sin(math.radians(la0)); q=1-e2*s*s; mla=math.radians(1)*a*(1-e2)/q**1.5; mlo=math.radians(1)*a/math.sqrt(q)*math.cos(math.radians(la0))
    def w(X): X=np.asarray(X,float).reshape(-1,3); g=G.many(lo0+X[:,0]/mlo,la0+X[:,1]/mla); return np.column_stack([g,X[:,2]])   # x east, z south, height
    ids=[]; R={}; O=[]
    for x in d['shots'].values():
        i=key(k,x); ids.append(i); Q=cv2.Rodrigues(np.array(x['rotation'],float))[0]; R[i]=Q; O.append(-Q.T@np.array(x['translation'],float))
    p=np.array([v['coordinates'] for v in d['points'].values()]); return ids,R,w(O),w(p),np.array([v['color'] for v in d['points'].values()])
if __name__=='__main__':
    F,S=fronts(); P={(p['sequence'],p['captured_at']):p for p in panos()}
    for k in sys.argv[1:]:
        ids,R,O,X,col=cluster(k); print(k,len(ids),'cam height',O[:,2].min().round(1),O[:,2].max().round(1),'pts z pct',np.percentile(X[:,2]-np.median(O[:,2]),[1,5,25,50,75,95]).round(1))
        d=[(np.hypot(O[n,0]-P[i]['x'],O[n,1]-P[i]['z']),np.abs(R[i]-P[i]['R']).max()) for n,i in enumerate(ids) if i in P]; print('vs image fields: pos',np.percentile([a for a,_ in d],[50,100]).round(2),'rot',np.percentile([b for _,b in d],[50,100]).round(3))
        s=10; lo=O[:,:2].min(0)-28; hi=O[:,:2].max(0)+28; im=np.full((int((hi[1]-lo[1])*s),int((hi[0]-lo[0])*s),3),255,np.uint8); h=X[:,2]-np.median(O[:,2]); m=(h>1)&(h<14)
        for x,z in ((X[m][:,:2]-lo)*s).astype(int):
            if 0<=x<im.shape[1] and 0<=z<im.shape[0]: im[z,x]=im[z,x]*.45
        for f in F: cv2.line(im,tuple(int(v) for v in (f['p']-lo)*s),tuple(int(v) for v in (f['q']-lo)*s),(0,0,255),1)
        for x,z in ((O[:,:2]-lo)*s).astype(int): cv2.circle(im,(int(x),int(z)),3,(255,0,0),-1)
        cv2.imwrite(D+'cl.png',im); print(im.shape)
