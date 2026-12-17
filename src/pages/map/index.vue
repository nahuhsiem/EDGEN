<template>
  <view class="mp">
    <TopMark dark />
    <view class="head">
      <view class="en city">{{ city.en }}<text class="zh"> · 宁波</text></view>
      <view class="mode">
        <text :class="['mode-i', mode === 'spaces' && 'on']" @click="mode = 'spaces'; sel = null; selE = null">空间</text>
        <text :class="['mode-i', mode === 'events' && 'on']" @click="mode = 'events'; sel = null">活动</text>
      </view>
      <block v-if="mode === 'events'">
        <view class="title">{{ isReal ? (nearCount ? `你看得见 ${nearCount} 场` : '最近还没有活动') : `${RADIUS_KM} 公里内，你看得见 ${nearCount} 场` }}</view>
        <view class="sub"><text v-if="isReal">你进过的空间里，接下来要办的活动。</text><text v-else>按活动地点标出，联动用双圈。</text><text v-if="hiddenN && !isReal">还没解锁的活动不会标在地图上，拼上那家店才会出现。</text></view>
      </block>
      <block v-else>
      <view class="title">{{ litN ? `你拼上了 ${litN} 块` : '你的宁波拼图，还是空的' }}</view>
      <view class="sub">{{ isReal ? (isOwner ? '你的空间在这里。朋友转发给你别的空间，报名去一次，它也会拼上。' : '宁波藏着很多地方，没人知道有多少。报名去一次，它才算拼上；朋友转发给你的，先留一个虚线圈。') : isOwner ? '你的空间和一起联动过的空间会拼上。' : '宁波藏着很多地方，没人知道有多少。去过、参加过，它们才会出现；认识的人去过的地方，会留下一个问号。' }}</view>
      <view v-if="!isOwner && boxN && !isReal" class="dex-link" @click="toBox">你有 {{ boxN }} 个盲盒没拆 →</view>
      <view class="dex-link" @click="toDex">我的拼图 · 已拼上 {{ litN }} 块 →</view>
      </block>
      <scroll-view v-if="mode === 'spaces' && !isReal" scroll-x class="chips">
        <text :class="['chip', !filter && 'on']" @click="filter = ''">全部</text>
        <text v-for="k in TYPE_KEYS" :key="k" :class="['chip', filter === k && 'on']" @click="filter = filter === k ? '' : k">{{ TEMPLATES[k].label }}</text>
      </scroll-view>
    </view>

    <view class="map">
      <image class="map-bg" :src="bg" mode="aspectFill" />
      <text v-for="d in city.districts.filter(isOpen)" :key="d.name" class="district" :style="pos(d)">{{ d.name }}</text>
      <text v-for="l in city.landmarks.filter(isOpen)" :key="l.name" class="landmark" :style="pos(l)">{{ l.name }}</text>
      <image class="map-bg pz" :src="pz" mode="aspectFill" />
      <block v-if="mode === 'events'">
        <view v-if="!isReal" class="ring" :style="ringStyle" />
        <view v-if="!isReal" class="me" :style="pos(ME_POS)"><view class="me-dot" /><text class="me-t">我在{{ ME_POS.name }}</text></view>
        <view v-for="e in evts" :key="e.id" :class="['ev', e.kind === 'collab' && 'collab', e.access.level === 'via' && 'via', !e.near && 'far', selE && selE.id === e.id && 'sel']" :style="pos(e)" @click="selE = e">
          <view class="ev-dot" /><text class="ev-t en">{{ e.date.slice(5).replace('-', '.') }}</text>
        </view>
      </block>
      <view v-for="s in (mode === 'spaces' ? spaces.filter((x) => light(x) !== 'dim') : [])" :key="s.id" :class="['pt', light(s), shown(s) ? '' : 'faded', sel && sel.id === s.id && 'sel', mine(s) && 'mine']" :style="pos(pinOf(s))" @click="tap(s)">
        <view v-if="light(s) === 'via'" class="q">{{ s.sid ? '' : '？' }}</view>
        <view v-else class="dot" />
        <text v-if="(light(s) === 'lit' || s.sid) && shown(s)" class="pt-name">{{ cap(name(s)) }}</text>
      </view>
    </view>

    <view v-if="mode === 'spaces'" class="legend">
      <view class="row"><view class="lg lit" /><text>{{ isOwner ? '拼上的' : '我拼上的' }}</text></view>
      <view v-if="!isOwner && !isReal" class="row"><text class="lg-q">？</text><text>线索：认识的人去过</text></view>
      <view v-if="isReal && spaces.some((x) => light(x) === 'via')" class="row"><text class="lg-q"></text><text>朋友转发给你的，还没去过</text></view>
    </view>
    <view v-if="state.role === 'owner' && !isReal" class="mutual-link" @click="goMutual">主理人之间 · 互借场地、互相帮忙 ›</view>

    <view v-if="selE" class="sheet">
      <view class="between">
        <view>
          <view class="en s-type">{{ selE.kind === 'collab' ? 'collab · ' + selE.hosts.map(short).join(' × ') : short(selE.hosts[0]) }}</view>
          <view class="s-name">{{ selE.title }}</view>
          <view class="s-dist">{{ selE.date.slice(5) }} {{ selE.time }} · {{ selE.placeName }}<text v-if="!isReal"> · {{ selE.km }} km{{ selE.near ? '' : '（10km 外）' }}</text></view>
        </view>
        <text class="close" @click="selE = null">×</text>
      </view>
      <view class="why">{{ selE.desc }}</view>
      <view v-if="selE.access.level === 'via'" class="by">{{ selE.access.via.join('、') }} 去过这个空间，所以你看得见这场。</view>
      <view v-else-if="selE.access.bridge" class="by">参加这场联动，会拼上{{ short(selE.access.bridge) }}。</view>
      <view class="row" style="gap:20rpx;margin-top:28rpx">
        <button class="btn" style="flex:1" @click="openE(selE)">{{ isReal ? '看看这场' : '看看 · ' + selE.going + ' 人想去' }}</button>
        <button v-if="!isReal" class="btn ghost light" style="flex:1" @click="navTo(selE)">去这里</button>
      </view>
    </view>
    <view v-if="sel && sel.sid" class="sheet">
      <view class="between">
        <view>
          <view class="en s-type">{{ EN[sel.type] }} · {{ typeTag(sel.type, sel.kind) }}</view>
          <view class="s-name">{{ sel.name }}</view>
          <view class="s-dist">{{ [sel.district, sel.hours].filter(Boolean).join(' · ') }}</view>
        </view>
        <text class="close" @click="sel = null">×</text>
      </view>
      <view v-if="sel.intro" class="why">{{ sel.intro }}</view>
      <view class="by">{{ sel.kind === 'own' ? '你是这里的主理人' : sel.joined ? '你报名去过，拼上了这里' : '朋友转发给你的。报名去一次，就拼上了。' }}</view>
      <view class="row" style="gap:20rpx;margin-top:28rpx">
        <button class="btn" style="flex:1" @click="enterReal(sel)">进入空间</button>
        <button class="btn ghost light" style="flex:1" @click="toDex">看我的拼图</button>
      </view>
    </view>
    <view v-else-if="sel" class="sheet">
      <view class="between">
        <view>
          <view class="en s-type">{{ EN[sel.type] }} · {{ typeTag(sel.type, sel.kind) }}</view>
          <view class="s-name">{{ light(sel) === 'lit' ? name(sel) : '？？？' }}</view>
          <view class="s-dist">{{ light(sel) === 'lit' ? TEMPLATES[sel.type].space.district + ' · ' + TEMPLATES[sel.type].space.hours : '还没拼上' }}</view>
        </view>
        <text class="close" @click="sel = null">×</text>
      </view>
      <view v-if="light(sel) === 'lit'" class="why">“{{ sel.why }}”</view>
      <view v-if="light(sel) === 'lit' && how(sel)" class="by">{{ how(sel) }}，拼上了这里</view>
      <view v-if="light(sel) === 'via'" class="by">线索来自 {{ viaOf(sel).join('、') }}。名字、活动都还藏着，留意你常去的空间有没有和它联动。</view>
      <view v-if="light(sel) === 'lit'" class="week"><text class="week-k">本周</text>{{ sel.week }}</view>
      <view class="row" style="gap:20rpx;margin-top:28rpx">
        <button v-if="light(sel) === 'lit'" class="btn" style="flex:1" @click="enter(sel)">进入空间</button>
        <button v-else class="btn" style="flex:1" @click="toCity">看看能参加的活动</button>
        <button v-if="light(sel) === 'lit'" class="btn ghost light" style="flex:1" @click="navTo(sel)">去这里</button>
        <button v-else class="btn ghost light" style="flex:1" @click="toDex">看我的拼图</button>
      </view>
    </view>
    <PillBar current="map" />
  </view>
