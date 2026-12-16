<template>
  <view class="wrap">
    <view v-if="isReal" class="muted" style="margin-bottom:24rpx">客人在你的主页上点「预约到访」，选项目、日子和时段。需要你确认的，在「邀约 · 预约」里确认或婉拒。这里改的都会自动保存。</view>
    <view class="sec" style="margin-top:0"><text class="sec-t">预约方式</text></view>
    <view class="card">
      <view class="between"><view><view style="font-weight:600">预约制</view><view class="muted">打开后，主页会写明「预约制」，客人需要先预约再到店</view></view><switch :checked="state.space.appointmentOnly" @change="state.space.appointmentOnly = $event.detail.value" color="#12365a" /></view>
      <view class="label" style="margin-top:20rpx">预约须知（客人预约时会看到）</view>
      <textarea class="textarea" style="height:180rpx" v-model="state.space.bookingNote" placeholder="比如：迟到 15 分钟时段顺延；忌口请写在备注" />
      <view class="label">{{ isReal ? '地址（客人能复制到地图里）' : '地址（导航用）' }}</view>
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
        <switch :checked="bt.enabled" @change="bt.enabled = $event.detail.value" color="#12365a" />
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
      <view v-if="!isReal" class="between line"><text>仅限社群成员</text><switch :checked="bt.membersOnly" @change="bt.membersOnly = $event.detail.value" color="#12365a" /></view>
      <view class="between line"><text>需要我确认</text><switch :checked="bt.approval" @change="bt.approval = $event.detail.value" color="#12365a" /></view>
    </view>
    <button class="btn ghost" @click="add">新增预约项目</button>
  </view>
</template>

<script setup>
import { watch } from 'vue'
import { state, isReal, addBookingType, touchSpace } from '../../store'
// 自己的空间：这一页上改的东西（项目、时段、营业日、预约须知……）随手发到云上，朋友那边才约得到
watch(() => [state.bookingTypes, state.openDays, state.space.appointmentOnly, state.space.bookingNote, state.space.address], () => touchSpace(), { deep: true })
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
// 真实空间里新加的项目默认要主理人确认（小空间先看一眼再答应更稳妥）
const add = () => addBookingType(isReal.value
  ? { name: '到访预约', desc: '', duration: 60, slots: ['11:00', '14:00', '16:00'], capacity: 4, unit: '人', maxParty: 4, membersOnly: false, approval: true, advanceHours: 2, horizonDays: 14 }
  : { name: '新的预约项目', desc: '', duration: 60, slots: ['14:00', '16:00'], capacity: 4, unit: '人', maxParty: 2, membersOnly: false, approval: false })
</script>

<style>
.days { display: flex; gap: 12rpx; }
.day { flex: 1; text-align: center; padding: 16rpx 0; border: 1px solid #e3e3e3; border-radius: 0; color: #777777; }
.day.on { background: #12365a; color: #ffffff; border-color: #12365a; }
.name-in { font-size: 32rpx; font-weight: 600; flex: 1; height: 56rpx; }
.desc-in { height: 48rpx; margin-bottom: 16rpx; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24rpx; }
.line { padding: 14rpx 0; border-top: 1px solid #f5f5f5; }
</style>
