<template>
  <view v-if="x" class="wrap">
    <view class="tk">
      <view class="en tk-k">{{ wait ? 'waitlist' : checked ? 'welcome' : 'ticket' }}<text class="zh"> · {{ wait ? '候补中' : checked ? '已签到' : '入场票' }}</text></view>
      <view class="h1" style="margin-top:8rpx">{{ x.title }}</view>
      <view class="tk-when">
        <view class="en tk-d">{{ x.date.slice(5).replace('-', '.') }}</view>
        <view><view class="when-t" style="font-size:32rpx">{{ wk(x.date) }} {{ x.time }}</view><view class="muted">{{ x.placeName }}</view></view>
      </view>
      <view class="tk-cut"></view>
      <!-- 过了日子、没签到（或还在候补）：不再给二维码 -->
      <view v-if="over && !checked" class="h2" style="text-align:center">这一场已经过去了</view>
      <block v-else-if="wait">
        <view class="h2" style="text-align:center">名额满了，你排在候补</view>
        <view class="muted" style="text-align:center;margin-top:12rpx">{{ holder }} · 有人取消会按顺序补上。补上以后，这里会变成入场票。</view>
      </block>
      <!-- 签到了：二维码换成一句欢迎，和那天的月亮 -->
      <Welcome v-else-if="checked" :name="holder" :date="x.date" :time="x.time" />
      <block v-else>
        <image class="tk-qr" :src="qr" mode="aspectFit" />
        <view v-if="code" class="en tk-code">{{ code }}</view>
        <view class="muted" style="text-align:center">{{ holder }} · {{ code ? '到了给主理人扫一下，或者报票号' : '到了给主理人扫一下' }}</view>
        <!-- 留念票（0.24 起） -->
        <view v-if="kpWhat !== null" class="tk-kp">留念票<text v-if="kpWhat" class="muted"> · {{ kpWhat }}</text></view>
      </block>
    </view>
    <!-- 主理人送来了月光标本 -->
    <view v-if="kept" class="keep-l" @click="toKeep"><text class="keep-l-t">主理人送来一份月光标本</text><text class="link">打开看看</text></view>
    <!-- 活动当天：破冰卡的入口 -->
    <view v-if="iceToday" class="ice-l"><text class="link" @click="toIce">破冰卡</text><text class="muted ice-l-n">活动开始时，大家一起抽</text></view>
    <view v-if="!checked && !over" class="muted" style="text-align:center;margin-top:28rpx">{{ wait ? '它也在「我的」里，随时打开看有没有补上。' : '票也在「我的」里，随时打开。' }}</view>
  </view>
  <view v-else class="wrap"><view class="banner">找不到这张票。</view></view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad, onShow, onHide, onUnload } from '@dcloudio/uni-app'
