"""A walking feline drawn by hand once, facing left; stretched for other cat-like animals.

feline(k, body=1.0, legs=1.0, depth=1.0) returns anchors. The head is drawn separately
(head_* functions) at A['head'], the tail at A['tail'].
"""
import math
from ink import *

# hand-placed points, 1000 box. Torso spans x 340..690; ground y 745.
NECK_TOP = [(300, 372), (335, 392), (365, 404)]
BACK = [(365, 404), (420, 414), (490, 424), (560, 410), (620, 408), (668, 424), (690, 440)]
BUTT = [(690, 440), (702, 478), (700, 520), (684, 560)]
HIND_N_BACK = [(684, 560), (694, 606), (724, 652), (730, 700), (734, 736)]       # near hind leg, back edge
HIND_N_FRONT = [(702, 738), (702, 694), (686, 656), (640, 604), (614, 560)]      # near hind leg, front edge
BELLY = [(614, 560), (566, 536), (490, 556), (420, 572)]
FRONT_N_BACK = [(420, 566), (402, 622), (380, 680), (370, 736)]                  # near fore leg, back edge
FRONT_N_FRONT = [(338, 738), (346, 690), (350, 630), (346, 574)]                 # near fore leg, front edge
CHEST = [(346, 574), (318, 524), (300, 472), (294, 440)]
PAW_HN = (702, 738, 734, 736)
PAW_FN = (338, 738, 370, 736)
# far legs (behind), as outlines
FAR_FRONT = [[(452, 566), (468, 630), (496, 690), (512, 736)], [(482, 738), (468, 692), (440, 634), (430, 590)]]
FAR_HIND = [[(604, 590), (606, 644), (618, 694), (626, 736)], [(596, 738), (588, 696), (578, 650), (572, 600)]]
THIGH = [(664, 452), (640, 500), (630, 548), (636, 590)]
SHOULDER = [(392, 430), (372, 480), (380, 530)]


def _tf(body, legs, depth):
    def T(pts):
        out = []
        for x, y in pts:
            # stretch the torso around its middle, the legs below the belly, the depth around the spine
            if 380 < x < 660:
                x = 520 + (x - 520) * body
            elif x >= 660:
                x = x + 140 * (body - 1)
            else:
                x = x - 140 * (body - 1)
            if y > 566:
                y = 566 + (y - 566) * legs
            elif y > 410:
                y = 410 + (y - 410) * depth
            out.append((x, y))
        return out
    return T


def feline(k, body=1.0, legs=1.0, depth=1.0, far=True, paws=True, legless=False):
    T = _tf(body, legs, depth)
    if legless:   # body only: the card adds its own legs (夔 has one)
        out = NECK_TOP + BACK[1:] + BUTT[1:] + [(676, 590), (630, 612), (540, 620), (440, 612), (370, 590)] + CHEST[1:]
        k.stroke(T(NECK_TOP + BACK[1:]), w=10, a=.1, b=.15, belly=.1)
        k.stroke(T(BUTT + [(676, 590), (630, 612), (540, 620), (440, 612), (370, 590)] + CHEST[1:]), w=8.5, a=.1, b=.2)
        sil = T(out)
        k.hide(sil, smooth_it=False)
        return {'head': T([(300, 372)])[0], 'tail': T([(690, 440)])[0], 'withers': T([(380, 408)])[0], 'back': T([(520, 418)])[0],
                'hip': T([(640, 410)])[0], 'belly': T([(520, 610)])[0], 'sil': sil, 'T': T, 'skip': (len(k.hidden) - 1,)}
    # near legs and belly first, so the far legs hide behind them
    k.stroke(T(NECK_TOP + BACK[1:]), w=10, a=.1, b=.15, belly=.1)
    k.stroke(T(BUTT + HIND_N_BACK), w=8.5, a=.1, b=.12)
    k.stroke(T(HIND_N_FRONT + BELLY[1:]), w=7.5, a=.12, b=.3)
    k.stroke(T(FRONT_N_BACK), w=7.5, a=.25, b=.12)
    k.stroke(T(FRONT_N_FRONT + CHEST[1:]), w=8.5, a=.12, b=.2)
    k.stroke(T(THIGH), w=5, a=.3, b=.4, op=.8)
    k.stroke(T(SHOULDER), w=4.5, a=.3, b=.4, op=.7)
    for (x0, y0, x1, y1) in (PAW_HN, PAW_FN):
        (a, b), (c, d) = T([(x0, y0), (x1, y1)])
        k.stroke([(c, d), (a - 18, b + 2), (a - 24, b + 10), (c + 4, d + 10)], w=6.5, a=.1, b=.1)
        k.stroke([(a + 2, b + 2), (a + 1, b + 10)], w=3.5, op=.8)
    sil = T(NECK_TOP + BACK[1:] + BUTT[1:] + HIND_N_BACK[1:] + HIND_N_FRONT + BELLY[1:] + FRONT_N_BACK[1:] + FRONT_N_FRONT + CHEST[1:])
    k.hide(sil, smooth_it=False)
    body_i = len(k.hidden) - 1
    if far:
        for leg, ft in ((FAR_FRONT, (482, 738, 512, 736)), (FAR_HIND, (596, 738, 626, 736))):
            k.stroke(T(leg[0]), w=6, a=.3, b=.1, op=.55)
            k.stroke(T(leg[1]), w=6, a=.1, b=.3, op=.55)
            (a, b), (c, d) = T([ft[:2], ft[2:]])
            k.stroke([(c, d), (a - 16, b + 2), (a - 20, b + 10), (c + 4, d + 10)], w=5.5, a=.1, b=.1, op=.55)
    A = {'head': T([(300, 372)])[0], 'tail': T([(690, 440)])[0], 'withers': T([(380, 408)])[0],
         'back': T([(520, 418)])[0], 'hip': T([(640, 410)])[0], 'ground': T([(0, 745)])[0][1], 'sil': sil, 'T': T, 'skip': (body_i,)}
    return A


