"""ui.py — frames, buttons, plates and the logo, carved from the house materials.
Rendered orthographic, straight on, so they can be used as 9-slice border images.
   blender -b --python ui.py -- <name …>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from icons import *
from icons import _star
ARGS = sys.argv[sys.argv.index('--') + 1:]
def paper(sc=.35): return pbr('Paper006', sc, tint=(1.0, .90, .72), sat=.7, val=2.3, ao=.35, rough=1.0, name='lontar')
def lint(x, y, r=.07, z=.1): lathe([(0, 0), (r, 0), (r * .95, r * .35), (r * .5, r * .7), (0, r * .8)], (x, y, z), gold(1), 20)
def rr(w, h, r, d, m, b=.03, z=0.0, holes=()): return extrude(roundrect(w, h, r), d, m, b, (0, 0, z), holes=holes, res=3)
def carved(w, h, r, t, m, trim, z=0.0, bead=None):
    """moulded rail: outer band, gold inlay, inner lip"""
    rr(w, h, r, .30, m, .06, z, (roundrect(w - 2 * t, h - 2 * t, max(.02, r - t * .7)),))
    q = t * .52; tube([(x, y, z + .20) for x, y in roundrect(w - 2 * q, h - 2 * q, max(.03, r - q * .7), 5)], t * .11, trim, cyclic=True, kind='POLY', res=4)
    q = t * 1.0; tube([(x, y, z + .13) for x, y in roundrect(w - 2 * q, h - 2 * q, max(.03, r - q * .7), 5)], t * .13, trim, cyclic=True, kind='POLY', res=4)
def cornerpiece(sx, sy, w, h, s, m, z=.24):
    ol = smoothpoly([(-.10, -.10), (1.30, -.10), (1.55, .10), (1.30, .30), (1.02, .22), (.95, .48), (.62, .46), (.46, .62), (.48, .95), (.22, 1.02), (.30, 1.30), (.10, 1.55), (-.10, 1.30)], 5); ol = [(-sx * x * s, -sy * y * s) for x, y in ol]; ol = ol if sx * sy > 0 else ol[::-1]
    extrude(ol, .10, m, .035, (sx * w / 2, sy * h / 2, z), res=3); lathe([(0, 0), (.17 * s, 0), (.15 * s, .06), (0, .10)], (sx * (w / 2 - .30 * s), sy * (h / 2 - .30 * s), z + .06), red(), 24)
U_ = {}
def ui(w, h, ppu=100):
    def d(f): U_[f.__name__.rstrip('_').replace('_', '-')] = (f, w, h, ppu); return f
    return d
# panels: 4×4 units, corners 1.2 units → slice 30%
@ui(4, 4, 120)
def panel_paper():       # palm-leaf manuscript in a teak and brass frame
    rr(3.80, 3.80, .22, .06, paper(), .02, -.06); w = teak(.55); carved(3.92, 3.92, .30, .26, w, gold(1)); [cornerpiece(a, b, 3.92, 3.92, .46, gold(1)) for a in (-1, 1) for b in (-1, 1)]
@ui(4, 4, 120)
def panel_dark():        # lacquered board
    rr(3.80, 3.80, .22, .06, pbr('rosewood_veneer1', .4, tint=(.20, .24, .25), sat=.35, rough=.7, coat=.3, name='board'), .02, -.06); carved(3.92, 3.92, .28, .20, darkwood(.6), brass(1)); [cornerpiece(a, b, 3.92, 3.92, .34, brass(1)) for a in (-1, 1) for b in (-1, 1)]
@ui(4, 4, 90)
def card():              # small tile: teak lip, dark well
    rr(3.7, 3.7, .40, .05, pbr('rosewood_veneer1', .4, tint=(.26, .29, .30), sat=.35, rough=.8, name='board2'), .02, -.10); carved(3.92, 3.92, .52, .26, teak(.6), brass(1))
@ui(4, 4, 90)
def card_on():           # chosen tile: gold lip, vermilion well
    rr(3.7, 3.7, .40, .05, pbr('velour_velvet', .5, tint=(.75, .06, .05), sat=0, val=1.2, name='well'), .02, -.10); carved(3.92, 3.92, .52, .30, gold(.8), red())
@ui(4, 4, 90)
def card_paper(): rr(3.7, 3.7, .40, .05, paper(), .02, -.10); carved(3.92, 3.92, .52, .22, teak(.6), brass(1))
def _btn(face, rim, down=False):
    W, H = 6, 2; dz = -.10 if down else 0; rr(W - .10, H - .10, .62, .22, rim, .07, -.02); rr(W - .40, H - .40, .52, .10, ink(), .02, .12); rr(W - .50, H - .50, .46, .20, face, .13, .16 + dz)
    q = .52; tube([(x, y, .40 + dz) for x, y in roundrect(W - .92, H - .92, .32, 6)], .018, gold(1), cyclic=True, kind='POLY', res=3)
    for s in (-1, 1): E(smoothpoly([(0, 0), (.16, .15), (.34, 0), (.16, -.15)], 5), .08, gold(1), .025, (s * (W / 2 - .28) - .17, 0, .17))
def laq(c, n): return principled('btn_' + n, c, .42, coat=.22, bump=(5, .07))
@ui(6, 2, 100)
def btn_red(): _btn(laq((.50, .018, .010), 'red'), gold(.8))
@ui(6, 2, 100)
def btn_red_down(): _btn(laq((.32, .010, .006), 'redd'), brass(1), True)
@ui(6, 2, 100)
def btn_teal(): _btn(laq((.012, .11, .115), 'teal'), brass(1))
@ui(6, 2, 100)
def btn_teal_down(): _btn(laq((.006, .065, .07), 'teald'), brass(1), True)
@ui(6, 2, 100)
def btn_gold(): _btn(pbr('Metal048A', .6, tint=(1.0, .66, .22), rough=1.5, nstr=.3, name='gface'), darkwood(.8))
@ui(6, 2, 100)
def btn_gold_down(): _btn(pbr('Metal048A', .6, tint=(.62, .38, .12), rough=1.6, nstr=.3, name='gfaced'), darkwood(.8), True)
@ui(2, 2, 110)
def btn_round():
    lathe([(0, 0), (.97, 0), (.97, .14), (.90, .22), (.78, .22), (.75, .12), (0, .12)], (0, 0, 0), gold(.8), 96); lathe([(0, 0), (.74, 0), (.72, .10), (.50, .15), (0, .16)], (0, 0, .12), laq((.012, .11, .115), 'teal'), 96)
@ui(2, 2, 180)
def ring_gold():         # portrait medallion — open centre
    lathe([(.76, 0), (1.0 * .93, 0), (.94, .10), (.90, .17), (.86, .13), (.82, .18), (.78, .16), (.76, .06), (.76, 0)], (0, 0, 0), gold(.8), 128); [lint(*polar(.86, 2 * pi * i / 32), .020, .15) for i in range(32)]
    for i in range(4): a = i * pi / 2 + pi / 4; E(smoothpoly([(0, .10), (.10, 0), (0, -.10), (-.10, 0)], 5), .06, red(), .025, (*polar(.87, a), .20), a)
@ui(2, 2, 180)
def ring_iron(): lathe([(.76, 0), (.93, 0), (.94, .10), (.90, .17), (.86, .13), (.82, .18), (.78, .16), (.76, .06), (.76, 0)], (0, 0, 0), iron(.8), 128)
@ui(2, 2, 200)
def ring_king():
    lathe([(.68, 0), (.84, 0), (.85, .12), (.80, .2), (.74, .15), (.70, .2), (.68, .08), (.68, 0)], (0, 0, 0), gold(.8), 128); [E([(-.07, 0), (.07, 0), (0, .17)], .06, (gold(.8), red())[i % 2], .02, (*polar(.80, 2 * pi * i / 20), .04), 2 * pi * i / 20 - pi / 2) for i in range(20)]
@ui(8, 2, 100)
def ribbon():            # title plate: brass scroll with an ink field, stretchable centre
    ol = smoothpoly([(-3.75, 0), (-3.45, .32), (-3.10, .40), (-2.95, .74), (-2.3, .80), (2.3, .80), (2.95, .74), (3.10, .40), (3.45, .32), (3.75, 0), (3.45, -.32), (3.10, -.40), (2.95, -.74), (2.3, -.80), (-2.3, -.80), (-2.95, -.74), (-3.10, -.40), (-3.45, -.32)][::-1], 6); extrude(ol, .16, gold(.7), .06, res=3); extrude([(x * .955, y * .84) for x, y in ol], .06, laq((.36, .012, .008), 'rib'), .02, (0, 0, .13), res=2)
    for s in (-1, 1): E(star2d(4, .17, .07), .06, gold(1), .02, (s * 3.22, 0, .18)); lint(s * 3.55, 0, .05, .16)
@ui(8, 1, 100)
def bar():               # gauge trough
    rr(7.9, .90, .42, .16, brass(.8), .06, 0, (roundrect(7.46, .50, .24),)); rr(7.6, .62, .30, .04, ink(), .01, -.08); [lint(s * 3.82, 0, .055, .12) for s in (-1, 1)]
@ui(2, 2, 200)
def pod():               # stone & gold podium disc, tilted for the map
    pass
del U_['pod']
@ui(6, .8, 120)
def divider():
    g = gold(.8); tube([(-2.9, 0, 0), (-.5, 0, 0)], .022, g, kind='POLY', radii=[.3, 1.3]); tube([(2.9, 0, 0), (.5, 0, 0)], .022, g, kind='POLY', radii=[.3, 1.3]); E(star2d(8, .24, .13), .08, g, .02); lint(0, 0, .08, .05); [E(smoothpoly([(0, 0), (.14, .09), (.34, 0), (.14, -.09)], 5), .05, red(), .02, (s * .47 - .17, 0, 0)) for s in (-1, 1)]; [lint(s * .80, 0, .04, 0) for s in (-1, 1)]
@ui(9.2, 5.0, 150)
def logo():
    g = pbr('Metal048A', .5, tint=(1.0, .70, .26), rough=2.0, nstr=.35, name='logogold'); dk = principled('logodark', (.045, .008, .007), .55)
    def word(t, sz, y, d=.34, sp=1.0):
        text3d(t, 'Rakkas-Regular.ttf', sz, .10, dk, .105 * sz / 2.2, (0, y - .04, -.10), space=sp, res=5); text3d(t, 'Rakkas-Regular.ttf', sz, d, g, .045 * sz / 2.2, (0, y, .10), space=sp, res=4); text3d(t, 'Rakkas-Regular.ttf', sz, .10, laq((.55, .018, .010), 'lred'), -.055 * sz / 2.2 if False else .0, (0, y, .10 + d / 2 + .05), space=sp) if False else None
    word('Battle', 2.75, 1.05); word('Realm', 2.75, -1.35)
    # "of the" on a lacquer tongue between the lines
    ol = smoothpoly([(-1.35, 0), (-1.05, .26), (1.05, .26), (1.35, 0), (1.05, -.26), (-1.05, -.26)][::-1], 6); extrude(ol, .12, gold(.8), .05, (0, -.10, .45)); extrude([(x * .93, y * .80) for x, y in ol], .10, laq((.45, .015, .010), 'rib'), .02, (0, -.10, .52)); text3d('of the', 'Rakkas-Regular.ttf', .50, .06, ivory(), .008, (0, -.07, .62), space=1.05)
    for s in (-1, 1): tube([(s * 1.5, -.10, .3), (s * 2.6, -.10, .3), (s * 3.3, -.02, .3), (s * 3.55, .16, .3), (s * 3.35, .30, .3), (s * 3.2, .16, .3)], .05, g, radii=[.4, 1, 1, 1, .8, .5])
PV = float(os.environ.get('PV', 1))
@ui(4, 4, 256)
def appicon():           # home-screen icon: the stolen crown on vermilion
    box((4.2, 4.2, .1), (0, 0, -.5), laq((.36, .010, .008), 'app'), 0); [box((.09, 6, .04), (0, 0, -.42), gold(.8), .01, (0, 0, math.pi * i / 12)) for i in range(12)]
    lathe([(0, 0), (1.62, 0), (1.62, .1), (0, .1)], (0, 0, -.42), laq((.012, .06, .07), 'appt'), 96); lathe([(1.52, 0), (1.80, 0), (1.80, .2), (1.70, .3), (1.60, .24), (1.52, .1), (1.52, 0)], (0, 0, -.4), gold(.8), 128)
    b = set(bpy.data.objects); I['crown'](); n = [o for o in bpy.data.objects if o not in b and o.parent is None]; parent(n, (0, -.02, 1.0), (.18, 0, 0), 1.08)
def setup_ui(w, h, ppu, spp=40):
    ppu *= PV; spp = spp if PV == 1 else 12
    s = reset(int(w * ppu), int(h * ppu), spp, True, threads=int(os.environ.get('T', 1)), exposure=-.15); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; world_hdri('studio_small_08', .55, rot=.8); return s
def lights(k=1.0):
    area((-4 * k, 6 * k, 6 * k), (0, 0, 0), 520 * k * k, (1, .93, .84), 3 * k); area((5 * k, -3 * k, 6 * k), (0, 0, 0), 90 * k * k, (.75, .86, 1), 4 * k); area((-1 * k, 4.7 * k, 14 * k), (0, 4.6 * k, 0), 330 * k * k, (1, .97, .92), 10 * k); [area((sx * 11 * k, sy * 7 * k, 5 * k), (0, 0, 0), 260 * k * k, (1, .95, .88), 7 * k) for sx in (-1, 1) for sy in (-1, 1)]
if __name__ == '__main__':
    for n in (ARGS if ARGS != ['all'] else list(U_)):
        f, w, h, ppu = U_[n]; s = setup_ui(w, h, ppu); f(); lights(max(1, w / 4)); cam = camera((0, 0, 20), (0, 0, 0), ortho=h); cam.rotation_euler = (0, 0, 0)
        for o in s.objects:
            if o.type == 'LIGHT': o.visible_camera = False
        render(f'{OUT}/ui/{n}.png')
