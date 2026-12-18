import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from bird import *
from parts import *
k = Ink()
# 应龙：有翼的龙，帮黄帝打赢了蚩尤，回不到天上，去了南方；南方多雨，因为它在那里
head_dragon(k, (330, 330), 1.2)
P = serpent(k, [(330, 340), (420, 380), (520, 330), (620, 380), (700, 470), (640, 560), (520, 560), (460, 620), (520, 700), (680, 720), (820, 660)], wd=40)
fan_wing(k, (470, 350), -100, 300, nf=7, spread=64, side=1, w=6.5)
for (lx, ly) in ((420, 500), (600, 470)):   # two legs with claws
    k.stroke([(lx, ly), (lx - 30, ly + 60), (lx - 60, ly + 70)], w=6.5, a=.1, b=.3)
    for d in (-30, 0, 30):
        a = math.radians(180 + d)
        k.stroke([(lx - 60, ly + 70), (lx - 60 + 26 * math.cos(a), ly + 70 + 26 * math.sin(a))], w=4.5, a=.1, b=.7)
cloud(k, 200, 760, 1.0)
cloud(k, 840, 820, 0.9, flip=True)
for i in range(9):   # rain
    x = 160 + i * 85
    k.stroke([(x, 820), (x - 14, 900)], w=3.5, a=.3, b=.5, op=.6)
k.star(180, 180, 18)
fit(k)
out(k, 'yl')
