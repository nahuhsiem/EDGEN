import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 狰：像一只红豹子，五条尾巴，一只角，叫声像敲击石头
A = feline(k, body=1.1, legs=1.0)
x, y = A['head']
head_feline(k, A['head'], 1.2)
horn(k, (x - 80, y - 60), -100, L=115, wd=24, curve=0.45)
spots(k, A['sil'], n=10, seed=5, r=10, op=.65, skip=A['skip'])
t = A['tail']
flame_tails(k, (t[0] - 6, t[1] + 4), [6, -20, -46, -72, -98], [250, 290, 310, 300, 270], W=26, wave=18)
fit(k)
out(k, 'zh')
