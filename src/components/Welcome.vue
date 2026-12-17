<template>
  <view :class="['wel', small && 'wel-s', fade && 'wel-in']">
    <image class="wel-moon" :src="img" mode="aspectFit" />
    <view v-if="moon" class="wel-ph">{{ moon.name }}</view>
    <view class="wel-name">{{ name }}</view>
    <view class="wel-hi">{{ hi }}</view>
  </view>
</template>

<script setup>
// 签到以后：票变成一句安静的欢迎（0.24 起）。活动那天真实的月相在手机上算（store/moon.js），不联网。
// 出现时淡入 1.2 秒；系统里开了「减弱动态效果」就不动
import { computed } from 'vue'
import { moonOn, moonSvg } from '../store/moon'
const props = defineProps({ name: String, date: String, time: String, small: Boolean, fade: { type: Boolean, default: true } })
const at = computed(() => Date.parse(`${props.date}T${props.time || '20:00'}:00+08:00`))
const moon = computed(() => moonOn(props.date, at.value))
const img = computed(() => moonSvg(moon.value))
// 傍晚以后开始的说「今晚」，白天的说「今天」；过了那一天再打开，说「那天，谢谢你来」
const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10)
const hi = computed(() => (String(props.date || '') < today() ? '那天，谢谢你来' : Number(String(props.time || '20:00').slice(0, 2)) >= 17 ? '今晚，欢迎你' : '今天，欢迎你'))
</script>

<style>
.wel { text-align: center; padding: 12rpx 0 8rpx; }
.wel-moon { width: 220rpx; height: 220rpx; display: block; margin: 8rpx auto 0; }
.wel-ph { font-size: 22rpx; letter-spacing: 6rpx; color: var(--stone); margin-top: 18rpx; }
.wel-name { font-family: var(--f-title); font-size: 48rpx; line-height: 1.3; margin-top: 36rpx; color: var(--ink); }
.wel-hi { font-family: var(--f-title); font-size: 34rpx; line-height: 1.5; margin-top: 10rpx; color: var(--ink); letter-spacing: 2rpx; }
.wel-s .wel-moon { width: 150rpx; height: 150rpx; }
.wel-s .wel-name { font-size: 40rpx; margin-top: 24rpx; }
.wel-s .wel-hi { font-size: 30rpx; }
.wel-in { animation: wel-in 1.2s ease-out both; }
.wel-in .wel-moon { animation: wel-moon 1.2s ease-out both; }
@keyframes wel-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes wel-moon { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .wel-in, .wel-in .wel-moon { animation: none; } }
</style>
