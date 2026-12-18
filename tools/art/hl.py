import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 何罗鱼：一个头，十个身子
from parts import flame_tails
hx, hy = 300, 500
A = fish(k, 400, 500, 1.0, L=300, D=170, scales=False, tailfin=False)
tips = flame_tails(k, (A['tail'][0] - 30, A['tail'][1]), [-62 + 13.8 * i for i in range(10)], [300 + 40 * math.sin(i) for i in range(10)], W=26, wave=14, curl=0, stars=False, fur=False)
for i, (x, y) in enumerate(tips):   # a small tail fin on each body, and a star
    a = math.radians(-62 + 13.8 * i)
    bx, by = x - 34 * math.cos(a), y - 34 * math.sin(a)
    k.stroke([(bx - 18 * math.sin(a), by + 18 * math.cos(a)), (bx + 30 * math.cos(a), by + 30 * math.sin(a)), (bx + 18 * math.sin(a), by - 18 * math.cos(a))], w=4.5, a=.2, b=.2)
    k.star(x + 22 * math.cos(a), y + 22 * math.sin(a), 11)
fit(k)
out(k, 'hl')
