<template>
  <view class="wrap">
    <view class="cover">
      <view class="cover-type en">{{ EN[state.type] }} · {{ state.space.city === '宁波' ? 'NINGBO' : state.space.city }}</view>
      <view class="cover-name">{{ state.space.name }}</view>
      <view class="cover-sub">{{ tpl.label }} · {{ state.space.district }}</view>
      <view v-if="state.space.appointmentOnly" class="appt en">BY APPOINTMENT<text class="zh"> · 预约制</text></view>
      <view class="cover-mark en"><text class="zh">得月</text> EDGEN</view>
      <view class="moon" @click="go('/pages/map/index')" />
      <view class="map-link" @click="go('/pages/map/index')">城市地图 ›</view>
    </view>

    <view class="card" style="border-top:0">
      <view class="greet serif">{{ greeting }}</view>
      <view class="body">{{ state.space.intro }}</view>
      <view class="gap" />
      <view class="muted">营业时间：{{ state.space.hours }}</view>
      <view class="gap" />
      <view class="row stats">
        <view class="stat"><view class="stat-n">{{ state.members.length }}</view><view class="muted">社群成员</view></view>
        <view class="stat"><view class="stat-n">{{ upcoming.length }}</view><view class="muted">即将举办</view></view>
        <view class="stat" @click="tab('/pages/group/index')"><view class="stat-n">{{ state.posts.length }}</view><view class="muted">小组帖子</view></view>
      </view>
    </view>

    <view class="near-strip" @click="yue('city')">
      <view><view class="en near-k">near you · 10km</view><view class="disp near-t">{{ nearN ? `附近有 ${nearN} 场好玩的` : '你的宁波还是暗的，先预约一次'}}<text v-if="collabN"> · {{ collabN }} 场跨界联动</text></view></view>
      <text class="near-go">›</text>
    </view>

    <view v-if="state.role === 'guest'" class="card">
      <view class="h2">你还不是社群成员</view>
      <view class="muted">加入后可以收到公告、报名仅限社群成员的活动。</view>
      <view class="gap" />
      <button v-if="state.space.appointmentOnly && firstType" class="btn" @click="go('/pages/booking/new?type=' + firstType.id)">预约到访</button>
      <button :class="['btn', state.space.appointmentOnly && 'ghost']" :style="state.space.appointmentOnly ? 'margin-top:20rpx' : ''" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
    </view>
    <view v-else class="row" style="gap:20rpx">
      <button class="btn ghost" style="flex:1" @click="go('/pages/invite/index')">{{ isOwner ? '邀请与推荐' : '邀请朋友' }}</button>
      <button v-if="isOwner" class="btn" style="flex:1" @click="go('/pages/feed/post?kind=announce')">发公告</button>
    </view>

    <view class="sec"><text class="sec-t">预约</text><text class="link" @click="yue('booking')">{{ isOwner ? '管理预约' : '我的预约' }}</text></view>
    <view class="card">
      <view v-for="bt in openTypes" :key="bt.id" class="between bt-row" @click="go('/pages/booking/new?type=' + bt.id)">
        <view>
          <view style="font-weight:600">{{ bt.name }}<text v-if="bt.membersOnly" class="tag" style="margin-left:12rpx">仅社群成员</text></view>
          <view class="muted">{{ bt.desc }}</view>
        </view>
        <text class="link">预约 ›</text>
      </view>
      <view v-if="!openTypes.length" class="muted">暂未开放预约</view>
    </view>

    <block v-if="featured.length && state.role !== 'guest'">
      <view class="sec"><text class="sec-t">小组精选</text><text class="link" @click="tab('/pages/group/index')">去小组</text></view>
      <scroll-view scroll-x class="feat">
        <view v-for="p in featured" :key="p.id" class="feat-i" @click="go('/pages/group/post?id=' + p.id)">
          <image class="feat-img" :src="imgSrc(p.images[0])" mode="aspectFill" />
          <view class="feat-t">{{ p.text }}</view>
          <view class="muted">{{ authorName(p.authorId) }}</view>
        </view>
      </scroll-view>
    </block>

    <view class="sec"><text class="sec-t">我们的附近</text><text class="link" @click="go('/pages/nearby/index')">附近志</text></view>
    <view class="card" @click="go('/pages/nearby/index')">
      <view v-for="n in nearbyTop" :key="n.id" class="nb">
        <text class="nb-k">{{ n.kind }}</text><text style="font-weight:600">{{ n.name }}</text><text class="muted"> · 步行 {{ n.dist }} 分钟</text>
        <view class="muted clamp1">{{ n.note }}</view>
      </view>
      <view class="walk-line">{{ state.walk.title }} ›</view>
    </view>

    <block v-if="isOwner && idea">
      <view class="sec"><text class="sec-t">这周办点什么？</text><text class="link" @click="go('/pages/recipes/index')">全部配方</text></view>
      <view class="card idea" @click="go('/pages/recipes/detail?id=' + idea.id)">
        <view class="h2" style="margin:0">{{ idea.title }}</view>
        <view class="body" style="margin:6rpx 0">{{ idea.idea }}</view>
        <view class="muted">{{ idea.people }} · {{ idea.time }} · {{ idea.cost }}<text v-if="ideaHelper"> · {{ ideaHelper }}</text></view>
      </view>
    </block>

    <view class="sec"><text class="sec-t">最新公告</text><text class="link" @click="go('/pages/feed/index')">全部公告</text></view>
    <view v-for="a in state.announcements.slice(0, 2)" :key="a.id" class="card">
      <view class="between"><text class="h2">{{ a.title }}</text><text v-if="a.pinned" class="tag warn">置顶</text></view>
      <view class="body clamp">{{ a.body }}</view>
      <view class="muted" style="margin-top:10rpx">{{ a.at }}</view>
    </view>

    <view class="sec"><text class="sec-t">即将举办的{{ tpl.eventWord }}</text><text class="link" @click="yue('events')">全部</text></view>
    <view v-for="e in upcoming" :key="e.id" class="card" @click="go('/pages/events/detail?id=' + e.id)">
      <view class="between"><text class="h2">{{ e.title }}</text><text v-if="e.membersOnly" class="tag">仅社群成员</text></view>
      <view class="muted">{{ e.date }} {{ e.time }} · {{ e.place }} · {{ e.price ? '¥' + e.price : '免费' }}</view>
    </view>
    <view class="brand">得月 EDGEN</view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { state, tpl, isOwner, me, authorName, recipes, whoOffers, visibleEvents, myCollabs } from '../../store'
