<template>
  <view>
    <view class="yue-head">
      <view class="seg" style="margin:0">
        <view :class="['seg-i', state.yueTab !== 'events' && 'on']" @click="state.yueTab = 'booking'">预约</view>
        <view :class="['seg-i', state.yueTab === 'events' && 'on']" @click="state.yueTab = 'events'">活动</view>
      </view>
    </view>
    <EventList v-if="state.yueTab === 'events'" />
    <BookingBoard v-else />
  </view>
</template>
<script setup>
import { state } from '../../store'
import BookingBoard from '../../components/BookingBoard.vue'
import EventList from '../../components/EventList.vue'
</script>
<style>
.yue-head { padding: 20rpx 40rpx 8rpx; }
</style>
