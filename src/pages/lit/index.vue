<template>
  <view class="lit">
    <NavBack dark @back="leave" />
    <view class="en no">No. {{ no }}</view>
    <view class="orb-wrap"><image class="pslot" :src="slot" /><image class="piece" :src="piece" /></view>
    <view class="k">{{ mine ? (litN === 1 ? '空间建好了 · 你的第一块' : '空间建好了 · 新拼上一块') : first && litN === 1 ? '你的第一块' : '新拼上一块' }}</view>
    <view class="name">{{ name }}</view>
    <view class="label">{{ sid ? label : SAMPLE_TAG }} · {{ district }}</view>
    <view class="how">{{ how }}</view>
    <view v-if="nextTo" class="label" style="margin-top:12rpx">接在「{{ nextTo }}」旁边</view>
    <view class="count"><text class="c-t">你的拼图，第</text><text class="en c-n"> {{ litN }} </text><text class="c-t">块</text></view>
    <view v-if="badge" class="badge">得到徽章「{{ badge }}」</view>
    <view v-if="first && !sid" class="badge" @click="toBox">还有一个盲盒，等你拆 →</view>
    <view class="acts">
      <view class="go" @click="next">{{ mine ? '进我的空间' : first ? '进店看看' : '继续' }}</view>
      <view class="dex" @click="toDex">看我的拼图</view>
    </view>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import NavBack from '../../components/NavBack.vue'
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, dex, spaceShort } from '../../store'
import { TEMPLATES, SAMPLE_TAG } from '../../store/templates'
import { myPieceSvg } from '../../store/city'
import { myPuzzle } from '../../store'
// 用这一块在「我的拼图」里的真实形状
const me_p = computed(() => myPuzzle().find((p) => (sid.value ? p.sid === sid.value : p.type === type.value)) || { x: 0, y: 0 })
const piece = computed(() => myPieceSvg(me_p.value.x, me_p.value.y, '#e9c98e'))
const slot = computed(() => myPieceSvg(me_p.value.x, me_p.value.y, 'none', '#5a5046'))
const nextTo = computed(() => (me_p.value.parentName ? me_p.value.parentName : me_p.value.parentType && !sid.value ? spaceShort(me_p.value.parentType) : ''))
// 示例空间按类型认（type），真实空间按 id 认（sid）
const type = ref('gallery'), sid = ref(''), mine = ref(false), how = ref(''), first = ref(false), back = ref(false)
onLoad((q) => {
  sid.value = q.sid || ''; mine.value = !!q.mine
  type.value = q.type || (sid.value ? state.type : 'gallery')
  how.value = q.how ? decodeURIComponent(q.how) : mine.value ? '你是这里的主理人' : ''
  first.value = !!q.first; back.value = !!q.back
})
const d = computed(() => dex())
const no = computed(() => String(me_p.value.no || 1).padStart(3, '0'))
const name = computed(() => (sid.value ? me_p.value.name || spaceShort(state.type) : spaceShort(type.value)))
const label = computed(() => TEMPLATES[me_p.value.type || type.value].label)
const district = computed(() => (sid.value ? state.space.district || '宁波' : TEMPLATES[type.value].space.district))
const litN = computed(() => d.value.filter((x) => x.status === 'lit').length)
// 这一类空间里第一处被拼上时，得到这一类的徽章
const badge = computed(() => (d.value.filter((x) => x.status === 'lit' && x.s.type === (me_p.value.type || type.value)).length === 1 ? label.value : ''))
const next = () => (back.value ? goBack() : uni.switchTab({ url: '/pages/home/index' }))
// 左上角的返回：前面有页面就回去（示例列表、活动页）；这一页是直接打开的（刚建好空间），
// 自己的空间回空间主页，示例回到入口页的示例列表，换一家再看
function leave() {
  if (getCurrentPages().length > 1) return uni.navigateBack()
  if (mine.value || sid.value) return uni.switchTab({ url: '/pages/home/index' })
  uni.reLaunch({ url: '/pages/gate/index?open=1' })
}
// 用 navigateTo 而不是 redirectTo：留着这一页，拼图和盲盒页才有返回（网页版里只剩一页时没有返回键）
const toBox = () => uni.navigateTo({ url: '/pages/box/index' })
const toDex = () => uni.navigateTo({ url: '/pages/dex/index' })
</script>

<style>
.lit { min-height: 100vh; background: #1c1b19; color: #f5f5f5; padding: calc(140rpx + env(safe-area-inset-top)) 64rpx 80rpx; box-sizing: border-box; text-align: center; }
.no { font-size: 26rpx; letter-spacing: 6rpx; color: #8a7f73; }
.orb-wrap { position: relative; width: 240rpx; height: 240rpx; margin: 80rpx auto 72rpx; }
.pslot, .piece { position: absolute; left: 0; top: 0; width: 240rpx; height: 240rpx; }
.pslot { opacity: .9; }
.piece { animation: drop 1.3s cubic-bezier(.2, .8, .25, 1) both; }
@keyframes drop { 0% { opacity: 0; transform: translate(80rpx, -220rpx) rotate(28deg) scale(1.15); } 70% { opacity: 1; transform: translate(0, 6rpx) rotate(-2deg) scale(1); } 100% { transform: none; } }
.k { font-size: 22rpx; letter-spacing: 6rpx; color: #e9c98e; animation: up .8s ease-out .9s both; }
.name { font-family: var(--f-title); font-weight: var(--w-title); font-size: 64rpx; margin: 20rpx 0 12rpx; animation: up .8s ease-out 1s both; }
.label { font-size: 24rpx; color: #8a7f73; animation: up .8s ease-out 1.1s both; }
.how { font-size: 26rpx; color: #cfc4b5; margin-top: 40rpx; animation: up .8s ease-out 1.2s both; }
.count { margin-top: 72rpx; padding-top: 32rpx; border-top: 1px solid #3a352f; animation: up .8s ease-out 1.4s both; }
.c-n { font-size: 56rpx; color: #e9c98e; }
.c-of { font-size: 28rpx; color: #8a7f73; }
.c-t { font-size: 24rpx; letter-spacing: 4rpx; color: #8a7f73; margin-top: 8rpx; }
.badge { margin-top: 28rpx; font-size: 24rpx; color: #e9c98e; animation: up .8s ease-out 1.6s both; }
@keyframes up { 0% { opacity: 0; transform: translateY(16rpx); } 100% { opacity: 1; transform: none; } }
.acts { margin-top: 88rpx; animation: up .8s ease-out 1.7s both; }
.go { border: 1px solid #f5f5f5; padding: 26rpx 0; font-size: 28rpx; letter-spacing: 4rpx; }
.dex { margin-top: 32rpx; font-size: 24rpx; color: #8a7f73; text-decoration: underline; }
</style>
