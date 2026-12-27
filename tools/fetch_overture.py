"""Pull one bounding box out of Overture Maps' public GeoParquet.
python fetch_overture.py outdir W S E N [layer ...]"""
import sys,io,re,json,os,requests,threading
from concurrent.futures import ThreadPoolExecutor
import pyarrow.parquet as pq, pyarrow as pa
from shapely import wkb
from shapely.geometry import mapping
H='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com'
out=sys.argv[1]; W,S,E,N=map(float,sys.argv[2:6]); only=sys.argv[6:]
loc=threading.local()
def sess():
    if not hasattr(loc,'s'): loc.s=requests.Session()
    return loc.s
def rng(k,a,b):
    for i in range(4):
        try:
            r=sess().get(f'{H}/{k}',headers={'Range':f'bytes={a}-{b-1}'},timeout=30); r.raise_for_status(); return r.content
        except Exception:
            if i==3: raise
class RF(io.RawIOBase):
    def __init__(s,k,n,tail): s.k,s.n,s.p,s.tail=k,n,0,tail
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,c=-1):
        e=s.n if c<0 else min(s.n,s.p+c); a=s.p; s.p=e; t=s.n-len(s.tail)
        return s.tail[a-t:e-t] if a>=t else rng(s.k,a,e) if e>a else b''
def ls(p):
    r=[];tok=None
    while True:
        q={'list-type':'2','prefix':p}
        if tok:q['continuation-token']=tok
        t=sess().get(H+'/',params=q,timeout=30).text
        r+=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)',t)]
        m=re.search(r'<NextContinuationToken>([^<]+)',t)
        if not m:return r
        tok=m[1]
t=sess().get(H+'/',params={'list-type':'2','prefix':'release/','delimiter':'/'},timeout=30).text
rel=sorted(re.findall(r'<Prefix>release/([^/<]+)/',t))[-1]
def clean(o):
    if isinstance(o,dict): return {k:clean(v) for k,v in o.items() if v is not None}
    if isinstance(o,(list,tuple)): return [clean(x) for x in o]
    return o if isinstance(o,(str,int,float,bool,type(None))) else str(o)
def one(a):
    k,n=a; tail=rng(k,max(0,n-1500000),n); f=pq.ParquetFile(pa.PythonFile(RF(k,n,tail),'r')); m=f.metadata
    ix={m.schema.column(i).path:i for i in range(m.num_columns)}; rows=[]
    for g in range(m.num_row_groups):
        G=m.row_group(g); st=lambda c:G.column(ix['bbox.'+c]).statistics
        if st('xmin').min>E or st('xmax').max<W or st('ymin').min>N or st('ymax').max<S: continue
        for r in f.read_row_group(g).to_pylist():
            b=r['bbox']
            if b['xmin']>E or b['xmax']<W or b['ymin']>N or b['ymax']<S: continue
            r['geometry']=mapping(wkb.loads(r['geometry'])); rows.append(clean(r))
    return rows
os.makedirs(out,exist_ok=True)
T={'segment':'transportation/type=segment','building':'buildings/type=building','building_part':'buildings/type=building_part','land':'base/type=land','land_use':'base/type=land_use','water':'base/type=water','infrastructure':'base/type=infrastructure','place':'places/type=place','division_area':'divisions/type=division_area'}
for name,p in T.items():
    if only and name not in only: continue
    fs=ls(f'release/{rel}/theme={p}/')
    with ThreadPoolExecutor(16) as ex: rows=[r for x in ex.map(one,fs) for r in x]
    json.dump({'release':rel,'rows':rows},open(f'{out}/{name}.json','w')); print(rel,name,len(fs),'files',len(rows),'rows',flush=True)
