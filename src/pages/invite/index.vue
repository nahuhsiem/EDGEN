<template>
  <view class="wrap">
    <block v-if="isOwner">
      <view class="muted" style="margin:0 4rpx 20rpx">每个渠道、每位社群成员都有自己的邀请链接。新成员从哪里来、谁带来的，自动记录。</view>
      <view class="sec"><text class="sec-t">渠道链接</text></view>
      <view v-for="c in state.channels" :key="c.code" class="card between">
        <view><view style="font-weight:600">{{ c.label }}</view><view class="muted">带来 {{ count(c.code) }} 位</view></view>
        <button class="btn small ghost" @click="copy(c.code)">复制链接</button>
      </view>
      <view class="card row">
        <input class="input" style="flex:1;margin:0" v-model="label" placeholder="新渠道，比如：大众点评、展签二维码" />
        <button class="btn small" style="margin-left:16rpx" :disabled="!label" @click="newChannel">生成</button>
      </view>

      <view class="sec"><text class="sec-t">谁带来的人最多</text></view>
      <view v-for="(m, i) in top" :key="m.id" class="card between" @click="go('/pages/members/detail?id=' + m.id)">
        <view class="row"><text class="rank">{{ i + 1 }}</text><view class="avatar">{{ m.name.slice(0, 1) }}</view><text>{{ m.name }}</text></view>
        <text class="muted">邀请 {{ count(m.inviteCode) }} 位</text>
      </view>
      <view v-if="!top.length" class="muted">还没有社群成员邀请过别人</view>
    </block>

    <block v-else-if="me">
      <view class="card" style="text-align:center">
        <view class="h2">邀请朋友加入 {{ state.space.name }}</view>
        <view class="muted">在微信里点右上角「转发」，或复制下面的链接。朋友通过你的链接加入，会记作由你邀请。</view>
        <view class="gap" />
        <view class="input" style="word-break:break-all">{{ inviteLink(me.inviteCode) }}</view>
        <button class="btn" @click="copy(me.inviteCode)">复制邀请链接</button>
        <view class="gap" />
        <view class="muted">你已经邀请了 {{ count(me.inviteCode) }} 位朋友</view>
      </view>
    </block>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { state, isOwner, me, addChannel, inviteLink } from '../../store'
const label = ref('')
const count = (code) => state.members.filter((m) => m.referredBy === code).length
const top = computed(() => state.members.filter((m) => count(m.inviteCode) > 0).sort((a, b) => count(b.inviteCode) - count(a.inviteCode)).slice(0, 10))
const copy = (code) => uni.setClipboardData({ data: inviteLink(code) })
const newChannel = () => { addChannel(label.value); label.value = '' }
const go = (url) => uni.navigateTo({ url })
onShareAppMessage(() => ({ title: `邀请你加入 ${state.space.name}`, path: '/' + inviteLink(me.value ? me.value.inviteCode : 'ch_store') }))
</script>

<style>
.rank { width: 40rpx; color: #2b2620; font-weight: 600; }
</style>
