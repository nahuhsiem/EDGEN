import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walker import *
from parts import *
k = Ink()
# 朏朏：像野猫，白色的尾巴，颈上有鬃毛；养着它，可以忘掉忧愁
A = feline(k, body=0.95)
head_feline(k, A['head'], 1.2, mane=True)
t = A['tail']
flame_tails(k, (t[0] - 6, t[1] + 2), [-40], [330], W=44, wave=20, stars=True, star_r=18)
fit(k)
out(k, 'ff')
