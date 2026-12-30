"""Run against the production preview. Save game views and 100 m square
north-up municipal orthophotos at identical centres. Yaw is clockwise from north.
"""
import json
from pathlib import Path
import subprocess
import sys
import urllib.parse
import urllib.request
import frame

tools=Path(__file__).parent
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
for area,street,x,z,yaw,sheet in json.loads((tools/'views.json').read_text()):
    a,c=frame.utm(x,z)
    q=dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetMap',LAYERS='ORTO',STYLES='',
           SRS='EPSG:25831',BBOX=f'{a-50:.2f},{c-50:.2f},{a+50:.2f},{c+50:.2f}',
           WIDTH=512,HEIGHT=512,FORMAT='image/jpeg')
    photo=out/f'{sheet}.jpg'
    if not photo.exists():
        url='https://geo.bcn.cat/mapproxy/service?'+urllib.parse.urlencode(q)
        data=urllib.request.urlopen(url,timeout=40).read()
        if not data.startswith(b'\xff\xd8'):
            raise ValueError(f'No orthophoto for {street}')
        photo.write_bytes(data)
    if '--photos-only' not in sys.argv:
        subprocess.run([sys.executable,str(tools/'check_view.py'),str(out/f'{sheet}.png'),
                        '--benchmark','--at',str(x),str(z),str(yaw),*sys.argv[2:]],check=True)
