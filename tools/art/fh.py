import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bird import *
k = Ink()
# 凤皇：像鸡，五彩花纹，自己唱歌自己跳舞；五颗星，对应它身上的五种花纹（德、义、礼、仁、信）
A = bird(k, 470, 470, 1.15, beak='short', crest=True, wing='none', legs='stand', neck=0.6, tilt=-8)
fan_wing(k, (A['shoulder'][0] + 30, A['shoulder'][1]), -78, 280, nf=7, spread=70, side=1, w=6.5)
t = A['tail']
plumes(k, (t[0] - 10, t[1]), [-62, -40, -18, 4, 26], [430, 480, 500, 470, 420], wd=40, wave=34, stars=True)
fit(k)
out(k, 'fh')
