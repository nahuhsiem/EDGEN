<template>
  <view v-if="b && canSee" class="wrap">
    <view class="en kicker">{{ state.space.appointmentOnly ? 'BY APPOINTMENT' : 'BOOKING' }}</view>
    <view class="h1">{{ headline }}</view>
    <view class="muted" style="margin-top:8rpx">{{ sub }}</view>
    <view v-if="b.refused" class="banner" style="margin-top:24rpx">没有约上：{{ refusedText(b.refused) }}。可以换个时间再约。</view>

    <view class="when">
      <view class="when-d en">{{ b.time === FLEX ? '—' : b.date.slice(5).replace('-', '.') }}</view>
      <view>
        <view class="when-t en zh-mix">{{ b.time === FLEX ? '时间待定' : wk(b.date) + ' ' + b.time }}</view>
        <view class="muted">{{ typeName }} · {{ b.party }} 人</view>
      </view>
    </view>

    <view v-if="b.status === 'proposed' && b.proposal" class="propose">
      <view class="en zh-mix prop-k"><text class="zh">主理人提议</text></view>
      <view class="prop-t disp">改到 {{ b.proposal.date.slice(5) }} {{ wk(b.proposal.date) }} {{ b.proposal.time }}</view>
      <view v-if="b.ownerMsg" class="prop-m">“{{ b.ownerMsg }}”</view>
      <view v-if="!isOwner" class="row" style="gap:20rpx;margin-top:24rpx">
        <button class="btn moonbtn" style="flex:1" @click="accept">好的，就这个时间</button>
        <button class="btn ghost light" style="flex:1" @click="cancelIt">那就不约了</button>
      </view>
      <view v-else class="muted" style="color:#b5aa9c;margin-top:12rpx">等{{ who }}回复</view>
    </view>
    <view v-else-if="b.ownerMsg" class="card">
      <view class="label">主理人说</view>
      <view class="body serif">“{{ b.ownerMsg }}”</view>
    </view>

    <view v-if="b.note" class="card"><view class="label">{{ b.time === FLEX ? '方便的时间' : '备注' }}</view><view class="body">{{ b.note }}</view></view>

    <!-- 主理人操作 -->
    <block v-if="isOwner">
      <view class="card">
        <view class="row" style="gap:20rpx" @click="openM">
          <view class="avatar">{{ who.slice(0, 1) }}</view>
          <view style="flex:1"><view style="font-weight:600">{{ who }}</view><view class="muted">{{ memo }}</view></view>
          <text class="link">档案</text>
        </view>
      </view>
      <block v-if="['pending', 'confirmed', 'proposed'].includes(b.status)">
        <view class="card">
          <view class="label">给 TA 留句话（选填，会一起发出）</view>
          <input class="input" v-model="msg" :placeholder="b.status === 'pending' ? '比如：给你留了靠窗的位置' : '比如：那天上午有布展'" />
        </view>
        <view v-if="mode === 'propose'" class="card">
          <view class="label">改到哪天</view>
          <scroll-view scroll-x class="dates">
            <view v-for="d in dates" :key="d" :class="['date', pd === d && 'on']" @click="pd = d; pt = ''"><view class="date-w">{{ wk(d) }}</view><view class="date-d en">{{ d.slice(8) }}</view></view>
          </scroll-view>
          <view class="label">几点</view>
          <view><text v-for="s in pSlots" :key="s.time" :class="['tag', pt === s.time && 'on']" :style="s.past || s.left < 1 ? 'opacity:.35' : ''" @click="!s.past && s.left >= 1 && (pt = s.time)">{{ s.time }}</text></view>
          <button class="btn" style="margin-top:20rpx" :disabled="!pt" @click="propose">发给 TA：改到 {{ pd.slice(5) }} {{ pt }}</button>
        </view>
        <view class="row" style="gap:16rpx;flex-wrap:wrap">
          <button v-if="b.status === 'pending' && b.time !== FLEX" class="btn" style="flex:1" @click="act('confirmed')">确认</button>
          <button class="btn ghost" style="flex:1" @click="mode = mode === 'propose' ? '' : 'propose'">{{ b.time === FLEX ? '回一个时间' : '提议改时间' }}</button>
          <button v-if="b.status === 'pending'" class="btn ghost" style="flex:1" @click="act('declined')">婉拒</button>
        </view>
        <view v-if="b.status === 'confirmed'" class="row" style="gap:16rpx;margin-top:16rpx">
          <button class="btn" style="flex:1" @click="act('arrived')">已到店</button>
          <button class="btn ghost" style="flex:1" @click="act('noshow')">未到</button>
        </view>
      </block>
    </block>

    <!-- 客人 -->
    <block v-else>
      <view class="card">
        <view class="label">地址</view>
        <view class="between"><text>{{ state.space.name.replace(/（.*）/, '') }} · {{ state.space.address || state.space.district }}</text><text class="link" @click="isReal ? copyAddr() : nav()">{{ isReal ? '复制' : '导航' }}</text></view>
      </view>
      <view v-if="state.space.bookingNote" class="card"><view class="label">预约须知</view><view class="body muted">{{ state.space.bookingNote }}</view></view>
      <button v-if="['pending', 'confirmed'].includes(b.status)" class="btn ghost" @click="cancelIt">取消预约</button>
      <view class="muted" style="text-align:center;margin-top:16rpx">{{ b.status === 'confirmed' ? (isReal ? '临时有事请取消，把时间留给别人。' : '到店前一天会提醒你。临时有事请取消，把时间留给别人。') : '' }}</view>
    </block>
  </view>
  <view v-else class="wrap"><view class="banner">找不到这个预约。</view></view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { state, isOwner, isReal, me, memberById, bookingById, bookingTypeById, setBookingStatus, proposeTime, acceptProposal, slotsFor, upcomingOpenDates, refusedText, BOOKING_STATUS as S, FLEX } from '../../store'
