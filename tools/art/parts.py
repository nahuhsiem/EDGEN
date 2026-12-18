"""Parts shared by many cards: fanned flame-like tails, stripes, spots, human face in profile,
horns, clouds, waves."""
import math
import numpy as np
from ink import *


def flame_tails(k, O, angs, lens, W=34, wave=22, curl=-30, stars=True, star_r=15, fur=True):
    """Tails from O, one per heading in angs (degrees), drawn front (first) to back."""
    def centre(a0, L, n=40):
        pts, hd, x, y = [], [], O[0], O[1]
        for i in range(n + 1):
            u = i / n
            h = math.radians(a0 + wave * math.sin(2 * math.pi * 0.8 * u) + curl * u - 70 * max(u - 0.82, 0) ** 2 / 0.18)
            pts.append((x, y)); hd.append(h)
            x += math.cos(h) * L / n
            y += math.sin(h) * L / n
        return pts, hd
    def width(u):
        if u < 0.6:
            return W * (0.22 + 0.78 * math.sin(math.pi / 2 * u / 0.6) ** 0.8)
        x = (u - 0.6) / 0.4
        return W * (1 - x ** 1.6) ** 0.7
    tips = []
    for a0, L in zip(angs, lens):
        C, H = centre(a0, L)
        n = len(C) - 1
        def P(u, v, C=C, H=H, n=n):
            i = min(int(u * n), n)
            x, y = C[i]; h = H[i]
            return (x - math.sin(h) * v, y + math.cos(h) * v)
        us = [0.1, 0.25, 0.42, 0.58, 0.72, 0.84, 0.93, 0.98, 1.0]
        e1 = [P(u, width(u)) for u in us]
        e2 = [P(u, -width(u)) for u in us]
        k.stroke(e1, w=7, a=.15, b=.25, belly=.15)
        k.stroke(e2, w=7, a=.15, b=.25, belly=.15)
        if fur:
            for u, sgn in ((0.5, 1), (0.66, -1), (0.8, 1)):
                q0 = P(u, sgn * width(u) * 0.9)
                q1 = P(u + 0.09, sgn * (width(u + 0.09) + 8))
                k.stroke([q0, q1], w=4.2, a=.3, b=.7, op=.9)
            k.stroke([P(u, -width(u) * .15) for u in (0.25, 0.45, 0.65, 0.8)], w=3.2, a=.3, b=.5, op=.55)
        k.hide(e1 + e2[::-1])
        x, y = C[-1]; h = H[-1]
        tips.append((x + math.cos(h) * 34, y + math.sin(h) * 34))
        if stars:
            k.star(tips[-1][0], tips[-1][1], star_r)
    return tips


def thin_tail(k, root, pts, wd=20, w=7, tuft=False):
    f = lambda u: wd * (1 - 0.75 * u) / 2
    L, R, P = tube(k, [root] + pts, f, w=w, ends=(False, True))
    if tuft:
        e = pts[-1]
        for d in (-25, 0, 25):
            a = math.atan2(pts[-1][1] - pts[-2][1], pts[-1][0] - pts[-2][0]) + math.radians(d)
            k.stroke([e, (e[0] + 40 * math.cos(a), e[1] + 40 * math.sin(a))], w=5, a=.2, b=.7)
    return P


def inside(k, x, y):
    return not k._outside(np.array([[x, y]]))[0] if k.hidden else False


def stripes(k, sil, n=7, x0=None, x1=None, rng=0, w=6, op=.85, skip=()):
    """Tiger stripes: short tapered strokes hanging from the back line inside sil."""
    P = smooth(sil, n=10, closed=True)
    xa, xb = (P[:, 0].min() + 40, P[:, 0].max() - 40) if x0 is None else (x0, x1)
    top = lambda x: P[np.abs(P[:, 0] - x) < 12][:, 1].min()
    for i in range(n):
        x = xa + (xb - xa) * (i + 0.5) / n
        yt = top(x) + 14
        L = 60 + 25 * ((i * 7 + rng) % 3)
        k.stroke([(x + 6, yt), (x - 4, yt + L * 0.5), (x + 4, yt + L)], w=w, a=.15, b=.6, op=op, skip=skip)


