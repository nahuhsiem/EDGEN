<template>
  <view class="wrap">
    <view v-for="e in list" :key="e.id" class="card" @click="go('/pages/events/detail?id=' + e.id)">
      <view class="between"><text class="h2">{{ e.title }}</text><text v-if="e.membersOnly" class="tag">仅社群成员</text></view>
      <view class="muted">{{ e.date }} {{ e.time }} · {{ e.place }} · {{ e.price ? '¥' + e.price : '免费' }}</view>
      <view class="gap" />
      <view class="between">
        <view class="bar"><view class="bar-in" :style="{ width: Math.min(100, (seatsUsed(e) / e.capacity) * 100) + '%' }" /></view>
        <text class="muted" style="margin-left:16rpx">{{ seatsUsed(e) }}/{{ e.capacity }}<text v-if="waitlist(e).length"> · 候补 {{ waitlist(e).length }}</text></text>
      </view>
      <view v-if="mine(e)" style="margin-top:12rpx">
        <text :class="['tag', mine(e).status === 'confirmed' ? 'ok' : 'warn']">{{ mine(e).status === 'confirmed' ? '已报名' : '候补中' }}</text>
      </view>
    </view>
    <view v-if="isOwner" class="fab" @click="go('/pages/events/edit')">+</view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { state, isOwner, me, seatsUsed, waitlist, myReg } from '../../store'
const list = computed(() => [...state.events].sort((a, b) => (a.date > b.date ? 1 : -1)))
const mine = (e) => (me.value ? myReg(e, me.value.id) : null)
const go = (url) => uni.navigateTo({ url })
</script>

<style>
.bar { flex: 1; height: 10rpx; background: #f1ece5; border-radius: 10rpx; overflow: hidden; }
.bar-in { height: 100%; background: #a0522d; }
</style>
