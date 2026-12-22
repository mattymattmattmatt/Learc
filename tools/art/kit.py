"""kit.py — the realm's architecture kit: split gates, meru pagodas, shrines,
pillars, palms, lamps and banners, all built from code and textured with lib's
house materials."""
from lib import *
from lib import _mats, _img

# ── ornament ───────────────────────────────────────────────────────
CURL = smoothpoly([(-.42, 0), (.42, 0), (.40, .22), (.60, .30), (.62, .52), (.42, .60), (.34, .48), (.30, .74), (.14, .92), (.0, 1.25), (-.14, .92), (-.30, .74), (-.34, .48), (-.42, .60), (-.62, .52), (-.60, .30), (-.40, .22)], 5)
HALFCURL = smoothpoly([(0, 0), (.62, 0), (.95, .16), (1.12, .48), (1.02, .84), (.74, .92), (.62, .72), (.76, .58), (.70, .44), (.52, .50), (.46, .80), (.24, 1.12), (0, 1.3)], 6)
def antefix(size, loc, rot=0.0, mat=None, depth=.28, lean=0.0):
    """leaf-shaped crest that sits on ledges, facing −Y"""
    a = extrude(CURL, depth, mat, .05, res=2); b = extrude([(x * .58, y * .58 + .16) for x, y in CURL], depth + .16, mat, .04, res=2); c = sphere(.13, (0, .36, depth * .5 + .12), mat, seg=14)
    return parent([a, b, c], loc, (math.pi / 2 - lean, 0, rot), size)
def corner_curl(size, loc, rot, mat):
    a = extrude(HALFCURL, .3, mat, .06, res=2); b = extrude([(x * .55 + .05, y * .55 + .1) for x, y in HALFCURL], .46, mat, .04, res=2)
    return parent([a, b], loc, (math.pi / 2, 0, rot), size)

def slab(x0, x1, d, z, h, mat, bev=.03, y=0.0): return box((abs(x1 - x0), d, h), ((x0 + x1) / 2, y, z + h / 2), mat, bev)

def split_gate(gap=2.0, H=9.0, loc=(0, 0, 0), brick=None, trim=None, tiers=7, depth=2.6, W=3.4, orn=True):
    """candi bentar — the mountain cut in two"""
    out = []; brick = brick or redbrick(.45, .25); trim = trim or paras(.6, .3)
    for sgn in (-1, 1):
        objs = []; z = 0.0; hs = [H * w for w in np.array([1.9, 1.25, 1.05, .9, .75, .62, .5][:tiers]) / sum([1.9, 1.25, 1.05, .9, .75, .62, .5][:tiers])]
        for i, h in enumerate(hs):
            f = 1 - (i / tiers) ** 1.12 * .93; w = W * f; d = depth * (1 - .62 * i / tiers); gi = 0
            objs += [slab(gi, w + .30 * f + .05, d + .36, z, h * .10, trim), slab(gi, w + .18 * f + .03, d + .22, z + h * .10, h * .07, brick), slab(gi, w, d, z + h * .17, h * .50, brick)]
            # inset carved panel + pilasters on the face
            if w > .8:
                for fy in (-1, 1):
                    objs += [box((w * .46, .12, h * .34), (w * .5, fy * d / 2, z + h * .42), trim, .03), box((w * .34, .2, h * .22), (w * .5, fy * d / 2, z + h * .42), trim, .05)]
                    if orn and fy < 0: objs.append(antefix(h * .19, (w * .5, -d / 2 - .1, z + h * .33), 0, trim))
                for px in (.08 * w, .92 * w): objs.append(box((w * .12, d + .10, h * .5), (px, 0, z + h * .42), trim, .02))
            objs += [slab(gi, w + .10 * f, d + .14, z + h * .67, h * .07, trim), slab(gi, w + .24 * f + .03, d + .30, z + h * .74, h * .08, brick), slab(gi, w + .40 * f + .06, d + .46, z + h * .82, h * .09, trim), slab(gi, w + .16 * f, d + .16, z + h * .91, h * .10, brick)]
            if orn:
                k = (.34 * f + .2) * H / 9; zz = z + h * .91
                objs += [corner_curl(k * 1.35, (w + .02, -d / 2 - .12, zz), 0, trim), corner_curl(k * 1.35, (w + .02, d / 2 + .12, zz), 0, trim)]
                for q in ((.25, .75) if w > 1.6 else (.5,)): objs.append(antefix(k * .95, (w * q, -d / 2 - .16, zz), 0, trim))
            z += h
        objs += [slab(0, W * .12 + .1, depth * .34, z, .22 * H / 9, trim), lathe([(.0, 0), (.2, 0), (.26, .12), (.12, .22), (.2, .36), (.13, .56), (.05, .86), (0, 1.25)], (.14, 0, z + .2 * H / 9), trim, 20)]
        e = parent(objs, (loc[0] + sgn * gap / 2, loc[1], loc[2]), scale=(sgn, 1, 1)); out.append(e)
    return out

