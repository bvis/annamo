"""Are all squares of a city there, each once and in its file?

    python tools/checks/check_tiles.py FOLDER INDEX [--before]

FOLDER holds the files of the squares, INDEX is a plan.json or city.json that lists them in `tiles`. --before also
asks that no square has the roads of the Rondas yet."""
import argparse,json
from pathlib import Path

def check_tiles(folder,index,before=False):
    tiles=json.loads(Path(index).read_text())['tiles']
    if not tiles: raise ValueError(f'No tiles in {index}')
    expected={f'{i}_{j}' for i,j in tiles}; seen=set()
    for path in Path(folder).glob('[-0-9]*_*.json'):
        for key,tile in json.loads(path.read_text()).items():
            i,j=map(int,key.split('_'))
            if key in seen or path.stem!=f'{i//2}_{j//2}': raise ValueError(f'Misplaced or duplicate tile {key} in {path}')
            if before and tile.get('road'): raise ValueError(f'{key} already has roads from the Rondas pass')
            seen.add(key)
    if expected!=seen: raise ValueError(f'{folder}: missing {sorted(expected-seen)[:8]}, unexpected {sorted(seen-expected)[:8]}')
    return len(seen)

if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('folder'); a.add_argument('index'); a.add_argument('--before',action='store_true')
    o=a.parse_args()
    print(check_tiles(o.folder,o.index,o.before),'tiles verified')
