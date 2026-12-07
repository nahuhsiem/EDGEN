<template>
  <view class="split">
    <view class="split-bar"><view class="split-in" :style="{ width: modelValue + '%' }" /></view>
    <view class="between" style="margin-top:12rpx">
      <view><view class="en split-n">{{ modelValue }}%</view><view class="muted">{{ leftLabel }}</view></view>
      <view class="row" style="gap:16rpx">
        <text class="st" @click="set(modelValue - 5)">−</text>
        <text class="st" @click="set(50)" style="width:auto;padding:0 18rpx;font-size:22rpx">一半一半</text>
        <text class="st" @click="set(modelValue + 5)">+</text>
      </view>
      <view style="text-align:right"><view class="en split-n">{{ 100 - modelValue }}%</view><view class="muted">{{ rightLabel }}</view></view>
    </view>
    <view v-if="price" class="muted" style="margin-top:12rpx">满员 {{ cap }} 人 × ¥{{ price }} = ¥{{ cap * price }}：{{ leftLabel }} ¥{{ Math.round(cap * price * modelValue / 100) }} · {{ rightLabel }} ¥{{ cap * price - Math.round(cap * price * modelValue / 100) }}</view>
  </view>
</template>
<script setup>
const props = defineProps({ modelValue: Number, price: Number, cap: Number, leftLabel: { type: String, default: '活动发起人' }, rightLabel: { type: String, default: '空间' } })
const emit = defineEmits(['update:modelValue'])
const set = (v) => emit('update:modelValue', Math.max(10, Math.min(90, v)))
</script>
<style>
.split-bar { height: 12rpx; background: #e6ded3; border-radius: 999rpx; overflow: hidden; }
.split-in { height: 100%; background: #b8925a; }
.split-n { font-size: 44rpx; font-weight: 300; line-height: 1.1; }
.st { width: 56rpx; height: 56rpx; line-height: 52rpx; text-align: center; border-radius: 999rpx; border: 2rpx solid #e6ded3; font-size: 32rpx; }
</style>
