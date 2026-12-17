<template>
  <view class="ice-page">
  <!-- 首页（0.26 起，小程序只做破冰游戏）：开一个房间、输房间号进朋友的房间；只有一台手机就传着玩 -->
  <view v-if="home" class="wrap ice-home">
    <view class="en ice-k">wrmths<text class="zh"> · 破冰游戏</text></view>
    <view class="h1 ice-ht">第一次见面，</view>
    <view class="h1 ice-ht2">也能真的连上</view>
    <view class="muted ice-pv">给朋友的朋友们玩的破冰游戏。每人用自己的手机进同一个房间：看得到谁在、轮到谁，同一张卡一起翻开。最后各写一句话给她；互相都想加的，才交换微信。</view>
    <button class="btn ice-go" @click="toRoom">开一个房间</button>
    <view class="label ice-cl">朋友开好了房间？输入房间号</view>
    <view class="ice-edit">
      <input class="input ice-code" type="number" :value="codeIn" maxlength="6" placeholder="6 位数字" @input="codeInput" />
      <button class="btn ice-ok" :disabled="codeIn.length !== 6" @click="joinCode">进</button>
    </view>
    <view v-if="lastR" class="ice-acts"><text class="link" @click="backRoom">回到刚才的房间{{ lastR.t ? ' · ' + lastR.t : '' }}</text></view>
    <view class="ice-or">只有一台手机？</view>
    <view class="ice-acts"><text class="link" @click="onePhone">一台手机传着玩</text></view>
    <view class="muted ice-ver">WRMTHS · v0.26.0</view>
  </view>
  <!-- 开一局（0.24.1 起）：不用空间、不用活动。0.25 起可以写下今晚在场的人，一台手机传着抽 -->
  <view v-else-if="start" class="wrap">
    <view class="en ice-k">icebreaker<text class="zh"> · 破冰卡</text></view>
    <view class="h2 ice-t">开一局破冰卡</view>
    <view class="muted ice-pv">{{ SHARE_ON ? '开好以后转发到群里，大家点开就能抽，每人用自己的手机。' : '写下今晚在场的人，一台手机传着抽，卡上会点名。' }}</view>
    <view class="label">这一局叫什么（可以不写）</view>
    <input class="input" v-model="name" :maxlength="GAME_LEN" placeholder="比如：周四晚饭" />
    <view class="label">今晚谁在（可以不写，名字之间空一格）</view>
    <input class="input ice-names-in" v-model="namesIn" placeholder="比如：小雨 阿May 林林" />
    <view class="ice-she" @click="she = !she"><text :class="['ice-box', she && 'on']">{{ she ? '✓' : '' }}</text><text>今晚都是女生（卡上写「她」）</text></view>
    <button class="btn ice-go" @click="begin">开始</button>
    <view v-if="last" class="ice-acts"><text class="link" @click="resume">回到刚才那一局{{ last.name ? ' · ' + last.name : '' }}</text></view>
  </view>
  <view v-else-if="it" class="wrap">
    <view class="en ice-k">icebreaker<text class="zh"> · 破冰卡</text></view>
    <view class="h2 ice-t">{{ it.game ? it.name || '来抽一张' : it.ev.title }}</view>
    <!-- 开这一局的人：先发到群里（微信认证以后才打开） -->
    <view v-if="it.game && it.host && SHARE_ON" class="ice-send">
      <view class="muted">{{ sent ? '大家点开卡片就能抽。还有人没收到，就再发一次。' : '先发到群里，大家点开就能一起抽。' }}</view>
      <button :class="['btn', 'ice-sb', sent && 'ghost']" open-type="share" @click="sendTap">{{ sent ? '再发一次' : '发给朋友一起抽' }}</button>
    </view>
    <view v-if="!ice.on" class="banner">这场没有准备破冰卡。</view>
    <view v-else-if="early" class="banner">活动当天，这副卡才会打开。</view>
    <block v-else>
      <view v-if="preview" class="muted ice-pv">这是预览，现在抽的不会记下来。活动当天，来的人在自己的票上就能打开这副卡。</view>
      <!-- 三轮：初见、熟络、交心（主理人可以只玩到前一两轮） -->
      <view class="ice-rs">
        <view v-for="(x, i) in rounds" :key="x.key" :class="['ice-r', i === r && 'on']" :style="i === r ? 'color:' + x.c + ';border-bottom-color:' + x.c : ''" @click="pickRound(i)">
          <text class="ice-dot" :style="'background:' + x.c"></text>
          <text class="ice-rn">{{ x.name }}</text>
        </view>
      </view>
      <view class="ice-rk">{{ round.name }} · {{ round.note }}</view>
      <view v-if="who" class="ice-who">轮到 <text class="ice-wn" :style="'color:' + tone.c">{{ who }}</text></view>
      <view class="ice-card" :style="'background:' + tone.bg" @click="tapCard">
        <view v-if="card" :key="card.id + ':' + flip" class="ice-face ice-in">
          <view class="ice-artw"><image class="ice-art" :src="kind.art" mode="aspectFill" /><text v-if="kind.by" class="ice-by">{{ kind.by }}</text></view>
          <view class="ice-kd" :style="'color:' + kind.c"><text class="ice-dot" :style="'background:' + kind.c"></text><text>{{ say(kind.name) }}</text></view>
          <view class="ice-q">{{ say(card.q) }}</view>
          <view v-if="hint" class="ice-hint">{{ hint }}</view>
        </view>
        <view v-else-if="done" key="done" class="ice-body ice-in">
          <view class="ice-end">这一轮的卡都抽过了</view>
          <view class="muted ice-end-n">{{ next ? '可以去下一轮，也可以从头再抽一遍。' : '可以从头再抽一遍，或者就这样慢慢聊。' }}</view>
        </view>
        <view v-else key="back" class="ice-back">
          <view class="ice-artw"><image class="ice-bm" :src="round.art" mode="aspectFill" /><text v-if="round.by" class="ice-by">{{ round.by }}</text></view>
          <view class="ice-bt">
            <view class="ice-bn" :style="'color:' + round.c">{{ round.name }}</view>
            <view class="ice-tap">点一下，抽一张</view>
          </view>
        </view>
      </view>
      <button class="btn ice-go" :style="'background:' + tone.c + ';border-color:' + tone.c" @click="mainTap">{{ mainLabel }}</button>
      <view v-if="who && card" class="ice-acts"><text class="link" @click="skip">不想答，换一张</text></view>
      <view v-if="next" class="ice-acts"><text class="link" @click="pickRound(r + 1)">下一轮 · {{ next.name }}</text></view>
      <view class="muted ice-how">{{ how }}</view>
      <!-- 单独开的一局：写下在场的人，卡上点名 -->
      <view v-if="it.game" class="ice-acts"><text class="link" @click="openNames">{{ names.length ? '改一下在场的人' : '写下在场的人，卡上会点名' }}</text></view>
      <view v-if="it.game && editing" class="ice-edit">
        <input class="input" v-model="namesIn" placeholder="名字之间空一格，比如：小雨 阿May 林林" />
        <button class="btn ice-ok" @click="saveNames">好</button>
      </view>
    </block>
    <!-- 点开卡片进来的人：也可以再转给别人（微信认证以后） -->
    <view v-if="it.game && !it.host && SHARE_ON" class="ice-acts"><button class="link-btn" open-type="share" @click="sendTap">转发给朋友</button></view>
    <!-- 直接从卡片打开、前面没有页面：给一条路去得月 -->
    <view v-if="it.game && solo" class="ice-acts"><text class="link" @click="toApp">回到首页</text></view>
    <ShareSheet v-if="sheet" :info="sheet" @close="sheet = null" />
  </view>
  <view v-else class="wrap"><view class="banner">找不到这场活动。</view></view>
  </view>
