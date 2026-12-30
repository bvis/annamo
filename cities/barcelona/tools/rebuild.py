"""Build the Barcelona core in a new directory. No writes to the published city."""
import argparse
from dataclasses import dataclass
from graphlib import TopologicalSorter
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
WORLD = 'public/world/'
PBF = 'Barcelona.osm.pbf'


@dataclass(frozen=True)
class Step:
    needs: str
    command: str
    inputs: str
    outputs: str


# Inputs are relative to the raw survey. Outputs are relative to the staging directory.
STEPS = {
    'plan': Step('', 'world/plan_city.py raw/bcn/segment.json raw/bcn/division_area.json raw/plan.json',
                 'bcn/segment.json bcn/division_area.json', 'raw/plan.json'),
    'heights': Step('plan', 'world/heights.py raw/mtm raw/relief.npz raw/plan.json raw/heights.npz',
                    'mtm relief.npz', 'raw/heights.npz'),
    'cut': Step('plan', 'world/cut_city.py raw/bcn raw/city raw/plan.json raw/cut',
                'city bcn/building.json bcn/building_part.json bcn/infrastructure.json bcn/land_use.json bcn/water.json', 'raw/cut'),
    'squares': Step('cut heights', 'world/build_all.sh @python raw squares', '', 'squares'),
    'trim': Step('squares', 'world/trim.py squares raw/plan.json raw/bcn/division_area.json raw/bcn/land_use.json trimmed',
                 '', 'trimmed/plan.json'),
    'audit': Step('trim', 'world/audit.py trimmed --fix', '', 'trimmed'),
    'map': Step('audit', 'world/build_far.py trimmed/plan.json raw/heights.npz raw/relief.npz raw/ortho.webp trimmed public/world',
                'ortho.webp ortho.webp.json', 'public/world/city.json public/world/heights.json'),
    'facades': Step('map', 'world/facades.py trimmed public/world/facades.json', '', WORLD+'facades.json'),
    'floors': Step('map', '../cities/barcelona/tools/restore_floors.py', '', WORLD+'city.json'),
    'lights': Step('floors', 'passes/build_lamps.py', '', WORLD+'lights.json'),
    'trees': Step('floors', 'world/build_botany.py botany', '', WORLD+'botany.json'),
    'gaps': Step('lights trees', 'passes/fill_gaps.py raw/Barcelona.osm.pbf raw/footprints/*.csv.gz',
                 PBF+' footprints/*.csv.gz', WORLD+'lights.json'),
    'ground': Step('gaps', 'passes/restand.py', '', WORLD+'heights.json'),
    'places': Step('ground', 'world/build_places.py raw/Barcelona.osm.pbf', PBF, WORLD+'places.json'),
    'uses': Step('places facades', 'world/build_uses.py raw/Barcelona.osm.pbf raw/catastro.parquet raw/cert*.json raw/eq-*.json',
                 'catastro.parquet cert*.json eq-*.json', WORLD+'ages.json '+WORLD+'uses.json'),
    'port': Step('map', '../cities/barcelona/tools/port.py raw/bcn', '', WORLD+'port.json'),
    'industry': Step('port', 'world/industry.py raw/bcn', '', WORLD+'industry.json'),
    'structures': Step('uses industry', 'passes/small_structures.py raw/bcn/building.json --write', '', WORLD+'ages.json'),
    'before': Step('structures', 'passes/restand.py', '', WORLD+'ages.json'),
    'rondas': Step('before', 'world/rondas/build.sh', PBF, '.rondas/after/heights.json'),
    'tours': Step('map', 'world/build_tours.py raw/Barcelona.osm.pbf', PBF, WORLD+'tours.json'),
    'forest': Step('map', 'world/forest.py raw/bcn', 'bcn/land.json', WORLD+'forest.json'),
    'core': Step('rondas tours forest', 'passes/build_lamps.py', '', WORLD+'lights.json'),
}


def order(target):
    graph = {}
    def add(name):
        if name not in graph:
            graph[name] = STEPS[name].needs.split()
            for dep in graph[name]:
                add(dep)
    add(target)
    return list(TopologicalSorter(graph).static_order())


def check_tiles(folder, index, before=False):
    tiles = json.loads(index.read_text())['tiles']
    if not tiles:
        raise ValueError(f'No tiles in {index}')
    expected = {f'{i}_{j}' for i, j in tiles}
    seen = set()
    for path in folder.glob('[-0-9]*_*.json'):
        for key, tile in json.loads(path.read_text()).items():
            i, j = map(int, key.split('_'))
            if key in seen or path.stem != f'{i//2}_{j//2}':
                raise ValueError(f'Misplaced or duplicate tile {key} in {path}')
            if before and tile.get('road'):
                raise ValueError(f'{key} already has roads from the Rondas pass')
            seen.add(key)
    if expected != seen:
        raise ValueError(f'{folder}: missing {sorted(expected-seen)[:8]}, unexpected {sorted(seen-expected)[:8]}')
    return len(seen)


