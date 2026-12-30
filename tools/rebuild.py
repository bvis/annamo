"""Rebuilds a city from its sources, step by step, as cities/<city>/rebuild.toml lists them.

    uv run --project tools python tools/rebuild.py <city> [--list] [--check] [--build NEW_DIRECTORY]

A run goes on where the last one stopped: a step that has finished is not run again. What each step says is kept in
<work>/log/<step>.log. Before it begins, a run looks whether the files are there that have to be fetched first, and
after each step whether that step left what it should.
    --list           shows the steps and which are done, without running any
    --check          says which fetched files are missing, without running anything
    --to STEP        runs just STEP and what it needs
    --from STEP      runs STEP and all after it again
    --only STEP...   runs just these
    --with STEP...   runs these optional steps too, in their place
    --fresh          forgets what is done and starts over
    --build DIR      builds in DIR, in a copy of the sources, and leaves the city as it is. Logs are in DIR/log.
                     A city with `apart = true` is only built this way.
    --set NAME=VALUE changes a value of [vars], such as work=/somewhere/else"""
import argparse,glob,json,os,re,shutil,subprocess,sys,time,tomllib
from pathlib import Path
from repo import ROOT

SOURCES=('tools','src','cities','public') # what a copy to build in is made of, besides the files of data/

def load(city,changes=(),apart=False):
    """The file of a city, with {name} in the steps filled in from [vars]. `apart`: the run is in a copy, so what
    was fetched is named from the root of the disk."""
    path=Path(ROOT)/'cities'/city/'rebuild.toml'
    if not path.exists():
        cities=sorted(p.parent.name for p in Path(ROOT).glob('cities/*/rebuild.toml'))
        raise SystemExit(f'No cities/{city}/rebuild.toml. There is one for: {", ".join(cities)}')
    book=tomllib.loads(path.read_text()); values=dict(book.get('vars',{}))
    for change in changes:
        name,_,value=change.partition('=')
        if name not in values: raise SystemExit(f'--set {change}: there is no {name} in [vars]')
        values[name]=value
    if apart: values['work']=str(Path(ROOT)/values['work'])
    def fill(text):
        def one(m):
            if m[1] not in values: raise SystemExit(f'cities/{city}/rebuild.toml: no {m[0]} in [vars]')
            return str(values[m[1]])
        return re.sub(r'(?<!\$)\{([a-z_]+)\}',one,text)
    steps=[]
    for s in book['step']:
        before=[steps[-1]['name']] if steps else []
        after=s.get('after',before)
        unknown=[n for n in after if n not in [t['name'] for t in steps]]
        if unknown: raise SystemExit(f'cities/{city}/rebuild.toml: {s["name"]} comes before {unknown[0]}, which it needs')
        steps.append(dict(s,after=after,run=fill(s['run']).strip(),needs=[fill(n) for n in s.get('needs',[])],outputs=[fill(n) for n in s.get('outputs',[])]))
    if len({s['name'] for s in steps})!=len(steps): raise SystemExit(f'cities/{city}/rebuild.toml: two steps of one name')
    return dict(steps=steps,env=book.get('env',{}),work=fill('{work}'),apart=book.get('apart',False))

def plan(steps,done,start=None,only=(),extra=(),to=None):
    """The names to run, in the file's order."""
    names=[s['name'] for s in steps]
    for name in [*([start] if start else []),*([to] if to else []),*only,*extra]:
        if name not in names: raise SystemExit(f'No step {name}. There are: {", ".join(names)}')
    if only: return [n for n in names if n in only]
    wanted=[s['name'] for s in steps if not s.get('optional') or s['name'] in extra]
    if to:
        need={to}
        for s in reversed(steps):
            if s['name'] in need: need.update(s.get('after',()))
        wanted=[n for n in names if n in need]
    if start: return [n for n in names[names.index(start):] if n in wanted or n==start]
    return [n for n in wanted if n not in done]

def missing(steps,root):
    """(step, file) for what has to be there before the run and is not."""
    return [(s['name'],need) for s in steps for need in s['needs'] if not glob.glob(need,root_dir=root)]

def wrong(step,root):
    """What a step should have left behind and did not."""
    for item in step['outputs']:
        path=Path(root)/item
        if not path.exists() or (path.is_file() and not path.stat().st_size): return f'{item} is not there'
        if path.is_file() and path.suffix=='.json':
            try: json.loads(path.read_text())
            except ValueError: return f'{item} is cut short or not JSON'

