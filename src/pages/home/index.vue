<template>
  <view class="wrap home">
    <TopMark />
    <view class="cover">
      <view class="between">
        <view class="cover-type en">{{ EN[state.type] }} · {{ state.space.city === '宁波' ? 'Ningbo' : state.space.city }}</view>
        <view class="moon-wrap" @click="toMapTab"><view class="moon" /><text class="map-link">城市地图</text></view>
      </view>
      <view class="cover-name">{{ shortName }}</view>
      <view class="cover-sub">{{ tpl.label }}<text class="dot">·</text>{{ state.space.district }}<text v-if="state.space.appointmentOnly"><text class="dot">·</text>预约制</text></view>
    </view>

    <view class="greet">{{ greeting }}</view>
    <view v-if="state.role === 'guest'" class="intro">{{ state.space.intro }}</view>

    <view class="open">
      <view class="open-ic"><view class="open-h"></view><view class="open-m"></view></view>
      <view class="open-t">{{ openToday ? '今天开门' : '今天休息' }}</view>
      <view class="open-s">{{ state.space.hours }}</view>
    </view>

    <view v-if="isOwner" class="row stats">
      <view class="stat" @click="go('/pages/members/index')"><view class="stat-n">{{ state.members.length }}</view><view class="muted">社群成员</view></view>
      <view class="stat" @click="yue('booking')"><view class="stat-n">{{ todayBookings }}</view><view class="muted">今天的预约</view></view>
      <view class="stat" @click="yue('events')"><view class="stat-n">{{ upcoming.length }}</view><view class="muted">即将举办</view></view>
    </view>
    <button v-else-if="firstType" class="btn cta" @click="go('/pages/booking/new?type=' + firstType.id)">预约到访</button>

    <view v-if="next" class="feature" @click="go('/pages/events/detail?id=' + next.id)">
      <image class="feature-img" :src="cover(next)" mode="aspectFill" />
      <view class="en feature-k">next · {{ next.date.slice(5).replace('-', '.') }}<text class="zh"> {{ wk(next.date) }}</text></view>
      <view class="feature-t">{{ next.title }}</view>
      <view class="muted">{{ next.time }} · {{ next.place }} · {{ next.price ? '¥' + next.price : '免费' }}<text v-if="next.membersOnly"> · 仅社群成员</text></view>
    </view>

    <view class="links">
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
    <PillBar current="home" />
  </view>
</template>

<script setup>
import TopMark from '../../components/TopMark.vue'
import { computed } from 'vue'
import { onShareAppMessage, onShow } from '@dcloudio/uni-app'
import PillBar from '../../components/PillBar.vue'
import { state, tpl, isOwner, me, isOpenOn, ymd } from '../../store'
import { art } from '../../store/art'
// 得月只在店里：没扫过店内码的人，先看到入口页（自动化测试可跳过）
const skipGate = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem('edgen-test') } catch (e) { return false } }
const toMapTab = () => uni.switchTab({ url: '/pages/map/index' })
onShow(() => { if (!state.entered && !skipGate()) uni.reLaunch({ url: '/pages/gate/index' }) })

const today = ymd(new Date())
const openToday = computed(() => isOpenOn(today))
const todayBookings = computed(() => state.bookings.filter((b) => b.date === today && ['confirmed', 'pending'].includes(b.status)).length)
const greeting = computed(() => {
  const h = new Date().getHours()
  const t = h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'
  if (isOwner.value) return todayBookings.value ? `${t}。今天有 ${todayBookings.value} 位客人预约，记得留意他们。` : `${t}。今天还没有预约，适合给老朋友写几句话。`
  return me.value ? `${t}，${me.value.name}。欢迎回来。` : `${t}，欢迎来坐坐。`
})
const EN = { gallery: 'Gallery', cafe: 'Café', restaurant: 'Restaurant', bookstore: 'Bookstore', boutique: 'Boutique', bar: 'Bar' }
const firstType = computed(() => state.bookingTypes.find((b) => b.enabled))
const upcoming = computed(() => state.events.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1)))
// 访客先看公开的那一场
const next = computed(() => (state.role === 'guest' ? upcoming.value.find((e) => !e.membersOnly) : null) || upcoming.value[0])
const cover = (e) => e.cover || state.space.cover || art('ev-' + e.id, state.type, 0.66)
const shortName = computed(() => state.space.name.replace(/（.*）/, ''))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const go = (url) => uni.navigateTo({ url })
const yue = (t) => { state.yueTab = t; uni.switchTab({ url: '/pages/yue/index' }) }

// 微信里转发主页时，自动带上转发人的邀请码
onShareAppMessage(() => ({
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
.stats { margin: 40rpx 0 0; padding-top: 28rpx; border-top: 1px solid var(--line); }
.feature { margin-top: 56rpx; padding-top: 40rpx; border-top: 1px solid var(--line); }
.feature-img { width: 100%; height: 400rpx; display: block; background: var(--wall); }
.feature-k { font-size: 20rpx; color: var(--moon); margin-top: 28rpx; }
.feature-t { font-family: var(--f-title); font-size: 40rpx; line-height: 1.35; margin: 8rpx 0 6rpx; }
.links { display: flex; flex-wrap: wrap; gap: 44rpx; margin-top: 48rpx; padding-top: 32rpx; border-top: 1px solid var(--line); }
</style>