def steps(w, n, loc, mat, rise=.2, run=.42, side=None):
    for i in range(n): box((w, run * (n - i) + .4, rise), (loc[0], loc[1] - run * (n - i) / 2 + .2, loc[2] + rise * (i + .5)), mat, .035)
    if side:
        for sx in (-1, 1): box((.55, run * n + .5, rise * n * .55), (loc[0] + sx * (w / 2 + .25), loc[1] - run * n / 2, loc[2] + rise * n * .275), side, .06)

def roof(R, h, loc, mat, trim=None, seg=4, lift=.16):
    """thatched pyramid roof with a swept profile and upturned corners"""
    n = 26; m = 12; v = []; f = []
    for k in range(m + 1):
        t = k / m; r = R * ((1 - t) ** .78 * .9 + .1 * (1 - t)); z = h * (t ** 1.35)
        for i in range(4 * n):
            s = i // n; u = (i % n) / n * 2 - 1; a = s * math.pi / 2; x, y = r, u * r; zz = z + lift * R * (abs(u) ** 5) * (1 - t) ** 2 + .012 * R * math.sin(i * 2.4 + k * 3.1)
            v.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), zz))
    N = 4 * n
    for k in range(m):
        for i in range(N): j = (i + 1) % N; f.append((k * N + i, k * N + j, (k + 1) * N + j, (k + 1) * N + i))
    f.append(tuple(range(m * N, (m + 1) * N)))
    o = mesh('roof', v, f, mat, True); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .13 * R; s.offset = -1; o.location = loc
    return o
def thatch(): return pbr('burned_ground_01', .9, tint=(.42, .36, .32), rough=1.0, ao=.5, name='thatch')
def meru(tiers=5, R=2.4, loc=(0, 0, 0), rot=0.0, base=True, wood=None, red=None):
    wood = wood or teak(.6); red = red or principled('temple_red', (.42, .035, .02), .42, coat=.25, bump=(8, .1)); g = gold(1.2); t = thatch(); st = stone(.5, .45); objs = []; z = 0
    if base:
        for i, (r, h) in enumerate(((1.12, .35), (1.0, .3), (.9, .5), (1.0, .2))): objs.append(box((R * r * 1.5,) * 2 + (h,), (0, 0, z + h / 2), [st, redbrick(.5, .3)][i == 2], .05)); z += h
    r = R; body = .95 * R / 2.4
    for i in range(tiers):
        h = r * (.62 if i else .8); bw = r * .92; hh = body * (1.5 if i == 0 else .62) * (r / R) ** .5
        objs += [box((bw, bw, hh), (0, 0, z + hh / 2), red, .02)]
        for sx in (-1, 1):
            for sy in (-1, 1): objs.append(box((.11 * r, .11 * r, hh), (sx * bw * .56, sy * bw * .56, z + hh / 2), wood, .02))
        for zz in (.08, .92): objs.append(box((bw * 1.16, bw * 1.16, .07 * r), (0, 0, z + hh * zz), g, .015))
        if i == 0:
            for a in range(4): objs.append(box((bw * .42, .08, hh * .72), (math.sin(a * math.pi / 2) * bw * .5, -math.cos(a * math.pi / 2) * bw * .5, z + hh * .45), g, .02, (0, 0, a * math.pi / 2)))
        z += hh; objs.append(roof(r * 1.02, h, (0, 0, z - .02 * r), t)); z += h * .60; r *= .80
    z += r * .32
    objs.append(lathe([(0, 0), (.2, 0), (.24, .1), (.1, .2), (.18, .34), (.08, .5), (.12, .62), (.03, .9), (0, 1.2)], (0, 0, z), g, 24)); objs[-1].scale = (R / 2.6,) * 3
    return parent(objs, loc, (0, 0, rot))

