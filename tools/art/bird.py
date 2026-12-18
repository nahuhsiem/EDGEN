"""Birds, side view facing left. bird() draws a body with head, beak, eye, folded or raised
wing, a tail and legs; returns anchors."""
import math
from ink import *
from parts import *


def bird(k, x=500, y=500, s=1.0, beak='short', crest=False, wing='folded', tail='short', legs='stand',
         neck=0.0, tilt=0.0, head=True, far_wing=True, eye=True):
    def S(pts):
        return move([(x + (px - 500) * s, y + (py - 500) * s) for px, py in pts], rot=tilt, cx=x, cy=y)
    A = {}
    hx, hy = 362 - neck * 40, 382 - neck * 80
    # body
    back = S([(hx + 28, hy + 14), (430 - neck * 10, 430), (520, 452), (600, 466), (648, 478)])
    front = S([(hx - 4, hy + 32), (372, 470 - neck * 20), (400, 528), (460, 566), (540, 568), (610, 530), (648, 494)])
    k.stroke(back, w=8.5, a=.15, b=.2)
    k.stroke(front, w=8, a=.2, b=.2, belly=.1)
    if head:
        hd = S(arc(hx, hy, 33, 31, -200, 120, 9))
        k.stroke(hd, w=8, a=.15, b=.2)
        if eye:
            k.dot(*S([(hx - 12, hy - 6)])[0], 5.5 * s)
            k.stroke(S([(hx - 2, hy - 6), (hx - 12, hy - 14), (hx - 22, hy - 6)]), w=3, a=.3, b=.3, op=.7)
        if beak == 'short':
            bk = S([(hx - 30, hy - 6), (hx - 62, hy + 4), (hx - 30, hy + 12)])
        elif beak == 'duck':
            bk = S([(hx - 36, hy - 4), (hx - 84, hy + 6), (hx - 80, hy + 16), (hx - 36, hy + 16)])
        else:   # long, slightly hooked
            bk = S([(hx - 34, hy - 10), (hx - 80, hy - 2), (hx - 88, hy + 10), (hx - 36, hy + 12)])
        k.stroke(bk, w=6.5, a=.15, b=.15)
        k.stroke(S([(hx - 30, hy + 4), (hx - 52, hy + 5)]), w=3, op=.7)
        if crest:
            for i, (dx, L) in enumerate(((-4, 70), (12, 84), (28, 66))):
                a = S([(hx + dx, hy - 34)])[0]
                b = S([(hx + dx + 22 + i * 10, hy - 34 - L)])[0]
                k.stroke([a, ((a[0] + b[0]) / 2 - 10, (a[1] + b[1]) / 2), b], w=4.5, a=.2, b=.6)
                k.dot(b[0], b[1], 5.5 * s)
        k.hide(hd + bk)
    A['head'] = S([(hx, hy)])[0]
    A['tail'] = S([(648, 486)])[0]
    A['shoulder'] = S([(440, 446)])[0]
    A['feet'] = S([(470, 690)])[0]
    # folded wing on the body
    if wing == 'folded':
        wg = S([(420, 450), (470, 452), (560, 470), (640, 500), (676, 520), (630, 524), (560, 512), (470, 500), (424, 480)])
        k.stroke(wg[:5], w=6.5, a=.1, b=.3)
        k.stroke(wg[4:], w=6, a=.2, b=.3)
        for i in range(3):
            a = S([(600 - i * 30, 498 - i * 6)])[0]
            b = S([(660 - i * 34, 520 - i * 4)])[0]
            k.stroke([a, b], w=3.2, a=.3, b=.4, op=.7)
        k.hide(wg)
    sil = back + front[::-1]
    k.hide(sil)
    A['skip'] = (len(k.hidden) - 1,)
    if legs == 'stand':
        for dx, op in ((0, 1), (40, .7)):
            top = S([(470 + dx, 560)])[0]
            knee = S([(480 + dx, 620)])[0]
            ft = S([(468 + dx, 690)])[0]
            k.stroke([top, knee, ft], w=6, a=.1, b=.1, op=op)
            for d in (-160, -110, -20):
                a = math.radians(d + tilt)
                k.stroke([ft, (ft[0] + 34 * s * math.cos(a) * (1 if d != -110 else 0.6), ft[1] + 10 * s + 6 * s * math.sin(a) * 0)], w=4.5, a=.1, b=.7, op=op)
    elif legs == 'tuck':
        a = S([(560, 556)])[0]
        k.stroke([a, (a[0] + 50 * s, a[1] + 20 * s), (a[0] + 80 * s, a[1] + 16 * s)], w=5, a=.1, b=.5, op=.8)
    return A


