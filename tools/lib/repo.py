"""Where the repository is. A script never counts its own way up to it."""
from pathlib import Path
ROOT=str(Path(__file__).resolve().parents[2])

def own(city,name):
    """The city's own way of doing what tools/world/build_<name>.py does: its cities/<city>/tools/<name>.py, or None."""
    import importlib.util,os
    path=os.path.join(ROOT,'cities',city,'tools',f'{name}.py')
    if not os.path.exists(path): return None
    spec=importlib.util.spec_from_file_location(f'{name}_{city}',path); found=importlib.util.module_from_spec(spec); spec.loader.exec_module(found)
    return found

def known(name,otherwise=()):
    """What is known by hand of the city in CITY, from cities/<city>/known.json, or `otherwise`."""
    import json,os
    path=Path(ROOT)/'cities'/(os.environ.get('CITY') or 'barcelona')/'known.json'
    return json.loads(path.read_text()).get(name,otherwise) if path.exists() else otherwise

def world(city=None):
    """The folder of a city's squares, of `city` or of the one in CITY: Barcelona's is public/world."""
    import os
    city=city or os.environ.get('CITY') or 'barcelona'
    return os.path.join(ROOT,*(() if city=='barcelona' else ('cities',city)),'public','world')
