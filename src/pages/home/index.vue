<template>
  <view class="wrap home">
    <TopMark />
    <view v-if="state.preview" class="pv" @click="backToOwner"><text>你正在用朋友的眼睛看</text><text class="pv-l">回到主理人视角</text></view>
    <view v-if="isRemote && state.gone" class="banner">主理人已经把这家空间从得月上拿掉了。不想留着它的话，可以在「我的」最底下把它拿掉。</view>
    <view class="cover">
      <view class="between">
        <view class="cover-type en">{{ EN[state.type] }} · {{ state.space.city === '宁波' ? 'Ningbo' : state.space.city }}</view>
        <view class="moon-wrap" @click="toMapTab"><view class="moon" /><text class="map-link">城市地图</text></view>
      </view>
      <view class="cover-name">{{ shortName }}</view>
      <view class="cover-sub">{{ typeTag(state.type, state.kind) }}<text v-if="state.space.district"><text class="dot">·</text>{{ state.space.district }}</text><text v-if="state.space.appointmentOnly"><text class="dot">·</text>预约制</text></view>
    </view>

    <view class="greet">{{ greeting }}</view>
    <view v-if="ownerEmpty" class="first">
      <button class="btn" @click="go('/pages/events/edit')">发一场活动</button>
      <view class="muted first-s">一场小小的就好：杯测、共读、开幕、长桌。发布后转发给朋友和熟客。</view>
    </view>
    <view v-if="state.role === 'guest' || (isRemote && state.space.intro)" class="intro">{{ state.space.intro }}</view>

    <view class="open">
      <view class="open-ic"><view class="open-h"></view><view class="open-m"></view></view>
      <view class="open-t">{{ openToday ? '今天开门' : '今天休息' }}</view>
      <view class="open-s">{{ state.space.hours }}</view>
      <view v-if="isReal && state.space.address" class="addr">{{ state.space.address }}<text class="addr-c" @click="copyAddr">复制</text></view>
    </view>

    <view v-if="isOwner && isReal && !(state.members.length || upcoming.length)" />
    <view v-else-if="isOwner && isReal" class="row stats">
      <view class="stat" @click="go('/pages/members/index')"><view class="stat-n">{{ state.members.length }}</view><view class="muted">社群成员</view></view>
      <view class="stat" @click="yue('events')"><view class="stat-n">{{ upcoming.length }}</view><view class="muted">即将举办</view></view>
      <view class="stat" @click="yue('events')"><view class="stat-n">{{ signups }}</view><view class="muted">报名</view></view>
    </view>
    <view v-else-if="isOwner" class="row stats">
      <view class="stat" @click="go('/pages/members/index')"><view class="stat-n">{{ state.members.length }}</view><view class="muted">社群成员</view></view>
      <view class="stat" @click="yue('booking')"><view class="stat-n">{{ todayBookings }}</view><view class="muted">今天的预约</view></view>
      <view class="stat" @click="yue('events')"><view class="stat-n">{{ upcoming.length }}</view><view class="muted">即将举办</view></view>
    </view>
    <button v-else-if="firstType" class="btn cta" @click="go('/pages/booking/new?type=' + firstType.id)">预约到访</button>
    <!-- 店家自己的小程序（主理人在空间资料里贴的链接）：朋友点一下过去 -->
    <button v-if="shopMini" :class="['btn', 'ghost', firstType ? 'cta2' : 'cta']" @click="toShopMini">{{ miniLabel(shopMini) }}</button>
    <!-- 真实空间的预约：主理人看到有几个等回复；客人看到自己约的下一个 -->
    <view v-if="isOwn && pendingBooks" class="bk-note" @click="yue('booking')">{{ pendingBooks }} 个预约等你回复</view>
    <view v-else-if="isRemote && myNextBook" class="bk-note" @click="go('/pages/booking/detail?id=' + myNextBook.id)">{{ myNextLabel }}</view>

    <view v-if="next" class="feature" @click="go('/pages/events/detail?id=' + next.id)">
      <image class="feature-img" :src="cover(next)" mode="aspectFill" @error="imgFail(cover(next))" />
      <view class="en feature-k">next · {{ next.date.slice(5).replace('-', '.') }}<text class="zh"> {{ wk(next.date) }}</text></view>
      <view class="feature-t">{{ next.title }}</view>
      <view class="muted">{{ next.time }} · {{ next.place }} · {{ next.price ? '¥' + next.price : '免费' }}<text v-if="next.membersOnly"> · 仅社群成员</text></view>
    </view>
    <view v-else-if="isReal" class="feature">
      <image class="feature-img" :src="spaceCover" mode="aspectFill" @error="imgFail(spaceCover)" />
      <view v-if="!isOwner" class="muted" style="margin-top:28rpx">这里暂时没有新的活动。</view>
    </view>

    <view v-if="isReal" class="links">
      <button v-if="!(isRemote && state.gone)" class="link-btn" open-type="share" @click="shareTap">{{ isOwner ? '转发我的空间' : '转发给朋友' }}</button>
      <text v-if="isOwn" class="link" @click="go('/pages/space/edit')">空间资料</text>
      <text v-if="isOwn && next" class="link" @click="go('/pages/events/edit')">再发一场</text>
      <text v-if="isOwn" class="link" @click="preview">朋友看到的样子</text>
    </view>
    <view v-else class="links">
      <block v-if="isOwner">
        <text class="link" @click="go('/pages/feed/post?kind=announce')">发公告</text>
        <text class="link" @click="go('/pages/booking/types')">预约设置</text>
        <text class="link" @click="go('/pages/invite/index')">邀请与推荐</text>
      </block>
      <block v-else>
        <text v-if="state.role === 'guest'" class="link" @click="go('/pages/invite/join?inv=ch_store')">加入社群</text>
        <text class="link" @click="go('/pages/feed/index')">公告</text>
        <text class="link" @click="go('/pages/nearby/index')">我们的附近</text>
        <text v-if="state.role !== 'guest'" class="link" @click="go('/pages/invite/index')">邀请朋友</text>
      </block>
    </view>
    <!-- #ifdef H5 -->
    <ShareSheet v-if="sheet" :info="sheet" @close="sheet = null" />
    <!-- #endif -->
    <PillBar current="home" />
  </view>
