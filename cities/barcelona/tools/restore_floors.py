"""Reapply reviewed cadastral corrections after rebuilding public/world.

The 2026-08-21 Catastro Barcelona building-part export and the municipal
orthophoto agree on these three footprints. The original ground-floor
street edges span whole sides. Complete the upper shell along shared walls.
"""
from pathlib import Path
import json

# Tile, id, above-ground floors, indices of street edges in the outer ring.
REVIEWED = [
    ('0_0', 3870224, 6, {7}),
    ('1_-13', 3386920, 6, {0, 1, 2, 3, 6}),
    ('2_-5', 7178352, 5, {2}),
]


def restore(world, key, building, floors, street):
    i,j = map(int,key.split('_'))
    path = world/f'{i//2}_{j//2}.json'
    raw = path.read_text()
    unit, = [u for u in json.loads(raw)[key]['units'] if u[2]==building]
    if unit[1] == floors:
        return
    if unit[:2] != [46,1] or len(unit[6]) != 1:
        raise ValueError(f'Review changed footprint {building}')
    encode = lambda v: json.dumps(v,separators=(',',':'))
    old = encode(unit)
    points=[]
    x=z=0
    ring=unit[6][0]
    for dx,dz in zip(ring[::2],ring[1::2]):
        x+=dx
        z+=dz
        points.append((x,z))
    walls=unit[7]
    x,z=walls[:2]
    k=2
    fronts=set()
    while k<len(walls):
        if walls[k]==9999:
            x,z=walls[k+1:k+3]
            k+=3
        else:
            dx,dz=walls[k:k+2]
            fronts.add(((x,z),(x+dx,z+dz)))
            x+=dx
            z+=dz
            k+=4
    # Tile rings run opposite the outward-facing wall chain.
    for index,(a,b) in enumerate(zip(points,points[1:]+points[:1])):
        if index in street:
            fronts.remove((b,a))
        else:
            walls.extend([9999,*b,a[0]-b[0],a[1]-b[1],46,3])
    if fronts or raw.count(old)!=1:
        raise ValueError(f'Review changed walls {building}')
    unit[:2]=[46+32*(floors-1),floors]
    path.write_text(raw.replace(old,encode(unit)))


if __name__=='__main__':
    for record in REVIEWED:
        restore(Path('public/world'),*record)
