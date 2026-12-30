"""Each pass over finished squares writes, byte for byte, what it wrote before (docs/adr/0002-tools.md).

A 200 m square of Barcelona (fixtures/square) is put out of order and each pass is run on it (tools/tests/runpasses.py). fixtures/expected.json holds what it
said and a hash of each file it wrote. If a change is meant to alter what a pass writes, renew the file and commit it with the change:

    UPDATE=1 uv run --project tools --group lidar pytest -c tools/pyproject.toml tools/tests/test_passes.py"""
import hashlib,json,os
import pytest
import runpasses as P

SQUARE=P.TOOLS/'tests'/'fixtures'/'square'; EXPECTED=P.TOOLS/'tests'/'fixtures'/'expected.json'

@pytest.mark.parametrize('name',P.PASSES)
def test_pass(name,tmp_path):
    city=P.PASSES[name][0]; at=tmp_path/'tree'
    worlds={'barcelona':SQUARE,**({city:SQUARE} if city!='barcelona' else {})}
    P.tree(at,P.TOOLS,worlds)
    for c in worlds: P.disturb(at/P.WORLDS[c])
    P.downloads(tmp_path/'work',at,city)
    said,wrote=P.run(name,at,tmp_path/'work')
    assert wrote,'the pass changed nothing, so this test says nothing about it'
    now={'said':said.splitlines(),'wrote':{f:hashlib.sha256(b).hexdigest() for f,b in sorted(wrote.items())}}
    expected=json.loads(EXPECTED.read_text()) if EXPECTED.exists() else {}
    if os.environ.get('UPDATE'):
        expected[name]=now; EXPECTED.write_text(json.dumps(dict(sorted(expected.items())),indent=1,ensure_ascii=False)+'\n')
    else:
        assert now==expected.get(name)
