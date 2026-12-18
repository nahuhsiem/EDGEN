import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 织女：银河边的星，一天里移动七次；天上一位织布的人（七颗星沿着她织的线）
A = lady(k, arms='out', face_up=6)
hx, hy = A['hand']
k.stroke([(hx + 4, hy - 8), (hx + 40, hy - 30), (hx + 54, hy - 26), (hx + 30, hy - 4), (hx + 4, hy - 8)], w=4.5, a=.1, b=.1)   # the shuttle
pts = [(hx + 40, hy - 20), (hx + 120, hy - 120), (hx + 100, hy - 260), (hx + 10, hy - 360), (hx - 160, hy - 380), (hx - 330, hy - 330)]
for dy, op in ((0, .8), (14, .5), (-14, .5)):
    k.stroke([(x, y + dy) for x, y in pts], w=2.6, a=.1, b=.3, op=op)
P = smooth(pts)
for j in range(7):
    x, y = P[int((j + 0.5) / 7 * (len(P) - 1))]
    k.star(x, y, 13)
fit(k)
out(k, 'zn')
