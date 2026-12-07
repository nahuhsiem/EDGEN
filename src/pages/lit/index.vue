<template>
  <view class="lit">
    <view class="en no">no. {{ no }}</view>
    <view class="orb-wrap"><view class="halo" /><view class="orb" /></view>
    <view class="k">{{ first ? '你的第一处' : '新点亮' }}</view>
    <view class="name">{{ name }}</view>
    <view class="label">{{ label }} · {{ district }}</view>
    <view class="how">{{ how }}</view>
    <view class="count"><text class="en c-n">{{ litN }}</text><text class="c-of"> / {{ total }}</text><text class="c-t">宁波图鉴</text></view>
    <view v-if="badge" class="badge">得到徽章「{{ badge }}」</view>
    <view class="acts">
      <view class="go" @click="next">{{ first ? '进店看看' : '继续' }}</view>
      <view class="dex" @click="toDex">看图鉴</view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { dex, spaceShort } from '../../store'
import { TEMPLATES } from '../../store/templates'
const type = ref('gallery'), how = ref(''), first = ref(false), back = ref(false)
onLoad((q) => { type.value = q.type || 'gallery'; how.value = decodeURIComponent(q.how || ''); first.value = !!q.first; back.value = !!q.back })
const d = computed(() => dex())
const no = computed(() => d.value.find((x) => x.s.type === type.value)?.no || '—')
const name = computed(() => spaceShort(type.value))
const label = computed(() => TEMPLATES[type.value].label)
const district = computed(() => TEMPLATES[type.value].space.district)
const litN = computed(() => d.value.filter((x) => x.status === 'lit').length)
const total = computed(() => d.value.length)
// 这一类空间里第一处被点亮时，得到这一类的徽章
const badge = computed(() => (d.value.filter((x) => x.status === 'lit' && x.s.type === type.value).length === 1 ? label.value : ''))
const next = () => (back.value ? uni.navigateBack() : uni.switchTab({ url: '/pages/home/index' }))
const toDex = () => uni.redirectTo({ url: '/pages/dex/index' })
</script>

<style>
.lit { min-height: 100vh; background: #1c1b19; color: #f3f1ed; padding: 140rpx 64rpx 80rpx; box-sizing: border-box; text-align: center; }
.no { font-size: 26rpx; letter-spacing: 6rpx; color: #8a7f73; }
.orb-wrap { position: relative; width: 240rpx; height: 240rpx; margin: 80rpx auto 72rpx; }
.orb { position: absolute; left: 60rpx; top: 60rpx; width: 120rpx; height: 120rpx; border-radius: 50%; background: radial-gradient(circle at 38% 36%, #fff6e0, #e9c98e 60%, #c9a46a); animation: on 1.6s ease-out both; }
.halo { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle, rgba(233, 201, 142, .45), rgba(233, 201, 142, 0) 70%); animation: halo 2.4s ease-out .4s both; }
@keyframes on { 0% { opacity: 0; transform: scale(.2); filter: brightness(.3); } 60% { opacity: 1; transform: scale(1.08); } 100% { transform: scale(1); filter: brightness(1); } }
@keyframes halo { 0% { opacity: 0; transform: scale(.4); } 100% { opacity: 1; transform: scale(1); } }
.k { font-size: 22rpx; letter-spacing: 6rpx; color: #e9c98e; animation: up .8s ease-out .9s both; }
.name { font-family: var(--f-title); font-weight: var(--w-title); font-size: 64rpx; margin: 20rpx 0 12rpx; animation: up .8s ease-out 1s both; }
.label { font-size: 24rpx; color: #8a7f73; animation: up .8s ease-out 1.1s both; }
.how { font-size: 26rpx; color: #cfc4b5; margin-top: 40rpx; animation: up .8s ease-out 1.2s both; }
.count { margin-top: 72rpx; padding-top: 32rpx; border-top: 1px solid #3a352f; animation: up .8s ease-out 1.4s both; }
.c-n { font-size: 56rpx; color: #e9c98e; }
.c-of { font-size: 28rpx; color: #8a7f73; }
.c-t { display: block; font-size: 22rpx; letter-spacing: 4rpx; color: #8a7f73; margin-top: 8rpx; }
.badge { margin-top: 28rpx; font-size: 24rpx; color: #e9c98e; animation: up .8s ease-out 1.6s both; }
@keyframes up { 0% { opacity: 0; transform: translateY(16rpx); } 100% { opacity: 1; transform: none; } }
.acts { margin-top: 88rpx; animation: up .8s ease-out 1.7s both; }
.go { border: 1px solid #f3f1ed; padding: 26rpx 0; font-size: 28rpx; letter-spacing: 4rpx; }
.dex { margin-top: 32rpx; font-size: 24rpx; color: #8a7f73; text-decoration: underline; }
</style>