def spots(k, sil, n=14, seed=1, r=11, op=.8, skip=()):
    """Leopard rosettes: small open rings scattered inside sil."""
    rnd = np.random.default_rng(seed)
    V = np.array(sil)
    xa, xb, ya, yb = V[:, 0].min(), V[:, 0].max(), V[:, 1].min(), V[:, 1].max()
    probe = Ink(); probe.hidden = [V]
    done = 0
    pts = []
    for _ in range(400):
        x, y = rnd.uniform(xa, xb), rnd.uniform(ya, yb)
        if not probe._outside(np.array([[x, y]]))[0] and all(math.hypot(x - a, y - b) > r * 3.4 for a, b in pts):
            # keep clear of the outline
            if min(np.hypot(*(V - (x, y)).T)) > r * 1.8:
                pts.append((x, y))
                a0 = rnd.uniform(0, 360)
                k.stroke(arc(x, y, r, r * 0.8, a0, a0 + 270, 6), w=3.6, a=.3, b=.3, op=op, skip=skip)
                done += 1
        if done >= n:
            break


def human_face(k, at, s=1.0, hair='long', look=0, beard=False, w=7):
    """A calm human face in profile facing left; at = top of the neck (back), like head_feline."""
    x, y = at
    S = lambda pts: [(x + px * s, y + py * s) for px, py in move(pts, rot=look, cx=-40, cy=-30)]
    face = S([(-62, -102), (-74, -86), (-78, -70), (-80, -62), (-92, -46), (-82, -40), (-86, -32), (-80, -27), (-84, -20), (-78, -14), (-78, -4), (-66, 6), (-46, 10)])
    skull = S([(-62, -102), (-36, -110), (-8, -100), (8, -76), (8, -46), (0, -20)])
    k.stroke(face, w=w * 0.85, a=.15, b=.3)
    k.stroke(skull, w=w, a=.2, b=.2)
    k.stroke(S([(-56, -64), (-66, -66), (-74, -62)]), w=w * 0.6, a=.3, b=.3)       # closed eye
    k.stroke(S([(-50, -76), (-64, -78), (-76, -73)]), w=w * 0.45, a=.3, b=.4, op=.85)  # brow
    k.stroke(S([(-22, -64), (-28, -50), (-22, -38)]), w=w * 0.45, a=.3, b=.4, op=.7)  # ear
    if hair == 'long':
        for dx, op in ((0, 1), (10, .8), (-8, .7)):
            k.stroke(S([(-30 + dx * 0.3, -106), (6 + dx, -90), (20 + dx, -50), (30 + dx, -10), (50 + dx, 30)]), w=w * 0.6, a=.2, b=.6, op=op)
    elif hair == 'bun':
        k.stroke(S([(-30, -110), (-20, -136), (6, -138), (12, -112)]), w=w * 0.9, a=.2, b=.3)
    if beard:
        k.stroke(S([(-70, -6), (-60, 20), (-40, 30)]), w=w * 0.6, a=.2, b=.6, op=.85)
    sil = face + skull[::-1]
    k.hide(sil, smooth_it=False)
    return S([(0, 0)])[0]


def horn(k, base, ang, L=60, wd=16, curve=0.3):
    F = frame(base, ang)
    pts = [F(0, 0), F(L * 0.5, -L * curve * 0.5), F(L, -L * curve)]
    tube(k, pts, lambda u: wd * (1 - u) / 2 + 1, w=6.5, ends=(False, True))
    me = (len(k.hidden) - 1,)
    for t in (0.18, 0.32, 0.46, 0.6):
        c = F(L * t, -L * curve * 0.5 * (t / 0.5) ** 2 if t < .5 else -L * curve * (0.5 + (t - .5)))
        h = wd * (1 - t) / 2
        k.stroke([(c[0] - h * 0.9 * math.sin(math.radians(ang)), c[1] + h * 0.9 * math.cos(math.radians(ang))),
                  (c[0] + h * 0.9 * math.sin(math.radians(ang)), c[1] - h * 0.9 * math.cos(math.radians(ang)))], w=3.5, a=.2, b=.2, op=.8, skip=me)


def cloud(k, x, y, s=1.0, flip=False, op=.85):
    """A small auspicious cloud curl (祥云)."""
    f = -1 if flip else 1
    S = lambda pts: [(x + f * px * s, y + py * s) for px, py in pts]
    k.stroke(S([(-90, 0), (-40, 2), (10, 0), (50, -6), (70, -26), (60, -48), (36, -52), (24, -36), (36, -22), (48, -30)]), w=6, a=.15, b=.4, op=op)
    k.stroke(S([(-40, 2), (-50, -20), (-36, -40), (-12, -40), (-4, -24), (-16, -16)]), w=5, a=.2, b=.4, op=op)


