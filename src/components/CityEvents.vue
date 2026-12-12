<template>
  <view class="wrap">
    <view class="ce-head">
      <view class="en ce-k">near you · {{ RADIUS_KM }}km<text class="zh"> · 宁波</text></view>
      <view class="h1" style="margin-top:8rpx">{{ nearCount ? `你看得见 ${nearCount} 场好玩的` : '你的宁波拼图还是空的' }}</view>
      <view class="muted">从{{ ME_POS.name }}出发 {{ RADIUS_KM }} 公里内。<text class="link" @click="toMap">在地图上看 ›</text></view>
      <view v-if="!isOwner" class="lit-line" @click="go('/pages/me/trail')">
        <text>已拼上 {{ unlocks.length }} 块<text v-if="sealed.length"> · {{ sealed.length }} 场还没解锁</text></text><text class="link">我的足迹 ›</text>
      </view>
    </view>

    <view v-if="mine.length" class="mine-box" @click="open(mine[0].id)">
      <view class="en zh-mix mine-k">{{ isOwner ? '你的跨界联动' : '你常去的空间，最近在和谁联动' }}</view>
      <view class="mine-t disp">{{ short(state.type) }} × {{ short(partner(mine[0])) }}</view>
      <view class="mine-s">{{ mine[0].title }} · {{ mine[0].date.slice(5) }}</view>
      <view v-if="mine.length > 1" class="mine-more">还有 {{ mine.length - 1 }} 场 ›</view>
    </view>

    <scroll-view scroll-x class="chips-x">
      <text v-for="f in filters" :key="f" :class="['tag', filter === f && 'on']" @click="filter = f">{{ f }}</text>
    </scroll-view>

    <view v-for="x in list" :key="x.id" :class="['card', 'ce', !x.near && 'far']" @click="open(x.id)">
      <view class="ce-date"><text class="ce-d en">{{ x.date.slice(8) }}</text><text class="muted">{{ wk(x.date) }}</text></view>
      <view style="flex:1;min-width:0">
        <view v-if="x.kind === 'blind'" class="x-k">盲盒 · {{ short(x.hosts[0]) }} 发起</view>
        <view v-else-if="x.kind === 'collab'" class="en x-k">collab · {{ x.hosts.map(short).join(' × ') }}</view>
        <view v-else-if="x.hostName" class="x-k">{{ x.hostName }} 借{{ short(x.hosts[0]) }}办</view>
        <view v-else class="en x-k">{{ short(x.hosts[0]) }}</view>
        <view class="h2" style="margin:4rpx 0">{{ x.title }}</view>
        <view class="muted">{{ x.time }} · {{ x.placeName }}<text v-if="x.kind !== 'blind' || x.revealed"> · {{ x.km }} km</text><text v-if="!x.near && x.kind !== 'blind'"> · 10km 外</text></view>
        <view v-if="x.access.level === 'via'" class="via-line">{{ x.access.via.join('、') }} 去过这里</view>
        <view v-else-if="x.access.bridge" class="via-line">参加会拼上{{ short(x.access.bridge) }}</view>
        <view class="row" style="margin-top:8rpx;gap:12rpx">
          <text v-if="joined(x)" class="tag ok">已报名</text>
          <text v-if="x.kind === 'collab' && x.hosts.includes(state.type)" class="tag moon">你常去的</text>
          <text class="muted">{{ x.going }} 人想去 · {{ x.price ? '¥' + x.price : '免费' }}</text>
        </view>
      </view>
    </view>
    <view v-if="!list.length && !showSealed" class="muted" style="text-align:center;margin-top:40rpx">这个筛选下暂时没有</view>

    <block v-if="showSealed">
      <view class="sealed-h"><text class="en">locked</text><text> · 还没解锁</text></view>
      <view class="muted" style="margin-bottom:8rpx">看得见有这么一场，时间和地点要拼上那家店才会出现。</view>
      <view v-for="x in sealed" :key="x.id" class="card ce sealed" @click="open(x.id)">
        <view class="ce-date"><text class="ce-d en">?</text></view>
        <view style="flex:1;min-width:0">
          <view class="x-k">{{ who(x) }}</view>
          <view class="h2" style="margin:4rpx 0">{{ x.title }}</view>
          <view class="seal-line"><text class="seal-bar"></text><text class="muted">时间 · 地点 · 拼上后出现</text></view>
          <view v-if="x.access.via && x.access.via.length" class="via-line">{{ x.access.via.join('、') }} 去过那里</view>
        </view>
      </view>
    </block>
    <view v-if="state.role === 'member'" class="host-line" @click="go('/pages/host/index')">你也会些什么？借一个空间，办你自己的活动 ›</view>
    <view v-if="isOwner" class="fab" @click="go('/pages/explore/collab')">×</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { state, isOwner, cityEvents, visibleEvents, sealedEvents, sealedWho, isJoined, myCollabs, spaceShort, myUnlocks } from '../store'
