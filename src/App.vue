<script>
// WRMTHS（0.30 起）：只做一件事，把第一次坐到一桌的人聊成自己人。两页：首页（pages/ice）和一局（pages/room）。
// 这里只放整套样子：五种光线（夜、初见、熟络、交心、余温）、字、按钮、卡、一粒一粒的人。页面自己不再写颜色。
// 0.33：多一种光线「星空」（th-sky），只有山海来信那一页用：靛蓝的夜、香槟金的字，天上有几粒星。
export default {}
</script>

<style>
@import './styles/fonts.css';
/* ─────────────────────────────────────────────
   WRMTHS · 样子的规矩（0.30）
   1. 一晚上的光：夜（门厅）→ 初见（晨光）→ 熟络（黄昏）→ 交心（烛光）→ 余温。整屏换光线，不靠色块分区。
   2. 字四种：宋体（卡上的话、标题、按钮）、Playfair（英文、数字）、签名体（每一幕的英文名）、
      系统黑体（小字，还有大家自己打的字：名字、写的话）。
   3. 一屏一个实心按钮，别的都是发丝线和下划线的字。
   4. 人是一粒一粒的光：名字的第一个字，落在自己挑的颜色上。
   5. 分隔只用发丝线；圆角只有两种（卡 20rpx，按钮和小圆片是全圆）。
   颜色都在下面五个 th- 里，页面上只用 var(--…)。
   ───────────────────────────────────────────── */
page {
  --f-zh: "WT", "WL", "Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", serif;
  --f-big: "WD", "WT", "WL", "Songti SC", "STSong", "Noto Serif SC", serif;
  --f-en: "WL", "WT", "Songti SC", serif;
  --f-sign: "WS", "Snell Roundhand", cursive;
  --f-ui: -apple-system, "PingFang SC", "HarmonyOS Sans SC", "Helvetica Neue", "Microsoft YaHei", sans-serif;
  background: #17121a; color: #f3e9df; font-family: var(--f-ui); font-size: 26rpx; line-height: 1.7;
  -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%;
}
view, text, image, input, textarea, button, scroll-view { box-sizing: border-box; }

