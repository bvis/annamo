"""Finer pictures of the port's ground, for src/street/port.js: the city's aerial photograph (Ajuntament / ICGC, CC BY 4.0) at
1.25 m a dot, one piece for every square of 1600 m in which the port lies. The port's tiles wear it instead of pavement.
usage: python tools/port_photo.py          writes public/world/port-I_J.webp and lists the pieces and tiles in public/world/portground.json"""
import json, urllib.request, urllib.parse, sys, os
import numpy as np, cv2, shapely
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frame as G
# the port's land, traced on the aerial photograph
PORT = [(886, 2295), (1273, 2091), (2000, 1909), (2000, 2409), (1364, 3000), (955, 4045), (682, 4045), (46, 4409), (682, 4409),
        (773, 6727), (46, 6727), (-318, 8000), (-1455, 8000), (-1000, 7364), (-1000, 6682), (-1364, 6000), (-1455, 5318), (-1273, 5045),
        (-1227, 4409), (-1000, 3909), (-864, 3773), (-591, 3455), (-318, 3318), (-91, 3000), (182, 2682), (500, 2409)]
P, TILE, SIDE, DOTS = shapely.Polygon(PORT), 400, 1600, 1280
city = json.load(open('public/world/city.json'))
tiles = [(i, j) for i, j in city['tiles'] if P.intersection(shapely.box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE)).area > .3 * TILE * TILE]
pieces = sorted({(i * TILE // SIDE, j * TILE // SIDE) for i, j in tiles})
for a, b in pieces:
    x0, z0 = a * SIDE, b * SIDE
    c = np.array([G.utm(x, z) for x in (x0, x0 + SIDE) for z in (z0, z0 + SIDE)])
    e0, n0 = c.min(0) - 20; e1, n1 = c.max(0) + 20; m = SIDE / DOTS
    w, h = int((e1 - e0) / m), int((n1 - n0) / m)
    q = dict(SERVICE='WMS', VERSION='1.1.1', REQUEST='GetMap', LAYERS='ORTO', STYLES='', SRS='EPSG:25831',
             BBOX=f'{e0},{n1 - h * m},{e0 + w * m},{n1}', WIDTH=w, HEIGHT=h, FORMAT='image/jpeg')
    raw = urllib.request.urlopen('https://geo.bcn.cat/mapproxy/service?' + urllib.parse.urlencode(q), timeout=90).read()
    photo = cv2.imdecode(np.frombuffer(raw, np.uint8), 1)
    # from a dot of the piece to a dot of the photograph
    at = lambda u, v: (np.array(G.utm(x0 + u * m, z0 + v * m)) - (e0, n1)) / (m, -m)
    o = at(0, 0); M = np.column_stack([at(1, 0) - o, at(0, 1) - o, o])
    out = cv2.warpAffine(photo, M, (DOTS, DOTS), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(f'public/world/port-{a}_{b}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 80])
    print(a, b, os.path.getsize(f'public/world/port-{a}_{b}.webp'))
json.dump(dict(side=SIDE, pieces=[list(p) for p in pieces], tiles=[list(t) for t in tiles]), open('public/world/portground.json', 'w'), separators=(',', ':'))
print(len(tiles), 'tiles', len(pieces), 'pieces')
