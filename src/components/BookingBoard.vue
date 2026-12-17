<template>
  <view class="wrap">
    <!-- 主理人：按日期看预约，处理待确认 -->
    <view v-if="isOwner && isReal && !state.bookingTypes.length" class="card">
      <view class="h2">还没有开放预约</view>
      <view class="muted">加一个预约项目，比如「看展」「包场」「试衣」。客人在你的主页上点「预约到访」，选日子和时段；约好的都会出现在这里。</view>
      <button class="btn" style="margin-top:28rpx" @click="go('/pages/booking/types')">设置预约</button>
    </view>
    <block v-else-if="isOwner">
      <view class="between" style="margin-bottom:16rpx">
        <text class="muted">待确认 {{ pendingAll.length }} 条</text>
        <text class="link" @click="go('/pages/booking/types')">预约设置 ›</text>
      </view>
      <scroll-view scroll-x class="dates">
        <view v-for="d in dates" :key="d.date" :class="['date', day === d.date && 'on', !d.open && 'closed']" @click="day = d.date">
          <view class="date-w">{{ d.w }}</view>
          <view class="date-d">{{ d.date.slice(8) }}</view>
          <view class="date-n">{{ d.open ? (d.n ? d.n + ' 单' : '·') : '休' }}</view>
        </view>
      </scroll-view>

      <view v-if="pendingAll.length || waitingGuest.length" class="card">
        <view class="h2">待确认</view>
        <view v-for="b in pendingAll" :key="b.id" class="bk">
          <view class="between" @click="go('/pages/booking/detail?id=' + b.id)">
            <text>{{ name(b) }} · {{ b.party }} 人</text>
            <text class="muted">{{ b.time === FLEX ? '想约：时间待商量' : b.date.slice(5) + ' ' + b.time }}</text>
          </view>
          <view class="muted" @click="go('/pages/booking/detail?id=' + b.id)">{{ typeName(b) }}<text v-if="b.note"> · {{ b.note }}</text></view>
          <view class="row" style="gap:16rpx;margin-top:12rpx">
            <button v-if="b.time !== FLEX" class="btn small" @click="set(b, 'confirmed')">确认</button>
            <button class="btn small ghost" @click="go('/pages/booking/detail?id=' + b.id)">{{ b.time === FLEX ? '回一个时间' : '改时间' }}</button>
            <button class="btn small ghost" @click="set(b, 'declined')">婉拒</button>
          </view>
        </view>
        <view v-for="b in waitingGuest" :key="b.id" class="bk" @click="go('/pages/booking/detail?id=' + b.id)">
          <view class="between"><text>{{ name(b) }} · {{ b.party }} 人</text><text class="tag warn">等 TA 回复</text></view>
          <view class="muted">你提议改到 {{ b.proposal.date.slice(5) }} {{ b.proposal.time }}</view>
        </view>
      </view>

      <view v-if="!isOpenOn(day)" class="banner">这天不营业</view>
      <view v-for="g in dayGroups" :key="g.time" class="card">
        <view class="between"><text class="h2" style="margin:0">{{ g.time }}</text><text class="muted">{{ g.summary }}</text></view>
        <view v-for="b in g.list" :key="b.id" class="bk">
          <view class="between">
            <view class="row" @click="go('/pages/members/detail?id=' + b.memberId)">
              <view class="avatar" style="width:56rpx;height:56rpx;font-size:24rpx">{{ name(b).slice(0, 1) }}</view>
              <view>
                <view>{{ name(b) }} · {{ b.party }} 人</view>
                <view class="muted">{{ typeName(b) }}<text v-if="b.note"> · {{ b.note }}</text></view>
                <view v-if="remember(b)" class="remember">记得：{{ remember(b) }}</view>
              </view>
            </view>
            <text :class="['tag', S[b.status].cls]">{{ S[b.status].label }}</text>
          </view>
          <view v-if="b.status === 'confirmed' || b.status === 'noshow'" class="row" style="gap:16rpx;margin-top:10rpx">
            <button class="btn small" @click="set(b, 'arrived')">已到店</button>
            <button v-if="b.status === 'confirmed'" class="btn small ghost" @click="set(b, 'noshow')">未到</button>
          </view>
        </view>
      </view>
      <view v-if="isOpenOn(day) && !dayGroups.length" class="muted" style="text-align:center;margin-top:40rpx">这天还没有预约</view>
    </block>

    <!-- 社群成员 / 访客：可预约的项目 + 我的预约 -->
    <block v-else>
      <view class="en visit-k">book a visit</view>
      <view v-for="bt in openTypes" :key="bt.id" class="visit-row" @click="go('/pages/booking/new?type=' + bt.id)">
        <text :class="['ini', !ini(bt.name).script && 'ini-zh']">{{ ini(bt.name).ch }}</text>
        <view style="flex:1;min-width:0">
          <view class="between"><text class="visit-t">{{ bt.name }}</text><text class="visit-book">预约</text></view>
          <view v-if="ini(bt.name).en" class="caps visit-en">{{ ini(bt.name).en }}</view>
          <view class="muted" style="margin-top:6rpx">{{ bt.desc }}</view>
          <view class="visit-meta">{{ [bt.membersOnly && '仅社群成员', bt.approval && '需主理人确认', '每次最多 ' + bt.maxParty + ' 人'].filter(Boolean).join(' · ') }}</view>
        </view>
      </view>
      <view v-if="!openTypes.length" class="muted">暂未开放预约</view>

      <block v-if="me">
        <view class="sec"><text class="sec-t">我的预约</text></view>
        <view v-for="b in mine" :key="b.id" class="card" @click="go('/pages/booking/detail?id=' + b.id)">
          <view class="between"><text style="font-weight:600">{{ typeName(b) }}</text><text :class="['tag', b.refused ? '' : S[b.status].cls]">{{ b.refused ? '没约上' : S[b.status].label }}</text></view>
          <view class="muted">{{ b.time === FLEX ? '时间待主理人回复' : b.date + ' ' + b.time }} · {{ b.party }} 人<text v-if="b.note"> · {{ b.note }}</text></view>
          <view v-if="b.refused" class="remember">{{ refusedText(b.refused) }}</view>
          <view v-else-if="b.status === 'proposed'" class="remember">主理人提议改到 {{ b.proposal.date.slice(5) }} {{ b.proposal.time }}，点开回复</view>
          <view v-else-if="b.ownerMsg" class="remember">主理人：{{ b.ownerMsg }}</view>
          <button v-if="b.status === 'pending' || b.status === 'confirmed'" class="btn small ghost" style="margin-top:14rpx" @click.stop="cancelMine(b)">取消预约</button>
        </view>
        <view v-if="!mine.length" class="muted">还没有预约</view>
      </block>
    </block>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { initialOf } from '../store/initials'
