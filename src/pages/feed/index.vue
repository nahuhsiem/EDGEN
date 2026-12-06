<template>
  <view class="wrap">
    <view class="muted" style="margin:16rpx 0 8rpx">公告只有主理人能发，重要的事不会被聊天刷掉。</view>
    <view v-for="a in sortedAnn" :key="a.id" class="card">
      <view class="between"><text class="h2">{{ a.title }}</text><text v-if="a.pinned" class="tag warn">置顶</text></view>
      <view class="body">{{ a.body }}</view>
      <view class="between" style="margin-top:12rpx">
        <text class="muted">{{ a.at }}</text>
        <text v-if="isOwner" class="link" @click="a.pinned = !a.pinned">{{ a.pinned ? '取消置顶' : '置顶' }}</text>
      </view>
    </view>
    <view v-if="isOwner" class="fab" @click="go('/pages/feed/post')">+</view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { state, isOwner } from '../../store'
const sortedAnn = computed(() => [...state.announcements].sort((a, b) => (b.pinned - a.pinned) || (a.at < b.at ? 1 : -1)))
const go = (url) => uni.navigateTo({ url })
</script>
