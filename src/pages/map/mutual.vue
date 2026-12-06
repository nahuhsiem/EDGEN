<template>
  <view v-if="isOwner" class="wrap">
    <view class="en kicker">BETWEEN HOSTS · {{ state.space.city }}</view>
    <view class="h1">主理人之间</view>
    <view class="body" style="color:#6b6158;margin:16rpx 0 24rpx">一个人开店，不必一个人扛。闲着的场地、多出来的东西、需要的帮手，在这里互相借一下。</view>
    <view>
      <text v-for="k in ['全部', '借出', '求助', '分享']" :key="k" :class="['tag', kind === k && 'on']" @click="kind = k">{{ k }}</text>
    </view>
    <view v-for="u in list" :key="u.id" class="card">
      <view class="between">
        <view class="row"><text :class="['kind', u.kind === '求助' && 'ask']">{{ u.kind }}</text><text style="font-weight:600">{{ spaceName(u.from) }}</text></view>
        <text class="muted">{{ u.at.slice(5) }}</text>
      </view>
      <view class="body" style="margin-top:8rpx">{{ u.text }}</view>
      <view v-if="!u.mine" class="row" style="margin-top:12rpx"><text class="link" @click="reply(u)">{{ u.replied ? '已联系' : '我可以' }}</text></view>
    </view>
    <view class="sec"><text class="sec-t">我也说一句</text></view>
    <view class="card">
      <view><text v-for="k in ['借出', '求助', '分享']" :key="k" :class="['tag', f.kind === k && 'on']" @click="f.kind = k">{{ k }}</text></view>
      <textarea class="textarea" style="height:160rpx;margin-top:12rpx" v-model="f.text" :placeholder="ph[f.kind]" />
      <button class="btn" style="margin-top:20rpx" :disabled="!f.text" @click="add">发到互助板</button>
    </view>
    <view class="muted" style="margin-top:12rpx">只有在得月上的主理人看得到。</view>
  </view>
  <view v-else class="wrap"><view class="banner">这里是主理人之间的互助板。</view></view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { state, isOwner, addMutual } from '../../store'
import { TEMPLATES } from '../../store/templates'
const kind = ref('全部')
const list = computed(() => state.mutual.filter((u) => kind.value === '全部' || u.kind === kind.value))
const spaceName = (t) => (t === state.type ? state.space.name : TEMPLATES[t].space.name).replace(/（.*）/, '') + (t === state.type ? '（我）' : '')
const ph = { 借出: '比如：周三下午空着，可以借来办分享会', 求助: '比如：周六需要一位摄影师', 分享: '比如：多订了一批杨梅，按成本价分' }
const f = reactive({ kind: '借出', text: '' })
function add() { addMutual(f); f.text = ''; uni.showToast({ title: '已发出', icon: 'none' }) }
function reply(u) { u.replied = true; uni.showToast({ title: '已告诉对方，正式版会互相加微信', icon: 'none' }) }
</script>

<style>
.kicker { font-size: 20rpx; letter-spacing: 6rpx; color: #b8925a; margin-top: 24rpx; }
.kind { font-size: 20rpx; color: #6f8f6a; border: 1px solid #6f8f6a; border-radius: 6rpx; padding: 0 8rpx; margin-right: 14rpx; line-height: 32rpx; }
.kind.ask { color: #b8925a; border-color: #b8925a; }
</style>
