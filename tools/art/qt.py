import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 鵸鵌：像乌鸦，三个头，六条尾巴，很爱笑（六颗星在六条尾巴尖）
heads = [(300, 360, 6), (350, 250, -6), (450, 190, -20)]
for hx, hy, lk in heads:   # front head first
    head_bird(k, hx, hy, 1.15, open_=True, look=lk)
for (hx, hy, lk), (bx, by) in zip(heads, ((400, 440), (420, 430), (450, 425))):
    tube(k, [(hx + 22, hy + 20), ((hx + bx) / 2 + 24, (hy + by) / 2 - 6), (bx, by)], lambda u: 14 + 10 * u, w=6.5, ends=(False, False))
A = bird(k, 520, 480, 1.1, head=False, legs='stand')
t = A['tail']
for i, a in enumerate((-22, -8, 6, 20, 34, 48)):
    lobe(k, (t[0] - 10, t[1] + i * 3), a, 240 - abs(i - 2.5) * 12, 18, w=5.5)
    r = math.radians(a)
    k.star(t[0] - 10 + (260 - abs(i - 2.5) * 12) * math.cos(r), t[1] + i * 3 + (260 - abs(i - 2.5) * 12) * math.sin(r), 13)
fit(k)
out(k, 'qt')
