import math
from ink import *

k = Ink()
# ---- 女娲: woman above, serpent below, raising a stone of five colours to mend the sky ----
# the stone in her hands, and the hands
SX, SY = 646, 196
gem = [(SX - 6, SY - 50), (SX + 40, SY - 22), (SX + 34, SY + 30), (SX - 16, SY + 44), (SX - 44, SY + 4)]
k.loop(gem, w=6.5)
k.stroke([(SX - 22, SY - 20), (SX - 6, SY - 30), (SX + 12, SY - 26)], w=3.5, a=.3, b=.4, op=.8)   # a glint
k.hide(gem)
for i in range(10):   # light coming off it
    t = math.radians(-90 + i * 36 + 8)
    r0, r1 = 64, 64 + (22 if i % 2 else 34)
    k.stroke([(SX + r0 * math.cos(t), SY + r0 * math.sin(t)), (SX + r1 * math.cos(t), SY + r1 * math.sin(t))], w=4, a=.4, b=.6, op=.75)
# hands cradling it from below
k.stroke([(594, 270), (602, 246), (618, 236), (630, 242)], w=6.5, a=.2, b=.35)
k.stroke([(606, 262), (622, 252), (640, 250)], w=5, a=.3, b=.5, op=.9)
k.stroke([(692, 236), (684, 258), (664, 266), (648, 262)], w=6, a=.2, b=.4)
k.hide([(590, 275), (600, 240), (640, 236), (695, 230), (690, 262), (640, 280)], smooth_it=False)

# head: profile facing right, tilted up toward the stone
H = (472, 318)
def hd(pts):
    return move(move(pts, rot=-16, cx=H[0], cy=H[1]), s=0.86, cx=470, cy=372)
face = hd([(494, 258), (503, 272), (507, 286), (509, 293), (519, 308), (512, 313), (515, 320), (510, 325), (513, 331), (507, 337), (509, 347), (496, 357), (476, 361)])
k.stroke(face, w=6.5, a=.15, b=.3)
skull = hd([(494, 258), (468, 250), (440, 260), (426, 290), (430, 328), (448, 354)])
k.stroke(skull, w=8, a=.2, b=.3)
k.stroke(hd([(486, 292), (496, 296), (504, 293)]), w=4.5, a=.3, b=.3)   # closed eye
k.stroke(hd([(480, 278), (494, 276), (506, 281)]), w=3.5, a=.3, b=.4, op=.85)  # brow
k.stroke(hd([(450, 300), (444, 318), (452, 334)]), w=3.5, a=.3, b=.4, op=.7)   # ear
# hair: a high bun with a pin, and long hair flowing back
bun = hd([(442, 250), (430, 226), (446, 204), (474, 204), (486, 226), (474, 250)])
k.stroke(bun, w=7.5, a=.2, b=.3)
k.stroke(hd([(450, 228), (464, 214), (478, 222)]), w=3.5, a=.3, b=.3, op=.8)
k.stroke(hd([(410, 222), (500, 206)]), w=4, a=.1, b=.5)                 # hairpin
k.dot(*hd([(500, 206)])[0], 6)
k.hide(face + skull[::-1], smooth_it=False)
k.hide(bun)
for dx, dy, w in ((0, 0, 5.5), (14, 10, 4.5), (-10, 18, 4)):   # long hair, falling and blown back
    k.stroke([(440 + dx, 338 + dy), (416 + dx, 400 + dy), (380 + dx, 450 + dy), (330 + dx, 480 + dy), (282 + dx, 470 + dy)], w=w, a=.15, b=.55, op=.9)

# near arm raised: forearm bare, the wide sleeve fallen to the elbow and hanging down
k.stroke([(520, 398), (556, 330), (594, 270)], w=7.5, a=.2, b=.15)          # top of the arm
k.stroke([(548, 420), (590, 352), (608, 296), (612, 270)], w=7, a=.2, b=.15)         # under the arm
# far arm, mostly hidden
sleeve = [(560, 330), (610, 360), (650, 420), (660, 480), (636, 500), (612, 470), (600, 520), (570, 520), (556, 470), (540, 420)]
k.stroke(sleeve[:6], w=7.5, a=.15, b=.2, belly=.15)
k.stroke(sleeve[5:], w=6.5, a=.2, b=.3)
k.stroke([(578, 380), (600, 440), (598, 500)], w=4, a=.3, b=.4, op=.7)
k.hide(sleeve)

# torso in a cross-collared robe
k.stroke([(500, 362), (512, 390), (522, 400)], w=6, a=.2, b=.2)           # throat to shoulder
k.stroke([(452, 368), (430, 400), (424, 450), (440, 512)], w=8, a=.15, b=.3)  # back
k.stroke([(540, 430), (534, 470), (512, 512)], w=7, a=.2, b=.3)            # front
k.stroke([(472, 372), (492, 412), (520, 446)], w=4.5, a=.2, b=.4, op=.85)  # collar
k.stroke([(498, 366), (500, 404)], w=4, a=.3, b=.4, op=.7)
# sash
k.stroke([(436, 508), (476, 522), (518, 512)], w=7, a=.1, b=.1)
k.stroke([(440, 530), (478, 544), (514, 532)], w=6, a=.1, b=.1)
k.hide([(424, 380), (540, 400), (545, 470), (515, 540), (436, 535), (420, 450)], smooth_it=False)
# ribbons from the sash, floating
ribbon(k, [(450, 528), (380, 570), (300, 560), (230, 590), (200, 650), (230, 690)], wd=15, twists=1.6)
ribbon(k, [(505, 532), (580, 580), (640, 570), (700, 610), (720, 670)], wd=13, twists=1.3)

# the serpent body: from the hips down, swinging left, then curling right into a coil
def tw(u):
    return 46 * (1 - u) ** 0.8 + 3
L, R, P = tube(k, [(478, 540), (500, 620), (470, 700), (390, 760), (380, 830), (460, 870), (570, 860), (640, 810), (620, 760), (575, 760), (560, 795)], tw, w=7.5)
for i in range(4, 36):
    u = i / 40
    a, b, c = P(u, tw(u) * .8), P(u + 0.012, 0), P(u, -tw(u) * .8)
    if i % 2 == 0:
        k.stroke([a, b, c], w=2.8, a=.3, b=.3, op=.55)

# the crack in the sky, and five stars mending it
k.stroke([(700, 70), (742, 110), (730, 140), (790, 160), (780, 200), (850, 230), (840, 270), (900, 300)], w=4, a=.2, b=.3, op=.7)
for x, y in ((742, 110), (790, 160), (850, 230), (900, 300), (700, 70)):
    k.star(x + 14, y - 10, 16)
fit(k, margin=60)
out(k, 'nw')