import { imgSrc } from '../../store/img'

const greeting = computed(() => {
  const h = new Date().getHours()
  const t = h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'
  if (isOwner.value) {
    const today = new Date(); const d = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const n = state.bookings.filter((b) => b.date === d && ['confirmed', 'pending'].includes(b.status)).length
    return n ? `${t}。今天有 ${n} 位客人预约，记得留意他们。` : `${t}。今天还没有预约，适合给老朋友写几句话。`
  }
  return me.value ? `${t}，${me.value.name}。欢迎回来。` : `${t}，欢迎来坐坐。`
})
const EN = { gallery: 'GALLERY', cafe: 'CAFÉ', restaurant: 'RESTAURANT', bookstore: 'BOOKSTORE', boutique: 'BOUTIQUE', bar: 'BAR' }
const firstType = computed(() => state.bookingTypes.find((b) => b.enabled))
const openTypes = computed(() => state.bookingTypes.filter((b) => b.enabled))
const upcoming = computed(() => { const t = new Date(); const d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; return state.events.filter((e) => e.date >= d).sort((a, b) => (a.date > b.date ? 1 : -1)).slice(0, 3) })
const nearN = computed(() => visibleEvents().filter((x) => x.near).length)
const collabN = computed(() => myCollabs().length)
const nearbyTop = computed(() => [...state.nearby].sort((a, b) => a.dist - b.dist).slice(0, 3))
// 每周轮换一个配方，优先「适合闲时」的
const idea = computed(() => { const list = recipes().filter((r) => r.good.includes('适合闲时')); const w = Math.floor(Date.now() / (7 * 86400000)); return list[w % list.length] })
const ideaHelper = computed(() => { const h = idea.value?.helpers?.[0]; const who = h && whoOffers(h)[0]; return who ? `可以请${who.name}帮忙${h}` : '' })
const go = (url) => uni.navigateTo({ url })
const tab = (url) => uni.switchTab({ url })
const featured = computed(() => state.posts.filter((p) => p.featured && !p.hidden))
const yue = (t) => { state.yueTab = t; uni.switchTab({ url: '/pages/yue/index' }) }

