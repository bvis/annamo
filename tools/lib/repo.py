"""Where the repository is. A script never counts its own way up to it."""
from pathlib import Path
ROOT=str(Path(__file__).resolve().parents[2])

def world(city=None):
    """The folder of a city's squares, of `city` or of the one in CITY: Barcelona's is public/world."""
    import os
    city=city or os.environ.get('CITY') or 'barcelona'
    return os.path.join(ROOT,*(() if city=='barcelona' else ('cities',city)),'public','world')
