<template>
  <view v-if="me" class="wrap">
    <view class="en kicker">apply · <text class="zh">申请借用</text></view>
    <view class="h1">借{{ short(space) }}办一场</view>
    <view class="muted" style="margin-top:8rpx">可借：{{ info.when }} · 最多 {{ info.cap }} 人</view>
    <view class="card">
      <view class="label">活动名称</view>
      <input class="input" v-model="f.title" placeholder="比如：针织入门，织一条冬天的围巾" />
      <view class="label">你会的事</view>
      <view><text v-for="s in skills" :key="s" :class="['tag', f.skill === s && 'on']" @click="f.skill = s">{{ s }}</text></view>
      <view class="label">日期 / 时间</view>
      <view class="row" style="gap:20rpx">
        <picker mode="date" :value="f.date" @change="f.date = $event.detail.value" style="flex:1"><view class="input">{{ f.date }}</view></picker>
        <picker mode="time" :value="f.time" @change="f.time = $event.detail.value" style="flex:1"><view class="input">{{ f.time }}</view></picker>
      </view>
      <view class="row" style="gap:20rpx">
        <view style="flex:1"><view class="label">人数</view><input class="input" type="number" v-model="f.capacity" /></view>
        <view style="flex:1"><view class="label">每人报名费（元）</view><input class="input" type="digit" v-model="f.price" /></view>
      </view>
      <view class="label">需要空间准备什么</view>
      <textarea class="textarea" style="height:140rpx" v-model="f.note" placeholder="比如：一张长桌、热水；材料我自己带" />
    </view>
    <view class="sec" style="margin-top:32rpx"><text class="sec-t">收入怎么分</text></view>
    <view class="card">
      <SplitPicker v-model="f.split" :price="Number(f.price) || 0" :cap="Math.min(Number(f.capacity) || 0, info.cap)" left-label="你" right-label="空间" />
      <view class="muted" style="margin-top:12rpx">默认一半一半。材料你出、或者空间要提供饮品，都可以在这里商量。主理人可以回一个比例给你。</view>
    </view>
    <view v-if="Number(f.capacity) > info.cap" class="banner">这个空间最多 {{ info.cap }} 人，主理人可能会请你调整。</view>
    <button class="btn" :disabled="!f.title" @click="submit">发给{{ short(space) }}的主理人</button>
  </view>
  <view v-else class="wrap"><view class="banner">先加入一个空间的社群，再来申请借用。</view></view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { me, applyHost, lendInfo, spaceShort } from '../../store'
import { DEFAULT_SPLIT } from '../../store/collab'
import SplitPicker from '../../components/SplitPicker.vue'
const space = ref('gallery')
onLoad((q) => (space.value = q.space || 'gallery'))
const info = computed(() => lendInfo(space.value))
const short = (t) => spaceShort(t)
const skills = ['针织', '手工', '烘焙', '画画', '花艺', '陶艺', '讲书', '音乐', '其他']
const t = new Date(Date.now() + 10 * 86400000)
const f = reactive({ title: '', skill: '针织', date: t.toISOString().slice(0, 10), time: '14:00', capacity: 8, price: 98, note: '', split: DEFAULT_SPLIT })
function submit() {
  const h = applyHost({ ...f, space: space.value })
  if (h) uni.redirectTo({ url: '/pages/host/detail?id=' + h.id })
}
</script>
<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #b8925a; margin-top: 24rpx; }
</style>
