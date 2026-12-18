import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from bird import *
from parts import *
k = Ink()
# 幽鴳：样子像猴子，身上有花纹，爱笑，一看见人就躺下装睡
# lying on her side, head on her arm, eyes shut, smiling; the tail curls over
head = arc(300, 520, 60, 56, -200, 150, 10)
k.stroke(head, w=8, a=.15, b=.2)
k.stroke([(262, 520), (276, 528), (290, 522)], w=4.5, a=.3, b=.3)           # a closed eye, smiling
k.stroke([(254, 548), (270, 560), (290, 556)], w=4, a=.3, b=.3)             # the grin
k.stroke(arc(322, 500, 18, 24, -80, 200, 7), w=6, a=.2, b=.3)               # round ear at the side
k.stroke([(282, 484), (262, 496), (246, 530), (256, 566), (290, 578), (318, 560), (322, 530)], w=4, a=.3, b=.3, op=.75)   # the face, a heart shape
k.hide(head)
body = [(350, 500), (420, 470), (520, 470), (620, 490), (680, 540), (670, 600), (600, 620), (480, 618), (380, 600), (340, 570)]
k.stroke(body[:6], w=9, a=.1, b=.2, belly=.1)
k.stroke(body[5:], w=8, a=.2, b=.2)
k.stroke([(250, 580), (320, 600), (420, 606)], w=7, a=.2, b=.3)              # the arm under her head
k.stroke([(250, 580), (240, 596), (262, 604)], w=5, a=.2, b=.2)
k.stroke([(600, 600), (660, 650), (740, 652), (760, 640)], w=7, a=.1, b=.3)  # a leg stretched out
k.stroke([(540, 610), (520, 660), (580, 672)], w=6.5, a=.1, b=.3)
k.hide(body)
for i, (x, y) in enumerate(((460, 520), (520, 540), (580, 520), (540, 580), (440, 570))):   # her patterns
    k.stroke(arc(x, y, 16, 12, 30, 300, 6), w=3.4, a=.3, b=.3, op=.6)
thin_tail(k, (670, 520), [(740, 470), (760, 380), (700, 330), (640, 360), (660, 400)], wd=20)
k.stroke([(160, 690), (480, 680), (860, 690)], w=5, a=.2, b=.2, op=.6)       # the ground
for i, x in enumerate((200, 240)):                                           # she is laughing: zz
    pass
k.star(230, 380, 18)
fit(k)
out(k, 'ya')
