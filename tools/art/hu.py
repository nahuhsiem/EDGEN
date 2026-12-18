import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 讙：像野猫，一只眼睛，三条尾巴，声音能盖过上百种声音
A = feline(k, body=1.0)
head_feline(k, A['head'], 1.25, one_eye=True)
t = A['tail']
flame_tails(k, (t[0] - 6, t[1] + 4), [-18, -48, -78], [290, 320, 300], W=30, wave=18)
fit(k)
out(k, 'hu')
