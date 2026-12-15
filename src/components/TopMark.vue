<template>
  <view>
    <view :class="['tm', dark && 'tm-dark']" :style="bar">
      <text class="tm-w"><text class="tm-cap">W</text>ITH <text class="tm-cap">M</text>OON</text>
    </view>
    <view class="tm-gap" :style="gap" />
  </view>
</template>

<script setup>
// 页面顶部的字标（代替系统标题栏），像 The Newt 首页顶上那行小型大写字
defineProps({ dark: Boolean })
// 网页版的高度写在样式里（用 env() 让开手机的状态栏）；小程序里按状态栏和右上角胶囊按钮来算
let bar = '', gap = ''
// #ifdef MP-WEIXIN
let sb = 20, h = 46
try {
  sb = uni.getSystemInfoSync().statusBarHeight || 20
  const m = uni.getMenuButtonBoundingClientRect()
  if (m && m.top && m.height) h = (m.top - sb) * 2 + m.height
} catch (e) {}
bar = `padding-top:${sb}px;height:${sb + h}px`
gap = `height:${sb + h}px`
// #endif
</script>

<style>
.tm { position: fixed; top: 0; left: 0; right: 0; z-index: 80; box-sizing: border-box; height: 46px; display: flex; align-items: center; justify-content: center; background: rgba(255, 255, 255, .96); }
.tm-gap { height: 46px; }
/* #ifdef H5 */
.tm { max-width: 430px; margin: 0 auto; padding-top: env(safe-area-inset-top); height: calc(46px + env(safe-area-inset-top)); }
.tm-gap { height: calc(46px + env(safe-area-inset-top)); }
/* #endif */
.tm-w { font-family: var(--f-title); font-size: 25rpx; letter-spacing: .2em; color: #3a3a3a; }
.tm-cap { font-size: 33rpx; }
.tm-dark { background: rgba(31, 27, 23, .96); }
.tm-dark .tm-w { color: #f3ece1; }
</style>
