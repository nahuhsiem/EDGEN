import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from bird import *
from parts import *
k = Ink()
# 鯥：住在山坡上的鱼，样子像牛，蛇的尾巴，胁下生着翅膀；冬天像死去，夏天又活过来（两颗星：冬与夏）
A = fish(k, 470, 460, 1.0, L=360, D=200, scales=True, whisker=False, tailfin=False, head=False)
head_ox(k, (A['head'][0] + 40, A['head'][1] - 70), 1.2, horns=True)
fan_wing(k, (A['side'][0] + 20, A['side'][1] - 30), -110, 260, nf=6, spread=60, side=1, w=6.5)
t = A['tail']
serpent(k, [(t[0] - 30, t[1]), (t[0] + 60, t[1] + 30), (t[0] + 120, t[1] + 130), (t[0] + 40, t[1] + 220), (t[0] - 90, t[1] + 220), (t[0] - 120, t[1] + 170)], wd=44)
k.star(250, 230, 16)
k.star(800, 230, 16)
fit(k)
out(k, 'lu')
