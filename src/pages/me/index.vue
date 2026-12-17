<template>
  <view class="wrap mepage">
    <TopMark />
    <view class="me-head">
      <view class="en me-k">{{ isOwner ? 'host' : me ? 'member · since ' + since : 'guest' }}</view>
      <view class="me-name">{{ headName }}</view>
      <view class="muted">{{ headSub }}<text v-if="state.role === 'guest' && !isReal" class="link" style="margin-left:20rpx" @click="go('/pages/invite/join?inv=ch_store')">加入社群</text></view>
    </view>

    <!-- 0.24.1：聚会时开一局破冰卡，不用空间 -->
    <view class="en me-sec">gathering · 聚会</view>
    <view class="mrow" @click="go('/pages/ice/index?new=1')">
      <text class="ini">I</text>
      <view class="mrow-body"><view class="mrow-t">开一局破冰卡</view><view class="mrow-s">转发到群里，点开就能抽</view></view>
      <text class="caps mrow-en">Icebreaker</text>
    </view>

    <block v-if="tickets.length">
      <view class="en me-sec">tickets · 我的票</view>
      <view v-for="t in tickets" :key="t.id" class="mrow" @click="go('/pages/ticket/index?id=' + t.id)">
        <view class="tk-date"><text class="num tk-dd">{{ t.date.slice(8) }}</text><text class="muted">{{ t.date.slice(5, 7) }} 月</text></view>
        <view class="mrow-body"><view class="mrow-t">{{ t.title }}</view><view class="mrow-s">{{ t.time }} · {{ t.placeName }}</view></view>
        <text class="mrow-go">{{ ticketWait(t) ? '候补' : '看票' }}</text>
      </view>
    </block>

    <block v-if="isOwner">
      <view class="en me-sec">tools · 主理人工具</view>
      <view v-for="t in shownTools" :key="t.url" class="mrow" @click="go(t.url)">
        <text class="ini">{{ t.i }}</text>
        <view class="mrow-body"><view class="mrow-t">{{ t.t }}</view><view class="mrow-s">{{ t.d }}</view></view>
        <text class="caps mrow-en">{{ t.en }}</text>
      </view>
      <view class="mrow" @click="isReal ? go('/pages/space/edit') : (open.space = !open.space)">
        <text class="ini">S</text>
        <view class="mrow-body"><view class="mrow-t">空间资料</view><view class="mrow-s">名称、地址、营业时间、封面照片</view></view>
        <text class="caps mrow-en">Space<text v-if="!isReal"> {{ open.space ? '–' : '+' }}</text></text>
      </view>
      <view v-if="open.space && !isReal" class="fold">
        <view class="label">空间名称</view><input class="input" v-model="state.space.name" />
        <view class="label">城市</view><input class="input" v-model="state.space.city" />
        <view class="label">区域 / 地址</view><input class="input" v-model="state.space.district" />
        <view class="label">营业时间</view><input class="input" v-model="state.space.hours" />
        <view class="label">介绍</view><textarea class="textarea" v-model="state.space.intro" />
        <view class="label">封面照片（空间主页上的大图）</view>
        <image v-if="state.space.cover" class="cover-prev" :src="state.space.cover" mode="aspectFill" />
        <view class="row" style="gap:36rpx;margin:12rpx 0 8rpx"><text class="link" @click="pickSpaceCover">{{ state.space.cover ? '换一张' : '选一张照片' }}</text><text v-if="state.space.cover" class="link" @click="state.space.cover = ''">去掉</text></view>
      </view>
      <!-- 主理人在别家参加活动收到的月光标本：有才显示 -->
      <block v-if="keepAny">
        <view class="en me-sec">yours · 我的</view>
        <view class="mrow" @click="go('/pages/keep/list')">
          <text class="ini">M</text>
          <view class="mrow-body"><view class="mrow-t">我的标本</view><view class="mrow-s">{{ keepSub }}</view></view>
          <text class="caps mrow-en">Specimens</text>
        </view>
      </block>
    </block>

    <block v-else>
      <view class="en me-sec">yours · 我的</view>
      <view class="mrow" @click="go('/pages/dex/index')">
        <text class="ini">P</text>
        <view class="mrow-body"><view class="mrow-t">我的拼图</view><view class="mrow-s">已拼上 {{ dexLit }} 块 · 徽章 {{ badgeN }} 枚</view></view>
        <text class="caps mrow-en">Puzzle</text>
      </view>
      <view class="mrow" @click="go('/pages/keep/list')">
        <text class="ini">M</text>
        <view class="mrow-body"><view class="mrow-t">我的标本</view><view class="mrow-s">{{ keepSub }}</view></view>
        <text class="caps mrow-en">Specimens</text>
      </view>
      <view v-if="!isReal" class="mrow" @click="go('/pages/box/index')">
        <text class="ini">B</text>
        <view class="mrow-body"><view class="mrow-t">我的盲盒</view><view class="mrow-s">{{ boxSealed ? boxSealed + ' 个没拆' : '都拆完了' }}<text v-if="boxOpened"> · 拆开 {{ boxOpened }} 个</text></view></view>
        <text class="caps mrow-en">Blind Box</text>
      </view>
      <block v-if="me && !isReal">
        <view class="mrow" @click="go('/pages/me/trail')">
          <text class="ini">F</text>
          <view class="mrow-body"><view class="mrow-t">我的足迹</view><view class="mrow-s">认识 {{ friendN }} 人</view></view>
          <text class="caps mrow-en">Footprints</text>
        </view>
        <view v-if="myIntros.length" class="mrow" @click="open.intro = !open.intro">
          <text class="ini">I</text>
          <view class="mrow-body"><view class="mrow-t">主理人介绍你认识</view><view class="mrow-s">{{ myIntros.length }} 位<text v-if="unmet"> · {{ unmet }} 位还没见过</text></view></view>
          <text class="caps mrow-en">Introduced {{ open.intro ? '–' : '+' }}</text>
        </view>
        <view v-if="open.intro" class="fold">
          <view v-for="i in myIntros" :key="i.id" class="intro-i">
            <view class="row"><view class="avatar">{{ introOther(i, me.id)?.name.slice(0, 1) }}</view><view style="flex:1;min-width:0"><view>{{ introOther(i, me.id)?.name }}</view><view class="muted">{{ i.why || '主理人觉得你们会聊得来' }}</view></view>
              <text :class="['tag', i.met && 'on']" style="margin:0" @click="i.met = !i.met">{{ i.met ? '见过了' : '见过了？' }}</text></view>
          </view>
        </view>
        <view class="mrow" @click="open.offer = !open.offer">
          <text class="ini">S</text>
          <view class="mrow-body"><view class="mrow-t">我可以分享</view><view class="mrow-s">{{ (me.offers || []).length ? (me.offers || []).join('、') : '主理人办活动时，可能会请你帮忙' }}</view></view>
          <text class="caps mrow-en">Share {{ open.offer ? '–' : '+' }}</text>
        </view>
        <view v-if="open.offer" class="fold">
          <text v-for="t in OFFERS" :key="t" :class="['tag', (me.offers || []).includes(t) && 'on']" @click="toggleOffer(t)">{{ t }}</text>
        </view>
        <view class="mrow" @click="go('/pages/host/index')">
          <text class="ini">H</text>
          <view class="mrow-body"><view class="mrow-t">借空间，办你自己的活动</view><view class="mrow-s">报名费分成，默认一半一半<text v-if="myApps.length"> · 你有 {{ myApps.length }} 个申请</text></view></view>
          <text class="caps mrow-en">Host</text>
        </view>
      </block>
    </block>

    <view class="en me-sec">spaces · 空间</view>
    <view v-for="s in spaces" :key="s.sid" class="mrow" @click="toSpace(s)">
      <text class="ini" :style="initialOf(s.name).script ? '' : 'font-family:var(--f-title);font-size:52rpx'">{{ initialOf(s.name).ch }}</text>
      <view class="mrow-body"><view class="mrow-t">{{ s.name }}</view><view class="mrow-s">{{ s.kind === 'own' ? '你是主理人' : typeTag(s.type, s.kind) }}<text v-if="s.district"> · {{ s.district }}</text></view></view>
      <text class="caps mrow-en">{{ s.cur ? 'Here' : 'Enter' }}</text>
    </view>
    <view class="mrow" @click="go('/pages/space/edit?new=1')">
      <text class="ini">A</text>
      <view class="mrow-body"><view class="mrow-t">添加我的空间</view><view class="mrow-s">你有一家店？放上得月，发活动、转发给朋友</view></view>
      <text class="caps mrow-en">Add</text>
    </view>
    <view v-if="isReal" class="mrow" @click="toDemo">
      <text class="ini">E</text>
      <view class="mrow-body"><view class="mrow-t">看看示例空间</view><view class="mrow-s">六种空间的测试版本，看看得月还能做什么</view></view>
      <text class="caps mrow-en">Examples</text>
    </view>

    <view v-if="isRemote && !state.preview" class="drop"><text class="link" @click="dropSpace">不再保留「{{ shortName }}」</text></view>

    <view v-if="!isReal" class="demo">
      <view class="en me-sec" style="margin-top:0">demo · 演示</view>
      <view class="seg" style="margin:0 0 16rpx">
        <view v-for="r in roles" :key="r.k" :class="['seg-i', state.role === r.k && 'on']" @click="setRole(r.k)">{{ r.t }}</view>
      </view>
      <view class="between"><text class="muted">同一个空间，三种身份看到的不一样</text><text class="link" @click="go('/pages/me/demo')">更多演示设置</text></view>
    </view>
    <view class="muted foot">{{ foot }}</view>
    <PillBar current="me" />
  </view>
