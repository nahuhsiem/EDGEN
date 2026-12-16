<template>
  <view>
    <TopMark />
    <view v-if="!isReal" class="yue-head">
      <view class="seg" style="margin:0">
        <view :class="['seg-i', state.yueTab === 'booking' && 'on']" @click="state.yueTab = 'booking'">预约</view>
        <view :class="['seg-i', state.yueTab === 'events' && 'on']" @click="state.yueTab = 'events'">活动</view>
        <view :class="['seg-i', state.yueTab === 'city' && 'on']" @click="state.yueTab = 'city'">附近好玩</view>
      </view>
    </view>
    <EventList v-if="isReal || state.yueTab === 'events'" />
    <CityEvents v-else-if="state.yueTab === 'city'" />
    <BookingBoard v-else />
    <PillBar current="yue" />
  </view>
</template>
<script setup>
import TopMark from '../../components/TopMark.vue'
import PillBar from '../../components/PillBar.vue'
import { onShow } from '@dcloudio/uni-app'
import { state, isReal } from '../../store'
import { showFlash } from '../../store/flash'
import { pull } from '../../store/sync'
import BookingBoard from '../../components/BookingBoard.vue'
import EventList from '../../components/EventList.vue'
import CityEvents from '../../components/CityEvents.vue'
onShow(() => { showFlash(); pull() })
</script>
<style>
.yue-head { padding: 20rpx 40rpx 8rpx; }
</style>
