<template>
  <view class="wrap">
    <view class="card">
      <view class="label">活动名称</view>
      <input class="input" v-model="f.title" :placeholder="'比如：' + tpl.sampleEvents[0].title" />
      <view class="label">日期</view>
      <picker mode="date" :value="f.date" @change="f.date = $event.detail.value"><view class="input">{{ f.date }}</view></picker>
      <view class="label">时间</view>
      <picker mode="time" :value="f.time" @change="f.time = $event.detail.value"><view class="input">{{ f.time }}</view></picker>
      <view class="label">地点</view>
      <input class="input" v-model="f.place" placeholder="店内 / 某个厅" />
      <view class="label">名额（含 +1）</view>
      <input class="input" type="number" v-model="f.capacity" />
      <view class="label">价格（0 = 免费）</view>
      <input class="input" type="digit" v-model="f.price" />
      <view class="label">介绍</view>
      <textarea class="textarea" v-model="f.desc" />
      <view class="between" style="margin-bottom:16rpx"><text>仅限社群成员</text><switch :checked="f.membersOnly" @change="f.membersOnly = $event.detail.value" color="#1f1d1a" /></view>
      <view class="between"><text>允许带 1 位朋友</text><switch :checked="f.allowPlusOne" @change="f.allowPlusOne = $event.detail.value" color="#1f1d1a" /></view>
    </view>
    <view class="muted" style="margin:0 4rpx 20rpx">名额满了会自动进入候补，有人取消按顺序补位。付费活动的微信支付在接入后端时开通。</view>
    <button class="btn" :disabled="!f.title" @click="save">创建活动</button>
  </view>
</template>

<script setup>
import { reactive } from 'vue'
import { tpl, addEvent } from '../../store'
const t = new Date(Date.now() + 7 * 86400000)
const f = reactive({
  title: '', date: t.toISOString().slice(0, 10), time: '19:00', place: '店内', capacity: 20, price: 0, desc: '', membersOnly: false, allowPlusOne: true,
})
function save() {
  const ev = addEvent({ ...f, capacity: Number(f.capacity) || 1, price: Number(f.price) || 0 })
  uni.redirectTo({ url: '/pages/events/detail?id=' + ev.id })
}
</script>
