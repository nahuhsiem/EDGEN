import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 西王母：样子像人，豹的尾巴，虎的牙齿，披着头发，戴着玉胜，很会长啸（三颗星：三只青鸟替她取食）
A = lady(k, arms='down', hair='loose', face_up=8, scarf=True)
cx, cy = A['crown']; cy += 34; cx += 10
k.stroke([(cx - 70, cy + 6), (cx + 50, cy - 10)], w=5.5, a=.1, b=.1)        # the jade 胜 across her hair
for ex, ey in ((cx - 76, cy + 7), (cx + 56, cy - 11)):
    k.loop(arc(ex, ey, 14, 16, 0, 360, 8)[:-1], w=4.5)
mx, my = A['mouth']
for r in (30, 52, 74):                                                     # her long call
    k.stroke(arc(mx + 6, my, r * .5, r, -40, 40, 5), w=4, a=.3, b=.3, op=.8 - r / 200)
hx, hy = A['hem']
thin_tail(k, (hx - 140, hy - 10), [(hx - 230, hy - 30), (hx - 290, hy - 110), (hx - 250, hy - 190), (hx - 200, hy - 180)], wd=30)
for x, y in ((300, 120), (700, 90), (760, 200)):
    k.star(x, y, 15)
fit(k)
out(k, 'xw')
