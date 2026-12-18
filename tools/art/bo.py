import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from horse import *
from walker import *
from parts import *
k = Ink()
# 駮：白身黑尾的马，一只角，老虎的牙和爪，叫声像鼓；以虎豹为食
A = horse(k)
horn(k, (300, 252), -120, L=90, wd=20, curve=0.3)
k.stroke([(236, 356), (242, 372), (250, 358)], w=4.5, a=.2, b=.2)     # a tiger's tooth
t = A['tail']
for i in range(7):   # the black tail: dense strokes
    k.stroke([t, (t[0] + 40 + i * 3, t[1] + 40), (t[0] + 50 + i * 5, t[1] + 130), (t[0] + 30 + i * 8, t[1] + 230)], w=7 - i * .4, a=.15, b=.6)
for r in (40, 64, 88):   # the sound of a drum
    k.stroke(arc(230, 350, r * .7, r, 140, 220, 5), w=4, a=.3, b=.3, op=.7 - r / 300)
k.star(250, 160, 18)
fit(k)
out(k, 'bo')
