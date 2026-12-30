"""Include lamps up to 14 metres outside each tile in its lighting field."""
import json
from pathlib import Path
from collections import defaultdict
from repo import world

root=Path(world())
borders=defaultdict(list)
for path in sorted(p for p in root.glob('*_*.json') if p.stem.replace('-','').replace('_','').isdigit()):
    if path.name.startswith('far'): continue
    for key,t in json.loads(path.read_text()).items():
        i,j=map(int,key.split('_'))
        for x,z,a,k in t.get('lamps',[]):
            for di in range((x-140)//4000,(x+140)//4000+1):
                for dj in range((z-140)//4000,(z+140)//4000+1):
                    if di or dj:
                        borders[f'{i+di}_{j+dj}'].append([(x-di*4000)/10,(z-dj*4000)/10,a,k])
(root/'lights.json').write_text(json.dumps(borders,separators=(',',':'))+'\n')
