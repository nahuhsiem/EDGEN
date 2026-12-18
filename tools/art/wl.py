import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 武罗：人的脸，身上有豹子的花纹，细腰，白牙，耳上戴环，声音像玉石相击；这座山，适合女子
A = lady(k, arms='hold', face_up=4)
ex, ey = A['ear']
k.loop(arc(ex, ey + 26, 8, 10, 0, 360, 7)[:-1], w=3.5)                    # her earring
spots(k, [(430, 440), (520, 440), (560, 640), (580, 860), (400, 860), (420, 640)], n=10, seed=7, r=10, op=.7, skip=tuple(range(len(k.hidden))))
mx, my = A['mouth']
for i in range(3):                                                        # jade chimes in her voice
    k.stroke([(mx + 60 + i * 34, my - 40 + i * 8), (mx + 90 + i * 34, my - 30 + i * 8)], w=5, a=.1, b=.1, op=.8)
    k.stroke([(mx + 75 + i * 34, my - 36 + i * 8), (mx + 75 + i * 34, my - 70 + i * 8)], w=2.5, op=.6)
k.stroke([(80, 900), (200, 700), (290, 820), (380, 640), (430, 700)], w=4.5, a=.2, b=.4, op=.55)   # her mountain behind
k.star(820, 200, 16)
fit(k)
out(k, 'wl')