</template>

<script setup>
import TopMark from '../../components/TopMark.vue'
import PillBar from '../../components/PillBar.vue'
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { state, isOwner, isReal, resetDemo, visibleEvents, cityEvents, spaceShort, isUnlocked, revealed, myUnlocks, dexNoOf, sealedBoxes, realSpaces, switchSpace, exitPreview } from '../../store'
import { ME_POS, RADIUS_KM } from '../../store/collab'
import { TEMPLATES, TYPE_KEYS, typeTag } from '../../store/templates'
import { CITIES, cityMapSvg, veilSvg, pinOf } from '../../store/city'

const city = computed(() => CITIES[state.space.city] || CITIES['宁波'])
const bg = cityMapSvg()
const EN = { gallery: 'ART SPACE', cafe: 'CAFÉ', restaurant: 'RESTAURANT', bookstore: 'BOOKSTORE', boutique: 'BOUTIQUE', bar: 'BAR' }
const filter = ref(''), sel = ref(null), selE = ref(null), mode = ref('spaces')
// 同一个地点的多场活动错开一点，免得叠在一起
const evts = computed(() => { const seen = {}; return visibleEvents().filter((e) => e.kind !== 'blind' || e.revealed).map((e) => { const k = e.x + ',' + e.y; const n = (seen[k] = (seen[k] || 0) + 1) - 1; return { ...e, x: e.x + (n % 3) * 5 - (n ? 0 : 0), y: e.y + Math.floor(n / 3) * 4 + (n % 3 ? 2 : 0) } }) })
const nearCount = computed(() => evts.value.filter((e) => e.near).length)
const hiddenN = computed(() => cityEvents().length - evts.value.length)
const rev = computed(() => (isOwner.value || isReal.value ? [] : revealed()))
const boxN = computed(() => sealedBoxes().length)
const toBox = () => uni.navigateTo({ url: '/pages/box/index' })
const toDex = () => uni.navigateTo({ url: '/pages/dex/index' })
// 真实空间：拼上的是实心点，朋友转发来还没去过的是虚线圈
const spaces = computed(() => (isReal.value ? realSpaces().map((s) => ({ ...s, id: s.sid })) : city.value.spaces))
const light = (s) => (s.sid ? (s.joined ? 'lit' : 'via') : !s.type ? 'dim' : isUnlocked(s.type) ? 'lit' : rev.value.some((v) => v.type === s.type) ? 'via' : 'dim')
// 拼图：去过的空间所在那一块拼上，认识的人去过的那一块是虚线
// 地图只是地图：一整片夜色，只在你去过的店周围透出一圈
const openPts = computed(() => spaces.value.filter((s) => s.type && light(s) === 'lit').map(pinOf))
const pz = computed(() => veilSvg(openPts.value))
const isOpen = (p) => openPts.value.some((o) => Math.hypot(o.x - p.x, (o.y - p.y) * 1.4) < 9)
const litN = computed(() => spaces.value.filter((s) => light(s) === 'lit').length)
const viaOf = (s) => rev.value.find((v) => v.type === s.type)?.via || []
const how = (s) => myUnlocks().find((u) => u.type === s.type)?.how || ''
function tap(s) {
  const l = light(s)
  if (l === 'dim') return
  pick(s)
}
const toCity = () => { state.yueTab = 'city'; uni.switchTab({ url: '/pages/yue/index' }) }
// 10 公里的圈：示意地图上约等于宽度的 55%（地图高宽比 1.4）
const ringStyle = `left:${ME_POS.x}%;top:${ME_POS.y}%;width:110%;height:${110 / 1.4}%`
const short = (t) => spaceShort(t)
function openE(e) {
  if (!isReal.value) return uni.navigateTo({ url: '/pages/explore/detail?id=' + e.id })
  // 真实空间的活动：别的空间的，先换到那个空间
  if (e.kind === 'shelf') switchSpace(e.sid)
  selE.value = null
  uni.navigateTo({ url: '/pages/events/detail?id=' + e.eventId })
}
function enterReal(s) {
  if (state.preview && s.sid === state.sid) exitPreview()
  else if (!s.cur) switchSpace(s.sid)
  sel.value = null
  uni.switchTab({ url: '/pages/home/index' })
}
// 地图是首页：没扫过店内码的人先看入口页；别的页面跳过来时带上要看的模式和活动
const skipGate = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem('edgen-test') } catch (e) { return false } }
onShow(() => {
  if (!state.entered && !skipGate()) return uni.reLaunch({ url: '/pages/gate/index' })
  const g = state.mapGo; if (!g) return
  state.mapGo = null; sel.value = null; selE.value = null
  if (g.mode) mode.value = g.mode
  if (g.focus) setTimeout(() => { selE.value = evts.value.find((e) => e.id === g.focus) || null }, 0)
})
const pos = (p) => `left:${p.x}%;top:${p.y}%`
const name = (s) => (s.sid ? s.name : TEMPLATES[s.type].space.name.replace(/（.*）/, ''))
// 地图上的名字只有一行：太长的店名截一下，点开底下的卡片能看到全名
const cap = (n) => (n.length > 9 ? n.slice(0, 8) + '…' : n)
const shown = (s) => !filter.value || s.type === filter.value
const mine = (s) => (s.sid ? s.cur : state.role === 'member' && s.type === state.type)
const pick = (s) => { sel.value = s }
function enter(s) {
  const go = () => uni.switchTab({ url: '/pages/home/index' })
  if (s.type === state.type) return go()
  uni.showModal({
    title: `进入「${name(s)}」`, content: '演示版会切换到这个空间的示例数据', cancelText: '再看看', confirmText: '进入',
    success: (r) => { if (r.confirm) { const role = state.role; resetDemo(s.type); state.role = role; go() } },
  })
}
function navTo(s) {
  // 小程序里打开微信内置地图导航；网页演示里只提示
  // #ifdef MP-WEIXIN
  uni.openLocation({ latitude: s.lat, longitude: s.lng, name: s.type ? name(s) : s.placeName, address: s.type ? TEMPLATES[s.type].space.district : s.placeName })
  // #endif
  // #ifndef MP-WEIXIN
  uni.showToast({ title: '小程序里会打开微信地图导航', icon: 'none' })
  // #endif
}
const goMutual = () => uni.navigateTo({ url: '/pages/map/mutual' })
</script>

