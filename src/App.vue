<script>
// 小程序打开、回到前台：接着把没发完的改动发到云上，再看看云上有什么新的（网页演示里什么也不做）。
// 刚打开时顺手清掉手机上用不着的照片文件；回到前台时，上次没显示出来的照片再试一次
import { wake } from './store/sync'
import { sweepFiles, retryImages } from './store/img'
export default {
  onLaunch() { sweepFiles(); wake(true) },
  onShow() { retryImages(); wake(false) },
}
</script>

<style>
@import './styles/fonts.css';
/* ─────────────────────────────────────────────
   得月 WITH MOON · 极简设计规则
   1. 只有一种墨色、一种纸色、一个点缀色（月光金，只用在「亮着的东西」上）
   2. 字号只有五级：72 / 52 / 34 / 28 / 22 rpx
   3. 留白靠间距，不靠色块；分隔只用一根发丝线
   4. 按钮两种：实心墨色 = 主要动作（每屏最多一个），描线 = 次要
   5. 标签、筛选只用文字，选中加下划线
   ───────────────────────────────────────────── */
page {
  --paper: #ffffff; --ink: #3a3a3a; --wall: #f5f5f5; --stone: #777777; --line: #e3e3e3; --moon: #12365a;
  /* 跟 The Newt 一套：标题 Caslon（中文配宋体），正文 Nunito Sans（中文配苹方），列表首字母用花体 */
  --f-title: "WM Caslon", "Songti SC", "STSong", "Noto Serif SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; --w-title: 400;
  --f-num: "WM Caslon", "Songti SC", "Noto Serif SC", serif; --w-num: 400; --en-style: normal; --en-case: uppercase;
  --f-quote: "WM Caslon", "Songti SC", "STSong", "Noto Serif SC", serif;
  --f-body: "WM Nunito", -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --f-script: "WM Script", "Snell Roundhand", cursive;
  background: var(--paper); color: var(--ink); font-size: 28rpx; line-height: 1.75; letter-spacing: .4rpx;
  font-family: var(--f-body); -webkit-font-smoothing: antialiased;
}
.wrap { padding: 16rpx 48rpx 220rpx; }

/* 字 */
.en { font-family: var(--f-body); font-weight: 600; text-transform: var(--en-case, uppercase); font-style: normal; letter-spacing: .22em; }
/* 数字一律用 Caslon，不加字距 */
.stat-n, .date-d, .slot-t, .code, .num, .when-d, .when-t, .unl-n, .split-n, .c-no, .ce-d, .rank, .ev-date, .ev-t, .tk-d, .stop-n, .step-n, .m-n, .c-n, .en.big, .en.n, .en.no {
  font-family: var(--f-num) !important; font-weight: 400 !important; letter-spacing: 0 !important; text-transform: none !important;
}
/* 系统底栏藏起来，用页面里的悬浮胶囊底栏 */
/* #ifdef H5 */
uni-tabbar, .uni-tabbar-bottom { display: none !important; }
/* 系统底栏不显示了，框架给它留的那一条空白也不要（不然深色的地图页滚到底会露出一条白边） */
.uni-app--showtabbar uni-page-wrapper { height: 100% !important; }
.uni-app--showtabbar uni-page-wrapper::after { display: none !important; }
/* 手机上滚动条本来就不占位；电脑上看演示时也不要露出灰色滚动条 */
::-webkit-scrollbar { display: none; width: 0; height: 0; }
* { scrollbar-width: none; }
/* 框架会在 3 秒后去它自己的 CDN 预载一张标题栏阴影图；这里没用到阴影，也不该向外发请求 */
body::after { animation: none !important; }
/* #endif */
/* 花体首字母（The Newt 列表左边那个大写字母） */
.ini { font-family: var(--f-script); font-size: 76rpx; line-height: 1; color: var(--ink); width: 100rpx; flex-shrink: 0; text-align: left; font-weight: 400; letter-spacing: 0; }
/* 大写小字：店名、项目名下面那行英文 */
.caps { font-family: var(--f-title); text-transform: uppercase; letter-spacing: .24em; font-size: 22rpx; color: var(--ink); }
.en .zh, .zh-mix { font-style: normal; font-family: var(--f-body); }
.stat-n, .date-d, .num { font-weight: var(--w-num) !important; }
.serif { font-family: var(--f-quote); }
.h1, .h2, .sec-t, .disp { font-family: var(--f-title); font-weight: var(--w-title) !important; }
.h1 { font-size: 52rpx; line-height: 1.3; letter-spacing: 1rpx; }
.h2 { font-size: 32rpx; line-height: 1.45; margin-bottom: 6rpx; }
.sec { display: flex; justify-content: space-between; align-items: baseline; margin: 96rpx 0 8rpx; }
.sec-t { font-size: 34rpx; letter-spacing: 2rpx; line-height: 1.2; }
.muted { color: var(--stone); font-size: 24rpx; }
.body { line-height: 1.95; color: var(--ink); white-space: pre-wrap; }
.label { font-size: 22rpx; color: var(--stone); margin: 20rpx 0 4rpx; letter-spacing: 2rpx; }
.link { color: var(--moon); font-size: 22rpx; letter-spacing: 4rpx; font-weight: 600; border-bottom: 2rpx solid var(--moon); line-height: 1.4; padding-bottom: 2rpx; }
.arr { color: var(--stone); font-size: 28rpx; font-family: var(--f-num); }