</template>

<script setup>
// 破冰卡（0.24 起，0.25 重写）：三轮、五类卡、一类一种颜色；单独开的一局可以写下在场的人，卡上点名（见 store/icebreak.js）
// 没有参数、或者 ?new=1：首页（0.26 起：开一个房间 / 输房间号 / 一台手机传着玩）；?one=1 开一局传着玩的；
// ?g=编号&t=名字 是一局（不用空间、不用报名、不联网）；?id= 是活动里的破冰卡
import { ref, computed } from 'vue'
import { onLoad, onShow, onShareAppMessage } from '@dcloudio/uni-app'
import ShareSheet from '../../components/ShareSheet.vue'
import { state, iceEvent, ymd } from '../../store'
import { iceOf, iceRounds, roundOf, setRound, curCard, leftIn, drawCard, restartRound, forgetIce, GAME_LEN, gameOf, gamePath, startGame, markSent, wasSent, lastGame, cardText, kindOf, SHARE_ON, namesOf, setNames, turnOf, pairOf, dealTurn, sheOf } from '../../store/icebreak'
import { lastRoom } from '../../store/room'

const id = ref(''), demo = ref(false), flip = ref(0)
const start = ref(false), g = ref(''), t = ref(''), asGuest = ref(false), name = ref(''), sheet = ref(null), solo = ref(false)
const namesIn = ref(''), she = ref(true), editing = ref(false)
const home = ref(false), codeIn = ref(''), lastR = ref(null)
onLoad((q) => {
  q = q || {}
  id.value = q.id || ''
  home.value = !q.id && !q.g && q.one !== '1'
  start.value = q.one === '1'
  if (home.value) uni.setNavigationBarTitle({ title: 'WRMTHS' })
  g.value = q.g || ''
  t.value = q.t || ''
  // 网页演示里「模拟：朋友点开这张卡片」：同一个浏览器，当作点开的人来看
  asGuest.value = q.as === 'guest'
  // 演示设置里打开的（示例空间）：当作活动当天
  demo.value = q.demo === '1' && !state.kind
  if (preview.value) forgetIce(key.value) // 预览从头来，不影响活动当天
  // 只有单独开的一局能转发（而且要等微信认证）；活动里的破冰卡、开局页不转发
  // #ifdef MP-WEIXIN
  if (home.value || start.value || !g.value || !SHARE_ON) uni.hideShareMenu({})
  // #endif
})
onShow(() => { solo.value = getCurrentPages().length <= 1; if (home.value) lastR.value = lastRoom() })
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
const kind = computed(() => kindOf(card.value))
// 卡翻开时用这一类的颜色，卡背用这一轮的颜色
const tone = computed(() => (card.value ? kind.value : round.value || {}))

