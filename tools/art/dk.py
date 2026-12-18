import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 当康：像小猪，长着獠牙；叫声就是「当康」；它一出现，天下大丰收（嘴边是它的叫声，脚下是谷穗）
A = feline(k, body=0.95, legs=0.55, depth=1.2)
head_pig(k, A['head'], 1.25, tusk=True)
t = A['tail']
k.stroke([t, (t[0] + 30, t[1] - 10), (t[0] + 34, t[1] + 14), (t[0] + 50, t[1] + 4)], w=5, a=.1, b=.6)
x, y = A['head']
for r in (30, 50):
    k.stroke(arc(x - 200, y + 10, r * .6, r, 150, 210, 5), w=4, a=.3, b=.3, op=.7)
g = A['T']([(0, 745)])[0][1]
for gx, lean in ((250, -8), (800, 8), (850, -6)):   # ears of grain
    k.stroke([(gx, g + 10), (gx + lean, g - 80), (gx + lean * 3, g - 150)], w=4.5, a=.1, b=.4)
    for j in range(5):
        px, py = gx + lean * (1 + j * 0.4), g - 90 - j * 14
        k.stroke([(px, py), (px - 14, py - 14)], w=3.8, a=.2, b=.5, op=.85)
        k.stroke([(px, py), (px + 14, py - 14)], w=3.8, a=.2, b=.5, op=.85)
k.star(x - 70, y - 160, 18)
fit(k)
out(k, 'dk')
