"""blender -b --disable-autoexec pink.blend -P tools/models/city_bike.py
CC0 Pink city bicycle by Kin Chen, BlenderKit asset 4c1a83c1-829f-4c00-878e-9e73c6b89c3b.
Bake X-left, Y-forward Blender geometry into the rider's local axes. Both
wheels use the upright rear mesh. Fork and cockpit are fitted in JS.
"""
from pathlib import Path
import struct
import bpy

parts = [
    {'Frameset': .51, 'Saddle車座': .11, 'Seatpost坐管': 1, '後座': .38,
     'back_mudguard': .45, '鍊條檔板': 1, '小齒輪': .08},
    {'back_wheelset': .4},
    {'Crank.R': .04, 'Crank.L': .04, '大齒輪': .05},
    {'Pedals.L': .025}
]
paint, dark, chrome = '21796e', '242426', 'b6bfc1'
colors = {'Frameset': [paint,chrome], 'Saddle車座': ['633b27',dark],
          'back_wheelset': [dark, chrome, '888888'], 'back_mudguard': [paint],
          'Pedals.L': [dark,'ff982e'], '鍊條檔板': [paint,chrome]}
dg = bpy.context.evaluated_depsgraph_get()
dest = Path(__file__).resolve().parents[2]/'public/models/city-bike.bin'
with dest.open('wb') as out:
    for group in parts:
        buf = bytearray()
        for name, ratio in group.items():
            obj = bpy.data.objects[name]
            if ratio < 1:
                obj.modifiers.new('Game', 'DECIMATE').ratio = ratio
            dg.update()
            e = obj.evaluated_get(dg)
            mesh = e.to_mesh()
            matrix = e.matrix_world
            normal = matrix.to_3x3().inverted().transposed()
            palette = colors.get(name,[chrome])
            for tri in mesh.loop_triangles:
                col = bytes.fromhex(palette[tri.material_index % len(palette)])
                for i in tri.loops:
                    x,y,z = matrix @ mesh.vertices[mesh.loops[i].vertex_index].co
                    a,b,c = (normal @ mesh.corner_normals[i].vector).normalized()
                    buf.extend(struct.pack('<hhhbbb',round(-x*11000),round(z*11000),round(y*11000),
                                           round(-a*127),round(c*127),round(b*127))+col)
            e.to_mesh_clear()
        print('triangles',len(buf)//36)
        out.write(struct.pack('<I',len(buf)//12))
        out.write(buf)
