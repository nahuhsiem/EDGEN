import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 女夷：击鼓，唱歌，调和天地之气，百谷、鸟兽、草木就跟着长起来（三颗星）
A = lady(k, arms='out', face_up=6)
hx, hy = A['hand']
dx, dy = hx + 60, hy + 20
k.loop(arc(dx, dy, 44, 18, 0, 360, 10)[:-1], w=5)                         # the drum
k.stroke([(dx - 44, dy), (dx - 40, dy + 50), (dx + 40, dy + 50), (dx + 44, dy)], w=5, a=.1, b=.1)
for r in (70, 96):
    k.stroke(arc(dx, dy - 20, r, r * .6, 200, 340, 6), w=3.5, a=.3, b=.3, op=.55)
for gx in (680, 760, 840):                                                 # things growing
    k.stroke([(gx, 900), (gx + 6, 800), (gx - 4, 700)], w=4.5, a=.1, b=.4)
    leaf(k, gx + 4, 820, 1.0, -40)
    leaf(k, gx, 760, 1.0, -140)
for x, y in ((220, 160), (300, 100), (800, 120)):
    k.star(x, y, 14)
fit(k)
out(k, 'ny')
