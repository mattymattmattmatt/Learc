"""props.py — game-ready props for the 3D duels, modelled here, baked to one atlas.
   blender -b --python props.py -- [atlas px] [samples] [props|props2]   → $ART_OUT/<set>.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh, random
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; PX = int(a[0]) if a else 2048; SPP = int(a[1]) if len(a) > 1 else 24; SET = a[2] if len(a) > 2 else 'props'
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
if SET == 'props':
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
else:
    UP = (math.pi / 2, 0, 0); wood = teak(1.2); cl = lambda n, c, r=.45, **k: principled('q_' + n, c, r, **k); cr_ = cl('cream', (.86, .78, .60), .5, bump=(26, .12)); blk = cl('rubber', (.018, .018, .02), .55, bump=(30, .2))
    # egg: painted for a temple offering
    eg = [(.50 * math.sin(math.pi * i / 22) * (1 - .16 * math.cos(math.pi * i / 22) * -1 if i < 11 else 1 + .16 * math.cos(math.pi * i / 22)), -.64 * math.cos(math.pi * i / 22)) for i in range(23)]
    er = lambda z: max(.02, min(((r, abs(y - z)) for r, y in eg), key=lambda q: q[1])[0])
    P = [lathe(eg, (0, 0, 0), cr_, 36)] + [torus(er(z) + .004, w, (0, 0, z), m, a=36, b=6) for z, w, m in ((-.16, .030, gd), (.16, .030, gd), (-.30, .016, red_), (.30, .016, red_))]
    for i in range(10): t = i * .6283; P.append(sphere(.052, (.52 * math.cos(t), .52 * math.sin(t), 0), red_ if i % 2 else principled('q_teal', (.02, .28, .27), .3), (1, 1, 1.5), 10))
    done('egg', P, 1100)
    # bomb: an iron pot, brass-bound, its fuse alight in the game
    P = [sphere(.52, (0, 0, 0), ir, seg=28), torus(.525, .045, (0, 0, 0), br, a=32, b=8), torus(.525, .045, (0, 0, 0), br, (math.pi / 2, 0, 0), a=32, b=8), lathe([(0, .46), (.20, .46), (.20, .64), (.15, .68), (0, .68)], (0, 0, 0), br, 18), tube([(0, 0, .66), (.04, 0, .80), (.15, .03, .88), (.26, 0, .86)], .035, cl('fuse', (.55, .42, .24), .9))]
    P += [sphere(.075, (.40 * sx, .40 * sy, sz * .26), br, seg=8) for sx in (-.86, .86) for sy in (-.86, .86) for sz in (-1, 1)]; done('bomb', P, 1000)
    # log: a teak trunk turned for rolling, bound in brass
    pr = [(0, -2.6), (.50, -2.6), (.55, -2.5), (.55, 2.5), (.50, 2.6), (0, 2.6)]; P = [lathe(pr, (0, 0, 0), pbr('bark_brown_02', .7, tint=(.92, .68, .46), rough=1, ao=.8, name='q_bark'), 26, (0, math.pi / 2, 0))]
    P += [torus(.56, .05, (x, 0, 0), br, (0, math.pi / 2, 0), a=28, b=8) for x in (-2.45, -1.2, 0, 1.2, 2.45)] + [lathe([(0, 0), (.46, 0), (.44, .05), (0, .05)], (s_ * 2.6 - (.05 if s_ < 0 else 0), 0, 0), wood, 24, (0, math.pi / 2, 0)) for s_ in (-1, 1)]
    P += [extrude(star2d(8, .30, .16), .05, gd, .012, (s_ * 2.67, 0, 0), (math.pi / 2, 0, math.pi / 2), res=1) for s_ in (-1, 1)]; done('log', P, 1400)
    # slab: a block of temple wall, carved with a sun
    P = [box((1.5, .72, 2.7), (0, 0, 1.35), cream, .05), box((1.22, .10, 2.36), (0, -.37, 1.35), pbr('coast_sand_01', .8, tint=(.66, .55, .42), rough=1, ao=.9, name='q_panel'), .03), extrude(star2d(12, .52, .33), .10, cream, .025, (0, -.44, 1.5), UP, res=1), lathe([(0, 0), (.24, 0), (.20, .10), (0, .15)], (0, -.48, 1.5), red_, 24, UP), torus(.27, .045, (0, -.49, 1.5), gd, UP, a=28, b=8), torus(.55, .035, (0, -.43, 1.5), cream, UP, a=32, b=6)]
    P += [box((1.62, .84, .22), (0, 0, z), cream, .05) for z in (.11, 2.62)] + [sphere(.065, (x, -.43, z), gd, seg=8) for x in (-.5, .5) for z in (.42, 2.32)] + [box((.9, .08, .07), (0, -.43, z), cream, .02) for z in (.62, .76, 2.26)]; done('slab', P, 1500)
    # curl: a curling stone fit for a temple
    P = [lathe([(0, -.24), (.40, -.24), (.60, -.12), (.64, 0), (.60, .14), (.44, .24), (0, .24)], (0, 0, .24), pbr('dark_rock', 1.0, tint=(.55, .66, .74), rough=.55, ao=.6, coat=.5, name='q_granite'), 36), torus(.635, .045, (0, 0, .24), br, a=40, b=8), lathe([(0, 0), (.36, 0), (.33, .06), (0, .07)], (0, 0, .47), red_, 28), torus(.35, .03, (0, 0, .49), gd, a=32, b=6), tube([(-.24, 0, .50), (-.24, 0, .74), (-.10, 0, .82), (.20, 0, .82), (.30, 0, .80)], .055, br)]; done('curl', P, 1500)
    # rune: a standing stone with a gold eye that waits for its spirit
    ol = smoothpoly([(-.52, 0), (-.50, .8), (-.40, 1.45), (0, 1.80), (.40, 1.45), (.50, .8), (.52, 0)], 5); P = [extrude(ol, .34, grey, .05, (0, 0, 0), UP, res=2), extrude([(x * .78, .12 + y * .86) for x, y in ol], .06, cream, .02, (0, -.19, 0), UP, res=1), torus(.27, .055, (0, -.24, 1.02), gd, UP, a=28, b=8), torus(.36, .022, (0, -.235, 1.02), gd, UP, a=28, b=6), box((1.3, .74, .24), (0, 0, .10), cream, .05)]
    P += [extrude(star2d(4, .13, .05), .04, gd, .01, (0, -.235, z), UP, res=1) for z in (.42, 1.50)]; done('rune', P, 1300)
    # disc: a clay target, ringed
    P = [lathe([(0, -.06), (.62, -.10), (.72, -.02), (.70, .05), (0, .09)], (0, 0, 0), cr_, 32), torus(.71, .045, (0, 0, -.01), gd, a=36, b=8), torus(.47, .06, (0, 0, .06), red_, a=32, b=6), lathe([(0, .08), (.20, .08), (.17, .14), (0, .16)], (0, 0, 0), red_, 20)]; done('disc', P, 1000)
    done('pearl', [sphere(.5, (0, 0, 0), cl('pearl', (.90, .87, .84), .10, coat=1), seg=26)], 700)
    # coil: one turn of Chocker's body
    P = [torus(1, .20, (0, 0, 0), cl('scale', (.020, .10, .36), .30, coat=.6, bump=(42, .5)), a=56, b=12)] + [torus(.87, .11, (0, 0, -.02), cl('belly', (.62, .34, .36), .5), a=56, b=8)] + [extrude(star2d(4, .10, .05), .05, cl('scute', (.05, .24, .62), .3), .012, (1.0 * math.cos(t), 1.0 * math.sin(t), .19), (0, 0, t), res=1) for t in [i * math.pi / 9 for i in range(18)]]; done('coil', P, 2000)
    # arrow: a sign to answer, white so the game can colour it
    ar = [(0, .80), (.68, .10), (.30, .10), (.30, -.70), (-.30, -.70), (-.30, .10), (-.68, .10)]; P = [extrude(ar, .20, gd, .05, (0, 0, 0), UP, res=2), extrude([(x * .74, y * .76 - .01) for x, y in ar], .10, cl('white', (.92, .92, .90), .3), .02, (0, -.12, 0), UP, res=1)]; done('arrow', P, 420)
    # hoop: a gate for the wind
    P = [torus(1, .075, (0, 0, 0), gd, UP, a=64, b=10), torus(1.13, .055, (0, 0, 0), red_, UP, a=64, b=8), torus(1.25, .035, (0, 0, 0), gd, UP, a=64, b=6)]
    for i in range(16): t = i * math.pi / 8; k = 1.35 if i % 4 == 0 else 1; P.append(extrude([(-.13 * k, 0), (-.10 * k, .16 * k), (0, .36 * k), (.10 * k, .16 * k), (.13 * k, 0)], .07, gd, .015, (1.24 * math.sin(t), 0, 1.24 * math.cos(t)), (math.pi / 2, t, 0), res=1))
    P += [sphere(.10, (1.13 * math.sin(t), -.06, 1.13 * math.cos(t)), principled('q_teal', (.02, .28, .27), .3), seg=10) for t in [math.pi / 4 + i * math.pi / 2 for i in range(4)]]; done('hoop', P, 3000)
    # tile: one carved paving stone
    P = [box((1.9, 1.9, .34), (0, 0, -.17), cream, .05), box((1.62, 1.62, .06), (0, 0, .0), pbr('coast_sand_01', .8, tint=(.66, .55, .42), rough=1, ao=.9, name='q_panel'), .025), extrude(star2d(8, .60, .34), .05, cream, .015, (0, 0, .045), res=1), lathe([(0, 0), (.20, 0), (.16, .05), (0, .06)], (0, 0, .06), gd, 20), torus(.66, .03, (0, 0, .03), cream, a=32, b=6)] + [extrude(star2d(4, .15, .06), .04, cream, .01, (x, y, .035), res=1) for x in (-.62, .62) for y in (-.62, .62)]; done('tile', P, 900)
    # trike: Minyar's own, for tantrums
    wh = lambda x, y, r: [torus(r, .075, (x, y, r + .07), blk, (0, math.pi / 2, 0), a=28, b=8), torus(r * .84, .03, (x, y, r + .07), gd, (0, math.pi / 2, 0), a=24, b=6), lathe([(0, -.09), (.09, -.09), (.09, .09), (0, .09)], (x, y, r + .07), gd, 12, (0, math.pi / 2, 0))] + [tube([(x, y, r + .07), (x, y + r * .84 * math.cos(t), r + .07 + r * .84 * math.sin(t))], .018, gd, kind='POLY', res=3) for t in [i * math.pi / 4 for i in range(8)]]
    P = wh(0, -.92, .50) + wh(-.56, .62, .32) + wh(.56, .62, .32) + [tube(p, r, red_) for p, r in (([(0, -.86, 1.40), (0, -.90, .95), (0, -.92, .57)], .06), ([(0, -.86, 1.10), (0, -.3, .92), (0, .2, .62), (0, .62, .42)], .075), ([(-.56, .62, .39), (0, .62, .42), (.56, .62, .39)], .055))]
    P += [tube([(-.46, -.62, 1.50), (-.28, -.82, 1.46), (0, -.86, 1.42), (.28, -.82, 1.46), (.46, -.62, 1.50)], .04, gd)] + [sphere(.075, (s_ * .48, -.60, 1.505), blk, (1, 1.7, 1), 10) for s_ in (-1, 1)] + [sphere(.36, (0, .22, .80), wood, (1, 1.1, .30), 18), lathe([(0, 0), (.14, 0), (.12, .10), (0, .12)], (0, -.98, 1.16), br, 16, (1.4, 0, 0)), box((.30, .14, .05), (-.20, -.92, .30), wood, .02), box((.30, .14, .05), (.20, -.92, .84), wood, .02)]
    P += [tube([(-.30, .74, .42), (-.30, .80, 1.7)], .02, gd, kind='POLY'), extrude([(0, 0), (.62, -.16), (0, -.36)], .03, red_, .008, (-.30, .80, 1.68), (math.pi / 2, 0, math.pi / 2), res=1)]; done('trike', P, 3600)
    # gong: a kettle of the gamelan on its cradle
    P = [lathe([(.44, .10), (.56, .16), (.60, .40), (.56, .50), (.30, .56), (.17, .56), (.15, .66), (.08, .72), (0, .73)], (0, 0, 0), br, 40), torus(.575, .035, (0, 0, .47), gd, a=40, b=8), lathe([(.42, 0), (.72, 0), (.72, .16), (.64, .22), (.42, .22), (.42, 0)], (0, 0, 0), red_, 40), torus(.70, .035, (0, 0, .17), gd, a=40, b=6), torus(.72, .03, (0, 0, .02), gd, a=40, b=6)] + [extrude(star2d(4, .07, .03), .03, gd, .006, (.73 * math.cos(t), .73 * math.sin(t), .09), (math.pi / 2, 0, t + math.pi / 2), res=1) for t in [i * math.pi / 6 for i in range(12)]]; done('gong', P, 1900)
    # sling: a forked bough, bound in gold and hide
    hide_ = cl('hide', (.20, .075, .03), .7, bump=(30, .4)); P = [tube([(0, 0, -.9), (0, .02, -.3), (0, 0, .15)], .13, wood, radii=[1.15, 1, 1.15])] + [tube([(0, 0, .05), (s_ * .24, 0, .30), (s_ * .46, 0, .62), (s_ * .50, 0, 1.05)], .10, wood, radii=[1.2, 1.1, 1, .95]) for s_ in (-1, 1)] + [torus(.105, .035, (s_ * .50, 0, z), gd, a=18, b=6) for s_ in (-1, 1) for z in (.82, .98)] + [sphere(.115, (s_ * .50, 0, 1.08), gd, seg=12) for s_ in (-1, 1)] + [torus(.125, .045, (0, 0, -.78 + i * .085), hide_, a=18, b=6) for i in range(7)] + [torus(.15, .04, (0, 0, .06), gd, a=18, b=6)]; done('sling', P, 1900)
    # obelisk: a spell-stone that can be broken
    def tap(z0, z1, w0, w1, m): return mesh('t', [(sx * w * .5, sy * w * .5, z) for z, w in ((z0, w0), (z1, w1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], m)
    P = [box((1.25, 1.25, .30), (0, 0, .15), cream, .05), box((1.0, 1.0, .18), (0, 0, .38), cream, .04), tap(.46, 2.55, .78, .56, grey), tap(2.55, 3.05, .62, .02, gd), box((.72, .72, .12), (0, 0, 2.52), gd, .03), box((.86, .86, .14), (0, 0, .56), gd, .03)]
    for i in range(4): t = i * math.pi / 2; P += [extrude(star2d(8, .20, .12), .06, gd, .012, (.345 * math.sin(t), -.345 * math.cos(t), 1.62), (math.pi / 2, 0, t), res=1), lathe([(0, 0), (.09, 0), (.07, .05), (0, .07)], (.36 * math.sin(t), -.36 * math.cos(t), 1.62), red_, 12, (math.pi / 2, 0, t))]
    done('obelisk', P, 1100)
    # hook: for a very large crab
    P = [tube([(0, 0, .75), (0, 0, .15), (0, 0, -.25), (.22, 0, -.55), (.52, 0, -.40), (.56, 0, -.05)], .075, br, radii=[1, 1, 1.1, 1.15, .9, .35]), torus(.15, .045, (0, 0, .88), br, UP, a=20, b=8), extrude([(.56, .02), (.36, -.12), (.50, -.20)], .06, br, .01, (0, 0, 0), UP, res=1), torus(.09, .035, (0, 0, .60), red_, a=16, b=6)]; done('hook', P, 700)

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
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{SET}.glb', use_selection=True, export_format='GLB', export_yup=True); print('SAVED', SET, flush=True)
