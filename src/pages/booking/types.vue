<template>
  <view class="wrap">
    <view class="sec" style="margin-top:0"><text class="sec-t">预约方式</text></view>
    <view class="card">
      <view class="between"><view><view style="font-weight:600">预约制</view><view class="muted">打开后，主页会写明「预约制」，客人需要先预约再到店</view></view><switch :checked="state.space.appointmentOnly" @change="state.space.appointmentOnly = $event.detail.value" color="#2b2620" /></view>
      <view class="label" style="margin-top:20rpx">预约须知（客人预约时会看到）</view>
      <textarea class="textarea" style="height:180rpx" v-model="state.space.bookingNote" placeholder="比如：迟到 15 分钟时段顺延；忌口请写在备注" />
      <view class="label">地址（导航用）</view>
      <input class="input" v-model="state.space.address" placeholder="比如：海曙区月湖西岸 12 号" />
    </view>

    <view class="sec"><text class="sec-t">营业日</text></view>
    <view class="days">
      <text v-for="(w, i) in W" :key="i" :class="['day', state.openDays.includes(i) && 'on']" @click="toggleDay(i)">{{ w }}</text>
    </view>

    <view class="sec"><text class="sec-t">预约项目</text></view>
    <view v-for="bt in state.bookingTypes" :key="bt.id" class="card">
      <view class="between">
        <input class="name-in" v-model="bt.name" />
        <switch :checked="bt.enabled" @change="bt.enabled = $event.detail.value" color="#2b2620" />
      </view>
      <input class="muted desc-in" v-model="bt.desc" placeholder="一句话介绍" />
      <view class="grid">
        <view><view class="label">每个时段容量</view><input class="input" type="number" :value="bt.capacity" @input="bt.capacity = Math.max(1, Number($event.detail.value) || 1)" /></view>
        <view><view class="label">单位</view>
          <view class="seg" style="margin:0"><view v-for="u in ['人', '组']" :key="u" :class="['seg-i', bt.unit === u && 'on']" @click="bt.unit = u">按{{ u }}</view></view>
        </view>
        <view><view class="label">每次最多人数</view><input class="input" type="number" :value="bt.maxParty" @input="bt.maxParty = Math.max(1, Number($event.detail.value) || 1)" /></view>
        <view><view class="label">时长（分钟）</view><input class="input" type="number" :value="bt.duration" @input="bt.duration = Number($event.detail.value) || 60" /></view>
        <view><view class="label">至少提前几小时</view><input class="input" type="number" :value="bt.advanceHours" @input="bt.advanceHours = Math.max(0, Number($event.detail.value) || 0)" /></view>
        <view><view class="label">最多提前几天</view><input class="input" type="number" :value="bt.horizonDays" @input="bt.horizonDays = Math.min(60, Math.max(1, Number($event.detail.value) || 14))" /></view>
      </view>
      <view class="label">时段（用逗号分开）</view>
      <input class="input" :value="bt.slots.join(', ')" @blur="setSlots(bt, $event.detail.value)" />
      <view class="between line"><text>仅限社群成员</text><switch :checked="bt.membersOnly" @change="bt.membersOnly = $event.detail.value" color="#2b2620" /></view>
      <view class="between line"><text>需要我确认</text><switch :checked="bt.approval" @change="bt.approval = $event.detail.value" color="#2b2620" /></view>
    </view>
    <button class="btn ghost" @click="add">新增预约项目</button>
  </view>
</template>

<script setup>
import { state, addBookingType } from '../../store'
const W = ['日', '一', '二', '三', '四', '五', '六']
function toggleDay(i) {
  const k = state.openDays.indexOf(i)
  if (k >= 0) { if (state.openDays.length > 1) state.openDays.splice(k, 1) } else state.openDays.push(i)
}
function setSlots(bt, v) {
  const list = String(v).split(/[,，、\s]+/).map((s) => s.trim()).filter((s) => /^\d{1,2}:\d{2}$/.test(s)).map((s) => s.padStart(5, '0'))
  if (list.length) bt.slots = [...new Set(list)].sort()
  else uni.showToast({ title: '时段格式如 10:00, 14:30', icon: 'none' })
}
const add = () => addBookingType({ name: '新的预约项目', desc: '', duration: 60, slots: ['14:00', '16:00'], capacity: 4, unit: '人', maxParty: 2, membersOnly: false, approval: false })
</script>

<style>
.days { display: flex; gap: 12rpx; }
.day { flex: 1; text-align: center; padding: 16rpx 0; border: 1px solid #e6ded3; border-radius: 999rpx; color: #9a8f83; }
.day.on { background: #2b2620; color: #faf7f2; border-color: #2b2620; }
.name-in { font-size: 32rpx; font-weight: 600; flex: 1; height: 56rpx; }
.desc-in { height: 48rpx; margin-bottom: 16rpx; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24rpx; }
.line { padding: 14rpx 0; border-top: 1px solid #f1ebe2; }
</style>
