import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 猼訑：像羊，九条尾巴，四只耳朵，眼睛长在背上；带着它就不再害怕（四颗星）
A = feline(k, body=0.95, legs=0.85, depth=1.3)
head_sheep(k, A['head'], 1.2, ears=4)
wool(k, A['sil'], n=14, skip=A['skip'])
bx, by = A['back']
k.stroke([(bx - 26, by - 2), (bx, by - 16), (bx + 26, by - 2), (bx, by + 8), (bx - 26, by - 2)], w=4.5, a=.2, b=.2, skip=A['skip'])   # the eye on its back
k.dot(bx, by - 4, 6)
t = A['tail']
flame_tails(k, (t[0] - 4, t[1] + 4), [10 - 13 * i for i in range(9)], [150, 165, 175, 182, 185, 182, 175, 165, 150], W=16, wave=14, stars=False, fur=False)
for x, y in ((200, 200), (260, 150), (820, 200), (870, 260)):
    k.star(x, y, 14)
fit(k)
out(k, 'by')
