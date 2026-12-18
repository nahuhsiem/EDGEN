import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 湘夫人：天帝的两个女儿，常在江渊里游，出入带着旋风；「袅袅兮秋风，洞庭波兮木叶下」
A = lady(k, arms='down', sway=0.2)
B = lady(k, x=-200, y=-40, s=0.85, arms='out', sway=0.3, scarf=False)
waves(k, 80, 900, 930, amp=14, n=6)
for i, (x, y, a) in enumerate(((760, 160, 20), (820, 300, 140), (700, 420, 60), (860, 520, 200), (180, 140, 100))):
    leaf(k, x, y, 1.2, a)
k.star(640, 110, 15)
k.star(300, 90, 15)
fit(k)
out(k, 'xf')