def shrine_post(loc, h=1.6, mat=None, trim=None, lamp=True, s=1.0, energy=55):
    mat = mat or stone(.7, .4); trim = trim or paras(.9, .3); o = []; z = 0
    for w, hh, m in ((.80, .16, mat), (.66, .12, trim), (.46, h * .5, mat), (.60, .10, trim), (.72, .12, mat), (.52, .10, trim)): o.append(box((w, w, hh), (0, 0, z + hh / 2), m, .025)); z += hh
    for a in range(4): o.append(antefix(.20, (.30 * math.sin(a * math.pi / 2), -.30 * math.cos(a * math.pi / 2), z - .02), a * math.pi / 2, trim))
    if lamp:
        for sx in (-1, 1):
            for sy in (-1, 1): o.append(box((.07, .07, .42), (sx * .17, sy * .17, z + .21), trim, .01))
        o.append(sphere(.11, (0, 0, z + .17), principled('flame', (1, .5, .15), .5, emit=(1, .42, .1), emit_s=28), (1, 1, 1.6), 16)); z += .42
        o.append(roof(.40, .34, (0, 0, z), mat)); o.append(lathe([(0, 0), (.08, 0), (.10, .06), (.04, .12), (0, .26)], (0, 0, z + .3), trim, 14))
        L = point((loc[0], loc[1] - .3 * s, loc[2] + (z - .2) * s), energy * s * s, (1, .52, .2), .12)
    return parent(o, loc, scale=s)

def pillar(h=6, r=.42, loc=(0, 0, 0), mat=None, trim=None, seg=8):
    mat = mat or stone(.5); trim = trim or gold(1); o = [box((r * 3, r * 3, .3), (0, 0, .15), mat, .05), box((r * 2.6, r * 2.6, .25), (0, 0, .42), trim, .05)]
    p = [(r * 1.15, .5), (r * 1.3, .7), (r * 1.05, .9), (r, 1.05), (r * .94, h * .5), (r, h - 1.0), (r * 1.08, h - .95), (r * 1.3, h - .75), (r * 1.1, h - .55), (r * 1.6, h - .3)]
    o.append(lathe(p, (0, 0, 0), mat, seg * 4, bev=.0)); o += [torus(r * 1.04, r * .12, (0, 0, z), trim, a=40, b=10) for z in (1.08, h * .33, h * .37, h - 1.02)]
    o += [box((r * 3.6, r * 3.6, .3), (0, 0, h - .15), trim, .06)]
    for a in range(4): o.append(antefix(r * 1.5, (r * 1.7 * math.sin(a * math.pi / 2), -r * 1.7 * math.cos(a * math.pi / 2), h - .9), a * math.pi / 2, trim, lean=-.3))
    return parent(o, loc)

