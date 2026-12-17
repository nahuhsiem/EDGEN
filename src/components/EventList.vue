<template>
  <view class="wrap">
    <view v-for="c in incoming" :key="c.id" class="invite-box" @click="go('/pages/explore/collab')">
      <view class="en" style="font-size:22rpx;color:#e9c98e">collab · <text class="zh">有人想和你合作</text></view>
      <view class="disp" style="font-size:36rpx;margin:8rpx 0">{{ short(c.hosts[0]) }}：{{ c.title }}</view>
      <view style="font-size:24rpx;color:#e3e3e3">{{ c.desc }}</view>
    </view>
    <view v-if="isOwner && apps.length" class="between recipe-bar" @click="go('/pages/host/index')"><text>{{ apps.length }} 个人想借你的空间办活动</text><text class="link">看看 ›</text></view>
    <view v-if="isReal" class="el-head">
      <view class="en el-k">events<text class="zh"> · 活动</text></view>
      <view class="h1">{{ shortName(state.space.name) }}</view>
    </view>
    <view v-if="isOwner && !isReal" class="between recipe-bar" @click="go('/pages/explore/collab')"><text>和别的空间一起办，互相介绍社群</text><text class="link">跨界联动 ›</text></view>
    <view v-if="isOwner" class="between recipe-bar" :style="isReal ? '' : 'padding-top:0'" @click="go('/pages/recipes/index')"><text>没想好办什么？看看活动配方</text><text class="link">配方 ›</text></view>
    <view v-if="!list.length" class="el-empty">
      <view class="el-empty-t">{{ isOwner ? '还没有活动' : '这里暂时没有新的活动' }}</view>
      <view class="muted">{{ isOwner ? '发第一场，然后把它转发给朋友和熟客。' : onCloud ? '主理人发了新活动，会出现在这里。' : '主理人发了新活动，再转发给你的时候会出现在这里。' }}</view>
      <button v-if="isOwner" class="btn el-empty-b" @click="go('/pages/events/edit')">发一场活动</button>
    </view>
    <view v-for="e in list" :key="e.id" class="card ev" :style="past(e) ? 'opacity:.55' : ''" @click="go('/pages/events/detail?id=' + e.id)">
      <view class="ev-date en"><text class="ev-d">{{ e.date.slice(8) }}</text><text class="ev-m">{{ Number(e.date.slice(5, 7)) }}月</text></view>
      <view style="flex:1;min-width:0">
      <view class="between"><text class="h2">{{ e.title }}</text><text v-if="e.cancelled" class="tag">已取消</text><text v-else-if="past(e)" class="tag">已结束</text><text v-else-if="e.membersOnly" class="tag">仅社群成员</text></view>
      <view v-if="e.hostedBy" class="muted" style="color:#a85a64">{{ authorName(e.hostedBy) }} 借场地办</view>
      <view class="muted">{{ e.time }} · {{ e.place }} · {{ e.price ? '¥' + e.price : '免费' }}</view>
      <view class="gap" />
      <view v-if="!isRemote" class="between">
        <view class="bar"><view class="bar-in" :style="{ width: Math.min(100, (seatsUsed(e) / e.capacity) * 100) + '%' }" /></view>
        <text class="muted" style="margin-left:16rpx">{{ seatsUsed(e) }}/{{ e.capacity }}<text v-if="waitlist(e).length"> · 候补 {{ waitlist(e).length }}</text></text>
      </view>
      <view v-if="mine(e)" style="margin-top:12rpx">
        <text :class="['tag', mine(e).status === 'confirmed' ? 'ok' : 'warn']">{{ mine(e).status === 'confirmed' ? '已报名' : '候补中' }}</text>
      </view>
      </view>
    </view>
    <view v-if="isOwner" class="fab" @click="go('/pages/events/edit')">+</view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { state, isOwner, isReal, isRemote, shortName, me, seatsUsed, waitlist, myReg, incomingCollabs, spaceShort, hostAppsForMe, authorName } from '../store'
import { net } from '../store/sync'
// 朋友转来的空间：主理人那边连着云的话，新活动会自己出现，不用等 TA 再转发
const onCloud = computed(() => net.on && isRemote.value && state.cloud === 1)
const incoming = computed(() => (isOwner.value ? incomingCollabs() : []))
const short = (t) => spaceShort(t)
const apps = computed(() => (isOwner.value ? hostAppsForMe().filter((h) => h.status === 'applied') : []))
const today = (() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` })()
const past = (e) => e.date < today
const list = computed(() => [...state.events].sort((a, b) => (past(a) - past(b)) || (past(a) ? (a.date < b.date ? 1 : -1) : (a.date > b.date ? 1 : -1))))
const mine = (e) => (me.value ? myReg(e, me.value.id) : null)
const go = (url) => uni.navigateTo({ url })
</script>

<style>
.invite-box { background: #4a3b3d; color: #ffffff; margin: 0 -40rpx 16rpx; padding: 32rpx 40rpx; }
.recipe-bar { padding: 24rpx 0; font-size: 26rpx; color: #555555; }
.el-head { padding: 24rpx 0 8rpx; }
.el-k { font-size: 20rpx; color: var(--stone); }
.el-empty { padding: 72rpx 0 40rpx; border-top: 1px solid var(--line); }
.el-empty-t { font-family: var(--f-title); font-size: 40rpx; margin-bottom: 8rpx; }
.el-empty-b { margin-top: 40rpx; }
.ev { display: flex; gap: 28rpx; align-items: flex-start; }
.ev-date { width: 100rpx; flex-shrink: 0; display: flex; flex-direction: column; }
.ev-d { font-size: 72rpx; font-weight: 200; line-height: 1; letter-spacing: -2rpx; }
.ev-m { font-size: 22rpx; color: #777777; margin-top: 8rpx; }
.bar { flex: 1; height: 2rpx; background: #e3e3e3; overflow: hidden; }
.bar-in { height: 100%; background: #a85a64; }
</style>
