"""Do the passes over finished squares still write the same on the whole of both cities? Run it before merging a change to them.

    uv run --project tools python tools/tests/compare_passes.py [REF] [PASS ...]

Runs each pass of tools/tests/runpasses.py with the tools of REF (origin/main) and with those on disk, each on its own copy of the squares put out of order,
and compares what was written, byte for byte. Nothing in the repository changes. The copies need some GB of disk and the run takes a while."""
import io,shutil,subprocess,sys,tarfile,tempfile
from pathlib import Path
import runpasses as P

def main(ref,names):
    bad=[]
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        packed=subprocess.run(['git','archive',ref,'tools'],cwd=P.ROOT,capture_output=True,check=True).stdout
        tarfile.open(fileobj=io.BytesIO(packed)).extractall(tmp/'ref',filter='data')
        for name in names:
            city=P.PASSES[name][0]; got=[]
            for side,tools in (('ref',tmp/'ref'/'tools'),('disk',P.TOOLS)):
                at=tmp/side/'tree'; work=tmp/side/'work'
                worlds={c:P.ROOT/P.WORLDS[c] for c in {'barcelona',city}}
                P.tree(at,tools,worlds)
                for c in worlds: P.disturb(at/P.WORLDS[c])
                P.downloads(work,at,city)
                try: got.append(P.run(name,at,work)[1])
                except RuntimeError as e: got.append(str(e).replace(str(tmp/side),''))
                shutil.rmtree(at); shutil.rmtree(work)
            old,new=got
            if isinstance(old,str) or isinstance(new,str): result='fails: '+(new if isinstance(new,str) else old)[-800:]; bad.append(name)
            elif old!=new: result='differs in '+', '.join(sorted(f for f in {*old,*new} if old.get(f)!=new.get(f))[:8]); bad.append(name)
            else: result=f'the same ({len(new)} files written)'
            print(f'{name}: {result}',flush=True)
    return bool(bad)

if __name__=='__main__':
    args=sys.argv[1:]; ref=args.pop(0) if args and args[0] not in P.PASSES else 'origin/main'
    sys.exit(main(ref,args or list(P.PASSES)))
