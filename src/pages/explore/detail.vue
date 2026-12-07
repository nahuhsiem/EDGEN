<template>
  <view v-if="x && x.access.level === 'locked'" class="wrap"><view class="banner">这一块还没拼上。参加联动活动、认识去过这里的人，这一块会慢慢拼上。</view></view>
  <view v-else-if="x" class="wrap">
    <view class="en kicker">{{ x.kind === 'collab' ? 'collab' : 'event' }}<text v-if="x.kind === 'collab'" class="zh"> · 跨界联动</text></view>
    <view class="h1">{{ x.title }}</view>
    <view class="when">
      <view class="when-d en">{{ x.date.slice(5).replace('-', '.') }}</view>
      <view><view class="en" style="font-size:32rpx">{{ wk(x.date) }} {{ x.time }}</view><view class="muted">{{ x.placeName }} · 离你 {{ x.km }} km</view></view>
    </view>
    <view class="body">{{ x.desc }}</view>

    <view class="sec"><text class="sec-t">{{ x.hosts.length > 1 ? '两个社群，第一次见面' : '主办' }}</text></view>
    <view v-for="t in x.hosts" :key="t" class="card host">
      <view class="between">
        <view><view class="en x-k">{{ TEMPLATES[t].label }} · {{ TEMPLATES[t].space.district }}</view><view class="h2" style="margin:4rpx 0">{{ short(t) }}</view></view>
        <text v-if="t === state.type" class="tag moon">你常去的</text>
      </view>
      <view class="muted">{{ TEMPLATES[t].space.intro }}</view>
      <view class="muted" style="margin-top:8rpx">他们的社群常聊：<text v-for="g in TEMPLATES[t].tags.slice(0, 3)" :key="g">#{{ g }} </text></view>
    </view>
    <view v-if="x.access.level === 'via'" class="banner">{{ x.access.via.join('、') }} 去过这个空间，所以你看得见这场。参加一次，就拼上它。</view>
    <view v-if="x.access.bridge" class="banner">参加这场联动，会拼上{{ short(x.access.bridge) }}的社群。</view>
    <view v-if="x.hosts.length > 1" class="banner">来的人一半来自{{ short(x.hosts[0]) }}，一半来自{{ short(x.hosts[1]) }}。开场会有一个破冰问题，让你认识另一边的人。</view>

    <view class="row" style="gap:20rpx;margin-top:24rpx">
      <button v-if="!joined && state.role === 'member'" class="btn" style="flex:1" @click="join">我要去 · {{ x.price ? '¥' + x.price : '免费' }}</button>
      <button v-else-if="joined" class="btn ghost" style="flex:1" disabled>已报名，到时见</button>
      <button v-else-if="state.role === 'guest'" class="btn" style="flex:1" @click="go('/pages/invite/join?inv=ch_store')">加入社群后报名</button>
      <button class="btn ghost" style="flex:1" @click="toMap">在地图上看</button>
    </view>
    <view class="muted" style="text-align:center;margin-top:16rpx">{{ x.going + (joined && x.kind !== 'own' ? 0 : 0) }} 人想去 · 限 {{ x.capacity }} 人</view>
  </view>
  <view v-else class="wrap"><view class="banner">这个活动已经结束或不存在。</view></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, cityEventById, isJoined, joinCity, spaceShort, myUnlocks } from '../../store'
import { TEMPLATES } from '../../store/templates'
const id = ref(''), tick = ref(0)
onLoad((q) => (id.value = q.id))
const x = computed(() => { tick.value; return cityEventById(id.value) })
const joined = computed(() => { tick.value; return x.value && isJoined(x.value) })
const short = (t) => spaceShort(t)
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const go = (url) => uni.navigateTo({ url })
const toMap = () => { state.mapGo = { mode: 'events', focus: id.value }; uni.switchTab({ url: '/pages/map/index' }) }
function join() {
  const before = myUnlocks().map((u) => u.type)
  const r = joinCity(x.value); tick.value++
  const litTypes = myUnlocks().filter((u) => !before.includes(u.type)).map((u) => u.type)
  if (litTypes.length) return uni.navigateTo({ url: `/pages/lit/index?back=1&type=${litTypes[0]}&how=${encodeURIComponent('参加了「' + x.value.title + '」')}` })
  uni.showToast({ title: r.msg, icon: 'none' })
}
</script>

<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #a8844e; margin-top: 24rpx; }
.when { display: flex; align-items: center; gap: 32rpx; border-top: 1px solid #e9e6e1; border-bottom: 1px solid #e9e6e1; padding: 28rpx 0; margin: 28rpx 0; }
.when-d { font-size: 80rpx; font-weight: 300; line-height: 1; }
.x-k { font-size: 22rpx; color: #a8844e; }
</style>