# ── greenery ───────────────────────────────────────────────────────
def leafmat(name='palm', col=(.09, .22, .03), col2=(.30, .42, .06)):
    k = ('leaf', name)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .42
    oi = nt.nodes.new('ShaderNodeObjectInfo'); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.3; ge = nt.nodes.new('ShaderNodeNewGeometry')
    ad = nt.nodes.new('ShaderNodeMath'); nt.links.new(ge.outputs['Random Per Island'], ad.inputs[0]); nt.links.new(oi.outputs['Random'], ad.inputs[1]); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .5; nt.links.new(ad.outputs[0], mu.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(mu.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (*col, 1); mx.inputs[7].default_value = (*col2, 1); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(mx.outputs[2], tr.inputs[0]); ms = nt.nodes.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .35; nt.links.new(b.outputs[0], ms.inputs[1]); nt.links.new(tr.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], nt.nodes['Material Output'].inputs[0])
    _mats[k] = m; return m
def _frond_mesh(L=2.6, droop=1.0, leaflets=46, mat=None, seed=0):
    rnd = random.Random(seed); v = []; f = []
    def spine(t): a = .75 - 1.75 * droop * t; return Vector((L * (t - .10 * t * t), 0, L * (.62 * t - .85 * droop * t * t)))
    for i in range(leaflets):
        t = .12 + .88 * i / leaflets; p = spine(t); d = (spine(min(1, t + .02)) - spine(t - .02)).normalized(); l = L * .34 * math.sin(math.pi * min(1, t * .86 + .12)) ** .6 * rnd.uniform(.85, 1.1); w = L * .017
        for s in (-1, 1):
            out = (Vector((0, s, 0)) * .86 + d * .62 + Vector((0, 0, -.30 - .35 * t + rnd.uniform(-.12, .12)))).normalized(); k = len(v); mid = p + out * l * .5 + Vector((0, 0, l * .06)); tip = p + out * l + Vector((0, 0, -l * .26))
            v += [p - d * w * .6, p + d * w * .6, mid + d * w, mid - d * w, tip]; f += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    for i in range(14):   # midrib
        a, b = spine(i / 14), spine((i + 1) / 14); r = L * .011 * (1 - i / 15); k = len(v)
        v += [a + Vector((0, -r, 0)), a + Vector((0, r, 0)), a + Vector((0, 0, r * 1.5)), b + Vector((0, -r, 0)), b + Vector((0, r, 0)), b + Vector((0, 0, r * 1.5))]; f += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4), (k + 2, k, k + 3, k + 5)]
    me = bpy.data.meshes.new('frond'); me.from_pydata([tuple(x) for x in v], [], f); me.materials.append(mat); me.shade_smooth(); return me
_fr = {}
def palm(loc, h=7.0, lean=(.8, .2), seed=0, L=2.9, n=17):
    r = random.Random(seed); lm = leafmat(); key = (bpy.context.scene.as_pointer(), L)
    if key not in _fr: _fr[key] = [_frond_mesh(L, d, seed=i, mat=lm) for i, d in enumerate((.45, .75, 1.0, 1.25, 1.55))]
    pts = [Vector(loc) + Vector((lean[0] * (t ** 1.6) * h * .3, lean[1] * (t ** 1.6) * h * .3, h * t)) for t in [i / 9 for i in range(10)]]
    bark = pbr('bark_brown_02', .8, tint=(.95, .85, .72), ao=.4, name='palmbark')
    tube(pts, .17, bark, radii=[1.5, 1.12, 1, .95, .92, .88, .85, .82, .8, .95]); top = pts[-1]
    for i in range(int(h * 3)):   # growth rings
        t = (i + .5) / (h * 3); q = t * 9; j = min(8, int(q)); p = pts[j].lerp(pts[j + 1], q - j); torus(.17 * (1.2 - .35 * t), .022, tuple(p), bark, a=16, b=6)
    for i in range(n):
        a = i * 2.39996 + r.random() * .3; k = i / n; me = _fr[key][min(4, int(k * 5))]; o = link(bpy.data.objects.new('frond', me)); o.location = top + Vector((0, 0, .05)); o.rotation_euler = (r.uniform(-.2, .2), -.9 * (1 - k) + .15, a); o.scale = (r.uniform(.85, 1.08),) * 3
    nut = principled('nut', (.16, .10, .03), .5)
    for i in range(5): sphere(.15, tuple(top + Vector((.24 * math.cos(i * 1.26), .24 * math.sin(i * 1.26), -.12))), nut, seg=14)
