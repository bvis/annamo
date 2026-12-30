import glob,inspect,json,os

from apply_fixes import STEPS,World
from repo import ROOT


def test_every_fix_names_steps_that_exist_with_what_they_take():
    files=glob.glob(os.path.join(ROOT,'cities','*','fixes','*.json'))
    assert files
    for path in files:
        with open(path,encoding='utf-8') as f: fixes=json.load(f)
        assert fixes['about'],path
        for step in fixes['steps']:
            given=dict(step); inspect.signature(STEPS[given.pop('do')]).bind(None,**given)


def test_a_square_is_written_back_as_it_was_read(tmp_path):
    (tmp_path/'0_0.json').write_text('{"1_1":{"trees":[[1,2,0]],"name":"Plaça"}}\n',encoding='utf-8')
    w=World(str(tmp_path)); assert w.square('1_1')['name']=='Plaça'; w.save()
    assert (tmp_path/'0_0.json').read_text(encoding='utf-8')=='{"1_1":{"trees":[[1,2,0]],"name":"Plaça"}}\n'
    assert w.square('9_9') is None