import { ME_POS, RADIUS_KM } from '../store/collab'
const filters = ['附近 10km', '跨界联动', '手作人办的', '我常去的', '本周', '免费', '全部']
const filter = ref('附近 10km')
const all = computed(() => visibleEvents())
const unlocks = computed(() => myUnlocks())
const sealed = computed(() => sealedEvents())
const showSealed = computed(() => sealed.value.length && ['附近 10km', '全部'].includes(filter.value))
const who = (x) => sealedWho(x)
const nearCount = computed(() => all.value.filter((x) => x.near).length)
const weekEnd = (() => { const t = new Date(Date.now() + 7 * 86400000); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` })()
const list = computed(() => all.value.filter((x) => ({
  '附近 10km': x.near, 跨界联动: x.kind === 'collab', 手作人办的: !!x.hostName, 我常去的: x.hosts.includes(state.type), 本周: x.date <= weekEnd, 免费: !x.price, 全部: true,
}[filter.value])))
const mine = computed(() => myCollabs())
const short = (t) => spaceShort(t)
const partner = (c) => c.hosts.find((t) => t !== state.type)
const joined = (x) => isJoined(x)
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const go = (url) => uni.navigateTo({ url })
const open = (id) => go('/pages/explore/detail?id=' + id)
const toMap = () => { state.mapGo = { mode: 'events' }; uni.switchTab({ url: '/pages/map/index' }) }
</script>

<style>
.lit-line { display: flex; justify-content: space-between; margin-top: 16rpx; padding: 16rpx 0; border-top: 1px solid #e9e6e1; font-size: 24rpx; color: #5f5b55; }
.via-line { font-size: 22rpx; color: #a8844e; margin-top: 4rpx; }
.host-line { text-align: center; font-size: 24rpx; color: #a8844e; margin: 40rpx 0 20rpx; }
.ce-head { margin: 8rpx 0 24rpx; }
.ce-k { font-size: 22rpx; letter-spacing: 4rpx; color: #a8844e; }
.mine-box { background: #1c1b19; color: #fbfaf8; margin: 0 -40rpx 24rpx; padding: 36rpx 40rpx; }
.mine-k { font-size: 22rpx; color: #e9c98e; letter-spacing: 2rpx; }
.mine-t { font-size: 44rpx; margin: 10rpx 0 6rpx; }
.mine-s { font-size: 26rpx; color: #e9e6e1; }
.mine-more { font-size: 22rpx; color: #e9c98e; margin-top: 10rpx; }
.chips-x { white-space: nowrap; margin-bottom: 8rpx; }
.ce { display: flex; gap: 28rpx; align-items: flex-start; }
.ce.far { opacity: .5; }
.ce-date { width: 80rpx; display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
.ce-d { font-size: 52rpx; font-weight: 300; line-height: 1.1; }
.x-k { font-size: 22rpx; color: #a8844e; }
.sealed-h { font-size: 22rpx; letter-spacing: 4rpx; color: #8e8a83; margin: 48rpx 0 8rpx; padding-top: 28rpx; border-top: 1px solid #e9e6e1; }
.ce.sealed .h2 { color: #5f5b55; }
.ce.sealed .ce-d { color: #c9c4bc; }
.seal-line { display: flex; align-items: center; gap: 14rpx; }
.seal-bar { display: inline-block; width: 64rpx; height: 14rpx; background: repeating-linear-gradient(90deg, #e9e6e1 0 6rpx, transparent 6rpx 10rpx); }
</style>
