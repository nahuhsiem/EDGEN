<template>
  <view class="wrap">
    <view class="cover">
      <view class="between">
        <view class="cover-type en">{{ EN[state.type] }} — {{ state.space.city === '宁波' ? 'ningbo' : state.space.city }}</view>
        <view class="moon-wrap" @click="toMapTab"><view class="moon" /><text class="map-link">城市地图</text></view>
      </view>
      <view class="cover-name">{{ shortName }}</view>
      <view class="cover-sub">{{ tpl.label }}<text class="dot">·</text>{{ state.space.district }}<text v-if="state.space.appointmentOnly"><text class="dot">·</text>预约制</text></view>
    </view>

    <view class="greet serif">{{ greeting }}</view>
    <view class="body intro">{{ state.space.intro }}</view>
    <view class="open">
      <view class="open-ic"><view class="open-h"></view><view class="open-m"></view></view>
      <view class="open-t">今天开门</view>
      <view class="open-s">{{ state.space.hours }}</view>
    </view>

    <button v-if="state.role !== 'owner' && firstType" class="btn cta" @click="go('/pages/booking/new?type=' + firstType.id)">预约到访</button>

    <view class="row stats">
      <view class="stat" @click="go('/pages/members/index')"><view class="stat-n">{{ state.members.length }}</view><view class="muted">社群成员</view></view>
      <view class="stat"><view class="stat-n">{{ upcoming.length }}</view><view class="muted">即将举办</view></view>
      <view class="stat" @click="tab('/pages/group/index')"><view class="stat-n">{{ state.posts.length }}</view><view class="muted">小组帖子</view></view>
    </view>

    <view class="near" @click="yue('city')">
      <view class="en near-k">near you</view>
      <view class="between"><text class="disp near-t">{{ nearN ? `附近有 ${nearN} 场好玩的` : '你的宁波拼图还是空的' }}</text><text class="near-go">→</text></view>
      <view v-if="collabN" class="muted">其中 {{ collabN }} 场是{{ shortName }}的跨界联动</view>
    </view>

    <view v-if="state.role === 'guest'" class="card">
      <view class="h2">你还不是社群成员</view>
      <view class="muted">加入后可以收到公告、报名仅限社群成员的活动。</view>
      <view class="gap" />
      <button class="btn ghost" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
    </view>
    <view v-else class="row actions">
      <text class="link" @click="go('/pages/invite/index')">{{ isOwner ? '邀请与推荐' : '邀请朋友' }}</text>
      <text v-if="isOwner" class="link" @click="go('/pages/feed/post?kind=announce')">发公告</text>
      <text v-if="isOwner" class="link" @click="go('/pages/booking/types')">预约设置</text>
    </view>

    <view class="sec"><text class="sec-t">预约</text><text class="link" @click="yue('booking')">{{ isOwner ? '管理预约' : '我的预约' }}</text></view>
    <view class="card">
      <view v-for="bt in openTypes" :key="bt.id" class="between bt-row" @click="go('/pages/booking/new?type=' + bt.id)">
        <view>
          <view class="h2" style="margin:0">{{ bt.name }}<text v-if="bt.membersOnly" class="tag moon" style="margin-left:20rpx">仅社群成员</text></view>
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
    <view class="brand">得月 WITH MOON</view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { onShareAppMessage, onShow } from '@dcloudio/uni-app'
import { state, tpl, isOwner, me, authorName, recipes, whoOffers, visibleEvents, myCollabs } from '../../store'
import { imgSrc } from '../../store/img'
// 得月只在店里：没扫过店内码的人，先看到入口页（自动化测试可跳过）
const skipGate = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem('edgen-test') } catch (e) { return false } }
const toMapTab = () => uni.switchTab({ url: '/pages/map/index' })
onShow(() => { if (!state.entered && !skipGate()) uni.reLaunch({ url: '/pages/gate/index' }) })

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
const shortName = computed(() => state.space.name.replace(/（.*）/, ''))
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
.cover { padding: 40rpx 0 56rpx; border-bottom: 1px solid var(--ink); margin-bottom: 48rpx; }
.cover-type { font-size: 26rpx; color: var(--stone); }
.cover-name { font-family: var(--f-title); font-size: 72rpx; font-weight: 400; line-height: 1.2; margin: 72rpx 0 20rpx; letter-spacing: 2rpx; }
.cover-sub { font-size: 24rpx; color: var(--stone); letter-spacing: 2rpx; }
.dot { margin: 0 14rpx; }
.moon-wrap { display: flex; align-items: center; gap: 14rpx; }
.moon { width: 22rpx; height: 22rpx; border-radius: 50%; background: var(--moon); box-shadow: 0 0 24rpx rgba(168, 132, 78, .45); }
.map-link { font-size: 22rpx; color: var(--stone); }
.greet { font-size: 32rpx; line-height: 1.7; margin-bottom: 20rpx; }
.intro { color: #4a4740; font-size: 26rpx; margin-bottom: 12rpx; }
.cta { margin-top: 56rpx; }
.stats { margin: 72rpx 0 0; padding-top: 32rpx; border-top: 1px solid var(--line); }
.near { margin-top: 72rpx; padding: 36rpx 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--line); }
.near-k { font-size: 24rpx; color: var(--moon); }
.near-t { font-size: 36rpx; margin: 8rpx 0 4rpx; }
.near-go { font-size: 36rpx; color: var(--ink); font-family: var(--f-num); }
.actions { gap: 48rpx; margin-top: 56rpx; }
.feat { white-space: nowrap; margin-top: 24rpx; }
.feat-i { display: inline-block; width: 300rpx; margin-right: 28rpx; vertical-align: top; white-space: normal; }
.feat-img { width: 300rpx; height: 380rpx; background: var(--wall); display: block; }
.feat-t { font-size: 24rpx; line-height: 1.6; margin: 16rpx 0 4rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.brand { text-align: center; color: var(--stone); font-size: 26rpx; margin-top: 120rpx; font-family: var(--f-num); font-style: italic; }
.bt-row { padding: 28rpx 0; border-bottom: 1px solid var(--line); }
.bt-row:last-child { border-bottom: 0; }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.nb { padding: 14rpx 0; }
.nb-k { font-size: 22rpx; color: var(--moon); margin-right: 16rpx; }
.clamp1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.walk-line { margin-top: 20rpx; font-size: 24rpx; color: var(--moon); }
.open { border-top: 1px solid #e6e7ea; border-bottom: 1px solid #e6e7ea; padding: 32rpx 0 28rpx; margin: 32rpx 0; }
.open-ic { width: 40rpx; height: 40rpx; border: 3rpx solid #24386b; border-radius: 50%; position: relative; box-sizing: border-box; }
.open-h, .open-m { position: absolute; left: 50%; bottom: 50%; width: 3rpx; background: #24386b; transform-origin: bottom center; }
.open-h { height: 10rpx; transform: rotate(-60deg); }
.open-m { height: 14rpx; }
.open-t { font-family: var(--f-title); font-size: 48rpx; color: #24386b; margin-top: 12rpx; letter-spacing: 2rpx; }
.open-s { font-size: 20rpx; letter-spacing: 5rpx; color: #4a4e57; margin-top: 6rpx; }
</style>
