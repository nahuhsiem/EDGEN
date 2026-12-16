<template>
  <view v-if="ev" class="wrap">
    <view class="card">
      <view class="h2">{{ ev.title }}</view>
      <view class="muted">已签到 {{ checked }} / {{ confirmed.length }} 张票（{{ seatsUsed(ev) }} 人含 +1）</view>
    </view>
    <view class="card">
      <view class="label">输入社群成员出示的 6 位票号</view>
      <input class="input code-in" type="number" maxlength="6" v-model="code" placeholder="000000" @confirm="doCheck" />
      <button class="btn" :disabled="code.length !== 6" @click="doCheck">签到</button>
      <!-- #ifdef MP-WEIXIN -->
      <view v-if="isReal" class="scan"><text class="link" @click="scan">扫票上的二维码</text></view>
      <!-- #endif -->
      <view v-if="msg" :class="['banner', ok && 'okb']" style="margin-top:20rpx">{{ msg }}</view>
    </view>
    <view class="sec"><text class="sec-t">未签到</text></view>
    <view v-for="r in pending" :key="r.memberId" class="card between">
      <text>{{ memberById(r.memberId)?.name }}<text v-if="r.plusOne" class="muted"> +1</text></text>
      <button class="btn small" @click="quick(r)">手动签到</button>
    </view>
    <view v-if="!pending.length" class="muted">全部到齐</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { eventById, memberById, seatsUsed, checkInByCode, checkInReg, isReal } from '../../store'
import { pull } from '../../store/sync'
const id = ref(''), code = ref(''), msg = ref(''), ok = ref(false)
onLoad((q) => (id.value = q.id))
// 签到前先看一眼云上的名单：刚刚才报名的人也要签得上
onShow(() => { pull() })
const ev = computed(() => eventById(id.value))
const confirmed = computed(() => ev.value.registrations.filter((r) => r.status === 'confirmed'))
const checked = computed(() => confirmed.value.filter((r) => r.checkedIn).length)
const pending = computed(() => confirmed.value.filter((r) => !r.checkedIn))
function doCheck() {
  const r = checkInByCode(ev.value, code.value)
  msg.value = r.msg; ok.value = r.ok; code.value = ''
}
const quick = (r) => { const x = checkInReg(r, ev.value); msg.value = x.msg; ok.value = x.ok; code.value = '' }
// #ifdef MP-WEIXIN
// 扫客人票上的二维码：里面是 WM + 6 位票号。扫不了（或者对方的票是手记的）就照旧输入票号、手动签到
function scan() {
  uni.scanCode({
    scanType: ['qrCode'],
    success: (res) => {
      const m = /^WM(\d{6})$/.exec(String((res && res.result) || '').trim())
      if (!m) { msg.value = '这不是得月的票'; ok.value = false; return }
      code.value = m[1]
      doCheck()
    },
    fail: (e) => { if (!/cancel/i.test((e && e.errMsg) || '')) uni.showToast({ title: '扫不了，输入票号也可以', icon: 'none' }) },
  })
}
// #endif
</script>

<style>
.code-in { font-size: 48rpx; letter-spacing: 10rpx; text-align: center; height: 80rpx; }
.okb { background: #e3efe3; color: #2f6b3a; }
.scan { text-align: center; margin-top: 32rpx; }
</style>
