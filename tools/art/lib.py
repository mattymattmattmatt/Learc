"""lib.py — shared Blender helpers for the Battle of the Realm art pipeline.

Run inside Blender 4.5 LTS (headless). Source material (CC0 scans, textures and
HDRIs) lives in a cache folder outside the repo; point ART_CACHE at it. See
tools/art/README.md for how to rebuild everything from scratch."""
import bpy, os, math, random, glob
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

CACHE = os.environ['ART_CACHE']            # …/ph (models, tex, amb, hdri) and …/glb
OUT = os.environ.get('ART_OUT', CACHE + '/out')
FONTS = os.environ.get('ART_FONTS', CACHE + '/fonts')

# ── scene ──────────────────────────────────────────────────────────
def reset(w, h, spp=64, transparent=False, look='AgX - Medium High Contrast', exposure=0.0, threads=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear(); _ph.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    c = s.cycles
    c.device = 'CPU'; c.samples = spp; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transparent_max_bounces = 12
    c.transmission_bounces = 4; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
    if threads: s.render.threads_mode = 'FIXED'; s.render.threads = threads
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = look
    except TypeError: pass
    s.view_settings.exposure = exposure
    s.render.use_persistent_data = True
    return s

def world_color(col, strength=1.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = strength
    return w

def world_hdri(name, strength=1.0, rot=0.0, cam_strength=None, tint=None, sat=1.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; n = nt.nodes; l = nt.links; n.clear()
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = rot
    env = n.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f'{CACHE}/hdri/{name}.hdr', check_existing=True)
    hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat
    bg = n.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength; o = n.new('ShaderNodeOutputWorld')
    l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], env.inputs[0]); l.new(env.outputs[0], hs.inputs['Color'])
    src = hs.outputs[0]
    if tint:
        m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1
        l.new(src, m.inputs[6]); m.inputs[7].default_value = (*tint, 1); src = m.outputs[2]
    l.new(src, bg.inputs[0])
    if cam_strength is not None:
        bg2 = n.new('ShaderNodeBackground'); bg2.inputs[1].default_value = cam_strength; l.new(src, bg2.inputs[0])
        lp = n.new('ShaderNodeLightPath'); mx = n.new('ShaderNodeMixShader')
        l.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); l.new(bg.outputs[0], mx.inputs[1]); l.new(bg2.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
    else: l.new(bg.outputs[0], o.inputs[0])
    return w

def look_at(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()

def camera(loc, target, lens=50, shift=(0, 0), ortho=None, fstop=None):
    d = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', d); bpy.context.scene.collection.objects.link(o)
    o.location = loc; look_at(o, target); d.lens = lens; d.shift_x, d.shift_y = shift; d.sensor_fit = 'VERTICAL'
    d.clip_end = 2000
    if ortho: d.type = 'ORTHO'; d.ortho_scale = ortho
    if fstop: d.dof.use_dof = True; d.dof.focus_distance = (Vector(target) - o.location).length; d.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o
    return o

def area(loc, target, energy, col=(1, 1, 1), size=2.0, spread=None):
    d = bpy.data.lights.new('area', 'AREA'); d.energy = energy; d.color = col; d.size = size
    if spread: d.spread = spread
    o = bpy.data.objects.new('area', d); bpy.context.scene.collection.objects.link(o); o.location = loc; look_at(o, target); return o

def sun(direction, strength, col=(1, .93, .82), angle=0.02):
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = strength; d.color = col; d.angle = angle
    o = bpy.data.objects.new('sun', d); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler(); return o

def point(loc, energy, col=(1, .6, .3), r=.1):
    d = bpy.data.lights.new('pt', 'POINT'); d.energy = energy; d.color = col; d.shadow_soft_size = r
    o = bpy.data.objects.new('pt', d); bpy.context.scene.collection.objects.link(o); o.location = loc; return o

def render(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); print('RENDERED', path, flush=True)

# ── materials ──────────────────────────────────────────────────────
_mats = {}
def _img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i

def _texset(name):
    for base in (f'{CACHE}/tex/{name}', f'{CACHE}/amb/{name}'):
        if os.path.isdir(base):
            f = glob.glob(base + '/*'); g = lambda *k: next((x for x in f for y in k if y in os.path.basename(x) and x.endswith(('jpg', 'png'))), None)
            return dict(diff=g('diff', '_Color', '_col', 'albedo'), nor=g('nor', '_NormalGL'), rough=g('rough', '_Roughness'), disp=g('disp', '_Displacement'), metal=g('_Metalness'))
    raise KeyError(name)

def principled(name, color=(.8, .8, .8), rough=.5, metal=0.0, emit=None, emit_s=0, coat=0, trans=0, ior=1.45, sss=0, alpha=1.0, sheen=0, bump=None):
    k = ('p', name)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; b.inputs['Alpha'].default_value = alpha
    b.inputs['Sheen Weight'].default_value = sheen
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.3, .15, .1); b.inputs['Subsurface Scale'].default_value = .2
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = emit_s
    if bump:
        nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = bump[0]; no.inputs['Detail'].default_value = 6
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump[1]; bp.inputs['Distance'].default_value = .02
        nt.links.new(tc.outputs['Object'], no.inputs[0]); nt.links.new(no.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    _mats[k] = m; return m

def pbr(texname, scale=1.0, tint=None, tint_f=1.0, rough=1.0, metal=None, nstr=1.0, coat=0, sat=1.0, val=1.0, moss=0.0, moss_col=(.055, .085, .018),
        edge=None, rot=0.0, uv=False, ao=0.0, emit_tex=None, name=None):
    """Box-projected PBR set in object space. `moss` grows green on upward faces,
    `edge` paints worn edges (pointiness), `ao` darkens crevices."""
    k = (texname, scale, tint, tint_f, rough, metal, nstr, coat, sat, val, moss, moss_col, edge, rot, uv, ao)
    if k in _mats: return _mats[k]
    t = _texset(texname); m = bpy.data.materials.new(name or texname); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; l = nt.links; b = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; mp.inputs['Rotation'].default_value = (0, 0, rot) if uv else (rot, rot, rot)
    l.new(tc.outputs['UV' if uv else 'Object'], mp.inputs[0])
    def tex(p, data=False):
        x = n.new('ShaderNodeTexImage'); x.image = _img(p, data)
        if not uv: x.projection = 'BOX'; x.projection_blend = .25
        l.new(mp.outputs[0], x.inputs[0]); return x.outputs[0]
    def mix(mode, f, a, c):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode
        if isinstance(f, (int, float)): x.inputs[0].default_value = f
        else: l.new(f, x.inputs[0])
        l.new(a, x.inputs[6])
        if isinstance(c, tuple): x.inputs[7].default_value = (*c, 1)
        else: l.new(c, x.inputs[7])
        return x.outputs[2]
    col = tex(t['diff'])
    hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = val; l.new(col, hs.inputs['Color']); col = hs.outputs[0]
    if tint: col = mix('MULTIPLY', tint_f, col, tuple(tint))
    nrm = None
    if t['nor']:
        nm = n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr; l.new(tex(t['nor'], True), nm.inputs['Color']); nrm = nm.outputs[0]
        if not uv:   # box projection has no tangent space: use height bump instead
            nrm = None
    if t['disp'] or not nrm:
        src = t['disp'] or t['diff']; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55 * nstr; bp.inputs['Distance'].default_value = .06 / max(scale, .01)
        l.new(tex(src, True), bp.inputs['Height'])
        if nrm: l.new(nrm, bp.inputs['Normal'])
        nrm = bp.outputs[0]
    l.new(nrm, b.inputs['Normal'])
    if ao:
        a = n.new('ShaderNodeAmbientOcclusion'); a.samples = 6; a.inputs['Distance'].default_value = .5
        r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .2; r.inputs['From Max'].default_value = .95; r.inputs['To Min'].default_value = 1 - ao; l.new(a.outputs['AO'], r.inputs[0])
        cr = n.new('ShaderNodeCombineColor'); [l.new(r.outputs[0], cr.inputs[i]) for i in range(3)]; col = mix('MULTIPLY', 1.0, col, cr.outputs[0])
    if edge:
        g = n.new('ShaderNodeNewGeometry'); r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .52; r.inputs['From Max'].default_value = .62; l.new(g.outputs['Pointiness'], r.inputs[0])
        col = mix('MIX', r.outputs[0], col, tuple(edge))
    if moss:
        g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], s.inputs[0])
        no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 8; l.new(tc.outputs['Object'], no.inputs[0])
        ad = n.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .75; l.new(s.outputs[2], ad.inputs[0]); l.new(no.outputs[0], ad.inputs[2])
        r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 1.45 - moss * .5; r.inputs['From Max'].default_value = 1.62 - moss * .5; l.new(ad.outputs[0], r.inputs[0])
        no2 = n.new('ShaderNodeTexNoise'); no2.inputs['Scale'].default_value = 26; l.new(tc.outputs['Object'], no2.inputs[0])
        mc = n.new('ShaderNodeMix'); mc.data_type = 'RGBA'; l.new(no2.outputs[0], mc.inputs[0]); mc.inputs[6].default_value = (*[c * .45 for c in moss_col], 1); mc.inputs[7].default_value = (*[min(1, c * 1.7) for c in moss_col], 1)
        col = mix('MIX', r.outputs[0], col, mc.outputs[2])
    l.new(col, b.inputs['Base Color'])
    if t['rough']:
        mr = n.new('ShaderNodeMath'); mr.operation = 'MULTIPLY'; mr.inputs[1].default_value = rough; mr.use_clamp = True; l.new(tex(t['rough'], True), mr.inputs[0]); l.new(mr.outputs[0], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = min(1, .6 * rough)
    b.inputs['Metallic'].default_value = 1.0 if (metal is None and t['metal']) else (metal or 0)
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .1
    _mats[k] = m; return m

# the realm's house materials — every prop, frame and gate is cut from these
def brass(sc=1.5):    return pbr('Metal042A', sc, tint=(.93, .62, .27), rough=1.15, nstr=.6, ao=.75, name='brass')
def gold(sc=1.5):     return pbr('Metal048A', sc, tint=(1.0, .72, .26), rough=.8, nstr=.4, ao=.5, name='gold')
def iron(sc=1.5):     return pbr('Metal049A', sc, tint=(.20, .21, .22), rough=1.4, ao=.5, name='iron')
def steel(sc=1.5):    return pbr('Metal049A', sc, tint=(.66, .72, .78), rough=.9, ao=.4, name='steel')
def teak(sc=1.0):     return pbr('teak_veneer', sc, tint=(.62, .33, .16), rough=.75, ao=.6, coat=.15, name='teak')
def darkwood(sc=1.0): return pbr('wood_table_worn', sc, tint=(.62, .55, .5), rough=.8, ao=.6, coat=.1, name='darkwood')
def lacquer(col, name): return principled('lacquer_' + name, col, .28, coat=.9, bump=(14, .06))
def stone(sc=.5, moss=0.0): return pbr('marble_rock_01', sc, tint=(.62, .6, .55), rough=1.0, ao=.7, moss=moss, name='stone')
def paras(sc=.5, moss=0.0): return pbr('coast_sand_01', sc, tint=(.72, .62, .5), rough=1.0, ao=.8, moss=moss, name='paras')   # carved Balinese sandstone
def redbrick(sc=.5, moss=0.0): return pbr('red_brick_03', sc, tint=(1.0, .62, .45), rough=1.0, ao=.6, moss=moss, name='redbrick')

# ── geometry ───────────────────────────────────────────────────────
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh(name, verts, faces, mat=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = link(bpy.data.objects.new(name, me))
    if mat: me.materials.append(mat)
    if smooth: me.shade_smooth()
    return o
def bevel(o, w=.02, seg=2, angle=.6):
    m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = angle; m.harden_normals = True
    o.data.shade_smooth(); return o
def subsurf(o, n=2): m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = n; o.data.shade_smooth(); return o
def box(size, loc=(0, 0, 0), mat=None, bev=.02, rot=(0, 0, 0), seg=2):
    x, y, z = [s / 2 for s in size]
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    o = mesh('box', v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat); o.location = loc; o.rotation_euler = rot
    if bev: bevel(o, min(bev, min(size) * .45), seg)
    return o
def lathe(profile, loc=(0, 0, 0), mat=None, seg=64, rot=(0, 0, 0), bev=0, smooth=True, sharp=.7):
    """profile: [(radius, z)…] bottom→top, revolved round Z"""
    v = []; f = []; n = len(profile)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in profile: v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    shut = profile[0] == profile[-1]      # closed section = a ring, no caps
    if not shut and profile[0][0] > 1e-4: f.append(tuple(i * n for i in range(seg))[::-1])
    if not shut and profile[-1][0] > 1e-4: f.append(tuple(i * n + n - 1 for i in range(seg)))
    o = mesh('lathe', v, f, mat); o.location = loc; o.rotation_euler = rot
    bpy.context.view_layer.update()
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if smooth: o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=sharp)
    if bev: bevel(o, bev)
    return o
def sphere(r=1, loc=(0, 0, 0), mat=None, scale=(1, 1, 1), seg=48, rot=(0, 0, 0)):
    p = [(max(0, r * math.sin(math.pi * i / (seg // 2))), -r * math.cos(math.pi * i / (seg // 2))) for i in range(seg // 2 + 1)]
    o = lathe(p, loc, mat, seg, rot, sharp=3.2); o.scale = scale; return o
def torus(R, r, loc=(0, 0, 0), mat=None, rot=(0, 0, 0), a=96, b=20):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=a, minor_segments=b, location=loc, rotation=rot)
    o = bpy.context.object; o.data.shade_smooth()
    if mat: o.data.materials.append(mat)
    return o
def tube(pts, r, mat=None, cyclic=False, radii=None, res=8, kind='NURBS'):
    c = bpy.data.curves.new('tube', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; c.resolution_u = 12
    s = c.splines.new(kind); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    s.use_cyclic_u = cyclic
    if kind == 'NURBS': s.order_u = 4; s.use_endpoint_u = not cyclic
    o = link(bpy.data.objects.new('tube', c))
    if mat: c.materials.append(mat)
    return o
def extrude(outline, depth, mat=None, bev=.02, loc=(0, 0, 0), rot=(0, 0, 0), holes=(), res=3, smooth_pts=False):
    """flat 2D outline (XY) → bevelled solid, facing +Z"""
    c = bpy.data.curves.new('shape', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = depth / 2; c.bevel_depth = bev; c.bevel_resolution = res
    for ol in (outline, *holes):
        s = c.splines.new('POLY'); s.points.add(len(ol) - 1)
        for i, p in enumerate(ol): s.points[i].co = (p[0], p[1], 0, 1)
        s.use_cyclic_u = True
    o = link(bpy.data.objects.new('shape', c)); o.location = loc; o.rotation_euler = rot
    if mat: c.materials.append(mat)
    return o
def text3d(s, font, size=1, depth=.1, mat=None, bev=.015, loc=(0, 0, 0), rot=(0, 0, 0), space=1.0, res=4):
    c = bpy.data.curves.new('txt', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(f'{FONTS}/{font}', check_existing=True); c.size = size; c.extrude = depth / 2; c.bevel_depth = bev; c.bevel_resolution = res
    c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = space
    o = link(bpy.data.objects.new('txt', c)); o.location = loc; o.rotation_euler = rot
    if mat: c.materials.append(mat)
    return o
def smoothpoly(pts, n=8):
    """Catmull-Rom through closed control points"""
    out = []; k = len(pts)
    for i in range(k):
        p0, p1, p2, p3 = [Vector((*pts[(i + j) % k][:2], 0)) for j in (-1, 0, 1, 2)]
        for t in [x / n for x in range(n)]:
            q = .5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); out.append((q.x, q.y))
    return out
def ngon(n, r, a0=math.pi / 2): return [(r * math.cos(a0 + 2 * math.pi * i / n), r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]
def star2d(n, R, r, a0=math.pi / 2): return [((R if i % 2 == 0 else r) * math.cos(a0 + math.pi * i / n), (R if i % 2 == 0 else r) * math.sin(a0 + math.pi * i / n)) for i in range(2 * n)]
def roundrect(w, h, r, n=8):
    o = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1): t = math.radians(a + 90 * i / n); o.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return o
def displace(o, strength=.1, scale=1.0, seed=0, sub=0, kind='CLOUDS'):
    if sub: subsurf(o, sub)
    t = bpy.data.textures.new('d', kind); t.noise_scale = scale
    if kind == 'CLOUDS': t.noise_depth = 4
    m = o.modifiers.new('d', 'DISPLACE'); m.texture = t; m.strength = strength; m.texture_coords = 'GLOBAL'; return o
def parent(objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    e = link(bpy.data.objects.new('grp', None))
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale; return e
def grid_terrain(size, n, hfun, mat, loc=(0, 0, 0)):
    v = []; f = []
    for j in range(n + 1):
        for i in range(n + 1):
            x = (i / n - .5) * size[0]; y = (j / n - .5) * size[1]; v.append((x, y, hfun(x + loc[0], y + loc[1])))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; f.append((a, a + 1, a + n + 2, a + n + 1))
    o = mesh('terrain', v, f, mat, True); o.location = loc; return o
def fbm(x, y, s=1.0, o=4, z=0.0): return noise.fractal(Vector((x * s, y * s, z)), 1.0, 2.0, o, noise_basis='PERLIN_ORIGINAL')

# ── scanned CC0 models, instanced ──────────────────────────────────
_ph = {}
def ph(name):
    """import once; return the list of meshes (hidden originals)"""
    if name in _ph: return _ph[name]
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{CACHE}/models/{name}/{name}.gltf')
    new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == 'MESH']
    bpy.context.view_layer.update()
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; o.hide_render = True; o.hide_viewport = True
        for s in o.material_slots:
            if s.material and s.material.use_nodes and s.material.node_tree.nodes.get('Principled BSDF'):
                b = s.material.node_tree.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = .25
    ms.sort(key=lambda o: o.name); _ph[name] = ms; return ms
def put(name, loc, scale=1.0, rot=0.0, pick=None, tilt=(0, 0), center=True):
    """place an instance; pick = index into a multi-part set (each part is its own prop)"""
    ms = ph(name); ms = [ms[pick % len(ms)]] if pick is not None else ms; out = []
    pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    base = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)) if center else Vector((0, 0, 0))
    M = Matrix.Translation(Vector(loc)) @ Euler((tilt[0], tilt[1], rot)).to_matrix().to_4x4() @ Matrix.Diagonal((*(scale if isinstance(scale, tuple) else (scale,) * 3), 1)) @ Matrix.Translation(-base)
    for o in ms: c = o.copy(); c.hide_render = False; c.hide_viewport = False; link(c); c.matrix_world = M @ o.matrix_world; out.append(c)
    return out
def ph_size(name, pick=None):
    ms = ph(name); ms = [ms[pick % len(ms)]] if pick is not None else ms
    pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
    return tuple(max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3))

# ── the creatures ──────────────────────────────────────────────────
SKIN = dict(  # surface detail layered over each sculpt: kind, scale, strength, wet coat
    scales=('chocker', 'gus', 'fertle', 'whipper'), feathers=('bo', 'cliggy', 'creeper', 'flick', 'yellogen', 'fixie'),
    fur=('chomper', 'chunky', 'fygar', 'waterwolf', 'skyjumper'), wet=('peetaheater', 'snapper', 'swack', 'zappo', 'yelp', 'sixter', 'chocker', 'gus'))
def creature(name, loc=(0, 0, 0), height=None, size=None, rot=0.0, detail=True):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{CACHE}/glb/{name}.glb')
    ms = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']; bpy.context.view_layer.update()
    for o in ms: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    P = np.concatenate([_world_verts(o) for o in ms]); lo, hi = P.min(0), P.max(0)
    s = (height / (hi[2] - lo[2])) if height else (size / max(hi - lo)) if size else 1.0
    M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(s, 4) @ Matrix.Translation(-Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2])))
    for o in ms:
        o.matrix_world = M @ o.matrix_world
        for sl in o.material_slots:
            m = sl.material; nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
            if not b: continue
            b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.12, .05, .03); b.inputs['Subsurface Scale'].default_value = .25
            if name in SKIN['wet']: b.inputs['Coat Weight'].default_value = .55; b.inputs['Coat Roughness'].default_value = .18
            if name in SKIN['fur']: b.inputs['Sheen Weight'].default_value = .35; b.inputs['Sheen Roughness'].default_value = .4
            if b.inputs['Emission Color'].is_linked: b.inputs['Emission Strength'].default_value = 1.3
            # richer base colour — the scans came back a stop too pale
            lk = b.inputs['Base Color'].links
            if lk:
                src = lk[0].from_socket; g = nt.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value = 1.22; h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 1.08
                nt.links.new(src, g.inputs[0]); nt.links.new(g.outputs[0], h.inputs['Color']); nt.links.new(h.outputs[0], b.inputs['Base Color'])
            if detail:
                tc = nt.nodes.new('ShaderNodeTexCoord'); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .012
                if name in SKIN['scales']:
                    t = nt.nodes.new('ShaderNodeTexVoronoi'); t.feature = 'SMOOTH_F1'; t.inputs['Scale'].default_value = 34; out = t.outputs['Distance']; bp.inputs['Strength'].default_value = .35; bp.invert = True
                elif name in SKIN['fur'] + SKIN['feathers']:
                    t = nt.nodes.new('ShaderNodeTexNoise'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (60, 60, 12); nt.links.new(tc.outputs['Object'], mp.inputs[0]); t.inputs['Scale'].default_value = 1.4; t.inputs['Detail'].default_value = 5; out = t.outputs[0]; bp.inputs['Strength'].default_value = .4
                    nt.links.new(mp.outputs[0], t.inputs['Vector'])
                else:
                    t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 60; t.inputs['Detail'].default_value = 4; out = t.outputs[0]; bp.inputs['Strength'].default_value = .16
                if not t.inputs['Vector'].is_linked: nt.links.new(tc.outputs['Object'], t.inputs['Vector'])
                nt.links.new(out, bp.inputs['Height']); n0 = b.inputs['Normal'].links
                if n0: nt.links.new(n0[0].from_socket, bp.inputs['Normal'])
                nt.links.new(bp.outputs[0], b.inputs['Normal'])
    bpy.context.view_layer.update(); return ms
def _world_verts(o):
    v = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); M = np.array(o.matrix_world); return v @ M[:3, :3].T + M[:3, 3]
