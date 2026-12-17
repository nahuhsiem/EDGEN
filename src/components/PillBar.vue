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
import { GROUP_ON } from '../store/group'
defineProps({ current: String })
const ALL = [
  { k: 'map', text: '宁波', url: '/pages/map/index' },
  { k: 'home', text: '空间', url: '/pages/home/index' },
  { k: 'group', text: '小组', url: '/pages/group/index' },
  { k: 'yue', text: '邀约', url: '/pages/yue/index' },
  { k: 'me', text: '我的', url: '/pages/me/index' },
]
// 0.22 起真实空间里也有「小组」（帖子经云端互相看得到）。GROUP_ON 关掉时整个不放（见 store/group.js）
const tabs = computed(() => (GROUP_ON ? ALL : ALL.filter((t) => t.k !== 'group')))
const icon = (k, on) => tabIcon(k, on)
const go = (t) => uni.switchTab({ url: t.url })
</script>

<style>
.pill-bar { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(24rpx + env(safe-area-inset-bottom)); z-index: 90;
  display: flex; align-items: center; gap: 8rpx; padding: 12rpx 20rpx; border-radius: 999rpx;
  background: rgba(251, 246, 241, .88); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 8rpx 40rpx rgba(110, 70, 72, .14), 0 0 0 1px rgba(110, 70, 72, .06); }
.pill-i { width: 112rpx; display: flex; flex-direction: column; align-items: center; padding: 6rpx 0 2rpx; }
.pill-ic { width: 44rpx; height: 44rpx; }
.pill-t { font-size: 20rpx; line-height: 1.5; margin-top: 4rpx; color: #9a8a86; letter-spacing: 1rpx; }
.pill-i.on .pill-t { color: #a85a64; }
</style>
