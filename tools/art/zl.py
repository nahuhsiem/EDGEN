import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from bird import *
from parts import *
k = Ink()
# 烛龙：人的脸，蛇的身子，通体赤红；睁开眼是白天，闭上眼是黑夜（两颗星：昼与夜）
human_face(k, (430, 360), 1.5, hair='long', look=0)
k.stroke([(330, 260), (334, 240)], w=0.1)
P = serpent(k, [(440, 400), (520, 470), (600, 560), (560, 660), (420, 700), (330, 640), (380, 560), (520, 580), (700, 640), (800, 560), (820, 440)], wd=46)
for i in range(9):   # the day on one side: rays
    a = math.radians(-160 + i * 14)
    k.stroke([(300 + 230 * math.cos(a), 300 + 230 * math.sin(a)), (300 + 270 * math.cos(a), 300 + 270 * math.sin(a))], w=4, a=.4, b=.6, op=.55)
k.star(800, 230, 18)
k.star(860, 300, 12)
fit(k)
out(k, 'zl')
