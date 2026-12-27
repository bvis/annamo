import json,urllib.request,os,sys,time,concurrent.futures as F
P=json.load(open('pose.json')); os.makedirs('img',exist_ok=True); D=json.load(open('meta.json')) if os.path.exists('meta.json') else {}
t0=time.time(); lim=float(sys.argv[1]); need=[i for i in P if not os.path.exists(f'img/{i}.jpg')]
def batch(b):
    if time.time()-t0>lim: return 0
    try: r=json.load(urllib.request.urlopen('https://graph.mapillary.com/?ids='+','.join(b)+'&fields=thumb_2048_url,computed_rotation,camera_parameters,camera_type,computed_geometry,creator,captured_at,width,height,computed_altitude',timeout=40))
    except Exception as e: print('api',str(e)[:80]); return 0
    n=0
    for i,d in r.items():
        if time.time()-t0>lim: break
        u=d.pop('thumb_2048_url',None)
        if not u: continue
        try: b2=urllib.request.urlopen(u,timeout=30).read()
        except Exception as e: print(str(e)[:80]); continue
        open(f'img/{i}.tmp','wb').write(b2); os.rename(f'img/{i}.tmp',f'img/{i}.jpg'); D[i]=d; n+=1
    return n
with F.ThreadPoolExecutor(12) as ex: n=sum(ex.map(batch,[need[i:i+20] for i in range(0,len(need),20)]))
json.dump(D,open('meta.json','w')); print('got',n,'of',len(need),'left',len(need)-n,round(time.time()-t0))