// ----- 在场的人（只有单独开的一局有）-----
const names = computed(() => { flip.value; return it.value && it.value.game ? namesOf(key.value) : [] })
const turn = computed(() => { flip.value; return names.value.length ? turnOf(key.value) : -1 })
const who = computed(() => (turn.value >= 0 ? names.value[turn.value] : ''))
const nextWho = computed(() => (names.value.length ? names.value[(turn.value + 1) % names.value.length] : ''))
const pair = computed(() => { flip.value; return names.value.length ? pairOf(key.value) : '' })
const sheMode = computed(() => { flip.value; return !!it.value && !!it.value.game && sheOf(key.value) })
const say = (s) => cardText(s, { b: pair.value, she: sheMode.value })
const hint = computed(() => (card.value && kind.value.hint ? say(kind.value.hint) : ''))
const mainLabel = computed(() => (card.value ? (who.value ? '下一位 · ' + nextWho.value : '换一张') : done.value ? '从头再抽一遍' : '抽一张'))
const how = computed(() => {
  if (!it.value || !it.value.game) return '每人抽一张，念给身边还不熟的人，请 TA 回答；答完换 TA 抽。不想答的，说一声「换一张」就好。'
  if (who.value) return '照着卡上做。答完按「下一位」，把手机递给下一个人。不想答也没关系：喝一口，换一张。'
  return '每人抽一张，念出来，照着做；答完换下一个人抽。不想答也没关系：喝一口，换一张。只有一台手机，就传着抽。'
})