def fit_camera(objs, cam, margin=.03, bottom=True):
    """slide + shift the camera until the objects exactly fill the frame"""
    from bpy_extras.object_utils import world_to_camera_view as w2c
    sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in objs:
        if o.type == 'EMPTY': continue
        e = o.evaluated_get(dg); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', v); M = np.array(o.matrix_world); P.append(v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]); e.to_mesh_clear()
    P = np.concatenate(P); P = P[::max(1, len(P) // 6000)]
    asp = sc.render.resolution_x / sc.render.resolution_y; d = cam.data; d.shift_x = d.shift_y = 0
    for _ in range(14):
        bpy.context.view_layer.update(); Mi = np.array(cam.matrix_world.inverted()); q = P @ Mi[:3, :3].T + Mi[:3, 3]
        f = d.lens / 24.0 if d.type != 'ORTHO' else None      # vertical fit, 24 mm sensor height
        if f: X = q[:, 0] / -q[:, 2] * f; Y = q[:, 1] / -q[:, 2] * f
        else: X = q[:, 0] / d.ortho_scale; Y = q[:, 1] / d.ortho_scale
        w = (X.max() - X.min()) / asp; h = Y.max() - Y.min(); k = max(w, h) / (1 - 2 * margin)
        cx, cy = (X.max() + X.min()) / 2, (Y.max() + Y.min()) / 2
        if f:
            fwd = Vector(cam.matrix_world.to_3x3() @ Vector((0, 0, -1))); zc = -np.mean(q[:, 2]); cam.location += fwd * (zc * (1 - k)) * .9
        else: d.ortho_scale *= k
        big = max(1, asp)
        d.shift_x = cx / big if f else cx; d.shift_y = cy / big if f else cy
    if bottom: d.shift_y = (Y.min() + .5 - margin) / max(1, asp)
