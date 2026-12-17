<template>
  <view v-if="isOwner" class="wrap">
    <view class="en kicker">cross intro · <text class="zh">跨界联动</text></view>
    <view class="h1">和另一个空间，一起办一场</view>
    <view class="body" style="color:#555555;margin:12rpx 0 8rpx">两个社群互相介绍，各带一半的人来。同意后，会在双方的公告里各发一条，介绍对方的空间。</view>

    <block v-if="incoming.length">
      <view class="sec"><text class="sec-t">有人想和你合作</text></view>
      <view v-for="c in incoming" :key="c.id" class="card">
        <view class="en x-k">from {{ short(c.hosts[0]) }}</view>
        <view class="h2">{{ c.title }}</view>
        <view class="body">{{ c.desc }}</view>
        <view class="muted" style="margin-top:8rpx">{{ c.date.slice(5) }} {{ c.time }} · 在你这里 · {{ c.capacity }} 人</view>
        <view class="row" style="gap:16rpx;margin-top:16rpx">
          <button class="btn small" @click="accept(c)">好，一起办</button>
          <button class="btn small ghost" @click="decline(c)">这次先不了</button>
        </view>
      </view>
    </block>

    <block v-if="sent.length">
      <view class="sec"><text class="sec-t">等对方回复</text></view>
      <view v-for="c in sent" :key="c.id" class="card">
        <view class="between"><text class="h2" style="margin:0">{{ c.title }}</text><text class="tag warn">已发给{{ short(c.hosts[1]) }}</text></view>
        <view class="muted">{{ c.date.slice(5) }} {{ c.time }} · {{ c.placeName }}</view>
        <text class="link" style="font-size:22rpx" @click="accept(c)">（演示）对方同意了</text>
      </view>
    </block>

    <block v-if="open.length">
      <view class="sec"><text class="sec-t">进行中的联动</text></view>
      <view v-for="c in open" :key="c.id" class="card between" @click="go('/pages/explore/detail?id=' + c.id)">
        <view><view class="h2" style="margin:0">{{ c.title }}</view><view class="muted">和{{ short(partner(c)) }} · {{ c.date.slice(5) }} · {{ c.going + c.joined.length }} 人想去</view></view><text class="link">看看</text>
      </view>
    </block>

    <view class="sec"><text class="sec-t">发起一场</text></view>
    <view class="card">
      <view class="label">和谁一起（城里在得月上的空间）</view>
      <view><text v-for="t in partners" :key="t" :class="['tag', f.partner === t && 'on']" @click="f.partner = t">{{ short(t) }}</text></view>
      <view v-if="f.partner" class="muted" style="margin:4rpx 0 12rpx">{{ TEMPLATES[f.partner].space.intro }}</view>
      <view class="label">活动名称</view>
      <input class="input" v-model="f.title" placeholder="比如：一晚两个社群" />
      <view class="label">想做什么</view>
      <textarea class="textarea" style="height:160rpx" v-model="f.desc" placeholder="你们各出什么，两边的人怎么认识" />
      <view class="label">日期 / 时间</view>
      <view class="row" style="gap:20rpx">
        <picker mode="date" :value="f.date" @change="f.date = $event.detail.value" style="flex:1"><view class="input">{{ f.date }}</view></picker>
        <picker mode="time" :value="f.time" @change="f.time = $event.detail.value" style="flex:1"><view class="input">{{ f.time }}</view></picker>
      </view>
      <view class="label">在哪里办</view>
      <view class="seg" style="margin:0 0 20rpx"><view :class="['seg-i', f.at === 'mine' && 'on']" @click="f.at = 'mine'">我这里</view><view :class="['seg-i', f.at === 'theirs' && 'on']" @click="f.at = 'theirs'">对方那里</view></view>
      <button class="btn" :disabled="!f.partner || !f.title" @click="send">发给{{ f.partner ? short(f.partner) : '对方' }}</button>
    </view>
    <view class="muted" style="margin-top:12rpx">想法不够？看看<text class="link" @click="go('/pages/recipes/index')">活动配方</text>，大多数都适合两家一起办。</view>
  </view>
  <view v-else class="wrap"><view class="banner">跨界联动由主理人发起。</view></view>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { state, isOwner, spaceShort, incomingCollabs, sentCollabs, myCollabs, acceptCollab, declineCollab, proposeCollab, ymd } from '../../store'
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
const short = (t) => spaceShort(t)
const partner = (c) => c.hosts.find((t) => t !== state.type)
const incoming = computed(() => incomingCollabs())
const sent = computed(() => sentCollabs())
const open = computed(() => myCollabs())
const partners = computed(() => TYPE_KEYS.filter((t) => t !== state.type))
const t = new Date(Date.now() + 10 * 86400000)
const f = reactive({ partner: '', title: '', desc: '', date: ymd(t), time: '19:00', at: 'mine' })
const go = (url) => uni.navigateTo({ url })
function accept(c) { acceptCollab(c); uni.showToast({ title: '已同意，双方公告里各发了一条介绍', icon: 'none' }) }
function decline(c) { declineCollab(c) }
function send() {
  if (!f.partner || !f.title.trim()) return uni.showToast({ title: '先选一家空间，再起个名字', icon: 'none' })
  proposeCollab(f); Object.assign(f, { partner: '', title: '', desc: '' }); uni.showToast({ title: '已发出邀请', icon: 'none' })
}
</script>

<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #a85a64; margin-top: 24rpx; }
.x-k { font-size: 22rpx; color: #a85a64; }
</style>
