import os,json,urllib.request,os,time,concurrent.futures as F
os.chdir(os.environ['SKIN_WORK']); os.makedirs('img',exist_ok=True); P=json.load(open('panos.json')); W=set(json.load(open('want.json'))) if os.path.exists('want.json') else {p['id'] for p in P}; N=[p['id'] for p in P if p['id'] in W and not os.path.exists(f"img/{p['id']}.jpg")]; t0=time.time()
def g(i):
    for k in range(3):
        try:
            u=json.load(urllib.request.urlopen(f'https://graph.mapillary.com/{i}?fields=thumb_original_url',timeout=30))['thumb_original_url']; b=urllib.request.urlopen(u,timeout=90).read(); open(f'img/{i}.tmp','wb').write(b); os.rename(f'img/{i}.tmp',f'img/{i}.jpg'); return len(b)
        except Exception as e: err=str(e)[:90]; time.sleep(1+k)
    return err
n=0; mb=0; bad=[]
with F.ThreadPoolExecutor(10) as ex:
    for r in ex.map(g,N):
        n+=1
        if isinstance(r,int): mb+=r/1e6
        else: bad.append(r)
        if n%100==0: print(n,'of',len(N),round(mb),'MB',round(time.time()-t0),'s bad',len(bad),flush=True)
print('done',n,round(mb),'MB bad',len(bad),bad[:3],flush=True)
