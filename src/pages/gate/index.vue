<template>
  <view class="gate">
    <view class="en top">with moon<text class="zh"> · 得月</text></view>
    <view class="moon" />
    <view class="t">得月只在店里</view>
    <view class="p">这里没有搜索，也没有推荐。</view>
    <view class="p">得月藏在宁波几家空间的店里：一张小卡、一只杯垫、一枚书签。找到它，扫一下，你的宁波拼图就拼上第一块。</view>
    <view class="p">之后去过的店、参加过的活动、在那里认识的人，会带你看见下一处。</view>
    <view class="en motto">近水楼台先得月</view>

    <!-- 0.24.1：不用空间也能用，聚会时开一局破冰卡 -->
    <view class="sec-g">
      <view class="g-k">聚会</view>
      <view class="g-p">不用建空间：开一局破冰卡，转发到群里，大家点开就能抽。</view>
      <button class="btn g-btn" @click="toGame">开一局破冰卡</button>
    </view>

    <view v-if="mine.length" class="sec-g">
      <view class="g-k">你的空间</view>
      <view v-for="s in mine" :key="s.sid" class="pick" @click="back(s)">
        <text>{{ s.name }}</text><text class="pick-l">{{ s.kind === 'own' ? '主理人' : TEMPLATES[s.type].label }} ›</text>
      </view>
    </view>

    <view v-if="kept" class="sec-g">
      <view class="g-k">你收到的</view>
      <view class="pick" @click="toKeeps"><text>我的标本</text><text class="pick-l">主理人送的 ›</text></view>
    </view>

    <view class="sec-g">
      <view class="g-k">主理人</view>
      <view class="g-p">你有一家店？把它放上得月：发活动，转发给朋友和熟客。</view>
      <button class="btn ghost g-btn" @click="add">添加我的空间</button>
    </view>

    <view class="sec-g">
      <view class="between" @click="open = !open"><text class="g-k" style="margin:0">先看看示例</text><text class="g-k" style="margin:0">{{ open ? '–' : '+' }}</text></view>
      <block v-if="open">
        <view class="g-p" style="margin-top:16rpx">六种空间的测试版本，用来看看得月能做什么。假装你在其中一家扫到了得月码：</view>
        <view v-for="t in TYPE_KEYS" :key="t" class="pick" @click="scan(t)">
          <text>{{ TEMPLATES[t].label }}</text><text class="pick-l">{{ SAMPLE_TAG }}</text>
        </view>
        <view class="owner" @click="asOwner">以示例主理人的身份看</view>
      </block>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { scanIn, realSpaces, switchSpace, enterDemoOwner } from '../../store'
import { showFlash } from '../../store/flash'
import { TEMPLATES, TYPE_KEYS, SAMPLE_TAG } from '../../store/templates'
import { K } from '../../store/keep'
import { pullKeeps } from '../../store/sync'
// 换了手机、这台手机上还没有空间：在各家空间收到的月光标本，按这个微信号找回来
onShow(() => { showFlash(); pullKeeps() })
const kept = computed(() => Object.keys(K.m).length > 0)
const toKeeps = () => uni.navigateTo({ url: '/pages/keep/list' })
const open = ref(false)
// 从「你的第一块」页返回时带 open=1：示例列表直接展开，换一家再看
onLoad((q) => { if (q && q.open) open.value = true })
const mine = computed(() => realSpaces())
function scan(t) {
  scanIn(t)
  // navigateTo：入口页留在下面，「你的第一块」页能返回到这个列表
  uni.navigateTo({ url: `/pages/lit/index?type=${t}&first=1&how=${encodeURIComponent('在店里扫了得月码')}` })
}
function asOwner() { enterDemoOwner(); uni.switchTab({ url: '/pages/home/index' }) }
const add = () => uni.navigateTo({ url: '/pages/space/edit?new=1' })
const toGame = () => uni.navigateTo({ url: '/pages/ice/index?new=1' })
function back(s) { switchSpace(s.sid); uni.switchTab({ url: '/pages/home/index' }) }
</script>

<style>
.gate { min-height: 100vh; padding: calc(120rpx + env(safe-area-inset-top)) 64rpx 96rpx; background: #fbf6f1; box-sizing: border-box; }
.top { font-size: 24rpx; letter-spacing: 4rpx; color: #9a8a86; }
.moon { width: 120rpx; height: 120rpx; border-radius: 50%; border: 1px solid #4a3b3d; margin: 120rpx 0 64rpx; }
.t { font-family: var(--f-title); font-weight: var(--w-title); font-size: 64rpx; color: #4a3b3d; margin-bottom: 40rpx; }
.p { font-size: 28rpx; line-height: 1.9; color: #555555; margin-bottom: 20rpx; }
.motto { font-size: 26rpx; color: #a85a64; margin-top: 40rpx; }
.sec-g { margin-top: 72rpx; border-top: 1px solid #4a3b3d; padding-top: 32rpx; }
.sec-g + .sec-g { margin-top: 56rpx; }
.g-k { font-size: 22rpx; letter-spacing: 2rpx; color: #9a8a86; margin-bottom: 12rpx; }
.g-p { font-size: 26rpx; line-height: 1.8; color: #555555; }
.g-btn { margin-top: 28rpx; }
.pick { display: flex; justify-content: space-between; padding: 28rpx 0; border-bottom: 1px solid #eadfd8; font-size: 30rpx; color: #4a3b3d; }
.pick-l { font-size: 24rpx; color: #9a8a86; flex-shrink: 0; margin-left: 24rpx; white-space: nowrap; }
.owner { margin-top: 40rpx; font-size: 24rpx; color: #9a8a86; text-decoration: underline; }
</style>
