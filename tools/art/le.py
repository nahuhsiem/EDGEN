import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 类：像野猫，披着长鬃毛；一身兼有雌雄，自己就是完整的一对（两颗星挨在一起）
A = feline(k, body=1.0)
head_feline(k, A['head'], 1.2, mane=True)
x, y = A['head']
for i in range(9):   # the long mane flowing down the neck and along the back
    t = i / 8
    a = (x + 10 + 110 * t, y - 8 + 40 * t)
    b = (a[0] + 70 + 20 * math.sin(i), a[1] + 26 + 10 * t)
    k.stroke([a, ((a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2 - 10), b], w=4.6, a=.25, b=.7, op=.9)
t = A['tail']
thin_tail(k, t, [(t[0] + 60, t[1] + 20), (t[0] + 110, t[1] - 30), (t[0] + 100, t[1] - 110), (t[0] + 60, t[1] - 140)], wd=24)
k.star(470, 250, 20)
k.star(520, 232, 14)
fit(k)
out(k, 'le')
