import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 嫦娥：独自飞到月亮上去
A = lady(k, arms='raise', face_up=18, sway=0.5, skirt=1.3)
k.loop(arc(760, 120, 90, 90, 0, 360, 12)[:-1], w=5.5)
k.stroke(arc(735, 105, 50, 50, 120, 220, 5), w=3.5, op=.5)
cloud(k, 300, 960, 1.0)
cloud(k, 640, 990, 0.8, flip=True)
k.star(860, 300, 16)
fit(k)
out(k, 'ce')
