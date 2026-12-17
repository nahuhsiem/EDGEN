<template>
  <view v-if="ev" class="wrap">
    <view v-if="state.preview" class="pv" @click="backToOwner"><text>你正在用朋友的眼睛看</text><text class="pv-l">回到主理人视角</text></view>
    <image class="ev-cover" :src="coverOf(ev)" mode="aspectFill" @error="imgFail(coverOf(ev))" />
    <view class="card" style="border-top:0">
      <view class="between"><text class="h1">{{ ev.title }}</text></view>
      <view v-if="ev.suit" class="suit"><text class="suit-k">适合</text>{{ ev.suit }}</view>
      <view class="gap" />
      <view><text v-if="ev.membersOnly" class="tag">仅社群成员</text><text v-if="ev.allowPlusOne" class="tag">可带 1 位朋友</text><text class="tag">{{ ev.price ? '¥' + ev.price : '免费' }}</text><text v-if="ev.kp" class="tag">留念票 {{ yuan(ev.kp.price) }}</text><text v-if="past" class="tag">已结束</text></view>
      <view class="muted">{{ ev.date }} {{ wk }} {{ ev.time }} · {{ ev.place }}</view>
      <view class="muted">{{ state.space.name }}<text v-if="state.space.district"> · {{ state.space.district }}</text></view>
      <view v-if="isReal && state.space.address" class="muted">{{ state.space.address }}<text class="copy" @click="copyAddr">复制地址</text></view>
      <view class="gap" />
      <view v-if="ev.desc" class="body">{{ ev.desc }}</view>
      <view v-if="ev.desc" class="gap" />
      <view v-if="isRemote" class="muted">限 {{ ev.capacity }} 位<text v-if="seatNote"> · {{ seatNote }}</text></view>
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
          <text v-if="iceOn" class="link" @click="toIce">破冰卡</text>
          <text v-if="keepOk" class="link" @click="toMake">{{ keptHost ? '月光标本' : '做月光标本' }}</text>
        </view>
        <view v-if="iceOn && ev.iceOff" class="muted ice-off-n">破冰卡里自己写的卡，有 {{ ev.iceOff }} 张没通过微信的内容检查，没有放进去。可以在「编辑」里改一改。</view>
      </block>
      <view v-else class="row" style="gap:20rpx; margin-bottom:24rpx">
        <button class="btn" style="flex:1" @click="go('/pages/events/checkin?id=' + ev.id)">现场签到</button>
        <button class="btn ghost" style="flex:1" @click="copyLink">复制活动链接</button>
      </view>
      <view v-if="!isOwn && keepOk" class="acts keep-acts"><text class="link" @click="toMake">{{ keptHost ? '月光标本' : '做月光标本' }}</text><text class="muted">{{ keptHost ? '已经送给签到过的人' : '挑一张照片、写一句话，送给签到过的人' }}</text></view>
      <view class="sec"><text class="sec-t">报名名单</text><text class="muted">签到 {{ checked }}/{{ confirmed.length }}</text></view>
      <!-- 留念票、付款（0.24 起）：谁选了、付没付、给没给，主理人自己点着记 -->
      <view v-if="money" class="muted kp-sum">{{ money }}</view>
      <view v-if="kpWarn" class="muted kp-warn">{{ kpWarn }}</view>
      <view v-for="r in ev.registrations" :key="r.memberId" class="card between" @click="go('/pages/members/detail?id=' + r.memberId)">
        <view class="row" style="flex:1;min-width:0">
          <view class="avatar">{{ name(r.memberId).slice(0, 1) }}</view>
          <view style="flex:1;min-width:0">
            <view>{{ name(r.memberId) }}<text v-if="r.plusOne" class="muted"> +1</text></view>
            <view class="muted">票号 {{ r.code }}</view>
            <view v-if="answerOf(ev, r)" class="ans-l">{{ answerOf(ev, r) }}</view>
            <view v-if="ev.kp || regTotal(ev, r) > 0 || r.kp || r.paid" class="kpm">
              <text v-if="ev.kp" :class="['kpm-t', (r.kp || r.kw) && 'on']" @click.stop="mark(r, 'kp')">{{ kpKind(r) }}</text>
              <text v-if="regTotal(ev, r) > 0 || r.paid" :class="['kpm-t', r.paid && 'on']" @click.stop="mark(r, 'paid')">{{ r.paid ? '已付' : '未付' }}</text>
              <text v-if="r.kp" :class="['kpm-t', r.gave && 'on']" @click.stop="mark(r, 'gave')">{{ r.gave ? '已给' : '未给' }}</text>
            </view>
            <view v-if="r.kx && !r.kp && !r.kw" class="muted">想要留念票，轮到 TA 时没有了</view>
          </view>
        </view>
        <text :class="['tag', r.status === 'waitlist' ? 'warn' : r.checkedIn ? 'ok' : '']">{{ r.status === 'waitlist' ? '候补' : r.checkedIn ? '已签到' : '未签到' }}</text>
      </view>
      <view v-if="ev.ask && ev.registrations.length && !anyAnswer" class="muted ans-none">你问的「{{ ev.ask }}」，朋友回答了会写在名字下面，只有你看得到。</view>
      <view v-if="!ev.registrations.length" class="card muted">{{ !isOwn ? '还没有人报名' : net.on ? '还没有人报名。把活动转发出去；朋友报名后，名字会自己出现在这里。' : '还没有人报名。把活动转发出去；朋友报名后会发回一张卡片，你点开它，名字就记在这里。' }}</view>
      <view v-if="isOwn && wlNote" class="muted wl-note">{{ wlNote }}</view>
      <view v-if="isOwn" class="card">
        <view class="label" style="margin-top:0">微信里说要来的人，在这里记一笔</view>
        <view class="row">
          <input class="input add-in" v-model="addName" placeholder="名字" maxlength="20" @confirm="addOne" />
          <text :class="['tag', addPlus && 'on']" style="margin:0 24rpx" @click="addPlus = !addPlus">+1</text>
          <text v-if="ev.kp" :class="['tag', addKp && 'on']" style="margin:0 24rpx 0 0" @click="addKp = !addKp">留念票</text>
          <button class="btn small" @click="addOne">记上</button>
        </view>
      </view>
    </block>

    <!-- 真实空间里的客人：留个名字就报名，再把报名发给主理人 -->
    <block v-else-if="isRemote">
      <block v-if="state.gone || ev.cancelled">
        <view class="banner">{{ state.gone ? '主理人已经把这家空间从得月上拿掉了。' : '主理人取消了这场活动。' }}</view>
        <view v-if="!state.gone" class="acts"><text class="link" @click="toHome">{{ shortName(state.space.name) }} · 进店看看</text></view>
      </block>
      <block v-else-if="reg && !signing">
        <!-- 签到了：票号换成一句欢迎和那天的月亮 -->
        <view v-if="reg.checkedIn" class="card ticket">
          <view class="muted">已签到</view>
          <Welcome small :name="me ? me.name : ''" :date="ev.date" :time="ev.time" />
        </view>
        <view v-else class="card ticket">
          <view class="muted">{{ reg.status === 'confirmed' ? '我的入场票' : '候补中' }}</view>
          <view class="code">{{ reg.code }}</view>
          <view class="muted">{{ me ? me.name : '' }}<text v-if="reg.plusOne"> · 带 1 位朋友</text><text v-if="reg.status === 'confirmed'"> · 到场把票号给主理人看</text></view>
          <view v-if="!past && reg.status === 'confirmed'" class="tk-qr-l"><text class="link" @click="go('/pages/ticket/index?id=own-' + ev.id)">出示二维码</text></view>
        </view>
        <KpLine :ev="ev" :reg="reg" />
        <view v-if="keepMine" class="keep-in" @click="toMyKeep"><text class="keep-in-t">主理人送来一份月光标本</text><text class="link">打开看看</text></view>
        <!-- 已经签到了：下面这些「有没有告诉主理人」的话就不用说了 -->
        <view v-if="reg.checkedIn" />
        <!-- 连着云：报名已经在主理人的名单上了，不用再发卡片 -->
        <view v-else-if="sent" class="tell">
          <view class="tell-t">{{ reg.status === 'confirmed' ? '主理人已经收到' : '名额满了，你排在候补' }}</view>
          <view class="muted">{{ reg.status === 'confirmed' ? '你的名字已经在名单上了，不用再另外告诉 TA。' : '有人取消会按顺序补上。补上以后，这里会变成入场票。' }}</view>
        </view>
        <!-- 没连云、没发出去，或者主理人那边还是旧版本：照旧把报名卡片发给主理人 -->
        <view v-else class="tell">
          <view class="tell-t">{{ waiting ? '还没发出去' : reg.told ? '已发给主理人' : '还差一步：告诉主理人' }}</view>
          <view class="muted">{{ waiting ? '网络好了会自动再发。着急的话，也可以把这张报名卡片发给主理人。' : reg.told ? '主理人点开那张卡片，你就在名单上了。名额满了的话，TA 会在微信里告诉你。没发成可以再发一次。' : '把这张报名卡片发给主理人，或者发到 TA 在的群里。TA 点开，你的名字就在名单上了。' }}</view>
          <button :class="['btn', reg.told && 'ghost']" style="margin-top:28rpx" open-type="share" data-kind="reg" @click="shareTap('reg')">{{ reg.told ? '再发一次' : '发给主理人' }}</button>
        </view>
        <AskBox :ev="ev" :reg="reg" />
        <view class="acts">
          <text v-if="iceToday && reg.status === 'confirmed'" class="link" @click="toIce">破冰卡</text>
          <text class="link" @click="go('/pages/dex/index')">看我的拼图</text>
          <text class="link" @click="toHome">进店看看</text>
          <text v-if="!reg.checkedIn" class="link" @click="doCancel">取消报名</text>
        </view>
      </block>
      <block v-else-if="past">
        <view class="banner">这场已经结束了。</view>
        <view class="acts"><text class="link" @click="toHome">{{ shortName(state.space.name) }} · 进店看看</text></view>
      </block>
      <block v-else>
        <view v-if="ev.dropped" class="banner">你在这场的报名已经不在名单上了。可以重新报名，或者问问主理人。</view>
        <view class="card">
          <view class="label" style="margin-top:0">怎么称呼你（主理人会看到）</view>
          <input class="input" v-model="myName" placeholder="名字" maxlength="20" />
        </view>
        <view v-if="ev.allowPlusOne" class="card between">
          <text>带 1 位朋友（+1）</text><switch :checked="plusOne" @change="plusOne = $event.detail.value" color="#a85a64" />
        </view>
        <KpPick v-model="wantKp" :ev="ev" :plus-one="plusOne && !!ev.allowPlusOne" :full="willWait" />
        <view v-if="ev.ask && !started" class="card">
          <view class="label" style="margin-top:0">主理人想问</view>
          <view class="ask-q">{{ ev.ask }}</view>
          <textarea class="textarea" v-model="ansDraft" maxlength="100" placeholder="可以不填" />
          <view class="muted">只有主理人看得到</view>
        </view>
        <button :class="['btn', (!canSign || signing) && 'off']" @click="doSignUp">{{ signing ? '正在报名…' : '报名' }}</button>
        <view class="acts">
          <text class="link" @click="toHome">{{ shortName(state.space.name) }} · 进店看看</text>
          <button class="link-btn" open-type="share" data-kind="event" @click="shareTap('event')">转发给朋友</button>
        </view>
      </block>
    </block>

    <!-- 示例空间里的社群成员 / 访客 -->
    <block v-else>
      <block v-if="reg">
        <view v-if="reg.checkedIn" class="card ticket">
          <view class="muted">已签到</view>
          <Welcome small :name="me ? me.name : ''" :date="ev.date" :time="ev.time" />
        </view>
        <view v-else class="card ticket">
          <view class="muted">{{ reg.status === 'confirmed' ? '我的入场票' : '候补中：有人取消会自动补位' }}</view>
          <view class="code">{{ reg.code }}</view>
          <view class="muted">到场出示票号给主理人签到<text v-if="reg.plusOne">（含 1 位同行）</text></view>
          <view class="gap" />
          <button class="btn ghost" @click="doCancel">取消报名</button>
        </view>
        <KpLine :ev="ev" :reg="reg" />
        <view v-if="keepMine" class="keep-in" @click="toMyKeep"><text class="keep-in-t">主理人送来一份月光标本</text><text class="link">打开看看</text></view>
        <AskBox :ev="ev" :reg="reg" />
        <view v-if="iceToday && reg.status === 'confirmed'" class="acts"><text class="link" @click="toIce">破冰卡</text></view>
      </block>
      <block v-else>
        <view v-if="blocked" class="banner">这是仅限社群成员的活动，加入社群后即可报名。</view>
        <view v-if="ev.allowPlusOne && !blocked" class="card between">
          <text>带 1 位朋友（+1）</text><switch :checked="plusOne" @change="plusOne = $event.detail.value" color="#a85a64" />
        </view>
        <KpPick v-if="!blocked && state.role !== 'guest' && !past" v-model="wantKp" :ev="ev" :plus-one="plusOne && !!ev.allowPlusOne" :full="isFull" />
        <view v-if="ev.ask && !started && !blocked && state.role !== 'guest'" class="card">
          <view class="label" style="margin-top:0">主理人想问</view>
          <view class="ask-q">{{ ev.ask }}</view>
          <textarea class="textarea" v-model="ansDraft" maxlength="100" placeholder="可以不填" />
          <view class="muted">只有主理人看得到</view>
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
import { onLoad, onShow, onHide, onUnload, onShareAppMessage } from '@dcloudio/uni-app'
import { state, isOwner, isOwn, isReal, isRemote, shortName, me, eventById, memberById, seatsUsed, waitlist, myReg, register, cancel, ymd,
  shareInfo, signUp, addRegByName, previewAsGuest, exitPreview, answerOf, setMyAnswer, hasStarted, yuan, regTotal, kpKind, kpHeld, markReg } from '../../store'
