<template>
  <view class="wrap">
    <view class="h1" style="margin-top:24rpx">活动配方</view>
    <view class="body" style="color:#5f5b55;margin:16rpx 0 24rpx">一个人也办得起来。挑一个，改一改就能发布。最好的活动不靠预算，靠让人开口说话。</view>
    <view>
      <text v-for="g in goods" :key="g" :class="['tag', good === g && 'on']" @click="good = good === g ? '' : g">{{ g }}</text>
    </view>
    <view v-for="r in list" :key="r.id" class="card" @click="go(r.id)">
      <view class="between"><text class="h2" style="margin:0">{{ r.title }}</text><text class="link">看配方</text></view>
      <view class="body" style="margin:8rpx 0">{{ r.idea }}</view>
      <view class="muted">{{ r.people }} · {{ r.time }} · {{ r.cost }}</view>
      <view style="margin-top:10rpx"><text v-for="g in r.good" :key="g" class="tag moon">{{ g }}</text></view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { recipes } from '../../store'
const goods = ['适合闲时', '不花钱', '让陌生人认识', '带附近进来']
const good = ref('')
const list = computed(() => recipes().filter((r) => !good.value || r.good.includes(good.value)))
const go = (id) => uni.navigateTo({ url: '/pages/recipes/detail?id=' + id })
</script>