def plumes(k, root, angs, lens, wd=18, eyes=True, wave=26, stars=False):
    """Long flowing tail plumes (phoenix), each a slim lobe with an eye near the end."""
    tips = []
    for a0, L in zip(angs, lens):
        pts, x, y = [], root[0], root[1]
        hs = []
        for i in range(31):
            u = i / 30
            h = math.radians(a0 + wave * math.sin(2 * math.pi * 0.9 * u) + 30 * u)
            pts.append((x, y)); hs.append(h)
            x += math.cos(h) * L / 30
            y += math.sin(h) * L / 30
        def f(u):
            return wd * (0.15 + 0.85 * math.sin(math.pi * min(u, 1) ** 1.6)) / 2 + 1
        Lt, Rt, P = tube(k, pts[::3] + [pts[-1]], f, w=5.5, ends=(False, True))
        if eyes:
            ex, ey = P(0.78, 0)
            k.stroke(arc(ex, ey, wd * 0.35, wd * 0.35, 0, 330, 8), w=3.2, a=.1, b=.1, op=.85, skip=(len(k.hidden) - 1,))
        tips.append(pts[-1])
        if stars:
            hx, hy = math.cos(hs[-1]), math.sin(hs[-1])
            k.star(pts[-1][0] + hx * 30, pts[-1][1] + hy * 30, 14)
    return tips


def head_bird(k, hx, hy, s=1.0, beak='short', open_=False, crest=False, eye=True, look=0):
    def S(pts):
        return move([(hx + px * s, hy + py * s) for px, py in pts], rot=look, cx=hx, cy=hy)
    hd = S(arc(0, 0, 33, 31, -200, 160, 10))
    k.stroke(hd, w=7.5, a=.15, b=.2)
    if eye:
        k.dot(*S([(-12, -6)])[0], 5 * s)
    if open_:
        bk = S([(-30, -8), (-64, -6), (-30, 2)]) ; bk2 = S([(-30, 6), (-58, 16), (-30, 12)])
        k.stroke(bk, w=6, a=.15, b=.15); k.stroke(bk2, w=5.5, a=.15, b=.15)
        bk = bk + bk2[::-1]
    else:
        bk = S([(-30, -6), (-62, 4), (-30, 12)]) if beak == 'short' else S([(-30, -4), (-78, 6), (-74, 16), (-30, 16)])
        k.stroke(bk, w=6, a=.15, b=.15)
    if crest:
        k.stroke(S([(0, -30), (16, -70), (34, -56)]), w=4.5, a=.2, b=.6)
    k.hide(hd + bk)
    return hd


def fish(k, x=500, y=500, s=1.0, L=420, D=150, scales=True, whisker=True, tilt=0, tailfin=True, head=True):
    """A carp facing left, centred at x, y. Returns anchors (back = dorsal, side, tail)."""
    def S(pts):
        return move([(x + px * s, y + py * s) for px, py in pts], rot=tilt, cx=x, cy=y)
    h = D / 2
    top = S([(-L / 2, 0), (-L * .42, -h * .7), (-L * .25, -h), (0, -h * 1.02), (L * .25, -h * .75), (L * .42, -h * .3)])
    bot = S([(-L / 2, 0), (-L * .42, h * .6), (-L * .25, h * .9), (0, h * .95), (L * .25, h * .7), (L * .42, h * .28)])
    k.stroke(top, w=8.5, a=.1, b=.2)
    k.stroke(bot, w=8, a=.1, b=.2)
    if head:
        k.stroke(S([(-L * .3, -h * .92), (-L * .26, 0), (-L * .3, h * .82)]), w=5.5, a=.2, b=.3, op=.9)   # gill
        k.dot(*S([(-L * .4, -h * .25)])[0], 6 * s)
        k.stroke(S([(-L * .5, 2), (-L * .44, 6)]), w=3.5)
        if whisker:
            k.stroke(S([(-L * .47, 8), (-L * .56, 30), (-L * .6, 50)]), w=3, a=.2, b=.8, op=.8)
    sil = top + bot[::-1]
    k.hide(sil)
    me = (len(k.hidden) - 1,)
    if scales:
        for c in range(4):
            for r in range(-1, 2):
                cx_, cy_ = -L * .18 + c * L * .14, r * h * .45 + (c % 2) * h * .2
                if abs(cy_) < h * .7:
                    k.stroke(S(arc(cx_, cy_, h * .2, h * .22, 100, 260, 5)), w=3.2, a=.3, b=.3, op=.6, skip=me)
    A = {'dorsal': S([(0, -h)])[0], 'side': S([(-L * .12, h * .1)])[0], 'tail': S([(L * .42, 0)])[0], 'sil': sil, 'skip': me,
         'head': S([(-L / 2, 0)])[0]}
    if tailfin:
        T = A['tail']
        tf = S([(L * .42, -h * .3), (L * .55, -h * .9), (L * .66, -h * 1.1), (L * .6, -h * .2), (L * .58, 0), (L * .62, h * .3), (L * .66, h * 1.0), (L * .55, h * .8), (L * .42, h * .28)])
        k.stroke(tf, w=7, a=.15, b=.15)
        for t in (-.5, 0, .5):
            k.stroke(S([(L * .44, t * h * .3), (L * .6, t * h * 1.3)]), w=3, a=.3, b=.5, op=.6)
        k.hide(tf)
    # fins
    k.stroke(S([(-L * .05, -h * .98), (L * .08, -h * 1.4), (L * .22, -h * .8)]), w=5.5, a=.2, b=.3, op=.9)
    k.stroke(S([(-L * .18, h * .9), (-L * .12, h * 1.3), (-L * .04, h * .94)]), w=5, a=.2, b=.3, op=.9)
    return A