import AskBox from '../../components/AskBox.vue'
import KpPick from '../../components/KpPick.vue'
import KpLine from '../../components/KpLine.vue'
import { iceOf } from '../../store/icebreak'
import { myKeep, hostKeep, fetchMyKeep, fetchHostKeep } from '../../store/keep'
import Welcome from '../../components/Welcome.vue'
import { showFlash } from '../../store/flash'
import { net, pull, settle, joinQueued } from '../../store/sync'
import { firstShown, imgFail } from '../../store/img'
import { warm } from '../../store/cloud'
import { reopen } from '../../store/nav'
// #ifdef H5
import ShareSheet from '../../components/ShareSheet.vue'
// #endif
// 照片显示不出来（比如云上已经删了）就用下一张，最后是生成的插画
const coverOf = (e) => firstShown([e.cover, state.space.cover], art('ev-' + e.id, state.type, 0.66))
// 转发这一场时卡片上用的封面：云上的照片先下载好一份
const warmCover = () => { const e = eventById(id.value); warm((e && e.cover) || state.space.cover) }
const ansDraft = ref('')
const id = ref(''), plusOne = ref(false), myName = ref((me.value && me.value.name) || state.g.profile.name || ''), addName = ref(''), addPlus = ref(false), sheet = ref(null), signing = ref(false)
// 留念票（0.24 起）：报名时选了留念票；主理人手记时选了留念票
const wantKp = ref(false), addKp = ref(false)
onLoad((q) => (id.value = q.id))
// 从卡片直接进来时，这一页前面没有别的页，给一个回主页的入口
const solo = ref(false)
// 连着云的时候：打开这一页就看一眼云上的最新情况。主理人停在这一页，每半分钟再看一眼有没有新的报名
// （最多看十分钟；再久就等下次打开这一页）
let poll = null, polls = 0
const stopPoll = () => { if (poll) { clearInterval(poll); poll = null } }
onShow(() => {
  showFlash(); solo.value = getCurrentPages().length <= 1
  // 主理人打开活动页就是来看名单的：每次都取最新的，不管刚才取没取过
  warmCover()
  // 签到的消息可能是这一眼才取回来的：取回来以后再看一次有没有月光标本
  pull(net.on && isOwn.value).then(() => { warmCover(); peekKeep() })
  peekKeep()
  stopPoll()
  if (net.on && isOwn.value) { polls = 0; poll = setInterval(() => { if (++polls > 20) stopPoll(); else pull(true) }, 30000) }
})
onHide(stopPoll)
onUnload(stopPoll)
const ev = computed(() => eventById(id.value))
const reg = computed(() => (me.value && ev.value ? myReg(ev.value, me.value.id) : null))
const blocked = computed(() => ev.value.membersOnly && state.role === 'guest')
const isFull = computed(() => seatsUsed(ev.value) + 1 + (plusOne.value ? 1 : 0) > ev.value.capacity || waitlist(ev.value).length > 0)
// 真实空间的朋友：按云上说的估一下报了会不会排候补（准数等云端回话）
const willWait = computed(() => {
  const s = ev.value && ev.value.seats
  return !!s && (s.used + 1 + (plusOne.value && ev.value.allowPlusOne ? 1 : 0) > s.cap || s.wait > 0)
})
// 主理人：留念票选了几张、付款记了几位、东西给了几位（只给主理人看）
const money = computed(() => {
  const e = ev.value
  const payers = e.registrations.filter((r) => r.status === 'confirmed' && regTotal(e, r) > 0)
  const parts = []
  if (e.kp) {
    const held = kpHeld(e)
    parts.push(`留念票 已选 ${held} / ${e.kp.n} 张`)
    if (held) parts.push(`已给 ${e.registrations.filter((r) => r.kp && r.gave).length}/${held}`)
  }
  if (payers.length) parts.push(`已付 ${payers.filter((r) => r.paid).length}/${payers.length}`)
  return parts.join(' · ')
})
// 留念票没按主理人说的改（已经有人拿着）、刚才那一笔没记上：说一声
const kpWarn = computed(() => {
  const e = ev.value
  if (!isOwn.value) return ''
  if (e.kpNo) return e.kpNo === 'kpgone' ? '刚才那一笔没记上：留念票已经没有了。' : e.kpNo === 'nokp' ? '刚才那一笔没记上：这场的留念票关掉了。' : '刚才那一笔没记上，名单按云上的显示。'
  if (e.kpNote === 'kept') return '已经有人选了留念票，所以留念票没有关掉。'
  if (e.kpNote === 'raised') return '已经选了留念票的人比你设的张数多，张数按已经选了的算。'
  return ''
})
function mark(r, f) {
  const on = !(f === 'kp' ? r.kp || r.kw : r[f])
  const go = () => { const x = markReg(ev.value, r, f, on); if (!x.ok && x.msg) uni.showToast({ title: x.msg, icon: 'none' }) }
  if (f === 'kp' && !on && r.kp) return uni.showModal({ title: '换回普通票？', content: `${name(r.memberId)} 的留念票会空出来。记得跟 TA 说一声。`, confirmText: '换回', cancelText: '不换', success: (res) => res.confirm && go() })
  go()
}
const confirmed = computed(() => ev.value.registrations.filter((r) => r.status === 'confirmed'))
const anyAnswer = computed(() => ev.value.registrations.some((r) => !!answerOf(ev.value, r)))
// 活动已经开始（当天报名的人就不再问那个问题了）
const started = computed(() => hasStarted(ev.value))
const checked = computed(() => confirmed.value.filter((r) => r.checkedIn).length)
// 破冰卡：主理人随时能打开看看（活动之前是预览）；来的人只在活动当天看得到入口
const iceOn = computed(() => iceOf(ev.value).on)
const iceToday = computed(() => iceOn.value && ev.value.date === ymd(new Date()) && !ev.value.cancelled && !state.gone)
const toIce = () => go('/pages/ice/index?id=own-' + ev.value.id)
// 月光标本（0.24 起）：活动开始以后主理人来做；收到的客人在票下面打开（示例空间记在活动身上）
const keepOk = computed(() => isOwner.value && !state.preview && started.value && !ev.value.cancelled && (isOwn.value ? net.on : !isReal.value))
const keptHost = computed(() => (isOwn.value ? !!hostKeep(state.sid, ev.value.id) : !!ev.value.keep))
const toMake = () => go('/pages/keep/make?id=' + ev.value.id)
const keepMine = computed(() => {
  if (!ev.value || !reg.value || !reg.value.checkedIn || state.preview) return false
  if (isRemote.value) return !!myKeep(state.sid, ev.value.id)
  if (!isReal.value) return !!(ev.value.keep && me.value && (ev.value.keep.to || []).includes(me.value.id))
  return false
})
const toMyKeep = () => go(isRemote.value ? `/pages/keep/view?sid=${state.sid}&eid=${ev.value.id}` : `/pages/keep/view?demo=${ev.value.id}`)
// 打开活动页时看一眼云上：主理人送出去的那份（换了手机也找得回来）；签到过的客人有没有收到
function peekKeep() {
  const e = eventById(id.value)
  if (!e || !net.on || state.preview || !hasStarted(e)) return
  if (isOwn.value) fetchHostKeep(state.sid, e.id)
  else if (isRemote.value && me.value && (myReg(e, me.value.id) || {}).checkedIn) fetchMyKeep(state.sid, e.id)
}
const past = computed(() => ev.value.date < ymd(new Date()))
const canSign = computed(() => !!me.value || !!myName.value.trim())
// 主理人用朋友的眼睛看的时候：这场活动自己在不在云上（在，朋友报名就会直接到名单上）
const previewOnCloud = computed(() => {
  const own = state.preview ? state.g.shelf[state.sid] : null
  const e = own && own.events ? own.events.find((x) => x.id === id.value) : null
  return !!(e && e.cloud)
})
// 我的报名是不是已经在主理人的名单上了；是不是还排着队没发出去
const sent = computed(() => net.on && !!reg.value && (state.preview ? previewOnCloud.value : reg.value.cloud === 1))
const waiting = computed(() => net.on && !state.preview && !!ev.value && joinQueued(state.sid, ev.value.id))
// 客人报名前：云上说还剩多少位置
const seatNote = computed(() => {
  const s = ev.value && ev.value.seats
  if (!s || reg.value || past.value || ev.value.cancelled) return ''
  if (s.used >= s.cap || s.wait > 0) return '已经报满，现在报名排候补'
  // 快满了才提醒；还没有人报的时候不说（「限 2 位 · 还剩 2 位」是废话）
  return s.used > 0 && s.cap - s.used <= 3 ? `还剩 ${s.cap - s.used} 位` : ''
})
// 主理人：候补里有谁不知道自己在候补
const wlNote = computed(() => {
  const w = waitlist(ev.value)
  if (!w.length) return ''
  if (!net.on) return '候补的朋友，手机上显示的还是报名成功。记得在微信里跟 TA 说一声。'
  return w.some((r) => !r.live) ? '候补里有人不是自己在小程序里报的（你手记的，或者发卡片来的），TA 不知道自己排在候补。记得在微信里说一声。' : ''
})
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const wk = computed(() => W[new Date(ev.value.date + 'T00:00:00').getDay()])
const name = (mid) => memberById(mid)?.name || '已移除'
const go = (url) => uni.navigateTo({ url })
const toHome = () => uni.switchTab({ url: '/pages/home/index' })

