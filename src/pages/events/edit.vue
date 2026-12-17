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
    <!-- 破冰卡（0.24 起）：活动当天，来的人在票上打开，抽卡互相问 -->
    <view class="card ice-set">
      <view class="between"><text>活动当天放一副破冰卡</text><switch :checked="f.iceOn" @change="f.iceOn = $event.detail.value" color="#12365a" /></view>
      <block v-if="f.iceOn">
        <view class="muted ice-n">来的人在票上打开，每人抽一张，问身边还不熟的人。</view>
        <view class="label">最深玩到哪一轮</view>
        <view class="ice-deep"><text v-for="(x, i) in ROUNDS" :key="x.key" :class="['tag', f.iceDeep === i + 1 && 'on']" @click="f.iceDeep = i + 1">{{ x.name }} · {{ x.note }}</text></view>
        <view class="label">自己写几张（可不填，最多 {{ OWN_MAX }} 张，大家会先抽到）</view>
        <view v-for="(c, i) in f.iceOwn" :key="'o' + i" class="row ice-own-r">
          <input class="input ice-own-in" v-model="f.iceOwn[i]" :maxlength="OWN_LEN" placeholder="想让大家互相问的一句" />
          <text class="link" @click="f.iceOwn.splice(i, 1)">去掉</text>
        </view>
        <text v-if="f.iceOwn.length < OWN_MAX" class="link" @click="f.iceOwn.push('')">{{ f.iceOwn.length ? '再写一张' : '写一张' }}</text>
        <view v-if="old && old.iceOff" class="muted ice-off">上次有 {{ old.iceOff }} 张没通过微信的内容检查，没有放进去。</view>
      </block>
    </view>
    <!-- 留念票（0.24 起）：普通票之外的另一种票，主理人定价钱、含什么、一共几张 -->
    <view class="card kp-set">
      <view class="between"><text>另外提供留念票</text><switch :checked="f.kpOn" @change="f.kpOn = $event.detail.value" color="#12365a" /></view>
      <block v-if="f.kpOn">
        <view class="muted kp-n">普通票照旧。朋友报名时选一种；一次报名最多一张留念票，带来的朋友按普通票。</view>
        <view class="label">留念票的价格</view>
        <input class="input" type="digit" v-model="f.kpPrice" />
        <view class="label">含什么（60 字以内）</view>
        <input class="input" v-model="f.kpWhat" maxlength="60" placeholder="比如：一张手写的票根，和一样带走的小东西" />
        <view class="label">一共几张</view>
        <input class="input" type="number" v-model="f.kpN" />
        <view v-if="kpHeldNow" class="muted kp-n">已经有 {{ kpHeldNow }} 位选了。张数不能少于 {{ kpHeldNow }}，也不能关掉。</view>
      </block>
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
import { state, tpl, isReal, addEvent, updateEvent, removeEvent, eventById, recipeById, ymd, seatsUsed, kpHeld } from '../../store'
import { pickCover } from '../../store/img'
import { setFlash } from '../../store/flash'
import { net } from '../../store/sync'
import { ROUNDS, OWN_MAX, OWN_LEN, iceOf } from '../../store/icebreak'
import { hostKeep } from '../../store/keep'
// 封面只在这一页上动过（选了、去掉了）才跟着保存：没动过就不写，免得把这期间传到云上、换成云上编号的那张又写回旧的
const coverTouched = ref(false)
const pick = async () => { const c = await pickCover(); if (c) { f.cover = c; coverTouched.value = true } }
const dropCover = () => { f.cover = ''; coverTouched.value = true }
const today = ymd(new Date())
const f = reactive({
  title: '', date: ymd(new Date(Date.now() + 7 * 86400000)), time: '19:00', place: '店内', capacity: 20, price: 0, desc: '', cover: '', membersOnly: false, allowPlusOne: true,
  suit: '', ask: '',
  // 破冰卡（存的时候合成 ice 一项）
  iceOn: true, iceDeep: 3, iceOwn: [],
  // 留念票（存的时候合成 kp 一项）
  kpOn: false, kpPrice: '', kpWhat: '', kpN: 10,
})
// 这场已经有几位拿着留念票（改的时候不能关掉、不能更少）
const kpHeldNow = computed(() => (old.value ? kpHeld(old.value) : 0))
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = computed(() => (/^\d{4}-\d\d-\d\d$/.test(f.date) ? W[new Date(f.date + 'T00:00:00').getDay()] : ''))
const r = ref(null), old = ref(null)
onLoad((q) => {
  // 编辑已有的活动
  const e = q.id && eventById(q.id)
  if (e) {
    old.value = e
    Object.keys(f).forEach((k) => { if (e[k] != null) f[k] = e[k] })
    const i = iceOf(e)
    Object.assign(f, { iceOn: i.on, iceDeep: i.deep, iceOwn: [...i.own] })
    if (e.kp) Object.assign(f, { kpOn: true, kpPrice: e.kp.price || '', kpWhat: e.kp.what || '', kpN: e.kp.n })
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
    suit: f.suit.trim(), ask: f.ask.trim(), ice: iceOf({ ice: { on: !!f.iceOn, deep: f.iceDeep, own: f.iceOwn } }) }
  delete data.iceOn; delete data.iceDeep; delete data.iceOwn
  delete data.kpOn; delete data.kpPrice; delete data.kpWhat; delete data.kpN
  const kpN = Math.round(Number(f.kpN)) || 0
  if (f.kpOn && (kpN < 1 || kpN > 99)) return uni.showToast({ title: '留念票写 1 到 99 张', icon: 'none' })
  data.kp = f.kpOn ? { price: Math.max(0, Number(f.kpPrice) || 0), what: Array.from(String(f.kpWhat || '').trim()).slice(0, 60).join(''), n: kpN } : null
  if (old.value && kpHeldNow.value) {
    if (!data.kp) return uni.showToast({ title: `已经有 ${kpHeldNow.value} 位选了留念票，不能关掉`, icon: 'none' })
    if (kpN < kpHeldNow.value) return uni.showToast({ title: `已经有 ${kpHeldNow.value} 位选了，张数不能更少`, icon: 'none' })
  }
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
  // 已经送出去的月光标本留在客人那里（照片也在），删活动不收回
  const kept = isReal.value ? !!hostKeep(state.sid, old.value.id) : !!old.value.keep
  uni.showModal({
    title: '删除这场活动？', content: (n ? `已经有 ${n} 人报名，删除后名单也会一起删掉。${net.on && isReal.value ? '他们的票会显示「活动取消了」，最好再亲口说一声。' : '记得告诉他们。'}` : '删除后找不回来。') + (kept ? '已经送出的月光标本会留在客人那里。' : ''), confirmText: '删除', confirmColor: '#b4472e',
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
.ice-set { border-top-color: var(--ink); }
.ice-n { margin-top: 8rpx; }
.ice-deep { margin-top: 12rpx; }
.ice-own-r { gap: 24rpx; }
.ice-own-in { flex: 1; margin: 0 0 8rpx; }
.ice-off { margin-top: 16rpx; }
.kp-set { border-top-color: var(--ink); }
.kp-n { margin-top: 8rpx; line-height: 1.7; }
</style>
