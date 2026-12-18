"""A standing woman in a long robe with wide sleeves and a floating scarf, facing right,
in the manner of 白描 figure painting. lady() returns anchors for the card to add props."""
import math
from ink import *
from parts import ribbon, tube


def lady(k, x=0, y=0, s=1.0, arms='hold', hair='bun', tilt=-10, scarf=True, skirt=1.0, sway=0.0, face_up=0):
    """x, y shift the whole figure (designed with the head near (472, 200), hem at y 900)."""
    def P(pts):
        return [(x + 500 + (px - 500) * s + sway * (py - 900) * -0.15, y + 900 + (py - 900) * s) for px, py in pts]
    H = (472, 200)
    def hd(pts):
        pts = [(px, py - 118) for px, py in pts]
        return P(move(move(pts, rot=tilt - face_up, cx=H[0], cy=H[1]), s=0.86, cx=470, cy=254))
    A = {}
    face = hd([(494, 258), (503, 272), (507, 286), (509, 293), (519, 308), (512, 313), (515, 320), (510, 325), (513, 331), (507, 337), (509, 347), (496, 357), (476, 361)])
    skull = hd([(494, 258), (468, 250), (440, 260), (426, 290), (430, 328), (448, 354)])
    k.stroke(face, w=6.5, a=.15, b=.3)
    k.stroke(skull, w=8, a=.2, b=.3)
    k.stroke(hd([(486, 292), (496, 296), (504, 293)]), w=4.5, a=.3, b=.3)
    k.stroke(hd([(480, 278), (494, 276), (506, 281)]), w=3.5, a=.3, b=.4, op=.85)
    k.stroke(hd([(450, 300), (444, 318), (452, 334)]), w=3.5, a=.3, b=.4, op=.7)
    A['mouth'] = hd([(518, 324)])[0]
    A['crown'] = hd([(456, 220)])[0]
    A['ear'] = hd([(448, 326)])[0]
    A['nape'] = hd([(440, 338)])[0]
    hid = face + skull[::-1]
    if hair == 'bun':
        bun = hd([(442, 250), (430, 226), (446, 204), (474, 204), (486, 226), (474, 250)])
        k.stroke(bun, w=7.5, a=.2, b=.3)
        k.stroke(hd([(450, 228), (464, 214), (478, 222)]), w=3.5, a=.3, b=.3, op=.8)
        k.stroke(hd([(410, 222), (500, 206)]), w=4, a=.1, b=.5)
        k.dot(*hd([(500, 206)])[0], 6 * s)
        k.hide(bun)
    k.hide(hid, smooth_it=False)
    if hair in ('bun', 'long', 'loose'):
        n = 2 if hair == 'bun' else 4
        for i in range(n):
            dx = i * 10
            k.stroke(P([(436 + dx, 220 + 0), (400 + dx, 280), (380 + dx * 1.5, 360), (360 + dx * 2, 440 + (60 if hair != 'bun' else 0))]), w=5 - i * .5, a=.15, b=.55, op=.9 - i * .1)
    # neck and shoulders
    k.stroke(P([(500, 244), (508, 270), (522, 282)]), w=6, a=.2, b=.2)
    # torso
    k.stroke(P([(452, 252), (430, 284), (424, 334), (440, 396)]), w=8, a=.15, b=.3)
    k.stroke(P([(540, 312), (534, 352), (512, 396)]), w=7, a=.2, b=.3)
    k.stroke(P([(472, 256), (492, 296), (520, 330)]), w=4.5, a=.2, b=.4, op=.85)   # collar
    # sash
    k.stroke(P([(436, 392), (476, 406), (518, 396)]), w=7, a=.1, b=.1)
    k.stroke(P([(440, 414), (478, 428), (514, 416)]), w=6, a=.1, b=.1)
    k.stroke(P([(478, 428), (474, 500), (484, 560)]), w=4, a=.2, b=.6, op=.8)       # the sash ends hanging
    k.stroke(P([(488, 428), (494, 494), (506, 540)]), w=4, a=.2, b=.6, op=.8)
    A['waist'] = P([(476, 410)])[0]
    A['shoulder'] = P([(522, 288)])[0]
    A['back'] = P([(430, 300)])[0]
    # arms and sleeves
    if arms == 'hold':      # hands folded at the chest, sleeves hanging
        sl = [(522, 286), (560, 330), (576, 400), (590, 470), (560, 520), (520, 500), (500, 450), (512, 380)]
        A['hand'] = P([(560, 380)])[0]
    elif arms == 'raise':   # one arm raised forward and up, the wide sleeve fallen to the elbow
        k.stroke(P([(522, 290), (556, 222), (594, 160)]), w=7.5, a=.2, b=.15)
        k.stroke(P([(546, 310), (590, 240), (608, 180), (612, 160)]), w=7, a=.2, b=.15)
        k.stroke(P([(592, 166), (604, 142), (620, 136)]), w=6, a=.2, b=.4)
        sl = [(560, 226), (610, 256), (650, 316), (660, 376), (636, 396), (612, 366), (600, 416), (570, 416), (556, 366), (540, 316)]
        A['hand'] = P([(612, 140)])[0]
    elif arms == 'out':     # arm held out in front, the sleeve hanging from it
        k.stroke(P([(522, 290), (590, 310), (650, 300)]), w=7.5, a=.2, b=.15)
        k.stroke(P([(650, 300), (672, 296), (686, 306), (668, 314), (650, 314)]), w=6, a=.2, b=.3)
        sl = [(526, 300), (600, 318), (640, 330), (640, 400), (600, 470), (566, 470), (560, 420), (540, 360)]
        A['hand'] = P([(686, 306)])[0]
    else:                   # 'down': arms resting, sleeves long
        sl = [(522, 286), (556, 340), (566, 430), (576, 520), (546, 556), (512, 530), (506, 440), (512, 360)]
        A['hand'] = P([(560, 520)])[0]
    sl = P(sl)
    k.stroke(sl[:5], w=7.5, a=.15, b=.2, belly=.12)
    k.stroke(sl[4:], w=6.5, a=.2, b=.3)
    k.stroke(P([(560, 360), (570, 430)]) if arms in ('hold', 'down') else P([(600, 330), (610, 390)]), w=4, a=.3, b=.4, op=.7)
    k.hide(sl)
    k.hide(P([(424, 280), (540, 300), (545, 380), (515, 430), (436, 430), (420, 350)]), smooth_it=False)
    # the long skirt, flaring to the ground, the hem trailing behind
    sk = skirt
    front = P([(514, 420), (530, 520), (552 + 20 * sk, 660), (580 + 30 * sk, 800), (604 + 40 * sk, 890)])
    back = P([(442, 420), (424, 540), (400 - 10 * sk, 680), (370 - 30 * sk, 820), (330 - 60 * sk, 900), (260 - 80 * sk, 906)])
    hem = P([(604 + 40 * sk, 890), (560, 900), (520, 884), (480, 900), (430, 886), (380, 902), (330 - 60 * sk, 900)])
    k.stroke(front, w=8, a=.1, b=.2, belly=.1)
    k.stroke(back, w=8, a=.1, b=.4, belly=.1)
    k.stroke(hem, w=6, a=.15, b=.2)
    for dx in (-30, 10, 50):   # folds
        k.stroke(P([(478 + dx * .3, 440), (480 + dx * .7, 600), (484 + dx, 760), (488 + dx * 1.2, 880)]), w=4, a=.3, b=.4, op=.6)
    k.hide(front + hem[1:] + back[::-1])
    A['hem'] = P([(480, 900)])[0]
    A['feet'] = P([(560, 900)])[0]
    if scarf:   # the floating scarf (披帛), over the arms and flowing behind
        ribbon(k, P([(440, 300), (370, 360), (330, 460), (360, 560), (300, 660), (220, 700), (180, 650)]), wd=13 * s, twists=1.8)
        ribbon(k, P([(536, 320), (600, 460), (660, 560), (720, 600), (760, 560)]), wd=12 * s, twists=1.4)
    return A
