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
    <!-- 真实空间：活动和预约两栏。朋友的空间没开放预约（也没约过）的话，只有活动 -->
    <view v-else-if="showBook" class="yue-head">
      <view class="seg" style="margin:0">
        <view :class="['seg-i', tab === 'events' && 'on']" @click="state.yueTab = 'events'">活动</view>
        <view :class="['seg-i', tab === 'booking' && 'on']" @click="state.yueTab = 'booking'">预约</view>
      </view>
    </view>
    <BookingBoard v-if="tab === 'booking'" />
    <CityEvents v-else-if="tab === 'city'" />
    <EventList v-else />
    <PillBar current="yue" />
  </view>
</template>
<script setup>
import { computed } from 'vue'
import TopMark from '../../components/TopMark.vue'
import PillBar from '../../components/PillBar.vue'
import { onShow } from '@dcloudio/uni-app'
import { state, isReal, isOwn, me } from '../../store'
import { showFlash } from '../../store/flash'
import { pull } from '../../store/sync'
import BookingBoard from '../../components/BookingBoard.vue'
import EventList from '../../components/EventList.vue'
import CityEvents from '../../components/CityEvents.vue'
const showBook = computed(() => isOwn.value || state.bookingTypes.some((b) => b.enabled) || (!!me.value && state.bookings.some((b) => b.memberId === me.value.id)))
const tab = computed(() => (isReal.value ? (showBook.value && state.yueTab === 'booking' ? 'booking' : 'events') : state.yueTab))
onShow(() => { showFlash(); pull() })
</script>
<style>
.yue-head { padding: 20rpx 40rpx 8rpx; }
</style>
