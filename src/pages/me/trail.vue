<template>
  <view class="wrap">
    <view class="en kicker">my ningbo</view>
    <view class="h1">我的足迹</view>
    <view class="body" style="color:#5f5b55;margin:12rpx 0 8rpx">每个人的宁波拼图一开始都是空的。预约、参加活动、参加两个空间的联动，会一块一块拼上。认识的人去过的地方，会在图鉴里留下一个问号。</view>

    <view class="row meter">
      <view v-for="u in unlocks" :key="u.type" class="m-dot lit" />
      <view v-for="t in viaTypes" :key="'v' + t" class="m-dot via" />
      <view class="m-dot" />
      <text class="en m-n">{{ unlocks.length }}<text class="m-of"> 块</text></text>
    </view>

    <view class="sec"><text class="sec-t">拼上了</text></view>
    <view v-for="u in unlocks" :key="u.type" class="card">
      <view class="between"><text class="h2" style="margin:0">{{ short(u.type) }}</text><text class="muted">{{ u.date.slice(5) }}</text></view>
      <view class="muted">{{ u.how }}</view>
    </view>
    <view v-if="!unlocks.length" class="card muted">还没有。先预约一个空间，从那里开始。</view>

    <block v-if="rev.length">
      <view class="sec"><text class="sec-t">微微发光</text></view>
      <view class="muted" style="margin:-8rpx 0 8rpx">认识的人去过，你还没去过。</view>
      <view v-for="v in rev" :key="v.type" class="card between" @click="toCity">
        <view><view class="h2" style="margin:0">{{ short(v.type) }}</view><view class="muted">{{ v.via.join('、') }} 去过</view></view><text class="link">看看活动</text>
      </view>
    </block>

    <view class="sec"><text class="sec-t">认识的人</text></view>
    <view v-for="f in fr" :key="f.m.id" class="card">
      <view class="row"><view class="avatar">{{ f.m.name.slice(0, 1) }}</view><view style="flex:1"><view style="font-weight:600">{{ f.m.name }}</view><view class="muted">{{ f.how }}</view></view></view>
      <view v-for="(t, i) in f.m.trail" :key="i" class="trail">
        <text class="muted">{{ t.date.slice(5) }}</text><text>{{ t.kind === '活动' ? '参加了' : '预约了' }}「{{ t.title }}」 · {{ short(t.type) }}</text>
      </view>
      <view v-if="!f.m.trail.length" class="muted" style="margin-top:8rpx">TA 最近只来过这里。</view>
    </view>
    <view v-if="!fr.length" class="card muted">参加一次活动，和同场的人认识，就能看到他们去过哪里。</view>

    <view class="next">
      <view class="en" style="color:#e9c98e;font-size:22rpx">next</view>
      <view class="disp" style="font-size:34rpx;margin:8rpx 0">下一处，怎么拼上？</view>
      <view style="font-size:24rpx;color:#e9e6e1;line-height:1.9">参加你常去的空间和别的空间的联动活动，会同时拼上对方。<text v-if="bridges.length">眼下就有：{{ bridges.map((b) => b.title).join('、') }}。</text></view>
      <view class="next-go" @click="toCity">去「附近好玩」›</view>
      <view class="next-go" @click="toDex">看我的拼图 ›</view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { state, myUnlocks, revealed, friends, isUnlocked, spaceShort, visibleEvents } from '../../store'
import { TYPE_KEYS } from '../../store/templates'
const unlocks = computed(() => myUnlocks())
const rev = computed(() => revealed())
const viaTypes = computed(() => rev.value.map((v) => v.type))
const fr = computed(() => friends())
const bridges = computed(() => visibleEvents().filter((x) => x.access.bridge).slice(0, 2))
const short = (t) => spaceShort(t)
const toCity = () => { state.yueTab = 'city'; uni.switchTab({ url: '/pages/yue/index' }) }
const toDex = () => uni.navigateTo({ url: '/pages/dex/index' })
</script>

<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #a8844e; margin-top: 24rpx; }
.meter { gap: 16rpx; margin: 28rpx 0 8rpx; }
.m-dot { width: 28rpx; height: 28rpx; border-radius: 50%; background: #e9e6e1; }
.m-dot.lit { background: radial-gradient(circle at 38% 36%, #fff6e0, #e9c98e 60%, #c9a46a); box-shadow: 0 0 16rpx rgba(201, 164, 106, .6); }
.m-dot.via { background: transparent; border: 2px solid #c9a46a; }
.m-n { font-size: 56rpx; margin-left: auto; }
.m-of { font-size: 28rpx; color: #8e8a83; }
.trail { display: flex; gap: 16rpx; font-size: 24rpx; padding-top: 10rpx; }
.next { background: #1c1b19; color: #fbfaf8; margin: 48rpx -40rpx 0; padding: 40rpx; }
.next-go { color: #e9c98e; font-size: 26rpx; margin-top: 16rpx; }
</style>
