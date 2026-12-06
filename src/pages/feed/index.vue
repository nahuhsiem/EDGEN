<template>
  <view class="wrap">
    <view class="seg">
      <view :class="['seg-i', tabIdx === 0 && 'on']" @click="tabIdx = 0">公告</view>
      <view :class="['seg-i', tabIdx === 1 && 'on']" @click="tabIdx = 1">话题</view>
    </view>

    <block v-if="tabIdx === 0">
      <view class="muted" style="margin:0 4rpx 16rpx">公告只有主理人能发，社群成员不会被聊天刷掉重要信息。</view>
      <view v-for="a in sortedAnn" :key="a.id" class="card">
        <view class="between"><text class="h2">{{ a.title }}</text><text v-if="a.pinned" class="tag warn">置顶</text></view>
        <view class="body">{{ a.body }}</view>
        <view class="between" style="margin-top:12rpx">
          <text class="muted">{{ a.at }}</text>
          <text v-if="isOwner" class="link" @click="a.pinned = !a.pinned">{{ a.pinned ? '取消置顶' : '置顶' }}</text>
        </view>
      </view>
    </block>

    <block v-else>
      <view class="muted" style="margin:0 4rpx 16rpx">每个展、活动或作品一个话题，讨论不再混在一个群里。</view>
      <view v-if="state.role === 'guest'" class="banner">加入社群后才能查看话题。</view>
      <view v-else v-for="t in state.topics" :key="t.id" class="card" @click="go('/pages/feed/topic?id=' + t.id)">
        <view class="h2">{{ t.title }}</view>
        <view class="muted">{{ t.author }} · {{ t.at }} · {{ t.replies.length }} 条回复</view>
      </view>
    </block>

    <view v-if="isOwner" class="fab" @click="go('/pages/feed/post?kind=' + (tabIdx === 0 ? 'announce' : 'topic'))">+</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { state, isOwner } from '../../store'
const tabIdx = ref(0)
const sortedAnn = computed(() => [...state.announcements].sort((a, b) => (b.pinned - a.pinned) || (a.at < b.at ? 1 : -1)))
const go = (url) => uni.navigateTo({ url })
</script>