// 微信里转发主页时，自动带上转发人的邀请码
onShareAppMessage(() => ({
  title: state.space.name,
  path: '/pages/invite/join?inv=' + (me.value ? me.value.inviteCode : 'ch_store'),
}))
</script>

<style>
.cover { background: #2b2620; color: #faf7f2; margin: -8rpx -40rpx 0; padding: 120rpx 40rpx 48rpx; position: relative; }
.cover-type { font-size: 22rpx; letter-spacing: 8rpx; font-weight: 300; opacity: .8; }
.cover-name { font-family: var(--f-title); font-size: 60rpx; font-weight: var(--w-title); line-height: 1.2; margin: 24rpx 0 16rpx; letter-spacing: 2rpx; }
.cover-sub { font-size: 24rpx; color: #b5aa9c; }
.moon { position: absolute; right: 48rpx; top: 40rpx; width: 64rpx; height: 64rpx; border-radius: 50%; background: radial-gradient(circle at 38% 36%, #f3e3c3, #c9a46a 70%); box-shadow: 0 0 60rpx 10rpx rgba(201,164,106,.28); opacity: .92; }
.map-link { position: absolute; right: 40rpx; top: 118rpx; font-size: 22rpx; color: #e9c98e; border-bottom: 1px solid rgba(233,201,142,.5); line-height: 1.4; }
.cover-mark { position: absolute; right: 40rpx; bottom: 48rpx; font-size: 20rpx; letter-spacing: 4rpx; color: #b5aa9c; }
.appt { display: inline-block; margin-top: 24rpx; font-size: 20rpx; letter-spacing: 4rpx; color: #e9c98e; border: 1px solid rgba(233,201,142,.6); border-radius: 999rpx; padding: 4rpx 20rpx; }
.near-strip { display: flex; justify-content: space-between; align-items: center; background: #f1ebe2; margin: 8rpx -40rpx 32rpx; padding: 28rpx 40rpx; }
.near-k { font-size: 20rpx; color: #b8925a; letter-spacing: 2rpx; }
.near-t { font-size: 32rpx; margin-top: 4rpx; }
.near-go { font-size: 44rpx; color: #b8925a; }
.stats { border-top: 1px solid #e6ded3; padding-top: 24rpx; margin-top: 8rpx; }
.feat { white-space: nowrap; }
.feat-i { display: inline-block; width: 280rpx; margin-right: 24rpx; vertical-align: top; white-space: normal; }
.feat-img { width: 280rpx; height: 340rpx; border-radius: 12rpx; background: #f1ebe2; }
.feat-t { font-size: 24rpx; line-height: 1.5; margin: 10rpx 0 4rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.greet { font-size: 30rpx; margin-bottom: 16rpx; color: #2b2620; }
.brand { text-align: center; color: #9a8f83; font-size: 20rpx; letter-spacing: 8rpx; margin-top: 80rpx; font-family: var(--f-num); }
.bt-row { padding: 20rpx 0; border-bottom: 1px solid #f1ebe2; }
.bt-row:last-child { border-bottom: 0; }
.nb { padding: 10rpx 0; }
.nb-k { font-size: 20rpx; color: #b8925a; border: 1px solid #b8925a; border-radius: 6rpx; padding: 0 8rpx; margin-right: 12rpx; }
.clamp1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.walk-line { margin-top: 16rpx; font-size: 24rpx; color: #b8925a; }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
</style>
