import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 驺吾：像老虎一样大，五彩，尾巴比身子还长；骑上它一天走一千里（五颗星沿着尾巴）
A = feline(k, body=1.25, legs=1.0, depth=1.12)
head_feline(k, A['head'], 1.25)
stripes(k, A['sil'], x0=A['withers'][0] + 30, x1=A['hip'][0], n=7, skip=A['skip'])
t = A['tail']
P = thin_tail(k, t, [(t[0] + 120, t[1] + 40), (t[0] + 230, t[1] - 40), (t[0] + 200, t[1] - 180), (t[0] + 60, t[1] - 250), (t[0] - 120, t[1] - 240), (t[0] - 260, t[1] - 200)], wd=30)
for u in (0.2, 0.38, 0.56, 0.74, 0.92):
    px, py = P(u, -36)
    k.star(px, py, 13)
fit(k)
out(k, 'zw')
