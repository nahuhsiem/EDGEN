<template>
  <view class="wrap">
    <!-- 主理人：别人想借我的空间 -->
    <block v-if="isOwner">
      <view class="en kicker">open your space · <text class="zh">借场地</text></view>
      <view class="h1">把空着的时间，借给有手艺的人</view>
      <view class="body" style="color:#555555;margin:12rpx 0">会针织、做手工、讲书、做饭的人，很多没有自己的空间。借给他们办活动，收入按比例分成（默认一半一半，可以谈）。空间多了人气，社群多了新面孔。</view>
      <view class="card">
        <view class="between"><text style="font-weight:600">开放借用</text><switch :checked="state.lend.enabled" @change="state.lend.enabled = $event.detail.value" color="#12365a" /></view>
        <view class="label">什么时候可以借</view><input class="input" v-model="state.lend.when" />
        <view class="label">最多容纳</view><input class="input" type="number" :value="state.lend.cap" @input="state.lend.cap = Number($event.detail.value) || 1" />
        <view class="label">空间介绍（借用的人会看到）</view><textarea class="textarea" style="height:140rpx" v-model="state.lend.note" />
      </view>
      <view class="sec"><text class="sec-t">借场地申请</text></view>
      <view v-for="h in forMe" :key="h.id" class="card" @click="open(h.id)">
        <view class="between"><text class="h2" style="margin:0">{{ h.title }}</text><text :class="['tag', h.status === 'agreed' ? 'ok' : 'warn']">{{ S[h.status] }}</text></view>
        <view class="muted">{{ name(h.by) }} · {{ h.date.slice(5) }} {{ h.time }} · {{ h.capacity }} 人 · ¥{{ h.price }}/人</view>
        <view class="muted">分成：TA {{ h.split }}% · 空间 {{ 100 - h.split }}%</view>
      </view>
      <view v-if="!forMe.length" class="muted">还没有人申请</view>
    </block>

    <!-- 社群成员：借别人的空间办自己的活动 -->
    <block v-else>
      <view class="en kicker">host your own · <text class="zh">借空间办活动</text></view>
      <view class="h1">你会的事，也可以办成一场活动</view>
      <view class="body" style="color:#555555;margin:12rpx 0">没有自己的店也没关系。挑一个喜欢的空间，申请借用时段，报名费按比例分成，默认一半一半，和主理人商量着定。</view>

      <block v-if="mine.length">
        <view class="sec"><text class="sec-t">我发起的</text></view>
        <view v-for="h in mine" :key="h.id" class="card" @click="open(h.id)">
          <view class="between"><text class="h2" style="margin:0">{{ h.title }}</text><text :class="['tag', h.status === 'agreed' ? 'ok' : h.status === 'countered' ? 'moon' : 'warn']">{{ S[h.status] }}</text></view>
          <view class="muted">在{{ short(h.space) }} · {{ h.date.slice(5) }} {{ h.time }} · 你 {{ h.split }}% / 空间 {{ 100 - h.split }}%</view>
        </view>
      </block>

      <view class="sec"><text class="sec-t">可以借的空间</text></view>
      <view v-for="t in spaces" :key="t" class="card" @click="go('/pages/host/apply?space=' + t)">
        <view class="between"><view><view class="en x-k">{{ SAMPLE_TAG }} · {{ dist(t) }} km</view><view class="h2" style="margin:4rpx 0">{{ short(t) }}</view></view><text class="link">申请 ›</text></view>
        <view class="muted">{{ lendInfo(t).when }} · 最多 {{ lendInfo(t).cap }} 人</view>
        <view class="muted">{{ lendInfo(t).note }}</view>
      </view>
      <view v-if="state.role === 'guest'" class="banner">先加入一个空间的社群，就可以申请借用。</view>
    </block>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { state, isOwner, myHostApps, hostAppsForMe, lendInfo, spaceShort, authorName, HOST_STATUS as S } from '../../store'
import { TEMPLATES, TYPE_KEYS, SAMPLE_TAG } from '../../store/templates'
import { km, ME_POS, spacePos } from '../../store/collab'
const forMe = computed(() => hostAppsForMe())
const mine = computed(() => myHostApps())
const spaces = computed(() => TYPE_KEYS.filter((t) => lendInfo(t).enabled).sort((a, b) => dist(a) - dist(b)))
const dist = (t) => Math.round(km(ME_POS, spacePos(t)) * 10) / 10
const short = (t) => spaceShort(t)
const name = (id) => authorName(id)
const go = (url) => uni.navigateTo({ url })
const open = (id) => go('/pages/host/detail?id=' + id)
</script>
<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #12365a; margin-top: 24rpx; }
.x-k { font-size: 22rpx; color: #12365a; }
</style>