def waves(k, x0, x1, y, amp=16, n=5, w=5, op=.8):
    pts = []
    for i in range(n * 4 + 1):
        t = i / (n * 4)
        pts.append((x0 + (x1 - x0) * t, y + amp * math.sin(t * n * 2 * math.pi)))
    k.stroke(pts, w=w, a=.1, b=.1, op=op)
    for i in range(n):
        cx = x0 + (x1 - x0) * (i + 0.25) / n
        k.stroke([(cx - 18, y - amp * 0.6), (cx, y - amp * 1.6), (cx + 16, y - amp * 1.1), (cx + 8, y - amp * 0.4)], w=w * 0.7, a=.2, b=.5, op=op * .8)


def head_fox(k, at, s=1.0, ears=2):
    """Fox head facing left, from the seated fox of jw; at = the nape."""
    x, y = at
    S = lambda pts: [(x + (px - 420) * s, y + (py - 392) * s) for px, py in pts]
    N = (212, 452)
    top = S([N, (250, 430), (290, 413), (318, 399), (340, 387), (345, 340), (352, 282)])
    back = S([(352, 282), (378, 318), (399, 362), (420, 392)])
    jaw = S([N, (232, 466), (262, 472), (300, 490), (330, 500)])
    k.stroke(top, w=8.5, a=.15, b=.12)
    k.stroke(back, w=8.5, a=.1, b=.2)
    k.stroke(jaw, w=7, a=.2, b=.3)
    k.stroke(S([(292, 428), (306, 419), (326, 414)]), w=6.5, a=.3, b=.5)
    k.stroke(S([(350, 352), (354, 312)]), w=4, a=.3, b=.3)
    k.stroke(S([(338, 444), (356, 470), (336, 486), (352, 506)]), w=5, a=.3, b=.4)
    k.dot(*S([(214, 450)])[0], 6 * s)
    sil = top + back[1:] + S([(420, 470), (330, 500)]) + jaw[::-1][1:-1]
    k.hide(sil, smooth_it=False)
    if ears > 1:
        k.stroke(S([(372, 330), (388, 288), (412, 345)]), w=7, a=.2, b=.4)
        k.hide(S([(340, 387), (352, 282), (399, 362), (440, 432), (330, 520)]), smooth_it=False)
    return sil


def _S(at, s):
    x, y = at
    return lambda pts: [(x + px * s, y + py * s) for px, py in pts]


def head_dog(k, at, s=1.2, dark=False):
    S = _S(at, s)
    top = S([(0, 0), (-12, -34), (-46, -52), (-80, -48), (-100, -30), (-140, -18), (-160, -6)])
    jaw = S([(-160, -6), (-158, 8), (-140, 16), (-100, 22), (-60, 40), (-20, 60), (-4, 74)])
    k.stroke(top, w=8.5, a=.2, b=.15)
    k.stroke(jaw, w=7.5, a=.15, b=.3)
    k.dot(*S([(-158, -4)])[0], 6 * s)
    k.stroke(S([(-150, 12), (-124, 14)]), w=3.5, op=.8)
    k.stroke(S([(-72, -30), (-86, -34), (-96, -26), (-84, -22), (-72, -30)]), w=4.2, a=.2, b=.2)
    k.dot(*S([(-85, -28)])[0], 4.5 * s)
    k.stroke(S([(-40, -50), (-30, -104), (-6, -40)]), w=7, a=.2, b=.3)
    sil = top + jaw[1:] + S([(10, 40)])
    if dark:   # a black head: fine hatching
        for i in range(9):
            a = S([(-30 - i * 12, -40 + i * 2)])[0]
            b = S([(-20 - i * 12, 30 - i * 3)])[0]
            k.stroke([a, b], w=3, a=.3, b=.3, op=.55)
    k.hide(sil + S([(-30, -104)]))
    return sil


