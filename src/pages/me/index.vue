<template>
  <view class="wrap">
    <MemberCard v-if="me" :name="me.name" :no="memberNo" :since="me.joinedAt.slice(0, 7).replace('-', '.')" :pieces="dexLit" :code="me.id" />
    <block v-if="tickets.length">
      <view class="sec" style="margin-top:0"><text class="sec-t">我的票</text></view>
      <view v-for="t in tickets" :key="t.id" class="card between" @click="go('/pages/ticket/index?id=' + t.id)">
        <view><view class="h2" style="margin:0">{{ t.title }}</view><view class="muted">{{ t.date.slice(5).replace('-', '.') }} {{ t.time }} · {{ t.placeName }}</view></view><text class="arr">→</text>
      </view>
    </block>
    <view class="card">
      <view class="h2">演示：切换视角</view>
      <view class="muted" style="margin-bottom:16rpx">同一个空间，主理人、社群成员、访客看到的内容不一样。</view>
      <view class="seg" style="margin:0">
        <view v-for="r in roles" :key="r.k" :class="['seg-i', state.role === r.k && 'on']" @click="setRole(r.k)">{{ r.t }}</view>
      </view>
      <view v-if="state.role === 'member'" class="muted" style="margin-top:14rpx">当前以「{{ me?.name }}」的身份浏览</view>
    </view>

    <block v-if="isOwner">
      <view class="sec" style="margin-top:32rpx"><text class="sec-t">主理人工具</text></view>
      <view v-for="t in tools" :key="t.url" class="card between" @click="go(t.url)">
        <view><view class="h2" style="margin:0">{{ t.t }}</view><view class="muted">{{ t.d }}</view></view><text class="arr">→</text>
      </view>
    </block>

    <view v-if="!isOwner" class="card between" style="margin-top:24rpx" @click="go('/pages/box/index')">
      <view><view class="h2" style="margin:0">我的盲盒</view><view class="muted">{{ boxSealed ? boxSealed + ' 个没拆' : '都拆完了' }} · 拆开 {{ boxOpened }} 个</view></view><text class="arr">→</text>
    </view>
    <view v-if="!isOwner" class="card between" @click="go('/pages/dex/index')">
      <view><view class="h2" style="margin:0">我的拼图</view><view class="muted">已拼上 {{ dexLit }} 块 · 徽章 {{ badgeN }} 枚</view></view><text class="arr">→</text>
    </view>
    <block v-if="me">
      <view class="card between" @click="go('/pages/me/trail')">
        <view><view class="h2" style="margin:0">我的足迹</view><view class="muted">拼上了 {{ unlockN }} 块 · 认识 {{ friendN }} 人</view></view><text class="arr">→</text>
      </view>
      <view class="card host-cta" @click="go('/pages/host/index')">
        <view class="en" style="font-size:22rpx;color:#e9c98e">host your own</view>
        <view class="disp" style="font-size:36rpx;margin:6rpx 0">借空间，办你自己的活动</view>
        <view style="font-size:24rpx;color:#e6e7ea">会针织、手工、烘焙？借一个喜欢的空间，报名费分成，默认一半一半。<text v-if="myApps.length"> · 你有 {{ myApps.length }} 个申请</text></view>
      </view>
      <view class="sec" style="margin-top:32rpx"><text class="sec-t">我可以分享</text></view>
      <view class="card">
        <view class="muted" style="margin-bottom:12rpx">选几样你愿意分享的。主理人办活动时，可能会请你帮忙。</view>
        <text v-for="t in OFFERS" :key="t" :class="['tag', (me.offers || []).includes(t) && 'on']" @click="toggleOffer(t)">{{ t }}</text>
      </view>
      <view v-if="myIntros.length" class="sec" style="margin-top:32rpx"><text class="sec-t">主理人介绍你认识</text></view>
      <view v-for="i in myIntros" :key="i.id" class="card">
        <view class="row"><view class="avatar">{{ introOther(i, me.id)?.name.slice(0, 1) }}</view><view style="flex:1"><view style="font-weight:600">{{ introOther(i, me.id)?.name }}</view><view class="muted">{{ i.why || '主理人觉得你们会聊得来' }}</view></view></view>
        <view class="between" style="margin-top:12rpx"><text class="muted">{{ i.at }}</text><text :class="['tag', i.met && 'on']" @click="i.met = !i.met">{{ i.met ? '已经见过了' : '见过了？点一下' }}</text></view>
      </view>
    </block>

    <view class="card">
      <view class="h2">演示：字体风格</view>
      <view class="seg" style="margin:0">
        <view :class="['seg-i', state.font === 'cute' && 'on']" @click="state.font = 'cute'">高级</view>
        <view :class="['seg-i', state.font === 'warm' && 'on']" @click="state.font = 'warm'">温润</view>
      </view>
    </view>

    <view class="card">
      <view class="h2">演示：空间类型</view>
      <view class="muted" style="margin-bottom:16rpx">切换后会换成对应的示例数据（会清掉当前演示数据）。</view>
      <view><text v-for="k in TYPE_KEYS" :key="k" :class="['tag', state.type === k && 'on']" @click="switchType(k)">{{ TEMPLATES[k].label }}</text></view>
    </view>

    <view v-if="isOwner" class="card">
      <view class="h2">空间资料</view>
      <view class="label">空间名称</view>
      <input class="input" v-model="state.space.name" />
      <view class="label">城市</view>
      <input class="input" v-model="state.space.city" />
      <view class="label">区域 / 地址</view>
      <input class="input" v-model="state.space.district" />
      <view class="label">营业时间</view>
      <input class="input" v-model="state.space.hours" />
      <view class="label">介绍</view>
      <textarea class="textarea" v-model="state.space.intro" />
    </view>

    <button class="btn ghost" @click="reset">恢复演示数据</button>
    <view class="regate" @click="regate">演示：从店里扫码重新进入</view>
    <view class="muted" style="text-align:center;margin-top:20rpx">得月 WITH MOON · 原型 v0.13 · 数据只保存在本机</view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import MemberCard from '../../components/MemberCard.vue'
