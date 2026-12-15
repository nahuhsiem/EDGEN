<template>
  <view class="wrap">
    <view class="en demo-k">demo · 演示设置</view>
    <view class="muted" style="margin:8rpx 0 24rpx">这些只是演示用，正式版里没有。</view>

    <view class="label">空间类型（切换后换成对应的示例数据，会清掉当前演示数据）</view>
    <view style="margin-top:12rpx"><text v-for="k in TYPE_KEYS" :key="k" :class="['tag', state.type === k && 'on']" @click="switchType(k)">{{ TEMPLATES[k].label }}</text></view>

    <view class="gap" />
    <button class="btn ghost" @click="reset">恢复演示数据</button>
    <view class="regate" @click="regate">从店里扫码重新进入</view>
  </view>
</template>

<script setup>
import { state, resetDemo, resetGate } from '../../store'
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
function switchType(k) {
  if (k === state.type) return
  uni.showModal({ title: `切换为${TEMPLATES[k].label}？`, content: '会换成该类型的示例数据', success: (r) => r.confirm && resetDemo(k) })
}
const regate = () => { resetGate(); uni.reLaunch({ url: '/pages/gate/index' }) }
const reset = () => uni.showModal({ title: '恢复演示数据？', success: (r) => r.confirm && resetDemo() })
</script>

<style>
.demo-k { font-size: 20rpx; color: var(--stone); margin-top: 24rpx; }
.regate { text-align: center; font-size: 24rpx; color: var(--stone); text-decoration: underline; margin: 36rpx 0 8rpx; }
</style>
