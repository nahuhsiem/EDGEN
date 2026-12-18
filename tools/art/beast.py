"""Four-legged animals, side view, facing left, walking. One body, many heads and tails.

beast(k, kind=..., ...) draws and returns anchors (head, tail root, back, shoulder) so a card
script can add wings, horns, patterns, more tails, a human face.
"""
import math
from ink import *

KINDS = {
    #          body length, depth, leg length, neck rise, leg width, foot
    'cat':    dict(L=330, D=120, H=150, nk=60, lw=30, foot='paw'),
    'leopard': dict(L=380, D=125, H=170, nk=60, lw=32, foot='paw'),
    'tiger':  dict(L=400, D=150, H=170, nk=55, lw=40, foot='paw'),
    'dog':    dict(L=320, D=125, H=190, nk=80, lw=28, foot='paw'),
    'horse':  dict(L=360, D=150, H=250, nk=150, lw=26, foot='hoof'),
    'sheep':  dict(L=300, D=150, H=170, nk=70, lw=24, foot='hoof'),
    'pig':    dict(L=320, D=170, H=110, nk=20, lw=30, foot='hoof'),
    'ox':     dict(L=390, D=190, H=170, nk=30, lw=40, foot='hoof'),
    'fox':    dict(L=320, D=110, H=170, nk=60, lw=26, foot='paw'),
}


def limb(k, pts, wds, foot='paw', w=7, op=1.0, hide=True):
    """A leg through pts with half-widths wds (one per point)."""
    n = len(pts) - 1
    def f(u):
        i = min(int(u * n), n - 1)
        t = u * n - i
        return (wds[i] * (1 - t) + wds[i + 1] * t)
    Lft, R, P = tube(k, pts, f, w=w, hide=False, ends=(False, True), op=op)
    fx, fy = pts[-1]
    r = wds[-1]
    if foot == 'paw':
        paw = [(fx + r, fy - 4), (fx - r * 1.6, fy - 2), (fx - r * 2.0, fy + 8), (fx + r * 1.2, fy + 9)]
        k.stroke(paw, w=w * 0.85, a=.15, b=.2, op=op)
        k.stroke([(fx - r * 0.9, fy + 1), (fx - r * 1.0, fy + 8)], w=w * 0.45, op=op * .8)
        extra = [(fx - r * 2.0, fy + 9), (fx + r * 1.2, fy + 9)]
    else:
        hoof = [(fx - r * 1.0, fy - 14), (fx - r * 1.3, fy + 9), (fx + r * 1.2, fy + 9), (fx + r * 1.0, fy - 14)]
        k.stroke(hoof, w=w * 0.85, a=.1, b=.1, op=op)
        extra = hoof[1:3]
    if hide:
        k.hide(Lft + extra + R[::-1], smooth_it=False)


