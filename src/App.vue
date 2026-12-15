<script>
export default {}
</script>

<style>
/* ─────────────────────────────────────────────
   得月 WITH MOON · 极简设计规则
   1. 只有一种墨色、一种纸色、一个点缀色（月光金，只用在「亮着的东西」上）
   2. 字号只有五级：72 / 52 / 34 / 28 / 22 rpx
   3. 留白靠间距，不靠色块；分隔只用一根发丝线
   4. 按钮两种：实心墨色 = 主要动作（每屏最多一个），描线 = 次要
   5. 标签、筛选只用文字，选中加下划线
   ───────────────────────────────────────────── */
page {
  --paper: #ffffff; --ink: #22252b; --wall: #f4f5f7; --stone: #8a8d94; --line: #e6e7ea; --moon: #24386b;
  --f-title: "Noto Serif SC", "Songti SC", "STSong", serif; --w-title: 400;
  --f-num: "Instrument Serif", "Noto Serif SC", serif; --w-num: 400; --en-style: normal; --en-case: uppercase;
  --f-quote: "Noto Serif SC", "Songti SC", "STSong", serif;
  --f-body: -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Helvetica Neue", sans-serif;
  background: var(--paper); color: var(--ink); font-size: 28rpx; line-height: 1.75; letter-spacing: .4rpx;
  font-family: var(--f-body); -webkit-font-smoothing: antialiased;
}
.wrap { padding: 16rpx 48rpx 120rpx; }

/* 字 */
.en, .stat-n, .date-d, .slot-t, .code, .num { font-family: var(--f-num); }
.en { text-transform: var(--en-case, lowercase); font-style: var(--en-style, normal); letter-spacing: .14em; }
.ce-d, .when-d, .tk-d, .stat-n, .mc-v, .date-d { letter-spacing: 0 !important; }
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
.link { color: var(--ink); font-size: 24rpx; border-bottom: 1px solid var(--ink); line-height: 1.4; padding-bottom: 2rpx; }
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
.btn { background: var(--ink); color: var(--paper); border-radius: 0; font-size: 26rpx; padding: 0; line-height: 96rpx; text-align: center; letter-spacing: 4rpx; border: 1px solid var(--ink); font-weight: 400; }
.btn::after { border: none; }
.btn.ghost { background: transparent; color: var(--ink); border-color: var(--ink); }
.btn.small { display: inline-block; margin: 0; flex-shrink: 0; line-height: 60rpx; padding: 0 32rpx; font-size: 24rpx; letter-spacing: 2rpx; }
.btn.small.ghost { border-color: var(--line); }
.btn[disabled] { opacity: .25; }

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
.fab { position: fixed; right: 48rpx; bottom: calc(48rpx + var(--window-bottom, 0px)); width: 96rpx; height: 96rpx; border-radius: 50%; background: var(--ink); color: var(--paper); font-size: 44rpx; font-weight: 200; display: flex; align-items: center; justify-content: center; z-index: 10; }
.stat { flex: 1; text-align: left; }
.stat-n { font-size: 72rpx; line-height: 1; letter-spacing: -1rpx; }

/* 日期与时段：发丝线格子 */
.dates .date { background: transparent !important; border: 1px solid var(--line); border-radius: 0 !important; color: var(--ink); }
.dates .date.on { background: var(--ink) !important; border-color: var(--ink); color: var(--paper) !important; }
.slot { background: transparent !important; border: 1px solid var(--line); border-radius: 0 !important; }
.slot.on { background: var(--ink) !important; border-color: var(--ink); color: var(--paper); }

/* 原来的深色色块，统一收成「一根墨线 + 留白」的强调段落 */
.walk, .ice, .mine-box, .invite-box, .host-cta, .propose, .done, .next, .weekly {
  background: transparent !important; color: var(--ink) !important; border: 0 !important; border-top: 1px solid var(--ink) !important; border-bottom: 1px solid var(--line) !important;
  border-radius: 0 !important; margin: 48rpx 0 !important; padding: 40rpx 0 !important; box-shadow: none !important;
}
.walk *, .ice *, .mine-box *, .invite-box *, .host-cta *, .propose *, .done *, .next *, .weekly * { color: var(--stone) !important; }
.walk .disp, .ice .disp, .mine-box .disp, .invite-box .disp, .host-cta .disp, .propose .disp, .done .disp, .next .disp, .weekly .disp,
.walk .stop text:last-child, .mine-s, .prop-m { color: var(--ink) !important; }
.walk .en, .ice .en, .mine-box .en, .invite-box .en, .host-cta .en, .propose .en, .done .en, .next .en, .weekly .w-k,
.walk-btn, .next-go, .mine-more, .weekly .link { color: var(--moon) !important; border-color: var(--moon) !important; }
.propose .btn { background: var(--ink) !important; color: var(--paper) !important; border-color: var(--ink) !important; }
.propose .btn.ghost { background: transparent !important; color: var(--ink) !important; }
.propose .btn * { color: inherit !important; }
.stop-n { border-color: var(--moon) !important; }

/* #ifdef H5 */
html[data-font="warm"] body, html[data-font="warm"] uni-page-body {
  --f-title: "Noto Serif SC", "Songti SC", "STSong", serif; --w-title: 500; --f-num: "Jost", "Helvetica Neue", sans-serif; --w-num: 300; --en-case: uppercase; --en-style: normal;
  font-family: "Jost", -apple-system, "PingFang SC", sans-serif;
}
/* #endif */
</style>
