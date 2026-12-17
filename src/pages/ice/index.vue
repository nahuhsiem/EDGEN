<template>
  <!-- 开一局（0.24.1 起）：不用空间、不用活动；起个名字（可以不写），开好就转发 -->
  <view v-if="start" class="wrap">
    <view class="en ice-k">icebreaker<text class="zh"> · 破冰卡</text></view>
    <view class="h2 ice-t">开一局破冰卡</view>
    <view class="muted ice-pv">不用建空间，也不用报名。开好以后转发到群里，大家点开就能抽，每人用自己的手机。</view>
    <view class="label">这一局叫什么（可以不写）</view>
    <input class="input" v-model="name" :maxlength="GAME_LEN" placeholder="比如：周四晚饭" />
    <button class="btn ice-go" @click="begin">开始</button>
    <view v-if="last" class="ice-acts"><text class="link" @click="resume">回到刚才那一局{{ last.name ? ' · ' + last.name : '' }}</text></view>
  </view>
  <view v-else-if="it" class="wrap">
    <view class="en ice-k">icebreaker<text class="zh"> · 破冰卡</text></view>
    <view class="h2 ice-t">{{ it.game ? it.name || '来抽一张' : it.ev.title }}</view>
    <!-- 开这一局的人：先发到群里 -->
    <view v-if="it.game && it.host" class="ice-send">
      <view class="muted">{{ sent ? '大家点开卡片就能抽。还有人没收到，就再发一次。' : '先发到群里，大家点开就能一起抽。' }}</view>
      <button :class="['btn', 'ice-sb', sent && 'ghost']" open-type="share" @click="sendTap">{{ sent ? '再发一次' : '发给朋友一起抽' }}</button>
    </view>
    <view v-if="!ice.on" class="banner">这场没有准备破冰卡。</view>
    <view v-else-if="early" class="banner">活动当天，这副卡才会打开。</view>
    <block v-else>
      <view v-if="preview" class="muted ice-pv">这是预览，现在抽的不会记下来。活动当天，来的人在自己的票上就能打开这副卡。</view>
      <!-- 三轮：新月、上弦、满月（主理人可以只玩到前一两轮） -->
      <view class="ice-rs">
        <view v-for="(x, i) in rounds" :key="x.key" :class="['ice-r', i === r && 'on']" @click="pickRound(i)">
          <image class="ice-rm" :src="moonOf(x)" mode="aspectFit" />
          <text class="ice-rn">{{ x.name }}</text>
        </view>
      </view>
      <view class="ice-card" @click="tapCard">
        <view class="ice-rk">{{ round.name }} · {{ round.note }}</view>
        <view v-if="card" :key="card.id" class="ice-body ice-in">
          <view class="ice-q">{{ card.q }}</view>
          <view v-if="card.own" class="ice-own">主理人写的</view>
        </view>
        <view v-else-if="done" key="done" class="ice-body ice-in">
          <view class="ice-end">这一轮的卡都抽过了</view>
          <view class="muted ice-end-n">{{ next ? '可以去下一轮，也可以从头再抽一遍。' : '可以从头再抽一遍，或者就这样慢慢聊。' }}</view>
        </view>
        <view v-else key="back" class="ice-body ice-back">
          <image class="ice-bm" :src="moonOf(round)" mode="aspectFit" />
        </view>
      </view>
      <button class="btn ice-go" @click="drawOne">{{ card ? '换一张' : done ? '从头再抽一遍' : '抽一张' }}</button>
      <view v-if="next" class="ice-acts"><text class="link" @click="pickRound(r + 1)">下一轮 · {{ next.name }}</text></view>
      <view class="muted ice-how">每人抽一张，念给身边还不熟的人，请 TA 回答；答完换 TA 抽。不想答的，说一声「换一张」就好。<text v-if="it.game">只有一台手机，就传着抽。</text></view>
    </block>
    <!-- 点开卡片进来的人：也可以再转给别人 -->
    <view v-if="it.game && !it.host" class="ice-acts"><button class="link-btn" open-type="share" @click="sendTap">转发给朋友</button></view>
    <!-- 直接从卡片打开、前面没有页面：给一条路去得月 -->
    <view v-if="it.game && solo" class="ice-acts"><text class="link" @click="toApp">去得月看看</text></view>
    <ShareSheet v-if="sheet" :info="sheet" @close="sheet = null" />
  </view>
  <view v-else class="wrap"><view class="banner">找不到这场活动。</view></view>
