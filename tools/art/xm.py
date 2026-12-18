import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 宵明、烛光：两姐妹住在大河边的大泽里，身上的光能照亮方圆一百里
A = lady(k, arms='hold', sway=0.1)
B = lady(k, x=-210, y=-30, s=0.88, arms='down', scarf=False)
for i in range(16):
    a = math.radians(-180 + i * 12)
    k.stroke([(400 + 430 * math.cos(a), 560 + 470 * math.sin(a)), (400 + 470 * math.cos(a), 560 + 510 * math.sin(a))], w=4, a=.4, b=.6, op=.5)
waves(k, 80, 900, 930, amp=12, n=6)
k.star(820, 120, 16)
k.star(860, 200, 12)
fit(k)
out(k, 'xm')
