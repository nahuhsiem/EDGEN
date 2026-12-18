import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 天狗：像野猫，白色的头，叫声「榴榴」，能把不好的东西挡在外面（站着守着，面前一颗星）
A = feline(k, body=0.95, legs=1.05)
head_feline(k, A['head'], 1.25, white=True)
x, y = A['head']
for i, r in enumerate((40, 62)):   # its call, two small arcs in front of the mouth
    k.stroke(arc(x - 150, y + 10, r * 0.6, r, 150, 210, 5), w=4, a=.3, b=.3, op=.7 - i * .15)
t = A['tail']
thin_tail(k, t, [(t[0] + 70, t[1] - 10), (t[0] + 90, t[1] - 90), (t[0] + 60, t[1] - 150)], wd=22)
k.star(x - 260, y + 10, 22)
fit(k)
out(k, 'tg')