/* 版式 */
.row { display: flex; align-items: center; }
.between { display: flex; justify-content: space-between; align-items: center; }
.gap { height: 24rpx; }
.card { background: transparent; border-top: 1px solid var(--line); padding: 36rpx 0; margin: 0; border-radius: 0; box-shadow: none; }
.card + .sec { margin-top: 96rpx; }
.sec + .card { border-top-color: var(--ink); }

/* 标签：只用文字 */
.tag { display: inline-block; padding: 0 0 2rpx; border: 0; border-bottom: 1px solid transparent; border-radius: 0; color: var(--stone); font-size: 24rpx; margin: 0 32rpx 12rpx 0; background: transparent; line-height: 1.6; white-space: nowrap; flex-shrink: 0; }
.tag.on { color: var(--ink); border-bottom-color: var(--ink); background: transparent; }
.tag.warn { color: var(--ink); }
.tag.ok { color: #5e7a58; }
.tag.moon { color: var(--moon); }
.tag.ok::before, .tag.warn::before, .tag.moon::before { content: ''; display: inline-block; width: 10rpx; height: 10rpx; border-radius: 50%; background: currentColor; margin-right: 10rpx; vertical-align: middle; }

/* 按钮 */
.btn { background: var(--moon); color: var(--paper); border-radius: 0; font-size: 24rpx; padding: 0; line-height: 92rpx; text-align: center; letter-spacing: 10rpx; border: 1px solid var(--moon); font-weight: 600; font-family: var(--f-body); }
.btn::after { border: none; }
.btn.ghost { background: transparent; color: var(--ink); border-color: var(--ink); }
.btn.small { display: inline-block; margin: 0; flex-shrink: 0; line-height: 60rpx; padding: 0 32rpx; font-size: 24rpx; letter-spacing: 2rpx; }
.btn.small.ghost { border-color: var(--line); }
.btn[disabled], .btn.off { opacity: .25; }
/* 按下去的样子：微信自带的是整块变浅灰，和深色按钮不搭，换成稍微变淡 */
.btn.button-hover { background: var(--moon); color: var(--paper); opacity: .78; }
.btn.ghost.button-hover { background: transparent; color: var(--ink); opacity: .55; }
.link-btn.button-hover { background: transparent; color: var(--moon); opacity: .55; }
/* 长得像文字链接的按钮（转发要用 open-type，所以必须是 button） */
.link-btn { background: transparent; border: 0; border-radius: 0; margin: 0; padding: 0 0 2rpx; line-height: 1.4; font-size: 22rpx; letter-spacing: 4rpx; font-weight: 600; color: var(--moon); border-bottom: 2rpx solid var(--moon); font-family: var(--f-body); overflow: visible; }
.link-btn::after { border: none; }
/* 主理人「用朋友的眼睛看」时，页面顶上的提示条 */
.pv { display: flex; justify-content: space-between; align-items: center; margin: 0 -48rpx; padding: 18rpx 48rpx; background: var(--moon); color: #ffffff; font-size: 22rpx; letter-spacing: 2rpx; }
.pv-l { border-bottom: 1px solid #ffffff; }

/* 表单 */
.input { background: transparent; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 18rpx 0; margin-bottom: 16rpx; font-size: 28rpx; min-height: 44rpx; }
.textarea { background: transparent; border: 1px solid var(--line); border-radius: 0; padding: 24rpx; margin-bottom: 16rpx; width: auto; height: 220rpx; font-size: 28rpx; box-sizing: border-box; width: 100%; }

/* 提示条：左侧一根线，不用色块 */
.banner { background: transparent; color: var(--ink); font-size: 24rpx; padding: 4rpx 0 4rpx 24rpx; margin: 24rpx 0; border-left: 2px solid var(--moon); border-radius: 0; line-height: 1.8; }

/* 分段切换：文字 + 下划线 */
.seg { display: flex; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 0; margin-bottom: 32rpx; overflow: visible; }
.seg-i { flex: none; margin-right: 48rpx; text-align: left; padding: 16rpx 0; color: var(--stone); font-size: 28rpx; border-bottom: 2px solid transparent; margin-bottom: -1px; background: transparent !important; }
.seg-i.on { color: var(--ink); border-bottom-color: var(--ink); }

.avatar { width: 68rpx; height: 68rpx; border-radius: 50%; background: transparent; border: 1px solid var(--line); color: var(--ink); font-family: var(--f-title); display: flex; align-items: center; justify-content: center; margin-right: 24rpx; flex-shrink: 0; font-size: 26rpx; }
.fab { position: fixed; right: 48rpx; bottom: calc(190rpx + env(safe-area-inset-bottom)); width: 96rpx; height: 96rpx; border-radius: 50%; background: var(--moon); color: var(--paper); font-size: 44rpx; font-weight: 200; display: flex; align-items: center; justify-content: center; z-index: 10; }
.stat { flex: 1; text-align: left; }
.stat-n { font-size: 72rpx; line-height: 1; letter-spacing: -1rpx; }

/* 日期与时段：发丝线格子 */
.dates .date { background: transparent !important; border: 1px solid var(--line); border-radius: 0 !important; color: var(--ink); }
.dates .date.on { background: var(--moon) !important; border-color: var(--moon); color: var(--paper) !important; }
.slot { background: transparent !important; border: 1px solid var(--line); border-radius: 0 !important; }
.slot.on { background: var(--moon) !important; border-color: var(--moon); color: var(--paper); }

/* 原来的深色色块，统一收成「一根墨线 + 留白」的强调段落 */
.walk, .ice, .mine-box, .invite-box, .host-cta, .propose, .done, .next, .weekly {
  background: transparent !important; color: var(--ink) !important; border: 0 !important; border-top: 1px solid var(--ink) !important; border-bottom: 1px solid var(--line) !important;
  border-radius: 0 !important; margin: 48rpx 0 !important; padding: 40rpx 0 !important; box-shadow: none !important;
}
/* 微信小程序的样式不认通配选择器 *，所以写成具体的标签 */
.walk view, .walk text, .ice view, .ice text, .mine-box view, .mine-box text, .invite-box view, .invite-box text, .host-cta view, .host-cta text, .propose view, .propose text, .done view, .done text, .next view, .next text, .weekly view, .weekly text { color: var(--stone) !important; }
.walk .disp, .ice .disp, .mine-box .disp, .invite-box .disp, .host-cta .disp, .propose .disp, .done .disp, .next .disp, .weekly .disp,
.walk .stop text:last-child, .mine-box .mine-s, .propose .prop-m { color: var(--ink) !important; }
.walk .en, .ice .en, .mine-box .en, .invite-box .en, .host-cta .en, .propose .en, .done .en, .next .en, .weekly .w-k,
.walk .walk-btn, .next .next-go, .mine-box .mine-more, .weekly .link { color: var(--moon) !important; border-color: var(--moon) !important; }
.propose .btn { background: var(--ink) !important; color: var(--paper) !important; border-color: var(--ink) !important; }
.propose .btn.ghost { background: transparent !important; color: var(--ink) !important; }
.propose .btn view, .propose .btn text { color: inherit !important; }
.stop-n { border-color: var(--moon) !important; }


</style>