def beast(k, kind='cat', x=500, y=520, s=1.0, pose=0, legs=True, far=True, tuck=None, hump=0.0):
    """Body centred at (x, y), facing left, walking. Returns anchors:
    neck (top of the neck, where the head goes), rump (tail root), withers, hip, ground, sil."""
    p = dict(KINDS[kind])
    L, D, H, nk, lw = p['L'] * s, p['D'] * s, p['H'] * s, p['nk'] * s, p['lw'] * s / 2
    ft = p['foot']
    tk = (0.28 if ft == 'paw' else 0.12) if tuck is None else tuck
    x0, x1 = x - L / 2, x + L / 2
    top, bot = y - D / 2, y + D / 2
    g = bot + H
    A = {'ground': g, 'L': L, 'D': D, 'H': H}
    A['withers'] = (x0 + L * 0.16, top - D * 0.06 - hump * D)
    A['neck'] = (x0 - L * 0.1, top - nk)
    A['rump'] = (x1 + L * 0.02, top + D * 0.12)
    A['hip'] = (x1 - L * 0.12, top + D * 0.05)
    st = 0.12 * L * (1 if pose == 0 else -1)
    def front(dx, sw, op):
        e = (x0 + L * 0.14 + dx, bot - D * 0.05)
        limb(k, [(e[0] + L * 0.02, e[1] - D * 0.35), e, (e[0] - sw * 0.5, bot + H * 0.55), (e[0] - sw, g)],
             [lw * 1.5, lw * 1.25, lw * 0.75, lw * 0.6], ft, op=op)
    def hind(dx, sw, op):
        hp = (x1 - L * 0.14 + dx, y - D * 0.1)
        stf = (x1 - L * 0.26 + dx + sw * 0.4, bot + H * 0.12)
        hock = (x1 - L * 0.08 + dx + sw * 0.6, bot + H * 0.6)
        limb(k, [hp, stf, hock, (hock[0] - L * 0.03 + sw * 0.1, g)], [lw * 2.3, lw * 1.2, lw * 0.7, lw * 0.6], ft, op=op)
    if legs:
        front(0, st, 1.0)
        hind(0, -st, 1.0)
    back = [A['neck'], (x0 + L * 0.0, top + D * 0.0), A['withers'], (x - L * 0.02, top + D * 0.05), (x1 - L * 0.16, top - D * 0.02), A['rump']]
    rumpl = [A['rump'], (x1 + L * 0.06, y), (x1 + L * 0.02, bot - D * 0.08)]
    under = [(x1 - L * 0.22, bot - D * tk), (x - L * 0.05, bot - D * tk * 0.35), (x0 + L * 0.2, bot + D * 0.02)]
    chest = [(x0 + L * 0.12, bot + D * 0.02), (x0 - L * 0.04, y + D * 0.22), (x0 - L * 0.08, y - D * 0.1), (A['neck'][0] + L * 0.03, A['neck'][1] + nk * 0.75 + D * 0.12)]
    k.stroke(back, w=9.5, a=.12, b=.15, belly=.1)
    k.stroke(rumpl, w=8.5, a=.1, b=.35)
    k.stroke(under, w=7, a=.3, b=.3)
    k.stroke(chest, w=8.5, a=.25, b=.2)
    # the thigh and the shoulder, a line each, for volume
    k.stroke([(x1 - L * 0.04, top + D * 0.22), (x1 - L * 0.2, y + D * 0.02), (x1 - L * 0.26, bot + D * 0.02)], w=5, a=.35, b=.4, op=.75)
    k.stroke([(x0 + L * 0.2, top + D * 0.15), (x0 + L * 0.08, y + D * 0.1)], w=4.5, a=.35, b=.4, op=.6)
    sil = back + rumpl[1:] + [(x1 - L * 0.22, bot), (x0 + L * 0.2, bot + D * 0.02)] + chest[1:]
    k.hide(sil)
    if legs and far:
        front(L * 0.07, -st, .7)
        hind(-L * 0.06, st, .7)
    A['sil'] = sil
    return A


# ---- heads (facing left; at = the top of the neck; s = scale) ----
def head_cat(k, at, s=1.0, ears=2, eye=True, white=False, mane=False, one_eye=False):
    x, y = at
    S = lambda pts: [(x + px * s, y + py * s) for px, py in pts]
    skull = S([(10, 30), (0, -10), (-30, -38), (-70, -42), (-100, -20), (-112, 8), (-100, 22), (-80, 34), (-50, 44), (-10, 52)])
    k.stroke(skull[:6], w=8, a=.2, b=.15)
    k.stroke(skull[5:], w=7, a=.15, b=.25)
    k.stroke(S([(-112, 8), (-104, 2)]), w=4)
    k.dot(*S([(-110, 4)])[0], 5 * s)
    k.stroke(S([(-100, 22), (-90, 30)]), w=3.5, op=.8)
    if one_eye:
        k.stroke(S([(-56, -22), (-74, -24), (-84, -14), (-70, -6), (-56, -12)]), w=4.5, a=.2, b=.2)
        k.dot(*S([(-71, -15)])[0], 5 * s)
    elif eye:
        k.stroke(S([(-62, -14), (-74, -18), (-84, -12)]), w=5, a=.3, b=.4)
    for i in range(ears):
        o = i * 26
        k.stroke(S([(-40 + o, -38), (-46 + o, -86), (-20 + o, -40)]), w=7, a=.2, b=.3, op=1 if i == 0 else .85)
    if white:  # a pale head: a soft line where the white ends
        k.stroke(S([(-6, -14), (-14, 12), (-6, 40)]), w=4, a=.3, b=.3, op=.6)
    k.stroke(S([(-90, 10), (-130, 2)]), w=2.5, a=.1, b=.8, op=.6)   # whiskers
    k.stroke(S([(-90, 16), (-128, 20)]), w=2.5, a=.1, b=.8, op=.6)
    k.hide(skull + S([(-46, -86), (0, -80)]))
    if mane:
        for i in range(6):
            t = i / 5
            a = S([(0 + 30 * t, -10 + 70 * t)])[0]
            b = S([(36 + 34 * t, -24 + 70 * t)])[0]
            k.stroke([a, b], w=4.5, a=.3, b=.7, op=.85)


def tail(k, root, pts, wd=14, bushy=False, w=7):
    """A tail from root through pts (absolute). Bushy = a fat lobe."""
    if bushy:
        f = lambda u: wd * (0.35 + 0.65 * math.sin(math.pi * min(u, 1) ** 0.7)) * (1 - 0.15 * u) if u < 0.97 else wd * 0.2
    else:
        f = lambda u: wd * (1 - 0.8 * u) / 2
    return tube(k, [root] + pts, f, w=w, ends=(False, True))
