<template>
  <view v-if="ev" class="wrap">
    <view v-if="state.preview" class="pv" @click="backToOwner"><text>你正在用朋友的眼睛看</text><text class="pv-l">回到主理人视角</text></view>
    <image class="ev-cover" :src="coverOf(ev)" mode="aspectFill" />
    <view class="card" style="border-top:0">
      <view class="between"><text class="h1">{{ ev.title }}</text></view>
      <view class="gap" />
      <view><text v-if="ev.membersOnly" class="tag">仅社群成员</text><text v-if="ev.allowPlusOne" class="tag">可带 1 位朋友</text><text class="tag">{{ ev.price ? '¥' + ev.price : '免费' }}</text><text v-if="past" class="tag">已结束</text></view>
      <view class="muted">{{ ev.date }} {{ wk }} {{ ev.time }} · {{ ev.place }}</view>
      <view class="muted">{{ state.space.name }}<text v-if="state.space.district"> · {{ state.space.district }}</text></view>
      <view v-if="isReal && state.space.address" class="muted">{{ state.space.address }}<text class="copy" @click="copyAddr">复制地址</text></view>
      <view class="gap" />
      <view v-if="ev.desc" class="body">{{ ev.desc }}</view>
      <view v-if="ev.desc" class="gap" />
      <view v-if="isRemote" class="muted">限 {{ ev.capacity }} 位<text v-if="ev.price"> · 费用现场或微信里交给主理人</text></view>
      <view v-else class="muted">已确认 {{ seatsUsed(ev) }}/{{ ev.capacity }} 位<text v-if="waitlist(ev).length">，候补 {{ waitlist(ev).length }} 位</text></view>
    </view>

    <!-- 主理人视角 -->
    <block v-if="isOwner">
      <block v-if="isOwn">
        <button class="btn" open-type="share" data-kind="event" @click="shareTap('event')">转发给朋友或群</button>
        <view class="acts">
          <text class="link" @click="go('/pages/events/checkin?id=' + ev.id)">现场签到</text>
          <text class="link" @click="go('/pages/events/edit?id=' + ev.id)">编辑</text>
          <text class="link" @click="preview">朋友看到的样子</text>
        </view>
      </block>
      <view v-else class="row" style="gap:20rpx; margin-bottom:24rpx">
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
      <view v-if="!ev.registrations.length" class="card muted">{{ isOwn ? '还没有人报名。把活动转发出去；朋友报名后会发回一张卡片，你点开它，名字就记在这里。' : '还没有人报名' }}</view>
      <view v-if="isOwn && waitlist(ev).length" class="muted wl-note">候补的朋友，手机上显示的还是报名成功。记得在微信里跟 TA 说一声。</view>
      <view v-if="isOwn" class="card">
        <view class="label" style="margin-top:0">微信里说要来的人，在这里记一笔</view>
        <view class="row">
          <input class="input add-in" v-model="addName" placeholder="名字" maxlength="20" @confirm="addOne" />
          <text :class="['tag', addPlus && 'on']" style="margin:0 24rpx" @click="addPlus = !addPlus">+1</text>
          <button class="btn small" @click="addOne">记上</button>
        </view>
      </view>
    </block>

    <!-- 真实空间里的客人：留个名字就报名，再把报名发给主理人 -->
    <block v-else-if="isRemote">
      <block v-if="reg">
        <view class="card ticket">
          <view class="muted">{{ reg.status === 'confirmed' ? '我的入场票' : '候补中' }}</view>
          <view class="code">{{ reg.code }}</view>
          <view class="muted">{{ me ? me.name : '' }}<text v-if="reg.plusOne"> · 带 1 位朋友</text> · 到场把票号给主理人看</view>
          <view v-if="!past" class="tk-qr-l"><text class="link" @click="go('/pages/ticket/index?id=own-' + ev.id)">出示二维码</text></view>
        </view>
        <view class="tell">
          <view class="tell-t">{{ reg.told ? '已发给主理人' : '还差一步：告诉主理人' }}</view>
          <view class="muted">{{ reg.told ? '主理人点开那张卡片，你就在名单上了。名额满了的话，TA 会在微信里告诉你。没发成可以再发一次。' : '把这张报名卡片发给主理人，或者发到 TA 在的群里。TA 点开，你的名字就在名单上了。' }}</view>
          <button :class="['btn', reg.told && 'ghost']" style="margin-top:28rpx" open-type="share" data-kind="reg" @click="shareTap('reg')">{{ reg.told ? '再发一次' : '发给主理人' }}</button>
        </view>
        <view class="acts">
          <text class="link" @click="go('/pages/dex/index')">看我的拼图</text>
          <text class="link" @click="toHome">进店看看</text>
          <text class="link" @click="doCancel">取消报名</text>
        </view>
      </block>
      <block v-else-if="past">
        <view class="banner">这场已经结束了。</view>
        <view class="acts"><text class="link" @click="toHome">{{ shortName(state.space.name) }} · 进店看看</text></view>
      </block>
      <block v-else>
        <view class="card">
          <view class="label" style="margin-top:0">怎么称呼你（主理人会看到）</view>
          <input class="input" v-model="myName" placeholder="名字" maxlength="20" />
        </view>
        <view v-if="ev.allowPlusOne" class="card between">
          <text>带 1 位朋友（+1）</text><switch :checked="plusOne" @change="plusOne = $event.detail.value" color="#12365a" />
        </view>
        <button :class="['btn', !canSign && 'off']" @click="doSignUp">报名</button>
        <view class="acts">
          <text class="link" @click="toHome">{{ shortName(state.space.name) }} · 进店看看</text>
          <button class="link-btn" open-type="share" data-kind="event" @click="shareTap('event')">转发给朋友</button>
        </view>
      </block>
    </block>

    <!-- 示例空间里的社群成员 / 访客 -->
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

    <view v-if="solo && (isOwner || !isRemote)" class="acts"><text class="link" @click="toHome">回到空间主页</text></view>
    <!-- #ifdef H5 -->
    <ShareSheet v-if="sheet" :info="sheet" @close="sheet = null" />
    <!-- #endif -->
  </view>
  <view v-else class="wrap"><view class="banner">这场活动已经不在了。</view><view class="acts"><text class="link" @click="toHome">去空间主页</text></view></view>