def inputs(plan):
    return sorted({item for name in plan for item in STEPS[name].inputs.split()})


def missing(raw, plan):
    return [item for item in inputs(plan) if not any(raw.glob(item))]


def stage(out, raw, plan):
    out.mkdir(parents=True, exist_ok=False)
    for folder in ('tools', 'cities/barcelona', 'src/landmarks'):
        shutil.copytree(ROOT/folder, out/folder, ignore=shutil.ignore_patterns('.venv', '__pycache__', 'node_modules'))
    (out/'data').mkdir()
    for f in (ROOT/'data').glob('*'):
        if f.is_file():
            shutil.copy2(f, out/'data'/f.name)
    (out/'raw').mkdir()
    for name in sorted({p.split('/')[0] for p in inputs(plan)}):
        for f in raw.glob(name):
            (out/'raw'/f.name).symlink_to(f)
    if 'trees' in plan and (raw/'botany').is_dir():
        shutil.copytree(raw/'botany', out/'botany')
    if 'before' in plan:
        (out/'.rondas').mkdir()
        (out/'.rondas'/PBF).symlink_to(raw/PBF)
        if (raw/'rondas/mtm').is_dir():
            shutil.copytree(raw/'rondas/mtm', out/'.rondas/mtm')


def run(out, plan):
    paths = [str(out/'tools'/d) for d in ('lib', 'fetch', 'world', 'passes', 'assets', 'transit', 'checks')]
    env = dict(os.environ, CITY='barcelona', PYTHONPATH=os.pathsep.join(paths),
               PYTHON=sys.executable, RONDAS_WORK=str(out/'.rondas'), PYTHONHASHSEED='0')
    world = out/WORLD
    for name in plan:
        step = STEPS[name]
        script, *args = step.command.split()
        command = ['bash' if script.endswith('.sh') else sys.executable, 'tools/'+script]
        for arg in args:
            if '*' in arg:
                command.extend(str(f) for f in sorted(out.glob(arg)))
            else:
                command.append(sys.executable if arg == '@python' else arg)
        print('==', name, *command, flush=True)
        subprocess.run(command, cwd=out, env=env, check=True)
        for item in step.outputs.split():
            path = out/item
            if not path.exists() or (path.is_file() and not path.stat().st_size):
                raise ValueError(f'{name} did not produce {item}')
            if path.suffix == '.json':
                json.loads(path.read_text())
        if name == 'plan' and 'heights' in plan:
            sheets = json.loads((out/'raw/plan.json').read_text())['mtm']
            missing_sheets = [f'{i}_{j}' for i,j in sheets if not (out/f'raw/mtm/{i}_{j}.json').is_file()]
            if missing_sheets:
                raise ValueError(f'Missing municipal sheets: {missing_sheets[:8]}')
        if name == 'squares':
            check_tiles(out/'squares', out/'raw/plan.json')
        if name in ('trim', 'audit'):
            check_tiles(out/'trimmed', out/'trimmed/plan.json')
        if name in ('map', 'before', 'rondas', 'core'):
            check_tiles(world, world/'city.json', before=name == 'before')
        if name == 'before':
            shutil.copytree(world, out/'.rondas/before')
        with (out/'completed.log').open('a') as log:
            print(name, file=log)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', choices=[*STEPS, 'verify'], nargs='?', default='core')
    parser.add_argument('--raw', type=Path, default=ROOT/'data/raw')
    parser.add_argument('--world', type=Path, default=ROOT/WORLD)
    parser.add_argument('--before', action='store_true', help='Reject already-built Rondas in a snapshot')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--build', type=Path, metavar='NEW_DIRECTORY')
    args = parser.parse_args()
    if args.target == 'verify':
        print(check_tiles(args.world, args.world/'city.json', args.before), 'tiles verified')
        return
    plan = order(args.target)
    for name in plan:
        step = STEPS[name]
        print(f'{name} [{step.needs}] {step.command} -> {step.outputs}')
    print('Required survey inputs:', *inputs(plan))
    if args.check or args.build:
        raw = args.raw.resolve()
        absent = missing(raw, plan)
        if absent:
            parser.error('Missing survey inputs: '+', '.join(absent))
        if args.build:
            out = args.build.resolve()
            if any(out.is_relative_to(ROOT/d) for d in ('tools','cities/barcelona','src/landmarks')):
                parser.error('Choose an output outside the source folders')
            stage(out, raw, plan)
            run(out, plan)


if __name__ == '__main__':
    main()