function mainTap() {
  if (!round.value) return
  const rk = round.value.key
  const had = !!card.value
  if (done.value) restartRound(key.value, rk)
  drawCard(key.value, ice.value, rk)
  if (names.value.length) dealTurn(key.value, had)
  flip.value++
}
// 不想答：同一个人再抽一张
function skip() {
  if (!round.value) return
  drawCard(key.value, ice.value, round.value.key)
  if (names.value.length) dealTurn(key.value, false)
  flip.value++
}
// 点卡背也能抽
const tapCard = () => { if (!card.value && !done.value) mainTap() }
function pickRound(i) {
  if (i < 0 || i >= rounds.value.length || i === r.value) return
  setRound(key.value, i)
  flip.value++
}
function openNames() { namesIn.value = names.value.join(' '); editing.value = !editing.value }
function saveNames() {
  setNames(key.value, namesIn.value)
  if (card.value) dealTurn(key.value, false)
  editing.value = false
  flip.value++
}

// ----- 单独开的一局 -----
const last = computed(() => (start.value ? lastGame() : null))
function begin() {
  const x = startGame(name.value, { names: namesIn.value, she: she.value })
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
const toApp = () => uni.reLaunch({ url: '/pages/ice/index' })
// ----- 首页 -----
const toRoom = () => uni.navigateTo({ url: '/pages/room/index?new=1' })
const codeInput = (e) => { codeIn.value = String((e && e.detail && e.detail.value) || '').replace(/\D/g, '').slice(0, 6) }
const joinCode = () => { if (codeIn.value.length === 6) uni.navigateTo({ url: '/pages/room/index?c=' + codeIn.value }) }
const backRoom = () => { if (lastR.value) uni.navigateTo({ url: '/pages/room/index?r=' + lastR.value.id }) }
const onePhone = () => uni.navigateTo({ url: '/pages/ice/index?one=1' })
onShareAppMessage(() => {
  const x = it.value
  if (!x || !x.game) return { title: 'WRMTHS · 破冰游戏', path: '/pages/ice/index' }
  return { title: shareTitle(x), path: gamePath(x.g, x.name) }
})
</script>

<style>
/* 破冰卡这一页：暖一点、软一点（奶油底、圆角、每类卡一种颜色；卡面是女性画家的画，右下角写画家） */
.ice-page { min-height: 100vh; background: #fbf6f1; color: #4a3b3d; }
.ice-page .wrap { padding-bottom: 80rpx; }
.ice-k { font-size: 22rpx; letter-spacing: 4rpx; color: #b07a7f; padding-top: 24rpx; }
.ice-t { margin-top: 8rpx; color: #4a3b3d; }
.ice-pv { margin: 12rpx 0 4rpx; line-height: 1.7; }
.ice-page .input { background: #fff; border-radius: 20rpx; border-color: #eadfd8; }
.ice-she { display: flex; align-items: center; gap: 16rpx; margin: 28rpx 0 8rpx; font-size: 26rpx; color: #6e5c5e; }
.ice-box { width: 36rpx; height: 36rpx; line-height: 36rpx; text-align: center; border: 1px solid #c9a9ac; border-radius: 10rpx; font-size: 24rpx; color: #fff; background: #fff; }
.ice-box.on { background: #c4707a; border-color: #c4707a; }
.ice-send { margin: 16rpx 0 4rpx; line-height: 1.7; }
.ice-sb { margin-top: 20rpx; }
.ice-rs { display: flex; gap: 44rpx; margin: 36rpx 0 8rpx; }
.ice-r { display: flex; align-items: center; gap: 12rpx; color: #a8999a; font-size: 26rpx; letter-spacing: 4rpx; padding-bottom: 8rpx; border-bottom: 2px solid transparent; }
.ice-r.on { color: #4a3b3d; }
.ice-dot { display: inline-block; width: 16rpx; height: 16rpx; border-radius: 50%; }
.ice-rk { font-size: 22rpx; letter-spacing: 4rpx; color: #a8999a; margin: 14rpx 0 18rpx; }
.ice-who { font-size: 28rpx; color: #6e5c5e; margin: 0 0 18rpx; letter-spacing: 2rpx; }
.ice-wn { font-family: var(--f-title); font-size: 40rpx; margin-left: 8rpx; }
.ice-card { border-radius: 36rpx; overflow: hidden; min-height: 680rpx; display: flex; flex-direction: column; box-sizing: border-box; box-shadow: 0 16rpx 40rpx rgba(150, 100, 100, 0.12); }
.ice-face { display: flex; flex-direction: column; flex: 1; }
.ice-artw { position: relative; }
.ice-art { width: 100%; height: 300rpx; display: block; }
.ice-by { position: absolute; right: 22rpx; bottom: 14rpx; font-size: 18rpx; letter-spacing: 2rpx; color: rgba(255, 255, 255, 0.88); text-shadow: 0 1rpx 6rpx rgba(0, 0, 0, 0.5); }
.ice-kd { display: flex; align-items: center; gap: 12rpx; font-size: 24rpx; letter-spacing: 6rpx; margin: 32rpx 44rpx 0; }
.ice-q { font-family: var(--f-title); font-size: 42rpx; line-height: 1.65; color: #4a3b3d; margin: 20rpx 44rpx 0; }
.ice-hint { font-size: 24rpx; color: #8f7f80; margin: 22rpx 44rpx 40rpx; line-height: 1.6; }
.ice-body { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 48rpx 40rpx; }
.ice-end { font-family: var(--f-title); font-size: 38rpx; line-height: 1.6; }
.ice-end-n { margin-top: 16rpx; }
.ice-back { flex: 1; display: flex; flex-direction: column; }
.ice-bm { width: 100%; height: 520rpx; display: block; }
.ice-bt { padding: 28rpx 44rpx 40rpx; text-align: center; }
.ice-bn { font-family: var(--f-title); font-size: 44rpx; letter-spacing: 12rpx; }
.ice-tap { margin-top: 10rpx; font-size: 24rpx; color: #8f7f80; letter-spacing: 4rpx; }
.ice-page .ice-go { margin-top: 40rpx; border-radius: 999rpx; color: #fff; background: #c4707a; border-color: #c4707a; }
.ice-page .link { color: #9a5f68; border-bottom-color: #9a5f68; }
.ice-acts { text-align: center; margin: 28rpx 0 8rpx; }
.ice-acts .link-btn { display: inline-block; }
.ice-how { margin: 32rpx 0 8rpx; line-height: 1.8; }
.ice-edit { display: flex; gap: 16rpx; align-items: center; margin-top: 16rpx; }
.ice-edit .input { flex: 1; }
.ice-page .ice-ok { width: 140rpx; margin: 0; border-radius: 999rpx; background: #c4707a; border-color: #c4707a; color: #fff; }
/* 首页 */
.ice-ht { margin-top: 28rpx; font-size: 52rpx; color: #4a3b3d; }
.ice-ht2 { font-size: 52rpx; color: #a85a64; margin-bottom: 8rpx; }
.ice-cl { margin-top: 56rpx; }
.ice-code { letter-spacing: 8rpx; }
.ice-or { text-align: center; margin: 72rpx 0 0; font-size: 24rpx; color: #a8999a; letter-spacing: 4rpx; }
.ice-ver { text-align: center; margin-top: 72rpx; font-size: 20rpx; letter-spacing: 2rpx; }
.ice-in { animation: ice-in 0.6s ease-out both; }
@keyframes ice-in { from { opacity: 0; transform: translateY(12rpx); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .ice-in { animation: none; } }
</style>
