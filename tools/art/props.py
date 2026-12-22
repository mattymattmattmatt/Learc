"""props.py — game-ready props for the 3D duels, modelled here, baked to one atlas.
   blender -b --python props.py -- [atlas px] [samples]   → $ART_OUT/props.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh, random
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; PX = int(a[0]) if a else 2048; SPP = int(a[1]) if len(a) > 1 else 24
s = reset(64, 64, SPP); world_color((1, 1, 1), 1); R = random.Random(7); made = {}
def done(name, objs, tris):
    """apply everything, join, centre, thin to a triangle budget"""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target='MESH')
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(); o.name = o.data.name = name
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    n = len(o.data.polygons)
    if n > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; bpy.ops.object.convert(target='MESH')
    o.data.shade_smooth(); made[name] = o; print('PROP', name, n, '→', len(o.data.polygons), flush=True); return o
def rock(r, seed, mat, k=.42, sc=1.1, squash=(1, 1, 1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=r); o = bpy.context.object; o.data.materials.append(mat); rd = random.Random(seed); cut = [Vector((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0, 1))).normalized() for _ in range(11)]
    for v in o.data.vertices:
        d = v.co.normalized(); L = r
        for c in cut: L = min(L, r * .80 / max(.2, d.dot(c)))                 # chiselled facets
        v.co = d * (L + r * k * .22 * fbm(d.x * sc + seed, d.y * sc, 1.6, 5, d.z * sc)); v.co.x *= squash[0]; v.co.y *= squash[1]; v.co.z *= squash[2]
    return o
grey = pbr('dark_rock', .8, tint=(.62, .56, .50), rough=1, ao=.8, name='p_rock'); cream = pbr('marble_rock_01', .9, tint=(.80, .74, .60), rough=1, ao=.9, moss=.12, name='p_stone')
gd = gold(1.1); br = brass(1.1); ir = iron(1.2); red_ = lacquer((.50, .035, .02), 'pr')
# boulder: a carved temple block's worth of stone, bound with a brass band
done('boulder', [rock(1, 3, cream)], 900)
done('shard', [rock(.5, 9, cream, .6, 1.4, (1, .62, .74))], 90)
# ember: a dark clinker, its cracks lit by the game
done('ember', [rock(1, 5, pbr('dark_rock', 1.0, tint=(.24, .15, .12), rough=1, ao=1, name='p_clinker'), .85, 1.5)], 420)
# fang: a cluster of stone teeth that bursts out of the paving
fg = []
for i, (x, y, h, w, tx, ty) in enumerate(((0, 0, 2.3, .40, .05, 0), (.48, .10, 1.55, .30, .30, .06), (-.46, .16, 1.7, .32, -.26, .10), (.12, -.46, 1.25, .28, .08, -.34), (-.22, .50, 1.3, .27, -.14, .34), (.62, -.36, .8, .20, .5, -.25), (-.66, -.28, .9, .22, -.5, -.2))):
    pr = [(0, -.3), (w * 1.12, -.3), (w, 0), (w * .86, h * .3), (w * .58, h * .64), (w * .2, h * .92), (0, h)]; o = lathe(pr, (x, y, 0), cream, 14, (-ty, tx, i), smooth=True); displace(o, .10, .5, i, 1); fg.append(o)
for i in range(9): t = i * .698; fg.append(rock(R.uniform(.12, .24), 20 + i, cream)); fg[-1].location = (.92 * math.cos(t), .92 * math.sin(t), .02)
done('fang', fg, 1500)
# plate: Chomper's iron-jaw armour, a crest of iron and gold with a red boss and teeth
ol = smoothpoly([(-.86, .72), (-.40, .92), (0, 1.12), (.40, .92), (.86, .72), (.92, 0), (.62, -.72), (0, -1.22), (-.62, -.72), (-.92, 0)], 5)
inn = [(x * .80, y * .80) for x, y in ol]; P_ = [extrude(ol, .14, gd, .05, (0, 0, 0), res=2), extrude(inn, .10, ir, .03, (0, 0, .11), res=2)]
P_ += [lathe([(0, .20), (.12, .19), (.22, .12), (.26, 0)], (0, .06, .16), red_, 24), torus(.29, .05, (0, .06, .17), gd, a=28, b=8), extrude(star2d(8, .56, .36), .05, gd, .015, (0, .06, .165), res=1)]
for s_ in (-1, 1):
    for k in range(3): P_.append(lathe([(0, 0), (.085, 0), (.06, .13), (0, .28)], (s_ * (.17 + k * .16), -.40 + k * .06, .17), principled('p_tooth', (.88, .80, .62), .4, coat=.4), 10, (math.pi / 2 + .5, 0, 0)))
    for y in (.46, -.02): P_.append(sphere(.06, (s_ * .60, y, .19), gd, seg=10))
for o in P_: o.data.name = 'pl'
bend = done('plate', P_, 2600)
for v in bend.data.vertices: v.co.z -= .30 * v.co.x ** 2 + .10 * v.co.y ** 2                      # domed like a shield
# crown: the Obedience Crown, for the finale
n, N, v, f = 5, 60, [], []
for i in range(N): t = 2 * math.pi * i / N; k = abs(((i / N * n) % 1) * 2 - 1); r = 1 + .10 * k; v += [(math.cos(t), math.sin(t), -.5), (r * math.cos(t), r * math.sin(t), -.08 + .85 * k ** 1.4)]
for i in range(N): j = (i + 1) % N; f.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
o = mesh('c', v, f, gd, True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .10; C = [o] + [torus(1.03, .085, (0, 0, z), gd, a=48, b=8) for z in (-.5, -.22)]
for i in range(n): t = 2 * math.pi * i / n; C.append(sphere(.13, (1.1 * math.cos(t), 1.1 * math.sin(t), .82), gd, seg=12))
for i in range(10): t = 2 * math.pi * i / 10; C.append(sphere(.11, (1.05 * math.cos(t), 1.05 * math.sin(t), -.36), principled('p_ruby', (.62, .01, .02), .12) if i % 2 == 0 else principled('p_em', (.01, .34, .16), .12), seg=10))
done('crown', C, 2400)
# gem: one of the crown's stones, in a gold claw
G_ = []; q = 8; rr = [(.42, .46), (.72, .12), (0, -.80)]; v = [(rr[0][0] * math.cos(2 * math.pi * (i + .5) / q), rr[0][0] * math.sin(2 * math.pi * (i + .5) / q), rr[0][1]) for i in range(q)] + [(rr[1][0] * math.cos(2 * math.pi * i / q), rr[1][0] * math.sin(2 * math.pi * i / q), rr[1][1]) for i in range(q)] + [(0, 0, -.8)]; f = [tuple(range(q))]
for i in range(q): j = (i + 1) % q; f += [(i, q + i, q + j), (i, q + j, j), (q + i, 2 * q, q + j)]
g_ = mesh('g', v, f, principled('p_white', (.92, .92, .92), .08)); gem_ = done('gem', [g_], 200); gem_.data.shade_flat()
# pillar: a fallen column drum for the throne hall
fl = [(0, -1.1), (.62, -1.1), (.62, -.92), (.50, -.84), (.46, -.7), (.46, .7), (.50, .84), (.62, .92), (.62, 1.1), (0, 1.1)]
done('pillar', [lathe(fl, (0, 0, 0), pbr('dark_rock', .7, tint=(.46, .36, .34), rough=.8, ao=.8, name='p_col'), 28)] + [torus(.52, .06, (0, 0, z), gd, a=32, b=8) for z in (-.78, .78)] + [extrude(roundrect(.14, 1.1, .06, 3), .06, gd, .02, (.47 * math.cos(t), .47 * math.sin(t), 0), (math.pi / 2, 0, t + math.pi / 2), res=1) for t in [k * math.pi / 4 for k in range(8)]], 1500)

# ── one atlas: colour (with crevice shading), roughness/metal, normals ──
obs = list(made.values()); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
for o in obs:
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
# spread the props out so nothing shades its neighbour while baking
for i, o in enumerate(obs): o.location = (i * 8, 0, 0)
mats = {m for o in obs for m in o.data.materials if m}; img = {k: bpy.data.images.new('atlas_' + k, PX, PX, alpha=False, is_data=k != 'col') for k in ('col', 'rough', 'metal', 'nor')}
s.render.bake.margin = 6; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = False; s.render.bake.use_pass_color = True; s.cycles.use_denoising = False
def bake(k, kind, out=None):
    undo = []
    for m in mats:
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img[k]; nt.nodes.active = t; undo.append((nt, [t], []))
        if out:                                                        # bake a socket through emission
            em = nt.nodes.new('ShaderNodeEmission'); mo = next(q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'); src = b.inputs[out]
            if src.is_linked: nt.links.new(src.links[0].from_socket, em.inputs[0])
            else: x = src.default_value; em.inputs[0].default_value = tuple(x) if hasattr(x, '__len__') else (x, x, x, 1)
            nt.links.new(em.outputs[0], mo.inputs[0]); undo[-1][1].append(em); undo[-1][2].append((b, mo))
    bpy.ops.object.bake(type=kind)
    for nt, ns, rel in undo:
        for b, mo in rel: nt.links.new(b.outputs[0], mo.inputs[0])
        for q in ns: nt.nodes.remove(q)
    print('BAKED', k, flush=True)
bake('col', 'EMIT', 'Base Color'); bake('rough', 'EMIT', 'Roughness'); bake('metal', 'EMIT', 'Metallic'); bake('nor', 'NORMAL')
import numpy as np
r_, m_ = [np.array(img[k].pixels[:], dtype=np.float32).reshape(-1, 4) for k in ('rough', 'metal')]; orm = np.ones_like(r_); orm[:, 1] = r_[:, 0]; orm[:, 2] = m_[:, 0]; oi = bpy.data.images.new('atlas_orm', PX, PX, alpha=False, is_data=True); oi.pixels = orm.ravel()
M = bpy.data.materials.new('props'); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
def tx(i, cs): t = nt.nodes.new('ShaderNodeTexImage'); i.pack(); t.image = i; i.colorspace_settings.name = cs; return t.outputs[0]
nt.links.new(tx(img['col'], 'sRGB'), b.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tx(oi, 'Non-Color'), sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tx(img['nor'], 'Non-Color'), nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
for o in obs: o.data.materials.clear(); o.data.materials.append(M); o.location = (0, 0, 0)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT + '/props.glb', use_selection=True, export_format='GLB', export_yup=True); print('SAVED', OUT + '/props.glb', flush=True)
