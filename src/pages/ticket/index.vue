<template>
  <view v-if="x" class="wrap">
    <view class="tk">
      <view class="en tk-k">{{ wait ? 'waitlist' : 'ticket' }}<text class="zh"> · {{ wait ? '候补中' : '入场票' }}</text></view>
      <view class="h1" style="margin-top:8rpx">{{ x.title }}</view>
      <view class="tk-when">
        <view class="en tk-d">{{ x.date.slice(5).replace('-', '.') }}</view>
        <view><view class="when-t" style="font-size:32rpx">{{ wk(x.date) }} {{ x.time }}</view><view class="muted">{{ x.placeName }}</view></view>
      </view>
      <view class="tk-cut"></view>
      <block v-if="wait">
        <view class="h2" style="text-align:center">名额满了，你排在候补</view>
        <view class="muted" style="text-align:center;margin-top:12rpx">{{ holder }} · 有人取消会按顺序补上。补上以后，这里会变成入场票。</view>
      </block>
      <block v-else>
        <image class="tk-qr" :src="qr" mode="aspectFit" />
        <view v-if="code" class="en tk-code">{{ code }}</view>
        <view class="muted" style="text-align:center">{{ holder }} · {{ checked ? '已签到' : code ? '到了给主理人扫一下，或者报票号' : '到了给主理人扫一下' }}</view>
      </block>
    </view>
    <view class="muted" style="text-align:center;margin-top:28rpx">{{ wait ? '它也在「我的」里，随时打开看有没有补上。' : '票也在「我的」里，随时打开。' }}</view>
  </view>
  <view v-else class="wrap"><view class="banner">找不到这张票。</view></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { state, cityEventById, me, ticketCode, myTicket } from '../../store'
import { pull } from '../../store/sync'
import { qrSvg } from '../../store/qr'
const id = ref('')
onLoad((q) => (id.value = q.id))
// 打开票的时候看一眼云上：候补有没有补上（收起来的那家要带上它的 sid）
onShow(() => { const m = /^sh-(.+)-[^-]+$/.exec(id.value); pull(false, m ? m[1] : '') })
const x = computed(() => cityEventById(id.value))
// 我在这场是不是还排在候补
const mine = computed(() => (x.value ? myTicket(x.value) : null))
const wait = computed(() => !!mine.value && mine.value.status === 'waitlist')
const checked = computed(() => !!mine.value && !!mine.value.checkedIn)
const holder = computed(() => me.value?.name || state.g.profile.name || '你')
// 真实空间的票带一个 6 位票号，主理人签到时用
const code = computed(() => (x.value ? ticketCode(x.value) : ''))
// 真实空间的票，二维码里就是票号（WM + 6 位），主理人在签到页扫一下就签上
const qr = computed(() => qrSvg(code.value ? 'WM' + code.value : `withmoon:ticket:${id.value}:${me.value?.id || 'guest'}`))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
</script>

<style>
.tk { border: 1px solid #3a3a3a; padding: 40rpx; margin-top: 24rpx; }
.tk-k { font-size: 22rpx; letter-spacing: 4rpx; color: #12365a; }
.tk-when { display: flex; align-items: center; gap: 28rpx; margin: 28rpx 0 8rpx; }
.tk-d { font-size: 72rpx; font-weight: 300; line-height: 1; }
.tk-cut { border-top: 1px dashed #c8c8c8; margin: 32rpx -40rpx; }
.tk-qr { width: 360rpx; height: 360rpx; display: block; margin: 0 auto 16rpx; }
.tk-code { text-align: center; font-family: var(--f-num); font-size: 56rpx; letter-spacing: 10rpx; margin-bottom: 8rpx; }
</style>
