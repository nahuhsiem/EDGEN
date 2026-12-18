import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 山鬼：披着薜荔，系着女萝，骑着赤豹；她一个人站在山顶，云在脚下流过
A = lady(k, arms='hold', hair='loose', face_up=6, scarf=True)
for i in range(5):   # the vines she wears
    y = 300 + i * 70
    k.stroke([(440 + i * 8, y), (480, y + 30), (530 - i * 4, y + 14)], w=3.5, a=.2, b=.5, op=.75, skip=tuple(range(len(k.hidden))))
    leaf(k, 530 - i * 4, y + 14, 0.7, -20)
cloud(k, 300, 950, 1.3)
cloud(k, 720, 940, 1.1, flip=True)
cloud(k, 520, 1000, 0.9)
k.star(820, 180, 18)
fit(k)
out(k, 'sg')
