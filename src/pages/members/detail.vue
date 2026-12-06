<template>
  <view v-if="m && isOwner" class="wrap">
    <view class="card row">
      <view class="avatar" style="width:96rpx;height:96rpx;font-size:36rpx">{{ m.name.slice(0, 1) }}</view>
      <view style="flex:1">
        <input class="h2 name-in" v-model="m.name" />
        <view class="muted">{{ m.phone }} · 微信 {{ m.wechat || '未填' }}</view>
        <view class="muted">{{ m.joinedAt }} 加入 · {{ referrerLabel(m.referredBy) }}</view>
      </view>
    </view>

    <view class="card row">
      <view class="stat"><view class="stat-n">{{ m.visits }}</view><view class="muted">到访</view></view>
      <view class="stat"><view class="stat-n">{{ attended.length }}</view><view class="muted">参加活动</view></view>
      <view class="stat"><view class="stat-n">{{ referred.length }}</view><view class="muted">带来新成员</view></view>
      <view class="stat"><view class="stat-n">¥{{ m.spend }}</view><view class="muted">消费</view></view>
    </view>

    <view class="card">
      <view class="between"><text class="label">等级</text><text class="muted">仅主理人可见</text></view>
      <view><text v-for="t in tpl.tiers" :key="t" :class="['tag', m.tier === t && 'on']" @click="m.tier = t">{{ t }}</text></view>
      <view class="label">标签</view>
      <view>
        <text v-for="t in allTags" :key="t" :class="['tag', m.tags.includes(t) && 'on']" @click="toggle(t)">#{{ t }}</text>
      </view>
      <view class="row"><input class="input" style="flex:1;margin:0" v-model="newTag" placeholder="新标签" /><button class="btn small" style="margin-left:16rpx" @click="addTag">添加</button></view>
    </view>

    <view class="card">
      <view class="label">{{ tpl.label }}专属信息（选填）</view>
      <view v-for="f in tpl.fields" :key="f.key">
        <view class="label">{{ f.label }}</view>
        <input class="input" :value="m.extra[f.key] || ''" @input="m.extra[f.key] = $event.detail.value" placeholder="未填" />
      </view>
      <view class="label">备注</view>
      <textarea class="textarea" style="height:160rpx" v-model="m.notes" placeholder="只有主理人看得到" />
    </view>

    <view class="card">
      <view class="between"><text class="label">可以分享</text><text class="muted">办活动时可以请 TA 帮忙</text></view>
      <view><text v-for="t in OFFERS" :key="t" :class="['tag', (m.offers || []).includes(t) && 'on']" @click="toggleOffer(t)">{{ t }}</text></view>
    </view>

    <view class="card">
      <view class="between"><text class="label">熟面孔</text><text class="link" @click="go('/pages/members/intro?a=' + m.id)">牵线介绍 ›</text></view>
      <view v-for="x in faces" :key="x.m.id" class="between" style="padding:8rpx 0" @click="open(x.m.id)">
        <text>{{ x.m.name }}</text><text class="muted">一起到场 {{ x.n }} 次</text>
      </view>
      <view v-if="!faces.length" class="muted">还没和谁一起到场过。下次活动可以安排 TA 和老朋友坐一桌。</view>
      <view v-for="i in intros" :key="i.id" class="intro">
        <text>你介绍 TA 认识了 <text style="font-weight:600">{{ introOther(i, m.id)?.name }}</text></text>
        <text class="muted">{{ i.at.slice(5) }} · {{ i.met ? '已经见过' : '还没见面' }}</text>
        <view v-if="i.why" class="muted">“{{ i.why }}”</view>
      </view>
    </view>

    <view class="card">
      <view class="label">推荐关系</view>
      <view>由 <text style="font-weight:600">{{ referrerLabel(m.referredBy) }}</text> 带来</view>
      <view v-if="referred.length" style="margin-top:12rpx">
        <view class="muted">TA 邀请了：</view>
        <text v-for="r in referred" :key="r.id" class="tag" @click="open(r.id)">{{ r.name }}</text>
      </view>
    </view>

    <view class="card">
      <view class="between"><text class="label">预约记录</text><text v-if="noshows" class="muted">爽约 {{ noshows }} 次</text></view>
      <view v-for="b in bookings" :key="b.id" class="between" style="padding:8rpx 0">
        <text>{{ bookingTypeById(b.typeId)?.name }} · {{ b.party }} 人</text><text class="muted">{{ b.date }} {{ b.time }} · {{ S[b.status].label }}</text>
      </view>
      <view v-if="!bookings.length" class="muted">暂无</view>
    </view>

    <view class="card">
      <view class="label">活动记录</view>
      <view v-for="e in attended" :key="e.id" class="between" style="padding:8rpx 0">
        <text>{{ e.title }}</text><text class="muted">{{ e.date }} · {{ myReg(e, m.id).checkedIn ? '已到场' : myReg(e, m.id).status === 'waitlist' ? '候补' : '已报名' }}</text>
      </view>
      <view v-if="!attended.length" class="muted">暂无</view>
    </view>
  </view>
  <view v-else class="wrap"><view class="banner">成员档案只有主理人能查看。</view></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { OFFERS } from '../../store/extras'
import { coAttended, introsOf, introOther } from '../../store'
import { state, tpl, isOwner, memberById, referrerLabel, referredMembers, myReg, bookingsOf, bookingTypeById, BOOKING_STATUS as S } from '../../store'
const id = ref(''), newTag = ref('')
onLoad((q) => (id.value = q.id))
const m = computed(() => memberById(id.value))
const bookings = computed(() => bookingsOf(m.value.id))
const noshows = computed(() => bookings.value.filter((b) => b.status === 'noshow').length)
const referred = computed(() => referredMembers(m.value))
const attended = computed(() => state.events.filter((e) => myReg(e, m.value.id)))
const allTags = computed(() => [...new Set([...tpl.value.tags, ...state.members.flatMap((x) => x.tags)])])
const toggle = (t) => { const i = m.value.tags.indexOf(t); i < 0 ? m.value.tags.push(t) : m.value.tags.splice(i, 1) }
const addTag = () => { const t = newTag.value.trim(); if (t && !m.value.tags.includes(t)) m.value.tags.push(t); newTag.value = '' }
const faces = computed(() => coAttended(m.value.id).slice(0, 5))
const intros = computed(() => introsOf(m.value.id))
const toggleOffer = (t) => { if (!m.value.offers) m.value.offers = []; const i = m.value.offers.indexOf(t); i < 0 ? m.value.offers.push(t) : m.value.offers.splice(i, 1) }
const go = (url) => uni.navigateTo({ url })
const open = (rid) => uni.navigateTo({ url: '/pages/members/detail?id=' + rid })
</script>

<style>
.intro { border-top: 1px solid #f1ebe2; padding-top: 14rpx; margin-top: 14rpx; display: flex; flex-direction: column; }
.name-in { margin: 0; padding: 0; height: 52rpx; }
</style>
