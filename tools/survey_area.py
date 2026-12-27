"""List ICGC sheets containing playable building volumes."""
import json
from pathlib import Path
import frame

sheets=set()
for file in Path('public/world').glob('*_*.json'):
    if not file.stem.replace('-','').replace('_','').isdigit(): continue
    for name,tile in json.loads(file.read_text()).items():
        x,z=[400*int(i) for i in name.split('_')]
        for unit in tile.get('units',[]):
            p=unit[6][0]
            e,n=frame.utm(x+p[0]/10,z+p[1]/10)
            sheets.add(int(e//1000)*1000+int(n//1000)-4000)
for key in sorted(sheets,key=lambda k:abs(k//1000-430)+abs(k%1000-582)): print(key)