def head_feline(k, at, s=1.2, ears=2, eye=True, one_eye=False, white=False, mane=False, face=None):
    """Cat-like head facing left; at = where the top of the neck meets it."""
    x, y = at
    S = lambda pts: [(x + px * s, y + py * s) for px, py in pts]
    top = S([(0, 0), (-10, -34), (-40, -56), (-84, -54), (-112, -34), (-124, -10), (-136, 2)])
    muzzle = S([(-136, 2), (-134, 16), (-120, 26), (-104, 30), (-96, 42), (-72, 50), (-40, 58), (-6, 72)])
    k.stroke(top, w=8.5, a=.2, b=.15)
    k.stroke(muzzle, w=7.5, a=.15, b=.3)
    k.dot(*S([(-134, 4)])[0], 6 * s)
    k.stroke(S([(-128, 20), (-112, 22)]), w=3.5, op=.8)
    if one_eye:
        k.stroke(S([(-64, -18), (-80, -24), (-96, -14), (-82, -4), (-64, -10)]), w=4.5, a=.2, b=.2)
        k.dot(*S([(-82, -13)])[0], 5 * s)
    elif eye:
        k.stroke(S([(-74, -20), (-88, -26), (-102, -16), (-88, -12), (-74, -20)]), w=4.2, a=.2, b=.2)
        k.dot(*S([(-90, -19)])[0], 4.5 * s)
    ear = [(-48, -54), (-44, -108), (-12, -44)]
    k.stroke(S(ear), w=7, a=.2, b=.3)
    k.stroke(S([(-38, -62), (-36, -92)]), w=3.2, a=.3, b=.3, op=.7)
    if ears > 1:
        k.stroke(S([(-12, -44), (2, -96), (10, -26)]), w=6.5, a=.2, b=.3, op=.85)
    k.stroke(S([(-50, 14), (-28, 28), (-14, 52)]), w=4, a=.3, b=.4, op=.6)  # cheek
    if white:
        k.stroke(S([(2, -8), (-4, 26), (8, 60)]), w=4, a=.3, b=.3, op=.6)
    for dy in (14, 24):
        k.stroke(S([(-112, dy + 8), (-160, dy - 2 + (dy - 14))]), w=2.4, a=.1, b=.8, op=.55)
    sil = top + muzzle[1:] + S([(10, 40)])
    k.hide(sil + S([(-44, -108), (2, -96)]))
    if mane:
        for i in range(7):
            t = i / 6
            a = S([(10 + 40 * t, -20 + 50 * t)])[0]
            b = S([(48 + 44 * t, -42 + 50 * t)])[0]
            k.stroke([a, b], w=4.5, a=.3, b=.7, op=.85)
    return sil