</template>

<script setup>
// 破冰卡（0.24 起）：活动开始的时候大家抽卡互相问。一张卡、换一张、下一轮；不记分，不联网也能玩（见 store/icebreak.js）
// 0.24.1 起也能单独开一局：?new=1 开局，?g=编号&t=名字 是转发出去的那一局（不用空间、不用报名、不联网）
import { ref, computed } from 'vue'
import { onLoad, onShow, onShareAppMessage } from '@dcloudio/uni-app'
import ShareSheet from '../../components/ShareSheet.vue'
import { state, iceEvent, ymd } from '../../store'
import { iceOf, iceRounds, roundOf, setRound, curCard, leftIn, drawCard, restartRound, forgetIce, GAME_LEN, gameOf, gamePath, startGame, markSent, wasSent, lastGame } from '../../store/icebreak'
import { moonSvg } from '../../store/moon'

const id = ref(''), demo = ref(false), flip = ref(0)
const start = ref(false), g = ref(''), t = ref(''), asGuest = ref(false), name = ref(''), sheet = ref(null), solo = ref(false)
onLoad((q) => {
  q = q || {}
  id.value = q.id || ''
  start.value = q.new === '1'
  g.value = q.g || ''
  t.value = q.t || ''
  // 网页演示里「模拟：朋友点开这张卡片」：同一个浏览器，当作点开的人来看
  asGuest.value = q.as === 'guest'
  // 演示设置里打开的（示例空间）：当作活动当天
  demo.value = q.demo === '1' && !state.kind
  if (preview.value) forgetIce(key.value) // 预览从头来，不影响活动当天
  // 只有单独开的一局能转发；活动里的破冰卡、开局页不转发
  // #ifdef MP-WEIXIN
  if (start.value || !g.value) uni.hideShareMenu({})
  // #endif
})
onShow(() => { solo.value = getCurrentPages().length <= 1 })
const it = computed(() => {
  if (g.value) {
    const x = gameOf(g.value, t.value)
    return x && asGuest.value ? { ...x, host: false } : x
  }
  return iceEvent(id.value)
})
const ice = computed(() => iceOf(it.value && it.value.ev))
const today = ymd(new Date())
// 主理人在活动之前打开：预览，抽的不记下来（记在另一处，下次打开清掉）
const preview = computed(() => !!it.value && !it.value.game && it.value.host && it.value.ev.date > today && !demo.value)
// 客人在活动之前打不开（卡留到当天）
const early = computed(() => !!it.value && !it.value.game && !it.value.host && it.value.ev.date > today && !demo.value)
const key = computed(() => (it.value ? (preview.value ? 'pv:' : '') + it.value.key : ''))
const rounds = computed(() => iceRounds(ice.value))
const r = computed(() => { flip.value; return Math.min(Math.max(key.value ? roundOf(key.value) : 0, 0), rounds.value.length - 1) })
const round = computed(() => rounds.value[r.value])
const next = computed(() => rounds.value[r.value + 1] || null)
const card = computed(() => { flip.value; return key.value && round.value ? curCard(key.value, ice.value, round.value.key) : null })
// 这一轮抽完了：没有翻开的卡，也没有剩下的
const done = computed(() => { flip.value; return !card.value && !!round.value && leftIn(key.value, ice.value, round.value.key) === 0 })
const moonOf = (x) => moonSvg(x.moon, { line: '#c9c4b8' })