import { state, isOwner, isReal, me, memberById, bookingTypeById, isOpenOn, setBookingStatus, bookingsOf, ymd, refusedText, BOOKING_STATUS as S, FLEX } from '../store'

const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const day = ref(ymd(new Date()))
const active = (b) => b.status !== 'cancelled' && b.status !== 'declined'
const dates = computed(() =>
  Array.from({ length: 14 }, (_, i) => {
    const t = new Date(Date.now() + i * 86400000), date = ymd(t)
    return { date, w: i === 0 ? '今天' : W[t.getDay()], open: isOpenOn(date), n: state.bookings.filter((b) => b.date === date && active(b)).length }
  })
)
const waitingGuest = computed(() => state.bookings.filter((b) => b.status === 'proposed' && b.proposal))
const pendingAll = computed(() => state.bookings.filter((b) => b.status === 'pending').sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1)))
const dayGroups = computed(() => {
  const list = state.bookings.filter((b) => b.date === day.value && active(b) && b.status !== 'pending')
  const times = [...new Set(list.map((b) => b.time))].sort()
  return times.map((time) => {
    const l = list.filter((b) => b.time === time)
    return { time, list: l, summary: `${l.length} 单 · ${l.reduce((s, b) => s + b.party, 0)} 人` }
  })
})
const ini = (n) => initialOf(n)
const openTypes = computed(() => state.bookingTypes.filter((b) => b.enabled))
const mine = computed(() => (me.value ? bookingsOf(me.value.id) : []))
// 「我们记得」：到店前给主理人一句提醒——偏好、第几次来、和谁一起来过
const remember = (b) => {
  const m = memberById(b.memberId); if (!m) return ''
  const pref = Object.values(m.extra || {}).find(Boolean) || m.notes
  const nth = m.visits ? `第 ${m.visits + 1} 次来` : '第一次来，多照顾一下'
  return [pref, nth].filter(Boolean).join(' · ')
}
const name = (b) => memberById(b.memberId)?.name || '已移除'
const typeName = (b) => bookingTypeById(b.typeId)?.name || '已删除的项目'
const go = (url) => uni.navigateTo({ url })
const set = (b, s) => setBookingStatus(b, s)
const cancelMine = (b) => uni.showModal({ title: '取消这个预约？', cancelText: '再想想', confirmText: '取消预约', success: (r) => r.confirm && setBookingStatus(b, 'cancelled') })
</script>

<style>
.remember { font-size: 22rpx; color: #a85a64; margin-top: 4rpx; }
.dates { white-space: nowrap; margin-bottom: 20rpx; }
.date { display: inline-block; width: 96rpx; text-align: center; padding: 14rpx 0; margin-right: 12rpx; border-radius: 0; background: #ffffff; }
.date.on { background: #a85a64; color: #ffffff; }
.date.closed { opacity: .45; }
.date-w { font-size: 22rpx; }
.date-d { font-size: 34rpx; font-weight: 600; }
.date-n { font-size: 20rpx; opacity: .7; }
.bk { padding: 18rpx 0; border-top: 2rpx solid #f4ebe4; }
.bk:first-of-type { border-top: 0; }
.visit-k { font-size: 20rpx; color: var(--stone); margin: 8rpx 0 8rpx; }
.visit-row { display: flex; gap: 20rpx; align-items: flex-start; padding: 32rpx 0; border-top: 1px solid var(--line); }
.visit-row .ini { margin-top: -6rpx; }
.ini-zh { font-family: var(--f-title) !important; font-size: 56rpx !important; color: var(--moon) !important; }
.visit-t { font-family: var(--f-title); font-size: 32rpx; }
.visit-en { margin-top: 4rpx; font-size: 19rpx; color: var(--stone); }
.visit-book { font-size: 22rpx; letter-spacing: 6rpx; color: var(--moon); border-bottom: 2rpx solid var(--moon); padding-bottom: 2rpx; font-weight: 600; flex-shrink: 0; }
.visit-meta { font-size: 21rpx; color: var(--stone); margin-top: 8rpx; letter-spacing: 1rpx; }
</style>
