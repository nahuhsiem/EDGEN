import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 当扈：样子像野鸡；它不用翅膀，用脖子下面的长须飞
A = bird(k, 520, 470, 1.15, beak='short', crest=True, wing='folded', legs='tuck', tilt=-6)
hx, hy = A['head']
for i in range(5):   # the long beard, rippling like wings
    k.stroke([(hx - 6, hy + 30), (hx - 20 - i * 6, hy + 90), (hx + 10 - i * 10, hy + 150), (hx - 30 - i * 14, hy + 220)], w=4.5 - i * .3, a=.1, b=.7, op=.95 - i * .1)
t = A['tail']
for i, a in enumerate((-6, 4, 14)):
    lobe(k, (t[0] - 10, t[1]), a, 380 - i * 50, 20, w=5.5)
cloud(k, 300, 760, 1.0)
cloud(k, 720, 720, 0.8, flip=True)
k.star(hx + 40, hy - 170, 18)
fit(k)
out(k, 'dh')
