<template>
  <view class="wrap">
    <view v-if="r" class="banner">按配方「{{ r.title }}」预填好了，改改就能发布。破冰一问：{{ r.icebreaker }}</view>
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
      <view class="label">封面照片（活动页顶上的大图）</view>
      <image v-if="f.cover" class="cover-prev" :src="f.cover" mode="aspectFill" />
      <view class="row" style="gap:36rpx;margin:12rpx 0 28rpx"><text class="link" @click="pick">{{ f.cover ? '换一张' : '选一张照片' }}</text><text v-if="f.cover" class="link" @click="f.cover = ''">去掉</text></view>
      <view class="between" style="margin-bottom:16rpx"><text>仅限社群成员</text><switch :checked="f.membersOnly" @change="f.membersOnly = $event.detail.value" color="#12365a" /></view>
      <view class="between"><text>允许带 1 位朋友</text><switch :checked="f.allowPlusOne" @change="f.allowPlusOne = $event.detail.value" color="#12365a" /></view>
    </view>
    <view class="muted" style="margin:0 4rpx 20rpx">名额满了会自动进入候补，有人取消按顺序补位。付费活动的微信支付在接入后端时开通。</view>
    <button class="btn" :disabled="!f.title" @click="save">创建活动</button>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, tpl, addEvent, recipeById } from '../../store'
import { pickCover } from '../../store/img'
const pick = async () => { const c = await pickCover(); if (c) f.cover = c }
const t = new Date(Date.now() + 7 * 86400000)
const f = reactive({
  title: '', date: t.toISOString().slice(0, 10), time: '19:00', place: '店内', capacity: 20, price: 0, desc: '', cover: '', membersOnly: false, allowPlusOne: true,
})
const r = ref(null)
onLoad((q) => {
  const x = q.recipe && recipeById(q.recipe)
  if (!x) return
  r.value = x
  const nums = (s) => (s.match(/\d+/g) || []).map(Number)
  f.title = x.id === 'walk' ? state.walk.title : x.title
  f.desc = `${x.idea}\n\n流程：\n${x.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n开场一问：${x.icebreaker}`
  f.capacity = Math.max(...nums(x.people), 8)
  f.price = x.cost.includes('元') && !x.cost.startsWith('0') ? nums(x.cost)[0] || 0 : 0
  if (x.id === 'walk') { f.place = '店门口集合'; f.time = '16:00' }
})
function save() {
  const ev = addEvent({ ...f, capacity: Number(f.capacity) || 1, price: Number(f.price) || 0 })
  uni.redirectTo({ url: '/pages/events/detail?id=' + ev.id })
}
</script>

<style>
.cover-prev { width: 100%; height: 300rpx; display: block; margin-top: 12rpx; background: var(--wall); }
</style>
