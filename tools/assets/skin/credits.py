# lists in public/PHOTOS.md every photograph that ended up on a house front, with its author:  credits.py area "words about it"
from lib import *
import glob
AREA,WORDS=sys.argv[1:3]; HERE=os.path.dirname(os.path.abspath(__file__))+'/areas/'; K=json.load(open(D+'packed.json')); use=C.defaultdict(set); K=K if isinstance(K,dict) else {'':K}
for a,l in K.items():
    W=os.environ['SKIN_'+a.upper()].rstrip('/')+'/' if a else D; who={p['id']:p['creator']['username'] for p in json.load(open(W+'panos.json'))}
    for q in l:
        z=np.load(f'{W}o/{q}.npz')
        for i,s in zip(z['ids'],z['su']):
            if s>.002: use[who[str(i)]].add(str(i))
json.dump(dict(words=WORDS,use={a:sorted(l) for a,l in use.items()}),open(HERE+AREA+'.photos.json','w'),separators=(',',':'))
allof=C.defaultdict(set); words=[]
for f in sorted(glob.glob(HERE+'*.photos.json')):
    d=json.load(open(f)); words.append(d['words'])
    for a,l in d['use'].items(): allof[a]|=set(l)
p=walls.R+'/public/PHOTOS.md'; t=open(p).read().split('\n## House fronts')[0].rstrip()+'\n'; n=len(set().union(*allof.values()))
t+=f"\n## House fronts\n`world/skin/*.webp` holds house fronts made from {n} Mapillary photographs: straightened, merged, color-balanced, and where a tree or a car stood in the way filled in from the floors above and below. {' '.join(words)} The photographs are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so are those files.\n"
for a,l in sorted(allof.items(),key=lambda a:-len(a[1])): t+=f"\n### {a}, {len(l)} photographs\n"+' '.join(f'[{i}](https://www.mapillary.com/app/?pKey={i})' for i in sorted(l))+'\n'
open(p,'w').write(t); print(n,{a:len(l) for a,l in allof.items()})