</template>

<script setup>
import TopMark from '../../components/TopMark.vue'
import { computed, ref } from 'vue'
import { onShareAppMessage, onShow } from '@dcloudio/uni-app'
import PillBar from '../../components/PillBar.vue'
import { state, tpl, isOwner, isOwn, isReal, isRemote, me, isOpenOn, ymd, shareInfo, previewAsGuest, exitPreview, seatsUsed, qt, FLEX } from '../../store'
import { art } from '../../store/art'
import { typeTag } from '../../store/templates'
import { showFlash } from '../../store/flash'
import { pull } from '../../store/sync'
import { firstShown, imgFail } from '../../store/img'
import { warm } from '../../store/cloud'
import { miniOf, miniLabel, openMini } from '../../store/mini'
// #ifdef H5
import ShareSheet from '../../components/ShareSheet.vue'
// #endif
// 得月只在店里：没扫过店内码的人，先看到入口页（自动化测试可跳过）
const skipGate = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem('edgen-test') } catch (e) { return false } }
const toMapTab = () => uni.switchTab({ url: '/pages/map/index' })
// 转发主页时卡片上用空间的封面：云上的照片先下载好一份
const warmCover = () => warm(state.space.cover)
onShow(() => { if (!state.entered && !skipGate()) return uni.reLaunch({ url: '/pages/gate/index' }); showFlash(); warmCover(); pull().then(warmCover) })