/* ───── 五种光线 ───── */
.th-night { --bg: #17121a; --h1: 61,37,71; --h2: 91,47,61; --ink: #f3e9df; --soft: rgba(243,233,223,.68); --faint: rgba(243,233,223,.42); --line: rgba(243,233,223,.2); --card: rgba(255,255,255,.06); --slip: rgba(255,255,255,.07); --acc: #f1bba2; --btn: #f3e9df; --btn-ink: #17121a; --sheet: #211a25; }
.th-a1 { --bg: #f1ebe4; --h1: 245,211,202; --h2: 217,227,238; --ink: #231c20; --soft: rgba(35,28,32,.66); --faint: rgba(35,28,32,.42); --line: rgba(35,28,32,.16); --card: rgba(255,255,255,.5); --slip: rgba(255,255,255,.62); --acc: #b9606a; --btn: #231c20; --btn-ink: #f3ede5; --sheet: #f6f1eb; }
.th-a2 { --bg: #f0e2cc; --h1: 239,195,136; --h2: 236,179,156; --ink: #231c20; --soft: rgba(35,28,32,.66); --faint: rgba(35,28,32,.42); --line: rgba(35,28,32,.16); --card: rgba(255,252,246,.56); --slip: rgba(255,252,246,.66); --acc: #b4582c; --btn: #231c20; --btn-ink: #f6ecdc; --sheet: #f6ead8; }
.th-a3 { --bg: #1f161b; --h1: 63,43,77; --h2: 180,85,58; --ink: #f4eadf; --soft: rgba(244,234,223,.68); --faint: rgba(244,234,223,.42); --line: rgba(244,234,223,.2); --card: rgba(255,255,255,.055); --slip: rgba(255,255,255,.07); --acc: #e3b56f; --btn: #f4eadf; --btn-ink: #231820; --sheet: #2a1f25; }
.th-end { --bg: #191722; --h1: 90,53,80; --h2: 224,156,127; --ink: #f6ece2; --soft: rgba(246,236,226,.68); --faint: rgba(246,236,226,.42); --line: rgba(246,236,226,.2); --card: rgba(255,255,255,.06); --slip: rgba(255,255,255,.07); --acc: #f1bba2; --btn: #f6ece2; --btn-ink: #1b1924; --sheet: #23202e; }
.th-sky { --bg: #10141f; --h1: 38,54,96; --h2: 112,86,60; --ink: #f1eadc; --soft: rgba(241,234,220,.68); --faint: rgba(241,234,220,.42); --line: rgba(241,234,220,.2); --card: rgba(255,255,255,.05); --slip: rgba(255,255,255,.065); --acc: #dcc08a; --btn: #f1eadc; --btn-ink: #10141f; --sheet: #191e2c; }

/* ───── 一页：底色、光、颗粒、内容 ───── */
.pg { position: relative; min-height: 100vh; display: flex; flex-direction: column; padding: var(--nav, 64px) 56rpx calc(32rpx + env(safe-area-inset-bottom)); color: var(--ink); background: var(--bg); transition: background-color 1.2s ease, color .8s ease; overflow: hidden; }
.atm, .grain, .stars { position: fixed; left: 0; top: 0; right: 0; bottom: 0; pointer-events: none; z-index: 0; }
.atm { animation: atm-in 1.6s ease both, drift 18s ease-in-out 1.6s infinite alternate; }
.th-a1 .atm, .th-a2 .atm { background: radial-gradient(120% 62% at 88% -6%, rgba(var(--h1),1) 0%, rgba(var(--h1),0) 62%), radial-gradient(95% 55% at -8% 104%, rgba(var(--h2),1) 0%, rgba(var(--h2),0) 66%); }
.th-a3 .atm { background: radial-gradient(100% 52% at 96% -4%, rgba(var(--h1),1) 0%, rgba(var(--h1),0) 70%), radial-gradient(120% 46% at 50% 112%, rgba(var(--h2),.92) 0%, rgba(var(--h2),0) 64%); }
.th-end .atm { background: radial-gradient(90% 46% at 6% -4%, rgba(var(--h1),1) 0%, rgba(var(--h1),0) 70%), radial-gradient(130% 44% at 60% 114%, rgba(var(--h2),.9) 0%, rgba(var(--h2),0) 62%); }
.th-night .atm { background: radial-gradient(80% 44% at 50% 30%, rgba(var(--h1),1) 0%, rgba(var(--h1),0) 72%), radial-gradient(120% 40% at 50% 112%, rgba(var(--h2),1) 0%, rgba(var(--h2),0) 66%); }
.th-sky .atm { background: radial-gradient(110% 52% at 50% -8%, rgba(var(--h1),1) 0%, rgba(var(--h1),0) 74%), radial-gradient(130% 36% at 50% 114%, rgba(var(--h2),.78) 0%, rgba(var(--h2),0) 66%); }
/* 星空上的星：一层淡的不动，一层亮一点的慢慢明暗。位置是写死的（每次打开都是同一片天） */
.stars { transition: opacity 1s ease; background-image: radial-gradient(circle at 51.9% 2.2%, rgba(241,234,220,0.38) 0, rgba(241,234,220,0.38) 0.7px, rgba(241,234,220,0) 1.6px), radial-gradient(circle at 50.1% 48.5%, rgba(220,192,138,0.50) 0, rgba(220,192,138,0.50) 0.7px, rgba(220,192,138,0) 1.6px), radial-gradient(circle at 9.6% 25.6%, rgba(241,234,220,0.35) 0, rgba(241,234,220,0.35) 0.5px, rgba(241,234,220,0) 1.4px), radial-gradient(circle at 46.4% 45.1%, rgba(220,192,138,0.34) 0, rgba(220,192,138,0.34) 0.6px, rgba(220,192,138,0) 1.5px), radial-gradient(circle at 57.0% 18.0%, rgba(241,234,220,0.39) 0, rgba(241,234,220,0.39) 0.5px, rgba(241,234,220,0) 1.4px), radial-gradient(circle at 4.0% 82.3%, rgba(220,192,138,0.36) 0, rgba(220,192,138,0.36) 0.5px, rgba(220,192,138,0) 1.4px), radial-gradient(circle at 31.3% 92.5%, rgba(241,234,220,0.30) 0, rgba(241,234,220,0.30) 0.6px, rgba(241,234,220,0) 1.5px), radial-gradient(circle at 23.2% 93.2%, rgba(241,234,220,0.37) 0, rgba(241,234,220,0.37) 0.9px, rgba(241,234,220,0) 1.8px), radial-gradient(circle at 72.3% 8.5%, rgba(220,192,138,0.48) 0, rgba(220,192,138,0.48) 0.6px, rgba(220,192,138,0) 1.5px), radial-gradient(circle at 21.4% 25.5%, rgba(241,234,220,0.53) 0, rgba(241,234,220,0.53) 0.9px, rgba(241,234,220,0) 1.8px), radial-gradient(circle at 59.1% 21.5%, rgba(220,192,138,0.51) 0, rgba(220,192,138,0.51) 0.6px, rgba(220,192,138,0) 1.5px), radial-gradient(circle at 25.7% 8.8%, rgba(241,234,220,0.33) 0, rgba(241,234,220,0.33) 0.7px, rgba(241,234,220,0) 1.6px), radial-gradient(circle at 15.9% 9.2%, rgba(241,234,220,0.44) 0, rgba(241,234,220,0.44) 0.7px, rgba(241,234,220,0) 1.6px), radial-gradient(circle at 29.0% 32.4%, rgba(220,192,138,0.50) 0, rgba(220,192,138,0.50) 0.9px, rgba(220,192,138,0) 1.8px), radial-gradient(circle at 41.9% 56.9%, rgba(241,234,220,0.55) 0, rgba(241,234,220,0.55) 0.5px, rgba(241,234,220,0) 1.4px), radial-gradient(circle at 61.7% 9.6%, rgba(241,234,220,0.47) 0, rgba(241,234,220,0.47) 0.8px, rgba(241,234,220,0) 1.7px), radial-gradient(circle at 18.5% 4.2%, rgba(241,234,220,0.32) 0, rgba(241,234,220,0.32) 0.9px, rgba(241,234,220,0) 1.8px), radial-gradient(circle at 26.5% 5.0%, rgba(220,192,138,0.31) 0, rgba(220,192,138,0.31) 0.7px, rgba(220,192,138,0) 1.6px), radial-gradient(circle at 17.7% 43.1%, rgba(241,234,220,0.53) 0, rgba(241,234,220,0.53) 0.6px, rgba(241,234,220,0) 1.5px), radial-gradient(circle at 32.8% 33.0%, rgba(241,234,220,0.57) 0, rgba(241,234,220,0.57) 0.6px, rgba(241,234,220,0) 1.5px), radial-gradient(circle at 66.6% 41.2%, rgba(220,192,138,0.45) 0, rgba(220,192,138,0.45) 0.6px, rgba(220,192,138,0) 1.5px), radial-gradient(circle at 18.0% 45.0%, rgba(241,234,220,0.55) 0, rgba(241,234,220,0.55) 0.7px, rgba(241,234,220,0) 1.6px), radial-gradient(circle at 46.7% 33.7%, rgba(241,234,220,0.53) 0, rgba(241,234,220,0.53) 0.8px, rgba(241,234,220,0) 1.7px), radial-gradient(circle at 54.0% 2.0%, rgba(220,192,138,0.43) 0, rgba(220,192,138,0.43) 0.9px, rgba(220,192,138,0) 1.8px), radial-gradient(circle at 33.4% 71.1%, rgba(241,234,220,0.31) 0, rgba(241,234,220,0.31) 0.8px, rgba(241,234,220,0) 1.7px), radial-gradient(circle at 62.3% 95.7%, rgba(220,192,138,0.39) 0, rgba(220,192,138,0.39) 0.8px, rgba(220,192,138,0) 1.7px), radial-gradient(circle at 90.6% 24.4%, rgba(220,192,138,0.44) 0, rgba(220,192,138,0.44) 0.6px, rgba(220,192,138,0) 1.5px), radial-gradient(circle at 26.4% 47.3%, rgba(241,234,220,0.36) 0, rgba(241,234,220,0.36) 0.7px, rgba(241,234,220,0) 1.6px), radial-gradient(circle at 67.1% 22.7%, rgba(241,234,220,0.31) 0, rgba(241,234,220,0.31) 0.8px, rgba(241,234,220,0) 1.7px), radial-gradient(circle at 8.6% 57.5%, rgba(220,192,138,0.47) 0, rgba(220,192,138,0.47) 0.8px, rgba(220,192,138,0) 1.7px); }
.stars::after { content: ""; position: absolute; left: 0; top: 0; right: 0; bottom: 0; background-image: radial-gradient(circle at 57.9% 49.8%, rgba(241,234,220,0.81) 0, rgba(241,234,220,0.81) 1.1px, rgba(241,234,220,0) 2.0px), radial-gradient(circle at 14.7% 71.4%, rgba(241,234,220,0.95) 0, rgba(241,234,220,0.95) 0.9px, rgba(241,234,220,0) 1.8px), radial-gradient(circle at 17.9% 11.9%, rgba(241,234,220,0.93) 0, rgba(241,234,220,0.93) 1.4px, rgba(241,234,220,0) 2.3px), radial-gradient(circle at 11.0% 15.9%, rgba(220,192,138,0.86) 0, rgba(220,192,138,0.86) 0.9px, rgba(220,192,138,0) 1.8px), radial-gradient(circle at 67.8% 67.9%, rgba(220,192,138,0.90) 0, rgba(220,192,138,0.90) 1.0px, rgba(220,192,138,0) 1.9px), radial-gradient(circle at 92.4% 95.7%, rgba(241,234,220,0.99) 0, rgba(241,234,220,0.99) 1.4px, rgba(241,234,220,0) 2.3px), radial-gradient(circle at 83.7% 8.2%, rgba(241,234,220,0.86) 0, rgba(241,234,220,0.86) 0.9px, rgba(241,234,220,0) 1.8px), radial-gradient(circle at 27.8% 10.2%, rgba(220,192,138,0.95) 0, rgba(220,192,138,0.95) 1.1px, rgba(220,192,138,0) 2.0px), radial-gradient(circle at 73.1% 2.0%, rgba(241,234,220,0.93) 0, rgba(241,234,220,0.93) 0.9px, rgba(241,234,220,0) 1.8px), radial-gradient(circle at 31.7% 11.5%, rgba(241,234,220,0.83) 0, rgba(241,234,220,0.83) 1.1px, rgba(241,234,220,0) 2.0px), radial-gradient(circle at 85.9% 2.2%, rgba(220,192,138,0.77) 0, rgba(220,192,138,0.77) 1.1px, rgba(220,192,138,0) 2.0px); animation: twinkle 4.6s ease-in-out infinite alternate; }
@keyframes twinkle { from { opacity: .25; } to { opacity: 1; } }
.grain { background-repeat: repeat; background-size: 192rpx 192rpx; background-image: url(data:image/png;base64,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); mix-blend-mode: multiply; opacity: .55; }
.th-night .grain, .th-a3 .grain, .th-end .grain, .th-sky .grain { background-image: url(data:image/png;base64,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); mix-blend-mode: screen; opacity: .4; }
.main, .foot { position: relative; z-index: 1; }
/* 顶上一行：和微信右上角的胶囊对齐，右边给它留着。它固定在屏幕顶上（整页最上面用 --nav 给它让出地方） */
.nav { position: fixed; left: 0; top: 0; right: 0; z-index: 5; padding-left: 56rpx; display: flex; align-items: center; pointer-events: none; }
/* 顶上一行最左边的返回（首页以外的每一页都有，Mei：「页面都要可以返回」）。一个细的折角，点的范围比看上去大 */
.nav-bk { color: var(--ink); pointer-events: auto; flex: none; align-self: stretch; width: 76rpx; margin-left: -40rpx; margin-right: 4rpx; display: flex; align-items: center; justify-content: center; }
.nav-bk .ch { width: 18rpx; height: 18rpx; border-left: 3rpx solid currentColor; border-bottom: 3rpx solid currentColor; transform: rotate(45deg); margin-left: 8rpx; opacity: .85; }
/* 顶上那一条（状态栏和胶囊那一行）后面垫一层和整页一模一样的底：同样的底色、同样的光、同样的颗粒，位置和动法都一样，
   所以停着的时候看不出来；往下滑的时候，内容从它底下过去，不会叠到时间、电量和胶囊上。下沿淡出一小段。 */
.veil { position: fixed; left: 0; top: 0; right: 0; height: var(--nav, 64px); z-index: 4; overflow: hidden; pointer-events: none; background: var(--bg); transition: background-color 1.2s ease; -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 20rpx), transparent 100%); mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 20rpx), transparent 100%); }
.veil .atm, .veil .grain, .veil .stars { position: absolute; right: auto; bottom: auto; width: 100vw; height: 100vh; }
.main { flex: 1; display: flex; flex-direction: column; }
.foot { flex-shrink: 0; padding-top: 28rpx; }
.sp { flex: 1; min-height: 24rpx; }
.sp.a { flex: .7; min-height: 0; }
@keyframes atm-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes drift { from { transform: scale(1) translate3d(0, 0, 0); } to { transform: scale(1.14) translate3d(-2%, 1.5%, 0); } }

/* ───── 字 ───── */
.zh { font-family: var(--f-zh); }
.wm { font-family: var(--f-en); font-size: 26rpx; letter-spacing: .46em; color: var(--ink); }
.lab { font-family: var(--f-en); font-size: 20rpx; letter-spacing: .3em; color: var(--soft); text-transform: uppercase; line-height: 1.6; }
.lab .z { font-family: var(--f-zh); letter-spacing: .34em; margin-left: .3em; }
/* 两款游戏并排的那一行小字（首页、山海来信的门厅）：现在在的这一款亮着、底下一道细线，另一款暗着，点它过去。
   每个四周垫了一圈，手指点得到；上下用负的外边距收回去，所以这一行占的高度和以前只有一个名字时一样 */
.gm { display: flex; justify-content: center; align-items: center; margin-bottom: -26rpx; }
.gm .g { position: relative; padding: 26rpx 22rpx; color: var(--soft); white-space: nowrap; transition: color .3s ease, opacity .18s ease; }
.gm .g.on { color: var(--ink); }
.gm .g.on::after { content: ""; position: absolute; left: 22rpx; right: calc(22rpx + .34em); bottom: 14rpx; height: 1px; background: var(--acc); opacity: .8; }
.hero { font-family: var(--f-big); font-size: 74rpx; line-height: 1.42; letter-spacing: .07em; }
.h { font-family: var(--f-zh); font-size: 42rpx; line-height: 1.5; letter-spacing: .06em; }
.en { font-family: var(--f-en); font-style: italic; font-size: 34rpx; line-height: 1.3; color: var(--soft); }
.p { color: var(--soft); font-size: 26rpx; line-height: 1.8; }
.sm { font-size: 22rpx; color: var(--faint); letter-spacing: .06em; line-height: 1.7; }
.num { font-family: var(--f-en); font-feature-settings: 'lnum'; }
.ac { color: var(--acc); }
.ctr { text-align: center; }

/* ───── 按钮 ───── */
.btn { height: 108rpx; border-radius: 54rpx; background: var(--btn); color: var(--btn-ink); display: flex; align-items: center; justify-content: center; font-family: var(--f-zh); font-size: 30rpx; letter-spacing: .44em; padding: 0 24rpx 0 calc(24rpx + .44em); white-space: nowrap; transition: transform .18s ease, opacity .18s ease, background-color .6s ease; }
.btn .u { font-family: var(--f-ui); font-size: 28rpx; letter-spacing: .08em; margin-left: .2em; max-width: 280rpx; overflow: hidden; text-overflow: ellipsis; }
.btn .dot { width: 6rpx; height: 6rpx; border-radius: 50%; background: currentColor; opacity: .55; margin: 0 22rpx 0 calc(22rpx - .44em); }
.btn.ghost { background: transparent; color: var(--ink); box-shadow: inset 0 0 0 1px var(--faint); }
.btn.sm2 { height: 84rpx; border-radius: 42rpx; font-size: 26rpx; }
.btn.off { opacity: .32; }
.btn-h { transform: scale(.975); opacity: .84; }
.btn + .btn { margin-top: 24rpx; }
.lnk { position: relative; display: inline-block; font-family: var(--f-zh); font-size: 27rpx; letter-spacing: .16em; color: var(--soft); border-bottom: 1px solid var(--line); padding-bottom: 6rpx; line-height: 1.5; transition: opacity .18s ease; }
.lnk .u { font-family: var(--f-ui); letter-spacing: .04em; }
/* 能点的小东西（文字链接、小圆片、颜色点、词、勾选）：样子不变，四周垫一圈看不见的，手指点得到（0.31：以前只有二十几个像素高） */
.lnk::after, .pill::after, .hue::after, .word::after, .chk::after { content: ""; position: absolute; left: -20rpx; right: -20rpx; top: -22rpx; bottom: -22rpx; }
.pill::after { left: -12rpx; right: -12rpx; top: -18rpx; bottom: -18rpx; }
.pill.flat::after { display: none; }
.hue::after { left: -12rpx; right: -12rpx; top: -14rpx; bottom: -14rpx; }
.word::after { left: -6rpx; right: -6rpx; top: -10rpx; bottom: -10rpx; }
.chk::after { left: 0; right: 0; top: -26rpx; bottom: -26rpx; }
.lnk-h { opacity: .5; }
.acts { display: flex; justify-content: center; flex-wrap: wrap; margin-top: 28rpx; }
.acts .lnk { margin: 0 20rpx 16rpx; }
.wait { text-align: center; font-family: var(--f-zh); font-size: 27rpx; letter-spacing: .16em; color: var(--soft); line-height: 1.8; padding: 20rpx 0 8rpx; }
.wait .u { font-family: var(--f-ui); letter-spacing: .04em; }
button.raw { background: none; border: 0; padding: 0; margin: 0; line-height: inherit; font-size: inherit; color: inherit; border-radius: 0; text-align: inherit; font-family: inherit; overflow: visible; }
button.raw::after { border: none; }
button.raw.lnk::after { width: auto; height: auto; transform: none; border-radius: 0; }

/* ───── 人：一粒一粒的光 ───── */
.orb { --c: #f3c9b0; --d: #e2a585; position: relative; width: 72rpx; height: 72rpx; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-family: var(--f-en); font-size: 30rpx; line-height: 1; color: rgba(42,33,38,.82); background: radial-gradient(circle at 34% 28%, #fffdf8 0%, var(--c) 48%, var(--d) 100%); box-shadow: 0 4rpx 20rpx rgba(60,30,30,.14); transition: opacity .6s ease, box-shadow .4s ease, transform .4s ease; }
.orb.s { width: 52rpx; height: 52rpx; font-size: 22rpx; }
.orb.xs { width: 40rpx; height: 40rpx; font-size: 18rpx; box-shadow: none; }
.orb.m { width: 84rpx; height: 84rpx; font-size: 34rpx; }
.orb.l { width: 104rpx; height: 104rpx; font-size: 42rpx; }
.orb.xl { width: 176rpx; height: 176rpx; font-size: 68rpx; }
.orb.off { opacity: .34; }
.orb.on { box-shadow: 0 0 0 6rpx var(--bg), 0 0 0 8rpx var(--acc), 0 12rpx 36rpx rgba(60,30,30,.2); }
.orb-i { position: absolute; left: 0; top: 0; width: 100%; height: 100%; border-radius: 50%; }
.c0 { --c: #f3c9b0; --d: #e2a585; } .c1 { --c: #f1d6a6; --d: #dfb878; } .c2 { --c: #d4dfc6; --d: #afc19b; } .c3 { --c: #c2e0d8; --d: #93c2b6; }
.c4 { --c: #c9dbea; --d: #9dbad2; } .c5 { --c: #d9d0ea; --d: #b5a6d2; } .c6 { --c: #f0c8ce; --d: #dc9ea8; } .c7 { --c: #e8dcc6; --d: #cdbb9a; }
/* 一排人：叠着一点 */
.who { display: flex; align-items: center; flex-wrap: nowrap; }
.who .orb { margin-right: -12rpx; box-shadow: 0 0 0 4rpx var(--bg); }
/* 大家一起的卡：压在卡沿上的是一串珠子，不叠着（大小和间隔按人数算，写在每一粒自己身上），卡沿那条线像线一样从珠子后面穿过去。
   还没做完的暗着、小一圈；做完了亮起来 */
.who.str .orb { box-shadow: 0 4rpx 16rpx rgba(60,30,30,.14); }
.who.str .orb.off { transform: scale(.86); box-shadow: none; }
.who .cnt { margin-left: 30rpx; font-size: 22rpx; color: var(--soft); letter-spacing: .08em; white-space: nowrap; }
.nm { font-family: var(--f-ui); letter-spacing: .02em; }

/* ───── 卡：一张居中的卡片 ───── */
/* 最上面压着卡沿的，是这张卡给谁：一粒（轮到的人）或者一排（大家，做完的人亮起来）。
   中间是卡上的话（一行一行在 store/type.js 里断好的），最下面一行小字是这张卡的种类。 */
.card { position: relative; margin: 76rpx -16rpx 0; border-radius: 20rpx; background: var(--card); box-shadow: inset 0 0 0 1px var(--line); padding: 0 40rpx 40rpx; display: flex; flex-direction: column; align-items: center; text-align: center; flex-shrink: 0; }
.card.tall { flex: 1 0 auto; min-height: 640rpx; max-height: 880rpx; }
.card .med { height: 104rpx; margin-top: -52rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
/* 还没做完的人：暗着（不透明，蒙一层底色，卡沿的线才不会透出来） */
.card .med .orb.off { opacity: 1; }
.card .med .orb::after { content: ""; position: absolute; left: 0; top: 0; right: 0; bottom: 0; border-radius: 50%; background: var(--bg); opacity: 0; transition: opacity .7s ease; }
.card .med .orb.off::after { opacity: .66; }
.card .med .seal { width: 60rpx; height: 60rpx; border-radius: 50%; background: var(--bg); box-shadow: inset 0 0 0 1px var(--faint); display: flex; align-items: center; justify-content: center; }
.card .med .seal::after { content: ""; width: 20rpx; height: 20rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--soft); }
.card .to { margin-top: 18rpx; font-family: var(--f-zh); font-size: 25rpx; letter-spacing: .26em; padding-left: .26em; color: var(--soft); line-height: 1.6; display: flex; align-items: baseline; justify-content: center; max-width: 100%; }
.card .to .n { font-family: var(--f-ui); font-size: 30rpx; letter-spacing: .04em; color: var(--ink); margin-left: .5em; max-width: 380rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.card .to.me { color: var(--acc); font-size: 29rpx; letter-spacing: .3em; padding-left: .3em; }
.card .mid { flex: 1 0 auto; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40rpx 0 40rpx; }
.card.tall .mid { padding: 52rpx 0 48rpx; }
.card.mini .mid { padding: 30rpx 0 32rpx; }
.q { font-family: var(--f-zh); font-size: 46rpx; line-height: 1.62; letter-spacing: .04em; }
.q.long { font-size: 40rpx; line-height: 1.7; }
.ql { display: flex; justify-content: center; white-space: nowrap; }
.ql text { white-space: nowrap; flex-shrink: 0; }
.q .qn { font-family: var(--f-ui); color: var(--acc); margin: 0 .14em; letter-spacing: .02em; }
.qe { font-family: var(--f-en); font-style: italic; font-size: 28rpx; line-height: 1.5; color: var(--soft); margin-top: 32rpx; }
.qe .el { white-space: nowrap; }
.hint { font-size: 23rpx; color: var(--soft); margin-top: 38rpx; line-height: 1.7; letter-spacing: .06em; }
.hint::before { content: ""; display: block; width: 44rpx; height: 1px; background: var(--faint); margin: 0 auto 30rpx; }
.card .k { display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.card .k .lab { color: var(--faint); }
.sym { position: relative; width: 22rpx; height: 22rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--soft); opacity: .7; flex-shrink: 0; margin-right: 18rpx; }
.sym.two::after { content: ""; position: absolute; left: 6rpx; top: 6rpx; right: 6rpx; bottom: 6rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--soft); }
/* 写给谁、悄悄留意谁：一粒在上，名字在下 */
.turn { display: flex; flex-direction: column; align-items: center; margin: 30rpx 0 24rpx; text-align: center; }
.turn .t { font-family: var(--f-zh); font-size: 25rpx; letter-spacing: .26em; padding-left: .26em; color: var(--soft); margin-top: 22rpx; white-space: nowrap; }
.turn .n { font-family: var(--f-ui); font-size: 38rpx; letter-spacing: .04em; color: var(--ink); margin-top: 6rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
/* 有同感 / 我也是：一个圆 */
.echo { display: flex; align-items: center; justify-content: center; margin-top: 36rpx; min-height: 92rpx; flex-shrink: 0; }
.ring { position: relative; width: 92rpx; height: 92rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--faint); display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background-color .3s ease, transform .2s ease; }
.ring.big { width: 176rpx; height: 176rpx; }
.ring .ri { position: relative; left: -6rpx; width: 24rpx; height: 24rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--ink); }
.ring .ri::after { content: ""; position: absolute; left: 12rpx; top: 0; width: 24rpx; height: 24rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--ink); }
.ring.big .rt { font-family: var(--f-zh); font-size: 32rpx; letter-spacing: .3em; padding-left: .3em; }
.ring.on { background: var(--acc); box-shadow: none; color: var(--bg); }
.ring.on .ri, .ring.on .ri::after { box-shadow: inset 0 0 0 1px var(--bg); }
.ring.on::before, .ring.on::after { content: ""; position: absolute; left: -14rpx; top: -14rpx; right: -14rpx; bottom: -14rpx; border-radius: 50%; border: 1px solid var(--acc); opacity: .45; animation: ripple 2.8s ease-out infinite; }
.ring.on::after { left: -28rpx; top: -28rpx; right: -28rpx; bottom: -28rpx; opacity: .2; animation-delay: .5s; }
.ring-h { transform: scale(.94); }
.echo .tx { margin-left: 28rpx; font-size: 24rpx; color: var(--soft); line-height: 1.6; }
.echo .who { margin-left: 28rpx; }
@keyframes ripple { 0% { transform: scale(.86); opacity: .5; } 70% { opacity: .12; } 100% { transform: scale(1.12); opacity: 0; } }

/* ───── 大厅：一张圆桌 ───── */
.table { position: relative; width: 540rpx; height: 540rpx; border-radius: 50%; margin: 76rpx auto 0; box-shadow: inset 0 0 0 1px var(--line); flex-shrink: 0; }
.table::before { content: ""; position: absolute; left: 68rpx; top: 68rpx; right: 68rpx; bottom: 68rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--line); opacity: .6; }
.table .mid { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.code { font-family: var(--f-en); font-size: 76rpx; letter-spacing: .1em; line-height: 1; font-feature-settings: 'lnum'; }
.seat { position: absolute; display: flex; flex-direction: column; align-items: center; width: 140rpx; margin: -42rpx 0 0 -70rpx; }
.seat .sn { font-size: 20rpx; color: var(--soft); margin-top: 10rpx; white-space: nowrap; letter-spacing: .04em; max-width: 140rpx; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; }
/* 九个人以上：座位挨得近，粒小一号，名字窄一点 */
.table.tight .seat { width: 112rpx; margin-left: -56rpx; margin-top: -36rpx; }
.table.tight .seat .sn { max-width: 112rpx; font-size: 19rpx; margin-top: 8rpx; }

/* ───── 幕间：墙上的一幅画 ───── */
/* 画的大小：页面把宽、高（rpx 数）和宽高比写在 --pw --ph --pr 里。
   --pk = 这一屏除了顶上一行和画以外的东西加起来的高度（量出来的；k2 = 多一行「给你的小纸条」） */
.plate { --pk: 790rpx; margin: auto 0; padding: 36rpx 0 12rpx; display: flex; flex-direction: column; align-items: center; text-align: center; }
.plate.k2 { --pk: 878rpx; }
.plate .pic { display: block; width: calc(var(--pw) * 1rpx); height: calc(var(--ph) * 1rpx); box-shadow: 0 36rpx 80rpx rgba(40,20,20,.28); animation: hang 1.6s cubic-bezier(.2,.7,.2,1) both; }
/* 矮屏（16:9 的手机）：画按剩下的高度等比收小（最小到六成），这一屏不用滑就看得全 */
@media (max-height: 740px) {
  .plate .pic { height: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - var(--pk)); width: calc((100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - var(--pk)) * var(--pr)); max-width: calc(var(--pw) * 1rpx); max-height: calc(var(--ph) * 1rpx); min-width: calc(var(--pw) * .6rpx); min-height: calc(var(--ph) * .6rpx); }
}
.plate .by { margin-top: 26rpx; animation: rise 1s ease .5s both; }
.plate .by .a { font-size: 17rpx; letter-spacing: .34em; padding-left: .34em; color: var(--faint); text-transform: uppercase; line-height: 1.7; }
.plate .by .w { font-family: var(--f-en); font-style: italic; font-size: 23rpx; letter-spacing: .02em; color: var(--soft); line-height: 1.5; margin-top: 2rpx; }
.act-n { font-family: var(--f-sign); font-size: 100rpx; line-height: 1.1; margin-top: 52rpx; color: var(--acc); animation: rise 1.1s ease .5s both; }
.act-t { font-family: var(--f-big); font-size: 84rpx; letter-spacing: .34em; padding-left: .34em; line-height: 1.25; margin-top: 4rpx; animation: rise 1.1s ease .7s both; }
.act-m { animation: rise 1.1s ease .9s both; }
@keyframes hang { from { opacity: 0; transform: translateY(28rpx) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes rise { from { opacity: 0; transform: translateY(22rpx); } to { opacity: 1; transform: none; } }

/* ───── 光谱 ───── */
.spec { position: relative; align-self: stretch; margin: 56rpx 26rpx 0; height: 260rpx; text-align: left; }
.spec .ln { position: absolute; left: 0; right: 0; bottom: 72rpx; height: 1px; background: var(--faint); }
/* 线上的五个位置：圆点落在线上，能点到的是它四周一大块（112 × 120rpx） */
.spec .st { position: absolute; bottom: 12rpx; width: 112rpx; height: 120rpx; margin-left: -56rpx; display: flex; align-items: center; justify-content: center; }
.spec .st .d { width: 26rpx; height: 26rpx; border-radius: 50%; background: var(--bg); box-shadow: inset 0 0 0 1px var(--soft); transition: all .25s ease; }
.spec .st.on .d { width: 40rpx; height: 40rpx; background: var(--acc); box-shadow: 0 0 0 8rpx rgba(255,255,255,.14); }
.spec .col { position: absolute; bottom: 104rpx; display: flex; flex-direction: column-reverse; align-items: center; width: 56rpx; margin-left: -28rpx; pointer-events: none; }
.spec .col .orb { margin-top: 8rpx; }
.spec .pl { position: absolute; bottom: 0; pointer-events: none; font-family: var(--f-zh); font-size: 27rpx; letter-spacing: .1em; line-height: 1.3; max-width: 46%; }
.spec .pl.r { right: -26rpx; text-align: right; } .spec .pl.l { left: -26rpx; }

/* ───── 调色盘（0.31）：五种颜色里选一种，从暖到冷。揭晓以后，选了它的人叠在它上面 ───── */
.pal { position: relative; align-self: stretch; margin: 48rpx 26rpx 0; height: 150rpx; text-align: left; }
.pal .sw { position: absolute; bottom: 0; width: 112rpx; height: 140rpx; margin-left: -56rpx; display: flex; flex-direction: column; align-items: center; }
.pal .sw .d { width: 76rpx; height: 76rpx; border-radius: 50%; background: radial-gradient(circle at 34% 28%, #fff9f0 0%, var(--c) 46%, var(--d) 100%); box-shadow: 0 6rpx 22rpx rgba(60,30,30,.18); transition: box-shadow .25s ease, transform .25s ease; }
.pal .sw.on .d { box-shadow: 0 0 0 6rpx var(--bg), 0 0 0 8rpx var(--ink); transform: scale(1.06); }
.pal .sw .nz { margin-top: 16rpx; font-family: var(--f-zh); font-size: 21rpx; letter-spacing: .2em; padding-left: .2em; color: var(--soft); line-height: 1.4; white-space: nowrap; transition: color .25s ease; }
.pal .sw.on .nz { color: var(--ink); }
.sw1 { --c: #e08a66; --d: #b9573a; } .sw2 { --c: #f0cd82; --d: #d49f3f; } .sw3 { --c: #a9bd93; --d: #6f8a5c; } .sw4 { --c: #a8c4d8; --d: #6f93b0; } .sw5 { --c: #a999c9; --d: #75619c; }
.pal .col { position: absolute; bottom: 160rpx; display: flex; flex-direction: column-reverse; align-items: center; width: 56rpx; margin-left: -28rpx; pointer-events: none; }
.pal .col .orb { margin-top: 8rpx; }
/* 一小粒颜色（记录里「我选的颜色」） */
.swd { width: 34rpx; height: 34rpx; border-radius: 50%; background: radial-gradient(circle at 34% 28%, #fff9f0 0%, var(--c) 46%, var(--d) 100%); flex-shrink: 0; }

/* ───── 一条条回答 ───── */
.rows { margin-top: 36rpx; }
.row { display: flex; align-items: center; padding: 24rpx 0; border-top: 1px solid var(--line); }
.row:last-child { border-bottom: 1px solid var(--line); }
.row .a { flex: 1; min-width: 0; margin: 0 24rpx; font-size: 32rpx; line-height: 1.45; word-break: break-word; overflow-wrap: anywhere; }
.row .a .by { display: block; font-size: 21rpx; color: var(--faint); letter-spacing: .08em; margin-bottom: 2rpx; }
.pill { position: relative; height: 56rpx; border-radius: 28rpx; padding: 0 24rpx; display: flex; align-items: center; font-size: 23rpx; box-shadow: inset 0 0 0 1px var(--faint); color: var(--soft); white-space: nowrap; flex-shrink: 0; transition: all .2s ease; }
.pill.on { background: var(--ink); color: var(--bg); box-shadow: none; }
.pill.flat { box-shadow: none; padding: 0 4rpx; }
.slip { background: var(--slip); border-radius: 16rpx; padding: 30rpx 34rpx; margin-top: 24rpx; box-shadow: inset 0 0 0 1px var(--line); }
.slip .t { font-size: 32rpx; line-height: 1.55; word-break: break-word; overflow-wrap: anywhere; }
.slip .ft { display: flex; align-items: center; flex-wrap: wrap; margin-top: 18rpx; font-size: 23rpx; color: var(--soft); }
.slip .ft .orb { margin-right: 14rpx; }
.tag { display: inline-block; font-size: 20rpx; letter-spacing: .1em; color: var(--acc); box-shadow: inset 0 0 0 1px var(--acc); border-radius: 20rpx; padding: 2rpx 16rpx; margin-left: 14rpx; white-space: nowrap; }

/* ───── 写字的地方 ───── */
.fld { margin-top: 44rpx; }
.inp { width: 100%; height: 96rpx; line-height: 96rpx; font-size: 34rpx; color: var(--ink); border-bottom: 1px solid var(--faint); font-family: var(--f-ui); background: transparent; }
.inp.c { text-align: center; }
.ta { width: 100%; min-height: 176rpx; border-radius: 16rpx; box-shadow: inset 0 0 0 1px var(--line); background: var(--slip); padding: 28rpx 32rpx; font-size: 32rpx; line-height: 1.6; color: var(--ink); margin-top: 26rpx; font-family: var(--f-ui); }
.ta.short { min-height: 132rpx; }
/* .ta 是外面那一层，点它的哪里都会让里面的输入框（.ta-i）拿到光标：真机上自动长高的输入框自己只有一行高，以前点框的下半截没有反应 */
.ta-i { display: block; width: 100%; min-height: 104rpx; padding: 0; margin: 0; font-size: 32rpx; line-height: 1.6; color: var(--ink); font-family: var(--f-ui); background: transparent; }
.ta.short .ta-i { min-height: 60rpx; }
.ph { color: var(--faint); }
.words { display: flex; flex-wrap: wrap; margin: 20rpx -8rpx 0; }
.words.c { justify-content: center; }
.word { position: relative; font-family: var(--f-zh); font-size: 28rpx; letter-spacing: .2em; padding: 10rpx 22rpx 10rpx 28rpx; margin: 6rpx 8rpx; border-radius: 34rpx; box-shadow: inset 0 0 0 1px var(--line); color: var(--soft); line-height: 1.5; transition: all .2s ease; }
.word.on { background: var(--acc); color: var(--bg); box-shadow: none; }
.hues { display: flex; justify-content: space-between; margin-top: 30rpx; }
.hue { position: relative; width: 56rpx; height: 56rpx; border-radius: 50%; background: radial-gradient(circle at 34% 28%, #fffdf8 0%, var(--c) 48%, var(--d) 100%); transition: box-shadow .25s ease, transform .25s ease; }
.hue.on { box-shadow: 0 0 0 6rpx var(--bg), 0 0 0 8rpx var(--ink); transform: scale(1.06); }
.chk { position: relative; display: flex; align-items: center; margin-top: 40rpx; font-size: 25rpx; color: var(--soft); }
.chk.c { justify-content: center; }
.chk .bx { width: 36rpx; height: 36rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--faint); margin-right: 18rpx; display: flex; align-items: center; justify-content: center; }
.chk .bx.on::after { content: ""; width: 18rpx; height: 18rpx; border-radius: 50%; background: var(--acc); }

/* ───── 留念：一张带得走的纸 ─────
   和卡一样是居中的：压在纸沿上的是我自己那一粒，下面是今晚收到的词、写给我的话（一行一行在 store/type.js 里断好）、
   写的人那一粒和名字，最下面是这一局的名字和日子。纸是暖白的，所以这里把颜色换成纸上的墨色。
   大家自己打的字（名字、写的话、这一局的名字）用系统黑体：手机上不一定有宋体（iPhone 的宋体要另外下载，安卓多半没有），
   混着排会一半宋一半黑。印上去的字（词、小标题、签名）才用宋体和签名体。 */
.keep { --bg: #f6efe4; --ink: #2a2126; --soft: rgba(42,33,38,.62); --faint: rgba(42,33,38,.36); --line: rgba(42,33,38,.15); --acc: #b0565f;
  position: relative; margin: 100rpx -16rpx 0; border-radius: 8rpx; background: linear-gradient(180deg, #f9f3ea 0%, #f3eadc 100%); color: var(--ink); padding: 0 52rpx 60rpx; display: flex; flex-direction: column; align-items: center; text-align: center; box-shadow: 0 48rpx 110rpx rgba(0,0,0,.42); animation: hang 1.4s cubic-bezier(.2,.7,.2,1) both; }
.keep::before { content: ""; position: absolute; left: 16rpx; top: 16rpx; right: 16rpx; bottom: 16rpx; border: 1px solid var(--line); border-radius: 4rpx; pointer-events: none; }
.keep .med { position: relative; z-index: 1; height: 104rpx; margin-top: -52rpx; flex-shrink: 0; }
.keep .med .orb { box-shadow: 0 0 0 10rpx #f9f3ea, 0 14rpx 40rpx rgba(60,30,30,.2); }
.keep .kme { margin-top: 26rpx; font-family: var(--f-ui); font-size: 36rpx; letter-spacing: .06em; line-height: 1.4; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.keep .klab { margin-top: 8rpx; font-family: var(--f-zh); font-size: 22rpx; letter-spacing: .32em; padding-left: .32em; color: var(--soft); line-height: 1.6; }
.keep .kw { margin-top: 44rpx; font-family: var(--f-big); font-size: 54rpx; line-height: 1.5; letter-spacing: .16em; }
.keep .kw.sm3 { font-size: 44rpx; }
.keep .kwl { display: flex; align-items: center; justify-content: center; white-space: nowrap; }
.keep .kwl text { padding-left: .16em; flex-shrink: 0; }
.keep .kwl .kdot { width: 7rpx; height: 7rpx; border-radius: 50%; background: var(--acc); margin: 0 28rpx; flex-shrink: 0; }
.keep .krule { width: 44rpx; height: 1px; background: var(--faint); margin-top: 52rpx; flex-shrink: 0; }
.keep .kn { margin-top: 46rpx; max-width: 100%; }
.keep .kt { font-family: var(--f-ui); font-size: 30rpx; line-height: 1.82; letter-spacing: .04em; }
.keep .kl { white-space: nowrap; }
.keep .ks { display: flex; align-items: center; justify-content: center; margin-top: 20rpx; font-family: var(--f-ui); font-size: 24rpx; letter-spacing: .06em; color: var(--soft); line-height: 1.4; }
.keep .ks .orb { margin-right: 14rpx; }
.keep .ke { margin-top: 8rpx; font-family: var(--f-zh); font-size: 20rpx; letter-spacing: .24em; padding-left: .24em; color: var(--acc); line-height: 1.6; }
.keep .kf { margin-top: 4rpx; display: flex; flex-direction: column; align-items: center; max-width: 100%; }
.keep .kf .sig { font-family: var(--f-sign); font-size: 78rpx; line-height: 1.1; color: var(--acc); margin-top: 40rpx; }
.keep .kf .kd { margin-top: 10rpx; font-family: var(--f-ui); font-size: 21rpx; letter-spacing: .14em; color: var(--soft); line-height: 1.6; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.keep .kf .kd .num { font-size: 22rpx; letter-spacing: .2em; }
.keep .kf .wm { margin-top: 22rpx; font-size: 19rpx; letter-spacing: .5em; padding-left: .5em; color: var(--faint); }
.sec { margin-top: 84rpx; }
.rule { height: 1px; background: var(--line); margin: 56rpx 0 0; }
.qr { display: block; width: 380rpx; height: 380rpx; margin: 28rpx auto 0; border-radius: 12rpx; background: #fff; }

/* ───── 从底下升上来的一张纸（小任务、暗号、更多）───── */
.mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 20; background: rgba(12,8,12,.5); animation: atm-in .3s ease both; }
.sheet { --bg: var(--sheet); position: fixed; left: 0; right: 0; bottom: 0; z-index: 21; background: var(--sheet); color: var(--ink); border-radius: 36rpx 36rpx 0 0; padding: 28rpx 56rpx calc(56rpx + env(safe-area-inset-bottom)); box-shadow: 0 -20rpx 80rpx rgba(0,0,0,.28); animation: sheet-in .42s cubic-bezier(.2,.8,.2,1) both; max-height: 86vh; overflow-y: auto; }
.sheet .grab { width: 64rpx; height: 6rpx; border-radius: 3rpx; background: var(--line); margin: 0 auto 40rpx; }
.sheet .it { display: flex; align-items: center; justify-content: space-between; padding: 30rpx 0; border-top: 1px solid var(--line); font-family: var(--f-zh); font-size: 29rpx; letter-spacing: .14em; }
.sheet .it:first-of-type { border-top: 0; }
.sheet .it .r { font-family: var(--f-ui); font-size: 23rpx; color: var(--faint); letter-spacing: .04em; }
@keyframes sheet-in { from { transform: translateY(100%); } to { transform: none; } }

/* ───── 出现的样子 ───── */
.in { animation: rise .7s cubic-bezier(.2,.7,.2,1) both; }
.in.d1 { animation-delay: .12s; } .in.d2 { animation-delay: .24s; } .in.d3 { animation-delay: .36s; } .in.d4 { animation-delay: .48s; }
.flip { animation: flip .8s cubic-bezier(.2,.7,.2,1) both; transform-origin: 50% 40%; }
@keyframes flip { from { opacity: 0; transform: perspective(1600rpx) rotateX(-12deg) translateY(30rpx); } to { opacity: 1; transform: none; } }
.pulse { animation: pulse 3.2s ease-in-out infinite; }
@keyframes pulse { 0%, 100% { opacity: .5; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .atm, .stars::after, .in, .flip, .pulse, .plate .pic, .plate .by, .act-n, .act-t, .act-m, .keep, .sheet, .mask, .ring.on::before, .ring.on::after { animation: none !important; }
}
</style>
