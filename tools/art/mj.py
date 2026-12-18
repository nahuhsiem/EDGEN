import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 孟极：像豹子，额头有花纹，一身白；最擅长潜伏，静静地等（伏着，前面一颗星）
A = feline(k, body=1.2, legs=0.42, depth=0.9)
head_feline(k, A['head'], 1.2)
x, y = A['head']
for dx, dy in ((-50, -34), (-66, -40), (-36, -26)):   # the pattern on its brow
    k.stroke([(x + dx, y + dy), (x + dx - 8, y + dy - 6)], w=4.5, a=.3, b=.3, op=.85)
spots(k, A['sil'], n=9, seed=3, r=10, op=.6, skip=A['skip'])
t = A['tail']
thin_tail(k, t, [(t[0] + 90, t[1] + 50), (t[0] + 170, t[1] + 60), (t[0] + 220, t[1] + 20)], wd=24)
k.star(x - 230, y + 60, 20)
fit(k)
out(k, 'mj')
