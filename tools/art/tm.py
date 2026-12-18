import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 天马：像一只黑头的白狗，一看见人就飞起来
A = feline(k, body=1.0, legs=0.95)
head_dog(k, A['head'], 1.15, dark=True)
t = A['tail']
thin_tail(k, t, [(t[0] + 70, t[1] - 20), (t[0] + 110, t[1] - 70)], wd=24)
g = A['T']([(0, 745)])[0][1]
cloud(k, 380, g + 50, 1.1)
cloud(k, 650, g + 40, 0.9, flip=True)
for i, (x, y) in enumerate(((760, 330), (800, 400), (770, 470))):   # rushing air behind
    k.stroke([(x, y), (x + 90, y + 6)], w=4, a=.3, b=.6, op=.6)
k.star(150, 250, 18)
fit(k)
out(k, 'tm')