function drawOne() {
  if (!round.value) return
  const rk = round.value.key
  if (done.value) restartRound(key.value, rk)
  drawCard(key.value, ice.value, rk)
  flip.value++
}
// 点卡背也能抽
const tapCard = () => { if (!card.value && !done.value) drawOne() }
function pickRound(i) {
  if (i < 0 || i >= rounds.value.length || i === r.value) return
  setRound(key.value, i)
  flip.value++
}

// ----- 单独开的一局 -----
const last = computed(() => (start.value ? lastGame() : null))
function begin() {
  const x = startGame(name.value)
  // redirectTo：开局页不留在下面，返回直接回到开局之前那一页
  uni.redirectTo({ url: x.path })
}
const resume = () => { if (last.value) uni.redirectTo({ url: gamePath(last.value.g, last.value.name) }) }
const sent = computed(() => !!it.value && wasSent(it.value.key))
const shareTitle = (x) => (x.name ? x.name + '：来抽一张破冰卡' : '来抽一张破冰卡')
// 小程序里按钮自己会打开微信的转发面板；网页演示里用一张模拟的卡片代替
function sendTap() {
  const x = it.value
  if (!x || !x.game) return
  if (x.host) markSent(x.key)
  // #ifdef H5
  sheet.value = { title: shareTitle(x), path: gamePath(x.g, x.name), image: '', sim: 'friend' }
  // #endif
}
const toApp = () => uni.reLaunch({ url: '/pages/map/index' })
onShareAppMessage(() => {
  const x = it.value
  if (!x || !x.game) return { title: '得月 WITH MOON', path: '/pages/map/index' }
  return { title: shareTitle(x), path: gamePath(x.g, x.name) }
})
</script>

<style>
.ice-k { font-size: 22rpx; letter-spacing: 4rpx; color: var(--moon); margin-top: 24rpx; }
.ice-t { margin-top: 8rpx; }
.ice-pv { margin: 12rpx 0 4rpx; line-height: 1.7; }
.ice-send { margin: 16rpx 0 4rpx; line-height: 1.7; }
.ice-sb { margin-top: 20rpx; }
.ice-rs { display: flex; gap: 48rpx; margin: 36rpx 0 24rpx; }
.ice-r { display: flex; align-items: center; gap: 12rpx; color: var(--stone); font-size: 24rpx; letter-spacing: 4rpx; padding-bottom: 6rpx; border-bottom: 1px solid transparent; }
.ice-r.on { color: var(--ink); border-bottom-color: var(--ink); }
.ice-rm { width: 36rpx; height: 36rpx; display: block; }
.ice-card { border: 1px solid var(--ink); padding: 36rpx 40rpx 48rpx; min-height: 560rpx; display: flex; flex-direction: column; box-sizing: border-box; }
.ice-rk { font-size: 22rpx; letter-spacing: 6rpx; color: var(--stone); }
.ice-body { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 24rpx 0; }
.ice-q { font-family: var(--f-title); font-size: 46rpx; line-height: 1.6; color: var(--ink); }
.ice-own { margin-top: 32rpx; font-size: 22rpx; letter-spacing: 6rpx; color: var(--stone); }
.ice-end { font-family: var(--f-title); font-size: 38rpx; line-height: 1.6; }
.ice-end-n { margin-top: 16rpx; }
.ice-bm { width: 220rpx; height: 220rpx; display: block; }
.ice-go { margin-top: 36rpx; }
.ice-acts { text-align: center; margin: 32rpx 0 8rpx; }
.ice-acts .link-btn { display: inline-block; }
.ice-how { margin: 36rpx 0 8rpx; line-height: 1.8; }
.ice-in { animation: ice-in 0.6s ease-out both; }
@keyframes ice-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ice-in { animation: none; } }
</style>
