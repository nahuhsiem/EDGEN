<template>
  <view v-if="bt" class="wrap">
    <view class="card">
      <view class="h2">{{ bt.name }}</view>
      <view class="muted">{{ bt.desc }}</view>
      <view class="gap" />
      <text v-if="bt.membersOnly && !isReal" class="tag">仅社群成员</text>
      <text class="tag">每段 {{ bt.duration }} 分钟</text>
      <text v-if="bt.approval" class="tag warn">提交后需主理人确认</text>
      <text v-if="bt.advanceHours" class="tag">至少提前 {{ bt.advanceHours }} 小时</text>
    </view>
    <view v-if="state.space.bookingNote" class="notice">
      <view class="en notice-k">{{ state.space.appointmentOnly ? 'BY APPOINTMENT' : '' }}<text class="zh">{{ state.space.appointmentOnly ? ' · 预约制' : '预约须知' }}</text></view>
      <view class="body">{{ state.space.bookingNote }}</view>
    </view>

    <view v-if="!bt.enabled" class="banner">这个预约项目暂停了。</view>
    <block v-else-if="isOwner">
      <view class="banner">{{ isReal ? '这是客人预约的页面。想看客人看到的样子，回主页点「朋友看到的样子」。' : '你现在是主理人视角。到「我的」切换成社群成员即可体验预约。' }}</view>
    </block>
    <block v-else>
      <view class="label" style="margin-left:4rpx">选择日期</view>
      <scroll-view scroll-x class="dates">
        <view v-for="d in dates" :key="d" :class="['date', date === d && 'on']" @click="pick(d)">
          <view class="date-w">{{ wk(d) }}</view>
          <view class="date-d">{{ d.slice(8) }}</view>
        </view>
      </scroll-view>

      <view class="label" style="margin-left:4rpx">选择时段</view>
      <view class="slots">
        <view v-for="s in slots" :key="s.time" :class="['slot', time === s.time && 'on', (s.past || s.soon || s.left < need || mineAt(s.time)) && 'off']" @click="pickSlot(s)">
          <view class="slot-t">{{ s.time }}</view>
          <view class="slot-l">{{ mineAt(s.time) ? '你已约' : s.past ? '已过' : s.soon ? '太近了' : s.left < need ? '已满' : bt.unit === '组' ? '可约' : '余 ' + s.left }}</view>
        </view>
        <view :class="['slot', 'flex', time === FLEX && 'on']" @click="time = FLEX">
          <view class="slot-t">都不合适</view>
          <view class="slot-l">和主理人商量</view>
        </view>
      </view>
      <view v-if="time === FLEX" class="banner">写下你方便的日子和时间，主理人会回你一个时间。</view>

      <view class="card">
        <view class="between">
          <text>人数</text>
          <view class="row stepper">
            <text class="st" @click="party > 1 && party--">−</text>
            <text class="st-n">{{ party }}</text>
            <text class="st" @click="party < bt.maxParty && party++">+</text>
          </view>
        </view>
        <view class="label" style="margin-top:20rpx">{{ time === FLEX ? '你方便的时间（必填）' : '备注（选填）' }}</view>
        <input class="input" v-model="note" :placeholder="time === FLEX ? '比如：周末下午都可以' : notePh" />
      </view>
      <view v-if="isRemote" class="card">
        <view class="label">怎么称呼你</view>
        <input class="input" v-model="rName" placeholder="名字" />
        <view class="muted">主理人的预约名单上会写这个名字。</view>
      </view>
      <view v-else-if="state.role === 'guest'" class="card">
        <view class="label">怎么称呼你</view>
        <input class="input" v-model="gName" placeholder="名字" />
        <view class="label">手机号（只有主理人能看到）</view>
        <input class="input" type="number" v-model="gPhone" placeholder="方便主理人联系你" />
        <view class="muted">提交预约即加入{{ short }}的社群，之后的预约和活动都在这里。正式版用微信一键授权，不用手填。</view>
      </view>
      <button class="btn" :disabled="!canSubmit || busy" @click="submit">{{ busy ? '正在发给主理人…' : btnText }}</button>
      <view class="muted" style="text-align:center;margin-top:16rpx">{{ footNote }}</view>
    </block>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { state, me, isOwner, isReal, isRemote, bookingTypeById, slotsFor, upcomingOpenDates, book, bookAsGuest, bookReal, dropBooking, refusedText, FLEX } from '../../store'
import { net, settle, pull } from '../../store/sync'

const id = ref(''), date = ref(''), time = ref(''), party = ref(1), note = ref(''), gName = ref(''), gPhone = ref('')
const rName = ref(''), busy = ref(false)
onLoad((q) => { id.value = q.type; rName.value = (me.value && me.value.name) || state.g.profile.name || '' })
// 朋友转来的空间：别人约了多少在云上，打开这一页时取一次最新的
onShow(() => { pull() })
const bt = computed(() => bookingTypeById(id.value))
const dates = computed(() => upcomingOpenDates(bt.value?.horizonDays || 14))
const short = computed(() => state.space.name.replace(/（.*）/, ''))
const canSubmit = computed(() => time.value && (time.value !== FLEX || note.value.trim()) && (isRemote.value ? !!rName.value.trim() : state.role !== 'guest' || !!gName.value.trim()))
// 真实空间没有消息提醒：只说打开小程序就看得到
const footNote = computed(() => (isReal.value
  ? (bt.value.approval || time.value === FLEX ? '主理人回复后，打开小程序就能看到' : '约好以后，在「邀约 · 预约」里看得到')
  : (bt.value.approval || time.value === FLEX ? '主理人回复后会通知你' : '预约成功后，前一天会提醒你')))
