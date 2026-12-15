<template>
  <view>
    <view :class="['tm', dark && 'tm-dark']" :style="{ paddingTop: sb + 'px', height: sb + h + 'px' }">
      <text class="tm-w"><text class="tm-cap">W</text>ITH <text class="tm-cap">M</text>OON</text>
    </view>
    <view :style="{ height: sb + h + 'px' }" />
  </view>
</template>

<script setup>
// 页面顶部的字标（代替系统标题栏），像 The Newt 首页顶上那行小型大写字
defineProps({ dark: Boolean })
let sb = 0, h = 46
// #ifdef MP-WEIXIN
try {
  sb = uni.getSystemInfoSync().statusBarHeight || 20
  const m = uni.getMenuButtonBoundingClientRect()
  if (m && m.top && m.height) h = (m.top - sb) * 2 + m.height
} catch (e) {}
// #endif
</script>

<style>
.tm { position: fixed; top: 0; left: 0; right: 0; z-index: 80; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: rgba(255, 255, 255, .96); }
/* #ifdef H5 */
.tm { max-width: 430px; margin: 0 auto; }
/* #endif */
.tm-w { font-family: var(--f-title); font-size: 25rpx; letter-spacing: .2em; color: #3a3a3a; }
.tm-cap { font-size: 33rpx; }
.tm-dark { background: rgba(31, 27, 23, .96); }
.tm-dark .tm-w { color: #f3ece1; }
</style>
