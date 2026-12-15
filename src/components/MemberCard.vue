<template>
  <view class="mc-wrap">
    <view class="mc-title">你的社群卡</view>
    <view class="mcard" @click="flip = !flip">
      <block v-if="!flip">
        <image class="mc-art" :src="art" mode="aspectFit" />
        <view class="mc-bot">
          <view>
            <view class="mc-name">{{ name }}</view>
            <view class="mc-date">NO. {{ no }}　·　{{ since }}</view>
          </view>
          <view class="mc-mark">得月</view>
        </view>
      </block>
      <view v-else class="mc-back">
        <image class="mc-qr" :src="qr" mode="aspectFit" />
        <view class="mc-date" style="margin-top:12rpx">给主理人扫一下，就算到店了</view>
      </view>
    </view>
    <view class="mc-tip">{{ flip ? '再点一下翻回来' : '轻点卡片，到店出示' }} · 已拼上 {{ pieces }} 块</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { qrSvg, moonEtching } from '../store/qr'
const props = defineProps({ name: String, no: String, since: String, pieces: Number, code: String })
const flip = ref(false)
const qr = computed(() => qrSvg('withmoon:member:' + props.code, '#24386b'))
const art = moonEtching()
</script>

<style>
.mc-wrap { padding: 8rpx 0 40rpx; border-bottom: 1px solid #e6e7ea; margin-bottom: 16rpx; }
.mc-title { text-align: center; font-family: var(--f-title); font-size: 34rpx; letter-spacing: 4rpx; color: #4a4e57; margin: 16rpx 0 28rpx; }
.mcard { background: #fff; border-radius: 28rpx; box-shadow: 0 12rpx 48rpx rgba(20, 30, 60, .10); padding: 28rpx 36rpx 32rpx; height: 440rpx; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; }
.mc-art { width: 100%; height: 300rpx; }
.mc-bot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: auto; }
.mc-name { font-family: var(--f-title); font-size: 34rpx; color: #24386b; letter-spacing: 4rpx; }
.mc-date { font-size: 20rpx; letter-spacing: 6rpx; color: #24386b; margin-top: 6rpx; }
.mc-mark { width: 72rpx; height: 72rpx; border-radius: 50%; background: #24386b; color: #fff; font-family: var(--f-title); font-size: 22rpx; display: flex; align-items: center; justify-content: center; letter-spacing: 2rpx; }
.mc-back { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.mc-qr { width: 300rpx; height: 300rpx; }
.mc-tip { text-align: center; font-size: 22rpx; color: #8a8d94; margin-top: 24rpx; letter-spacing: 2rpx; }
</style>
