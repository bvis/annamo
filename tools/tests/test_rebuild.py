"""tools/rebuild.py, what builds squares and checks them, and the files of the cities. Nothing is downloaded."""
import json,os,re,shlex,subprocess,sys
import pytest
import rebuild
from check_tiles import check_tiles
from repo import ROOT

@pytest.mark.parametrize('city',['barcelona','roma'])
def test_every_step_runs_scripts_that_are_there(city):
    steps=rebuild.load(city)['steps']
    words=[w for s in steps for w in shlex.split(s['run'],comments=True)]
    scripts=[w for w in words if re.fullmatch(r'(tools|cities|tests)/[\w/.]+\.(py|mjs|sh)',w)]
    assert len(scripts)>15 and 'tools/world/build_all.sh' in scripts
    assert [w for w in scripts if not os.path.exists(os.path.join(ROOT,w))]==[]

STEPS=[dict(name='a'),dict(name='b'),dict(name='extra',optional='why'),dict(name='c')]

def test_a_run_goes_on_where_the_last_stopped():
    assert rebuild.plan(STEPS,done=[])==['a','b','c']
    assert rebuild.plan(STEPS,done=['a'])==['b','c']
    assert rebuild.plan(STEPS,done=['a'],start='a')==['a','b','c']
    assert rebuild.plan(STEPS,done=[],extra=['extra'])==['a','b','extra','c']
    assert rebuild.plan(STEPS,done=['a','b','c'],only=['b'])==['b']
    with pytest.raises(SystemExit): rebuild.plan(STEPS,done=[],start='d')

def test_a_failed_step_is_run_again_and_the_finished_ones_are_not(tmp_path,monkeypatch):
    city=tmp_path/'cities'/'town'; city.mkdir(parents=True)
    (tmp_path/'tools').mkdir()
    (tmp_path/'tools/rebuild.toml').write_text('''[[step]]
name = "one"
run = "echo $CITY >> {work}/ran"
[[step]]
name = "two"
''')
    (city/'rebuild.toml').write_text('''[vars]
work = "w"
[step.two]
run = "test -f {work}/go; echo two >> {work}/ran"
''')
    monkeypatch.setattr(rebuild,'ROOT',str(tmp_path)); ran=tmp_path/'w'/'ran'
    assert rebuild.main(['town'])==1
    (tmp_path/'w'/'go').touch()
    assert rebuild.main(['town'])==0
    assert ran.read_text().split()==['town','two']
    assert (tmp_path/'w'/'log'/'two.log').exists()
    assert rebuild.main(['town','--from','one'])==0
    assert ran.read_text().split()==['town','two','town','two']

def test_a_city_has_the_steps_it_has_the_data_or_a_command_for(tmp_path,monkeypatch):
    city=tmp_path/'cities'/'town'; city.mkdir(parents=True); (tmp_path/'tools').mkdir()
    (tmp_path/'tools/rebuild.toml').write_text('''[[step]]
name = "all"
run = "echo {ov}"
[[step]]
name = "tours"
data = true
run = "echo tours"
[[step]]
name = "own"
[[step]]
name = "last"
run = "echo last"
''')
    monkeypatch.setattr(rebuild,'ROOT',str(tmp_path))
    def steps(text,*changes):
        (city/'rebuild.toml').write_text(text+'\n[vars]\nwork = "w"\nov = "{work}/ov"\n')
        return rebuild.load('town',changes)['steps']
    assert [s['name'] for s in steps('')]==['all','last']
    assert steps('')[1]['after']==['all'] # a step left out is not waited for
    assert steps('','work=elsewhere')[0]['run']=='echo elsewhere/ov'
    assert [s['name'] for s in steps('data = ["tours"]')]==['all','tours','last']
    mine=steps('[step.tours]\nrun = "echo mine"\n[step.own]\nrun = "echo own"')
    assert [s['run'] for s in mine][1:]==['echo mine','echo own','echo last']
    for wrong in ('data = ["tuors"]','[step.tuors]\nrun = "x"','[step.tours]\nneeds = ["x"]','[step.own]\nneeds = ["x"]','data = ["own"]'):
        with pytest.raises(SystemExit): steps(wrong)

def test_barcelona_takes_its_snapshot_just_before_the_rondas():
    steps=rebuild.load('barcelona')['steps']; everything=rebuild.plan(steps,[],to='core')
    assert everything==[s['name'] for s in steps]
    assert everything.index('uses')<everything.index('before')<everything.index('rondas')
    assert 'rondas' not in rebuild.plan(steps,[],to='map')
    assert rebuild.plan(steps,['plan'],to='heights')==['heights']

def test_a_missing_download_and_a_step_that_left_nothing_are_told(tmp_path):
    step=dict(name='a',needs=['in/*.csv','in/city'],outputs=['out.json'])
    assert rebuild.missing([step],tmp_path)==[('a','in/*.csv'),('a','in/city')]
    (tmp_path/'in/city').mkdir(parents=True); (tmp_path/'in/1.csv').write_text('')
    assert rebuild.missing([step],tmp_path)==[]
    assert rebuild.wrong(step,tmp_path)=='out.json is not there'
    (tmp_path/'out.json').write_text('{"cut')
    assert 'not JSON' in rebuild.wrong(step,tmp_path)
    (tmp_path/'out.json').write_text('{}')
    assert rebuild.wrong(step,tmp_path) is None

def test_the_copy_to_build_in_has_the_sources_and_no_built_city(tmp_path):
    rebuild.stage(tmp_path,apart=True)
    assert (tmp_path/'tools/lib/repo.py').is_file() and (tmp_path/'cities/barcelona/frame.json').is_file()
    assert not (tmp_path/'public/world').exists() and not (tmp_path/'data/raw').exists()

def test_squares_are_all_there_and_each_once(tmp_path):
    index=tmp_path/'city.json'; index.write_text(json.dumps({'tiles':[[-1,0]]}))
    with pytest.raises(ValueError): check_tiles(tmp_path,index)
    tile=tmp_path/'-1_0.json'; tile.write_text('{"-1_0": {}}')
    assert check_tiles(tmp_path,index,True)==1
    tile.write_text('{"-1_0": {"road": {"edges": []}}}')
    with pytest.raises(ValueError): check_tiles(tmp_path,index,True)
    tile.rename(tmp_path/'0_0.json')
    with pytest.raises(ValueError): check_tiles(tmp_path,index)

def test_a_square_that_fails_fails_the_build(tmp_path):
    (tmp_path/'plan.json').write_text('{"tiles":[[-1,0]]}')
    (tmp_path/'build_all.sh').write_bytes(open(os.path.join(ROOT,'tools/world/build_all.sh'),'rb').read())
    (tmp_path/'build_world.py').write_text('raise SystemExit(1)')
    command=['bash',str(tmp_path/'build_all.sh'),sys.executable,str(tmp_path),str(tmp_path/'squares')]
    assert subprocess.run(command,capture_output=True).returncode!=0
    assert 'failed -1 0' in (tmp_path/'squares/log/failed.txt').read_text()
