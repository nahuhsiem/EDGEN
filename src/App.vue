<script>
export default {}
</script>

<style>
/* 骨架沿用 IN&OUT 出入艺术（留白、发丝线、Jost 数字），色调换成暖纸与暖墨，标题用宋体，更有人情味 */
page {
  --paper: #faf7f2; --ink: #2b2620; --wall: #f1ebe2; --stone: #9a8f83; --line: #e6ded3; --moon: #b8925a;
  background: var(--paper); color: var(--ink); font-size: 28rpx; line-height: 1.7; letter-spacing: .3rpx;
  /* 高级：细宋体标题 + Instrument Serif 斜体英文与数字 + 苹方正文 */
  --f-title: "Noto Serif SC", "Songti SC", "STSong", serif; --w-title: 400;
  --f-num: "Instrument Serif", "Noto Serif SC", serif; --w-num: 400; --en-style: italic;
  --f-quote: "Noto Serif SC", "Songti SC", "STSong", serif;
  font-family: -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Helvetica Neue", sans-serif;
}
.en, .stat-n, .date-d, .slot-t, .code, .num { font-family: var(--f-num); }
.en { text-transform: var(--en-case, lowercase); font-style: var(--en-style, normal); }
/* 中文不要斜体 */
.en .zh, .zh-mix { font-style: normal; font-family: -apple-system, "PingFang SC", sans-serif; }
.stat-n, .date-d, .num { font-weight: var(--w-num) !important; }
.wrap { padding: 8rpx 40rpx 80rpx; }

/* 卡片 = 发丝线分隔的一段，不用阴影和圆角 */
.card { background: transparent; border-top: 1px solid var(--line); padding: 32rpx 0; margin: 0; border-radius: 0; box-shadow: none; }
.card + .sec { margin-top: 56rpx; }
.serif { font-family: var(--f-quote); }
.h1, .h2, .sec-t, .disp { font-family: var(--f-title); }
.h1, .sec-t { font-weight: var(--w-title) !important; }
.h1 { font-size: 48rpx; font-weight: 600; line-height: 1.2; letter-spacing: 1rpx; }
.h2 { font-size: 32rpx; font-weight: var(--w-title); margin-bottom: 8rpx; line-height: 1.4; }
.sec { display: flex; justify-content: space-between; align-items: flex-end; margin: 64rpx 0 20rpx; }
.sec-t { font-size: 44rpx; font-weight: 500; letter-spacing: 2rpx; line-height: 1.1; }
.link { color: var(--ink); font-size: 26rpx; border-bottom: 1px solid var(--ink); line-height: 1.3; }
.muted { color: var(--stone); font-size: 24rpx; }
.body { line-height: 1.9; color: var(--ink); white-space: pre-wrap; }
.row { display: flex; align-items: center; }
.between { display: flex; justify-content: space-between; align-items: center; }
.gap { height: 20rpx; }
.label { font-size: 22rpx; color: var(--stone); margin: 12rpx 0 8rpx; letter-spacing: 2rpx; }

.tag { display: inline-block; padding: 2rpx 18rpx; border-radius: 999rpx; border: 1px solid var(--line); color: var(--stone); font-size: 22rpx; margin: 0 10rpx 10rpx 0; background: transparent; }
.tag.on { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.tag.warn { border-color: var(--ink); color: var(--ink); }
.tag.ok { border-color: #6f8f6a; color: #5d7d58; }
.tag.moon { border-color: var(--moon); color: var(--moon); }

.btn { background: var(--ink); color: var(--paper); border-radius: 999rpx; font-size: 28rpx; padding: 0; line-height: 92rpx; text-align: center; letter-spacing: 2rpx; border: 1px solid var(--ink); }
.btn::after { border: none; }
.btn.ghost { background: transparent; color: var(--ink); }
.btn.small { display: inline-block; margin: 0; flex-shrink: 0; line-height: 56rpx; padding: 0 28rpx; font-size: 24rpx; }
.btn[disabled] { opacity: .3; }

.input { background: transparent; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 16rpx 0; margin-bottom: 20rpx; font-size: 28rpx; min-height: 44rpx; }
.textarea { background: transparent; border: 1px solid var(--line); border-radius: 0; padding: 20rpx; margin-bottom: 20rpx; width: auto; height: 220rpx; font-size: 28rpx; }
.banner { background: var(--wall); color: var(--ink); font-size: 24rpx; padding: 22rpx 28rpx; margin-bottom: 24rpx; border-radius: 16rpx; }
.seg { display: flex; border: 1px solid var(--ink); border-radius: 999rpx; padding: 0; margin-bottom: 28rpx; overflow: hidden; }
.seg-i { flex: 1; text-align: center; padding: 14rpx 0; color: var(--ink); font-size: 26rpx; }
.seg-i.on { background: var(--ink); color: var(--paper); }
.avatar { width: 72rpx; height: 72rpx; border-radius: 50%; background: var(--wall); color: var(--moon); font-family: var(--f-title); display: flex; align-items: center; justify-content: center; font-weight: 500; margin-right: 22rpx; flex-shrink: 0; }
.fab { position: fixed; right: 40rpx; bottom: calc(40rpx + var(--window-bottom, 0px)); width: 104rpx; height: 104rpx; border-radius: 50%; background: var(--ink); color: var(--paper); font-size: 52rpx; font-weight: 200; display: flex; align-items: center; justify-content: center; z-index: 10; }
.stat { flex: 1; text-align: left; }
.stat-n { font-size: 64rpx; font-weight: 200; line-height: 1.1; letter-spacing: -2rpx; }

/* 预约与日期选择：通用 */
.dates .date { background: transparent; border: 1px solid var(--line); border-radius: 20rpx; }
.dates .date.on { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.date-d { font-weight: 300 !important; }
.slot { background: transparent !important; border: 1px solid var(--line); border-radius: 999rpx !important; }
.slot.on { background: var(--ink) !important; border-color: var(--ink); color: var(--paper); }
/* #ifdef H5 */
/* 「温润」字体：宋体标题 + Jost 数字（v0.2 的样子），在「我的」里可以切换对比 */
html[data-font="warm"] body, html[data-font="warm"] uni-page-body {
  --f-title: "Noto Serif SC", "Songti SC", "STSong", serif; --w-title: 500; --f-num: "Jost", "Helvetica Neue", sans-serif; --w-num: 300; --en-case: uppercase; --en-style: normal; --f-quote: "Noto Serif SC", "Songti SC", "STSong", serif;
  font-family: "Jost", -apple-system, "PingFang SC", sans-serif;
}
/* #endif */
</style>