import { pull } from '../../store/sync'
const id = ref(''), msg = ref(''), mode = ref(''), pd = ref(''), pt = ref('')
onLoad((q) => (id.value = q.id))
// 真实空间：主理人确认了没有、客人取消了没有，打开时看一眼云上
onShow(() => { pull() })
// 真实空间没有地图上的坐标：给地址，让人复制到地图里
const copyAddr = () => uni.setClipboardData({ data: `${state.space.name} ${state.space.address || state.space.district}`, fail: () => uni.showToast({ title: '没复制成', icon: 'none' }) })
const b = computed(() => bookingById(id.value))
const canSee = computed(() => isOwner.value || (me.value && b.value.memberId === me.value.id))
const bt = computed(() => (b.value ? bookingTypeById(b.value.typeId) : undefined))
const typeName = computed(() => bt.value?.name || '预约')
const who = computed(() => memberById(b.value.memberId)?.name || '客人')
const memo = computed(() => { const m = memberById(b.value.memberId); if (!m) return ''; const p = Object.values(m.extra || {}).find(Boolean) || m.notes; return [p, m.visits ? `来过 ${m.visits} 次` : '第一次来'].filter(Boolean).join(' · ') })
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
// 主理人和客人看同一个预约，说法不一样
const headline = computed(() => {
  const flex = b.value.time === FLEX
  return (isOwner.value
    ? { pending: flex ? '等你回个时间' : '等你确认', confirmed: '已确认', proposed: '你提议了新的时间', arrived: '已到店', noshow: '这次没来', declined: '已婉拒', cancelled: '已取消' }
    : { pending: flex ? '等主理人回个时间' : '等主理人确认', confirmed: '约好了，到时见', proposed: '主理人想换个时间', arrived: '已到店', noshow: '这次没来', declined: '这次没约上', cancelled: '已取消' })[b.value.status]
})
const sub = computed(() => (isOwner.value ? `${who.value} 的预约 · ${S[b.value.status].label}` : state.space.name.replace(/（.*）/, '')))
const dates = computed(() => upcomingOpenDates(bt.value?.horizonDays || 14))
const pSlots = computed(() => (bt.value && pd.value ? slotsFor(bt.value, pd.value) : []))
const toast = (t) => uni.showToast({ title: t, icon: 'none' })
function act(s) { if (setBookingStatus(b.value, s, msg.value)) { toast(S[s].label); msg.value = '' } }
function propose() { if (proposeTime(b.value, pd.value, pt.value, msg.value)) { mode.value = ''; msg.value = ''; toast('已发给' + who.value) } }
function accept() { if (acceptProposal(b.value)) toast('约好了') }
const cancelIt = () => uni.showModal({ title: '取消这个预约？', cancelText: '再想想', confirmText: '取消预约', success: (r) => r.confirm && setBookingStatus(b.value, 'cancelled') })
const openM = () => uni.navigateTo({ url: '/pages/members/detail?id=' + b.value.memberId })
function nav() {
  // #ifdef MP-WEIXIN
  uni.openLocation({ latitude: 29.868, longitude: 121.54, name: state.space.name, address: state.space.address || state.space.district })
  // #endif
  // #ifndef MP-WEIXIN
  toast('小程序里会打开地图导航')
  // #endif
}
// 默认停在第一个还有空位的日子：傍晚打开时今天的时段都过了，不能让主理人对着一排灰的
const roomOn = (d) => !!bt.value && slotsFor(bt.value, d).some((x) => !x.past && x.left >= 1)
watch([bt, dates], ([t, d]) => { if (t && !pd.value && d.length) pd.value = d.find(roomOn) || d[0] }, { immediate: true })
</script>

<style>
.kicker { font-size: 20rpx; letter-spacing: 6rpx; color: #a85a64; margin-top: 24rpx; }
.when { display: flex; align-items: center; gap: 32rpx; border-top: 1px solid #e3e3e3; border-bottom: 1px solid #e3e3e3; padding: 32rpx 0; margin: 32rpx 0; }
.when-d { font-size: 88rpx; font-weight: 200; line-height: 1; }
.when-t { font-size: 32rpx; }
.propose { background: #4a3b3d; color: #ffffff; margin: 0 -40rpx 32rpx; padding: 40rpx; }
.prop-k { font-size: 20rpx; letter-spacing: 6rpx; color: #e9c98e; }
.prop-t { font-size: 40rpx; margin: 12rpx 0; }
.prop-m { color: #e3e3e3; font-size: 26rpx; }
.moonbtn { background: #e9c98e; border-color: #e9c98e; color: #4a3b3d; }
.btn.ghost.light { color: #ffffff; border-color: #8a7f73; }
.dates { white-space: nowrap; margin-bottom: 12rpx; }
.date { display: inline-block; width: 96rpx; text-align: center; padding: 14rpx 0; margin-right: 12rpx; border-radius: 0; background: #f5f5f5; }
.date.on { background: #a85a64; color: #ffffff; }
.date-w { font-size: 22rpx; }
.date-d { font-size: 34rpx; }
</style>
