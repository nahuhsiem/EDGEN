<template>
  <view v-if="r" class="wrap">
    <view class="en kicker">RECIPE</view>
    <view class="h1">{{ r.title }}</view>
    <view class="body" style="margin:16rpx 0 8rpx">{{ r.idea }}</view>
    <view class="row meta">
      <view class="stat"><view class="num">{{ r.people }}</view><view class="muted">人数</view></view>
      <view class="stat"><view class="num">{{ r.time }}</view><view class="muted">时长</view></view>
      <view class="stat"><view class="num">{{ r.cost }}</view><view class="muted">花费</view></view>
    </view>

    <view class="sec"><text class="sec-t">怎么办</text></view>
    <view v-for="(s, i) in r.steps" :key="i" class="card row step">
      <text class="en step-n">{{ String(i + 1).padStart(2, '0') }}</text><text class="body" style="flex:1">{{ s }}</text>
    </view>
    <view v-if="r.id === 'walk'" class="card">
      <view class="label">你的路线：{{ state.walk.title }}</view>
      <view class="muted">{{ state.walk.stops.join(' → ') }}</view>
    </view>

    <view class="ice">
      <view class="en ice-k">ICEBREAKER · <text class="zh">破冰一问</text></view>
      <view class="ice-q disp">{{ r.icebreaker }}</view>
      <view class="muted" style="color:#b5aa9c">开场时请每人回答一句，陌生人很快就不陌生了。</view>
    </view>

    <block v-if="r.helpers.length">
      <view class="sec"><text class="sec-t">可以请谁帮忙</text></view>
      <view v-for="h in r.helpers" :key="h" class="card">
        <view class="label">会{{ h }}的社群成员</view>
        <view v-if="whoOffers(h).length"><text v-for="m in whoOffers(h)" :key="m.id" class="tag" @click="openM(m.id)">{{ m.name }}</text></view>
        <view v-else class="muted">还没有人登记。可以在小组里问问，也可以到成员档案里记下谁会。</view>
      </view>
      <view class="muted">请成员一起办，不只是省力：被需要，是留下来的理由。</view>
    </block>

    <view class="gap" /><view class="gap" />
    <button class="btn" @click="use">用这个配方办一场</button>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, recipeById, whoOffers } from '../../store'
const id = ref('')
onLoad((q) => (id.value = q.id))
const r = computed(() => recipeById(id.value))
const use = () => uni.navigateTo({ url: '/pages/events/edit?recipe=' + id.value })
const openM = (mid) => uni.navigateTo({ url: '/pages/members/detail?id=' + mid })
</script>

<style>
.kicker { font-size: 20rpx; letter-spacing: 6rpx; color: #b8925a; margin-top: 24rpx; }
.meta { border-top: 1px solid #e6ded3; border-bottom: 1px solid #e6ded3; padding: 24rpx 0; margin-top: 24rpx; }
.meta .stat { flex: 1; }
.meta .num { font-size: 28rpx; }
.step { align-items: flex-start; gap: 24rpx; }
.step-n { color: #b8925a; font-size: 28rpx; line-height: 1.9; }
.ice { background: #2b2620; color: #faf7f2; margin: 48rpx -40rpx 24rpx; padding: 40rpx; }
.ice-k { font-size: 20rpx; letter-spacing: 6rpx; color: #e9c98e; }
.ice-q { font-size: 40rpx; margin: 16rpx 0; line-height: 1.4; }
</style>
