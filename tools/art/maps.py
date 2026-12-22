"""maps.py — the three region boards seen from above: a winding road with a
podium for each champion and a gate for the henchman.
   blender -b --python maps.py -- <land|sea|sky> <p|l> [scale%] [spp]
Also writes the projected podium positions to out/maps/<name>_<asp>.json"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
a = sys.argv[sys.argv.index('--') + 1:]; which, asp = a[0], a[1]; pc = int(a[2]) if len(a) > 2 else 100; spp = int(a[3]) if len(a) > 3 else 28
P = asp == 'p'; W, H = (1080, 1920) if P else (1920, 1080)
s = reset(W, H, spp, look='AgX - High Contrast', exposure=.2); s.render.resolution_percentage = pc; s.cycles.adaptive_threshold = .05; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 8
# eight podiums, then the boss platform (board units; portrait is x∈±4.6, y∈±9)
NP = [(-2.5, -5.6), (.9, -6.0), (2.7, -3.7), (-.2, -2.7), (-2.8, -.9), (.2, .3), (2.8, 1.7), (-.6, 2.9)]; BP = (.2, 6.2)
NL = [(-8.6, -2.3), (-6.0, -3.5), (-3.3, -2.6), (-5.0, -.1), (-2.2, 1.3), (.5, .0), (2.6, -2.2), (5.0, -.9)]; BL = (7.9, 2.2)
N, B = (NP, BP) if P else (NL, BL); X, Y = (6.2, 11.5) if P else (12.5, 7.5)
def spline(pts, n=14):
    out = []; q = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = map(Vector, q[i - 1:i + 3])
        for t in [k / n for k in range(n)]: out.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    return out + [Vector(pts[-1])]
start = (N[0][0] - (1.6 if P else 2.2), N[0][1] - (2.6 if P else .8)); road = spline([start] + N + [B])
def droad(x, y): return min(math.hypot(x - p.x, y - p.y) for p in road)
def dnode(x, y): return min(math.hypot(x - p[0], y - p[1]) for p in N + [B])
def near(x, y, m=.75): return droad(x, y) < m or dnode(x, y) < 1.15 or math.hypot(x - B[0], y - B[1]) < 2.2

def podium(x, y, z, mat, trim):
    lathe([(0, 0), (1.02, 0), (1.02, .12), (.96, .17), (.86, .18), (.86, .32), (.80, .38), (0, .38)], (x, y, z - .08), mat, 48); torus(.86, .045, (x, y, z + .12), trim, a=64, b=8); torus(.62, .022, (x, y, z + .30), trim, a=64, b=6); extrude(star2d(8, .46, .25), .02, trim, .008, (x, y, z + .305), res=1)
def bossplat(x, y, z, mat, trim, r=1.75):
    for i, (q, h) in enumerate(((1.0, .22), (.88, .22), (.76, .2))): lathe([(0, 0), (r * q, 0), (r * q, h * .7), (r * q - .05, h), (0, h)], (x, y, z - .05 + .2 * i), mat, 64); torus(r * q - .02, .035, (x, y, z + .13 + .2 * i), trim, a=80, b=8)
def roadstones(mat, z=lambda x, y: 0, w=.62, seed=2):
    rd = random.Random(seed); L = 0; last = None
    for i in range(1, len(road)):
        d = (road[i] - road[i - 1]); L += d.length
        if L < .30: continue
        L = 0; p = road[i]; d.normalize(); n_ = Vector((-d.y, d.x))
        if dnode(p.x, p.y) < .95: continue
        k = rd.choice((2, 2, 3)); ww = w * 2 / k
        for j in range(k):
            c = p + n_ * (-w + ww * (j + .5) + rd.uniform(-.04, .04)); box((ww * rd.uniform(.82, .92), .27 * rd.uniform(.85, 1.02), .16), (c.x, c.y, z(c.x, c.y) + rd.uniform(-.02, .02)), mat, .05, (rd.uniform(-.05, .05), rd.uniform(-.05, .05), math.atan2(n_.y, n_.x) + rd.uniform(-.08, .08)))
def lamp(x, y, z=0, m=None, t=None): shrine_post((x, y, z), 1.0, m, t, s=.5, energy=60)

if which == 'land':
    world_hdri('kloofendal_48d_partly_cloudy_puresky', .6, rot=1.2, cam_strength=.8); sun((.55, .5, -.75), 5.2, (1, .86, .62), .02)
    riv = lambda x: (4.55 + .5 * math.sin(x * .9)) if P else (4.4 + .5 * math.sin(x * .55))
    hf = lambda x, y: fbm(x, y, .30) * .55 * min(1, max(0, droad(x, y) - .7) / 1.5) - .9 * math.exp(-((y - riv(x)) / .62) ** 2) + (.9 * max(0, abs(x) - X * .82) if abs(x) > X * .82 else 0) * .5
    grid_terrain((44, 44), 260, lambda x, y: hf(x, y) - .06, pbr('forest_floor', .45, tint=(.50, .66, .34), sat=.9, moss=.86, moss_col=(.045, .10, .018), name='ground'))
    wt = principled('river', (.02, .13, .13), .03, trans=.35, ior=1.33, bump=(1.6, .5)); o = mesh('w', [(-30, -30, -.42), (30, -30, -.42), (30, 30, -.42), (-30, 30, -.42)], [(0, 1, 2, 3)], wt)
    st = stone(.7, .28); pt = stone(1.0, .1); roadstones(stone(.9, .12), lambda x, y: max(hf(x, y), -.02) + .03); [podium(*p, max(0, hf(*p)), st, brass(1)) for p in N]; bossplat(*B, .05, st, brass(1))
    mb = pbr('mossy_brick', .5, tint=(.95, .9, .8), moss=.3, ao=.6, name='mb'); split_gate(1.5, 3.8, (B[0], B[1] + 1.95, .05), mb, stone(.8, .4), W=1.5, depth=.95, orn=True)
    ang = [p for p in road if abs(p.y - riv(p.x)) < .95]
    for p in ang[::2]: box((1.55, .24, .14), (p.x, p.y, .10), teak(.8), .03)
    stupa(.62, (3.7 if P else 10.6, 4.9 if P else -3.4, .1), st); meru(3, .95, (-3.8 if P else -10.4, 6.0 if P else 3.6, .1)); 
    R = random.Random(3); av = lambda x, y: near(x, y) or abs(y - riv(x)) < .85
    c = 0
    while c < (34 if P else 46):
        x, y = R.uniform(-X, X), R.uniform(-Y, Y + 3)
        if near(x, y, 1.35) or near(x, y + 1.3, 1.0) or near(x, y + .7, 1.0) or abs(y - riv(x)) < 1 or any(math.hypot(x - q[0], y - q[1]) < 1.6 for q in ((3.7, 4.9), (-3.8, 6.0), (10.6, -3.4), (-10.4, 3.6))): continue
        k = R.random(); c += 1
        if k < .30: palm((x, y, hf(x, y)), R.uniform(1.7, 2.5), (R.uniform(-.7, .7), R.uniform(-.7, .3)), c, L=1.0, n=13)
        elif k < .75: put('tree_small_02', (x, y, hf(x, y) - .05), R.uniform(.34, .52), R.random() * 6)
        else: put(R.choice(('island_tree_01', 'island_tree_02')), (x, y, hf(x, y) - .05), R.uniform(.34, .5), R.random() * 6)
    scatter(['fern_02', 'calathea_orbifolia_01'], (-X, X, -Y, Y + 2), 210, 1, (.7, 1.5), hf, av); scatter(['rock_moss_set_01', 'rock_moss_set_02'], (-X, X, -Y, Y + 2), 46, 4, (.14, .36), lambda x, y: hf(x, y) - .1, av); scatter(['grass_medium_01'], (-X, X, -Y, Y), 330, 5, (.9, 1.9), hf, av); scatter(['rock_moss_set_02'], (-X, X, riv(0) - .9, riv(0) + .9), 26, 6, (.16, .34), lambda x, y: -.55, lambda x, y: near(x, y, .8))
    for i in (1, 3, 4, 6): lamp(N[i][0] + 1.05 * (1 if i % 2 else -1), N[i][1] + .75, max(0, hf(*N[i])))
    fogc, fogr = (.62, .74, .52), (24, 60, .35)
elif which == 'sea':
    world_color((.018, .15, .20), 1.0); sun((.35, .4, -.9), 5.4, (.60, .96, 1), .04); area((-6, -8, 14), (0, 0, 0), 1500, (.5, .95, 1), 9)
    gm = bpy.data.materials.new('caustic'); gm.use_nodes = True; nt = gm.node_tree; n = nt.nodes; l = nt.links; n.clear(); tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .7; mx = n.new('ShaderNodeMix'); mx.data_type = 'VECTOR'; mx.inputs[0].default_value = .35; vo = n.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = .8; l.new(tc.outputs['Object'], no.inputs[0]); l.new(tc.outputs['Object'], mx.inputs[4]); l.new(no.outputs['Color'], mx.inputs[5]); l.new(mx.outputs[1], vo.inputs['Vector']); mr = n.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = .22; mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = .34; l.new(vo.outputs[0], mr.inputs[0]); tr = n.new('ShaderNodeBsdfTransparent'); l.new(mr.outputs[0], tr.inputs[0]); o_ = n.new('ShaderNodeOutputMaterial'); l.new(tr.outputs[0], o_.inputs[0]); g_ = mesh('gobo', [(-40, -40, 9), (40, -40, 9), (40, 40, 9), (-40, 40, 9)], [(0, 1, 2, 3)], gm); g_.visible_camera = g_.visible_diffuse = g_.visible_glossy = False
    hf = lambda x, y: fbm(x, y, .28) * .7 * min(1, max(0, droad(x, y) - .7) / 1.6) + .35 * max(0, abs(x) - X * .84)
    grid_terrain((44, 44), 240, lambda x, y: hf(x, y) - .06, pbr('aerial_beach_01', .22, tint=(.92, .95, .82), name='sand')); cs = pbr('coral_fort_wall_01', .6, tint=(.72, .86, .78), moss=.1, moss_col=(.05, .16, .10), ao=.6, name='cs'); t2 = pbr('coast_sand_01', .8, tint=(.70, .82, .74), ao=.7, name='st')
    roadstones(t2, lambda x, y: hf(x, y) + .03); [podium(*p, max(0, hf(*p)), cs, gold(1)) for p in N]; bossplat(*B, .05, cs, gold(1))
    for i in range(7): t = math.pi * (i + .5) / 7; h = (3.0, 2.8, 1.4, 3.2, 3.0, 1.9, 2.8)[i]; pillar(h, .17, (B[0] + 2.0 * math.cos(t), B[1] + .1 + 1.7 * math.sin(t), .05), cs, t2)
    put('gothic_statue', (B[0], B[1] + 2.5, .1), 1.7, 0); pl = pillar(2.6, .17, (0, 0, 0), cs, t2); pl.location = ((3.4, -1.2, .25) if P else (9.6, -3.4, .25)); pl.rotation_euler = (0, math.pi / 2 - .05, .9)
    cols = [((.75, .10, .08), 'c1'), ((.88, .32, .06), 'c2'), ((.55, .08, .32), 'c3'), ((.80, .55, .12), 'c4'), ((.10, .42, .44), 'c5'), ((.30, .12, .48), 'c6')]; rd = random.Random(5)
    def branch(p, d, r, lv, mat, acc):
        q = p + d * r * 7; acc.append(([p, (p + q) / 2, q], r, mat))
        if lv: [branch(q, (d + Vector([rd.uniform(-.8, .8) for _ in range(3)]) + Vector((0, 0, .25))).normalized(), r * .74, lv - 1, mat, acc) for _ in range(rd.choice((2, 3)))]
    c = 0
    while c < (92 if P else 130):
        x, y = rd.uniform(-X, X), rd.uniform(-Y, Y + 2)
        if near(x, y, .95): continue
        c += 1; cc, nm = rd.choice(cols); m = principled(nm, cc, .5, sss=.3, bump=(30, .5)); k = rd.random(); z = hf(x, y) - .08
        if k < .5: ac = []; [branch(Vector((x + rd.uniform(-.1, .1), y + rd.uniform(-.1, .1), z)), Vector((rd.uniform(-.5, .5), rd.uniform(-.5, .5), 1)).normalized(), rd.uniform(.045, .075), 3, m, ac) for _ in range(3)]; [tube(pt, r_, m, res=2, radii=[1.1, 1, .85]) for pt, r_, m in ac]
        elif k < .72: o = sphere(rd.uniform(.22, .5), (x, y, z + .05), m, (1, 1, .7), 32); displace(o, .06, .08, sub=1, kind='STUCCI')
        elif k < .88: [lathe([(r_ * .7, 0), (r_ * .9, h_ * .6), (r_ * 1.1, h_), (r_ * .8, h_ + .02), (r_ * .7, h_ * .7), (0, h_ * .6)], (x + rd.uniform(-.25, .25), y + rd.uniform(-.25, .25), z), m, 14, (rd.uniform(-.25, .25), rd.uniform(-.25, .25), 0)) for h_, r_ in [(rd.uniform(.2, .6), rd.uniform(.05, .09)) for _ in range(6)]]
        else: 
            for _ in range(5):
                h_ = rd.uniform(.8, 1.9); v = []; f = []; p0 = rd.random() * 6
                for q in range(13): t = q / 12; w = .07 * math.sin(math.pi * min(1, t * .9 + .1)) + .01; u = .22 * math.sin(t * 4 + p0) * t; v += [(u - w, .1 * math.cos(t * 5 + p0) * t, h_ * t), (u + w, .1 * math.cos(t * 5 + p0 + .4) * t, h_ * t)]; f += [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2)] if q < 12 else []
                o = mesh('kelp', v, f, leafmat('kelp', (.03, .15, .06), (.20, .32, .05)), True); o.location = (x + rd.uniform(-.3, .3), y + rd.uniform(-.3, .3), z); o.rotation_euler = (0, 0, rd.random() * 6)
    scatter(['rock_moss_set_01', 'rock_moss_set_02'], (-X, X, -Y, Y + 2), 56, 4, (.2, .5), lambda x, y: hf(x, y) - .15, lambda x, y: near(x, y, .95))
    for i in (1, 3, 4, 6): lamp(N[i][0] + 1.05 * (1 if i % 2 else -1), N[i][1] + .75, max(0, hf(*N[i])), cs, t2)
    put('treasure_chest', (N[3][0] + 1.9, N[3][1] - .2 if P else N[3][1] + 1.0, .05), .75, -.5, center=True)
    for i in range(90): sphere(rd.uniform(.012, .045), (rd.uniform(-X, X), rd.uniform(-Y, Y), rd.uniform(.3, 5)), principled('bubble', (.8, 1, 1), .02, trans=1, ior=1.1), seg=8)
    fogc, fogr = (.015, .20, .27), (16, 46, .55)
else:
    world_hdri('table_mountain_2_puresky', .85, rot=3.72, cam_strength=.6, sat=1.1); sun((-.5, .45, -.7), 5.6, (1, .84, .64), .03)
    st = pbr('marble_rock_01', .8, tint=(.72, .78, .92), ao=.6, name='st'); tm = pbr('castle_wall_slates', .8, tint=(.66, .72, .86), ao=.6, name='tm')
    zz = lambda i: .0 + (i + 1) * .16; hts = [zz(i) for i in range(8)] + [1.7]
    def isle(x, y, z, r, h, seed):
        v = []; f = []; n = 48; m = 12
        for k in range(m + 1):
            t = k / m; rr = r * (1 - t ** 1.6) + .01
            for i in range(n): a0 = 2 * math.pi * i / n; q = 1 + .30 * fbm(math.cos(a0) * 1.8 + seed, math.sin(a0) * 1.8, 1, 4, t * 3 + seed) * (1 if k else .6); v.append((rr * q * math.cos(a0), rr * q * math.sin(a0), -h * t))
        for k in range(m):
            for i in range(n): j = (i + 1) % n; f.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
        f.append(tuple(range(n))); o = mesh('isle', v, f, pbr('cliff_side', .5, tint=(.74, .74, .84), moss=.95, moss_col=(.06, .13, .03), ao=.5, sat=.55, name='islerock'), True); o.location = (x, y, z); displace(o, .16, .4, sub=1)
        for j in range(5): a0 = seed * 1.7 + j * 1.26; put('grass_medium_01', (x + r * .74 * math.cos(a0), y + r * .74 * math.sin(a0), z + .03), 1.6, j, j)
    for i, p in enumerate(N): isle(*p, hts[i] - .02, 1.42, 1.9, i + 1); podium(*p, hts[i], st, gold(1)); a0 = 2.2 + i * .9; put('rock_moss_set_02', (p[0] + 1.15 * math.cos(a0), p[1] + 1.15 * math.sin(a0), hts[i] - .05), .26, i, i)
    isle(*B, hts[8] - .02, 2.9, 3.4, 11); bossplat(*B, hts[8], st, gold(1), 1.6); meru(5, .95, (B[0] + (-1.5 if P else -.3), B[1] + (1.35 if P else 2.0), hts[8]))
    seq = [(*p, h) for p, h in zip(N + [B], hts)]
    for i in range(8):      # rope bridges
        a_, b_ = Vector(seq[i]), Vector(seq[i + 1]); d = b_ - a_; L = math.hypot(d.x, d.y); u = d / L; r1 = 1.05; r2 = 1.05 if i < 7 else 1.9; n_ = Vector((-u.y, u.x, 0)); A_ = a_ + u * r1; B_ = b_ - u * r2; m = max(3, int((B_ - A_).length / .19))
        sag = lambda t: -.22 * math.sin(math.pi * t)
        for k in range(m + 1): t = k / m; c = A_.lerp(B_, t); box((.66, .14, .05), (c.x, c.y, c.z + .06 + sag(t)), teak(.8), .015, (0, 0, math.atan2(n_.y, n_.x)))
        for sd in (-1, 1): tube([tuple(A_.lerp(B_, t) + n_ * sd * .36 + Vector((0, 0, .38 + sag(t)))) for t in [k / 6 for k in range(7)]], .025, pbr('hessian_230', 2.2, tint=(1, .8, .5), name='rope')); [box((.06, .06, .5), tuple(q + n_ * sd * .36 + Vector((0, 0, .2))), darkwood(), .01) for q in (A_, B_)]
    cm = principled('cloud', (.80, .84, .94), 1.0, sss=.4); rd = random.Random(8)
    for i in range(210 if P else 260): r = rd.uniform(.9, 2.6); o = sphere(r, (rd.uniform(-X * 2, X * 2), rd.uniform(-Y * 1.4, Y * 2.2), -4.6 + rd.uniform(-1.2, .8) - r * .3), cm, (1.4, 1.1, .62), 24); displace(o, r * .42, r * .42, sub=1)
    for i in (1, 3, 4, 6): lamp(N[i][0] + .95 * (1 if i % 2 else -1), N[i][1] + .55, hts[i], st, gold(1))
    for i in range(9): isle(rd.choice((-1, 1)) * rd.uniform(X * .86, X * 1.15), rd.uniform(-Y, Y), rd.uniform(-2, .6), rd.uniform(.4, .8), 1.2, 20 + i)
    fogc, fogr = (.62, .72, .88), (20, 60, .40)

cam = camera((0, -13.2, 21.5) if P else (0, -10.5, 13.2), (0, -.55, 0) if P else (0, -.15, 0), 27.5 if P else 28)
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
hh = hts if which == 'sky' else [.0] * 9; pj = []
for i, p in enumerate(N + [B]):
    z = hh[i] + (.32 if i < 8 else .62); c = w2c(s, cam, Vector((*p, z))); e = w2c(s, cam, Vector((p[0] + 1, p[1], z))); pj.append(dict(x=round(c.x * 100, 2), y=round((1 - c.y) * 100, 2), r=round((e.x - c.x) * 100, 2)))
os.makedirs(f'{OUT}/maps', exist_ok=True); json.dump(pj, open(f'{OUT}/maps/{which}_{asp}.json', 'w'))
finish(f'{OUT}/plates/map-{which}_{asp}.png', fogc, *fogr, 0, .28, sat=1.12, lift=(.97, .98, .985), gain=(1.02, 1.01, .98))