<style>
.mode { display: inline-flex; gap: 48rpx; margin: 16rpx 0 8rpx; }
.mode-i { padding: 8rpx 0; font-size: 26rpx; color: #8a7f73; border-bottom: 1px solid transparent; }
.mode-i.on { color: #e9c98e; border-bottom-color: #e9c98e; }
.ring { position: absolute; transform: translate(-50%, -50%); border: 1px dashed rgba(233, 201, 142, .45); border-radius: 50%; background: radial-gradient(circle, rgba(233, 201, 142, .06), rgba(233, 201, 142, 0) 70%); pointer-events: none; }
.me { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; z-index: 3; }
.me-dot { width: 20rpx; height: 20rpx; border-radius: 50%; background: #7fb3d5; box-shadow: 0 0 0 8rpx rgba(127, 179, 213, .25); }
.me-t { font-size: 20rpx; color: #a9cde3; margin-top: 8rpx; white-space: nowrap; }
.ev { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; z-index: 4; padding: 6rpx; }
.ev-dot { width: 26rpx; height: 26rpx; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: #e9c98e; }
.ev.collab .ev-dot { box-shadow: 0 0 0 5rpx #1f1b17, 0 0 0 8rpx #e9c98e; }
.ev-t { font-size: 20rpx; color: #f3ece1; margin-top: 6rpx; background: rgba(31, 27, 23, .75); padding: 0 8rpx; border-radius: 0; }
.ev.far { opacity: .35; }
.ev.sel .ev-dot { background: #fff6e0; }
.mutual-link { margin: 8rpx 40rpx 24rpx; font-size: 24rpx; color: #e9c98e; }
.mp { min-height: 100vh; background: #1f1b17; color: #f3ece1; padding-bottom: calc(190rpx + env(safe-area-inset-bottom)); box-sizing: border-box; }
.head { padding: 28rpx 40rpx 8rpx; }
.city { font-size: 22rpx; letter-spacing: 8rpx; color: #b5aa9c; font-weight: 300; }
.title { font-family: var(--f-title); font-size: 48rpx; margin: 12rpx 0 6rpx; }
.sub { font-size: 24rpx; color: #b5aa9c; }
.chips { white-space: nowrap; margin: 24rpx 0 8rpx; }
.chip { display: inline-block; padding: 6rpx 0; margin-right: 40rpx; font-size: 24rpx; color: #8a7f73; border-bottom: 1px solid transparent; }
.chip.on { color: #f3ece1; border-bottom-color: #f3ece1; }

.map { position: relative; width: 100%; padding-top: 140%; overflow: hidden; }
.map-bg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.district { position: absolute; transform: translate(-50%, -50%); font-family: var(--f-title); font-size: 40rpx; color: rgba(243, 236, 225, .10); letter-spacing: 16rpx; }
.landmark { position: absolute; transform: translate(-50%, -50%); font-size: 20rpx; color: rgba(207, 196, 181, .45); letter-spacing: 2rpx; }

.pt { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; }
.dot { width: 12rpx; height: 12rpx; border-radius: 50%; background: #5a5046; }
.pt.lit .dot { width: 12rpx; height: 12rpx; background: #f4ebe4; box-shadow: 0 0 0 4rpx rgba(233, 201, 142, .25); }
.pt.lit .glow { position: absolute; top: 50%; left: 50%; width: 90rpx; height: 90rpx; margin: -45rpx 0 0 -45rpx; border-radius: 50%; background: radial-gradient(circle, rgba(233, 201, 142, .45), rgba(233, 201, 142, 0) 70%); animation: breathe 3.6s ease-in-out infinite; }
.pt.lit { z-index: 2; padding: 10rpx; }
.pt.via { z-index: 2; padding: 10rpx; }
.pt.via .dot { width: 20rpx; height: 20rpx; background: transparent; border: 2px solid rgba(233, 201, 142, .7); box-shadow: 0 0 16rpx rgba(233, 201, 142, .35); }
.pt.via .pt-name { color: #b5aa9c; top: 58rpx; }
.lg.via { border: 2px solid #e9c98e; }
.ev.via .ev-dot { background: transparent; border: 2px solid #e9c98e; }
.pt-name { position: absolute; top: 34rpx; white-space: nowrap; font-family: var(--f-title); font-weight: 300; font-size: 22rpx; letter-spacing: 2rpx; color: #f4ebe4; }
.pt.sel .dot { box-shadow: 0 0 0 6rpx rgba(233, 201, 142, .35); }
.pt.mine .dot { background: #e9c98e; }
.pt.faded { opacity: .18; }
@keyframes breathe { 50% { transform: scale(1.25); opacity: .6; } }
@media (prefers-reduced-motion: reduce) { .pt.lit .glow { animation: none; } }

.legend { display: flex; flex-wrap: wrap; gap: 12rpx 36rpx; padding: 24rpx 40rpx; font-size: 22rpx; color: #b5aa9c; }
.lg { width: 16rpx; height: 16rpx; border-radius: 50%; margin-right: 12rpx; }
.lg.lit { background: #e9c98e; box-shadow: 0 0 12rpx #e9c98e; }
.lg.dim { background: #5a5046; }
.lg.mine { border: 2px solid #f3ece1; }

.sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; background: #ffffff; color: #4a3b3d; padding: 40rpx 40rpx calc(190rpx + env(safe-area-inset-bottom)); border-radius: 0; box-shadow: 0 -10rpx 40rpx rgba(0, 0, 0, .35); }
.s-type { font-size: 20rpx; letter-spacing: 6rpx; color: #9a8f83; }
.s-name { font-family: var(--f-title); font-size: 40rpx; margin: 8rpx 0 4rpx; }
.s-dist { font-size: 24rpx; color: #9a8f83; }
.close { font-size: 48rpx; color: #9a8f83; padding: 0 8rpx; line-height: 1; align-self: flex-start; }
.why { font-family: var(--f-quote); font-size: 30rpx; line-height: 1.8; margin: 28rpx 0 8rpx; }
.by { font-size: 22rpx; color: #b8925a; }
.week { margin-top: 20rpx; padding-top: 20rpx; border-top: 1px solid #e6ded3; font-size: 26rpx; }
.week-k { font-size: 20rpx; letter-spacing: 4rpx; color: #9a8f83; margin-right: 16rpx; }
.btn.ghost.light { color: #4a3b3d; }
.q { width: 36rpx; height: 36rpx; border: 1px dashed #c9a46a; border-radius: 50%; color: #e9c98e; font-size: 22rpx; text-align: center; line-height: 36rpx; }
.lg-q { width: 28rpx; height: 28rpx; border: 1px dashed #c9a46a; border-radius: 50%; color: #e9c98e; font-size: 18rpx; text-align: center; line-height: 28rpx; margin-right: 12rpx; }
.dex-link { font-size: 24rpx; color: #e9c98e; margin-top: 16rpx; }
.pz { z-index: 1; pointer-events: none; }
.pt, .ev, .me { z-index: 3; }
</style>
