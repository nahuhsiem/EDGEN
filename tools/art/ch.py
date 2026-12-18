import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 乘黄：像狐狸，背上长着角
A = feline(k, body=1.0, legs=1.12, depth=0.9)
head_fox(k, (A['head'][0] + 10, A['head'][1] + 6), 0.82)
bx, by = A['back']
horn(k, (bx - 50, by - 4), -112, L=110, wd=22, curve=0.3)
horn(k, (bx + 20, by - 8), -80, L=96, wd=20, curve=-0.25)
t = A['tail']
flame_tails(k, (t[0] - 6, t[1] + 2), [-8], [300], W=40, wave=20, stars=False)
k.star(bx - 100, by - 150, 16)
k.star(bx + 70, by - 140, 16)
fit(k)
out(k, 'ch')
