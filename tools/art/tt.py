import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 狪狪：像小猪，身体里藏着珍珠；叫声是它自己的名字
A = feline(k, body=0.95, legs=0.55, depth=1.2)
head_pig(k, A['head'], 1.25)
t = A['tail']
k.stroke([t, (t[0] + 30, t[1] - 10), (t[0] + 34, t[1] + 14), (t[0] + 50, t[1] + 4)], w=5, a=.1, b=.6)
bx, by = A['back']
px, py = bx + 10, by + 90   # the pearl inside, glowing
k.loop(arc(px, py, 30, 30, 0, 360, 9)[:-1], w=5.5)
k.paths.pop()
k.stroke(arc(px, py, 30, 30, 0, 330, 9), w=5.5, a=.1, b=.1, skip=A['skip'])
k.stroke(arc(px - 6, py - 6, 14, 14, 200, 280, 4), w=3, op=.7, skip=A['skip'])
for i in range(8):
    a = math.radians(i * 45 + 22)
    k.stroke([(px + 44 * math.cos(a), py + 44 * math.sin(a)), (px + 60 * math.cos(a), py + 60 * math.sin(a))], w=3.5, a=.4, b=.6, op=.6, skip=A['skip'])
k.star(px, py - 200, 16)
fit(k)
out(k, 'tt')
