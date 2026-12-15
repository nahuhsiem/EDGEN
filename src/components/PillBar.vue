<template>
  <view class="pill-bar">
    <view v-for="t in tabs" :key="t.k" :class="['pill-i', current === t.k && 'on']" @click="go(t)">
      <image class="pill-ic" :src="icon(t.k, current === t.k)" mode="aspectFit" />
      <text class="pill-t">{{ t.text }}</text>
    </view>
  </view>
</template>

<script setup>
// The Newt 式悬浮胶囊底栏：每个 tab 页自己放一个，系统底栏隐藏
import { computed } from 'vue'
import { tabIcon } from '../store/icons'
import { isReal } from '../store'
defineProps({ current: String })
const ALL = [
  { k: 'map', text: '宁波', url: '/pages/map/index' },
  { k: 'home', text: '空间', url: '/pages/home/index' },
  { k: 'group', text: '小组', url: '/pages/group/index' },
  { k: 'yue', text: '邀约', url: '/pages/yue/index' },
  { k: 'me', text: '我的', url: '/pages/me/index' },
]
// 真实空间里先不放「小组」：帖子要等接上服务器才能让别人看见
const tabs = computed(() => (isReal.value ? ALL.filter((t) => t.k !== 'group') : ALL))
const icon = (k, on) => tabIcon(k, on)
const go = (t) => uni.switchTab({ url: t.url })
</script>

<style>
.pill-bar { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(24rpx + env(safe-area-inset-bottom)); z-index: 90;
  display: flex; align-items: center; gap: 8rpx; padding: 12rpx 20rpx; border-radius: 999rpx;
  background: rgba(255, 255, 255, .86); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 8rpx 40rpx rgba(20, 30, 60, .14), 0 0 0 1px rgba(20, 30, 60, .04); }
.pill-i { width: 112rpx; display: flex; flex-direction: column; align-items: center; padding: 6rpx 0 2rpx; }
.pill-ic { width: 44rpx; height: 44rpx; }
.pill-t { font-size: 20rpx; line-height: 1.5; margin-top: 4rpx; color: #8d8d8d; letter-spacing: 1rpx; }
.pill-i.on .pill-t { color: #12365a; }
</style>