def head_pig(k, at, s=1.2, tusk=False):
    S = _S(at, s)
    top = S([(0, 0), (-20, -30), (-56, -44), (-92, -36), (-118, -20), (-150, -14)])
    jaw = S([(-150, 22), (-128, 28), (-104, 34), (-70, 50), (-30, 66), (-4, 80)])
    k.stroke(top, w=8.5, a=.2, b=.1)
    k.stroke(jaw, w=7.5, a=.1, b=.3)
    k.loop(S(arc(-156, 4, 9, 20, 0, 360, 9)[:-1]), w=6)          # the flat round snout
    k.dot(*S([(-156, -4)])[0], 3.5 * s)
    k.dot(*S([(-156, 12)])[0], 3.5 * s)
    k.stroke(S([(-118, -20), (-126, -2), (-118, 16)]), w=3.5, a=.3, b=.3, op=.6)
    k.stroke(S([(-74, -18), (-86, -22), (-94, -14)]), w=4.5, a=.3, b=.4)
    k.stroke(S([(-30, -42), (-50, -84), (-88, -76), (-74, -50), (-56, -36)]), w=7, a=.15, b=.3)   # ear, tipped forward
    if tusk:
        k.stroke(S([(-120, 34), (-136, 12), (-130, -10)]), w=6, a=.6, b=.2)
    sil = top + S(arc(-156, 4, 9, 20, -90, 90, 5)) + jaw + S([(10, 40)])
    k.hide(sil + S([(-50, -84), (-88, -76)]))
    return sil


def head_ox(k, at, s=1.2, horns=True):
    S = _S(at, s)
    top = S([(0, 0), (-24, -40), (-64, -52), (-100, -38), (-120, -6), (-128, 30)])
    muzzle = S([(-128, 30), (-120, 54), (-98, 60), (-76, 56), (-50, 70), (-14, 90), (4, 104)])
    k.stroke(top, w=9, a=.2, b=.15)
    k.stroke(muzzle, w=8, a=.15, b=.3)
    k.dot(*S([(-118, 38)])[0], 5 * s)
    k.stroke(S([(-78, -18), (-92, -22), (-102, -12), (-90, -8), (-78, -18)]), w=4.2, a=.2, b=.2)
    k.dot(*S([(-91, -16)])[0], 4.5 * s)
    k.stroke(S([(-30, -40), (8, -52), (16, -30), (-14, -24)]), w=6.5, a=.2, b=.3)   # ear
    if horns:
        horn(k, S([(-58, -50)])[0], -150, L=70 * s, wd=20 * s, curve=-0.5)
    sil = top + muzzle[1:] + S([(14, 50)])
    k.hide(sil)
    return sil


def head_sheep(k, at, s=1.2, ears=2):
    S = _S(at, s)
    top = S([(0, 0), (-20, -36), (-56, -50), (-90, -40), (-124, -10), (-140, 14)])
    jaw = S([(-140, 14), (-134, 28), (-112, 34), (-80, 44), (-40, 62), (-6, 78)])
    k.stroke(top, w=8.5, a=.2, b=.15)
    k.stroke(jaw, w=7.5, a=.15, b=.3)
    k.dot(*S([(-134, 16)])[0], 4.5 * s)
    k.stroke(S([(-72, -20), (-86, -24), (-96, -16), (-84, -12), (-72, -20)]), w=4.2, a=.2, b=.2)
    k.dot(*S([(-85, -18)])[0], 4.5 * s)
    for i in range(ears):   # long soft ears, one after another
        o = i * 14
        k.stroke(S([(-40 + o, -40 + o * .2), (-4 + o * 1.4, -70 + o * 1.6), (14 + o * 1.3, -60 + o * 1.8), (-14 + o, -32)]), w=6.5 - i * .6, a=.15, b=.3, op=1 - i * .12)
    sil = top + jaw[1:] + S([(10, 40)])
    k.hide(sil)
    return sil


def wool(k, sil, n=16, seed=2, r=13, op=.7, skip=()):
    rnd = np.random.default_rng(seed)
    V = np.array(sil)
    probe = Ink(); probe.hidden = [V]
    pts = []
    for _ in range(600):
        x, y = rnd.uniform(V[:, 0].min(), V[:, 0].max()), rnd.uniform(V[:, 1].min(), V[:, 1].max())
        if not probe._outside(np.array([[x, y]]))[0] and all(math.hypot(x - a, y - b) > r * 3 for a, b in pts) and min(np.hypot(*(V - (x, y)).T)) > r * 1.6:
            pts.append((x, y))
            k.stroke(arc(x, y, r, r * .8, 160, 400, 6) + [(x + r * .3, y)], w=3.4, a=.3, b=.5, op=op, skip=skip)
        if len(pts) >= n:
            break


