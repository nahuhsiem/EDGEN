<template>
  <view class="op">
    <view class="en op-k">with moon<text class="zh"> · 得月</text></view>
    <view class="op-moon" />
    <view class="op-t">{{ msg || (stuck ? '卡片读好了。' : '正在打开…') }}</view>
    <view v-if="stuck" class="op-go" @click="leave(0)">点这里进去</view>
    <view v-if="msg" class="op-go" @click="home">去首页</view>
  </view>
</template>

<script setup>
// 所有分享卡片都先到这一页：把卡片里带的资料还原出来，再去活动页或空间主页
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { openShared } from '../../store'
import { setFlash } from '../../store/flash'
import { pull } from '../../store/sync'
const msg = ref(''), stuck = ref(false)
let eventId = ''
// 这一页是每张卡片的入口，跳不走就等于卡片打不开：失败了隔一会儿再试，再不行就留一个能点的入口
function leave(n) {
  const fail = () => { if (n < 2) setTimeout(() => leave(n + 1), 400); else stuck.value = true }
  if (!eventId) return uni.switchTab({ url: '/pages/home/index', fail })
  const url = '/pages/events/detail?id=' + eventId
  // #ifdef H5
  // 网页演示（模拟点开卡片）：活动页要是唯一的一页就没有返回键，所以先到空间主页，再把活动页叠上去。
  // 小程序里照旧用 redirectTo：唯一的一页时微信自己会给「回首页」按钮
  uni.switchTab({ url: '/pages/home/index', success: () => uni.navigateTo({ url }), fail })
  // #endif
  // #ifndef H5
  uni.redirectTo({ url, fail })
  // #endif
}
onLoad((q) => {
  const r = openShared(q && q.d, { asGuest: !!q && q.as === 'guest' })
  if (!r.ok) { msg.value = r.msg; return }
  if (r.msg) setFlash(r.msg)
  // 卡片可能是好几天前转的：连着云的空间马上再取一次云上的，免得卡片上旧的时间、地点、问题盖住新的（示例空间、预览不碰云）
  pull(true)
  eventId = r.eventId || ''
  setTimeout(() => leave(0), 30)
})
const home = () => uni.switchTab({ url: '/pages/map/index' })
</script>

<style>
.op { min-height: 100vh; padding: calc(120rpx + env(safe-area-inset-top)) 64rpx 80rpx; background: #ffffff; box-sizing: border-box; }
.op-k { font-size: 24rpx; letter-spacing: 4rpx; color: #777777; }
.op-moon { width: 120rpx; height: 120rpx; border-radius: 50%; border: 1px solid #4a3b3d; margin: 120rpx 0 64rpx; }
.op-t { font-family: var(--f-title); font-size: 40rpx; line-height: 1.6; color: #4a3b3d; }
.op-go { margin-top: 48rpx; font-size: 24rpx; color: #a85a64; text-decoration: underline; }
</style>
