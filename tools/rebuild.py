"""Rebuilds a city from its sources, step by step, as cities/<city>/rebuild.toml lists them.

    uv run --project tools python tools/rebuild.py <city> [--list]

A run goes on where the last one stopped: a step that has finished is not run again. What each step says is kept in
<work>/log/<step>.log. --list shows the steps and which are done, without running any.
    --from STEP      runs STEP and all after it again
    --only STEP...   runs just these
    --with STEP...   runs these optional steps too, in their place
    --fresh          forgets what is done and starts over
    --set NAME=VALUE changes a value of [vars], such as work=/somewhere/else"""
import argparse,os,re,subprocess,sys,time,tomllib
from pathlib import Path
from repo import ROOT

def load(city,changes=()):
    """The file of a city, with {name} in the steps filled in from [vars]."""
    path=Path(ROOT)/'cities'/city/'rebuild.toml'
    if not path.exists():
        cities=sorted(p.parent.name for p in Path(ROOT).glob('cities/*/rebuild.toml'))
        raise SystemExit(f'No cities/{city}/rebuild.toml. There is one for: {", ".join(cities)}')
    book=tomllib.loads(path.read_text()); values=dict(book.get('vars',{}))
    for change in changes:
        name,_,value=change.partition('=')
        if name not in values: raise SystemExit(f'--set {change}: there is no {name} in [vars]')
        values[name]=value
    def fill(text):
        def one(m):
            if m[1] not in values: raise SystemExit(f'cities/{city}/rebuild.toml: no {m[0]} in [vars]')
            return str(values[m[1]])
        return re.sub(r'(?<!\$)\{([a-z_]+)\}',one,text)
    steps=[dict(s,run=fill(s['run']).strip(),needs=[fill(n) for n in s.get('needs',[])]) for s in book['step']]
    if len({s['name'] for s in steps})!=len(steps): raise SystemExit(f'cities/{city}/rebuild.toml: two steps of one name')
    return dict(steps=steps,env=book.get('env',{}),work=fill('{work}'))

def plan(steps,done,start=None,only=(),extra=()):
    """The names to run, in the file's order."""
    names=[s['name'] for s in steps]
    for name in [*([start] if start else []),*only,*extra]:
        if name not in names: raise SystemExit(f'No step {name}. There are: {", ".join(names)}')
    if only: return [n for n in names if n in only]
    wanted=[s['name'] for s in steps if not s.get('optional') or s['name'] in extra]
    if start: return [n for n in names[names.index(start):] if n in wanted or n==start]
    return [n for n in wanted if n not in done]

def execute(step,city,env,log):
    """One step, from the top of the repository. Its output goes to the screen and to `log`."""
    env={**os.environ,**env,'CITY':city,'PYTHONUNBUFFERED':'1','PYTHON':sys.executable,'PATH':os.path.dirname(sys.executable)+os.pathsep+os.environ.get('PATH','')}
    with open(log,'wb') as out,subprocess.Popen(['sh','-ec',step['run']],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT) as run:
        for line in run.stdout:
            out.write(line); out.flush(); print(line.decode(errors='replace'),end='',flush=True)
    return run.returncode

def main(argv):
    a=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('city'); a.add_argument('--list',action='store_true'); a.add_argument('--fresh',action='store_true'); a.add_argument('--from',dest='start')
    a.add_argument('--only',nargs='+',default=[]); a.add_argument('--with',dest='extra',nargs='+',default=[]); a.add_argument('--set',dest='changes',action='append',default=[])
    o=a.parse_args(argv)
    book=load(o.city,o.changes); steps={s['name']:s for s in book['steps']}; order=list(steps)
    logs=Path(ROOT)/book['work']/'log'; record=logs/'done'
    done=[] if o.fresh or not record.exists() else record.read_text().split()
    todo=plan(book['steps'],done,o.start,o.only,o.extra)
    if o.list:
        for s in book['steps']:
            mark='done' if s['name'] in done else 'next' if s['name'] in todo else '    '
            print(f"{mark}  {s['name']:12} {s.get('about','')}"+(f"   (optional: {s['optional']})" if s.get('optional') else ''))
        return 0
    if not todo: print('All steps are done. --fresh starts over, --from STEP runs from there.'); return 0
    # what a person has to fetch: better to hear of it now than an hour in
    missing=[(n,need) for n in todo for need in steps[n]['needs'] if not (Path(ROOT)/need).exists()]
    if missing:
        print('Not there yet:',*(f'  {need}   (for {n})' for n,need in missing),f'cities/{o.city}/rebuild.toml says where each comes from.',sep='\n'); return 1
    logs.mkdir(parents=True,exist_ok=True)
    # what is run again is not done until it has finished again, nor is anything after it (but --only says to leave the rest be)
    again=set(todo) if o.only else set(order[min(map(order.index,todo)):])
    done=[n for n in done if n not in again]
    keep=lambda: record.write_text(''.join(n+'\n' for n in done))
    keep()
    for n in todo:
        print(f'=== {n}: {steps[n].get("about","")}',flush=True); began=time.time()
        code=execute(steps[n],o.city,book['env'],logs/f'{n}.log')
        if code:
            print(f'=== {n} failed ({code}). Its output is in {logs/n}.log. Run the same command again to go on from here.'); return 1
        done.append(n); keep()
        print(f'=== {n}: {time.time()-began:.0f} s',flush=True)
    return 0

if __name__=='__main__':
    sys.exit(main(sys.argv[1:]))
