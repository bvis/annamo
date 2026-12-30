"""Barcelona's transit comes another way, with feeds of four operators and rails from an OpenStreetMap extract: it overrides
tools/world/build_transit.py, which runs this.

python tools/world/build_transit.py metro CACHE              subway.json; CACHE keeps what was fetched from Overture
python tools/world/build_transit.py lines CACHE [--add]      metro.json, buses.json (buses.py here)
python tools/world/build_transit.py trams 1003.zip 1004.zip  tram.json from TRAM's GTFS of the Mobility Database (trams.py here)
python tools/world/build_transit.py tracks Barcelona.osm.pbf trams onto their rails, and platforms.json; after trams (tram_tracks.py here)
"""
import json,os,pickle,runpy,sys
from pathlib import Path
from repo import ROOT,world
import metro_lines

HERE=os.path.dirname(os.path.abspath(__file__))
RELEASE = '2026-12-16.0'
BOX = (1.95, 41.26, 2.32, 41.52)
SCRIPTS={'lines':'buses.py','trams':'trams.py','tracks':'tram_tracks.py'}

def fetch(cache):
    f = cache/f'metro-{RELEASE}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    import os, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    F, (a, b, c, d) = pc.field, BOX
    inside = (F('bbox', 'xmin') < c) & (F('bbox', 'xmax') > a) & (F('bbox', 'ymin') < d) & (F('bbox', 'ymax') > b)
    get = lambda where, what, cols: ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/{where}', filesystem=s3, format='parquet').to_table(filter=inside & what, columns=cols).to_pylist()
    rails = get('theme=transportation/type=segment', F('subtype') == 'rail', ['id', 'class', 'names', 'geometry', 'level_rules', 'connectors'])
    spots = get('theme=base/type=infrastructure', (F('subtype') == 'transit') & F('class').isin(['platform', 'subway_station']), ['class', 'names', 'geometry', 'level', 'source_tags'])
    cache.mkdir(parents=True, exist_ok=True); f.write_bytes(pickle.dumps((rails, spots))); return rails, spots

def build(args):
    part,rest=(args[0],args[1:]) if args else (None,[])
    if part=='metro' and len(rest)==1:
        with open(os.path.join(ROOT,'cities','barcelona','transit.json')) as f: known=json.load(f)
        metro_lines.build(*fetch(Path(rest[0])),known['lines'],os.path.join(world('barcelona'),'subway.json'),known['street'])
    elif part in SCRIPTS and rest:
        script=os.path.join(HERE,SCRIPTS[part]); argv=sys.argv; sys.argv=[script,*rest]
        try: runpy.run_path(script,run_name='__main__')
        finally: sys.argv=argv
    else: sys.exit(__doc__)