</template>

<script setup>
import { art } from '../../store/art'
import { ref, computed } from 'vue'
import { onLoad, onShow, onShareAppMessage } from '@dcloudio/uni-app'
import { state, isOwner, isOwn, isReal, isRemote, shortName, me, eventById, memberById, seatsUsed, waitlist, myReg, register, cancel, ymd,
  shareInfo, signUp, addRegByName, previewAsGuest, exitPreview } from '../../store'
import { showFlash } from '../../store/flash'
// #ifdef H5
import ShareSheet from '../../components/ShareSheet.vue'
// #endif
const coverOf = (e) => e.cover || state.space.cover || art('ev-' + e.id, state.type, 0.66)
const id = ref(''), plusOne = ref(false), myName = ref((me.value && me.value.name) || state.g.profile.name || ''), addName = ref(''), addPlus = ref(false), sheet = ref(null)
onLoad((q) => (id.value = q.id))
// 从卡片直接进来时，这一页前面没有别的页，给一个回主页的入口
const solo = ref(false)
onShow(() => { showFlash(); solo.value = getCurrentPages().length <= 1 })
const ev = computed(() => eventById(id.value))
const reg = computed(() => (me.value && ev.value ? myReg(ev.value, me.value.id) : null))
const blocked = computed(() => ev.value.membersOnly && state.role === 'guest')
const isFull = computed(() => seatsUsed(ev.value) + 1 + (plusOne.value ? 1 : 0) > ev.value.capacity || waitlist(ev.value).length > 0)
const confirmed = computed(() => ev.value.registrations.filter((r) => r.status === 'confirmed'))
const checked = computed(() => confirmed.value.filter((r) => r.checkedIn).length)
const past = computed(() => ev.value.date < ymd(new Date()))
const canSign = computed(() => !!me.value || !!myName.value.trim())
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = computed(() => W[new Date(ev.value.date + 'T00:00:00').getDay()])
const name = (mid) => memberById(mid)?.name || '已移除'
const go = (url) => uni.navigateTo({ url })
const toHome = () => uni.switchTab({ url: '/pages/home/index' })

