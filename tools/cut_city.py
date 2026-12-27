"""Cuts the base map and the inventories into the game's 800 m squares, so that each can be built on its own.
usage: python cut_city.py overture_dir city_dir plan.json out_dir"""
import sys,os,json,collections as C,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import frame as G
OV,CITY,PLAN,OUT=sys.argv[1:5]; K=800; MARGIN=240; want={(i//2,j//2) for i,j in json.load(open(PLAN))['tiles']}
def put(name,rows,B):   # B: box of each row
    o=C.defaultdict(list)
    for r,(a,b,c,d) in zip(rows,B):
        for i in range(int((a-MARGIN)//K),int((c+MARGIN)//K)+1):
            for j in range(int((b-MARGIN)//K),int((d+MARGIN)//K)+1):
                if (i,j) in want: o[i,j].append(r)
    for i,j in want: d=f'{OUT}/{i}_{j}'; os.makedirs(d,exist_ok=True); json.dump({'rows':o[i,j]},open(f'{d}/{name}.json','w'),separators=(',',':'))
    print(name,len(rows),flush=True)
for n in('segment','building','building_part','infrastructure','land_use','water'):
    R=json.load(open(f'{OV}/{n}.json'))['rows']; b=[r['bbox'] for r in R]; p=G.many(np.array([x['xmin'] for x in b]),np.array([x['ymax'] for x in b])); q=G.many(np.array([x['xmax'] for x in b]),np.array([x['ymin'] for x in b])); 
    if n=='segment':
        for r in R: r.pop('sources',None)
    put(n,R,np.concatenate([p,q],1))
for n,x,y in(('infraestructures-inventari-bancs','x_etrs89','y_etrs89'),('infraestructures-inventari-semafors','X_ETRS89','Y_ETRS89'),('arbrat-zona','x_etrs89','y_etrs89'),('arbrat-parcs','x_etrs89','y_etrs89'),('trams-aparcament-superficie','UTM_IX','UTM_IY')):
    if not os.path.exists(f'{CITY}/{n}.json'): continue   # not every city lists them
    R=[];E=[]
    for r in json.load(open(f'{CITY}/{n}.json'))['rows']:
        try: E.append((float(r[x]),float(r[y]))); R.append(r)
        except (TypeError,ValueError,KeyError): pass
    p=G.loc(E); put(n,R,np.concatenate([p,p],1))
