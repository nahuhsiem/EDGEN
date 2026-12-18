import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 青鸟：三只青色的鸟，红头黑眼，替西王母取来食物；后来成了替人传信的鸟
for x, y, s in ((330, 560, 0.75), (560, 420, 0.85), (760, 600, 0.7)):
    A = bird(k, x, y, s, wing='none', legs='tuck', tail='short')
    fan_wing(k, (A['shoulder'][0] + 20 * s, A['shoulder'][1]), -105, 280 * s, nf=6, spread=60, side=1, w=6)
    t = A['tail']
    for i in range(3):
        lobe(k, (t[0] - 6, t[1] + i * 4), -4 + i * 10, 150 * s, 13 * s, w=5)
    hx, hy = A['head']
    k.star(hx - 30 * s, hy - 120 * s, 13)
fit(k)
out(k, 'qn')
