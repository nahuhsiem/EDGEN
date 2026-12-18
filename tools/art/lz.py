import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 嫘祖：第一个养蚕、抽丝、织成衣裳的人
A = lady(k, arms='out', face_up=-4)
hx, hy = A['hand']
k.stroke([(hx, hy), (hx + 80, hy + 120), (hx + 110, hy + 260), (hx + 120, hy + 400)], w=2.4, a=.1, b=.1, op=.8)   # a silk thread
cx, cy = hx + 124, hy + 430
k.loop(arc(cx, cy, 22, 32, 0, 360, 9)[:-1], w=4.5)                       # the cocoon
for i in range(3):
    k.stroke(arc(cx, cy, 22, 32 - i * 10, 200, 340, 5), w=2.4, op=.6)
for x, y, a in ((780, 160, 200), (830, 230, 160), (760, 280, 220)):     # mulberry leaves
    leaf(k, x, y, 1.6, a)
k.star(820, 90, 16)
fit(k)
out(k, 'lz')
