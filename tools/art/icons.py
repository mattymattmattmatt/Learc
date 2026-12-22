"""icons.py — every pick-up, projectile, badge and button glyph as a small model.
Built flat in XY facing the camera (+Z), Y up.
   blender -b --python icons.py -- <px> <name|all> …      (all:0/4 = shard)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
pi = math.pi; U = (-pi / 2, 0, 0)                      # stands a lathe upright
def V(*a): return Vector(a)
red = lambda: lacquer((.52, .010, .006), 'red'); jade = lambda: lacquer((.02, .20, .12), 'jade'); ink = lambda: lacquer((.012, .02, .028), 'ink'); ivory = lambda: principled('ivory', (.80, .68, .47), .38, coat=.4, sss=.15, bump=(9, .08)); blue = lambda: lacquer((.015, .10, .34), 'blue'); violet = lambda: lacquer((.14, .03, .30), 'violet')
def glow(n, c, s): return principled('gl_' + n, c, .4, emit=c, emit_s=s)
def crystal(n, c, r=.06): return principled('cr_' + n, c, r, trans=.72, ior=1.5, emit=c, emit_s=.35, coat=1)
def E(ol, d=.3, m=None, b=.05, at=(0, 0, 0), r=0, **k): return extrude(ol, d, m, b, at, (0, 0, r), **k)
def scl(ol, s, dy=0): return [(x * s, y * s + dy) for x, y in ol]
def ring(R, r, at=(0, 0, 0), m=None, rot=(0, 0, 0)): return torus(R, r, at, m or gold(), rot)
def polar(r, a): return (r * math.cos(a), r * math.sin(a))
HEART = smoothpoly([(0, -1.0), (.55, -.52), (.98, .05), (.96, .58), (.58, .86), (.18, .74), (0, .48), (-.18, .74), (-.58, .86), (-.96, .58), (-.98, .05), (-.55, -.52)], 8)
def puff(ol, m, h=.5, n=9, at=(0, 0, 0), k=.5):
    """pillowed solid from an outline — stacked, shrinking contours"""
    v = []; f = []; N = len(ol); cx = sum(p[0] for p in ol) / N; cy = sum(p[1] for p in ol) / N
    for s in (1, -1):
        b0 = len(v)
        for i in range(n + 1):
            t = i / n * pi / 2; q = 1 - (1 - math.cos(t)) ** k if False else math.cos(t) ** k
            q = max(q, .001); v += [(cx + (x - cx) * q, cy + (y - cy) * q, s * h * math.sin(t)) for x, y in ol]
        for i in range(n):
            for j in range(N): a = b0 + i * N + j; b = b0 + i * N + (j + 1) % N; f.append((a, b, b + N, a + N) if s > 0 else (b, a, a + N, b + N))
    o = mesh('puff', v, f, m, True); o.location = at; o.data.update()
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def leaf(L, w, m, at=(0, 0, 0), r=0, bend=.15, mid=None):
    ol = smoothpoly([(0, 0), (w * .8, L * .28), (w, L * .5), (w * .55, L * .8), (bend * w, L), (-w * .6, L * .78), (-w, L * .48), (-w * .75, L * .25)], 5); o = puff(ol, m, w * .16, 5); q = tube([(0, 0, w * .15), (0, L * .5, w * .2), (bend * w, L * .95, w * .05)], w * .05, mid or m); return parent([o, q], at, (0, 0, r))
def coin(R=1, m=None, rim=None, face=None):
    m = m or gold(); return [lathe([(0, -.12), (R * .97, -.12), (R, -.06), (R, .10), (R * .95, .16), (R * .86, .16), (R * .83, .08), (0, .08)], (0, 0, 0), m, 72), *( [lathe([(0, 0), (R * .82, 0), (R * .82, .03), (0, .03)], (0, 0, .07), face, 64)] if face else [])]
def flamey(s=1.0, cols=((.75, .035, .008), (1, .22, .01), (1, .62, .10)), e=(1.2, 2.6, 5)):
    A = [(0, -1), (.52, -.86), (.80, -.40), (.72, .08), (.46, .40), (.52, .74), (.20, .52), (.12, 1.15), (-.22, .78), (-.36, .34), (-.56, .52), (-.80, -.02), (-.76, -.52), (-.46, -.88)]
    for i, (q, dy, z) in enumerate(((1, 0, 0), (.70, -.26, .20), (.40, -.52, .38))): puff(smoothpoly(scl(A, q * s, dy * s), 6), principled('fl%d%.2f' % (i, cols[i][2]), cols[i], .35, emit=cols[i], emit_s=e[i], coat=.4), .30 * s, 8, (0, 0, z * s))
def wavy(c1, c2): return smoothpoly([(-1.1, -.75), (1.1, -.75), (1.12, -.35), (.70, -.42), (.42, -.16), (.50, .16), (.82, .20), (.70, .46), (.30, .66), (-.22, .56), (-.66, .10), (-.90, -.30)], 7)
def gem(m, R=1.0, n=8, top=.38, bot=.95, at=(0, 0, 0), rot=(0, 0, 0)):
    v = [(R * .58 * math.cos(2 * pi * (i + .5) / n), R * .58 * math.sin(2 * pi * (i + .5) / n), top * R) for i in range(n)] + [(R * math.cos(2 * pi * i / n), R * math.sin(2 * pi * i / n), 0) for i in range(n)] + [(0, 0, -bot * R)]
    f = [tuple(range(n))]
    for i in range(n): j = (i + 1) % n; f += [(i, n + j, j)[::1], (n + i, n + j, i), (n + j, n + i, 2 * n)]
    o = mesh('gem', v, f, m); o.location = at; o.rotation_euler = rot; bevel(o, .015, 1, .1); return o
def fish(m, belly, fin, stripes=None, spiky=False):
    b = puff(smoothpoly([(.95, 0), (.62, .40), (.05, .56), (-.52, .34), (-.86, .10), (-.86, -.10), (-.52, -.34), (.05, -.54), (.62, -.38)], 7), m, .36, 9)
    E(smoothpoly([(-.72, 0), (-1.30, .52), (-1.16, 0), (-1.30, -.52)], 6), .08, fin, .04); E(smoothpoly([(-.35, .36), (.36, .48), (.02, .92), (-.50, .72)], 6), .08, fin, .04); E(smoothpoly([(-.1, -.42), (.25, -.46), (-.10, -.84), (-.35, -.62)], 6), .08, fin, .04); leaf(.5, .17, fin, (.12, -.06, .34), 1.9)
    sphere(.15, (.55, .14, .24), ivory(), seg=24); sphere(.085, (.59, .15, .34), ink(), seg=16)
    for i, x in enumerate(stripes or ()): 
        o = torus(.40 - abs(x) * .18, .055, (x, .0, 0), belly, (0, pi / 2, 0), 40, 8); o.scale = (.95, 1.18, 1)
    if spiky:
        for a in range(14): t = a / 14 * 2 * pi; lathe([(.05, 0), (0, .22)], (.62 * math.cos(t) * .95, .5 * math.sin(t), .05), fin, 8, (0, pi / 2, t))
def arrow(m, trim): 
    A = [(0, 1), (.92, .06), (.42, .06), (.42, -.92), (-.42, -.92), (-.42, .06), (-.92, .06)]; E(A, .3, trim, .10); E(scl(A, .70, -.02), .52, m, .07)
def orb(m, R=.8): sphere(R, (0, 0, 0), m); ring(R * 1.12, .07); [ring(.16, .05, (*polar(R * 1.12, a), .06)) for a in (pi / 2, 7 * pi / 6, -pi / 6)]
def blade(L, w, m, at=(0, 0, 0), r=0): 
    v = [(-w, 0, 0), (0, 0, w * .55), (w, 0, 0), (0, 0, -w * .55), (-w * .86, L * .8, 0), (0, L * .8, w * .5), (w * .86, L * .8, 0), (0, L * .8, -w * .5), (0, L, 0)]; o = mesh('blade', v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8), (3, 2, 1, 0)], m); o.location = at; o.rotation_euler = (0, 0, r); bevel(o, .012, 2, .1); return o
def sword(at=(0, 0, 0), r=0, z=0):
    s = blade(1.55, .16, steel(), (0, -.15, 0)); g = tube([(-.42, -.06, 0), (-.2, -.20, 0), (.2, -.20, 0), (.42, -.06, 0)], .075, gold()); h = lathe([(.07, 0), (.085, .2), (.07, .42)], (0, -.62, 0), red(), 20, U); p = sphere(.12, (0, -.70, 0), gold(), seg=20); j = sphere(.09, (0, -.18, .08), crystal('ruby', (.8, .02, .04)), seg=16); return parent([s, g, h, p, j], (at[0], at[1], z), (0, 0, r))
def bird(): pass

I = {}
def icon(f): I[f.__name__.rstrip('_').replace('_', '-')] = f; return f
@icon
def heart(): puff(HEART, red(), .46, 10); ring_ = tube([(x * 1.05, y * 1.05 - .01, 0) for x, y in HEART[::4]], .075, gold(), cyclic=True); [sphere(.12, (-.42, .42, .40), principled('hl', (1, .55, .45), .1, emit=(1, .5, .4), emit_s=.6), (1.5, .8, .4), 16, (0, 0, .6))]
@icon
def heart_empty(): puff(scl(HEART, .96), principled('dead', (.035, .045, .05), .55, bump=(12, .3)), .2, 10); tube([(x * 1.05, y * 1.05 - .01, 0) for x, y in HEART[::4]], .075, iron(), cyclic=True)
def _star(m, t, h):
    S5 = star2d(5, 1.0, .50); v = [(0, 0, h), (0, 0, -h * .5)] + [(x, y, 0) for x, y in S5]; f = []
    for i in range(10): j = (i + 1) % 10; f += [(0, 2 + i, 2 + j), (1, 2 + j, 2 + i)]
    bevel(mesh('s', v, f, m), .03, 3, .15); tube([(x * 1.06, y * 1.06, 0) for x, y in S5], .07, t, cyclic=True, kind='POLY')
@icon
def star(): _star(gold(.8), brass(), .44)
@icon
def star_empty(): _star(principled('dead', (.035, .045, .05), .55, bump=(12, .3)), iron(), .22)
@icon
def lock():
    tube([(-.42, 0, 0), (-.42, .55, 0), (-.30, .95, 0), (0, 1.08, 0), (.30, .95, 0), (.42, .55, 0), (.42, 0, 0)], .12, steel()); E(roundrect(1.5, 1.2, .22), .5, brass(), .08, (0, -.45, 0)); E(roundrect(1.18, .88, .14), .08, darkwood(), .02, (0, -.45, .32)); lathe([(0, 0), (.24, 0), (.24, .06), (0, .08)], (0, -.36, .35), gold(), 32); E(smoothpoly([(-.07, .1), (.07, .1), (.11, -.32), (-.11, -.32)], 4), .06, ink(), .01, (0, -.36, .41)); sphere(.10, (0, -.34, .42), ink(), (1, 1, .3), 16); [sphere(.07, (sx * .6, -.45 + sy * .45, .33), gold(), (1, 1, .6), 12) for sx in (-1, 1) for sy in (-1, 1)]
@icon
def crown():
    n = 5; v = []; f = []; N = 80
    for i in range(N): a = 2 * pi * i / N; k = abs(((i / N * n) % 1) * 2 - 1); r = 1.0 + .10 * k; v += [(1.0 * math.cos(a), -.55, 1.0 * math.sin(a)), (r * math.cos(a), -.12 + .85 * k ** 1.4, r * math.sin(a))]
    for i in range(N): j = (i + 1) % N; f.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    o = mesh('c', v, f, gold(.8), True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .09; o.rotation_euler = (.25, 0, 0); P = [o]
    P += [torus(1.02, .085, (0, y, 0), gold(.8), (pi / 2, 0, 0)) for y in (-.55, -.30)]
    for i in range(n): a = 2 * pi * i / n; P.append(sphere(.13, (1.1 * math.cos(a), .80, 1.1 * math.sin(a)), gold(.8), seg=20))
    for i in range(10): a = 2 * pi * i / 10 + pi / 2; P.append(sphere(.10, (1.06 * math.cos(a), -.425, 1.06 * math.sin(a)), crystal('ruby', (.8, .02, .04)) if i % 2 == 0 else crystal('em', (.02, .5, .25)), seg=16))
    P.append(sphere(.92, (0, -.16, 0), pbr('velour_velvet', 1.4, tint=(.8, .06, .06), sat=0, val=1.2, name='crvel'), (.94, .62, .94), 40)); [setattr(x, 'parent', P[0]) for x in P[1:]]; [setattr(x, 'matrix_parent_inverse', Matrix()) for x in P[1:]]
@icon
def swords(): sword((-.05, 0), pi / 4 + pi / 2 - pi / 2 - pi / 2, 0) if False else None; sword((.30, -.30), pi / 4, -.12); sword((-.30, -.30), -pi / 4, .12)
@icon
def fire(): flamey()
@icon
def trophy():
    g = gold(.8); lathe([(0, .0), (.50, 0), (.50, .10), (.30, .18), (.12, .34), (.11, .55), (.22, .66), (.52, .92), (.70, 1.35), (.74, 1.72), (.80, 1.76), (.74, 1.80), (.66, 1.74), (.60, 1.4), (0, 1.2)], (0, -.95, 0), g, 64, U); box((1.25, .26, 1.0), (0, -1.06, 0), darkwood(), .04)
    for s in (-1, 1): tube([(s * .70, .62, 0), (s * 1.08, .70, 0), (s * 1.16, .34, 0), (s * .86, .06, 0), (s * .48, -.02, 0)], .065, g)
    E(star2d(5, .30, .15), .1, ivory(), .03, (0, .36, .70)); E(roundrect(.6, .16, .04), .04, brass(), .01, (0, -1.06, .52))
@icon
def book():
    lt = pbr('Leather037', .7, tint=(.75, .16, .12), ao=.4, sat=.3, val=1.5, name='bookred'); box((1.5, 1.9, .10), (0, 0, .24), lt, .04); box((1.5, 1.9, .10), (0, 0, -.24), lt, .04); box((.12, 1.9, .55), (-.74, 0, 0), lt, .05); box((1.38, 1.76, .40), (.02, 0, 0), principled('pages', (.78, .66, .46), .8, bump=(60, .8)), .01); ring(.42, .045, (.05, .12, .30)); E(star2d(8, .34, .18), .06, gold(), .02, (.05, .12, .31))
    for sx in (-1, 1):
        for sy in (-1, 1): E([(0, 0), (.32 * -sx, 0), (0, .32 * -sy)], .05, gold(), .02, (sx * .72, sy * .92, .29))
    box((.34, .28, .58), (.72, -.1, .02), brass(), .04)
def _chest(op):
    w = teak(1.0); t = gold(.9); P = [box((1.9, .95, 1.15), (0, -.45, 0), w, .04)]
    for y in (-.88, -.02): P.append(box((1.98, .12, 1.23), (0, y, 0), t, .03))
    for x in (-.80, 0, .80): P.append(box((.16, 1.0, 1.21), (x, -.45, 0), t, .03))
    lid = []; ol = [(1.0 * .60 * math.cos(a), .52 * math.sin(a)) for a in [pi * k / 16 for k in range(17)]]
    for x, d, m, q in ((0, 1.9, w, 1.0), (-.80, .16, t, 1.06), (0, .16, t, 1.06), (.80, .16, t, 1.06), (-.98, .07, t, 1.07), (.98, .07, t, 1.07)): o = extrude(scl(ol, q), d, m, .02, (x, 0, 0), (0, 0, 0)); o.rotation_euler = (pi / 2, 0, pi / 2); o.rotation_euler = (Matrix.Rotation(pi / 2, 3, 'Y')).to_euler(); lid.append(o)
    L = parent(lid, (0, .05, -.6 if op else 0), (-1.15 if op else 0, 0, 0))
    if op:
        for o in lid: o.location.z += .6
        sphere(.8, (0, .0, 0), glow('chest', (1, .66, .2), 5), (1.05, .22, .62)); r = random.Random(2); [lathe([(0, 0), (.13, 0), (.13, .04), (0, .04)], (r.uniform(-.75, .75), .10 + r.random() * .14, r.uniform(-.2, .5)), t, 20, (r.random() * 3, r.random() * 3, 0)) for _ in range(26)]
    P.append(E(roundrect(.42, .46, .08), .12, t, .03, (0, -.12, .64))); P.append(sphere(.09, (0, -.10, .74), crystal('em', (.02, .5, .25)), seg=16))
@icon
def chest(): _chest(False)
@icon
def chest_open(): _chest(True)
@icon
def feather():
    m = principled('feath', (.05, .32, .30), .5, sheen=.6); m2 = principled('feath2', (.55, .75, .55), .5, sheen=.4); P = [tube([(0, -1.15, 0), (.05, -.3, .05), (-.02, .5, .05), (.16, 1.1, 0)], .035, ivory())]
    for i in range(26):
        t = i / 25; y = -.62 + 1.62 * t; w = .62 * math.sin(pi * (t * .86 + .10)) ** .7
        for s in (-1, 1): P.append(leaf(w, .062, m if i % 7 < 5 else m2, (.0, y, .0), s * -(1.0 - .45 * t), 0))
    parent(P, (0, 0, 0), (0, 0, -.5))
@icon
def sparkle(): [puff(smoothpoly([(0, R), (.13 * R, .13 * R), (R * .72, 0), (.13 * R, -.13 * R), (0, -R), (-.13 * R, -.13 * R), (-R * .72, 0), (-.13 * R, .13 * R)], 1), glow('spk', (1, .55, .08), 1.25), .16 * R, 5, at) for R, at in ((1, (-.12, -.05, 0)), (.42, (.72, .62, 0)), (.32, (.66, -.68, 0)))]
@icon
def map_():
    pg = pbr('Paper006', .5, tint=(.92, .74, .48), name='mapp'); v = []; f = []
    for j in range(13):
        for i in range(25): x = (i / 24 - .5) * 2.0; v.append((x, (j / 12 - .5) * 1.5 + .05 * math.sin(x * 4), .13 * abs(((i / 6) % 2) - 1)))
    for j in range(12):
        for i in range(24): a = j * 25 + i; f.append((a, a + 1, a + 26, a + 25))
    o = mesh('map', v, f, pg, False); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .02
    for y in (.78, -.78): tube([(-1.12, y, .05), (1.12, y, .05)], .10, darkwood(), kind='POLY'); [sphere(.14, (s_ * 1.14, y, .05), gold(), seg=16) for s_ in (-1, 1)]
    [sphere(.045, (x, y, .15), red(), (1, 1, .5), 10) for x, y in ((-.7, -.4), (-.5, -.22), (-.28, -.12), (-.05, -.2), (.15, -.05), (.3, .14))]; [box((.42, .09, .05), (.55, .32, .16), red(), .02, (0, 0, a)) for a in (.8, -.8)]
@icon
def handshake():                                   # friendship: two linked rings
    o = torus(.58, .15, (-.38, 0, 0), gold(.8), (.0, .45, 0)); q = torus(.58, .15, (.38, 0, 0), jade(), (0, -.45, 0)); puff(scl(HEART, .30), red(), .2, 8, (0, .82, .15))
def _speaker(on):
    m = brass(); lathe([(.16, 0), (.18, .1), (.24, .5), (.50, .9), (.92, 1.12), (.98, 1.16), (.90, 1.16), (.45, .95), (.0, .55)], (-.75, -.1, 0), m, 56, (0, pi / 2 - .5, 0)); sphere(.26, (-.85, -.1, 0), darkwood(), seg=24)
    if on: [tube([(.62 + r * math.cos(a), -.1 + r * math.sin(a), .1) for a in [(-.62 + 1.24 * k / 8) for k in range(9)]], .07, gold()) for r in (.42, .74)]
    else: [box((.95, .16, .16), (.72, -.1, .35), red(), .06, (0, 0, a)) for a in (pi / 4, -pi / 4)]
@icon
def sound(): _speaker(True)
@icon
def mute(): _speaker(False)
@icon
def target():
    for i, r in enumerate((1.0, .76, .52, .28)): lathe([(0, 0), (r, 0), (r, .07), (r - .03, .09), (0, .09)], (0, 0, .07 * i), red() if i % 2 == 0 else ivory(), 64)
    ring(1.03, .06, (0, 0, .03)); sword((.62, .62), 2.36, .9).scale = (.62,) * 3
def _medal(m, face):
    for s, a in ((-1, .28), (1, -.28)): box((.42, 1.15, .06), (s * .26, .72, -.10), red(), .02, (0, 0, a))
    e = parent(coin(.72, m, face=face), (0, -.28, 0)); E(star2d(5, .42, .21), .12, m, .03, (0, -.28, .16))
@icon
def medal(): _medal(gold(.8), red())
@icon
def medal_gold(): _medal(gold(.8), jade())
@icon
def medal_silver(): _medal(pbr('Metal049A', 1.5, tint=(.86, .9, .95), rough=.8, name='silver'), blue())
@icon
def medal_bronze(): _medal(pbr('Metal042A', 1.5, tint=(.80, .36, .16), rough=1, name='bronze'), ink())
@icon
def search(): ring(.62, .12, (-.22, .24, 0)); sphere(.60, (-.22, .24, 0), principled('lens', (.75, .92, .95), .02, trans=1, ior=1.2, alpha=.45), (1, 1, .2)); tube([(.24, -.22, 0), (.92, -.90, 0)], .13, darkwood(), kind='POLY'); sphere(.15, (.94, -.92, 0), gold(), seg=16); sphere(.15, (.26, -.24, 0), gold(), seg=16)
@icon
def share():
    P = [(-.62, 0), (.58, .62), (.58, -.62)]; [tube([(*P[0], 0), (*p, 0)], .09, brass(), kind='POLY') for p in P[1:]]; [(sphere(.30, (*p, 0), red()), ring(.32, .06, (*p, 0))) for p in P]
@icon
def ticket():
    ol = roundrect(2.0, 1.1, .12); E(ol, .06, pbr('Paper006', .5, tint=(1, .72, .30), name='tick'), .02); E(scl(roundrect(1.7, .84, .08), 1), .03, red(), .01, (0, 0, .05)); E(scl(roundrect(1.62, .76, .06), 1), .03, pbr('Paper006', .5, tint=(1, .72, .30), name='tick'), .01, (0, 0, .07)); E(star2d(5, .32, .16), .08, gold(), .02, (-.1, 0, .12)); [sphere(.05, (.58, y, .10), ink(), (1, 1, .4), 10) for y in (-.26, -.09, .09, .26)]; bpy.context.scene['tilt'] = .2
@icon
def boom():
    r = random.Random(3)
    for i, (R, c, e, n) in enumerate(((1.0, (.75, .05, .01), 1.0, 11), (.74, (1, .28, .01), 2.2, 10), (.44, (1, .74, .22), 5, 8))): ol = [(R * (1 if k % 2 == 0 else .58) * r.uniform(.86, 1.12) * math.cos(pi * k / n), R * (1 if k % 2 == 0 else .58) * r.uniform(.86, 1.12) * math.sin(pi * k / n)) for k in range(2 * n)]; puff(ol, principled('bm%d' % i, c, .4, emit=c, emit_s=e), .24, 6, (0, 0, .16 * i), .8)
@icon
def dizzy():
    ring(.72, .07, (0, 0, 0), brass(), (-1.05, 0, 0)); [puff(star2d(5, .36, .18), glow('spk', (1, .55, .08), 1.25), .10, 5, (.72 * math.cos(a), .72 * math.sin(a) * .5, .72 * math.sin(a) * -.6 + .1), .8) for a in (.4, 2.4, 4.6)]
@icon
def anger(): [tube([(.16 * sx, .85 * sy, 0), (.22 * sx, .22 * sy, .05), (.85 * sx, .16 * sy, 0)], .13, red()) for sx in (-1, 1) for sy in (-1, 1)]
@icon
def check(): E([(-.95, -.02), (-.62, .30), (-.24, -.08), (.62, .82), (.95, .50), (-.24, -.72)], .28, jade(), .09); 
@icon
def cross(): E([(-.9, .55), (-.55, .9), (0, .34), (.55, .9), (.9, .55), (.34, 0), (.9, -.55), (.55, -.9), (0, -.34), (-.55, -.9), (-.9, -.55), (-.34, 0)], .28, red(), .09)
@icon
def arrow_up(): arrow(red(), gold())
@icon
def finish():
    tube([(-.85, -1.15, 0), (-.85, 1.1, 0)], .07, darkwood(), kind='POLY'); sphere(.11, (-.85, 1.15, 0), gold(), seg=16)
    for i in range(6):
        for j in range(4): x = -.80 + i * .30; w = lambda q: .16 * math.sin(q * 3.2); v = [(x, .95 - j * .30, w(x)), (x + .30, .95 - j * .30, w(x + .30)), (x + .30, .65 - j * .30, w(x + .30)), (x, .65 - j * .30, w(x))]; mesh('q', v, [(0, 3, 2, 1)], [ink(), ivory()][(i + j) % 2])
@icon
def palm_():
    pass
@icon
def tree():
    tube([(0, -1.1, 0), (.06, -.5, 0), (-.04, .1, 0)], .17, pbr('bark_brown_02', 1, ao=.4, name='bk'), radii=[1.5, 1, .8]); r = random.Random(5); m = leafmat('crown', (.05, .20, .03), (.24, .42, .05))
    for i in range(300): u = r.uniform(-1, 1); a = r.uniform(0, 2 * pi); q = math.sqrt(1 - u * u); d = V(q * math.cos(a), q * math.sin(a), u); p = V(0, .38, 0) + Vector((d.x * .88, d.y * .74, d.z * .7)) * r.uniform(.8, 1); o = puff(smoothpoly([(0, 0), (.09, .14), (0, .32), (-.09, .14)], 3), m, .015, 2); o.location = p; o.rotation_euler = d.to_track_quat('Y', 'Z').to_euler()
    sphere(.72, (0, .38, 0), principled('inner', (.02, .07, .01), .9), (1.1, .92, .9), 24)
@icon
def wave():
    for i, (q, z, c) in enumerate(((1, 0, (.01, .13, .30)), (.80, .20, (.02, .30, .48)), (.55, .38, (.25, .66, .74)))): puff(scl(wavy(0, 0), q, -.12 * i), principled('wv%d' % i, c, .08, coat=1, sss=.2), .24, 8, (.04 * i, 0, z), .55)
    [sphere(r_, p, principled('foam', (.88, .96, .98), .3, sss=.4), seg=18) for r_, p in ((.16, (.80, .28, .3)), (.12, (.62, .52, .3)), (.10, (.98, .10, .3)), (.12, (.34, .70, .25)), (.09, (.05, .74, .2)))]
@icon
def mountain():
    r = pbr('rock_boulder_cracked', .8, tint=(.55, .60, .74), ao=.5, name='mt'); sn = principled('snowc', (.88, .92, 1), .6, sss=.3)
    for x, h, w, z in ((-.10, 1.9, .95, 0), (.62, 1.25, .62, .25), (-.72, 1.05, .55, .3)):
        rr = random.Random(int(h * 9)); n = 9; c = [(w * rr.uniform(.8, 1.1) * math.cos(2 * pi * i / n), w * .7 * rr.uniform(.8, 1.1) * math.sin(2 * pi * i / n)) for i in range(n)]
        for lo, hi, m, g in ((0, .64, r, 1), (.60, 1, sn, 1.10)):
            v = [(x + a * (1 - lo) * g, -.95 + h * lo + (.10 * (i % 2) if lo else 0), z + b * (1 - lo) * g) for i, (a, b) in enumerate(c)] + ([(x + a * (1 - hi), -.95 + h * hi, z + b * (1 - hi)) for a, b in c] if hi < 1 else [(x, -.95 + h, z)]); f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] if hi < 1 else [(i, (i + 1) % n, n) for i in range(n)]; bevel(mesh('mt', v, f, m), .02, 1, .2)
@icon
def dagger(): sword((-.28, -.28), -pi / 4)
@icon
def shield():
    S_ = smoothpoly([(0, 1.0), (.45, .84), (.90, .82), (.92, .20), (.70, -.45), (0, -1.05), (-.70, -.45), (-.92, .20), (-.90, .82), (-.45, .84)], 7); E(S_, .16, gold(.8), .07); puff(scl(S_, .84), blue(), .24, 8, (0, 0, .06), .4); E(star2d(8, .42, .22), .14, gold(), .03, (0, .06, .28)); ring(.52, .04, (0, .06, .26))
@icon
def bolt(): B_ = [(.18, 1.1), (-.68, -.14), (-.10, -.14), (-.30, -1.1), (.68, .22), (.10, .22), (.52, 1.1)]; E(B_, .16, gold(.8), .12); E(scl(B_, .78), .34, glow('bolt', (1, .60, .06), 1.6), .05)
@icon
def trident():
    P = [tube([(0, -1.25, 0), (0, .5, 0)], .07, jade(), kind='POLY')]; g = gold(.8); P += [tube([(0, .12, 0), (.42 * s, .16, 0), (.52 * s, .45, 0), (.46 * s, .80, 0)], .075, g) for s in (-1, 1)]; P += [blade(.42, .12, g, (x, y, 0)) for x, y in ((0, .85), (.46, .74), (-.46, .74))]; P.append(tube([(0, .1, 0), (0, .9, 0)], .08, g)); P += [ring(.10, .05, (0, y, 0), g, (pi / 2, 0, 0)) for y in (.08, -.1)]; parent(P, rot=(0, 0, -.5))
@icon
def mask():                                       # barong-style villain mask
    puff(smoothpoly([(0, .95), (.60, .82), (.88, .30), (.78, -.35), (.42, -.85), (0, -.98), (-.42, -.85), (-.78, -.35), (-.88, .30), (-.60, .82)], 7), red(), .5, 10); g = gold()
    for s in (-1, 1):
        sphere(.21, (s * .36, .18, .44), ivory(), (1, .85, .5), 24); sphere(.10, (s * .33, .16, .54), ink(), (1, 1, .5), 16); tube([(s * .10, .30, .52), (s * .38, .52, .48), (s * .72, .46, .30)], .07, g); lathe([(.13, 0), (.11, .3), (.05, .55), (0, .68)], (s * .56, .72, .05), ivory(), 20, (-pi / 2, 0, -s * .5)); lathe([(.07, 0), (.05, .16), (0, .32)], (s * .28, -.58, .44), ivory(), 14, U)
    sphere(.17, (0, -.10, .55), red(), (1.25, .8, .8), 20); tube([(-.45, -.42, .40), (-.2, -.54, .50), (.2, -.54, .50), (.45, -.42, .40)], .08, ink()); [antefix(.30, (x, .84 + .10 * (1 - abs(x) * 2), .18), 0, g) .__setattr__('rotation_euler', (0, 0, -x * .7)) for x in (-.4, 0, .4)]; gem(crystal('em', (.02, .5, .25)), .14, 6, at=(0, .58, .50))
@icon
def gem_(): gem(crystal('sap', (.03, .30, .80)), 1.0, 8, rot=(-1.0, 0, .2)); 
@icon
def wind(): [tube([(-1.1, y, 0), (.1, y, 0), (.62 * k, y + .02, 0), (.86 * k, y + .30 * s, 0), (.62 * k, y + .52 * s, 0), (.38 * k, y + .34 * s, 0)], .11, principled('wind', (.62, .86, .90), .2, coat=.6, sss=.3), radii=[.15, .8, 1, 1, .9, .5]) for y, k, s in ((.28, 1, 1), (-.08, 1.35, -1) , (-.42, .75, -1))]
@icon
def fang(): puff(smoothpoly([(-.62, .85), (0, .68), (.62, .85), (.66, .30), (.36, -.30), (.12, -1.1), (-.22, -.35), (-.62, .25)], 7), ivory(), .34, 9); tube([(-.70, .70, .1), (-.3, .62, .34), (.3, .62, .34), (.70, .70, .1)], .10, red())
@icon
def snow():
    m = crystal('ice', (.45, .80, .95), .1); P = []
    for i in range(6): a = i * pi / 3; P += [parent([box((.13, .95, .16), (0, .5, 0), m, .04), *[box((.10, .36, .13), (s * .14, y, 0), m, .03, (0, 0, -s * .9)) for s in (-1, 1) for y in (.50, .78)]], rot=(0, 0, a))]
    gem(m, .24, 6)
@icon
def vine():
    tube([(-.7, -1.1, 0), (.2, -.6, .1), (-.2, 0, 0), (.3, .5, .1), (0, 1.1, 0)], .08, principled('stem', (.12, .20, .04), .5)); m = leafmat('vl', (.05, .22, .03), (.22, .44, .06)); [leaf(L, .24, m, p, r) for L, p, r in ((.8, (.05, -.65, .1), -1.4), (.75, (.02, -.3, .1), 1.3), (.8, (-.1, .05, .1), 1.8), (.8, (.2, .30, .1), -1.2), (.75, (.2, .65, .1), 1.0), (.6, (.1, .85, .1), -.6))]
@icon
def egg(): lathe([(0, -.95), (.40, -.88), (.68, -.55), (.76, -.12), (.66, .36), (.42, .78), (.18, .98), (0, 1.03)][:], (0, 0, 0), principled('egg', (.86, .80, .64), .35, coat=.3, sss=.25, bump=(20, .05)), 64, U, sharp=3).modifiers.new('s', 'SUBSURF').__setattr__('render_levels', 2); r = random.Random(4); [sphere(r.uniform(.04, .09), (.6 * math.cos(a) * .9, y, .62 * math.sin(a)), principled('spk1', (.12, .36, .22), .5), (1, 1, .5), 10) for a, y in ((1.2, .2), (1.9, -.1), (1.5, -.5), (.9, -.3), (2.2, .4), (1.6, .5))]
@icon
def bomb():
    sphere(.80, (0, -.18, 0), principled('bomb', (.018, .02, .026), .22, coat=1)); lathe([(.24, 0), (.26, .16), (.20, .2)], (.36, .46, .18), brass(), 32, (-pi / 2 + .2, .0, -.5)); tube([(.42, .62, .18), (.56, .86, .18), (.80, .82, .18), (.90, 1.02, .18)], .05, principled('fuse', (.5, .36, .18), .9)); torus(.80, .06, (0, -.18, 0), brass(), (pi / 2, 0, .3)); puff(star2d(8, .30, .13), glow('sprk', (1, .55, .10), 7), .1, 5, (.92, 1.08, .2), .8)
@icon
def steam():
    lathe([(0, 0), (.6, 0), (.95, .22), (1.05, .40), (.95, .42), (0, .25)], (0, -1.0, 0), brass(), 56, U); sphere(.86, (0, -.66, 0), glow('hot', (1, .20, .02), 2.0), (1, .15, 1)); [tube([(x, -.35, 0), (x + .16, -.02, 0), (x - .16, .36, 0), (x + .10, .85, 0)], .10, principled('stm', (.9, .92, .92), .5, sss=.4), radii=[.5, 1.1, 1, .3]) for x in (-.5, 0, .5)]
@icon
def rod(): tube([(-1.0, -1.0, 0), (.2, .3, 0), (.85, .95, 0)], .07, darkwood(), radii=[1.6, .9, .4]); lathe([(0, -.1), (.2, -.1), (.2, .1), (0, .1)], (-.55, -.68, .16), brass(), 24); tube([(.85, .95, 0), (.92, .4, 0), (.80, -.15, 0)], .016, ivory()); tube([(.80, -.12, 0), (.80, -.62, 0), (.62, -.86, 0), (.40, -.72, 0), (.44, -.52, 0)], .05, steel()); sphere(.11, (.80, -.10, 0), red(), seg=16)
@icon
def paddle(): P = [lathe([(0, -.1), (.66, -.1), (.70, 0), (.66, .1), (0, .1)], (0, .28, 0), red(), 64), torus(.70, .06, (0, .28, 0), teak()), box((.26, .75, .2), (0, -.70, 0), teak(), .06), box((.5, .22, .22), (0, -.40, 0), teak(), .06)]; parent(P, rot=(0, 0, .55)); sphere(.22, (.72, -.42, .2), ivory())
@icon
def skull():
    b = principled('bone', (.72, .64, .48), .5, sss=.15, bump=(10, .2)); sphere(.78, (0, .22, 0), b, (1, .94, .9)); box((.80, .62, .7), (0, -.48, .12), b, .16, seg=5); [sphere(.21, (s * .30, .08, .56), ink(), (1, 1.1, .6)) for s in (-1, 1)]; E([(0, .16), (.10, -.08), (-.10, -.08)], .1, ink(), .03, (0, -.22, .60)); [box((.03, .28, .1), (x, -.66, .45), ink(), .01) for x in (-.24, -.08, .08, .24)]; [sphere(.08, (s * .30, .08, .66), glow('poison', (.35, 1, .10), 4), seg=12) for s in (-1, 1)]
@icon
def knot(): r = pbr('hessian_230', 2.2, tint=(1, .78, .46), name='rope'); t = [i / 60 * 2 * pi for i in range(60)]; tube([(.36 * (math.sin(a) + 2 * math.sin(2 * a)), .36 * (math.cos(a) - 2 * math.cos(2 * a)), -.36 * math.sin(3 * a)) for a in t], .17, r, cyclic=True)
def _eye(op):
    ol = smoothpoly([(-1.1, 0), (-.5, .52), (0, .66), (.5, .52), (1.1, 0), (.5, -.52), (0, -.62), (-.5, -.52)], 8); E(ol, .16, gold(.8), .08)
    if op: puff(scl(ol, .84), ivory(), .26, 8, (0, 0, .06)); lathe([(0, 0), (.40, 0), (.38, .08), (0, .12)], (0, 0, .28), violet(), 48); sphere(.19, (0, 0, .38), ink(), (1, 1, .4), 24); sphere(.07, (-.12, .14, .46), glow('w', (1, 1, 1), 1.5), seg=12)
    else: puff(scl(ol, .84), violet(), .26, 8, (0, 0, .06)); tube([(-.86, .02, .16), (-.45, -.22, .32), (0, -.30, .36), (.45, -.22, .32), (.86, .02, .16)], .05, gold()); [tube([(x, -.28 + abs(x) * .3, .34), (x * 1.25, -.56 + abs(x) * .3, .34)], .04, gold(), kind='POLY') for x in (-.5, -.17, .17, .5)]
@icon
def eye(): _eye(True)
@icon
def eye_shut(): _eye(False)
@icon
def rainbow(): [tube([(r * math.cos(a), r * math.sin(a) - .55, 0) for a in [pi * k / 16 for k in range(17)]], .105, principled('rb%d' % i, c, .3, coat=.6, emit=c, emit_s=.25)) for i, (r, c) in enumerate(zip((1.1, .93, .76, .59, .42), ((.75, .03, .03), (.95, .32, .02), (.90, .68, .06), (.05, .42, .14), (.03, .18, .60))))]; [sphere(r_, p, principled('foam', (.9, .94, .98), .6, sss=.4), seg=20) for s in (-1, 1) for r_, p in ((.30, (s * .78, -.62, .1)), (.22, (s * 1.08, -.66, .1)), (.22, (s * .50, -.68, .14)))]
@icon
def comet():
    c = ((.70, .05, .01), (1, .28, .01), (1, .66, .16)); [puff(smoothpoly([(-.95 * q - .1, -.95 * q - .1), (-.20, -.86 * q), (.98 * q, .20 * q + .2), (1.05, 1.05), (.10 * q, .74 * q), (-.86 * q, -.20)], 8), principled('cm%d' % i, c[i], .4, emit=c[i], emit_s=(1, 2, 4)[i]), .22, 7, (-.12 * i, -.12 * i, .1 * i), .6) for i, q in enumerate((1, .74, .48))]; o = sphere(.46, (-.52, -.52, .34), pbr('dark_rock', 1, tint=(.7, .6, .55), name='met')); displace(o, .14, .3, sub=1)
@icon
def sting(): blade(1.5, .20, gold(.8), (-.45, -.45, 0), -pi / 4); [torus(.24 - .03 * i, .08, (-.45 - .14 * i, -.45 - .14 * i, 0), (ink(), gold())[i % 2], (pi / 2, 0, -pi / 4)) for i in range(4)]; sphere(.30, (-.92, -.92, 0), ink())
@icon
def stick(): b = pbr('bark_brown_02', 1.4, ao=.4, name='bk2'); [tube([V(-.95, -.8 + d, z), V(-.2, -.12 + d, z + .05), V(.3, .22 + d, z), V(1.0, .85 + d, z)], .11, b, radii=[.8, 1.1, 1, .6]) for d, z in ((0, 0),)]; tube([(.0, .05, 0), (.0, .48, .05), (-.15, .75, .05)], .06, b); leaf(.45, .15, leafmat('vl', (.05, .22, .03), (.22, .44, .06)), (.32, .28, .08), -.9); leaf(.4, .13, leafmat('vl', (.05, .22, .03), (.22, .44, .06)), (-.12, .7, .08), .5)
@icon
def twister(): m = principled('tw', (.42, .52, .72), .25, coat=.7, sss=.2); [torus(.20 + .115 * i, .085 + .012 * i, (.10 * math.sin(i * 1.3), -.98 + .30 * i, 0), m, (pi / 2 - .18, .16 * math.sin(i * 1.1), 0)) for i in range(7)]
@icon
def swirl(): t = [i / 40 for i in range(41)]; tube([(1.0 * k * math.cos(k * 13), 1.0 * k * math.sin(k * 13), .3 * (1 - k)) for k in t], .13, violet(), radii=[.4 + .9 * k if k < .8 else 1.12 - (k - .8) * 4.6 for k in t]); sphere(.14, (0, 0, .34), gold(), seg=16)
@icon
def moon(): E([polar(1, math.radians(60 + 240 * k / 40)) for k in range(41)] + [(.5 + .866 * math.cos(q), .866 * math.sin(q)) for q in [math.radians(270 - 180 * k / 30) for k in range(1, 30)]], .10, principled('moonm', (.16, .10, .30), .4, coat=.6, bump=(4, .4)), .13, res=6); [puff(star2d(5, r_, r_ * .5), gold(), .08, 4, (x, y, .1), .8) for r_, x, y in ((.26, .30, .30), (.17, .62, -.16))]
@icon
def log():
    b = pbr('bark_brown_02', .9, ao=.5, name='logb'); o = lathe([(.50, -1.35), (.54, -1.2), (.50, -.4), (.55, .3), (.50, 1.2), (.52, 1.35)], (0, 0, 0), b, 48, (0, pi / 2, 0)); displace(o, .07, .2); [lathe([(0, 0), (.50, 0), (.48, .03), (0, .03)], (s * 1.35, 0, 0), principled('cut', (.55, .36, .18), .7), 40, (0, s * pi / 2, 0)) for s in (-1, 1)]; [torus(r_, .015, (1.385, 0, 0), principled('ringm', (.32, .18, .08), .8), (0, pi / 2, 0), 40, 6) for r_ in (.12, .24, .36)]; bpy.context.scene['cam'] = (.55, .45)
@icon
def croc():
    g = pbr('Scales001', 1.6, name='x') if False else principled('crocg', (.10, .22, .05), .45, coat=.3, bump=(16, .9)); y = principled('crocb', (.52, .50, .22), .5); 
    puff(smoothpoly([(-1.3, .10), (-.6, .42), (0, .36), (.7, .26), (1.35, .30), (1.42, .02), (.6, -.06), (-.4, -.10), (-1.2, -.16)], 6), g, .42, 8, (0, .1, 0)); puff(smoothpoly([(-1.2, -.10), (-.3, -.22), (.6, -.30), (1.28, -.42), (1.30, -.62), (.5, -.62), (-.5, -.56), (-1.2, -.42)], 6), y, .38, 8, (0, .05, 0)); [lathe([(.075, 0), (.05, .12), (0, .24)], (x, .12 + (.0 if i % 2 else .02), .28), ivory(), 12, (pi / 2, 0, 0)) for i, x in enumerate((.15, .38, .60, .82, 1.04, 1.24))]; [lathe([(.075, 0), (.05, .12), (0, .22)], (x, -.30 - x * .10, .28), ivory(), 12, U) for x in (.26, .50, .72, .94, 1.16)]
    sphere(.20, (-.42, .56, .22), g); sphere(.15, (-.38, .58, .34), principled('ceye', (.95, .62, .05), .1, coat=1)); box((.035, .22, .05), (-.36, .58, .49), ink(), .01); [sphere(.07, (1.28, .40, z), g, seg=12) for z in (.12, -.12)]; [lathe([(.10, 0), (0, .20)], (-1.2 + .22 * i, .30 + .04 * i, 0), g, 6, U) for i in range(4)]
@icon
def glove():
    r = red(); puff(smoothpoly([(-.62, -.35), (.55, -.42), (.92, -.05), (.95, .45), (.62, .85), (0, .95), (-.55, .78), (-.78, .30)], 7), r, .52, 10); puff(smoothpoly([(-.62, -.10), (-.35, .05), (-.05, .48), (-.28, .66), (-.68, .50), (-.92, .15)], 6), r, .30, 8, (-.10, .02, .36)); lathe([(.50, 0), (.56, .08), (.54, .42), (.48, .46)], (-.02, -.86, 0), ivory(), 40, U); [tube([(-.3, y, .52), (.28, y + .08, .52)], .035, gold(), kind='POLY') for y in (-.74, -.60)]
@icon
def teddy():
    b = pbr('velour_velvet', 1.5, tint=(.72, .40, .18), sat=0, val=1.4, name='ted'); c = pbr('velour_velvet', 1.5, tint=(1, .78, .50), sat=0, val=1.6, name='ted2'); sphere(.56, (0, .42, 0), b); [sphere(.21, (s * .42, .84, 0), b) for s in (-1, 1)]; [sphere(.12, (s * .42, .84, .14), c) for s in (-1, 1)]; sphere(.60, (0, -.42, 0), b, (1, 1, .9)); sphere(.40, (0, -.42, .28), c, (1, 1, .7)); [sphere(.24, (s * .62, -.22, .1), b, (.8, 1.3, .9), 24, (0, 0, s * .6)) for s in (-1, 1)]; [sphere(.28, (s * .42, -.90, .22), b) for s in (-1, 1)]; sphere(.24, (0, .30, .44), c, (1.1, .85, .8)); sphere(.08, (0, .38, .66), ink(), (1.2, .8, .7), 14); [sphere(.065, (s * .20, .54, .49), ink(), seg=14) for s in (-1, 1)]; E(smoothpoly([(-.30, .14), (0, .03), (.30, .14), (.30, -.14), (0, -.03), (-.30, -.14)], 5), .08, red(), .04, (0, -.06, .52))
@icon
def yoyo(): [lathe([(0, 0), (.62, 0), (.74, .10), (.72, .24), (.4, .32), (0, .30)], (0, -.25, z), red(), 56, (f, 0, 0)) for z, f in ((.05, 0), (-.05, pi))]; ring(.50, .045, (0, -.25, .36)); E(star2d(5, .34, .17), .06, gold(), .02, (0, -.25, .38)); tube([(0, .4, 0), (.15, .8, 0), (-.05, 1.2, 0)], .03, ivory())
@icon
def brick():
    m = pbr('red_brick_03', .12, tint=(1.3, .7, .5), name='br'); m = principled('brk', (.42, .10, .045), .8, bump=(12, .8)); [box((.92, .42, .6), (x, y, 0), m, .06) for x, y in ((-.48, -.46), (.48, -.46), (0, 0), (-.48, .46), (.48, .46))]
@icon
def bell(): lathe([(.0, 1.0), (.14, .98), (.34, .86), (.46, .5), (.52, 0), (.68, -.32), (.86, -.5), (.86, -.58), (.74, -.58), (0, -.4)][::-1], (0, 0, 0), gold(.8), 64, U); ring(.12, .05, (0, 1.08, 0)); sphere(.18, (0, -.66, 0), brass(), seg=20); torus(.72, .05, (0, -.36, 0), red(), (pi / 2, 0, 0))
@icon
def rock(): o = sphere(.9, (0, 0, 0), pbr('rock_boulder_cracked', .9, tint=(.9, .86, .82), ao=.5, name='rk'), (1.05, .86, .9), 24); displace(o, .5, .7, sub=2, kind='VORONOI'); displace(o, .08, .16)
@icon
def drop(): lathe([(0, -.82), (.40, -.74), (.66, -.42), (.66, -.08), (.44, .34), (.18, .72), (.05, 1.0), (0, 1.08)], (0, 0, 0), principled('dropm', (.03, .30, .62), .04, coat=1, trans=.35, ior=1.33, emit=(.02, .22, .5), emit_s=.4), 56, U, sharp=3).modifiers.new('s', 'SUBSURF').__setattr__('render_levels', 2); sphere(.12, (-.26, -.20, .52), glow('w', (1, 1, 1), 1.5), (.7, 1.5, .5), 14, (0, 0, -.3))
@icon
def orb_(): orb(principled('orbm', (.18, .02, .36), .12, coat=1, emit=(.30, .02, .60), emit_s=.7))
@icon
def warn(): T = smoothpoly([(0, 1.0), (.18, .86), (1.02, -.62), (.90, -.82), (-.90, -.82), (-1.02, -.62), (-.18, .86)], 4); E(T, .18, gold(.8), .08); E(scl(T, .82, -.03), .24, red(), .05); E(smoothpoly([(-.12, .42), (.12, .42), (.07, -.20), (-.07, -.20)], 4), .08, ivory(), .03, (0, -.02, .20)); sphere(.11, (0, -.48, .20), ivory(), (1, 1, .5), 16)
@icon
def basket():
    m = pbr('hessian_230', 2.0, tint=(1, .66, .32), ao=.5, name='bask'); [torus(.62 + .055 * i, .085, (0, -.62 + .15 * i, 0), m, (pi / 2, 0, 0), 60, 10) for i in range(7)]; lathe([(0, 0), (.6, 0), (.95, .9), (.9, .9), (.55, .05), (0, .05)], (0, -.68, 0), m, 48, U)
    for i in range(20): a = 2 * pi * i / 20; tube([(.68 * math.cos(a), -.70, .68 * math.sin(a)), (.86 * math.cos(a) + .06, -.20, .86 * math.sin(a)), (1.02 * math.cos(a), .32, 1.02 * math.sin(a))], .045, darkwood())
    torus(1.02, .10, (0, .34, 0), darkwood(), (pi / 2, 0, 0)); bpy.context.scene['cam'] = (0, .55)
@icon
def power(): lathe([(0, -.85), (.52, -.85), (.52, .75), (0, .75)], (0, 0, 0), principled('gls', (.3, .8, .6), .05, trans=.8, emit=(.1, .8, .4), emit_s=.9), 48, U); [lathe([(0, 0), (.62, 0), (.62, .22), (.5, .28), (0, .28)], (0, y, 0), gold(.8), 48, U) for y in (-1.05, .70)]; B_ = [(.1, .5), (-.32, -.06), (-.04, -.06), (-.14, -.5), (.32, .10), (.04, .10), (.24, .5)]; E(B_, .1, glow('bolt', (1, .60, .06), 3), .03, (0, 0, .5))
@icon
def kite():
    E([(0, 1.0), (.72, .22), (0, -.80), (-.72, .22)], .05, red(), .03); E([(0, 1.0), (.72, .22), (0, .22)], .07, ivory(), .03); E([(0, -.80), (-.72, .22), (0, .22)], .07, ivory(), .03); tube([(0, 1.02, .08), (0, -.82, .08)], .035, darkwood(), kind='POLY'); tube([(-.74, .22, .08), (.74, .22, .08)], .035, darkwood(), kind='POLY'); tube([(0, -.8, 0), (.2, -1.0, 0), (-.1, -1.2, 0), (.2, -1.45, 0)], .025, ivory()); [E(smoothpoly([(-.14, .08), (0, .02), (.14, .08), (.14, -.08), (0, -.02), (-.14, -.08)], 3), .03, gold(), .02, p) for p in ((.12, -.98, 0), (0, -1.22, 0))]
@icon
def puck(): lathe([(0, -.32), (.80, -.32), (.98, -.12), (.98, .10), (.80, .26), (0, .28)], (0, -.2, 0), pbr('Marble016', .6, tint=(1.6, 1.7, 1.9), coat=.8, name='puckm'), 64, U); torus(.99, .06, (0, -.21, 0), gold(), (pi / 2, 0, 0)); tube([(-.42, .10, 0), (-.40, .38, 0), (.10, .44, 0), (.52, .42, 0)], .11, red()); bpy.context.scene['cam'] = (0, .6)
@icon
def stop(): E(ngon(8, 1.02, pi / 8), .16, gold(.8), .07); E(ngon(8, .88, pi / 8), .26, red(), .05); [box((.20, .66, .1), (x, 0, .22), ivory(), .04) for x in (-.22, .22)]
@icon
def trike():
    r = red(); k = ink(); g = gold()
    for x, R in ((-.72, .42), (.70, .56)): torus(R, .11, (x, -.56 - .42 + R, 0), k, a=48); torus(R * .86, .035, (x, -.98 + R, 0), g, a=40, b=8); [tube([(x, -.98 + R, 0), (x + R * .85 * math.cos(a), -.98 + R + R * .85 * math.sin(a), 0)], .02, steel(), kind='POLY') for a in [i * pi / 4 for i in range(8)]]; sphere(.09, (x, -.98 + R, .06), g, seg=14)
    tube([(.70, -.42, .05), (.52, .30, .05), (.44, .66, .05)], .07, r); tube([(-.72, -.56, .05), (-.2, -.35, .05), (.45, .05, .05)], .08, r); tube([(.22, .78, .1), (.44, .70, .1), (.62, .82, .1)], .055, k); puff(smoothpoly([(-.62, .0), (-.1, -.02), (-.12, .18), (-.62, .24)], 6), k, .2, 6); tube([(-.36, .05, 0), (-.4, -.42, .02)], .05, steel(), kind='POLY'); [tube([(.2, .78, .1 + .05 * i), (-.02, .62 - .08 * i, .1)], .02, (r, g, ivory())[i]) for i in range(3)]
@icon
def brain(): o = sphere(.85, (0, 0, 0), principled('brn', (.62, .26, .28), .4, coat=.5, sss=.3), (1.1, .85, .9), 48); displace(o, .16, .22, sub=2, kind='STUCCI'); box((.05, 1.2, .3), (0, .1, .62), principled('brn2', (.3, .08, .1), .6), .02)
@icon
def fish1(): fish(principled('f1', (.04, .32, .55), .2, coat=.8, bump=(20, .3)), ivory(), principled('f1b', (.80, .42, .04), .35, coat=.4))
@icon
def fish2(): fish(principled('f2', (.90, .24, .02), .2, coat=.8, bump=(20, .3)), ivory(), principled('f2b', (.92, .40, .03), .35, coat=.4), (.28, -.25))
@icon
def fish3(): fish(principled('f3', (.72, .52, .10), .3, coat=.6, bump=(20, .4)), ivory(), principled('f3b', (.36, .20, .05), .4), None, True)
@icon
def boot(): l = pbr('Leather037', .7, tint=(.62, .38, .20), ao=.4, val=1.2, name='bootl'); puff(smoothpoly([(-.62, .95), (.12, .95), (.14, .05), (.62, -.22), (1.02, -.42), (1.0, -.78), (-.60, -.78), (-.66, 0)], 6), l, .40, 8); E(smoothpoly([(-.66, -.72), (1.06, -.72), (1.08, -.94), (.1, -.94), (.05, -.88), (-.1, -.88), (-.15, -.96), (-.66, -.96)], 3), .62, ink(), .05); [tube([(-.05, y, .36), (.18, y - .05, .30)], .035, ivory(), kind='POLY') for y in (.6, .38, .16)]; tube([(-.66, .92, 0), (-.3, .95, .38), (.14, .92, 0)], .08, brass())
@icon
def crab():
    r = principled('crabm', (.72, .10, .03), .3, coat=.7, bump=(12, .35)); sphere(.62, (0, -.12, 0), r, (1.25, .78, .8)); [(tube([(s * .14, .3, .2), (s * .2, .55, .2)], .05, r), sphere(.12, (s * .2, .62, .22), ivory(), seg=16), sphere(.06, (s * .19, .63, .33), ink(), seg=12)) for s in (-1, 1)]
    for s in (-1, 1): [tube([(s * .55, -.25 - .12 * i, 0), (s * (1.0 - .05 * i), -.20 - .2 * i, 0), (s * (1.05 - .1 * i), -.62 - .13 * i, 0)], .07, r, radii=[1.1, 1, .4]) for i in range(3)]; tube([(s * .6, .05, .1), (s * .95, .22, .1), (s * .88, .5, .1)], .10, r); puff(smoothpoly([(s * .72, .45), (s * 1.12, .55), (s * 1.12, .95), (s * .95, 1.12), (s * .93, .82), (s * .78, 1.05), (s * .62, .78)][::s], 5), r, .16, 6, (0, 0, .1))
@icon
def lute(): w = teak(1.2); puff(smoothpoly([(0, .12), (.40, 0), (.62, -.45), (.42, -.95), (0, -1.08), (-.42, -.95), (-.62, -.45), (-.40, 0)], 7), w, .24, 8, k=.3); lathe([(0, 0), (.18, 0), (.18, .02), (0, .02)], (0, -.36, .23), ink(), 32); ring(.20, .03, (0, -.36, .24)); box((.17, 1.35, .14), (0, .62, .10), darkwood(), .03); E(smoothpoly([(-.16, 0), (.16, 0), (.22, .30), (0, .42), (-.22, .30)], 5), .12, red(), .03, (0, 1.25, .08)); [tube([(x, -.80, .30), (x, 1.32, .20)], .009, gold(), kind='POLY') for x in (-.05, 0, .05)]; box((.34, .07, .08), (0, -.80, .27), darkwood(), .02)
@icon
def note(): g = red(); [sphere(.27, (x, y, 0), g, (1.2, .9, .7), 24, (0, 0, .4)) for x, y in ((-.50, -.68), (.54, -.50))]; [tube([(x, y, 0), (x, y + 1.35, 0)], .075, gold(), kind='POLY') for x, y in ((-.22, -.62), (.82, -.44))]; E([(-.29, .60), (.89, .80), (.89, 1.06), (-.29, .86)], .14, gold(), .04)
@icon
def slingshot(): w = pbr('bark_brown_02', 1.2, ao=.4, name='bk'); tube([(0, -1.1, 0), (0, -.1, 0)], .15, w); [tube([(0, -.2, 0), (s * .30, .15, 0), (s * .55, .85, 0)], .12, w, radii=[1.1, 1, .9]) for s in (-1, 1)]; [torus(.13, .045, (s * .53, .72, 0), red(), (pi / 2, 0, 0)) for s in (-1, 1)]; tube([(-.53, .72, .12), (-.2, .38, .35), (0, .32, .4), (.2, .38, .35), (.53, .72, .12)], .035, red()); sphere(.17, (0, .38, .44), crystal('sap', (.03, .30, .80)), seg=20); [torus(.155, .035, (0, y, 0), gold(), (pi / 2, 0, 0)) for y in (-.45, -.62, -.79)]
@icon
def snake():
    m = principled('snk', (.06, .30, .08), .35, coat=.5, bump=(24, .8)); tube([(-.9, -.85, 0), (.2, -.95, .0), (.85, -.60, .05), (.1, -.35, .1), (-.75, -.22, .15), (-.35, .22, .2), (.25, .25, .2), (.18, .62, .25)], .20, m, radii=[.25, 1, 1.15, 1.15, 1.1, 1, .95, 1]); sphere(.32, (.10, .72, .30), m, (1.0, .82, .8)); [(sphere(.10, (.10 + s * .15, .84, .50), glow('sne', (1, .62, .05), 1.2), seg=14)) for s in (-1, 1)]; tube([(.1, .58, .54), (.1, .44, .66), (.18, .36, .7)], .025, red())
@icon
def dot(): sphere(.8, (0, 0, 0), gold(.8)); ring(.88, .07, m=brass())
@icon
def pip(): gem(crystal('ruby', (.8, .02, .04)), .72, 4, .3, .4); E(ngon(4, 1.0), .1, gold(.8), .05, (0, 0, -.16))
@icon
def pip_empty(): E(ngon(4, 1.0), .1, iron(), .05, (0, 0, -.16)); E(ngon(4, .74), .12, principled('dead', (.035, .045, .05), .55, bump=(12, .3)), .03)
@icon
def crosshair(): ring(.70, .06); ring(.94, .035, m=brass()); [box((.09, .46, .1), (*polar(.80, a), 0), red(), .03, (0, 0, a - pi / 2)) for a in (0, pi / 2, pi, 3 * pi / 2)]; sphere(.07, (0, 0, 0), glow('rd', (1, .05, .02), 3), seg=14)
@icon
def rune_fire(): _rune(red()); e = parent([], ); _sub(flamey, .46)
@icon
def rune_water(): _rune(blue()); _sub(I['drop'], .48)
@icon
def rune_leaf(): _rune(jade()); _sub(I['vine'], .46)
@icon
def rune_bolt(): _rune(violet()); _sub(I['bolt'], .48)
def _rune(m): E(roundrect(2, 2, .34), .3, stone(1.0), .08); E(roundrect(1.72, 1.72, .24), .1, gold(.8), .03, (0, 0, .20)); E(roundrect(1.60, 1.60, .20), .08, m, .03, (0, 0, .25))
def _sub(f, s):
    b = set(bpy.data.objects); f(); n = [o for o in bpy.data.objects if o not in b and o.parent is None]; e = parent(n, (0, 0, .42), scale=(s, s, s * .5))
@icon
def slab():
    m = pbr('rock_boulder_cracked', .7, tint=(.95, .90, .84), ao=.5, name='rk'); box((2.4, .9, .9), (0, 0, 0), m, .08, seg=3); [box((.18, 1.0, 1.0), (x, 0, 0), brass(), .04) for x in (-.9, .9)]; antefix(.36, (0, -.22, .46), 0, brass()).rotation_euler = (0, 0, 0)
@icon
def fish_hook(): I['rod']()
@icon
def claw(): st = steel(); lathe([(0, 0), (.4, 0), (.46, .1), (.4, .34), (.14, .44), (0, .44)], (0, .25, 0), brass(), 40, U); tube([(0, .6, 0), (0, 1.2, 0)], .05, st, kind='POLY'); [tube([(.25 * math.cos(a), .28, .25 * math.sin(a)), (.72 * math.cos(a), -.10, .72 * math.sin(a)), (.62 * math.cos(a), -.62, .62 * math.sin(a)), (.22 * math.cos(a), -.86, .22 * math.sin(a))], .085, st, radii=[1, 1.1, .9, .35]) for a in (.5, .5 + 2.09, .5 + 4.19)]
del I['palm'], I['fish-hook']
@icon
def beachpalm():
    b = pbr('bark_brown_02', 1.3, tint=(.95, .85, .72), ao=.4, name='pb'); tube([(-.2, -1.1, 0), (.02, -.4, 0), (.12, .25, 0)], .11, b, radii=[1.4, 1, .8]); m = leafmat('vl', (.05, .22, .03), (.22, .44, .06)); [leaf(1.0, .19, m, (.12, .28, .1 * (i % 2)), a, .5) for i, a in enumerate((1.9, 1.25, .55, -.1, -.75, -1.4, -2.05))]; [sphere(.12, p, principled('nut', (.20, .11, .04), .5), seg=14) for p in ((.0, .18, .15), (.24, .16, .15))]; puff(smoothpoly([(-1, -1.05), (0, -.86), (1, -1.05), (.6, -1.25), (-.6, -1.25)], 5), pbr('coast_sand_01', 1, name='snd'), .4, 6)

def build(name, px, out):
    s = reset(px, px, 44, True, threads=1, exposure=-.1); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; world_hdri('studio_small_08', .75, rot=.8); s['cam'] = (0, .30); I[name](); bpy.context.view_layer.update()
    objs = [o for o in s.objects if o.type in ('MESH', 'CURVE', 'FONT')]
    area((-2.6, 3.6, 5), (0, 0, 0), 190, (1, .94, .86), 1.8); area((3.6, -1.2, 3.5), (0, 0, 0), 60, (.75, .86, 1), 3); area((2.4, 3.2, -2.4), (0, 0, 0), 260, (1, .80, .52), 1.4); area((-3, -2, -1.5), (0, 0, 0), 90, (.5, .75, 1), 2); area((-1.2, -3.6, 12), (0, 0, 0), 250, (1, .97, .92), 8); [area((sx * 9, sy * 6, 4.5), (0, 0, 0), 170, (1, .95, .88), 6) for sx in (-1, 1) for sy in (-1, 1)]
    for o in s.objects:
        if o.type == 'LIGHT': o.visible_camera = False
    cx, cy = s['cam']; cam = camera((cx * 8, cy * 8, 9), (0, 0, 0), 85); 
    d = (Vector((0, 0, 0)) - cam.location).normalized(); up = Vector((0, 1, 0)); r = d.cross(up).normalized(); u = r.cross(d); cam.rotation_euler = Matrix((r, u, -d)).transposed().to_euler()
    fit_camera(objs, cam, .035, False); render(f'{out}/{name}.png')
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; px = int(a[0]); names = a[1:]
    if names[0].startswith('all'): k, n = map(int, names[0].split(':')[1].split('/')); names = list(I)[k::n]
    for n in names:
        try: build(n, px, f'{OUT}/icons')
        except Exception as e: import traceback; print('FAILED', n, traceback.format_exc()[-400:], flush=True)
