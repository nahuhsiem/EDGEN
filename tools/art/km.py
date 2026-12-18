import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from bird import *
from parts import *
k = Ink()
# 开明兽：身子像老虎一样大，九个头，都是人的脸，面朝东方，站在昆仑之上（九颗星）
A = feline(k, body=1.25, legs=1.0, depth=1.12)
x, y = A['head']
spots_ = []
faces = [(-20, 30), (60, 10), (140, 20), (-60, -70), (30, -90), (120, -80), (-30, -175), (60, -195), (150, -180)]
nx, ny = x + 60, y + 70   # where the nine necks meet
for i, (dx, dy) in enumerate(faces):
    fx, fy = x + dx, y + dy
    human_face(k, (fx, fy), 0.6, hair='bun' if i % 2 == 0 else 'none')
for i, (dx, dy) in enumerate(faces):
    fx, fy = x + dx, y + dy
    k.stroke([(fx - 6, fy - 4), ((fx + nx) / 2 + 10, (fy + ny) / 2), (nx, ny)], w=5, a=.1, b=.2, op=.8)
for i in range(9):
    a = math.radians(-160 + i * 17.5)
    k.star(x + 50 + 330 * math.cos(a), y - 70 + 250 * math.sin(a), 11)
stripes(k, A['sil'], x0=A['withers'][0] + 30, x1=A['hip'][0], n=7, skip=A['skip'])
t = A['tail']
thin_tail(k, t, [(t[0] + 80, t[1] + 20), (t[0] + 130, t[1] - 50), (t[0] + 110, t[1] - 130)], wd=26)
g = A['ground']
k.stroke([(200, g + 26), (420, g + 10), (600, g + 30), (820, g + 12)], w=5, a=.2, b=.2, op=.7)   # the mountain top
fit(k, flip=True)
out(k, 'km')
