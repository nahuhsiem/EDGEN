import math
from ink import *

k = Ink()
cx, cy = 500, 520
# the sack-like body: round, fuller at the bottom, no face
body = [(500, 360), (590, 380), (655, 440), (672, 530), (640, 615), (565, 662), (500, 670), (435, 662), (360, 615), (328, 530), (345, 440), (410, 380)]
k.stroke(body[9:] + body[:5], w=10, a=.15, b=.15, belly=.1)
k.stroke(body[4:10], w=10, a=.15, b=.15, belly=.1)
# soft folds of the sack
k.stroke([(420, 420), (470, 395), (540, 398)], w=5, a=.3, b=.4, op=.85)
k.stroke([(372, 560), (420, 610), (488, 632)], w=5, a=.4, b=.4, op=.8)
k.stroke([(612, 470), (628, 530), (610, 585)], w=4.5, a=.4, b=.4, op=.7)
k.hide(body)
# four wings: an upper pair raised, a lower pair held out
for sx in (1, -1):
    up = -90 + sx * 62
    fan_wing(k, (500 + sx * 120, 430), -90 + sx * 30, 300, nf=6, spread=58, side=sx, w=6.5)
    fan_wing(k, (500 + sx * 150, 510), -90 + sx * 78, 230, nf=5, spread=40, side=sx, w=6)
# six legs, dancing: bird-like, the outer ones kicked up
def leg(hip, knee, ankle, foot_ang):
    k.stroke([hip, knee, ankle], w=8.5, a=.1, b=.15, belly=.15)
    for d in (-32, 0, 32):
        a = math.radians(foot_ang + d)
        k.stroke([ankle, (ankle[0] + 34 * math.cos(a), ankle[1] + 34 * math.sin(a))], w=5.5, a=.1, b=.7)
feet = []
def legs(hip, knee, ankle, fa):
    leg(hip, knee, ankle, fa)
    feet.append((ankle, fa))
legs((392, 642), (300, 712), (232, 690), 195)    # left, kicked out
legs((608, 642), (700, 712), (768, 690), -15)    # right, kicked out
legs((432, 660), (372, 745), (390, 815), 105)    # left, stepping
legs((568, 660), (632, 735), (662, 800), 55)     # right, stepping
legs((474, 670), (468, 762), (492, 818), 118)     # inner left, bent like a dancer
legs((526, 670), (556, 766), (556, 850), 70)     # inner right, on tiptoe
# each foot dances on a star
for (x, y), fa in feet:
    r = math.radians(fa)
    k.star(x + 62 * math.cos(r), y + 62 * math.sin(r), 13)
fit(k, margin=70)
out(k, 'dj')