</template>

<script setup>
import TopMark from '../../components/TopMark.vue'
import { computed, reactive } from 'vue'
import PillBar from '../../components/PillBar.vue'
import { onShow } from '@dcloudio/uni-app'
import { state, isOwner, isReal, isRemote, me, introsOf, introOther, myHostApps, friends, dex, badges, sealedBoxes, openedBoxes, cityEvents, isJoined, ticketWait, realSpaces, switchSpace, leaveToGate, exitPreview, removeSpace } from '../../store'
import { TEMPLATES, typeTag } from '../../store/templates'
import { initialOf } from '../../store/initials'
import { showFlash } from '../../store/flash'
import { OFFERS } from '../../store/extras'
import { pickCover } from '../../store/img'
import { net, pull, pullKeeps } from '../../store/sync'
import { allKeeps, newestKeep, inSample } from '../../store/keeplist'
// 页脚：版本，和数据现在存在哪里
const foot = computed(() => {
  if (!net.on) return '得月 WITH MOON · 原型 v0.25.0 · 数据只保存在本机'
  const n = state.g.out.length
  return n ? `得月 WITH MOON · v0.25.0 · 有 ${n} 处改动还没同步，联网后自动补上` : '得月 WITH MOON · v0.25.0 · 已连上云端'
})
const pickSpaceCover = async () => { const c = await pickCover(); if (c) state.space.cover = c }
const open = reactive({ space: false, intro: false, offer: false })
const myApps = computed(() => myHostApps())
const friendN = computed(() => friends().length)
const tools = [
  { i: 'R', en: 'Recipes', t: '活动配方', d: '一个人也办得起来的有趣活动', url: '/pages/recipes/index' },
  { i: 'N', en: 'Nearby', t: '我们的附近', d: '店周围的人、店和散步路线', url: '/pages/nearby/index' },
  { i: 'H', en: 'Hosting', t: '借场地给手作人', d: '空着的时间借出去，收入分成', url: '/pages/host/index' },
  { i: 'C', en: 'Collab', t: '跨界联动', d: '和别的空间互相介绍社群、合办活动', url: '/pages/explore/collab' },
  { i: 'O', en: 'Owners', t: '主理人之间', d: '同城主理人互借场地、互相帮忙', url: '/pages/map/mutual' },
  { i: 'M', en: 'Members', t: '社群成员', d: '名单、标签、谁带来了谁', url: '/pages/members/index' },
  { i: 'G', en: 'Gifts', t: '盲盒奖池', d: '社群成员到访时随机抽到的小礼物', url: '/pages/box/index' },
]
const go = (url) => uni.navigateTo({ url })
// 真实空间里先只留用得上的两样；其余的（联动、借场地、互助板、盲盒……）要等接上服务器
const shownTools = computed(() => (isReal.value ? tools.filter((t) => ['Recipes', 'Members'].includes(t.en)) : tools))
const spaces = computed(() => realSpaces())
// 我的标本按这个微信号取（示例里的「我」是假扮的，不问云）
onShow(() => { showFlash(); pull(); if (!inSample()) pullKeeps() })
// 我的标本：不数几份，只说最近的一份是哪天
const keepAny = computed(() => allKeeps().length > 0)
const keepSub = computed(() => {
  const k = newestKeep()
  return k ? `最近一份：${k.title}` : '参加一场活动，这里会留下那天的月亮'
})
function toSpace(s) {
  if (state.preview && s.sid === state.sid) exitPreview()
  else if (!s.cur) switchSpace(s.sid)
  uni.switchTab({ url: '/pages/home/index' })
}
function toDemo() { leaveToGate(); uni.reLaunch({ url: '/pages/gate/index' }) }
// 朋友转来的空间，不想留了
function dropSpace() {
  uni.showModal({
    title: `不再保留「${shortName.value}」？`, content: '你在这里的票，和它在你拼图上的那一块，会一起拿掉。朋友再转发给你，还能重新进来。', confirmText: '拿掉', cancelText: '再想想',
    success: (r) => {
      if (!r.confirm) return
      removeSpace(state.sid)
      if (state.kind) uni.switchTab({ url: '/pages/home/index' })
      else uni.reLaunch({ url: '/pages/gate/index' })
    },
  })
}
const myIntros = computed(() => (me.value ? introsOf(me.value.id) : []))
const unmet = computed(() => myIntros.value.filter((i) => !i.met).length)
const toggleOffer = (t) => { const m = me.value; if (!m.offers) m.offers = []; const i = m.offers.indexOf(t); i < 0 ? m.offers.push(t) : m.offers.splice(i, 1) }
const roles = [{ k: 'owner', t: '主理人' }, { k: 'member', t: '社群成员' }, { k: 'guest', t: '访客' }]
function setRole(k) {
  state.role = k
  if (k === 'member' && !state.members.find((m) => m.id === state.meId)) state.meId = state.members[0].id
}
const shortName = computed(() => state.space.name.replace(/（.*）/, ''))
const since = computed(() => (me.value ? me.value.joinedAt.slice(0, 7).replace('-', '.') : ''))
const headName = computed(() => (isOwner.value ? shortName.value : me.value ? me.value.name : '你好'))
const headSub = computed(() => (isOwner.value ? '你是这里的主理人' : me.value ? `${shortName.value}的社群成员` : isReal.value ? `报名一场活动，${shortName.value}就记得你了` : '你还不是社群成员'))
const boxSealed = computed(() => sealedBoxes().length)
const boxOpened = computed(() => openedBoxes().length)
const dexLit = computed(() => dex().filter((d) => d.status === 'lit').length)
const badgeN = computed(() => badges().filter((b) => b.on).length)
const tickets = computed(() => (me.value ? cityEvents().filter((x) => isJoined(x)) : []))
</script>

