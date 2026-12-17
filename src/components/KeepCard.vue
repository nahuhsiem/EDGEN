<template>
  <view :class="['kc', fade && 'kc-in']">
    <view class="kc-ph">
      <image v-if="showPhoto" class="kc-img" :src="k.photo" mode="aspectFill" @error="onBad" />
      <view v-else class="kc-mbox"><image class="kc-bigmoon" :src="moonImg" mode="aspectFit" /></view>
    </view>
    <view class="en kc-k">moonlight specimen<text class="zh"> · 月光标本</text></view>
    <view class="h1 kc-t">{{ k.title }}</view>
    <view v-if="k.line" class="kc-line">{{ k.line }}</view>
    <view v-if="k.note" class="kc-note">
      <view class="kc-nk">{{ noteLabel }}</view>
      <view class="kc-nt">{{ k.note }}</view>
    </view>
    <view class="kc-lab">
      <view class="kc-r"><text class="kc-lk">那天</text><text class="kc-lv">{{ when }}</text></view>
      <view v-if="k.space" class="kc-r"><text class="kc-lk">地点</text><text class="kc-lv">{{ k.space }}</text></view>
      <view v-if="moon" class="kc-r"><text class="kc-lk">月相</text><view class="kc-lv kc-mv"><image class="kc-smoon" :src="moonImg" mode="aspectFit" /><text>{{ moon.name }}</text></view></view>
      <view v-if="k.name" class="kc-r"><text class="kc-lk">给</text><text class="kc-lv">{{ k.name }}</text></view>
    </view>
  </view>
</template>

<script setup>
// 一份月光标本（0.24 起）：那天的照片（没有照片、或者主理人撤回了，就是那天的月亮）、活动名、给大家的那句话、
// 写给这一位的话（只在 TA 自己那份里），底下一张像标本标签的小表：那天、地点、月相、给谁。
// 出现时淡入；系统里开了「减弱动态效果」就不动
import { ref, computed, watch } from 'vue'
import { moonOn, moonSvg } from '../store/moon'
import { imgFail } from '../store/img'
const props = defineProps({ k: { type: Object, required: true }, noteLabel: { type: String, default: '写给你的' }, fade: { type: Boolean, default: true } })
const bad = ref(false)
watch(() => props.k.photo, () => { bad.value = false })
const showPhoto = computed(() => !!props.k.photo && !bad.value)
const onBad = () => { bad.value = true; imgFail(props.k.photo) }
const at = computed(() => Date.parse(`${props.k.date}T${props.k.time || '20:00'}:00+08:00`))
const moon = computed(() => moonOn(props.k.date, at.value))
const moonImg = computed(() => moonSvg(moon.value))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const when = computed(() => {
  const d = String(props.k.date || '')
  if (!/^\d{4}-\d\d-\d\d$/.test(d)) return ''
  return `${d.replace(/-/g, '.')} ${W[new Date(d + 'T00:00:00').getDay()]} ${props.k.time || ''}`.trim()
})
</script>

<style>
.kc { border: 1px solid #3a3a3a; padding: 36rpx 36rpx 40rpx; background: var(--paper); }
.kc-ph { width: 100%; height: 0; padding-bottom: 100%; position: relative; background: var(--wall); overflow: hidden; }
.kc-img, .kc-mbox { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.kc-mbox { display: flex; align-items: center; justify-content: center; }
.kc-bigmoon { width: 46%; height: 46%; }
.kc-k { font-size: 20rpx; letter-spacing: 4rpx; color: var(--moon); margin-top: 36rpx; }
.kc-t { margin-top: 10rpx; font-size: 46rpx; }
.kc-line { font-family: var(--f-quote); font-size: 34rpx; line-height: 1.6; color: var(--ink); margin-top: 24rpx; white-space: pre-wrap; }
.kc-note { margin-top: 28rpx; padding-left: 20rpx; border-left: 2rpx solid var(--moon); }
.kc-nk { font-size: 20rpx; letter-spacing: 4rpx; color: var(--stone); }
.kc-nt { font-family: var(--f-quote); font-size: 30rpx; line-height: 1.6; color: var(--ink); margin-top: 6rpx; white-space: pre-wrap; }
.kc-lab { margin-top: 36rpx; border-top: 1px solid var(--line); padding-top: 16rpx; }
.kc-r { display: flex; align-items: center; padding: 10rpx 0; font-size: 24rpx; }
.kc-lk { width: 96rpx; flex-shrink: 0; color: var(--stone); letter-spacing: 4rpx; font-size: 22rpx; }
.kc-lv { color: var(--ink); flex: 1; min-width: 0; }
.kc-mv { display: flex; align-items: center; }
.kc-smoon { width: 34rpx; height: 34rpx; margin-right: 12rpx; flex-shrink: 0; }
.kc-in { animation: kc-in 0.8s ease-out both; }
@keyframes kc-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .kc-in { animation: none; } }
</style>
