<template>
  <view class="wrap">
    <view v-if="r" class="banner">按配方「{{ r.title }}」预填好了，改改就能发布。</view>
    <view class="card" :style="r ? '' : 'border-top:0'">
      <view class="label">活动名称</view>
      <input class="input" v-model="f.title" maxlength="30" :placeholder="'比如：' + tpl.sampleEvents[0].title" />
      <view class="label">日期</view>
      <picker mode="date" :value="f.date" :start="today" @change="f.date = $event.detail.value"><view class="input">{{ f.date }} {{ wk }}</view></picker>
      <view class="label">时间</view>
      <picker mode="time" :value="f.time" @change="f.time = $event.detail.value"><view class="input">{{ f.time }}</view></picker>
      <view class="label">地点</view>
      <input class="input" v-model="f.place" maxlength="20" placeholder="店内 / 某个厅 / 店门口集合" />
      <view class="label">名额{{ f.allowPlusOne ? '（含带来的朋友）' : '' }}</view>
      <input class="input" type="number" v-model="f.capacity" />
      <view class="label">价格（0 = 免费）</view>
      <input class="input" type="digit" v-model="f.price" />
      <view class="label">介绍</view>
      <textarea class="textarea" v-model="f.desc" maxlength="300" placeholder="做什么、带什么。写两三句就好。" />
      <view class="label">这场适合谁（可不填）</view>
      <input class="input" v-model="f.suit" maxlength="30" placeholder="一个人来也不尴尬" />
      <view class="label">想问来的人一个问题（可不填）</view>
      <input class="input" v-model="f.ask" maxlength="40" placeholder="最近什么事让你开心？" />
      <view v-if="f.ask.trim()" class="muted ask-n">朋友报名时可以回答，只有你看得到。</view>
      <view class="label">封面照片（活动页顶上的大图）</view>
      <image v-if="f.cover" class="cover-prev" :src="f.cover" mode="aspectFill" />
      <view class="row" style="gap:36rpx;margin:12rpx 0 28rpx"><text class="link" @click="pick">{{ f.cover ? '换一张' : '选一张照片' }}</text><text v-if="f.cover" class="link" @click="dropCover">去掉</text></view>
      <view v-if="!isReal" class="between" style="margin-bottom:16rpx"><text>仅限社群成员</text><switch :checked="f.membersOnly" @change="f.membersOnly = $event.detail.value" color="#12365a" /></view>
      <view class="between"><text>允许带 1 位朋友</text><switch :checked="f.allowPlusOne" @change="f.allowPlusOne = $event.detail.value" color="#12365a" /></view>
    </view>
    <view class="muted" style="margin:0 4rpx 20rpx">{{ isReal ? '名额满了会自动排候补。收费的活动先标价，现场或微信里收；小程序里直接付款要等以后开通。' : '名额满了会自动进入候补，有人取消按顺序补位。付费活动的微信支付在接入后端时开通。' }}</view>
    <button :class="['btn', !f.title.trim() && 'off']" @click="save">{{ old ? '保存' : isReal ? '发布' : '创建活动' }}</button>
    <view v-if="old" class="del"><text class="link" @click="del">删除这场活动</text></view>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { reactive, ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, tpl, isReal, addEvent, updateEvent, removeEvent, eventById, recipeById, ymd, seatsUsed } from '../../store'
import { pickCover } from '../../store/img'
import { setFlash } from '../../store/flash'
import { net } from '../../store/sync'
// 封面只在这一页上动过（选了、去掉了）才跟着保存：没动过就不写，免得把这期间传到云上、换成云上编号的那张又写回旧的
const coverTouched = ref(false)
const pick = async () => { const c = await pickCover(); if (c) { f.cover = c; coverTouched.value = true } }
const dropCover = () => { f.cover = ''; coverTouched.value = true }
const today = ymd(new Date())
const f = reactive({
  title: '', date: ymd(new Date(Date.now() + 7 * 86400000)), time: '19:00', place: '店内', capacity: 20, price: 0, desc: '', cover: '', membersOnly: false, allowPlusOne: true,
  suit: '', ask: '',
})
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = computed(() => (/^\d{4}-\d\d-\d\d$/.test(f.date) ? W[new Date(f.date + 'T00:00:00').getDay()] : ''))
const r = ref(null), old = ref(null)
onLoad((q) => {
  // 编辑已有的活动
  const e = q.id && eventById(q.id)
  if (e) {
    old.value = e
    Object.keys(f).forEach((k) => { if (e[k] != null) f[k] = e[k] })
    uni.setNavigationBarTitle({ title: '编辑活动' })
    return
  }
  const x = q.recipe && recipeById(q.recipe)
  if (!x) return
  r.value = x
  const nums = (s) => (s.match(/\d+/g) || []).map(Number)
  f.title = x.id === 'walk' && state.walk.title ? state.walk.title : x.title
  f.desc = `${x.idea}\n\n流程：\n${x.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
  // 配方的破冰一问，预填成「想问来的人一个问题」（不再写进介绍里，免得重复）
  f.ask = x.icebreaker || ''
  f.capacity = Math.max(...nums(x.people), 8)
  f.price = x.cost.includes('元') && !x.cost.startsWith('0') ? nums(x.cost)[0] || 0 : 0
  if (x.id === 'walk') { f.place = '店门口集合'; f.time = '16:00' }
})
function save() {
  if (!f.title.trim()) return uni.showToast({ title: '先写个活动名称', icon: 'none' })
  const data = { ...f, title: f.title.trim(), place: f.place.trim() || '店内', capacity: Math.max(1, Math.round(Number(f.capacity)) || 1), price: Math.max(0, Number(f.price) || 0),
    suit: f.suit.trim(), ask: f.ask.trim() }
  if (old.value) {
    if (!coverTouched.value) delete data.cover
    // 名额不能改得比已经确认的人数还少
    const used = seatsUsed(old.value)
    if (data.capacity < used) return uni.showToast({ title: `已经有 ${used} 位确认了，名额不能更少`, icon: 'none' })
    updateEvent(old.value, data)
    setFlash(!isReal.value ? '改好了' : net.on ? '改好了。朋友再打开这场活动，看到的就是新的' : '改好了。时间地点变了的话，再转发一次，朋友那边才会更新')
    return goBack()
  }
  const ev = addEvent(data)
  if (isReal.value) setFlash('发布了。现在把它转发给朋友和熟客')
  uni.redirectTo({ url: '/pages/events/detail?id=' + ev.id })
}
function del() {
  const n = old.value.registrations.length
  uni.showModal({
    title: '删除这场活动？', content: n ? `已经有 ${n} 人报名，删除后名单也会一起删掉。${net.on && isReal.value ? '他们的票会显示「活动取消了」，最好再亲口说一声。' : '记得告诉他们。'}` : '删除后找不回来。', confirmText: '删除', confirmColor: '#b4472e',
    success: (res) => {
      if (!res.confirm) return
      removeEvent(old.value.id); setFlash('删掉了')
      // 平常是「列表 → 活动 → 编辑」，退两步回列表；从卡片直接进来的，前面没有列表，就去活动那一栏
      if (getCurrentPages().length > 2) uni.navigateBack({ delta: 2 })
      else uni.switchTab({ url: '/pages/yue/index' })
    },
  })
}
</script>

<style>
.cover-prev { width: 100%; height: 300rpx; display: block; margin-top: 12rpx; background: var(--wall); }
.del { text-align: center; margin-top: 44rpx; }
.ask-n { margin-top: 8rpx; }
</style>
