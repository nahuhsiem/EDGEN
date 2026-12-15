<template>
  <view class="gate">
    <view class="en top">with moon<text class="zh"> · 得月</text></view>
    <view class="moon" />
    <view class="t">得月只在店里</view>
    <view class="p">这里没有搜索，也没有推荐。</view>
    <view class="p">得月藏在宁波几家空间的店里：一张小卡、一只杯垫、一枚书签。找到它，扫一下，你的宁波拼图就拼上第一块。</view>
    <view class="p">之后去过的店、参加过的活动、在那里认识的人，会带你看见下一处。</view>
    <view class="en motto">近水楼台先得月</view>

    <view class="demo">
      <view class="demo-k">演示：你在哪家店扫到了得月码？</view>
      <view v-for="t in TYPE_KEYS" :key="t" class="pick" @click="scan(t)">
        <text>{{ name(t) }}</text><text class="pick-l">{{ TEMPLATES[t].label }}</text>
      </view>
      <view class="owner" @click="asOwner">我是主理人，直接进入</view>
    </view>
  </view>
</template>

<script setup>
import { state, scanIn, spaceShort } from '../../store'
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
const name = (t) => TEMPLATES[t].space.name.replace(/（.*）/, '')
function scan(t) {
  scanIn(t)
  uni.redirectTo({ url: `/pages/lit/index?type=${t}&first=1&how=${encodeURIComponent('在店里扫了得月码')}` })
}
function asOwner() { state.entered = true; state.role = 'owner'; uni.switchTab({ url: '/pages/home/index' }) }
</script>

<style>
.gate { min-height: 100vh; padding: 120rpx 64rpx 80rpx; background: #fbfaf8; box-sizing: border-box; }
.top { font-size: 24rpx; letter-spacing: 4rpx; color: #8e8a83; }
.moon { width: 120rpx; height: 120rpx; border-radius: 50%; border: 1px solid #1c1b19; margin: 120rpx 0 64rpx; }
.t { font-family: var(--f-title); font-weight: var(--w-title); font-size: 64rpx; color: #1c1b19; margin-bottom: 40rpx; }
.p { font-size: 28rpx; line-height: 1.9; color: #5f5b55; margin-bottom: 20rpx; }
.motto { font-size: 26rpx; color: #a8844e; margin-top: 40rpx; }
.demo { margin-top: 120rpx; border-top: 1px solid #1c1b19; padding-top: 32rpx; }
.demo-k { font-size: 22rpx; letter-spacing: 2rpx; color: #8e8a83; margin-bottom: 12rpx; }
.pick { display: flex; justify-content: space-between; padding: 28rpx 0; border-bottom: 1px solid #e9e6e1; font-size: 30rpx; color: #1c1b19; }
.pick-l { font-size: 24rpx; color: #8e8a83; }
.owner { margin-top: 40rpx; font-size: 24rpx; color: #8e8a83; text-decoration: underline; }
</style>