const today = ymd(new Date())
const openToday = computed(() => isOpenOn(today))
const todayBookings = computed(() => state.bookings.filter((b) => b.date === today && ['confirmed', 'pending'].includes(b.status)).length)
const greeting = computed(() => {
  const h = new Date().getHours()
  const t = h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'
  if (isOwner.value && isReal.value) {
    if (!next.value) return state.events.length ? `${t}。近期没有活动，发一场新的吧。` : `${t}。空间建好了，接下来发第一场活动。`
    // 说的是「下一场」自己的人数（含带来的朋友），不是所有活动加起来
    const n = seatsUsed(next.value), head = `${t}。下一场是${qt(next.value.title)}，`
    if (n >= next.value.capacity) return head + '已经报满了。'
    return n ? head + `已经有 ${n} 人报名。` : head + '转发出去，让朋友知道。'
  }
  if (isOwner.value) return todayBookings.value ? `${t}。今天有 ${todayBookings.value} 位客人预约，记得留意他们。` : `${t}。今天还没有预约，适合给老朋友写几句话。`
  return me.value ? `${t}，${me.value.name}。欢迎回来。` : `${t}，欢迎来坐坐。`
})
const EN = { gallery: 'Art Space', cafe: 'Café', restaurant: 'Restaurant', bookstore: 'Bookstore', boutique: 'Boutique', bar: 'Bar' }
const firstType = computed(() => state.bookingTypes.find((b) => b.enabled))
// 店家自己的小程序：只给朋友看（主理人自己在「朋友看到的样子」里也看得到）；空间已经拿掉了就不放
const shopMini = computed(() => (!isOwner.value && isReal.value && !(isRemote.value && state.gone) ? miniOf(state.space.mini) : null))
const toShopMini = () => openMini(shopMini.value, shortName.value)
const pendingBooks = computed(() => state.bookings.filter((b) => b.status === 'pending').length)
const myNextBook = computed(() => (me.value ? state.bookings.filter((b) => b.memberId === me.value.id && !b.refused && ['pending', 'confirmed', 'proposed'].includes(b.status) && b.date >= today)
  .sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1))[0] : null))
const myNextLabel = computed(() => {
  const b = myNextBook.value
  if (!b) return ''
  const t = state.bookingTypes.find((x) => x.id === b.typeId)
  const when = b.time === FLEX ? '时间等主理人回复' : `${Number(b.date.slice(5, 7))}月${Number(b.date.slice(8))}日 ${b.time}`
  const st = b.status === 'pending' && b.time !== FLEX ? '，等主理人确认' : b.status === 'proposed' ? '，主理人想换个时间' : ''
  return `你约了${t ? qt(t.name) : '到访'} · ${when}${st}`
})
const upcoming = computed(() => (isRemote.value && state.gone ? [] : state.events).filter((e) => e.date >= today && !e.cancelled).sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1)))
// 访客先看公开的那一场
const next = computed(() => (state.role === 'guest' ? upcoming.value.find((e) => !e.membersOnly) : null) || upcoming.value[0])
// 照片显示不出来（比如云上已经删了）就用下一张，最后是生成的插画
const cover = (e) => firstShown([e.cover, state.space.cover], art('ev-' + e.id, state.type, 0.66))
// 自己的空间里近期没有活动：把「发一场活动」放在第一屏
const ownerEmpty = computed(() => isOwner.value && isReal.value && !next.value)
const spaceCover = computed(() => firstShown([state.space.cover], art('sp-' + (state.sid || state.type), state.type, 0.66)))
// 即将举办的活动一共有多少人报名（含带来的朋友）
const signups = computed(() => upcoming.value.reduce((n, e) => n + seatsUsed(e), 0))
const sheet = ref(null)
const copyAddr = () => uni.setClipboardData({ data: `${state.space.name} ${state.space.address}`, fail: () => uni.showToast({ title: '没复制成', icon: 'none' }) })
function shareTap() {
  // #ifdef H5
  sheet.value = { ...shareInfo(null), image: spaceCover.value, sim: isOwn.value ? 'friend' : '' }
  // #endif
}
function preview() { previewAsGuest(null); uni.reLaunch({ url: '/pages/home/index' }) }
function backToOwner() { exitPreview(); uni.reLaunch({ url: '/pages/home/index' }) }
const shortName = computed(() => state.space.name.replace(/（.*）/, ''))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const go = (url) => uni.navigateTo({ url })
const yue = (t) => { state.yueTab = t; uni.switchTab({ url: '/pages/yue/index' }) }

