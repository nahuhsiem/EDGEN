import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from horse import *
from walker import *
from parts import *
k = Ink()
# 英招：马的身子、人的脸，虎的花纹、鸟的翅膀，巡行四海
A = horse(k, head=False)
human_face(k, (352, 300), 1.25, hair='long')
stripes(k, A['sil'], x0=470, x1=690, n=6, skip=A['skip'])
fan_wing(k, (520, 388), -95, 320, nf=7, spread=62, side=1, w=6.5)
cloud(k, 420, 800, 1.0)
cloud(k, 700, 805, 0.8, flip=True)
for x, y in ((150, 420), (850, 300), (180, 660), (860, 600)):
    k.star(x, y, 13)
fit(k)
out(k, 'yz')
