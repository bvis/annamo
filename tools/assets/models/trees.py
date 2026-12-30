"""Bake two CC0 assets with Blender 4.3.
blender -b --disable-autoexec /tmp/palm.blend -P tools/assets/models/trees.py -- /tmp/roots.gltf
BlenderKit Palm Tree Medium Dense, f9c65ca8-8ad7-4b2b-80c1-b3634862da1d.
Poly Haven pine_roots, 1k GLTF with pine_roots.bin alongside it.
"""
import base64, json, struct, sys
from pathlib import Path
import bpy
from mathutils import Vector

output = {}
def bake(key, obj, ratio, project):
    obj.modifiers.new('Simplify', 'DECIMATE').ratio = ratio
    bpy.context.view_layer.update()
    e = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = e.to_mesh()
    vertices, indices = {}, bytearray()
    for tri in mesh.loop_triangles:
        if key=='skirt' and tri.material_index!=2: continue
        for i in tri.loops:
            loop = mesh.loops[i]
            p = e.matrix_world @ mesh.vertices[loop.vertex_index].co
            uv = mesh.uv_layers.active.data[i].uv if mesh.uv_layers.active else None
            values = project(p, uv, tri.material_index)
            vertex = struct.pack('<5h',*(round(v*2000) for v in values))
            indices.extend(struct.pack('<H',vertices.setdefault(vertex,len(vertices))))
    output[key] = [base64.b64encode(b).decode() for b in (b''.join(vertices),indices)]
    print(key,len(vertices),len(indices)//6)
    e.to_mesh_clear()

def frond(p,uv,material):
    return (.78*(p.x+.06),p.z*.735,-.78*(p.y-.1),uv.x,uv.y)

# The canopy retains the original UV mapping on the packed opacity atlas.
bake('fronds',bpy.data.objects['Palm Tree_M_01_L'],.19,frond)
bake('skirt',bpy.data.objects['Palm Tree_M_01_T'],.32,frond)

path=Path(sys.argv[-1])
doc=json.loads(path.read_text())
buf=(path.parent/doc['buffers'][0]['uri']).read_bytes()
def unpack(i,fmt):
    a=doc['accessors'][i]
    b=doc['bufferViews'][a['bufferView']]
    start=b.get('byteOffset',0)+a.get('byteOffset',0)
    return list(struct.iter_unpack(fmt,buf[start:start+b['byteLength']]))
mesh=bpy.data.meshes.new('roots')
mesh.from_pydata(unpack(0,'<3f'),[],unpack(3,'<3H'))
root=bpy.data.objects.new('roots',mesh)
bpy.context.scene.collection.objects.link(root)
bake('roots',root,.003,lambda p,u,m:(p.x*.60,p.y*1.25-.008,p.z*.83,p.x,p.z))
(Path(__file__).resolve().parents[3]/'src/nature/treeMeshes.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
