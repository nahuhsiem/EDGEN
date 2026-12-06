<template>
  <view class="wrap">
    <view class="cover">
      <view class="cover-type">{{ tpl.label }} · {{ state.space.city }}</view>
      <view class="h1 cover-name">{{ state.space.name }}</view>
      <view class="cover-sub">{{ state.space.district }}</view>
    </view>

    <view class="card">
      <view class="body">{{ state.space.intro }}</view>
      <view class="gap" />
      <view class="muted">营业时间：{{ state.space.hours }}</view>
      <view class="gap" />
      <view class="row stats">
        <view class="stat"><view class="stat-n">{{ state.members.length }}</view><view class="muted">社群成员</view></view>
        <view class="stat"><view class="stat-n">{{ upcoming.length }}</view><view class="muted">即将举办</view></view>
        <view class="stat"><view class="stat-n">{{ state.topics.length }}</view><view class="muted">话题</view></view>
      </view>
    </view>

    <view v-if="state.role === 'guest'" class="card">
      <view class="h2">你还不是社群成员</view>
      <view class="muted">加入后可以收到公告、报名仅限社群成员的活动。</view>
      <view class="gap" />
      <button class="btn" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
    </view>
    <view v-else class="row" style="gap:20rpx">
      <button class="btn ghost" style="flex:1" @click="go('/pages/invite/index')">{{ isOwner ? '邀请与推荐' : '邀请朋友' }}</button>
      <button v-if="isOwner" class="btn" style="flex:1" @click="go('/pages/feed/post?kind=announce')">发公告</button>
    </view>

    <view class="sec"><text class="sec-t">最新公告</text><text class="link" @click="tab('/pages/feed/index')">全部</text></view>
    <view v-for="a in state.announcements.slice(0, 2)" :key="a.id" class="card">
      <view class="between"><text class="h2">{{ a.title }}</text><text v-if="a.pinned" class="tag warn">置顶</text></view>
      <view class="body clamp">{{ a.body }}</view>
      <view class="muted" style="margin-top:10rpx">{{ a.at }}</view>
    </view>

    <view class="sec"><text class="sec-t">即将举办的{{ tpl.eventWord }}</text><text class="link" @click="tab('/pages/events/index')">全部</text></view>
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
import { state, tpl, isOwner, me } from '../../store'

const upcoming = computed(() => [...state.events].sort((a, b) => (a.date > b.date ? 1 : -1)).slice(0, 3))
const go = (url) => uni.navigateTo({ url })
const tab = (url) => uni.switchTab({ url })

// 微信里转发主页时，自动带上转发人的邀请码
onShareAppMessage(() => ({
  title: state.space.name,
  path: '/pages/invite/join?inv=' + (me.value ? me.value.inviteCode : 'ch_store'),
}))
</script>

<style>
.cover { background: linear-gradient(135deg, #2b2622, #5a4a3c); color: #fff; border-radius: 24rpx; padding: 48rpx 36rpx; margin-bottom: 24rpx; }
.cover-type { font-size: 24rpx; opacity: .7; letter-spacing: 2rpx; }
.cover-name { margin: 12rpx 0 8rpx; }
.cover-sub { font-size: 24rpx; opacity: .8; }
.stats { border-top: 2rpx solid #f1ece5; padding-top: 20rpx; }
.brand { text-align: center; color: #b8afa5; font-size: 22rpx; letter-spacing: 4rpx; margin-top: 40rpx; }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
</style>
