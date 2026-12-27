"""The names of the bus stops as OpenStreetMap has them, in the game's metres. Usage: python tools/osm_stops.py infrastructure.json osm_stops.json
infrastructure.json comes from tools/fetch_overture.py (OpenStreetMap contributors, ODbL); tools/bus_names.mjs reads what this writes."""
import json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import frame as G
out=[]
for r in json.load(open(sys.argv[1]))['rows']:
    name=(r.get('names') or {}).get('primary')
    if r.get('class')=='bus_stop' and name:
        p=G.geom(r).centroid; out.append([round(p.x,1),round(p.y,1),name.strip()])
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'named stops')
