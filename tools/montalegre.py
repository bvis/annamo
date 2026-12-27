"""Reapply after world generation. Only cut the mapped Montalegre traffic lane."""
import json
from pathlib import Path
from shapely import prepare, Point, LineString, get_parts, set_precision, union_all
from road_audit import encode, origin, polygon, ring

path = Path('public/world/0_-1.json')
data = json.loads(path.read_text())
tile = data['1_-1']
offset = origin('1_-1')
edge, = [e for e in tile['edges'] if e[4] == 'Carrer de Montalegre']
assert edge[2] and edge[6] in ([0], [-10])
if edge[6] == [-10]:
    print('Montalegre is already corrected')
    raise SystemExit(0)
# Shift both the traffic track and the asphalt away from the tree row.
edge[6] = [-10]
lane = LineString(ring(edge[5], offset)).offset_curve(edge[6][0])
# Leave the edges of the 5.6 m corridor for foot traffic. Units are dm.
cut = lane.buffer(18, quad_segs=4)
walls = [polygon(u[6], offset).buffer(6) for u in tile['units']]
cut = cut.difference(union_all([g for g in walls if g.intersects(cut)]))
out = []
for raw in tile['raised']:
    p = polygon(raw, offset)
    if not p.intersects(cut):
        out.append(raw)
        continue
    for g in get_parts(set_precision(p.difference(cut), 1)):
        if g.geom_type == 'Polygon' and g.area >= 4:
            out.append(list(encode(g, offset)))
tile['raised'] = out
mask = union_all([polygon(p, offset).buffer(0) for p in out])
print('Remaining overlap in metres', lane.intersection(mask).length/10)
assert lane.intersection(mask).length < 1
# Keep each affected prop on a nearby paved verge with clearance from walls.
buildings = union_all([g for g in walls if g.distance(lane)<100])
prepare(mask)
prepare(buildings)
def pos(row):
    return Point(row[:2]+offset)

fixed = [pos(r) for r in tile['trees']+tile['lamps']]
fixed += [pos(r) for rows in tile['things'].values() for r in rows]
for kind, radius in [('bus',13), ('rack',7), ('table',13), ('bins',7)]:
    for row in tile['things'][kind]:
        start = pos(row)
        if lane.distance(start) >= 18+radius: continue
        along = lane.project(start)
        for step in (0,10,-10,20,-20,35,-35,50,-50,70,-70):
            d = along+step
            a,b = lane.interpolate(d-1),lane.interpolate(d+1)
            dx,dz = (b.x-a.x)/2,(b.y-a.y)/2
            mid = lane.interpolate(d)
            for side in (1,-1):
                reach = (radius+21)*side
                q = Point(round(mid.x-dz*reach), round(mid.y+dx*reach))
                area = q.buffer(radius)
                if not mask.contains(area) or buildings.intersects(area): continue
                if any(q.distance(v)<radius+4 for v in fixed): continue
                row[:2] = [int(q.x-offset[0]),int(q.y-offset[1])]
                fixed.append(q)
                break
            else: continue
            break
        else: raise ValueError((kind,row))
path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