const btnText = computed(() => !time.value ? '请选择时段' : time.value === FLEX ? '请主理人回个时间' : `预约 ${date.value.slice(5)} ${time.value}`)
// 默认选第一个「还约得上」的日子：晚上打开时今天的时段都过了，不该让人先看到一排「已过」
const hasRoom = (d) => !!bt.value && slotsFor(bt.value, d).some((s) => !s.past && !s.soon && s.left >= 1)
watch([bt, dates], ([b, d]) => { if (b && !date.value && d.length) date.value = d.find(hasRoom) || d[0] }, { immediate: true })
const slots = computed(() => (bt.value && date.value ? slotsFor(bt.value, date.value) : []))
const need = computed(() => (bt.value?.unit === '组' ? 1 : party.value))
watch(party, () => { const s = slots.value.find((x) => x.time === time.value); if (s && s.left < need.value) time.value = '' })
const notePh = computed(() => ({ restaurant: '忌口、过敏、纪念日', bar: '想坐吧台还是散座', boutique: '想看的品牌或尺码', gallery: '想看的作品或艺术家' }[state.type] || '有什么需要提前准备的'))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const pick = (d) => { date.value = d; time.value = '' }
const mineAt = (t) => me.value && state.bookings.some((b) => b.memberId === me.value.id && b.date === date.value && b.time === t && ['pending', 'confirmed', 'proposed'].includes(b.status))
const pickSlot = (s) => { if (!s.past && !s.soon && s.left >= need.value && !mineAt(s.time)) time.value = s.time }
const go = (url) => uni.navigateTo({ url })
async function submit() {
  if (busy.value) return
  const data = { typeId: bt.value.id, date: date.value, time: time.value, party: party.value, note: note.value }
  const r = isRemote.value ? bookReal(data, rName.value) : state.role === 'guest' ? bookAsGuest({ ...data, name: gName.value, phone: gPhone.value }) : book({ ...data, memberId: me.value.id })
  if (!r.ok) return uni.showToast({ title: r.msg, icon: 'none' })
  const kid = r.booking.id
  const done = (title, ok) => { uni.showToast({ title, icon: ok ? 'success' : 'none' }); setTimeout(() => uni.redirectTo({ url: '/pages/booking/detail?id=' + kid }), 700) }
  // 朋友转来的空间、连着云：等云端回话，才知道约没约上（等不到就先记在手机上，后面自动再发）
  if (!isRemote.value || !net.on || state.preview) return done(r.msg, r.booking.status !== 'pending')
  busy.value = true
  await settle(6000)
  busy.value = false
  const b = state.bookings.find((x) => x.id === kid)
  if (!b) return
  if (b.refused) {
    // 没约上（比如这个时段刚被别人约满）：留在这一页，换个时间再约
    uni.showToast({ title: refusedText(b.refused), icon: 'none', duration: 2600 })
    dropBooking(kid)
    time.value = ''
    return
  }
  if (b.cloud !== 1) return done('先记在手机上，联网后自动发出', false)
  done(b.status === 'pending' ? '已提交，等主理人回复' : '预约成功', b.status !== 'pending')
}
</script>

<style>
.notice { border: 1px solid #eadfd8; padding: 24rpx 28rpx; margin: 8rpx 0 32rpx; }
.notice-k { font-size: 20rpx; letter-spacing: 4rpx; color: #a85a64; margin-bottom: 8rpx; }
.slot.flex { background: transparent; border: 1px dashed #b8a998; }
.slot.flex.on { background: #a85a64; border-color: #a85a64; }
.dates { white-space: nowrap; margin-bottom: 20rpx; }
.date { display: inline-block; width: 96rpx; text-align: center; padding: 14rpx 0; margin-right: 12rpx; border-radius: 0; background: #ffffff; }
.date.on { background: #a85a64; color: #ffffff; }
.date-w { font-size: 22rpx; }
.date-d { font-size: 34rpx; font-weight: 600; }
.slots { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 24rpx; }
.slot { width: calc((100% - 48rpx) / 4); background: #ffffff; border-radius: 0; text-align: center; padding: 14rpx 0; }
.slot.on { background: #a85a64; color: #ffffff; }
.slot.off { opacity: .35; }
.slot-t { font-weight: 600; }
.slot-l { font-size: 20rpx; opacity: .7; }
.stepper { gap: 24rpx; }
.st { width: 56rpx; height: 56rpx; line-height: 52rpx; text-align: center; border-radius: 50%; border: 2rpx solid #eadfd8; font-size: 32rpx; }
.st-n { min-width: 40rpx; text-align: center; font-weight: 600; }
</style>
