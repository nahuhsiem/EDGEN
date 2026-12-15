<template>
  <view class="wrap">
    <block v-if="isOwner">
      <input class="input" v-model="q" placeholder="搜索姓名 / 手机 / 备注" />
      <scroll-view scroll-x class="filters">
        <text :class="['tag', !tier && 'on']" @click="tier = ''">全部 {{ state.members.length }}</text>
        <text v-for="t in tpl.tiers" :key="t" :class="['tag', tier === t && 'on']" @click="tier = tier === t ? '' : t">{{ t }} {{ countTier(t) }}</text>
      </scroll-view>
      <scroll-view scroll-x class="filters">
        <text v-for="t in tpl.tags" :key="t" :class="['tag', tag === t && 'on']" @click="tag = tag === t ? '' : t">#{{ t }}</text>
      </scroll-view>
      <view class="muted" style="margin:8rpx 4rpx 16rpx">等级和标签目前只有主理人能看到。</view>
      <view v-for="m in list" :key="m.id" class="card row" @click="go('/pages/members/detail?id=' + m.id)">
        <view class="avatar">{{ m.name.slice(0, 1) }}</view>
        <view style="flex:1; min-width:0">
          <view class="between"><text style="font-weight:600;flex:1;min-width:0">{{ m.name }}</text><text class="tag" style="flex-shrink:0;margin-left:20rpx;margin-right:0">{{ m.tier }}</text></view>
          <view class="muted">到访 {{ m.visits }} 次<text v-if="m.referredBy || !isReal"> · {{ referrerLabel(m.referredBy) }}</text></view>
          <view style="margin-top:8rpx"><text v-for="t in m.tags" :key="t" class="tag">#{{ t }}</text></view>
        </view>
      </view>
      <view v-if="!list.length" class="muted">{{ state.members.length ? '没有符合条件的社群成员' : '还没有社群成员。有人报名活动，或者你在下面记一笔，就会出现在这里。' }}</view>
      <view v-if="isReal" class="card" style="margin-top:32rpx">
        <view class="label" style="margin-top:0">认识的熟客，先记下来</view>
        <view class="row">
          <input class="input" style="flex:1;margin:0" v-model="newName" placeholder="名字" maxlength="20" @confirm="addOne" />
          <button class="btn small" style="margin-left:24rpx" @click="addOne">记上</button>
        </view>
      </view>
    </block>

    <block v-else-if="me">
      <view class="card row">
        <view class="avatar" style="width:96rpx;height:96rpx">{{ me.name.slice(0, 1) }}</view>
        <view>
          <view class="h2" style="margin:0">{{ me.name }}</view>
          <view class="muted">{{ state.space.name }} 社群成员 · {{ me.joinedAt }} 加入</view>
        </view>
      </view>
      <view class="sec"><text class="sec-t">我报名的活动</text></view>
      <view v-for="e in myEvents" :key="e.id" class="card" @click="go('/pages/events/detail?id=' + e.id)">
        <view class="h2">{{ e.title }}</view>
        <view class="muted">{{ e.date }} {{ e.time }}</view>
      </view>
      <view v-if="!myEvents.length" class="muted">还没有报名活动</view>
      <view class="gap" />
      <button class="btn ghost" @click="go('/pages/invite/index')">邀请朋友加入</button>
    </block>

    <view v-else class="card">
      <view class="h2">加入后可以看到社群成员信息</view>
      <button class="btn" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { state, tpl, isOwner, isReal, me, referrerLabel, myReg, addMember } from '../../store'
const q = ref(''), tier = ref(''), tag = ref(''), newName = ref('')
function addOne() {
  const n = newName.value.trim()
  if (!n) return uni.showToast({ title: '写一下名字', icon: 'none' })
  if (state.members.some((m) => m.name === n)) return uni.showToast({ title: `${n} 已经在名单里了`, icon: 'none' })
  addMember({ name: n })
  newName.value = ''
}
const countTier = (t) => state.members.filter((m) => m.tier === t).length
const list = computed(() =>
  state.members
    .filter((m) => !tier.value || m.tier === tier.value)
    .filter((m) => !tag.value || m.tags.includes(tag.value))
    .filter((m) => !q.value || [m.name, m.phone, m.notes].join(' ').includes(q.value))
    .sort((a, b) => b.visits - a.visits)
)
const myEvents = computed(() => state.events.filter((e) => me.value && myReg(e, me.value.id)))
const go = (url) => uni.navigateTo({ url })
</script>

<style>
.filters { white-space: nowrap; margin-bottom: 6rpx; }
</style>