function doRegister() {
  const r = register(ev.value, me.value.id, plusOne.value, wantKp.value && !!ev.value.kp)
  if (r.ok && ev.value.ask && !started.value && ansDraft.value.trim()) setMyAnswer(ev.value, ansDraft.value)
  if (r.ok) ansDraft.value = ''
  uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
}
async function doSignUp() {
  if (signing.value) return
  const kp = wantKp.value && !!ev.value.kp
  const r = signUp(ev.value, myName.value, plusOne.value, ev.value.ask && !started.value ? ansDraft.value : '', kp)
  if (r.ok) ansDraft.value = ''
  // 没连云（或者是主理人在预览）：和以前一样，票先记在手机上
  if (!r.ok || !net.on || state.preview) return uni.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
  // 连着云：等云端回话，才知道是报上了还是排在候补（等不到就先记在手机上，后面自动再发）
  signing.value = true
  await settle(6000)
  signing.value = false
  const e = ev.value, mine = reg.value
  if (!e) return
  if (!mine) return uni.showToast({ title: e.cancelled ? '这场活动取消了' : '名单已经满了，没有报上', icon: 'none' })
  if (mine.cloud !== 1) return uni.showToast({ title: '先记在手机上了', icon: 'none' })
  if (kp && mine.status === 'confirmed' && !mine.kp) return uni.showToast({ title: '报上了，留念票刚好没有了', icon: 'none' })
  uni.showToast({ title: mine.status === 'waitlist' ? '名额已满，已加入候补' : '报名成功', icon: mine.status === 'waitlist' ? 'none' : 'success' })
}
function doCancel() {
  const content = !isRemote.value ? '' : sent.value ? '位置会让给候补的朋友。' : '如果已经告诉过主理人，记得也跟 TA 说一声。'
  uni.showModal({ title: '取消报名？', content, success: (res) => res.confirm && ev.value && me.value && cancel(ev.value, me.value.id) })
}
function addOne() {
  const r = addRegByName(ev.value, addName.value, addPlus.value, addKp.value && !!ev.value.kp)
  uni.showToast({ title: r.ok ? (r.reg.status === 'waitlist' ? '名额满了，记在候补' : r.kpGone ? '记上了，留念票没有了' : '记上了') : r.msg, icon: 'none' })
  if (r.ok) { addName.value = ''; addPlus.value = false; addKp.value = false }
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
  reopen('/pages/events/detail?id=' + id.value)
}
function backToOwner() {
  exitPreview()
  reopen('/pages/events/detail?id=' + id.value)
}
onShareAppMessage((res) => {
  if (!ev.value) return { title: '得月 WITH MOON', path: '/pages/map/index' }
  if (!isReal.value) return { title: ev.value.title, path: `/pages/events/detail?id=${ev.value.id}&inv=${me.value ? me.value.inviteCode : 'ch_store'}` }
  const kind = res && res.from === 'button' && res.target && res.target.dataset ? res.target.dataset.kind : ''
  if (isRemote.value && (state.gone || ev.value.cancelled)) return state.gone ? { title: '得月 WITH MOON', path: '/pages/map/index' } : shareInfo()
  return shareInfo(ev.value, kind === 'reg' ? reg.value : null)
})
</script>