<style>
.mepage { padding-bottom: 220rpx; }
.me-head { padding: 32rpx 0 36rpx; border-bottom: 1px solid var(--ink); }
.me-k { font-size: 20rpx; color: var(--stone); }
.me-name { font-family: var(--f-title); font-size: 60rpx; line-height: 1.25; margin: 28rpx 0 8rpx; }
.me-sec { font-size: 20rpx; color: var(--stone); margin: 48rpx 0 4rpx; }
.mrow { display: flex; align-items: center; gap: 20rpx; padding: 22rpx 0; border-bottom: 1px solid var(--line); }
.mrow-body { flex: 1; min-width: 0; }
.mrow-t { font-family: var(--f-title); font-size: 30rpx; line-height: 1.4; }
.mrow-s { font-size: 22rpx; color: var(--stone); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mrow .ini { font-size: 64rpx; width: 84rpx; }
.mrow-en { font-size: 18rpx; color: var(--stone); flex-shrink: 0; white-space: nowrap; }
.mrow-go { font-size: 22rpx; letter-spacing: 4rpx; color: var(--moon); border-bottom: 2rpx solid var(--moon); font-weight: 600; flex-shrink: 0; }
.cover-prev { width: 100%; height: 300rpx; display: block; margin-top: 12rpx; background: var(--wall); }
.tk-date { width: 84rpx; display: flex; flex-direction: column; align-items: flex-start; flex-shrink: 0; }
.tk-dd { font-size: 44rpx; line-height: 1.1; }
.fold { padding: 20rpx 0 8rpx 104rpx; border-bottom: 1px solid var(--line); }
.intro-i { padding: 14rpx 0; }
.demo { margin-top: 64rpx; padding-top: 28rpx; border-top: 1px solid var(--line); }
.drop { margin-top: 40rpx; }
.drop .link { color: var(--stone); border-bottom-color: var(--stone); }
.foot { text-align: center; margin-top: 40rpx; font-size: 20rpx; }
</style>