// 微信里转发主页时，自动带上转发人的邀请码
onShareAppMessage(() => (isRemote.value && state.gone ? { title: '得月 WITH MOON', path: '/pages/map/index' } : isReal.value ? shareInfo(null) : {
  title: state.space.name,
  path: '/pages/invite/join?inv=' + (me.value ? me.value.inviteCode : 'ch_store'),
}))
</script>

<style>
.home { padding-bottom: 220rpx; }
.cover { padding: 32rpx 0 40rpx; border-bottom: 1px solid var(--ink); margin-bottom: 36rpx; }
.cover-type { font-size: 20rpx; color: var(--stone); }
.cover-name { font-family: var(--f-title); font-size: 68rpx; font-weight: 400; line-height: 1.2; margin: 56rpx 0 16rpx; letter-spacing: 2rpx; }
.cover-sub { font-size: 24rpx; color: var(--stone); letter-spacing: 2rpx; }
.dot { margin: 0 14rpx; }
.moon-wrap { display: flex; align-items: center; gap: 14rpx; }
.moon { width: 22rpx; height: 22rpx; border-radius: 50%; background: var(--moon); }
.map-link { font-size: 22rpx; color: var(--stone); }
.greet { font-family: var(--f-title); font-size: 32rpx; line-height: 1.7; }
.intro { color: #4a4a4a; font-size: 26rpx; margin-top: 8rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.open { padding: 32rpx 0 8rpx; margin-top: 8rpx; }
.open-ic { width: 40rpx; height: 40rpx; border: 3rpx solid var(--moon); border-radius: 50%; position: relative; box-sizing: border-box; }
.open-h, .open-m { position: absolute; left: 50%; bottom: 50%; width: 3rpx; background: var(--moon); transform-origin: bottom center; }
.open-h { height: 10rpx; transform: rotate(-60deg); }
.open-m { height: 14rpx; }
.open-t { font-family: var(--f-body); font-size: 46rpx; color: var(--moon); margin-top: 10rpx; letter-spacing: 2rpx; }
.open-s { font-size: 20rpx; letter-spacing: 5rpx; color: #4a4a4a; margin-top: 4rpx; }
.cta { margin-top: 40rpx; }
.cta2 { margin-top: 20rpx; }
.bk-note { margin: 28rpx 0 8rpx; font-size: 26rpx; color: var(--moon); line-height: 1.6; }
.first { margin-top: 36rpx; }
.first-s { margin-top: 20rpx; }
.stats { margin: 40rpx 0 0; padding-top: 28rpx; border-top: 1px solid var(--line); }
.feature { margin-top: 56rpx; padding-top: 40rpx; border-top: 1px solid var(--line); }
.feature-img { width: 100%; height: 400rpx; display: block; background: var(--wall); }
.feature-k { font-size: 20rpx; color: var(--moon); margin-top: 28rpx; }
.feature-t { font-family: var(--f-title); font-size: 40rpx; line-height: 1.35; margin: 8rpx 0 6rpx; }
.links { display: flex; flex-wrap: wrap; align-items: center; gap: 28rpx 44rpx; margin-top: 48rpx; padding-top: 32rpx; border-top: 1px solid var(--line); }
.addr { font-size: 22rpx; color: var(--stone); margin-top: 14rpx; }
.addr-c { margin-left: 20rpx; color: var(--moon); border-bottom: 1px solid var(--moon); }

</style>
