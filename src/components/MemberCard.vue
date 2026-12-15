<template>
  <view class="mcard" @click="flip = !flip">
    <view v-if="!flip" class="mc-front">
      <view class="between"><text class="en mc-k">with moon</text><text class="mc-k zh-mix">得月</text></view>
      <view class="mc-moon"></view>
      <view class="mc-name disp">{{ name }}</view>
      <view class="mc-row">
        <view><view class="mc-l">编号</view><view class="en mc-v">No. {{ no }}</view></view>
        <view><view class="mc-l">加入</view><view class="en mc-v">{{ since }}</view></view>
        <view><view class="mc-l">拼图</view><view class="en mc-v">{{ pieces }}<text class="zh"> 块</text></view></view>
      </view>
      <view class="mc-tip">轻点卡片，到店出示</view>
    </view>
    <view v-else class="mc-back">
      <image class="mc-qr" :src="qr" mode="aspectFit" />
      <view class="mc-tip" style="margin-top:20rpx">给主理人扫一下，就算到店了</view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { qrSvg } from '../store/qr'
const props = defineProps({ name: String, no: String, since: String, pieces: Number, code: String })
const flip = ref(false)
const qr = computed(() => qrSvg('withmoon:member:' + props.code))
</script>

<style>
.mcard { margin: 8rpx 0 40rpx; border: 1px solid #1c1b19; background: #fbfaf8; padding: 40rpx 40rpx 32rpx; min-height: 420rpx; box-sizing: border-box; position: relative; }
.mc-k { font-size: 22rpx; letter-spacing: 4rpx; color: #8e8a83; }
.mc-moon { width: 72rpx; height: 72rpx; border-radius: 50%; border: 1px solid #a8844e; margin: 40rpx 0 24rpx; box-shadow: inset -14rpx -6rpx 0 0 #a8844e; }
.mc-name { font-size: 52rpx; line-height: 1.2; }
.mc-row { display: flex; gap: 56rpx; margin-top: 28rpx; padding-top: 20rpx; border-top: 1px solid #e9e6e1; }
.mc-l { font-size: 20rpx; color: #8e8a83; letter-spacing: 2rpx; }
.mc-v { font-size: 30rpx; }
.mc-tip { font-size: 22rpx; color: #a8844e; margin-top: 24rpx; text-align: center; }
.mc-back { display: flex; flex-direction: column; align-items: center; padding: 12rpx 0; }
.mc-qr { width: 300rpx; height: 300rpx; }
</style>
