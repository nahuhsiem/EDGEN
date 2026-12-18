import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lady import *
from parts import *
k = Ink()
# 常羲：生了十二个月亮，在大荒的西边给月亮洗澡
A = lady(k, arms='out', face_up=6)
for i in range(12):
    a = math.radians(-205 + i * 21)
    crescent(k, 480 + 430 * math.cos(a), 480 + 400 * math.sin(a) - 30, r=18, ang=i * 30)
waves(k, 120, 880, 930, amp=14, n=6)
fit(k)
out(k, 'cx')
