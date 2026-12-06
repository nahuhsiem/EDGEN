<template>
  <view v-if="bt" class="wrap">
    <view class="card">
      <view class="h2">{{ bt.name }}</view>
      <view class="muted">{{ bt.desc }}</view>
      <view class="gap" />
      <text v-if="bt.membersOnly" class="tag">仅社群成员</text>
      <text class="tag">每段 {{ bt.duration }} 分钟</text>
      <text v-if="bt.approval" class="tag warn">提交后需主理人确认</text>
    </view>

    <view v-if="!bt.enabled" class="banner">这个预约项目暂停了。</view>
    <block v-else-if="state.role === 'guest'">
      <view class="banner">{{ bt.membersOnly ? '这是社群成员专享的预约。' : '' }}加入社群后就能预约，只需要填名字。</view>
      <button class="btn" @click="go('/pages/invite/join?inv=ch_store&bt=' + bt.id)">加入社群并预约</button>
    </block>
    <block v-else-if="isOwner">
      <view class="banner">你现在是主理人视角。到「我的」切换成社群成员即可体验预约。</view>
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
        <view v-for="s in slots" :key="s.time" :class="['slot', time === s.time && 'on', (s.past || s.left < need) && 'off']" @click="pickSlot(s)">
          <view class="slot-t">{{ s.time }}</view>
          <view class="slot-l">{{ s.past ? '已过' : s.left < need ? '已满' : bt.unit === '组' ? '可约' : '余 ' + s.left }}</view>
        </view>
      </view>

      <view class="card">
        <view class="between">
          <text>人数</text>
          <view class="row stepper">
            <text class="st" @click="party > 1 && party--">−</text>
            <text class="st-n">{{ party }}</text>
            <text class="st" @click="party < bt.maxParty && party++">+</text>
          </view>
        </view>
        <view class="label" style="margin-top:20rpx">备注（选填）</view>
        <input class="input" v-model="note" :placeholder="notePh" />
      </view>
      <button class="btn" :disabled="!time" @click="submit">{{ time ? `预约 ${date.slice(5)} ${time}` : '请选择时段' }}</button>
    </block>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, me, isOwner, bookingTypeById, slotsFor, upcomingOpenDates, book } from '../../store'

const id = ref(''), date = ref(''), time = ref(''), party = ref(1), note = ref('')
onLoad((q) => (id.value = q.type))
const bt = computed(() => bookingTypeById(id.value))
const dates = computed(() => upcomingOpenDates(14))
watch(dates, (d) => { if (!date.value && d.length) date.value = d[0] }, { immediate: true })
const slots = computed(() => (bt.value && date.value ? slotsFor(bt.value, date.value) : []))
const need = computed(() => (bt.value?.unit === '组' ? 1 : party.value))
watch(party, () => { const s = slots.value.find((x) => x.time === time.value); if (s && s.left < need.value) time.value = '' })
const notePh = computed(() => ({ restaurant: '忌口、过敏、纪念日', bar: '想坐吧台还是散座', boutique: '想看的品牌或尺码', gallery: '想看的作品或艺术家' }[state.type] || '有什么需要提前准备的'))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = (d) => W[new Date(d + 'T00:00:00').getDay()]
const pick = (d) => { date.value = d; time.value = '' }
const pickSlot = (s) => { if (!s.past && s.left >= need.value) time.value = s.time }
const go = (url) => uni.navigateTo({ url })
function submit() {
  const r = book({ typeId: bt.value.id, date: date.value, time: time.value, party: party.value, memberId: me.value.id, note: note.value })
  uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
  if (r.ok) setTimeout(() => (state.yueTab = 'booking', uni.switchTab({ url: '/pages/yue/index' })), 700)
}
</script>

<style>
.dates { white-space: nowrap; margin-bottom: 20rpx; }
.date { display: inline-block; width: 96rpx; text-align: center; padding: 14rpx 0; margin-right: 12rpx; border-radius: 16rpx; background: #faf7f2; }
.date.on { background: #2b2620; color: #faf7f2; }
.date-w { font-size: 22rpx; }
.date-d { font-size: 34rpx; font-weight: 600; }
.slots { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 24rpx; }
.slot { width: calc((100% - 48rpx) / 4); background: #faf7f2; border-radius: 14rpx; text-align: center; padding: 14rpx 0; }
.slot.on { background: #2b2620; color: #faf7f2; }
.slot.off { opacity: .35; }
.slot-t { font-weight: 600; }
.slot-l { font-size: 20rpx; opacity: .7; }
.stepper { gap: 24rpx; }
.st { width: 56rpx; height: 56rpx; line-height: 52rpx; text-align: center; border-radius: 50%; border: 2rpx solid #e6ded3; font-size: 32rpx; }
.st-n { min-width: 40rpx; text-align: center; font-weight: 600; }
</style>
