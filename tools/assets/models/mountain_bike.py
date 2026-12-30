"""python -I tools/assets/models/mountain_bike.py rowercolor.blend  (with Blender's bpy module)
"Mountain Bike [Unibike Mission 2010]" by hilux, CC BY, https://blendswap.com/blend/11678.
Turns it into the rider's axes (x right, y up, -z ahead) and writes four parts: what
stays on the frame, one wheel, what steers, the cranks and one pedal. Each part is
split into paint, metal and rubber, which the game shades differently.
"""
import math, struct, sys
from pathlib import Path
import bpy, bmesh
from mathutils import Vector, Matrix

bpy.ops.wm.open_mainfile(filepath=sys.argv[-1], load_ui=False, use_scripts=False)

S = .198                                   # metres per unit of the file: 26 inch wheels
MID, GROUND = .17, -3.28                   # halfway between the axles, under the tyres
FRONT, REAR, BB = (2.86, -1.59), (-2.52, -1.6), (-.46, -1.72)   # x, z in the file
TURN = Matrix(((0, -1, 0), (0, 0, 1), (-1, 0, 0)))
def place(p): return TURN @ Vector((p[0] - MID, p[1], p[2] - GROUND)) * S + Vector((0, 0, -.0065))
pivot = Vector((0, 0, -.466))              # the steering axis the game turns about
hub = place((BB[0], 0, BB[1]))

PAINT, METAL, SOFT = 0, 1, 2
LOOK = {'metal': (PAINT, '1f8a7a'), 'black metal': (METAL, '2b2e33'), 'black metal 2': (METAL, '1c1e22'),
        'Chrome': (METAL, 'c4c8cc'), 'chrome2': (METAL, 'a9adb2'), 'metal3': (METAL, '55565a'),
        'opona': (SOFT, '151516'), 'obrecz': (METAL, '2a2c30'), 'kabel': (SOFT, '111113'),
        'plasticblack': (SOFT, '1b1c1e'), 'raczka': (SOFT, '232326'), 'silverplastic': (SOFT, '6d7175'),
        'redplastic': (PAINT, 'b5141c'), 'siodło': (SOFT, '26211f'), 'q': (SOFT, 'c9ccce'), 'qw': (SOFT, '2a2b2e')}
# Studio floor and lamp, strays, the pattern of one chain link (the game draws the chain), and two pedal
# axle ends that would stay behind when the cranks are turned.
SKIP = {'Plane.002', 'Plane.003', 'Circle.001', 'Cylinder.020', 'Cylinder.051', 'Cylinder.052', 'lancuch.001'}
CRANKS = {'tarcza', 'tarcza1', 'tarcza2', 'tarcza4', 'QWW', 'QWWW', 'trzym', 'pedal', 'pedal.001'}
PEDAL = {'ped2.001', 'ped3.001'}                     # the left pedal; the other is its copy
# Triangles kept of the heaviest parts; everything else keeps at most 900.
KEEP = {'Plane': 4200, 'Cylinder.017': 2200, 'Cylinder.018': 1500, 'Cylinder.019': 1500, 'siodło': 1200,
        'Cylinder.042': 700, '112': 2000, 'Plane.009': 1000, 'tarcza': 1000,
        'tarcza1': 600, 'tarcza2': 600, 'tarcza4': 700, 'P6': 500}
REAR_WHEEL_ONLY = {'Plane.001', 'Cylinder.021', 'Cylinder.022', 'Circle.002'}  # the front wheel serves for both

def middle(o): return sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector()) / 8

def part(o):
    n, c = o.name, middle(o)
    if n in SKIP or n in REAR_WHEEL_ONLY or n == 'ped2' or n == 'ped3': return None
    if n in CRANKS: return 'cranks'
    if n in PEDAL: return 'pedal'
    if not any(slot.material for slot in o.material_slots): return None
    if math.hypot(c.x - FRONT[0], c.z - FRONT[1]) < .12: return 'wheel'
    if c.x > 1.35 and n not in ('Cylinder', 'Cylinder.001', 'Cylinder.004'): return 'fork'
    return 'frame'

# The left crank arm is drawn pointing up and back; turn both so that it points down.
arm = place(middle(bpy.data.objects['ped3.001'])) - hub
# atan2(y, z) falls as a turn about +x goes on, hence the sign.
level = Matrix.Rotation(-(math.atan2(-1, 0) - math.atan2(arm.y, arm.z)), 3, 'X')
assert abs((level @ arm).z) < .01 and (level @ arm).y < 0, level @ arm
pedal_at = level @ arm