<style>
.ticket { text-align: center; border: 1px solid #4a3b3d; padding: 40rpx 32rpx; }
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
.suit { margin-top: 14rpx; font-size: 28rpx; line-height: 1.6; color: var(--ink); }
.suit-k { color: var(--stone); font-size: 22rpx; letter-spacing: 4rpx; margin-right: 16rpx; }
.ask-q { font-family: var(--f-title); font-size: 32rpx; line-height: 1.5; margin: 4rpx 0 12rpx; }
.ans-l { margin-top: 8rpx; font-size: 26rpx; line-height: 1.7; color: var(--ink); border-left: 2rpx solid var(--line); padding-left: 16rpx; white-space: pre-wrap; }
.ans-none { margin: 4rpx 0 20rpx; }
.ice-off-n { margin: 0 0 24rpx; line-height: 1.7; }
.keep-in { display: flex; justify-content: space-between; align-items: center; margin: 28rpx 0 8rpx; padding: 32rpx 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--line); }
.keep-in-t { font-family: var(--f-title); font-size: 32rpx; color: var(--ink); }
.keep-acts { margin-top: 0; }
.kp-sum { margin: -8rpx 0 16rpx; }
.kp-warn { margin: 0 0 16rpx; color: #b4472e; line-height: 1.7; }
.kpm { display: flex; flex-wrap: wrap; gap: 8rpx 28rpx; margin-top: 12rpx; }
.kpm-t { font-size: 24rpx; color: var(--stone); border-bottom: 1px solid var(--line); line-height: 1.6; }
.kpm-t.on { color: var(--ink); border-bottom-color: var(--ink); }

</style>
