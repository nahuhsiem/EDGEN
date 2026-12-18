import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 夔：像牛，青灰色，没有角，只有一只脚；出入水中必有风雨，光像日月，声音像雷
A = feline(k, body=1.05, depth=1.25, legless=True)
head_ox(k, A['head'], 1.25, horns=False)
bx, by = A['belly']
tube(k, [(bx, by - 30), (bx - 6, by + 60), (bx, by + 140)], lambda u: 46 - 12 * u, w=8, ends=(False, True))
k.stroke([(bx - 36, by + 140), (bx - 44, by + 162), (bx + 42, by + 162), (bx + 36, by + 140)], w=7, a=.1, b=.1)
waves(k, 180, 860, by + 190, amp=14, n=6)
t = A['tail']
thin_tail(k, t, [(t[0] + 30, t[1] + 60), (t[0] + 40, t[1] + 140)], wd=18, tuft=True)
cx, cy = A['back']
for i in range(12):   # its light, like the sun and moon
    a = math.radians(-180 + i * 15)
    k.stroke([(cx + 260 * math.cos(a), cy + 30 + 230 * math.sin(a)), (cx + 300 * math.cos(a), cy + 30 + 265 * math.sin(a))], w=4, a=.4, b=.6, op=.55)
k.star(cx, cy - 290, 18)
fit(k)
out(k, 'ku')
