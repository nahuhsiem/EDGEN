<template>
  <view class="wrap">
    <view class="en kicker">blind box<text class="zh"> · 盲盒</text></view>
    <block v-if="!isOwner">
      <view class="h1">我的盲盒</view>
      <view class="muted intro">去店里、扫码、报名活动，都会收到一个盲盒。拆开可能是主理人的小礼物、一块拼图的线索、一位同桌，或者隐藏款。</view>

      <view v-if="sealed.length" class="boxes">
        <view v-for="b in sealed" :key="b.id" class="bx" @click="open(b)">
          <view class="lid" /><view class="box"><text class="q">?</text></view>
          <view class="bx-from">{{ short(b.from) }}</view>
          <view class="bx-why">{{ b.why }}</view>
        </view>
      </view>
      <view v-else class="muted empty">都拆完了。再去一次店里，或者报名一场活动。</view>

      <view v-if="opened.length" class="sec" style="margin-top:56rpx"><text class="sec-t">拆开的</text></view>
      <view v-for="b in opened" :key="b.id" class="got" @click="follow(b.prize)">
        <view class="between"><text :class="['tag', b.prize.kind === 'secret' ? 'moon' : '']">{{ KIND[b.prize.kind] }}</text><text class="muted">{{ short(b.from) }} · {{ b.at.slice(5) }}</text></view>
        <view class="got-t">{{ b.prize.text }}</view>
        <view class="muted">{{ b.prize.note }}</view>
      </view>
    </block>

    <block v-else>
      <view class="h1">盲盒奖池</view>
      <view class="muted intro">到你店里的社群成员，每次到访、报名活动都会收到一个盲盒。里面的小礼物从这里随机抽。别太贵重，有心意就好。</view>
      <view v-for="(g, i) in state.giftPool" :key="g + i" class="pool between">
        <text>{{ g }}</text><text class="muted" @click="state.giftPool.splice(i, 1)">移除</text>
      </view>
      <view class="row add">
        <input v-model="draft" class="input" style="flex:1" placeholder="加一样，比如：一杯热红酒" />
        <text class="link" @click="add">加上</text>
      </view>
      <view class="banner" style="margin-top:40rpx">盲盒里还可能有：拼图线索（一家别的空间）、同桌（你帮他们安排）、隐藏款（一场盲盒之夜的邀请）。</view>
    </block>

    <view v-if="cur" class="ov" @click="close">
      <view :class="['stage', phase]" @click.stop>
        <view class="big"><view class="big-lid" /><view class="big-box"><text class="big-q">?</text></view></view>
        <view v-if="phase === 'out'" class="card-out">
          <view class="en ko">{{ cur.prize.kind === 'secret' ? 'secret · 隐藏款' : KIND[cur.prize.kind] }}</view>
          <view class="kt">{{ cur.prize.text }}</view>
          <view class="kn">{{ cur.prize.note }}</view>
          <view class="kgo" @click="follow(cur.prize)">{{ GO[cur.prize.kind] }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { state, isOwner, sealedBoxes, openedBoxes, openBox, spaceShort, BOX_KIND } from '../../store'
const KIND = BOX_KIND
const GO = { gift: '好，下次去领', clue: '在地图上看', meet: '好', secret: '去看看这场' }
const sealed = computed(() => sealedBoxes())
const opened = computed(() => openedBoxes())
const short = (t) => spaceShort(t)
const cur = ref(null), phase = ref('')
function open(b) {
  openBox(b); cur.value = b; phase.value = 'shake'
  setTimeout(() => (phase.value = 'out'), 900)
}
const close = () => { if (phase.value === 'out') { cur.value = null; phase.value = '' } }
function follow(p) {
  cur.value = null; phase.value = ''
  if (p.kind === 'clue') { state.mapGo = { mode: 'spaces' }; uni.switchTab({ url: '/pages/map/index' }) }
  else if (p.kind === 'secret') uni.navigateTo({ url: '/pages/explore/detail?id=blind-' + p.blindId })
}
const draft = ref('')
const add = () => { const v = draft.value.trim(); if (v) { state.giftPool.push(v); draft.value = '' } }
</script>

<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #a8844e; margin-top: 24rpx; }
.intro { margin: 12rpx 0 48rpx; line-height: 1.8; }
.boxes { display: flex; flex-wrap: wrap; gap: 40rpx 0; }
.bx { width: 50%; display: flex; flex-direction: column; align-items: center; }
.lid { width: 176rpx; height: 28rpx; border: 1px solid #1c1b19; border-bottom: 0; }
.box { width: 156rpx; height: 140rpx; border: 1px solid #1c1b19; position: relative; display: flex; align-items: center; justify-content: center; background: linear-gradient(90deg, transparent 47%, #a8844e 47%, #a8844e 53%, transparent 53%); }
.q { font-family: var(--f-title); font-size: 44rpx; background: #fbfaf8; padding: 0 10rpx; }
.bx-from { margin-top: 20rpx; font-size: 28rpx; }
.bx-why { font-size: 22rpx; color: #8e8a83; margin-top: 4rpx; text-align: center; padding: 0 16rpx; }
.empty { text-align: center; margin: 60rpx 0; }
.got { padding: 28rpx 0; border-bottom: 1px solid #e9e6e1; }
.got-t { font-family: var(--f-title); font-size: 34rpx; margin: 10rpx 0 6rpx; }
.pool { padding: 26rpx 0; border-bottom: 1px solid #e9e6e1; font-size: 28rpx; }
.add { margin-top: 24rpx; gap: 24rpx; }
.ov { position: fixed; inset: 0; background: rgba(28, 27, 25, .94); z-index: 50; display: flex; align-items: center; justify-content: center; }
.stage { width: 600rpx; display: flex; flex-direction: column; align-items: center; color: #f3f1ed; }
.big { display: flex; flex-direction: column; align-items: center; }
.big-lid { width: 300rpx; height: 48rpx; border: 1px solid #f3f1ed; border-bottom: 0; transition: transform .6s ease-out, opacity .6s; }
.big-box { width: 264rpx; height: 236rpx; border: 1px solid #f3f1ed; display: flex; align-items: center; justify-content: center; background: linear-gradient(90deg, transparent 47%, #e9c98e 47%, #e9c98e 53%, transparent 53%); }
.big-q { font-family: var(--f-title); font-size: 80rpx; background: #1c1b19; padding: 0 16rpx; }
.stage.shake .big { animation: shake .9s ease-in-out; }
@keyframes shake { 0%, 100% { transform: none; } 15% { transform: rotate(-6deg); } 30% { transform: rotate(6deg); } 45% { transform: rotate(-4deg); } 60% { transform: rotate(4deg); } 75% { transform: scale(1.05); } }
.stage.out .big-lid { transform: translate(120rpx, -160rpx) rotate(30deg); opacity: 0; }
.stage.out .big-box { opacity: .25; transition: opacity .6s; }
.card-out { margin-top: -120rpx; width: 100%; background: #fbfaf8; color: #1c1b19; padding: 48rpx 40rpx; text-align: center; animation: rise .7s cubic-bezier(.2, .8, .25, 1) both; }
@keyframes rise { 0% { opacity: 0; transform: translateY(80rpx) scale(.9); } 100% { opacity: 1; transform: none; } }
.ko { font-size: 22rpx; letter-spacing: 4rpx; color: #a8844e; }
.kt { font-family: var(--f-title); font-size: 44rpx; margin: 20rpx 0 16rpx; }
.kn { font-size: 26rpx; color: #5f5b55; line-height: 1.8; }
.kgo { margin-top: 36rpx; border: 1px solid #1c1b19; padding: 22rpx 0; font-size: 28rpx; letter-spacing: 4rpx; }
</style>
