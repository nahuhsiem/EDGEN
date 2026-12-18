import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 陆吾：虎的身子，九条尾巴，人的脸，虎的爪子；管着天上的九个区域
A = feline(k, body=1.2, legs=1.0, depth=1.1)
x, y = A['head']
human_face(k, (x + 6, y + 30), 1.15, hair='long')
stripes(k, A['sil'], x0=A['withers'][0] + 30, x1=A['hip'][0], n=6, skip=A['skip'])
t = A['tail']
flame_tails(k, (t[0] - 6, t[1] + 4), [24 - 15 * i for i in range(9)], [300, 340, 370, 390, 400, 395, 380, 355, 320], W=28, wave=20)
fit(k)
out(k, 'lw')