import { cityEvents, isJoined } from '../../store'
import { state, isOwner, me, resetDemo, introsOf, introOther, myHostApps, myUnlocks, friends, dex, badges, resetGate, sealedBoxes, openedBoxes } from '../../store'
const myApps = computed(() => myHostApps())
const unlockN = computed(() => myUnlocks().length)
const friendN = computed(() => friends().length)
import { OFFERS } from '../../store/extras'
const tools = [
  { t: '活动配方', d: '一个人也办得起来的有趣活动', url: '/pages/recipes/index' },
  { t: '我们的附近', d: '店周围的人、店和散步路线', url: '/pages/nearby/index' },
  { t: '借场地给手作人', d: '空着的时间借出去，收入分成', url: '/pages/host/index' },
  { t: '跨界联动', d: '和别的空间互相介绍社群、合办活动', url: '/pages/explore/collab' },
  { t: '主理人之间', d: '同城主理人互借场地、互相帮忙', url: '/pages/map/mutual' },
  { t: '社群成员', d: '名单、标签、谁带来了谁', url: '/pages/members/index' },
  { t: '盲盒奖池', d: '社群成员到访时随机抽到的小礼物', url: '/pages/box/index' },
]
const go = (url) => uni.navigateTo({ url })
const myIntros = computed(() => (me.value ? introsOf(me.value.id) : []))
const toggleOffer = (t) => { const m = me.value; if (!m.offers) m.offers = []; const i = m.offers.indexOf(t); i < 0 ? m.offers.push(t) : m.offers.splice(i, 1) }
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
const roles = [{ k: 'owner', t: '主理人' }, { k: 'member', t: '社群成员' }, { k: 'guest', t: '访客' }]
function setRole(k) {
  state.role = k
  if (k === 'member' && !state.members.find((m) => m.id === state.meId)) state.meId = state.members[0].id
}
function switchType(k) {
  if (k === state.type) return
  uni.showModal({ title: `切换为${TEMPLATES[k].label}？`, content: '会换成该类型的示例数据', success: (r) => r.confirm && resetDemo(k) })
}
const boxSealed = computed(() => sealedBoxes().length)
const boxOpened = computed(() => openedBoxes().length)
const dexList = computed(() => dex())
const dexLit = computed(() => dexList.value.filter((d) => d.status === 'lit').length)
const badgeN = computed(() => badges().filter((b) => b.on).length)
const memberNo = computed(() => String(state.members.findIndex((m) => m.id === state.meId) + 1).padStart(3, '0'))
const tickets = computed(() => (me.value ? cityEvents().filter((x) => isJoined(x)) : []))
const regate = () => { resetGate(); uni.reLaunch({ url: '/pages/gate/index' }) }
const reset = () => uni.showModal({ title: '恢复演示数据？', success: (r) => r.confirm && resetDemo() })
</script>
<style>
.host-cta { background: #22252b; color: #ffffff; margin: 24rpx -40rpx 0; padding: 36rpx 40rpx; border: 0; }
.regate { text-align: center; font-size: 24rpx; color: #8a8d94; text-decoration: underline; margin: 28rpx 0 8rpx; }
</style>