# The rim of the file falls apart when thinned: keep the tyre and turn a rim here.
tyre = bpy.data.objects['Plane']
cut = bmesh.new()
cut.from_mesh(tyre.data)
rubber = [i for i, slot in enumerate(tyre.material_slots) if slot.material.name == 'opona']
bmesh.ops.delete(cut, geom=[f for f in cut.faces if f.material_index not in rubber], context='FACES')
cut.to_mesh(tyre.data)
cut.free()

def rim(buf, colour='9ca1a7', around=64):
    profile = [(-.012, .297), (-.016, .290), (-.013, .272), (0, .266), (.013, .272), (.016, .290), (.012, .297)]
    def corner(k, i):
        (x, r), a = profile[k], 2 * math.pi * i / around
        before, after = profile[max(k - 1, 0)], profile[min(k + 1, len(profile) - 1)]
        nx, nr = -(after[1] - before[1]), after[0] - before[0]      # out of the ring, away from the air
        if nr > 0: nx, nr = -nx, -nr
        length = math.hypot(nx, nr)
        n = (nx / length, nr / length * math.sin(a), nr / length * math.cos(a))
        buf.extend(struct.pack('<hhhbbb', *(round(v * 10000) for v in (x, r * math.sin(a), r * math.cos(a))),
                               *(round(v * 127) for v in n)) + bytes.fromhex(colour))
    for i in range(around):
        for k in range(len(profile) - 1):
            for k2, i2 in ((k, i), (k + 1, i), (k + 1, i + 1), (k, i), (k + 1, i + 1), (k, i + 1)):
                corner(k2, i2)

out = {k: [bytearray(), bytearray(), bytearray()] for k in ('frame', 'wheel', 'fork', 'cranks', 'pedal')}
objs = [o for o in bpy.data.objects if o.type == 'MESH' and part(o)]
dg = bpy.context.evaluated_depsgraph_get()
for o in objs:
    n = len(o.evaluated_get(dg).to_mesh().loop_triangles)
    keep = KEEP.get(o.name, min(900 if any(s.material and s.material.name == 'kabel' for s in o.material_slots) else 320, n))
    if n > keep:
        o.modifiers.new('Game', 'DECIMATE').ratio = keep / n
dg.update()
for o in objs:
    where = part(o)
    e = o.evaluated_get(dg)
    mesh = e.to_mesh()
    mesh.calc_loop_triangles()
    m = e.matrix_world
    nm = m.to_3x3().inverted_safe().transposed()
    flip = m.to_3x3().determinant() < 0
    for tri in mesh.loop_triangles:
        mat = o.material_slots[tri.material_index].material.name if o.material_slots and o.material_slots[tri.material_index].material else 'metal' if where == 'frame' else 'black metal'
        kind, colour = LOOK.get(mat, (METAL, 'a9adb2'))
        loops = list(tri.loops)
        if flip: loops.reverse()
        for i in loops:
            p = place(m @ mesh.vertices[mesh.loops[i].vertex_index].co)
            d = (TURN @ (nm @ mesh.corner_normals[i].vector)).normalized()
            if where == 'wheel': p -= place((FRONT[0], 0, FRONT[1]))
            elif where == 'fork': p -= pivot
            elif where in ('cranks', 'pedal'):
                p, d = level @ (p - hub), level @ d
                if where == 'pedal':       # keeps upright, so only moved to its own middle
                    p, d = level.inverted() @ p - arm, level.inverted() @ d
            out[where][kind].extend(struct.pack('<hhhbbb', *(round(v * 10000) for v in p),
                                                *(round(v * 127) for v in d)) + bytes.fromhex(colour))
    e.to_mesh_clear()

rim(out['wheel'][METAL])

dest = Path(__file__).resolve().parents[3] / 'public/models/city-bike.bin'
with dest.open('wb') as f:
    for name, kinds in out.items():
        print(name, [len(b) // 36 for b in kinds])
        for buf in kinds:
            f.write(struct.pack('<I', len(buf) // 12))
            f.write(buf)
print('hub', tuple(round(v, 3) for v in hub), 'pedal from hub', tuple(round(v, 3) for v in pedal_at),
      'axles', tuple(round(v, 3) for v in place((FRONT[0], 0, FRONT[1]))), tuple(round(v, 3) for v in place((REAR[0], 0, REAR[1]))))
