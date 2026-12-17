<template>
  <view v-if="x && x.access.level === 'locked'" class="wrap">
    <view class="en kicker">locked<text class="zh"> · 还没解锁</text></view>
    <view class="h1">{{ x.title }}</view>
    <view class="when sealed-when">
      <view class="when-d en">?</view>
      <view><view style="font-size:28rpx">时间、地点还封着</view><view class="muted">{{ sealedWho(x) }}办的，具体是哪家，拼上才知道。</view></view>
    </view>
    <view class="sec"><text class="sec-t">怎么解锁</text></view>
    <view class="unl">
      <view v-if="x.access.via.length" class="unl-i"><text class="en unl-n">1</text><text>{{ x.access.via.join('、') }} 去过那里。下次见面，请 TA 带你去一次。</text></view>
      <view class="unl-i"><text class="en unl-n">{{ x.access.via.length ? 2 : 1 }}</text><text>在你常去的店里，留意它和哪家店联动。参加一次联动，另一家就拼上了。</text></view>
      <view class="unl-i"><text class="en unl-n">{{ x.access.via.length ? 3 : 2 }}</text><text>拆盲盒，有时会拆到一条线索。</text></view>
    </view>
    <view class="muted" style="text-align:center;margin-top:32rpx">拼上那家店的那一刻，这场活动的时间和地点就会出现。</view>
  </view>
  <view v-else-if="x" class="wrap">
    <image v-if="x.kind !== 'blind'" class="ev-cover" :src="art('ev-' + (x.eventId || x.id), x.hosts[0], 0.66)" mode="aspectFill" />
    <view class="en kicker">{{ x.kind === 'blind' ? 'blind box' : x.kind === 'collab' ? 'collab' : 'event' }}<text v-if="x.kind === 'collab'" class="zh"> · 跨界联动</text><text v-if="x.kind === 'blind'" class="zh"> · 盲盒之夜</text></view>
    <view class="h1">{{ x.title }}</view>
    <view class="when">
      <view class="when-d en">{{ x.date.slice(5).replace('-', '.') }}</view>
      <view><view class="when-t" style="font-size:32rpx">{{ wk(x.date) }} {{ x.time }}</view><view class="muted">{{ x.placeName }}<text v-if="x.kind !== 'blind' || x.revealed"> · 离你 {{ x.km }} km</text></view></view>
    </view>
    <view class="body">{{ x.desc }}</view>

    <view v-if="x.kind === 'blind'" class="blind">
      <view class="bl-q">{{ x.revealed ? '' : '?' }}</view>
      <view v-if="!x.revealed" class="bl-t">去哪、做什么，活动前一天中午揭晓。<text v-if="!joined">报名的人才会知道。</text></view>
      <view v-else class="bl-t">揭晓了：{{ x.placeName }}。{{ TEMPLATES[dest].space.district }}</view>
      <view v-if="joined && !x.revealed" class="link" style="display:inline-block;margin-top:20rpx" @click="reveal">演示：现在揭晓</view>
    </view>
    <view class="sec"><text class="sec-t">{{ x.kind === 'blind' ? '发起' : x.hosts.length > 1 ? '两个社群，第一次见面' : '主办' }}</text></view>
    <view v-if="x.kind === 'blind' && !isUnlocked(x.hosts[0])" class="card host">
      <view class="en x-k">{{ TEMPLATES[x.hosts[0]].label }}</view><view class="h2" style="margin:4rpx 0">？？？</view>
      <view class="muted">一家你还没拼上的{{ TEMPLATES[x.hosts[0]].label }}。去了，它和目的地会一起拼上。</view>
    </view>
    <view v-for="t in (x.kind === 'blind' && !isUnlocked(x.hosts[0]) ? [] : x.hosts)" :key="t" class="card host">
      <view class="between">
        <view><view class="en x-k">{{ SAMPLE_TAG }} · {{ TEMPLATES[t].space.district }}</view><view class="h2" style="margin:4rpx 0">{{ short(t) }}</view></view>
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
      <button v-else-if="joined" class="btn" style="flex:1" @click="go('/pages/ticket/index?id=' + id)">已报名 · 看我的票</button>
      <button v-else-if="state.role === 'guest'" class="btn" style="flex:1" @click="go('/pages/invite/join?inv=ch_store')">加入社群后报名</button>
      <button v-if="x.kind !== 'blind' || x.revealed" class="btn ghost" style="flex:1" @click="toMap">在地图上看</button>
    </view>
    <view class="muted" style="text-align:center;margin-top:16rpx">{{ x.going + (joined && x.kind !== 'own' ? 0 : 0) }} 人想去 · 限 {{ x.capacity }} 人</view>
  </view>
  <view v-else class="wrap"><view class="banner">这个活动已经结束或不存在。</view></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, cityEventById, isJoined, joinCity, spaceShort, myUnlocks, blindById, revealBlind, isUnlocked, sealedWho, qt } from '../../store'
import { TEMPLATES, SAMPLE_TAG } from '../../store/templates'
import { art } from '../../store/art'
const id = ref(''), tick = ref(0)
onLoad((q) => (id.value = q.id))
const x = computed(() => { tick.value; return cityEventById(id.value) })
const joined = computed(() => { tick.value; return x.value && isJoined(x.value) })
const short = (t) => spaceShort(t)
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const go = (url) => uni.navigateTo({ url })
const toMap = () => { state.mapGo = { mode: 'events', focus: id.value }; uni.switchTab({ url: '/pages/map/index' }) }
const dest = computed(() => (x.value && x.value.kind === 'blind' ? blindById(x.value.blindId).dest : ''))
function reveal() {
  const b = blindById(x.value.blindId); revealBlind(b); tick.value++
  uni.navigateTo({ url: `/pages/lit/index?back=1&type=${b.dest}&how=${encodeURIComponent('去了一场盲盒之夜')}` })
}
function join() {
  const before = myUnlocks().map((u) => u.type)
  const r = joinCity(x.value); tick.value++
  const litTypes = myUnlocks().filter((u) => !before.includes(u.type)).map((u) => u.type)
  if (litTypes.length) return uni.navigateTo({ url: `/pages/lit/index?back=1&type=${litTypes[0]}&how=${encodeURIComponent('参加了' + qt(x.value.title))}` })
  uni.showToast({ title: r.msg, icon: 'none' })
}
</script>

<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #a85a64; margin-top: 24rpx; }
.when { display: flex; align-items: center; gap: 32rpx; border-top: 1px solid #e3e3e3; border-bottom: 1px solid #e3e3e3; padding: 28rpx 0; margin: 28rpx 0; }
.when-d { font-size: 80rpx; font-weight: 300; line-height: 1; }
.x-k { font-size: 22rpx; color: #a85a64; }
.blind { border: 1px solid #4a3b3d; padding: 48rpx 40rpx; margin: 32rpx 0; text-align: center; }
.bl-q { font-family: var(--f-title); font-size: 96rpx; line-height: 1; color: #a85a64; }
.bl-t { font-size: 26rpx; color: #555555; margin-top: 16rpx; line-height: 1.8; }
.sealed-when .when-d { color: #c8c8c8; }
.unl { margin-top: 8rpx; }
.unl-i { display: flex; gap: 24rpx; padding: 22rpx 0; border-bottom: 1px solid #e3e3e3; font-size: 26rpx; line-height: 1.6; }
.unl-n { color: #a85a64; font-size: 30rpx; width: 32rpx; flex-shrink: 0; }
.ev-cover { width: calc(100% + 96rpx); margin: -16rpx -48rpx 0; height: 480rpx; display: block; background: var(--wall); }
</style>