def head_dragon(k, at, s=1.0):
    """Chinese dragon head facing left; at = back of the head."""
    S = _S(at, s)
    top = S([(0, 0), (-30, -30), (-70, -40), (-110, -30), (-150, -30), (-176, -20), (-186, -4)])
    jaw = S([(-186, -4), (-176, 8), (-140, 14), (-110, 20), (-150, 34), (-120, 50), (-70, 50), (-20, 40), (6, 30)])
    k.stroke(top, w=8.5, a=.15, b=.15)
    k.stroke(jaw, w=7.5, a=.15, b=.3)
    k.stroke(S([(-96, -22), (-112, -30), (-124, -20), (-110, -14), (-96, -22)]), w=4.5, a=.2, b=.2)
    k.dot(*S([(-111, -22)])[0], 5 * s)
    k.stroke(S([(-84, -36), (-104, -48), (-126, -40)]), w=4.5, a=.2, b=.5, op=.9)   # brow
    k.dot(*S([(-180, -10)])[0], 5 * s)
    k.stroke(S([(-150, 22), (-130, 24)]), w=3, op=.7)                                 # teeth line
    sil = top + jaw[1:]
    k.hide(sil + S([(10, 0)]))
    # antlers
    for dx, ang in ((-50, -120), (-30, -100)):
        b = S([(dx, -34)])[0]
        F = frame(b, ang)
        k.stroke([F(0, 0), F(50 * s, 6 * s), F(100 * s, -6 * s)], w=6.5, a=.1, b=.5)
        k.stroke([F(50 * s, 6 * s), F(70 * s, 30 * s)], w=5, a=.1, b=.6)
    # whiskers and mane
    for i, (p, q) in enumerate((((-176, 0), (-240, 30)), ((-172, 10), (-220, 70)))):
        a = S([p])[0]
        b = S([q])[0]
        k.stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 20 * s), b, (b[0] + 20 * s, b[1] + 24 * s)], w=4, a=.1, b=.8)
    for i in range(6):
        a = S([(-10 + i * 4, -10 + i * 10)])[0]
        k.stroke([a, (a[0] + 60 * s, a[1] - 20 * s + i * 4 * s), (a[0] + 90 * s, a[1] + 10 * s)], w=4.5, a=.2, b=.7, op=.85)
    return sil


def serpent(k, pts, wd=36, scales=True, taper=0.85, w=7.5):
    f = lambda u: wd * (1 - taper * u ** 1.4) + 2
    L, R, P = tube(k, pts, f, w=w)
    if scales:
        me = (len(k.hidden) - 1,)
        for i in range(3, 46):
            u = i / 50
            if i % 2 == 0:
                a, b, c = P(u, f(u) * .75), P(u + 0.01, 0), P(u, -f(u) * .75)
                k.stroke([a, b, c], w=2.6, a=.3, b=.3, op=.5, skip=me)
    return P


def sun(k, x, y, r=22, rays=8, op=1.0):
    k.loop(arc(x, y, r, r, 0, 360, 9)[:-1], w=4.5, op=op)
    for i in range(rays):
        a = math.radians(i * 360 / rays + 10)
        k.stroke([(x + (r + 8) * math.cos(a), y + (r + 8) * math.sin(a)), (x + (r + 18) * math.cos(a), y + (r + 18) * math.sin(a))], w=3.2, a=.3, b=.5, op=op * .8)


def crescent(k, x, y, r=20, ang=0, op=1.0):
    pts = arc(x, y, r, r, 60 + ang, 300 + ang, 7) + arc(x + r * 0.45 * math.cos(math.radians(ang + 180)), y + r * 0.45 * math.sin(math.radians(ang + 180)), r * .75, r * .75, 270 + ang, 90 + ang, 6)
    k.stroke(pts, w=3.8, a=.15, b=.15, op=op)


def snowflake(k, x, y, r=18, op=.85):
    for i in range(3):
        a = math.radians(i * 60 + 90)
        k.stroke([(x - r * math.cos(a), y - r * math.sin(a)), (x + r * math.cos(a), y + r * math.sin(a))], w=3.2, a=.1, b=.1, op=op)
        for sgn in (1, -1):
            cx, cy = x + sgn * r * .6 * math.cos(a), y + sgn * r * .6 * math.sin(a)
            for d in (-40, 40):
                b = a + math.radians(d) + (0 if sgn > 0 else math.pi)
                k.stroke([(cx, cy), (cx + r * .35 * math.cos(b), cy + r * .35 * math.sin(b))], w=2.6, op=op)


def leaf(k, x, y, s=1.0, ang=0, op=.85):
    F = frame((x, y), ang)
    pts = [F(0, 0), F(20 * s, -10 * s), F(44 * s, 0), F(20 * s, 10 * s), F(0, 0)]
    k.stroke(pts, w=3.6, a=.1, b=.1, op=op)
    k.stroke([F(0, 0), F(40 * s, 0)], w=2.4, op=op * .7)
