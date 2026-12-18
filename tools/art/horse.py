"""A horse drawn by hand once, facing left, near foreleg raised. head=False leaves the head
to the card (A['poll'] = top of the neck)."""
import math
from ink import *

CREST = [(338, 262), (372, 304), (420, 368)]
BACK = [(420, 368), (500, 394), (600, 390), (680, 384), (712, 404)]
BUTT = [(712, 404), (724, 450), (714, 500), (700, 540)]
HN_B = [(700, 540), (714, 612), (708, 700), (712, 736), (718, 760)]
HN_F = [(688, 760), (688, 736), (690, 700), (690, 622), (652, 562), (630, 536)]
BELLY = [(630, 536), (540, 548), (466, 542), (444, 540)]
FN_B = [(444, 540), (436, 572), (410, 612), (384, 626), (380, 662), (396, 688)]   # raised: forearm forward, cannon folded back
FN_F = [(372, 690), (360, 660), (362, 618), (390, 590), (398, 560), (392, 522)]
CHEST = [(392, 522), (366, 468), (334, 392), (304, 330), (292, 306)]
FAR_F = [[(468, 548), (474, 640), (474, 720), (480, 760)], [(450, 760), (446, 720), (446, 640), (444, 580)]]
FAR_H = [[(650, 560), (640, 640), (626, 720), (626, 760)], [(598, 760), (600, 720), (610, 640), (612, 580)]]
HEAD = [(338, 262), (310, 252), (280, 266), (252, 300), (232, 330), (224, 348), (234, 360), (252, 362), (276, 348), (292, 306)]


def horse(k, head=True, mane=True, far=True, body=1.0):
    def T(pts):
        return [(x if x < 420 else 420 + (x - 420) * body, y) for x, y in pts]
    k.stroke(T(CREST + BACK[1:]), w=10, a=.08, b=.15, belly=.1)
    k.stroke(T(BUTT + HN_B), w=8.5, a=.1, b=.12)
    k.stroke(T(HN_F + BELLY[1:]), w=7.5, a=.1, b=.3)
    k.stroke(T(FN_B), w=7.5, a=.3, b=.1)
    k.stroke(T(FN_F + CHEST[1:]), w=8.5, a=.1, b=.2)
    for a, b in (((688, 760), (718, 760)),):
        (x0, y0), (x1, y1) = T([a, b])
        k.stroke([(x0 - 4, y0 - 16), (x0 - 6, y0 + 4), (x1 + 4, y1 + 4), (x1, y1 - 16)], w=6.5, a=.1, b=.1)
    k.stroke([(372, 690), (368, 712), (398, 708), (396, 688)], w=6.5, a=.1, b=.1)      # raised hoof
    k.stroke(T([(690, 430), (664, 480), (652, 540)]), w=5, a=.3, b=.4, op=.75)          # thigh
    k.stroke(T([(430, 404), (410, 460), (418, 510)]), w=4.5, a=.3, b=.4, op=.65)        # shoulder
    A = {'poll': (338, 262), 'tail': T([(712, 404)])[0], 'back': T([(540, 392)])[0], 'withers': (430, 372), 'hip': T([(660, 386)])[0], 'ground': 760}
    if head:
        k.stroke(HEAD[:7], w=8, a=.15, b=.15)
        k.stroke(HEAD[6:], w=7, a=.15, b=.3)
        k.stroke([(330, 254), (334, 214), (350, 256)], w=6.5, a=.2, b=.3)             # ear
        k.stroke([(280, 280), (292, 274), (300, 280), (290, 286), (280, 280)], w=4, a=.2, b=.2)   # eye
        k.dot(229, 343, 5)
        k.stroke([(266, 318), (284, 336), (270, 352)], w=4, a=.3, b=.4, op=.6)          # cheek
        k.hide(HEAD + [(334, 214)])
    sil = T(CREST + BACK[1:] + BUTT[1:] + HN_B[1:] + HN_F + BELLY[1:] + FN_B[1:] + FN_F + CHEST[1:])
    if mane:
        for i in range(8):
            t = i / 7
            x, y = 338 + (420 - 338) * t, 262 + (368 - 262) * t
            k.stroke([(x + 4, y - 4), (x + 40, y + 6 - 6 * math.sin(i)), (x + 62, y + 34)], w=4.5, a=.25, b=.7, op=.9)
    k.hide(sil, smooth_it=False)
    A['skip'] = (len(k.hidden) - 1,)
    A['sil'] = sil
    if far:
        for leg in (FAR_F, FAR_H):
            k.stroke(T(leg[0]), w=6, a=.3, b=.1, op=.55)
            k.stroke(T(leg[1]), w=6, a=.1, b=.3, op=.55)
            (a, b), (c, d) = T([leg[1][0], leg[0][-1]])
            k.stroke([(a - 4, b - 16), (a - 6, b + 4), (c + 4, d + 4), (c, d - 16)], w=5.5, a=.1, b=.1, op=.55)
    return A
