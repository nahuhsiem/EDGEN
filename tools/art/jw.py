import math
from ink import *

k = Ink()
# --- the fox, seated, facing left ---
N = (212, 452)
snout = [N, (250, 430), (290, 413), (318, 399), (340, 387)]
ear_f = [(340, 387), (345, 340), (352, 282)]
ear_b = [(352, 282), (378, 318), (399, 362)]
nape = [(399, 362), (420, 392), (440, 432)]
back = [(440, 432), (482, 502), (528, 580), (558, 650), (566, 712), (548, 752), (508, 770)]
base = [(508, 770), (440, 773)]
jaw = [N, (232, 466), (262, 472)]
chest = [(262, 472), (300, 490), (322, 532), (331, 600), (335, 680), (332, 760), (318, 772)]
paw = [(318, 772), (364, 774)]
sil = snout + ear_f[1:] + ear_b[1:] + nape[1:] + back[1:] + base[1:] + [(372, 772), (364, 774)] + paw[::-1][1:] + chest[::-1][1:] + jaw[::-1][1:-1]
k.stroke(snout + ear_f[1:], w=9, a=.15, b=.12)
k.stroke(ear_b + nape[1:], w=9, a=.1, b=.2)
k.stroke(nape[1:] + back[1:6], w=11, a=.15, b=.25, belly=.15)
k.stroke(back[4:] + base[1:], w=9, a=.2, b=.3)
k.stroke(jaw, w=7, a=.2, b=.3)
k.stroke(chest, w=10, a=.2, b=.15)
k.stroke(paw, w=7)
k.stroke([(372, 770), (371, 700), (380, 640), (398, 610)], w=7, a=.2, b=.5)      # front leg, back edge
k.stroke([(462, 604), (515, 640), (536, 700), (520, 745), (496, 760)], w=8, a=.4, b=.35)  # haunch
k.stroke([(402, 771), (452, 770)], w=6)                                         # hind paw
k.stroke([(292, 428), (306, 419), (326, 414)], w=7, a=.3, b=.5)                 # eye
k.stroke([(350, 352), (354, 312)], w=4, a=.3, b=.3)                             # inner ear
k.stroke([(226, 461), (250, 461)], w=3.5)                                       # mouth
k.stroke([(338, 444), (356, 470), (336, 486), (352, 506)], w=5, a=.3, b=.4)     # cheek ruff
k.dot(214, 450, 6)
k.hide(sil, smooth_it=False)
# far ear, behind the head
k.stroke([(372, 330), (388, 288), (412, 345)], w=7, a=.2, b=.4)
k.hide([(340, 387), (352, 282), (399, 362), (440, 432), (330, 520)], smooth_it=False)

# --- nine tails: each sweeps out and curls upward like a flame ---
O = (548, 705)
spec = [(24 - 15 * i, 0, [360, 410, 450, 470, 480, 475, 460, 435, 400][i], 34) for i in range(9)]
def centre(a0, turn, L, n=40):
    pts, x, y = [], O[0], O[1]
    hd = []
    for i in range(n + 1):
        u = i / n
        h = math.radians(a0 + 22 * math.sin(2 * math.pi * 0.8 * u) - 30 * u - 70 * max(u - 0.82, 0) / 0.18 * max(u - 0.82, 0))
        pts.append((x, y)); hd.append(h)
        x += math.cos(h) * L / n
        y += math.sin(h) * L / n
    return pts, hd
def width(u, W):
    if u < 0.6:
        return W * (0.22 + 0.78 * math.sin(math.pi / 2 * u / 0.6) ** 0.8)
    x = (u - 0.6) / 0.4
    return W * (1 - x ** 1.6) ** 0.7
tails = []
for a0, turn, L, W in spec:
    C, H = centre(a0, turn, L)
    n = len(C) - 1
    def P(u, v, C=C, H=H, n=n):
        i = min(int(u * n), n)
        x, y = C[i]; h = H[i]
        return (x - math.sin(h) * v, y + math.cos(h) * v)
    us = [0.1, 0.25, 0.42, 0.58, 0.72, 0.84, 0.93, 0.98, 1.0]
    e1 = [P(u, width(u, W)) for u in us]
    e2 = [P(u, -width(u, W)) for u in us]
    tails.append((e1, e2, P, W))
    x, y = C[-1]; h = H[-1]
    k.star(x + math.cos(h) * 34, y + math.sin(h) * 34, 15)
for e1, e2, P, W in tails:
    k.stroke(e1, w=7.5, a=.15, b=.25, belly=.15)
    k.stroke(e2, w=7.5, a=.15, b=.25, belly=.15)
    for u, sgn in ((0.5, 1), (0.66, -1), (0.36, -1), (0.8, 1)):
        q0 = P(u, sgn * width(u, W) * 0.9)
        q1 = P(u + 0.09, sgn * (width(u + 0.09, W) + 9))
        k.stroke([q0, q1], w=4.5, a=.3, b=.7, op=.9)
    k.stroke([P(u, -width(u, W) * .15) for u in (0.25, 0.45, 0.65, 0.8)], w=3.5, a=.3, b=.5, op=.55)
    k.hide(e1 + e2[::-1])
fit(k, margin=70)
out(k, 'jw')
