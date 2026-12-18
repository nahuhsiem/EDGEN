import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 文鳐鱼：鲤鱼的身子，鸟的翅膀，青色花纹，白头红嘴；从西海游到东海，夜里贴着水面飞
A = fish(k, 520, 470, 1.0, L=440, D=160, tilt=-8)
fan_wing(k, (A['dorsal'][0] - 30, A['dorsal'][1] + 30), -120, 300, nf=7, spread=66, side=1, w=6.5)
waves(k, 130, 870, 760, amp=16, n=5)
k.loop(arc(800, 220, 46, 46, 0, 360, 10)[:-1], w=5)   # the night: a moon
k.stroke(arc(822, 206, 40, 40, 100, 260, 6), w=4, op=.6)
k.star(180, 260, 16)
k.star(250, 190, 11)
fit(k)
out(k, 'wy')
