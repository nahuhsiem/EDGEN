<template>
  <view class="wrap">
    <view class="card" style="text-align:center">
      <view class="muted">{{ state.space.city }} · {{ tpl.label }}</view>
      <view class="h1" style="margin:12rpx 0">{{ state.space.name }}</view>
      <view class="body">{{ state.space.intro }}</view>
      <view class="gap" />
      <text class="tag warn">{{ referrerLabel(inv) }}</text>
    </view>
    <view class="card">
      <view class="label">怎么称呼你</view>
      <input class="input" v-model="name" placeholder="名字" />
      <view class="label">手机号（只有主理人能看到）</view>
      <input class="input" type="number" v-model="phone" placeholder="用于活动通知" />
      <view class="muted">正式版里会用微信一键授权手机号，不用手填。</view>
    </view>
    <button class="btn" :disabled="!name" @click="join">加入社群</button>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, tpl, referrerLabel, joinWithInvite } from '../../store'
const inv = ref(''), ev = ref(''), bt = ref(''), name = ref(''), phone = ref('')
onLoad((q) => { inv.value = q.inv || ''; ev.value = q.ev || ''; bt.value = q.bt || '' })
function join() {
  joinWithInvite({ name: name.value, phone: phone.value, inviteCode: inv.value })
  uni.showToast({ title: '欢迎加入' })
  setTimeout(() => {
    if (bt.value) uni.redirectTo({ url: '/pages/booking/new?type=' + bt.value })
    else if (ev.value) uni.redirectTo({ url: '/pages/events/detail?id=' + ev.value })
    else uni.switchTab({ url: '/pages/home/index' })
  }, 600)
}
</script>
