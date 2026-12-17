<template>
  <view class="nb" :style="bar">
    <view :class="['nb-b', dark && 'nb-dark']" :style="btn" @click="$emit('back')"><view class="nb-i" /></view>
  </view>
</template>

<script setup>
// 自己画顶栏的页面（navigationStyle custom）没有微信的返回键：在左上角补一个，
// 和右上角的胶囊按钮同一行、一样高、离边一样远
defineProps({ dark: Boolean })
defineEmits(['back'])
let bar = '', btn = ''
// #ifdef MP-WEIXIN
try {
  const m = uni.getMenuButtonBoundingClientRect()
  const w = uni.getSystemInfoSync().windowWidth
  if (m && m.top && m.height && w) {
    bar = `top:${m.top}px;height:${m.height}px;padding-left:${Math.max(0, w - m.right)}px`
    btn = `height:${m.height}px`
  }
} catch (e) {}
// #endif
</script>

<style>
.nb { position: fixed; z-index: 90; top: 7px; left: 0; right: 0; height: 32px; padding-left: 7px; box-sizing: border-box; pointer-events: none; }
/* #ifdef H5 */
/* 网页版：和演示外框画的胶囊对齐（标题栏里离顶 7px、离边 7px），宽屏时跟着 430px 的应用居中 */
.nb { top: calc(7px + env(safe-area-inset-top)); max-width: 430px; margin: 0 auto; }
/* #endif */
.nb-b { pointer-events: auto; display: flex; align-items: center; width: 88rpx; min-width: 40px; height: 32px; padding-left: 12px; box-sizing: border-box; }
.nb-i { width: 10px; height: 10px; border-left: 1.5px solid #4a3b3d; border-bottom: 1.5px solid #4a3b3d; transform: rotate(45deg); }
.nb-dark .nb-i { border-color: #cfc4b5; }
</style>