def stage(out,apart=False):
    """A copy of the sources to build in. A city built apart makes public/world anew, so it gets none; the others keep it, as some
    passes take their measure from Barcelona's finished squares."""
    out.mkdir(parents=True,exist_ok=True)
    skip=shutil.ignore_patterns('.venv','__pycache__','node_modules')
    def not_the_world(folder,names):
        return set(skip(folder,names))|({'world'} if apart and Path(folder)==Path(ROOT)/'public' else set())
    for folder in SOURCES:
        shutil.copytree(Path(ROOT)/folder,out/folder,ignore=not_the_world,dirs_exist_ok=True)
    (out/'data').mkdir(exist_ok=True)
    for f in [*(Path(ROOT)/'data').glob('*'),Path(ROOT)/'package.json']:
        if f.is_file(): shutil.copy2(f,out/f.relative_to(ROOT))
    if (Path(ROOT)/'node_modules').is_dir() and not (out/'node_modules').exists(): (out/'node_modules').symlink_to(Path(ROOT)/'node_modules')

def execute(step,city,env,log,root=ROOT):
    """One step, from the top of the repository or of its copy. Its output goes to the screen and to `log`."""
    env={**os.environ,**env,'CITY':city,'PYTHONUNBUFFERED':'1','PYTHON':sys.executable,'PATH':os.path.dirname(sys.executable)+os.pathsep+os.environ.get('PATH','')}
    # in a copy the scripts import each other from the copy, not from where uv installed them
    if str(root)!=str(ROOT): env['PYTHONPATH']=os.pathsep.join(str(Path(root)/'tools'/d) for d in ('lib','fetch','world','passes','assets','transit','checks'))
    with open(log,'wb') as out,subprocess.Popen(['sh','-ec',step['run']],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT) as run:
        for line in run.stdout:
            out.write(line); out.flush(); print(line.decode(errors='replace'),end='',flush=True)
    return run.returncode

def main(argv):
    a=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('city'); a.add_argument('--list',action='store_true'); a.add_argument('--check',action='store_true'); a.add_argument('--fresh',action='store_true')
    a.add_argument('--from',dest='start'); a.add_argument('--to'); a.add_argument('--only',nargs='+',default=[]); a.add_argument('--with',dest='extra',nargs='+',default=[])
    a.add_argument('--build',type=Path,metavar='DIR'); a.add_argument('--set',dest='changes',action='append',default=[])
    o=a.parse_args(argv)
    out=o.build.resolve() if o.build else None
    book=load(o.city,o.changes,apart=bool(out)); steps={s['name']:s for s in book['steps']}; order=list(steps)
    root=out or Path(ROOT)
    logs=out/'log' if out else root/book['work']/'log'; record=logs/'done'
    done=[] if o.fresh or not record.exists() else record.read_text().split()
    todo=plan(book['steps'],done,o.start,o.only,o.extra,o.to)
    if o.list:
        for s in book['steps']:
            mark='done' if s['name'] in done else 'next' if s['name'] in todo else '    '
            print(f"{mark}  {s['name']:12} {s.get('about','')}"+(f"   (optional: {s['optional']})" if s.get('optional') else ''))
        return 0
    if not todo and not o.check: print('All steps are done. --fresh starts over, --from STEP runs from there.'); return 0
    # what a person has to fetch: better to hear of it now than an hour in
    lacking=missing([steps[n] for n in todo],ROOT)
    if lacking:
        print('Not there yet:',*(f'  {need}   (for {n})' for n,need in lacking),f'cities/{o.city}/rebuild.toml and the README of the city say where each comes from.',sep='\n'); return 1
    if o.check: print('All that has to be fetched is there.'); return 0
    if book['apart'] and not out: print(f'{o.city} is built in a folder of its own: add --build NEW_DIRECTORY.'); return 1
    if out:
        if any(out.is_relative_to(Path(ROOT)/d) for d in SOURCES): print('--build: choose a folder outside the sources.'); return 1
        if not record.exists():
            if out.exists() and any(out.iterdir()): print(f'--build: {out} is not empty, and no build of this kind began there.'); return 1
            stage(out,book['apart'])
    logs.mkdir(parents=True,exist_ok=True)
    # what is run again is not done until it has finished again, nor is anything after it (but --only says to leave the rest be)
    again=set(todo) if o.only else set(order[min(map(order.index,todo)):])
    done=[n for n in done if n not in again]
    keep=lambda: record.write_text(''.join(n+'\n' for n in done))
    keep()
    for n in todo:
        print(f'=== {n}: {steps[n].get("about","")}',flush=True); began=time.time()
        code=execute(steps[n],o.city,book['env'],logs/f'{n}.log',root)
        short=None if code else wrong(steps[n],root)
        if code or short:
            print(f'=== {n} failed ({short or code}). Its output is in {logs/n}.log. Run the same command again to go on from here.'); return 1
        done.append(n); keep()
        print(f'=== {n}: {time.time()-began:.0f} s',flush=True)
    return 0

if __name__=='__main__':
    sys.exit(main(sys.argv[1:]))
