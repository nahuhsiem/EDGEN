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
      <!-- 刚签到的这位报名时的回答：打招呼的时候可以聊起来（只有主理人看得到） -->
      <view v-if="hi" class="hi">
        <view class="hi-q">{{ ev.ask ? '你问的「' + ev.ask + '」' : 'TA 报名时写的' }}</view>
        <view class="hi-a">{{ hi }}</view>
      </view>
      <!-- 留念票、付款（0.24 起）：签到的时候顺手记 -->
      <view v-if="cur && (ev.kp || regTotal(ev, cur) > 0 || cur.kp || cur.paid)" class="ck-kp">
        <text class="ck-kp-k">{{ cur.kp ? '留念票' : '普通票' }}<text v-if="regTotal(ev, cur) > 0"> · 合计 {{ yuan(regTotal(ev, cur)) }}</text></text>
        <view class="ck-kp-m">
          <text v-if="regTotal(ev, cur) > 0 || cur.paid" :class="['kpm-t', cur.paid && 'on']" @click="mark('paid')">{{ cur.paid ? '已付' : '未付' }}</text>
          <text v-if="cur.kp" :class="['kpm-t', cur.gave && 'on']" @click="mark('gave')">{{ cur.gave ? '已给' : '未给' }}</text>
        </view>
      </view>
    </view>
    <view class="sec"><text class="sec-t">未签到</text></view>
    <view v-for="r in pending" :key="r.memberId" class="card between">
      <text>{{ memberById(r.memberId)?.name }}<text v-if="r.plusOne" class="muted"> +1</text><text v-if="r.kp" class="muted"> · 留念票</text></text>
      <button class="btn small" @click="quick(r)">手动签到</button>
    </view>
    <view v-if="!pending.length" class="muted">全部到齐</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { eventById, memberById, seatsUsed, checkInByCode, checkInReg, isReal, isOwn, answerOf, regTotal, yuan, markReg } from '../../store'
import { pull, net } from '../../store/sync'
const id = ref(''), code = ref(''), msg = ref(''), ok = ref(false), hi = ref('')
// 刚签到（或者已经签过）的这一位：留念票、付款
const curReg = ref(null)
const cur = computed(() => (curReg.value && ev.value ? ev.value.registrations.find((r) => r === curReg.value || (!!r.rid && r.rid === curReg.value.rid)) || null : null))
function mark(f) {
  const r = cur.value
  if (!r) return
  const x = markReg(ev.value, r, f, !r[f])
  if (!x.ok && x.msg) uni.showToast({ title: x.msg, icon: 'none' })
}
onLoad((q) => (id.value = q.id))
// 签到前先看一眼云上的名单：刚刚才报名的人也要签得上
onShow(() => { pull() })
const ev = computed(() => eventById(id.value))
const confirmed = computed(() => ev.value.registrations.filter((r) => r.status === 'confirmed'))
const checked = computed(() => confirmed.value.filter((r) => r.checkedIn).length)
const pending = computed(() => confirmed.value.filter((r) => !r.checkedIn))
// 签上了（或者已经签过）：名字在提示里，报名时的回答放在下面
function shown(x) { msg.value = x.msg; ok.value = x.ok; code.value = ''; hi.value = x.reg ? answerOf(ev.value, x.reg) : ''; curReg.value = x.reg || null }
async function doCheck() {
  const c = code.value
  let r = checkInByCode(ev.value, c)
  // 本机的名单上找不到：可能是刚刚才报的名，马上再取一次云上的名单再找一遍
  if (!r.ok && !r.reg && net.on && isOwn.value) {
    msg.value = '正在找这张票…'; ok.value = false; hi.value = ''
    await pull(true)
    r = checkInByCode(ev.value, c)
  }
  shown(r)
}
const quick = (r) => shown(checkInReg(r, ev.value))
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
.hi { margin-top: 24rpx; padding: 24rpx 0 4rpx; border-top: 1px solid var(--line); }
.hi-q { font-size: 22rpx; color: var(--stone); line-height: 1.6; }
.hi-a { font-family: var(--f-title); font-size: 34rpx; line-height: 1.6; margin-top: 8rpx; color: var(--ink); white-space: pre-wrap; }
.ck-kp { display: flex; justify-content: space-between; align-items: center; margin-top: 24rpx; padding-top: 20rpx; border-top: 1px solid var(--line); }
.ck-kp-k { font-size: 26rpx; color: var(--ink); }
.ck-kp-m { display: flex; gap: 28rpx; }
.kpm-t { font-size: 24rpx; color: var(--stone); border-bottom: 1px solid var(--line); line-height: 1.6; }
.kpm-t.on { color: var(--ink); border-bottom-color: var(--ink); }
</style>
