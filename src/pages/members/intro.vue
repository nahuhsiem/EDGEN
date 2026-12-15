<template>
  <view v-if="a" class="wrap">
    <view class="h1" style="margin-top:24rpx">把{{ a.name }}介绍给…</view>
    <view class="body" style="color:#555555;margin:16rpx 0 24rpx">你最了解谁和谁会聊得来。牵一次线，比任何算法都准。</view>

    <view class="sec" style="margin-top:24rpx"><text class="sec-t">可能聊得来</text></view>
    <view v-for="s in suggest" :key="s.m.id" :class="['card', 'between', b === s.m.id && 'picked']" @click="pick(s)">
      <view class="row" style="gap:20rpx">
        <view class="avatar">{{ s.m.name.slice(0, 1) }}</view>
        <view><view style="font-weight:600">{{ s.m.name }}</view><view class="muted">{{ s.reason }}</view></view>
      </view>
      <text :class="['tag', b === s.m.id && 'on']">{{ b === s.m.id ? '已选' : '选' }}</text>
    </view>

    <view class="card">
      <view class="label">为什么介绍两位认识（双方都会看到）</view>
      <textarea class="textarea" style="height:160rpx" v-model="why" placeholder="比如：你们都在找一起去看展的人" />
    </view>
    <button class="btn" :disabled="!b" @click="save">发出介绍</button>
    <view class="muted" style="margin-top:16rpx">正式版会发一条服务通知给两个人，下次在店里见到时，你也会收到提醒。</view>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, memberById, coAttended, introduce, introsOf } from '../../store'
const aid = ref(''), b = ref(''), why = ref('')
onLoad((q) => (aid.value = q.a))
const a = computed(() => memberById(aid.value))
// 推荐：标签或「可以分享」有交集、却还没一起到场过、也没被介绍过的人优先
const suggest = computed(() => {
  const met = Object.fromEntries(coAttended(aid.value).map((x) => [x.m.id, x.n]))
  const done = new Set(introsOf(aid.value).flatMap((i) => [i.a, i.b]))
  return state.members.filter((m) => m.id !== aid.value && !done.has(m.id)).map((m) => {
    const tags = m.tags.filter((t) => a.value.tags.includes(t))
    const offers = (m.offers || []).filter((t) => (a.value.offers || []).includes(t))
    const n = met[m.id] || 0
    const parts = [tags.length && '都喜欢 ' + tags.map((t) => '#' + t).join('、'), offers.length && '都会' + offers.join('、')].filter(Boolean)
    const head = parts.length ? parts.join('，') : (m.offers || []).length ? `会${m.offers[0]}` : m.tier
    const reason = head + (n ? ` · 一起到场 ${n} 次` : ' · 还没见过')
    return { m, reason, score: (tags.length + offers.length) * 2 + (n ? 0 : 1) }
  }).sort((x, y) => y.score - x.score).slice(0, 6)
})
function pick(s) { b.value = s.m.id; if (!why.value) why.value = s.reason.startsWith('都') ? `你们${s.reason.split(' · ')[0]}，应该聊得来。` : '' }
function save() { introduce(aid.value, b.value, why.value); uni.showToast({ title: '已介绍', icon: 'none' }); setTimeout(() => goBack(), 500) }
</script>

<style>
.picked { background: #f5f5f5; margin: 0 -20rpx; padding-left: 20rpx; padding-right: 20rpx; }
</style>
