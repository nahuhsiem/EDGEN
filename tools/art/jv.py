import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 精卫：花头、白嘴、红脚的鸟，衔着西山的树枝和石子，去填东海
A = bird(k, 500, 430, 1.1, wing='none', legs='tuck', tilt=-8)
fan_wing(k, (A['shoulder'][0] + 30, A['shoulder'][1]), -100, 330, nf=7, spread=64, side=1, w=6.5)
t = A['tail']
for i in range(3):
    lobe(k, (t[0] - 6, t[1] + i * 4), 2 + i * 10, 200, 16, w=5.5)
hx, hy = A['head']
for dx, dy in ((-6, -26), (8, -30), (-16, -20)):   # her patterned head
    k.stroke([(hx + dx, hy + dy), (hx + dx + 6, hy + dy + 8)], w=3.5, op=.8)
bx, by = hx - 60, hy + 8   # the twig in her beak
k.stroke([(bx - 90, by - 30), (bx + 10, by + 4), (bx + 80, by + 30)], w=7, a=.1, b=.4)
k.stroke([(bx - 20, by - 8), (bx - 34, by - 40)], w=3.5, a=.1, b=.6)
k.stroke([(bx + 30, by + 10), (bx + 40, by - 24)], w=3.5, a=.1, b=.6)
waves(k, 160, 840, 700, amp=18, n=5)
k.star(780, 220, 18)
fit(k)
out(k, 'jv')
