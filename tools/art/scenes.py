"""scenes.py — environment plates.
   blender -b --python scenes.py -- <title|land|sea|sky|king|captured|win|landcourt|seacourt|skycourt|kingcourt> <p|l> [scale%] [spp]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from lib import _img
a = sys.argv[sys.argv.index('--') + 1:]; which, asp = a[0], a[1]; pc = int(a[2]) if len(a) > 2 else 100; spp = int(a[3]) if len(a) > 3 else 40
COURT = which.endswith('court')             # the same sets from the fighters' camera, for the 3D duels
base = dict(captured='king', win='title', landcourt='land', seacourt='sea', skycourt='sky', kingcourt='king').get(which, which)   # story scenes are staged on the same sets
P = asp == 'p'; W, H = ((1080, 1920) if P else (1920, 1080)) if not COURT else ((1296, 2304) if P else (2304, 1296)); out = f'{OUT}/plates/{which}_{asp}.png'

def setup(**k):
    s = reset(W, H, spp, look='AgX - High Contrast', **k); s.render.resolution_percentage = pc; s.cycles.adaptive_threshold = .05; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 8; return s
# the 3D duels rebuild exactly this camera (scripts/battle/arena3d.js, VIEW)
def court_camera(): camera((0, -10.5, 9.4) if P else (0, -11.5, 7.0), (0, 6.5, 1.4) if P else (0, 6, 1.0), 19 if P else 27)
def paved(mat, r=9, cx=0, cy=0, z=0, rings=5, seed=1, medal=None):
    """circular courtyard of individually cut wedges"""
    rd = random.Random(seed); lathe([(0, 0), (r + .5, 0), (r + .5, -.4), (0, -.4)], (cx, cy, z - .05), pbr('dark_rock', .6, tint=(.5, .5, .5), name='grout'), 64)
    for k in range(rings):
        r0 = r * (k + (0.55 if k else 0)) / rings + .02; r0 = r * k / rings + .02; r1 = r * (k + 1) / rings - .03; n = 1 if k == 0 else 6 + k * 6
        if k == 0: globals()['medallion']((cx, cy, z), r1, mat, medal or brass(.8)); continue
        for i in range(n):
            g = .025 / r1; a0 = 2 * math.pi * i / n + g + k * .3; a1 = 2 * math.pi * (i + 1) / n - g + k * .3; q = [(r1 * math.cos(a0 + (a1 - a0) * j / 5), r1 * math.sin(a0 + (a1 - a0) * j / 5)) for j in range(6)] + [(r0 * math.cos(a1 - (a1 - a0) * j / 5), r0 * math.sin(a1 - (a1 - a0) * j / 5)) for j in range(6)]
            o = extrude(q, .06, mat, .022, (cx, cy, z + .02 + rd.uniform(-.02, .02)), (rd.uniform(-.006, .006), rd.uniform(-.006, .006), 0), res=2)
def volcano(x, y, R, h, z=0, seed=3):
    def f(px, py):
        d = math.hypot(px - x, py - y) / R; c = max(0, 1 - d) ** 1.75; return z + h * (c if d > .055 else .905 - .6 * (.055 - d)) + fbm(px, py, 6 / R, 6, seed) * h * .10 * min(1, 4 * c) * (1 - max(0, c - .7))
    return grid_terrain((R * 2.2, R * 2.2), 150, f, principled('volcano', (.10, .13, .14), .95), (x, y, 0))

if base == 'title':
    setup(exposure=.15); world_hdri('belfast_sunset_puresky', .75, rot=4.55, cam_strength=.36, sat=1.7)
    sun((-.62, .42, -.42), 6.5, (1, .62, .32), .03)            # low sun raking from the right-back
    area((-6, -9, 9), (0, 6, 3), 900, (.62, .75, 1), 9)
    hf = lambda x, y: (.0 if abs(x) < 4.6 and y < 12 else .35 * min(1, (abs(x) - 4.6) / 3) if y < 12 else .3) + (fbm(x, y, .35) * .22 if abs(x) > 4.6 else 0)
    grid_terrain((70, 70), 150, lambda x, y: hf(x, y) - .08, pbr('forest_floor', .35, tint=(.7, .85, .55), moss=.35, name='ground'), (0, 18, 0))
    fl = pbr('monastery_stone_floor', .28, tint=(.86, .80, .72), rough=.62, ao=.4, moss=.12, name='floor')
    rd = random.Random(4)
    for j in range(22):
        y = -9 + j * .96; xs = -3.6 + (j % 2) * -.5
        while xs < 3.6: w = rd.choice((.9, 1.2, 1.5)); w = min(w, 4.1 - xs); box((w - .035, .925, .2), (xs + w / 2, y, -.07 + rd.uniform(-.016, .016)), fl, .03, (rd.uniform(-.006, .006), rd.uniform(-.006, .006), 0)); xs += w
    for s in (-1, 1): box((.55, 24, .34), (s * 4.25, 2, .1), stone(.5, .5), .06)
    steps(5.0, 6, (0, 12.4, 0), fl, .19, .46, stone(.5, .4)); G = 11.0 if P else 10.2
    box((26, 9, 1.12), (0, 16.8, .56), stone(.4, .5), .06)
    split_gate(3.0, G, (0, 14.4, 1.12), W=3.8, depth=2.8)
    for s in (-1, 1):                                                          # flanking walls
        for i in range(3):
            x = s * (7.4 + i * 3.1); box((3.1, .9, 2.5), (x, 14.6, 2.2), redbrick(.45, .3), .04); box((3.2, 1.2, .24), (x, 14.6, 3.5), paras(.6, .4), .05); box((3.2, 1.0, .2), (x, 14.6, 3.72), paras(.6, .4), .05)
            antefix(.42, (x, 14.1, 3.8), 0, paras(.6, .4)); box((1.7, .2, 1.2), (x, 14.1, 2.2), paras(.6, .3), .05)
    meru(7, 2.7, (-.2, 27, 1.2)); meru(5, 2.2, (-8.0, 24, 1.0)); meru(5, 2.1, (8.2, 25.5, 1.0)); meru(3, 1.8, (-12.5, 20, .8)); meru(3, 1.7, (12.8, 21, .8))
    volcano(9 if P else 24, 150, 95, 52 if P else 44, -6)
    for y in (-1.5, 3.2, 7.9):
        for s in (-1, 1): shrine_post((s * 4.7, y, .1), 1.7, s=1.15, energy=70)
    for s in (-1, 1): penjor((s * 5.6, 10.6, .3), 8.2, -s); banner((s * 3.7, 12.72, 7.0), 1.15, 3.4, seed=s + 2)
    for i, (x, y, h, l) in enumerate(((-6.3, 4.6, 7.4, (.25, .1)), (6.5, 7.0, 8.6, (-.2, .1)), (-9.8, 11, 10.5, (.4, .2)), (10.4, 12, 11, (-.6, 0)), (-13, 17, 11, (.2, 0)), (14, 18, 12, (.3, 0)), (-6.9, -1.0, 7.6, (-.7, -.4)), (7.3, .4, 7.9, (.6, -.3)), (-17, 24, 12, (.3, 0)), (18, 26, 12, (-.3, 0)))): palm((x, y, .2), h, l, i)
    for x, y, r in ((-9.5, 8, .4), (9.4, 9, 2.1), (-15, 12, 1), (15, 13, 3)): put('tree_small_02', (x, y, .2), 1.5, r)
    av = lambda x, y: abs(x) < 4.9 or (y > 11.4 and abs(x) < 13)
    scatter(['fern_02'], (-11, 11, -7, 12), 64, 1, (1.1, 2.2), hf, av); scatter(['calathea_orbifolia_01', 'anthurium_botany_01'], (-9, 9, -7, 11), 60, 2, (1.4, 2.6), hf, av); scatter(['pachira_aquatica_01'], (-10, 10, -5, 11), 18, 3, (1.4, 2.0), hf, av)
    scatter(['rock_moss_set_01', 'rock_moss_set_02'], (-10, 10, -7, 12), 18, 4, (.3, .62), lambda x, y: hf(x, y) - .2, av); scatter(['grass_medium_01'], (-9, 9, -8, 10), 150, 5, (1.5, 2.8), hf, av)
    if which == 'win':
        rows = [(-2.6, 3.4, 2.2, ('waterwolf', 'fygar', 'chomper')), (1.4, 4.6, 2.4, ('gus', 'chunky', 'yelp', 'cliggy')), (5.2, 5.4, 2.6, ('chocker', 'fertle', 'fixie', 'snapper', 'swack'))]
        for y, sp, sz, ns in rows:
            for i, n in enumerate(ns): x = (i / max(1, len(ns) - 1) - .5) * 2 * sp * .92; creature(n, (x, y, .05), size=sz, rot=-x * .07)
        for n, p, sz in (('bo', (-4.6, 2, 5.0), 1.9), ('yellogen', (4.7, 1.6, 5.2), 2.0), ('skyjumper', (-2.6, 6, 6.6), 2.2), ('stinger', (2.4, 5, 6.4), 1.8)): creature(n, p, size=sz, rot=-p[0] * .06)
        rd = random.Random(9); cf = [principled('cf%d' % i, c, .5) for i, c in enumerate(((.7, .03, .02), (.9, .55, .05), (.05, .35, .30), (.85, .8, .7)))]
        for i in range(240): box((.09, .13, .008), (rd.uniform(-7, 7), rd.uniform(-7, 9), rd.uniform(.4, 9)), rd.choice(cf), 0, tuple(rd.uniform(0, 6) for _ in range(3)))
        area((-4, -12, 7), (0, 2, 1.5), 900, (1, .88, .74), 5)
    camera((0, -11.5, 2.3) if P else (0, -11.5, 2.0), (0, 14, 6.6 if P else 5.4), 20.5 if P else 28)
    finish(out, (.86, .46, .26), 18, 210, .62, .10, .30, sat=1.14, lift=(.97, .975, 1.0), gain=(1.04, 1.0, .95), skytint=(1.25, .86, .62))

elif base == 'land':
    setup(exposure=.25); world_hdri('kloofendal_48d_partly_cloudy_puresky', .55, rot=2.2, cam_strength=.8)
    sun((.55, .34, -.62), 6.0, (1, .84, .58), .015); area((3, -10, 8), (0, 4, 1), 500, (.75, .9, 1), 8)
    hf = lambda x, y: max(0, math.hypot(x, y - 3) - 7.6) * .10 + fbm(x, y, .4) * .16 * min(1, max(0, math.hypot(x, y - 3) - 7.4))
    grid_terrain((64, 64), 150, lambda x, y: hf(x, y) - .10, pbr('forest_floor', .35, tint=(.65, .82, .5), moss=.5, name='ground'), (0, 18, 0))
    paved(pbr('marble_rock_01', .42, tint=(.80, .74, .60), rough=1.0, moss=.16, ao=.6, name='court'), 7.6, 0, 1.6)
    for r in (7.75,): torus(r, .22, (0, 1.6, .04), stone(.5, .7), a=120, b=10)
    ps = pbr('rabdentse_ruins_wall', .34, tint=(.86, .82, .70), moss=.42, ao=.6, name='pyr'); pt = stone(.55, .5); T = pyramid((0, 19.5, .1), 12.5, 5, 1.3, ps, pt)
    stupa(1.9, (0, 19.5, T + .1), pt, pt); [stupa(.72, (s * 2.6, 17.0, T + .1), pt) for s in (-1, 1)]; [stupa(.66, (s * w, 19.5 - w * 1.0, z), pt) for s in (-1, 1) for w, z in ((3.75, 3 * 1.3 + .1), (4.8, 2 * 1.3 + .1), (5.7, 1.4))]
    for s in (-1, 1): put('boulder_01', (s * 8.4, 5.4, .0), 1.4, s); put('root_cluster_01', (s * 6.2, 11.0, .0), 1.1, s * 1.2)
    for i, a0 in enumerate((.35, .9, math.pi - .9, math.pi - .35)): shrine_post((7.9 * math.cos(a0), 1.6 + 7.9 * math.sin(a0), .1), 1.5, s=1.1, energy=40)
    put('jacaranda_tree', (-14.5, 27, .5), .85, 1); put('jacaranda_tree', (15.5, 30, .5), .9, 3.2); [put('jacaranda_tree', (x, y, 0), k, x) for x, y, k in ((-34, 48, .9), (-20, 56, .8), (20, 58, .8), (35, 50, .95), (-50, 60, 1), (51, 62, 1))]; [put('tree_small_02', (x, 33 + (x * 7 % 5), 0), 2.2, x) for x in (-24, -19, 21, 26, -31, 33)]
    for x, y, s_, r in ((-8.6, 9.5, 1.7, 0), (9, 10.5, 1.8, 2), (-11, 6, 1.6, 4), (11.4, 5.5, 1.6, 1)): put('tree_small_02', (x, y, .2), s_, r)
    for i, (x, y, h, l) in enumerate(((-8.2, 11.5, 8.4, (.2, .2)), (8.6, 12.0, 9.2, (-.2, 0)), (-7.6, 3, 7.4, (.2, .1)), (7.8, 2.4, 7.9, (-.2, .1)), (-14, 15, 11, (.2, 0)), (13.5, 16, 11, (-.2, 0)))): palm((x, y, .2), h, l, i + 20)
    av = lambda x, y: math.hypot(x, y - 1.6) < 8.2 or (y > 10.6 and abs(x) < 6.6)
    scatter(['fern_02'], (-13, 13, -7, 14), 90, 1, (1.3, 2.6), hf, av); scatter(['calathea_orbifolia_01', 'anthurium_botany_01'], (-12, 12, -7, 13), 80, 2, (1.5, 2.8), hf, av); scatter(['pachira_aquatica_01'], (-12, 12, -5, 14), 30, 3, (1.4, 2.4), hf, av)
    scatter(['rock_moss_set_01', 'rock_moss_set_02'], (-13, 13, -7, 14), 26, 4, (.35, .8), lambda x, y: hf(x, y) - .2, av); scatter(['grass_medium_01'], (-11, 11, -7, 13), 160, 5, (1.6, 3), hf, av)
    court_camera() if COURT else camera((0, -11.5, 4.0) if P else (0, -11, 3.2), (0, 9, 4.3 if P else 3.4), 21 if P else 28)
    finish(out, (.62, .74, .50), 15, 85, .50, .05, .32, sat=1.12, gain=(1.02, 1.01, .95), lift=(.97, .985, .975), beams=None if COURT else ((.12, 1.02), .55, .10))

elif base == 'sea':
    setup(exposure=.45); world_color((.014, .15, .21), 1.0); sun((.12, .30, -.95), 5.5, (.55, .95, 1.0), .05); area((0, -10, 10), (0, 6, 0), 1500, (.45, .9, 1), 9)
    # caustic gobo: a rippled voronoi sheet between sun and scene
    gm = bpy.data.materials.new('caustic'); gm.use_nodes = True; nt = gm.node_tree; n = nt.nodes; l = nt.links; n.clear(); tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .5; mxv = n.new('ShaderNodeMix'); mxv.data_type = 'VECTOR'; mxv.inputs[0].default_value = .35
    vo = n.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = .55; l.new(tc.outputs['Object'], no.inputs[0]); l.new(tc.outputs['Object'], mxv.inputs[4]); l.new(no.outputs['Color'], mxv.inputs[5]); l.new(mxv.outputs[1], vo.inputs['Vector'])
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .0; mr.inputs['From Max'].default_value = .22; mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = .30; l.new(vo.outputs[0], mr.inputs[0]); tr = n.new('ShaderNodeBsdfTransparent'); l.new(mr.outputs[0], tr.inputs[0]); o_ = n.new('ShaderNodeOutputMaterial'); l.new(tr.outputs[0], o_.inputs[0])
    g_ = mesh('gobo', [(-50, -40, 24), (50, -40, 24), (50, 60, 24), (-50, 60, 24)], [(0, 1, 2, 3)], gm); g_.visible_camera = False; g_.visible_diffuse = False; g_.visible_glossy = False
    hf = lambda x, y: max(0, math.hypot(x, y - 2) - 7.5) * .09 + fbm(x, y, .22) * .5 * min(1, max(0, math.hypot(x, y - 2) - 7) / 4)
    grid_terrain((80, 80), 180, lambda x, y: hf(x, y) - .06, pbr('aerial_beach_01', .16, tint=(.9, .95, .85), name='sand'), (0, 20, 0))
    cs = pbr('coral_fort_wall_01', .34, tint=(.72, .86, .78), moss=.15, moss_col=(.05, .16, .10), ao=.6, name='coralstone'); tr_ = pbr('coast_sand_01', .5, tint=(.72, .82, .74), moss=.12, moss_col=(.05, .16, .10), ao=.7, name='seatrim')
    paved(pbr('coast_sand_01', .4, tint=(.62, .80, .74), rough=1, ao=.6, moss=.10, moss_col=(.03, .11, .07), name='court'), 7.0, 0, 1.6)
    for i in range(5): lathe([(0, 0), (6.2 - i * .7, 0), (6.2 - i * .7, .26), (6.05 - i * .7, .32), (0, .32)], (0, 17.5, .32 * i), cs if i % 2 else tr_, 64)
    n = 9
    for i in range(n):       # half-ruined rotunda
        a0 = math.pi * (i + .5) / n * 1.16 - .25; x, y = 4.3 * math.cos(a0), 17.5 + 2.9 * math.sin(a0) * 1.0; h = 7.0 if i not in (1, 7) else (3.1 if i == 1 else 4.4); pillar(h, .40, (x, y, 1.5), cs, tr_)
        if i in (3, 4, 5): a1 = a0 + math.pi / n * 1.16
    for r_, z_, h_ in ((4.75, 8.5, .55), (4.95, 9.05, .28)):
        p_ = [(r_ * math.cos(t), r_ * .68 * math.sin(t)) for t in [math.radians(28 + k * 5) for k in range(26)]]; q_ = [(x * .80, y * .80) for x, y in p_[::-1]]; o = extrude(p_ + q_, h_, tr_ if h_ > .3 else cs, .06, (0, 17.5, z_ + h_ / 2))
    lathe([(4.4, 0), (4.3, .4), (3.7, 1.5), (2.7, 2.5), (1.5, 3.2), (.5, 3.5), (.45, 4.0), (.2, 4.3), (0, 5.2)], (0, 18.3, 9.3), cs, 48).scale = (1, .62, 1)
    put('gothic_statue', (0, 18.4, 1.6), 3.3, 0); area((0, 13, 10), (0, 18.4, 4), 1100, (.6, 1, .95), 3)
    for i, (x, y, h) in enumerate(((-6.4, 9.5, 5.5), (6.6, 9.8, 3.0), (-8.2, 13, 7.6), (8.4, 13.6, 7.9), (-10.5, 18, 7.5), (11.4, 19, 7.8))): pillar(h, .5, (x, y, hf(x, y) - .1), cs, tr_)
    e = pillar(5, .5, (0, 0, 0), cs, tr_); e.location = (8.6, 6.0, .7); e.rotation_euler = (0, math.pi / 2 - .1, .6)
    # corals
    cols = [((.75, .10, .08), 'c1'), ((.85, .30, .06), 'c2'), ((.55, .08, .32), 'c3'), ((.80, .55, .12), 'c4'), ((.12, .42, .42), 'c5')]; rd = random.Random(5)
    def branch(p, d, r, lv, mat, acc):
        q = p + d * r * 7; acc.append(([p, (p + q) / 2 + Vector([rd.uniform(-1, 1) * r for _ in range(3)]), q], r, mat))
        if lv:
            for _ in range(rd.choice((2, 3))): branch(q, (d + Vector([rd.uniform(-.75, .75) for _ in range(3)]) + Vector((0, 0, .25))).normalized(), r * .74, lv - 1, mat, acc)
    for i in range(74):
        a0 = rd.uniform(-.35, 3.5); R = rd.uniform(7.5, 10.8); x, y = R * math.cos(a0), 1.8 + R * math.sin(a0)
        if y > 11.5 and abs(x) < 4.5 or y < -5: continue
        c, nm = rd.choice(cols); m = principled(nm, c, .55, sss=.3, bump=(30, .5)); k = rd.random(); z = hf(x, y) - .1
        if k < .62:
            ac = []; [branch(Vector((x + rd.uniform(-.2, .2), y + rd.uniform(-.2, .2), z)), Vector((rd.uniform(-.4, .4), rd.uniform(-.4, .4), 1)).normalized(), rd.uniform(.07, .11), 3, m, ac) for _ in range(3)]; [tube(pt, r_, m, res=3, radii=[1.1, 1, .85]) for pt, r_, m in ac]
        elif k < .84:   # brain coral
            o = sphere(rd.uniform(.4, .9), (x, y, z + .1), m, (1, 1, .7), 40); displace(o, .09, .12, sub=1, kind='STUCCI')
        else:           # sea fan / tubes
            for t in range(rd.randint(4, 8)): h_ = rd.uniform(.3, 1.0); r_ = rd.uniform(.07, .13); lathe([(r_ * .7, 0), (r_ * .9, h_ * .6), (r_ * 1.1, h_), (r_ * .8, h_ + .03), (r_ * .7, h_ * .7), (0, h_ * .6)], (x + rd.uniform(-.45, .45), y + rd.uniform(-.45, .45), z), m, 18, (rd.uniform(-.25, .25), rd.uniform(-.25, .25), 0))
    kelp = leafmat('kelp', (.03, .13, .06), (.16, .26, .05))
    for i in range(70):
        a0 = rd.uniform(0, 6.28); R = rd.uniform(8, 14); x, y = R * math.cos(a0), 3 + R * math.sin(a0)
        if y > 11.5 and abs(x) < 5 or y < 1.5: continue
        h_ = rd.uniform(1.2, 4.2); v = []; f = []; p0 = rd.random() * 6
        for k in range(15): t = k / 14; w = .11 * math.sin(math.pi * min(1, t * .9 + .1)) + .015; cx_ = .35 * math.sin(t * 4 + p0) * t; v += [(cx_ - w, .15 * math.cos(t * 5 + p0) * t, h_ * t), (cx_ + w, .15 * math.cos(t * 5 + p0 + .4) * t, h_ * t)]; f += [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2)] if k < 14 else []
        o = mesh('kelp', v, f, kelp, True); o.location = (x, y, hf(x, y) - .1); o.rotation_euler = (0, 0, rd.random() * 6)
    scatter(['rock_moss_set_01', 'rock_moss_set_02'], (-14, 14, -6, 20), 40, 4, (.5, 1.2), lambda x, y: hf(x, y) - .3, lambda x, y: math.hypot(x, y - 1.6) < 7.6 or (abs(x) < 4.5 and y > 11))
    put('coastal_cliff_02', (-2, 40, -2), 1.3, 0); [put('mountainside', (s * 17, 20, -2), 1.3, s * -.9) for s in (-1, 1)]
    for i in range(110): sphere(rd.uniform(.02, .07), (rd.gauss(-3.8 if i % 2 else 4.2, .5), rd.uniform(4, 9), rd.uniform(.2, 9)), principled('bubble', (.8, 1, 1), .02, trans=1, ior=1.1), seg=10)
    for i in range(9):   # light shafts
        x = -9 + i * 2.3 + rd.uniform(-.8, .8); w = rd.uniform(.35, 1.0); m = bpy.data.materials.new('shaft'); m.use_nodes = True; nt = m.node_tree; nn = nt.nodes; nn.clear(); em = nn.new('ShaderNodeEmission'); em.inputs[0].default_value = (.5, .95, 1, 1); em.inputs[1].default_value = .65; tp = nn.new('ShaderNodeBsdfTransparent'); mx = nn.new('ShaderNodeMixShader'); uv = nn.new('ShaderNodeTexCoord'); sp = nn.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs['Generated'], sp.inputs[0])
        pg = nn.new('ShaderNodeMath'); pg.operation = 'PINGPONG'; pg.inputs[1].default_value = .5; nt.links.new(sp.outputs[0], pg.inputs[0]); mu = nn.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(pg.outputs[0], mu.inputs[0]); nt.links.new(sp.outputs[2], mu.inputs[1]); mq = nn.new('ShaderNodeMath'); mq.operation = 'MULTIPLY'; mq.inputs[1].default_value = .26; nt.links.new(mu.outputs[0], mq.inputs[0]); nt.links.new(mq.outputs[0], mx.inputs[0]); nt.links.new(tp.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); oo = nn.new('ShaderNodeOutputMaterial'); nt.links.new(mx.outputs[0], oo.inputs[0])
        y = 11 + rd.uniform(-3, 9); q = mesh('shaft', [(x - w * 1.6, y, -1), (x + w * 2.2, y, -1), (x + w + 3, y, 20), (x - w + 3, y, 20)], [(0, 1, 2, 3)], m); q.visible_shadow = False; q.visible_diffuse = False
    court_camera() if COURT else camera((0, -11.5, 4.0) if P else (0, -11, 3.2), (0, 9, 4.5 if P else 3.5), 21 if P else 28)
    finish(out, (.012, .16, .23), 10, 60, .86, 0, .42, thresh=.9, sat=1.12, lift=(.965, .985, .995), gain=(1.0, 1.04, 1.02))

elif base == 'sky':
    setup(exposure=.05); world_hdri('table_mountain_2_puresky', .95, rot=3.72, cam_strength=.62, sat=1.15); sun((-.55, .30, -.45), 6.5, (1, .80, .58), .03); area((-3, -11, 8), (0, 5, 1), 900, (.6, .74, 1), 8)
    ice = pbr('marble_rock_01', .42, tint=(.70, .74, .86), rough=.85, ao=.6, name='court'); st = pbr('castle_wall_slates', .4, tint=(.62, .68, .80), ao=.6, name='skystone'); tm = pbr('marble_rock_01', .6, tint=(.78, .80, .86), ao=.7, name='skytrim')
    paved(ice, 7.0, 0, 1.6, medal=gold(.6)); torus(7.15, .24, (0, 1.6, .06), tm, a=120, b=10)
    # floating islands
    def isle(x, y, z, r, h, seed=0, top=None):
        v = []; f = []; n = 56; m = 16
        for k in range(m + 1):
            t = k / m; rr = r * (1 - t ** 1.7) + .02
            for i in range(n): a0 = 2 * math.pi * i / n; q = 1 + .22 * fbm(math.cos(a0) * 2.2 + seed, math.sin(a0) * 2.2, 1, 4, t * 3) * (1 if k else .25); v.append((rr * q * math.cos(a0), rr * q * math.sin(a0), -h * t + (.35 * fbm(a0 * 3, t * 9, 1, 4, seed) if k > 1 else 0)))
        for k in range(m):
            for i in range(n): j = (i + 1) % n; f.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
        f.append(tuple(range(n))); o = mesh('isle', v, f, pbr('cliff_side', .22, tint=(.72, .72, .80), moss=.05, ao=.5, name='islerock'), True); o.location = (x, y, z); displace(o, .5, 1.1, sub=1); return o
    isle(0, 1.6, -.16, 7.9, 9, 1); isle(0, 17, -.1, 6.8, 11, 2); isle(-15, 24, 3, 4.2, 7, 3); isle(15.5, 27, 5, 4.6, 8, 4); isle(-9.5, 12, -4, 2.0, 3.5, 5); isle(10, 11, -3, 2.2, 4, 6); isle(-24, 46, 10, 6, 10, 7); isle(27, 52, 12, 7, 12, 8)
    for i in range(5): box((3.0, .82, .3), (0, 8.9 + i * .93, -.05 + .13 * math.sin(i)), tm, .05, (0, 0, .02 * math.sin(i * 3)))
    meru(7, 3.3, (0, 17.4, .3)); steps(3.0, 4, (0, 14.6, .0), tm, .22, .42, st); [shrine_post((s * 2.6, 12.4, 0), 1.3, tm, gold(1), s=1.0, energy=60) for s in (-1, 1)]; meru(3, 1.7, (-15, 24, 3.2)); meru(3, 1.8, (15.5, 27, 5.2)); meru(5, 2, (-24, 46, 10.4)); meru(5, 2.4, (27, 52, 12.3))
    for a0 in (.42, 1.0, math.pi - 1.0, math.pi - .42): shrine_post((6.9 * math.cos(a0), 1.6 + 6.9 * math.sin(a0), .1), 1.6, tm, gold(1), s=1.1, energy=55)
    for s in (-1, 1): banner((s * 5.0, 12.6, 6.6), 1.15, 3.8, (.05, .10, .26), seed=s + 4); tube([(s * 5.0, 12.95, -.3), (s * 5.0, 12.95, 6.9)], .08, gold(1), kind='POLY')
    # sea of cloud
    cm = principled('cloud', (.93, .92, .96), 1.0, sss=.6); rd = random.Random(8)
    for i in range(150):
        x = rd.uniform(-70, 70); y = rd.uniform(24, 150); r = rd.uniform(2.5, 6) * (1 + y / 70); o = sphere(r, (x, y, -7.5 + max(0, y - 40) * .055 + rd.uniform(-1.5, 2.0)), cm, (1.5, 1.1, .62), 26); displace(o, r * .42, r * .42, sub=1)
    for s in (-1, 1):
        for i in range(16): r = rd.uniform(1.2, 2.6); o = sphere(r, (s * rd.uniform(8, 17), rd.uniform(-2, 12), -5.5 + rd.uniform(-1.5, 1)), cm, (1.4, 1.1, .65), 26); displace(o, r * .42, r * .4, sub=1)
    court_camera() if COURT else camera((0, -11.5, 4.2) if P else (0, -11, 3.3), (0, 9, 4.9 if P else 4.0), 21 if P else 27)
    finish(out, (.50, .62, .82), 22, 190, .52, .0, .32, sat=1.12, lift=(.97, .975, 1.0), gain=(1.03, 1.0, .98), beams=None if COURT else ((.68, .52) if P else (.42, .61), .45 if P else .3, .06))

elif base == 'king':
    setup(exposure=.35); world_color((.030, .028, .045), 1); bl = pbr('Marble016', .22, tint=(.95, .88, .88), rough=.55, coat=.4, ao=.4, name='blackmarble'); g = gold(.7); dk = pbr('castle_wall_slates', .30, tint=(.34, .30, .34), ao=.6, name='hallwall'); red = principled('kred', (.32, .012, .012), .45, coat=.3, bump=(8, .1))
    paved(pbr('Marble016', .10, tint=(.55, .48, .48), rough=.9, coat=.12, name='kfloor'), 7.4, 0, 1.6, medal=g); torus(7.55, .16, (0, 1.6, .05), g, a=120, b=10)
    box((40, 50, .3), (0, 12, -.2), dk, 0); box((40, .6, 26), (0, 23.5, 12), dk, 0); [box((.6, 50, 26), (s * 12.5, 6, 12), dk, 0) for s in (-1, 1)]
    for y in (3.0, 8.6, 14.2, 19.8):
        for s in (-1, 1):
            pillar(12.5, .72, (s * 8.2, y, 0), bl, g); lamp_hang((s * 6.1, y - 1.2, 6.6), .46, 6.5, 170); banner((s * 11.7, y - 2.6, 9), 2.0, 5.4, (.36, .015, .015), -s * math.pi / 2, seed=int(y))
    for i in range(5):          # pointed niches behind the throne
        x = (i - 2) * 3.4; w = 1.35; arch = [(-w, 0), (w, 0), (w, 6.2), (w * .92, 7.0), (w * .55, 7.9), (0, 8.8), (-w * .55, 7.9), (-w * .92, 7.0), (-w, 6.2)]; big = [(px * 1.16, py * 1.03 if py else 0) for px, py in arch]
        extrude(big, .5, g, .05, (x, 23.0, 1.0), (math.pi / 2, 0, 0), holes=(arch,), res=2); extrude(arch, .1, bl, .01, (x, 23.15, 1.0), (math.pi / 2, 0, 0)); antefix(1.0, (x, 22.8, 10.1), 0, g)
        if i in (0, 4): banner((x, 22.7, 8.0), 1.7, 5.2, (.36, .015, .015), seed=i)
        else: extrude(star2d(12, .95, .55), .12, g, .04, (x, 22.9, 6.4), (math.pi / 2, 0, 0), res=2)
    for y in (3.0, 8.6, 14.2, 19.8): box((18, .8, .7), (0, y, 12.7), red, .08); box((18, .95, .16), (0, y, 12.3), g, .03)
    for i in range(6): lathe([(0, 0), (6.4 - i * .62, 0), (6.4 - i * .62, .2), (6.3 - i * .62, .26), (0, .26)], (0, 17, .26 * i), bl if i % 2 else dk, 72); torus(6.36 - i * .62, .035, (0, 17, .26 * i + .24), g, a=120, b=8)
    # molten channels either side of the hall
    lava = pbr('Lava004', .28, name='lava'); nt = lava.node_tree; b = nt.nodes['Principled BSDF']; mp = next(x for x in nt.nodes if x.type == 'MAPPING'); im = nt.nodes.new('ShaderNodeTexImage'); im.image = _img(glob.glob(f'{CACHE}/amb/Lava004/*Emission*')[0]); im.projection = 'BOX'; nt.links.new(mp.outputs[0], im.inputs[0]); nt.links.new(im.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 16
    for s in (-1, 1): box((2.1, 30, .1), (s * 10.6, 8, -.02), lava, 0); area((s * 10.6, 8, .4), (s * 10.0, 8, 8), 420, (1, .42, .14), 5)
    # throne: a fan of blades, a winged back and lion arms
    T = (0, 18.4, 1.56); th = []
    th += [box((3.2, 2.2, .5), (0, 0, .25), bl, .08), box((2.8, 1.9, .5), (0, 0, .72), g, .08), box((2.4, 1.6, .35), (0, -.05, 1.12), red, .14, seg=5)]
    th.append(extrude(smoothpoly([(-1.25, 0), (1.25, 0), (1.45, 1.6), (1.15, 2.9), (.55, 3.6), (0, 4.4), (-.55, 3.6), (-1.15, 2.9), (-1.45, 1.6)], 8), .35, g, .08, (0, .9, .8), (math.pi / 2, 0, 0))); th.append(extrude(smoothpoly([(-.95, .3), (.95, .3), (1.1, 1.6), (.82, 2.7), (.3, 3.2), (-.3, 3.2), (-.82, 2.7), (-1.1, 1.6)], 8), .25, red, .1, (0, .72, .9), (math.pi / 2, 0, 0)))
    for i in range(13): a0 = (i - 6) * .235; L = 4.3 - abs(i - 6) * .22; o = extrude([(-.16, 0), (.16, 0), (.24, L * .72), (0, L), (-.24, L * .72)], .1, g if i % 2 == 0 else iron(1), .04, (0, 1.25, 2.5), (math.pi / 2, -a0 * 1.0, 0)); th.append(o)
    for s in (-1, 1): th += [box((.45, 1.7, .9), (s * 1.42, -.05, 1.35), g, .1), sphere(.32, (s * 1.42, -.95, 1.85), g, seg=24)]
    parent(th, T)
    if COURT: [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o in th]   # Glob brings his own
    area((0, 9, 9), (0, 18.4, 3.5), 2600, (1, .78, .5), 1.6); area((0, 22.6, 5), (0, 19, 4), 900, (1, .2, .06), 5)
    for s in (-1, 1):
        put('gothic_statue', (s * 4.6, 12.9, .0), 1.9, -s * .35); 
        for y in (6.0, 10.5): lathe([(.0, 0), (.5, 0), (.5, .12), (.16, .24), (.12, 1.1), (.3, 1.3), (.66, 1.6), (.72, 1.72), (.6, 1.68), (0, 1.5)], (s * 5.2, y, .1), brass(1.2), 36); flame((s * 5.2, y, 1.65), 1.15, 330)
    area((0, -8, 10), (0, 4, 0), 700, (.55, .62, 1), 6)
    if COURT: area((0, -7, 11), (0, .5, 0), 1500, (1, .70, .55), 7)
    if which == 'captured':
        creature('kingglob', (0, 15.6, 1.45), size=4.6); area((0, 6, 7), (0, 15.6, 3.4), 900, (1, .85, .7), 2)
        gg = brass(1); vio = principled('spell', (.4, .1, .9), .4, emit=(.36, .06, 1), emit_s=5)
        for n, x, y, r_ in (('fygar', -5.0, 1.2, .3), ('chunky', -2.5, 4.0, .1), ('bo', 0, 1.2, 0), ('fixie', 2.6, 4.0, -.1), ('fertle', 5.0, 1.2, -.4), ('zappo', -6.4, 6.4, .3), ('yelp', 6.4, 6.4, -.3)):
            creature(n, (x, y, .32), size=1.75, rot=r_); lathe([(0, 0), (1.22, 0), (1.22, .16), (1.12, .22), (0, .22)], (x, y, .08), gg, 48); torus(1.12, .05, (x, y, .36), vio, a=48, b=8)
            for i in range(16): t = 2 * math.pi * i / 16; tube([(x + 1.1 * math.cos(t), y + 1.1 * math.sin(t), .3), (x + 1.12 * math.cos(t), y + 1.12 * math.sin(t), 1.5), (x + .8 * math.cos(t), y + .8 * math.sin(t), 2.45), (x, y, 2.8)], .032, gg, res=3)
            torus(1.12, .05, (x, y, 1.5), gg, a=48, b=8); torus(.16, .04, (x, y, 2.95), gg, (math.pi / 2, 0, 0), 24, 8); point((x, y - 1.6, 1.8), 90, (.8, .7, 1), .4)
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.y < 5: o.visible_glossy = False
    court_camera() if COURT else camera((0, -11.5, 4.2) if P else (0, -10.6, 3.3), (0, 9, 4.8 if P else 3.9), 21.5 if P else 28)
    finish(out, (.16, .03, .02), 14, 60, .45, 0, .34, thresh=1.6, sat=1.05, lift=(.965, .96, .985))
