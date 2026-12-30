"""The math the tools share: a city's frame, and the rings of a finished square.

Most scripts run as soon as they are imported, so their helpers are read out of the source and compiled alone."""
import ast,importlib,json,math
import numpy as np,pytest,shapely
from pyproj import Transformer
from shapely.geometry import Polygon
import passes as P

def helper(script,name):
    """One top-level function of a script that cannot be imported."""
    tree=ast.parse((P.TOOLS/script).read_text())
    found=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name]
    assert len(found)==1,f'{script} has no single {name}()'
    space={'np':np,'shapely':shapely,'Polygon':Polygon,'run':lambda r,o:np.array(r,float).reshape(-1,2).cumsum(0)/10+o}
    exec(compile(ast.Module(found,[]),script,'exec'),space)
    return space[name]

@pytest.fixture(params=['barcelona','roma'])
def frame(request,monkeypatch):
    monkeypatch.setenv('CITY',request.param)
    import frame
    return importlib.reload(frame)

def test_frame_starts_at_the_point_of_the_city(frame):
    assert frame.ll(frame.lon0,frame.lat0)==pytest.approx((0,0),abs=1e-3)

def test_frame_agrees_with_pyproj(frame):   # our series is cut short: in Rome it is up to 2 cm from pyproj's
    city=json.loads((P.ROOT/'cities'/frame.CITY/'frame.json').read_text())
    project=Transformer.from_crs('EPSG:4326',f'EPSG:{25800+city["zone"]}',always_xy=True)
    lon=city['lon']+np.array([-.08,0,.05]); lat=city['lat']+np.array([-.05,.03,.06])
    east,north=project.transform(lon,lat)
    assert frame.many(lon,lat)==pytest.approx(frame.loc(np.stack([east,north],1)),abs=.05)

def test_frame_goes_back_and_forth(frame):
    for point in [(0,0),(1234.5,-987.6),(-6000,4000)]:
        assert frame.loc([frame.utm(*point)])[0]==pytest.approx(point,abs=1e-5)

# x east, z south, in metres; a square with a hole
OUTLINE=[(410,-390),(450,-390),(450,-350),(410,-350)]; HOLE=[(420,-380),(420,-370),(430,-370),(430,-380)]; ORIGIN=np.array([400.,-400.])
PACKERS=['open_roads.py','carriageways.py']
READERS=['bike_lanes.py','carriageways.py','clear_lanes.py','mapped_signs.py','playgrounds.py']

@pytest.mark.parametrize('script',PACKERS)
def test_rings_are_packed_as_steps_of_decimetres(script):
    packed=helper(script,'pack')(Polygon(OUTLINE,[HOLE]),ORIGIN)
    assert packed==[[100,100,400,0,0,400,-400,0],[200,200,0,100,100,0,0,-100]]

@pytest.mark.parametrize('script',READERS)
def test_packed_rings_are_read_back(script):
    a=helper(script,'poly')([[100,100,400,0,0,400,-400,0],[200,200,0,100,100,0,0,-100]],ORIGIN)
    assert a.equals(Polygon(OUTLINE,[HOLE]))

def test_road_audit_reads_and_writes_the_same_steps():
    import road_audit as R
    o=R.origin('1_-1'); assert o.tolist()==[4000,-4000]
    steps=[[100,100,400,0,0,400,-400,0]]
    assert list(R.encode(R.polygon(steps,o),o))==steps

@pytest.mark.parametrize('script',PACKERS)
def test_a_ring_too_small_to_pack_is_left_out(script):
    assert helper(script,'pack')(Polygon([(400,-400),(400.01,-400),(400.01,-399.99)]),ORIGIN) is None

def test_road_audit_reads_edges_with_more_to_say(tmp_path,monkeypatch,capsys):
    import road_audit as R
    (tmp_path/'public/world').mkdir(parents=True)
    street=[1,1,1,100,'Street',[100,100,900,0],[0]]; tunnel=street+[0,1]
    (tmp_path/'public/world/0_0.json').write_text(json.dumps({'0_0':{'edges':[street,tunnel]}}))
    monkeypatch.chdir(tmp_path); R.main(False)
    assert capsys.readouterr().out.startswith('1 lane paths checked')
