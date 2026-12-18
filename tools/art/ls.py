import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 洛神：翩若惊鸿，婉若游龙；在水波上轻轻地走
A = lady(k, arms='out', sway=0.35, skirt=1.2)
waves(k, 100, 900, 920, amp=16, n=5)
waves(k, 220, 820, 980, amp=12, n=4, op=.6)
# a startled wild goose flying up
gx, gy = 780, 160
k.stroke([(gx - 70, gy + 20), (gx - 20, gy), (gx + 30, gy + 6), (gx + 60, gy + 24)], w=5, a=.2, b=.3)
k.stroke([(gx - 20, gy), (gx - 10, gy - 70), (gx + 20, gy - 110)], w=4.5, a=.2, b=.6)
k.stroke([(gx + 10, gy + 4), (gx + 50, gy - 60), (gx + 90, gy - 80)], w=4.5, a=.2, b=.6)
k.star(220, 140, 16)
fit(k)
out(k, 'ls')
