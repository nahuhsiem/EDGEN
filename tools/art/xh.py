import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 羲和：生了十个太阳，在甘渊里给太阳洗澡（十个太阳代替十颗星）
A = lady(k, arms='raise', face_up=12)
hx, hy = A['hand']
sun(k, hx + 10, hy - 30, r=26)
for i in range(9):
    a = math.radians(-200 + i * 26)
    sun(k, 470 + 420 * math.cos(a), 470 + 380 * math.sin(a) - 40, r=17, rays=8, op=.9)
waves(k, 120, 880, 930, amp=14, n=6)
fit(k)
out(k, 'xh')
