import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 青女：深秋时出来，降下霜和雪，让大地歇一歇（三颗星）
A = lady(k, arms='out', face_up=2, sway=0.1)
for x, y, r in ((720, 200, 20), (820, 320, 16), (760, 470, 22), (860, 600, 15), (200, 200, 16), (150, 380, 20), (240, 560, 14)):
    snowflake(k, x, y, r)
for x, y in ((420, 70), (560, 90), (680, 70)):
    k.star(x, y, 14)
fit(k)
out(k, 'qv')