import { state, ticketEventById, me, ticketCode, ticketReg, ticketHolder, iceEvent, ymd, eventById, hasStarted } from '../../store'
import { iceOf } from '../../store/icebreak'
import { pull, peekTicket } from '../../store/sync'
import { myKeep, fetchMyKeep } from '../../store/keep'
import { qrSvg } from '../../store/qr'
import Welcome from '../../components/Welcome.vue'
const id = ref('')
onLoad((q) => (id.value = q.id))
const x = computed(() => ticketEventById(id.value))
// 这一场的日子已经过了（票开着过了半夜，或者过几天再打开）
const over = computed(() => !!x.value && x.value.date < ymd(new Date()))
// 我在这场的那一行：是不是还排在候补、签到了没有
const mine = computed(() => (x.value ? ticketReg(x.value) : null))
const wait = computed(() => !!mine.value && mine.value.status === 'waitlist')
const checked = computed(() => !!mine.value && !!mine.value.checkedIn)
const holder = computed(() => ticketHolder(x.value))
// 活动当天、不是候补：票下面放破冰卡的入口（主理人关掉了就不放）
const iceToday = computed(() => {
  if (!x.value || !mine.value || wait.value || x.value.date !== ymd(new Date())) return false
  const it = iceEvent(id.value)
  return !!it && iceOf(it.ev).on
})
const toIce = () => uni.navigateTo({ url: '/pages/ice/index?id=' + id.value })
// 拿着留念票：票上写一句含什么（null = 普通票）
const kpWhat = computed(() => {
  if (!mine.value || !mine.value.kp) return null
  const it = iceEvent(id.value)
  return it && it.ev.kp ? it.ev.kp.what || '' : ''
})
// 这张票在哪家（正开着的这家，或者收起来的那家）
const sidOf = () => (x.value && x.value.kind === 'shelf' ? x.value.sid : state.sid)
// 打开票的时候看一眼云上：候补有没有补上（收起来的那家要带上它的 sid）
onShow(() => { const m = /^sh-(.+)-[^-]+$/.exec(id.value); pull(false, m ? m[1] : ''); startPeek(); peekKeep() })
onHide(() => stopPeek())
onUnload(() => stopPeek())
// 活动当天、票开着、还没签到：隔几秒问一次自己这一张（只读一行），主理人一签到，这里就换成欢迎。
// 头一分半每 3 秒一次，之后每 9 秒一次，6 分钟后不再问（下次打开再问）；签到了、关了票、切到后台都停
let peek = null, n = 0, busy = false
function stopPeek() { if (peek) { clearInterval(peek); peek = null } }
function startPeek() {
  stopPeek()
  n = 0
  // 示例空间、网页演示不连云：不问
  if (!x.value || (x.value.kind !== 'own' && x.value.kind !== 'shelf') || !state.kind) return
  peek = setInterval(async () => {
    n++
    if (n > 120 || !x.value || !mine.value || checked.value || wait.value || x.value.date !== ymd(new Date())) return stopPeek()
    if (n > 30 && n % 3) return
    if (busy) return
    busy = true
    const r = await peekTicket(sidOf(), x.value.eventId).catch(() => false)
    busy = false
    if (r === 'stop') stopPeek()
  }, 3000)
}
// 月光标本：签到过、活动开始以后，看一眼主理人有没有送来（示例空间记在活动身上）
const real = computed(() => !!x.value && (x.value.kind === 'own' || x.value.kind === 'shelf') && !!state.kind)
const kept = computed(() => {
  if (!x.value || !checked.value) return false
  if (real.value) return !!myKeep(sidOf(), x.value.eventId)
  const e = x.value.kind === 'own' && !state.kind ? eventById(x.value.eventId) : null
  return !!(e && e.keep && me.value && (e.keep.to || []).includes(me.value.id))
})
function peekKeep() {
  if (!real.value || !checked.value || state.preview) return
  const it = iceEvent(id.value)
  if (it && hasStarted(it.ev)) fetchMyKeep(sidOf(), x.value.eventId)
}
// 签到的消息是刚取回来的（看票时问到的、打开时看的那一眼）：再看一次有没有月光标本
watch(checked, (v) => { if (v) peekKeep() })
const toKeep = () => uni.navigateTo({ url: real.value ? `/pages/keep/view?sid=${sidOf()}&eid=${x.value.eventId}` : `/pages/keep/view?demo=${x.value.eventId}` })
// 真实空间的票带一个 6 位票号，主理人签到时用
const code = computed(() => (x.value ? ticketCode(x.value) : ''))
// 真实空间的票，二维码里就是票号（WM + 6 位），主理人在签到页扫一下就签上
const qr = computed(() => qrSvg(code.value ? 'WM' + code.value : `withmoon:ticket:${id.value}:${me.value?.id || 'guest'}`))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
</script>

<style>
.tk { border: 1px solid #3a3a3a; padding: 40rpx; margin-top: 24rpx; }
.tk-k { font-size: 22rpx; letter-spacing: 4rpx; color: #12365a; }
.tk-when { display: flex; align-items: center; gap: 28rpx; margin: 28rpx 0 8rpx; }
.tk-d { font-size: 72rpx; font-weight: 300; line-height: 1; }
.tk-cut { border-top: 1px dashed #c8c8c8; margin: 32rpx -40rpx; }
.tk-qr { width: 360rpx; height: 360rpx; display: block; margin: 0 auto 16rpx; }
.ice-l { text-align: center; margin-top: 36rpx; }
.keep-l { display: flex; justify-content: space-between; align-items: center; margin-top: 28rpx; padding: 28rpx 0; border-bottom: 1px solid var(--line); }
.keep-l-t { font-family: var(--f-title); font-size: 30rpx; color: var(--ink); }
.ice-l-n { margin-left: 20rpx; }
.tk-kp { text-align: center; margin-top: 16rpx; font-size: 26rpx; color: var(--ink); line-height: 1.7; }
.tk-code { text-align: center; font-family: var(--f-num); font-size: 56rpx; letter-spacing: 10rpx; margin-bottom: 8rpx; }
</style>
