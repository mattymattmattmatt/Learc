"""creatures.py — the 28 champions and villains, lit and rendered as cut-outs.
   blender -b --python creatures.py -- <size> <name> [name…]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
a = sys.argv[sys.argv.index('--') + 1:]; px = int(a[0])
TURN = dict(fygar=.62, chomper=.7, roger=.6, rodgerdodger=.55, skyjumper=.75, stinger=.35, flick=.15, whipper=.2, gus=.45, clubbo=.2, kingglob=.12, minyar=.3, demonder=.3, zappo=.15, sixter=.12, snapper=.12, fixie=.2, yellogen=.75, chunky=.1, waterwolf=.35, creeper=.2)
RIM = dict(land=(1.0, .82, .5), sea=(.45, .85, 1.0), sky=(.75, .8, 1.0), king=(1.0, .45, .3))
HAB = dict(peetaheater='sea', snapper='sea', swack='sea', zappo='sea', yelp='sea', sixter='sea', chocker='sea', gus='sea', bo='sky', rodgerdodger='sky', yellogen='sky', whipper='sky', diver='sky', stinger='sky', flick='sky', creeper='sky', kingglob='king', minyar='king', demonder='king', clubbo='king')
for n in a[1:]:
    s = reset(px, px, 48, True, threads=1, exposure=.1)
    world_hdri('studio_small_08', .55, rot=1.2)
    o = creature(n, size=2.0, rot=TURN.get(n, .4))
    c = Vector((0, 0, .9)); rim = RIM[HAB.get(n, 'land')]
    area(c + Vector((-2.2, -3.0, 2.6)), c, 230, (1, .93, .83), 1.6)          # key
    area(c + Vector((3.4, -1.6, .6)), c, 55, (.7, .82, 1), 3)                 # fill
    area(c + Vector((2.0, 2.6, 2.2)), c, 420, rim, 1.2)                       # rim right
    area(c + Vector((-2.6, 2.2, 1.6)), c, 260, rim, 1.2)                      # rim left
    cam = camera((0, -9, 1.7), (0, 0, .85), lens=75); fit_camera(o, cam)
    render(f'{OUT}/creatures/{n}.png')
