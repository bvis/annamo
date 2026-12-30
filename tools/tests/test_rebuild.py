"""tools/rebuild.py and the files of the cities."""
import os,re,shlex
import pytest
import rebuild
from repo import ROOT

@pytest.mark.parametrize('city',['barcelona','roma'])
def test_every_step_runs_scripts_that_are_there(city):
    steps=rebuild.load(city)['steps']
    words=[w for s in steps for w in shlex.split(s['run'],comments=True)]
    scripts=[w for w in words if re.fullmatch(r'(tools|cities|tests)/[\w/.]+\.(py|mjs|sh)',w)]
    assert len(scripts)>15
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
    (city/'rebuild.toml').write_text('''[vars]
work = "w"
[[step]]
name = "one"
run = "echo $CITY >> {work}/ran"
[[step]]
name = "two"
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
