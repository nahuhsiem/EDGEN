<template>
  <view v-if="h" class="wrap">
    <view class="en kicker">{{ S[h.status] }}</view>
    <view class="h1">{{ h.title }}</view>
    <view class="muted" style="margin-top:8rpx">{{ who }} 借{{ short(h.space) }} · {{ h.date }} {{ h.time }} · {{ h.capacity }} 人 · ¥{{ h.price }}/人</view>
    <view v-if="h.note" class="body" style="margin-top:16rpx">{{ h.note }}</view>

    <view class="sec" style="margin-top:40rpx"><text class="sec-t">分成</text></view>
    <view class="card">
      <SplitPicker v-if="editing" v-model="draft" :price="h.price" :cap="h.capacity" :left-label="iAmSpace ? '发起人' : '你'" :right-label="iAmSpace ? '空间（你）' : '空间'" />
      <block v-else>
        <view class="split-bar"><view class="split-in" :style="{ width: h.split + '%' }" /></view>
        <view class="between" style="margin-top:12rpx"><text>{{ iAmSpace ? '发起人' : '你' }} <text class="en big">{{ h.split }}%</text></text><text>空间 <text class="en big">{{ 100 - h.split }}%</text></text></view>
        <view class="muted" style="margin-top:8rpx">满员收入 ¥{{ inc.total }}：{{ iAmSpace ? '发起人' : '你' }} ¥{{ inc.host }} · 空间 ¥{{ inc.space }}</view>
      </block>
    </view>

    <!-- 主理人（空间方） -->
    <block v-if="iAmSpace && h.status === 'applied'">
      <view v-if="editing" class="card"><input class="input" v-model="msg" placeholder="说一句为什么（选填），比如：饮品我们提供" /></view>
      <view class="row" style="gap:16rpx">
        <button v-if="!editing" class="btn" style="flex:1" @click="agree('space')">同意 {{ h.split }} / {{ 100 - h.split }}</button>
        <button class="btn ghost" style="flex:1" @click="editing ? counter() : startEdit()">{{ editing ? '发出新比例' : '谈一个比例' }}</button>
        <button v-if="!editing" class="btn ghost" style="flex:1" @click="decline('space')">婉拒</button>
      </view>
    </block>
    <view v-if="iAmSpace && h.status === 'countered'" class="banner">等 {{ who }} 回复你提的比例。</view>

    <!-- 发起人 -->
    <block v-if="iAmHost && h.status === 'countered'">
      <view class="row" style="gap:16rpx">
        <button v-if="!editing" class="btn" style="flex:1" @click="agree('host')">好，就这样</button>
        <button class="btn ghost" style="flex:1" @click="editing ? recounter() : startEdit()">{{ editing ? '发出我的比例' : '再商量' }}</button>
      </view>
    </block>
    <view v-if="iAmHost && h.status === 'applied'" class="banner">已发给{{ short(h.space) }}的主理人，等 TA 回复。</view>
    <button v-if="iAmHost && ['applied', 'countered'].includes(h.status)" class="btn ghost" style="margin-top:16rpx" @click="decline('host')">撤回申请</button>

    <view v-if="h.status === 'agreed'" class="done">
      <view class="en" style="font-size:22rpx;color:#e9c98e">it's on · <text class="zh">谈好了</text></view>
      <view class="disp" style="font-size:36rpx;margin:8rpx 0">活动已经上线</view>
      <view style="font-size:24rpx;color:#e8dfd3">{{ h.space === state.type ? '已出现在本空间的活动列表，' : '' }}也会出现在「附近好玩」和城市地图上。报名费在活动结束后按 {{ h.split }} / {{ 100 - h.split }} 自动分给双方（接入微信支付后）。</view>
    </view>

    <view class="sec" style="margin-top:40rpx"><text class="sec-t">来回记录</text></view>
    <view v-for="(l, i) in h.log" :key="i" class="card log">
      <text class="muted">{{ l.ts.slice(5) }} · {{ l.who === 'host' ? who : short(h.space) }}</text><view>{{ l.text }}</view>
    </view>
  </view>
  <view v-else class="wrap"><view class="banner">找不到这个申请。</view></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, isOwner, me, hostAppById, income, counterHost, hostCounter, agreeHost, declineHost, authorName, spaceShort, HOST_STATUS as S } from '../../store'
import SplitPicker from '../../components/SplitPicker.vue'
const id = ref(''), editing = ref(false), draft = ref(50), msg = ref('')
onLoad((q) => (id.value = q.id))
const h = computed(() => hostAppById(id.value))
const iAmSpace = computed(() => isOwner.value && h.value.space === state.type)
const iAmHost = computed(() => me.value && h.value.by === me.value.id)
const who = computed(() => authorName(h.value.by))
const inc = computed(() => income(h.value))
const short = (t) => spaceShort(t)
const startEdit = () => { draft.value = h.value.split; editing.value = true }
const toast = (t) => uni.showToast({ title: t, icon: 'none' })
function counter() { counterHost(h.value, draft.value, msg.value.trim()); editing.value = false; msg.value = ''; toast('已发给 ' + who.value) }
function recounter() { hostCounter(h.value, draft.value); editing.value = false; toast('已发给主理人') }
function agree(w) { agreeHost(h.value, w); toast('谈好了，活动已上线') }
function decline(w) { declineHost(h.value, w) }
</script>
<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #b8925a; margin-top: 24rpx; }
.split-bar { height: 12rpx; background: #e6ded3; border-radius: 999rpx; overflow: hidden; }
.split-in { height: 100%; background: #b8925a; }
.big { font-size: 40rpx; font-weight: 300; }
.done { background: #2b2620; color: #faf7f2; margin: 32rpx -40rpx 0; padding: 36rpx 40rpx; }
.log { padding: 20rpx 0; }
</style>
