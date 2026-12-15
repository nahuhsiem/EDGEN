<template>
  <view v-if="ev" class="wrap">
    <image class="ev-cover" :src="coverOf(ev)" mode="aspectFill" />
    <view class="card" style="border-top:0">
      <view class="between"><text class="h1">{{ ev.title }}</text></view>
      <view class="gap" />
      <view><text v-if="ev.membersOnly" class="tag">仅社群成员</text><text v-if="ev.allowPlusOne" class="tag">可带 1 位朋友</text><text class="tag">{{ ev.price ? '¥' + ev.price : '免费' }}</text></view>
      <view class="muted">{{ ev.date }} {{ ev.time }} · {{ ev.place }}</view>
      <view class="muted">{{ state.space.name }} · {{ state.space.district }}</view>
      <view class="gap" />
      <view class="body">{{ ev.desc }}</view>
      <view class="gap" />
      <view class="muted">已确认 {{ seatsUsed(ev) }}/{{ ev.capacity }} 位<text v-if="waitlist(ev).length">，候补 {{ waitlist(ev).length }} 位</text></view>
    </view>

    <!-- 主理人视角 -->
    <block v-if="isOwner">
      <view class="row" style="gap:20rpx; margin-bottom:24rpx">
        <button class="btn" style="flex:1" @click="go('/pages/events/checkin?id=' + ev.id)">现场签到</button>
        <button class="btn ghost" style="flex:1" @click="copyLink">复制活动链接</button>
      </view>
      <view class="sec"><text class="sec-t">报名名单</text><text class="muted">签到 {{ checked }}/{{ confirmed.length }}</text></view>
      <view v-for="r in ev.registrations" :key="r.memberId" class="card between" @click="go('/pages/members/detail?id=' + r.memberId)">
        <view class="row">
          <view class="avatar">{{ name(r.memberId).slice(0, 1) }}</view>
          <view>
            <view>{{ name(r.memberId) }}<text v-if="r.plusOne" class="muted"> +1</text></view>
            <view class="muted">票号 {{ r.code }}</view>
          </view>
        </view>
        <text :class="['tag', r.status === 'waitlist' ? 'warn' : r.checkedIn ? 'ok' : '']">{{ r.status === 'waitlist' ? '候补' : r.checkedIn ? '已签到' : '未签到' }}</text>
      </view>
      <view v-if="!ev.registrations.length" class="muted">还没有人报名</view>
    </block>

    <!-- 社群成员 / 访客视角 -->
    <block v-else>
      <view v-if="reg" class="card ticket">
        <view class="muted">{{ reg.status === 'confirmed' ? '我的入场票' : '候补中：有人取消会自动补位' }}</view>
        <view class="code">{{ reg.code }}</view>
        <view class="muted">到场出示票号给主理人签到<text v-if="reg.plusOne">（含 1 位同行）</text></view>
        <view v-if="reg.checkedIn" class="tag ok" style="margin-top:12rpx">已签到</view>
        <view class="gap" />
        <button class="btn ghost" @click="doCancel">取消报名</button>
      </view>
      <block v-else>
        <view v-if="blocked" class="banner">这是仅限社群成员的活动，加入社群后即可报名。</view>
        <view v-if="ev.allowPlusOne && !blocked" class="card between">
          <text>带 1 位朋友（+1）</text><switch :checked="plusOne" @change="plusOne = $event.detail.value" color="#12365a" />
        </view>
        <button v-if="blocked" class="btn" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
        <button v-else-if="state.role === 'guest'" class="btn" @click="go('/pages/invite/join?inv=ch_store&ev=' + ev.id)">加入社群并报名</button>
        <button v-else class="btn" @click="doRegister">{{ isFull ? '加入候补' : '报名' }}</button>
      </block>
    </block>
  </view>
</template>

<script setup>
import { art } from '../../store/art'
import { ref, computed } from 'vue'
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import { state, isOwner, me, eventById, memberById, seatsUsed, waitlist, myReg, register, cancel } from '../../store'
const coverOf = (e) => e.cover || art('ev-' + e.id, state.type, 0.66)
const id = ref(''), plusOne = ref(false)
onLoad((q) => (id.value = q.id))
const ev = computed(() => eventById(id.value))
const reg = computed(() => (me.value && ev.value ? myReg(ev.value, me.value.id) : null))
const blocked = computed(() => ev.value.membersOnly && state.role === 'guest')
const isFull = computed(() => seatsUsed(ev.value) + 1 + (plusOne.value ? 1 : 0) > ev.value.capacity || waitlist(ev.value).length > 0)
const confirmed = computed(() => ev.value.registrations.filter((r) => r.status === 'confirmed'))
const checked = computed(() => confirmed.value.filter((r) => r.checkedIn).length)
const name = (mid) => memberById(mid)?.name || '已移除'
const go = (url) => uni.navigateTo({ url })

function doRegister() {
  const r = register(ev.value, me.value.id, plusOne.value)
  uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
}
function doCancel() {
  uni.showModal({ title: '取消报名？', success: (res) => res.confirm && cancel(ev.value, me.value.id) })
}
function copyLink() {
  uni.setClipboardData({ data: `pages/events/detail?id=${ev.value.id}` })
}
onShareAppMessage(() => ({
  title: ev.value.title,
  path: `/pages/events/detail?id=${ev.value.id}&inv=${me.value ? me.value.inviteCode : 'ch_store'}`,
}))
</script>

<style>
.ticket { text-align: center; border: 1px solid #3a3a3a; padding: 40rpx 32rpx; }
.code { font-size: 96rpx; letter-spacing: 12rpx; font-weight: 200; margin: 16rpx 0; }
.ev-cover { width: calc(100% + 96rpx); margin: -16rpx -48rpx 0; height: 480rpx; display: block; background: var(--wall); }
</style>
