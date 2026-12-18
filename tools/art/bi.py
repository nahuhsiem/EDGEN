import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 比翼鸟（蛮蛮）：像野鸭，每只只有一只翅膀、一只眼睛，要两只并在一起才飞得起来
A = bird(k, 470, 640, 1.0, beak='duck', wing='none', legs='tuck')
fan_wing(k, (A['shoulder'][0] + 20, A['shoulder'][1] - 4), -118, 300, nf=7, spread=64, side=1, w=6.5)
B = bird(k, 660, 400, 0.95, beak='duck', wing='none', legs='tuck', eye=False)
fan_wing(k, (B['shoulder'][0] + 30, B['shoulder'][1] - 4), -70, 300, nf=7, spread=64, side=1, w=6)
k.star(300, 260, 16)
k.star(820, 230, 16)
fit(k)
out(k, 'bi')
