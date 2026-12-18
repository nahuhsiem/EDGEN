import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 女魃：穿青衣的天女；她一到，雨就停了
A = lady(k, arms='out', face_up=10)
hx, hy = A['hand']
cloud(k, hx + 60, hy - 200, 1.1, flip=True)
cloud(k, 260, 60, 1.0)
for i in range(10):   # the rain stops above her: short broken lines that end
    x = 130 + i * 80
    if 380 < x < 720:
        continue
    k.stroke([(x, 120), (x - 12, 190)], w=3.5, a=.3, b=.6, op=.6)
    k.stroke([(x - 16, 220), (x - 24, 260)], w=3, a=.3, b=.6, op=.45)
sun(k, hx + 30, hy - 30, r=22)
k.star(820, 420, 16)
fit(k)
out(k, 'nb')