def scatter(names, area_, n, seed=0, scale=(.8, 1.3), hfun=lambda x, y: 0, avoid=lambda x, y: False, pick=True, tilt=.08):
    r = random.Random(seed); c = 0; t = 0
    while c < n and t < n * 30:
        t += 1; x = r.uniform(area_[0], area_[1]); y = r.uniform(area_[2], area_[3])
        if avoid(x, y): continue
        nm = r.choice(names); s = r.uniform(*scale); put(nm, (x, y, hfun(x, y)), s, r.uniform(0, 6.28), r.randrange(len(ph(nm))) if pick else None, (r.uniform(-tilt, tilt), r.uniform(-tilt, tilt))); c += 1

# ── cloth & light ──────────────────────────────────────────────────
def banner(loc, w=1.0, h=3.2, col=(.45, .03, .02), rot=0.0, emblem=True, seed=0):
    nx, ny = 14, 40; v = []; f = []; r = random.Random(seed); ph0 = r.random() * 6
    for j in range(ny + 1):
        t = j / ny
        for i in range(nx + 1):
            u = i / nx - .5; cut = .28 * w * (abs(u) * 2) if j == ny else 0; v.append((u * w * (1 - .04 * t), .09 * math.sin(u * 9 + ph0 + t * 2) * (.3 + t) * w + .06 * math.sin(t * 7 + ph0), -h * t + (.0 if j < ny else cut - .1)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + nx + 1, a + nx + 2, a + 1))
    c = pbr('velour_velvet', 1.2, tint=tuple(min(1, x * 2.6) for x in col), sat=0, val=1.3, name='cloth%.2f%.2f' % col[:2]); o = mesh('banner', v, f, c, True); g = gold(1.4); objs = [o]
    objs.append(tube([(-w * .62, 0, .04), (0, 0, .04), (w * .62, 0, .04)], .045, g, kind='POLY')); objs += [sphere(.085, (s * w * .64, 0, .04), g, seg=16) for s in (-1, 1)]
    for s in (-1, 1): objs.append(tube([(v[(ny + 0) * 0 + 0][0] * s * -1 * .92, -.02 + .09 * math.sin(s * 4.2 + ph0 + t * 2) * (.3 + t) * w + .06 * math.sin(t * 7 + ph0), -h * t * .97) for t in [k / 16 for k in range(17)]], .018, g))
    if emblem:
        e = extrude(star2d(8, .27 * w, .16 * w), .03, g, .012, res=2); e.rotation_euler = (math.pi / 2, 0, 0); e.location = (0, -.1 * w - .06, -h * .36); objs.append(e); t2 = torus(.33 * w, .02, (0, -.1 * w - .05, -h * .36), g, (math.pi / 2, 0, 0), 40, 8); objs.append(t2)
    return parent(objs, loc, (0, 0, rot))
