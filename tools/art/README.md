# 山海来信的线描

每张牌一幅原创金色线描，按古书原文画（不描、不仿任何现成插画）。一张牌一个脚本：`python3 tools/art/<id>.py`
写出 `src/static/oracle/<id>.svg`（小程序和网页用，一种金色）和 `tools/art/out/<id>.svg`（带渐变的预览）。
有画的牌要登记在 `src/store/oracle-art.js` 的 ART 里。

- `ink.py`：笔（起笔收笔有粗细的线、前后遮挡 hide、翅膀 fan_wing、羽毛/花瓣 lobe、管状身体 tube、飘带 ribbon、星 star），fit 把画放到 1000×1000 的正中。
- 看图：`node tools/art/view.cjs out.png a.svg b.svg`（大图 + 牌面那么大的小图），`node tools/art/zoom.cjs a.svg out.png x y w h`（放大一块）。