function doRegister() {
  const r = register(ev.value, me.value.id, plusOne.value)
  uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
}
function doSignUp() {
  const r = signUp(ev.value, myName.value, plusOne.value)
  uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
}
function doCancel() {
  uni.showModal({ title: '取消报名？', content: isRemote.value ? '如果已经告诉过主理人，记得也跟 TA 说一声。' : '', success: (res) => res.confirm && cancel(ev.value, me.value.id) })
}
function addOne() {
  const r = addRegByName(ev.value, addName.value, addPlus.value)
  uni.showToast({ title: r.ok ? (r.reg.status === 'waitlist' ? '名额满了，记在候补' : '记上了') : r.msg, icon: 'none' })
  if (r.ok) { addName.value = ''; addPlus.value = false }
}
function copyLink() {
  uni.setClipboardData({ data: `pages/events/detail?id=${ev.value.id}` })
}
const copyAddr = () => uni.setClipboardData({ data: `${state.space.name} ${state.space.address}`, fail: () => uni.showToast({ title: '没复制成', icon: 'none' }) })

// 转发。小程序里按钮自己会打开微信的转发面板；网页演示里用一张模拟的卡片代替
function shareTap(kind) {
  if (kind === 'reg' && reg.value) reg.value.told = true
  // #ifdef H5
  const info = shareInfo(ev.value, kind === 'reg' ? reg.value : null)
  sheet.value = { ...info, image: coverOf(ev.value), sim: kind === 'reg' ? (state.preview ? 'owner' : '') : isOwn.value ? 'friend' : '' }
  // #endif
}
function preview() {
  previewAsGuest(ev.value)
  uni.reLaunch({ url: '/pages/events/detail?id=' + id.value })
}
function backToOwner() {
  exitPreview()
  uni.reLaunch({ url: '/pages/events/detail?id=' + id.value })
}
onShareAppMessage((res) => {
  if (!ev.value) return { title: '得月 WITH MOON', path: '/pages/map/index' }
  if (!isReal.value) return { title: ev.value.title, path: `/pages/events/detail?id=${ev.value.id}&inv=${me.value ? me.value.inviteCode : 'ch_store'}` }
  const kind = res && res.from === 'button' && res.target && res.target.dataset ? res.target.dataset.kind : ''
  return shareInfo(ev.value, kind === 'reg' ? reg.value : null)
})
</script>

<style>
.ticket { text-align: center; border: 1px solid #3a3a3a; padding: 40rpx 32rpx; }
.code { font-size: 96rpx; letter-spacing: 12rpx; font-weight: 200; margin: 16rpx 0; }
.ev-cover { width: calc(100% + 96rpx); margin: -16rpx -48rpx 0; height: 480rpx; display: block; background: var(--wall); }
.wrap > .pv { margin-top: -16rpx; }
.pv + .ev-cover { margin-top: 0; }
.acts { display: flex; flex-wrap: wrap; align-items: center; gap: 24rpx 44rpx; margin: 36rpx 0 8rpx; }
.copy { margin-left: 20rpx; color: var(--moon); border-bottom: 1px solid var(--moon); }
.add-in { flex: 1; margin: 0; }
.wl-note { margin: 4rpx 0 28rpx; }
.tk-qr-l { margin-top: 24rpx; }
.tell { margin: 40rpx 0 8rpx; padding: 36rpx 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--line); }
.tell-t { font-family: var(--f-title); font-size: 36rpx; margin-bottom: 8rpx; }

</style>
