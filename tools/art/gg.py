import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 灌灌：像斑鸠，叫起来像人在大声呵斥；带着它的羽毛，就不会迷惑
A = bird(k, 520, 500, 1.3, beak='short', legs='stand')
t = A['tail']
for i in range(4):
    lobe(k, (t[0] - 10, t[1] - 4 + i * 6), 8 + i * 8, 170 - i * 12, 20, w=6, shaft=True)
hx, hy = A['head']
for r in (40, 64, 88):
    k.stroke(arc(hx - 60, hy + 10, r * .6, r, 150, 210, 5), w=4.5, a=.3, b=.3, op=.8 - r / 250)
x0, y0 = A['feet']
k.stroke([(x0 - 200, y0 + 22), (x0 + 220, y0 + 16)], w=5, a=.2, b=.2, op=.7)   # a branch
k.star(hx - 10, hy - 150, 20)
fit(k)
out(k, 'gg')
