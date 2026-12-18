import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from horse import *
from walker import *
from parts import *
k = Ink()
# 吉量：有花纹的马，一身素白，朱红的鬃毛，眼睛像黄金
A = horse(k)
t = A['tail']
for dy, op in ((0, 1), (14, .8), (-12, .8)):
    k.stroke([t, (t[0] + 50, t[1] + 30 + dy), (t[0] + 70, t[1] + 110 + dy), (t[0] + 50, t[1] + 200 + dy)], w=6, a=.15, b=.6, op=op)
for x, y in ((520, 430), (590, 440), (560, 480), (480, 470)):   # its markings
    k.stroke(arc(x, y, 16, 12, 200, 470, 6), w=3.6, a=.3, b=.3, op=.6, skip=A['skip'])
k.star(290, 170, 18)
fit(k)
out(k, 'jl')