def penjor(loc, h=7, side=1):
    """tall bent bamboo festival pole with a hanging ornament"""
    b = principled('bamboo', (.55, .42, .14), .45); y = principled('janur', (.80, .60, .18), .6); L = Vector(loc)
    pts = [L + Vector((side * max(0, t - .5) ** 2 * 7.5, 0, h * (t - max(0, t - .62) ** 2 * 1.9))) for t in [i / 14 for i in range(15)]]; tube(pts, .06, b, radii=[1.3 - i * .07 for i in range(15)])
    tip = pts[-1]
    for i in range(16):
        p = pts[4 + i * 10 // 16]; o = extrude(smoothpoly([(-.05, 0), (.05, 0), (.13, -.45), (.0, -.85), (-.13, -.45)], 4), .01, y, .004, tuple(p), (math.pi / 2, 0, i * .8), res=1)
    tube([tip, tip + Vector((0, 0, -.8))], .012, y, kind='POLY')
    for z, r in ((-.8, .2), (-1.05, .28), (-1.4, .2), (-1.7, .1)): lathe([(0, 0), (r, -.03), (r * .7, -.16), (0, -.2)], tuple(tip + Vector((0, 0, z))), y, 16)
def lamp_hang(loc, r=.34, drop=1.2, energy=60, col=(1, .5, .18)):
    g = brass(2); em = principled('lampglow', (1, .6, .3), .5, emit=(1, .46, .13), emit_s=9); x, y, z = loc
    tube([(x, y, z + drop), (x, y, z)], .014, g, kind='POLY'); sphere(r * .8, loc, em, (1, 1, 1.05), 24)
    for i in range(8): a = i * math.pi / 4; tube([(x + r * .86 * math.cos(a) * math.sin(t), y + r * .86 * math.sin(a) * math.sin(t), z - r * .95 * math.cos(t)) for t in [math.pi * k / 10 for k in range(11)]], .018, g, res=3)
    for zz, rr in ((r * .85, .42), (-r * .85, .42)): lathe([(0, -.05), (r * rr, -.05), (r * rr * 1.2, 0), (r * rr, .05), (0, .09)], (x, y, z + zz), g, 24)
    torus(r * .9, .028, loc, g, a=40, b=8); tube([(x, y, z - r), (x, y, z - r - .35)], .03, principled('tassel', (.5, .04, .02), .8)); point((x, y - r * 1.4, z), energy, col, r)

# ── more landmarks ─────────────────────────────────────────────────
def stupa(R, loc, mat, trim=None):
    """perforated bell stupa, Borobudur style"""
    trim = trim or mat; o = [lathe([(R * 1.12, 0), (R * 1.12, .10 * R), (R * 1.2, .16 * R), (R * 1.2, .26 * R), (R * 1.02, .32 * R)], (0, 0, 0), mat, 40)]
    prof = lambda t: R * (1.0 - .10 * t - .55 * max(0, t - .55) ** 2 * 3.2); inner = principled('stupadark', (.03, .028, .025), 1); o.append(lathe([(prof(k / 10) * .86, R * (.3 + 1.05 * k / 10)) for k in range(11)], (0, 0, 0), inner, 32))
    for row in range(4):
        n = 14
        for i in range(n):
            a = 2 * math.pi * (i + row * .5) / n; t = (row + .5) / 4.6; r = prof(t) * .95; q = box((R * .25, R * .13, R * .25), (r * math.cos(a), r * math.sin(a), R * (.32 + 1.05 * t)), mat, .015 * R, (0, -.35 * t, a), 1); q.rotation_euler = Euler((math.pi / 4, 0, 0)).to_matrix().to_euler(); q.rotation_euler = (Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(math.pi / 4, 3, 'X')).to_euler(); q.scale = (.6, 1.65, 1.0); o.append(q)
    for z in (.30, 1.22): o.append(torus(prof((z - .3) / 1.05) * 1.02, .055 * R, (0, 0, R * z), mat, a=40, b=8))
    o.append(lathe([(prof(.88) * 1.02, 0), (prof(1) * 1.0, .10 * R), (.42 * R, .30 * R), (.34 * R, .32 * R), (.34 * R, .46 * R), (.22 * R, .5 * R), (.17 * R, .82 * R), (.05 * R, 1.25 * R), (0, 1.3 * R)], (0, 0, R * 1.24), trim, 32)); return parent(o, loc)
def pyramid(loc, W=11, n=5, h=1.35, mat=None, trim=None, orn=True, stair=2.4):
    mat = mat or stone(.45, .5); trim = trim or paras(.6, .4); o = []; x, y, z = loc
    for i in range(n):
        w = W * (1 - i * .165); z0 = z + i * h
        box((w + .4, w + .4, h * .16), (x, y, z0 + h * .08), trim, .05); box((w, w, h * .62), (x, y, z0 + h * .46), mat, .04); box((w + .22, w + .22, h * .10), (x, y, z0 + h * .80), trim, .04); box((w + .55, w + .55, h * .15), (x, y, z0 + h * .925), trim, .05)
        k = max(3, int(w / 1.35))
        for j in range(k):
            px = x - w / 2 + w * (j + .5) / k
            if abs(px - x) < stair * .72: continue
            box((w / k * .62, .16, h * .42), (px, y - w / 2, z0 + h * .46), trim, .03)
            if orn: antefix(h * .24, (px, y - w / 2 - .12, z0 + h * .30), 0, trim); antefix(h * .34, (px, y - w / 2 - .22, z0 + h), 0, trim)
        for s in (-1, 1): corner_curl(h * .62, (x + s * (w / 2 + .1), y - w / 2 - .15, z0 + h), 0 if s > 0 else math.pi, trim)
    T = n * h; m = int(T / .23); run = W * .165 / 2 * n + .8
    for i in range(m): t = i / m; yy = y - W / 2 - 1.0 + run * t * 1.0; box((stair, .62 + run / m, .26), (x, yy + .3, z + T * t + .1), stone(.5, .3), .03)
    for s in (-1, 1):
        L = math.hypot(run, T); box((.42, L + .4, .5), (x + s * (stair / 2 + .2), y - W / 2 - .85 + run / 2, z + T / 2 + .1), trim, .06, (math.atan2(T, run), 0, 0)); put('gothic_statue', (x + s * (stair / 2 + 1.0), y - W / 2 - 1.5, z), .95, -s * .3)
    return T
def medallion(loc, R, base, metal):
    """inlaid sun-wheel at the centre of every arena"""
    x, y, z = loc; lathe([(0, 0), (R, 0), (R, .06), (R - .04, .09), (0, .09)], loc, base, 72)
    for r, w in ((.94, .035), (.62, .025), (.30, .03)): torus(R * r, w * R * .6, (x, y, z + .085), metal, a=96, b=8)
    extrude(star2d(8, R * .60, R * .33), .03, metal, .015, (x, y, z + .09), res=2); extrude(star2d(8, R * .44, R * .24), .05, base, .015, (x, y, z + .10), res=2); lathe([(R * .20, 0), (R * .2, .06), (R * .1, .12), (0, .13)], (x, y, z + .08), metal, 32)
    for i in range(16): a = math.pi * i / 8; o = extrude(smoothpoly([(-.07 * R, 0), (.07 * R, 0), (.09 * R, .12 * R), (0, .25 * R), (-.09 * R, .12 * R)], 4), .03, metal, .012, (x + R * .66 * math.cos(a), y + R * .66 * math.sin(a), z + .09), (0, 0, a - math.pi / 2), res=2)
def flame(loc, s=1.0, energy=420):
    """layered teardrop flame"""
    r = random.Random(hash(loc) & 999)
    for k, (w, h, e, c) in enumerate(((.34, 1.55, 1.5, (1, .14, .0)), (.23, 1.05, 3.0, (1, .30, .0)), (.12, .60, 6, (1, .55, .04)))):
        m = principled('flame%d' % k, c, 1, emit=c, emit_s=e)
        for j in range(3 if k < 2 else 1): hh = h * s * r.uniform(.65, 1) if j else h * s; ww = w * s * (.6 if j else 1); a = r.random() * 6; pr = [(ww * math.sin(math.pi * (t ** .62)) * (1 - t) ** .55 * 1.35 + .001, hh * t) for t in [q / 14 for q in range(15)]]; pr[0] = (0, 0); pr[-1] = (0, hh); o = lathe(pr, (loc[0] + (.15 * s * math.cos(a) if j else 0), loc[1] - k * .05 * s, loc[2]), m, 20, (r.uniform(-.25, .25), r.uniform(-.25, .25), a)); displace(o, .12 * s, .3 * s, sub=1)
    point((loc[0], loc[1] - .5 * s, loc[2] + .8 * s), energy, (1, .42, .12), .3 * s)

# ── plate finishing: aerial perspective, beams, bloom and grade ────
def finish(path, fog=None, near=5, far=80, fogmax=.8, skyfog=.12, bloom=.35, thresh=1.4, sat=1.05, gain=(1, 1, 1), lift=(1, 1, 1), beams=None, skytint=None, falloff='LINEAR'):
    s = bpy.context.scene; s.view_layers[0].use_pass_mist = True
    for o in s.objects:
        if o.type == 'LIGHT': o.visible_camera = False
    ms = s.world.mist_settings; ms.start = near; ms.depth = far - near; ms.falloff = falloff; s.render.film_transparent = True
    # the sky is rendered on its own so haze can sit in front of it, not on it
    s2 = bpy.data.scenes.new('sky'); s2.world = s.world; s2.camera = s.camera; s2.collection.objects.link(s.camera); s2.render.engine = 'CYCLES'; s2.cycles.samples = 4; s2.cycles.use_denoising = False; s2.cycles.device = 'CPU'
    for k in ('resolution_x', 'resolution_y', 'resolution_percentage'): setattr(s2.render, k, getattr(s.render, k))
    s.use_nodes = True; nt = s.node_tree; n = nt.nodes; l = nt.links; n.clear(); rl = n.new('CompositorNodeRLayers'); sk = n.new('CompositorNodeRLayers'); sk.scene = s2; col = rl.outputs['Image']; sky = sk.outputs['Image']
    def mix(mode, f, a, b):
        m = n.new('CompositorNodeMixRGB'); m.blend_type = mode
        if isinstance(f, (int, float)): m.inputs[0].default_value = f
        else: l.new(f, m.inputs[0])
        for i, v in ((1, a), (2, b)):
            if isinstance(v, tuple): m.inputs[i].default_value = (*v, 1)
            else: l.new(v, m.inputs[i])
        return m.outputs[0]
    if skytint: sky = mix('MULTIPLY', 1.0, sky, tuple(skytint))
    if fog:
        mm = n.new('CompositorNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = fogmax; l.new(rl.outputs['Mist'], mm.inputs[0]); sky = mix('MIX', skyfog, sky, fog)
        fa = n.new('CompositorNodeSetAlpha'); fa.mode = 'APPLY'; fa.inputs[0].default_value = (*fog, 1); l.new(rl.outputs['Alpha'], fa.inputs[1]); col = mix('MIX', mm.outputs[0], col, fa.outputs[0]); sa = n.new('CompositorNodeSetAlpha'); sa.mode = 'REPLACE_ALPHA'; l.new(col, sa.inputs[0]); l.new(rl.outputs['Alpha'], sa.inputs[1]); col = sa.outputs[0]
    ao = n.new('CompositorNodeAlphaOver'); l.new(sky, ao.inputs[1]); l.new(col, ao.inputs[2]); col = ao.outputs[0]
    if beams:
        sb = n.new('CompositorNodeSunBeams'); src, length, amt = beams
        try: sb.source = src; sb.ray_length = length
        except AttributeError: sb.inputs['Source'].default_value[:2] = src; sb.inputs['Length'].default_value = length
        inv = n.new('CompositorNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; l.new(rl.outputs['Alpha'], inv.inputs[1]); l.new(mix('MULTIPLY', 1.0, sky, inv.outputs[0]), sb.inputs[0]); col = mix('ADD', amt, col, sb.outputs[0])
    if bloom:
        g = n.new('CompositorNodeGlare'); g.glare_type = 'BLOOM'; g.quality = 'HIGH'
        for k, v in (('Threshold', thresh), ('Strength', bloom), ('Size', .62), ('Smoothness', .3), ('Maximum', 12.0)):
            if k in g.inputs: g.inputs[k].default_value = v
        l.new(col, g.inputs[0]); col = g.outputs[0]
    cb = n.new('CompositorNodeColorBalance'); cb.lift = lift; cb.gain = gain; l.new(col, cb.inputs['Image'] if 'Image' in cb.inputs else cb.inputs[1]); col = cb.outputs[0]
    hs = n.new('CompositorNodeHueSat'); hs.inputs['Saturation'].default_value = sat; l.new(col, hs.inputs['Image']); col = hs.outputs[0]
    o = n.new('CompositorNodeComposite'); l.new(col, o.inputs[0]); s.render.image_settings.color_mode = 'RGB'; render(path)
