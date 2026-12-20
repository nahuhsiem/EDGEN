<template>
  <view :class="['pg', 'th-' + theme]" :style="nav.vars">
    <view v-if="lightA" class="atm" /><view v-else class="atm" />
    <view class="grain" />
    <view class="veil"><view v-if="lightA" class="atm" /><view v-else class="atm" /><view class="grain" /></view>

    <!-- ① 首页：开一局、我有暗号、一台手机传着玩 -->
    <block v-if="mode === 'home'">
      <view class="nav" :style="nav.style"><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="sp hm-sp" />
        <view class="hm-embw"><image class="hm-emb" src="/static/ice/flame.jpg" mode="aspectFill" /></view>
        <!-- 两款游戏：破冰（这一页），山海来信（点过去，pages/oracle）。还没被邀请过的手机只看得到这一页的名字 -->
        <view v-if="inv" class="lab gm in hm-lab"><view class="g on">Icebreaker<text class="z">· 破冰</text></view><view class="g" hover-class="lnk-h" @click="toOracle">Oracle<text class="z">· 来信</text></view></view>
        <view v-else class="lab gm in hm-lab"><view class="g">Icebreaker<text class="z">· 破冰</text></view></view>
        <view class="in d1 hm-hero"><view class="hm-s1">Find your people,</view><view class="hm-s2">not your followers.</view></view>
        <view class="in d2 hm-en">A place to discover, connect, create and belong.</view>
        <view class="sp hm-sp" />
      </view>
      <view class="foot in d3">
        <!-- 有一局还没玩完：最上面的按钮是回去接着玩 -->
        <!-- 还没被邀请过：只有「我有暗号」（邀请制，src/store/invite.js） -->
        <block v-if="!inv">
          <view class="p ctr hm-inv">WRMTHS 只接受邀请。向带你来的人要六位暗号。</view>
          <view class="btn" hover-class="btn-h" @click="openCode">我有暗号</view>
        </block>
        <block v-else-if="back">
          <view class="btn" hover-class="btn-h" @click="goBack">接着玩<view class="dot" /><text class="u">{{ back.t }}</text></view>
          <view class="btn ghost" hover-class="btn-h" @click="toRoom">开一局</view>
        </block>
        <block v-else>
          <view class="btn" hover-class="btn-h" @click="toRoom">开一局</view>
          <view class="btn ghost" hover-class="btn-h" @click="openCode">我有暗号</view>
        </block>
        <view v-if="inv" class="acts">
          <text v-if="back" class="lnk" @click="openCode">我有暗号</text>
          <text v-else-if="lastR" class="lnk" @click="backRoom">回到刚才那一局</text>
          <text class="lnk" @click="toSolo">一台手机传着玩</text>
          <text class="lnk" @click="toPast">我的记录</text>
          <text class="lnk" @click="toHost">组局</text>
        </view>
        <view class="sm ctr hm-ver" @longpress="toAdmin">v{{ VERSION }}</view>
      </view>
      <block v-if="codeOpen">
        <view class="mask" @click="closeCode" />
        <view class="sheet hm-csh">
          <view class="grab" />
          <view class="lab ctr">Password<text class="z">· 暗号</text></view>
          <view class="h ctr hm-ct">朋友给你的六个数字</view>
          <!-- 六个格子：输了几位亮几位。下面是页面自己的数字键，不弹手机的键盘：
               真机上数字键盘没有确认键，还会把「入席」挡在后面（0.31.1） -->
          <view class="hm-slots num"><view v-for="(x, i) in slots" :key="i" :class="['hm-sl', x ? 'on' : '', i === codeIn.length ? 'cur' : '']">{{ x }}</view></view>
          <view class="hm-kp num">
            <view v-for="(row, r) in KEYS" :key="r" class="hm-kr">
              <block v-for="(k, i) in row" :key="i">
                <view v-if="k === 'del'" class="hm-k del" hover-class="hm-kh" :hover-start-time="0" :hover-stay-time="90" @click="kpTap(k)">删除</view>
                <view v-else-if="k" class="hm-k" hover-class="hm-kh" :hover-start-time="0" :hover-stay-time="90" @click="kpTap(k)">{{ k }}</view>
                <view v-else class="hm-k no" />
              </block>
            </view>
          </view>
          <view :class="['btn', 'hm-cgo', codeIn.length !== 6 && 'off']" hover-class="btn-h" @click="joinCode">入席</view>
        </view>
      </block>
    </block>

    <!-- ② 一台手机：写下今晚在座的人 -->
    <block v-else-if="mode === 'setup'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="toHome"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="lab hm-top in">One Phone<text class="z">· 一台手机</text></view>
        <view class="h hm-t in d1">写下今晚在座的人</view>
        <view class="p in d1"><view>卡上会点名：手机递到谁手里，谁来答。</view><view>不写名字也可以玩。</view></view>
        <view class="fld in d2"><input class="inp c" :value="namesIn" placeholder="名字之间空一格：小雨 阿May Lena" placeholder-class="ph" @input="namesInput" /></view>
        <view v-if="preview.length" class="hm-pre">
          <view v-for="x in preview" :key="x.n" class="hm-pi"><view :class="['orb', 'c' + x.c]">{{ x.ini }}</view><text class="hm-pn">{{ x.n }}</text></view>
        </view>
      </view>
      <view class="foot">
        <view class="btn" hover-class="btn-h" @click="begin">{{ fixing ? '改好了，接着玩' : '开始' }}</view>
        <view class="acts">
          <text v-if="alive && !fixing" class="lnk" @click="resume">回到刚才那一局</text>
          <text v-if="fixing" class="lnk" @click="resume">不改了</text>
          <text v-else class="lnk" @click="toHome">回到首页</text>
        </view>
      </view>
    </block>

    <!-- ③ 一台手机：三幕，轮到谁谁来说 -->
    <block v-else>
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="toHome"><view class="ch" /></view><text class="num hm-no">{{ act.no }}</text><view class="lab">{{ act.en }}<text class="z">· {{ act.name }}</text></view></view>
      <view class="main">
        <!-- 这一幕的开场：墙上的一幅画 -->
        <block v-if="!card && left">
          <view v-for="a in plates" :key="a.key" class="plate">
            <image class="pic" :src="a.art" mode="aspectFill" :style="picVars(a)" />
            <view class="by"><view class="a">{{ PAINTER }}</view><view class="w">{{ a.work }}</view></view>
            <view class="act-n">{{ a.en }}</view>
            <view class="act-t">{{ a.name }}</view>
            <view class="act-m"><view class="p hm-actp">{{ a.note }}</view></view>
          </view>
        </block>
        <!-- 这一幕翻完了 -->
        <view v-else-if="!card" class="hm-done ctr in">
          <view class="act-n">{{ act.en }}</view>
          <view class="h">{{ over && anyLeft ? '这一幕的十张，翻完了。' : '这一幕的卡，都翻过了。' }}</view>
          <view class="p hm-actp">{{ over && anyLeft ? (nextAct ? '可以去下一幕，也可以这一幕再来十张。' : '今晚可以到这里，也可以再来十张。') : nextAct ? '可以去下一幕，也可以就这样慢慢聊。' : '可以从头再来一遍，或者就这样慢慢聊。' }}</view>
        </view>
        <block v-else>
          <view class="sp a" />
          <view v-for="c in cards" :key="c.id" class="card tall flip">
            <view class="med"><view v-if="who" :class="['orb', 'l', 'on', 'c' + whoHue]">{{ ini(who) }}</view><view v-else class="seal" /></view>
            <view class="to"><block v-if="who">轮到<text class="n">{{ who }}</text></block><block v-else>念出来，照着做</block></view>
            <view class="mid">
              <view :class="['q', c.long && 'long']"><view v-for="(l, i) in c.lines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j" :class="x.n ? 'qn' : ''">{{ x.t }}</text></view></view>
              <view class="qe"><view v-for="(l, i) in c.en" :key="i" class="el">{{ l }}</view></view>
              <view v-if="c.hint.length" class="hint"><view v-for="(l, i) in c.hint" :key="i">{{ l }}</view></view>
            </view>
            <view class="k"><view class="sym" /><view class="lab">{{ c.ken }}<text class="z">· {{ c.kname }}</text></view></view>
          </view>
        </block>
        <view class="sp" />
      </view>
      <view class="foot">
        <view class="btn" hover-class="btn-h" @click="mainTap">
          <block v-if="(card && over) || (!card && !left)">{{ nextAct ? '下一幕' : over && anyLeft ? '今晚就到这里' : '从头再来' }}<block v-if="nextAct"><view class="dot" /><text>{{ nextAct.name }}</text></block></block>
          <block v-else-if="!card">翻开第一张</block>
          <block v-else-if="nextWho">下一位<view class="dot" /><text class="u">{{ nextWho }}</text></block>
          <block v-else>下一张</block>
        </view>
        <view class="acts">
          <text v-if="card && anyLeft" class="lnk" @click="skip">不想答，换一张</text>
          <text v-if="over && anyLeft" class="lnk" @click="more">再来十张</text>
          <text class="lnk" @click="menuOpen = true">换一幕</text>
        </view>
      </view>
      <block v-if="menuOpen">
        <view class="mask" @click="menuOpen = false" />
        <view class="sheet">
          <view class="grab" />
          <view v-for="(a, i) in ACTS" :key="a.key" class="it" @click="goAct(i)"><text>{{ a.no }}　{{ a.name }}</text><text class="r">{{ i === S.r ? '现在在这一幕' : a.note }}</text></view>
          <view class="it" @click="editNames"><text>改一下在座的人</text><text class="r">{{ S.names.length ? S.names.length + ' 位' : '还没写' }}</text></view>
          <view class="it" @click="finish"><text>结束这一局</text><text class="r">回到首页</text></view>
        </view>
      </block>
    </block>
  </view>
</template>

<script setup>
// 首页（0.30）：开一局（每人用自己的手机）、我有暗号（进朋友开的那一局）、一台手机传着玩。
// 0.33：火苗下面那一行小字变成两款游戏并排，点「Oracle · 来信」去山海来信（pages/oracle）。
// ?one=1 直接到「一台手机」；别的参数都当首页。一台手机的那一局只存在这台手机上（store/icebreak.js）。
// 0.31：玩到一半切出去（小程序被微信收掉了），再打开时直接回到刚才那一局：两个小时以内玩过的，多人的回到那个房间，
// 一台手机的回到那一张卡。只在刚打开小程序时自己跳一次；从那一局退回首页的，首页最上面的按钮是「接着玩」。
import { ref, computed, watch } from 'vue'
import { onLoad, onShow, onShareAppMessage } from '@dcloudio/uni-app'
import { ACTS, PAINTER, KINDS, cardText, cardTextEn, kindEn } from '../../store/deck'
import { cardLines, enLines, noteLines } from '../../store/type'
import { S, parseNames, soloAlive, soloFresh, soloStart, soloNames, soloEnd, soloCard, soloWho, soloNext, soloPair, soloLeft, soloAny, soloOver, soloDraw, soloGo, soloAgain } from '../../store/icebreak'
import { lastRoom, resumeRoom, roomOn } from '../../store/room'
import { oFresh, oAt } from '../../store/oracle'
import { navBox, picVars, setTheme, haptic, ini, firstHome, VERSION } from '../../store/ui'
import { invited } from '../../store/invite'

const nav = navBox()
const mode = ref('home') // home / setup / play
const lastR = ref(null), alive = ref(false), back = ref(null), fixing = ref(false)
const codeOpen = ref(false), codeIn = ref('')
const namesIn = ref(''), she = ref(true), menuOpen = ref(false)
const lightA = ref(true)
const inv = ref(invited())

onLoad((q) => {
  q = q || {}
  // #ifdef MP-WEIXIN
  uni.hideShareMenu({})
  // #endif
  const first = firstHome()
  if (q.one === '1' && inv.value) { mode.value = soloAlive() ? 'play' : 'setup'; return }
  if (first) autoResume()
})
onShow(() => { look(); setTheme(theme.value, true) })
// 还有没有没玩完的一局。多人的：半天以内进过、没有自己离开、也还没收完尾；一台手机的：半天以内翻过卡。两边都有，回最近的那一局
function look() {
  inv.value = invited()
  const r = roomOn() ? lastRoom() : null
  lastR.value = r
  alive.value = soloAlive()
  const rAt = r && !r.out && r.ph !== 'done' ? r.at : 0, sAt = alive.value ? S.at : 0
  back.value = rAt && rAt >= sAt ? { kind: 'room', id: r.id, t: r.t || '刚才那一局' } : sAt ? { kind: 'solo', t: '一台手机' } : null
}
// 刚打开小程序：两个小时以内还在玩的那一局，直接回去。山海来信抽到一半的也算（0.33）：三样里回最近的那一个
function autoResume() {
  const r = roomOn() ? resumeRoom() : null, sAt = soloFresh() ? S.at : 0, oT = inv.value && oFresh() ? oAt() : 0
  if (oT && oT >= sAt && (!r || oT >= r.at)) { setTimeout(() => uni.navigateTo({ url: '/pages/oracle/index?go=1', fail: () => {} }), 30); return }
  if (r && r.at >= sAt) { setTimeout(() => uni.navigateTo({ url: '/pages/room/index?r=' + r.id, fail: () => {} }), 30); return }
  if (sAt) mode.value = 'play'
}

// ----- 一台手机 -----
const act = computed(() => ACTS[S.r] || ACTS[0])
const nextAct = computed(() => ACTS[S.r + 1] || null)
const card = computed(() => (mode.value === 'play' ? soloCard() : null))
const left = computed(() => { S.cur; S.seen[act.value.key]; S.step[act.value.key]; return soloLeft() })
const anyLeft = computed(() => { S.cur; S.seen[act.value.key]; return soloAny() })
const over = computed(() => { S.step[act.value.key]; return soloOver() })
const who = computed(() => (card.value ? soloWho() : ''))
const nextWho = computed(() => (card.value ? soloNext() : ''))
const whoHue = computed(() => (S.names.length ? ((S.turn % S.names.length) + S.names.length) % S.names.length % 8 : 0))
const theme = computed(() => (mode.value === 'play' ? act.value.theme : 'night'))
watch(theme, (t) => { lightA.value = !lightA.value; setTheme(t) })
const plates = computed(() => [{ ...act.value, key: 'p' + act.value.key }])
// 翻开的那张（放进只有一项的列表里：换了卡，这一块整个重画，翻卡的动画才会再走一遍）
const cards = computed(() => {
  const c = card.value
  if (!c) return []
  const k = KINDS[c.k] || KINDS.me, o = { b: soloPair(), a: soloWho(), she: !!S.she }
  const t = cardLines(c.id, c.q, o)
  return [{ id: c.id, lines: t.lines, long: t.long, en: enLines(cardTextEn(c.e, o)), kname: cardText(k.name, o), ken: kindEn(c.k, !!S.she), hint: k.hint ? noteLines(cardText(k.hint, o)) : [] }]
})
const preview = computed(() => parseNames(namesIn.value).map((n, i) => ({ n, ini: ini(n), c: i % 8 })))
const namesInput = (e) => { namesIn.value = String((e && e.detail && e.detail.value) || '') }

function toSolo() { namesIn.value = S.names.join(' '); she.value = !!S.she; alive.value = soloAlive(); fixing.value = false; mode.value = 'setup' }
// 开始新的一局；中途来改名字的（fixing），只换名字，翻到哪里不动
function begin() {
  if (fixing.value && soloAlive()) soloNames({ names: namesIn.value, she: she.value })
  else soloStart({ names: namesIn.value, she: she.value })
  fixing.value = false
  mode.value = 'play'
}
function resume() { fixing.value = false; mode.value = 'play' }
function toHome() { mode.value = 'home'; look() }
function mainTap() {
  haptic()
  // 这一幕的十张翻完了（或者卡都翻过了）：去下一幕；最后一幕就到这里
  if ((card.value && over.value) || (!card.value && !left.value)) {
    if (nextAct.value) soloGo(S.r + 1)
    else if (over.value && anyLeft.value) finish()
    else soloAgain()
    return
  }
  soloDraw(true)
}
const skip = () => { haptic(); soloDraw(false) }
const more = () => { haptic(); soloDraw(true) }
function goAct(i) { menuOpen.value = false; if (i !== S.r) soloGo(i) }
function editNames() { menuOpen.value = false; namesIn.value = S.names.join(' '); she.value = !!S.she; alive.value = true; fixing.value = true; mode.value = 'setup' }
function finish() { menuOpen.value = false; soloEnd(); mode.value = 'home'; look() }

// ----- 首页 -----
const toRoom = () => uni.navigateTo({ url: '/pages/room/index?new=1' })
// 暗号：六个数字，用页面自己的数字键输（0.31.1）。以前用的是手机的数字键盘：它没有确认键，弹起来还把「入席」挡在后面
const KEYS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', 'del']]
const slots = computed(() => [0, 1, 2, 3, 4, 5].map((i) => codeIn.value[i] || ''))
function openCode() { codeIn.value = ''; codeOpen.value = true; keysOn(true) }
function closeCode() { codeOpen.value = false; keysOn(false) }
function kpTap(k) {
  if (k === 'del') { if (codeIn.value) { haptic(); codeIn.value = codeIn.value.slice(0, -1) } return }
  if (!/^[0-9]$/.test(k) || codeIn.value.length >= 6) return
  haptic()
  codeIn.value += k
}
function joinCode() {
  const left = 6 - codeIn.value.length
  // 没输满：按钮是暗的，点它会说还差几个
  if (left > 0) { uni.showToast({ title: left === 6 ? '先输朋友给你的六个数字' : '暗号是六个数字，还差 ' + left + ' 个', icon: 'none' }); return }
  const c = codeIn.value
  closeCode()
  uni.navigateTo({ url: '/pages/room/index?c=' + c })
}
// 网页上（电脑）：键盘上的数字、退格、回车也能用
// #ifdef H5
function onKey(e) {
  if (!codeOpen.value || !e) return
  const k = String(e.key || '')
  if (/^[0-9]$/.test(k)) kpTap(k)
  else if (k === 'Backspace') kpTap('del')
  else if (k === 'Enter') joinCode()
  else if (k === 'Escape') closeCode()
}
// #endif
function keysOn(on) {
  // #ifdef H5
  try { window[on ? 'addEventListener' : 'removeEventListener']('keydown', onKey) } catch (e) {}
  // #endif
}
const backRoom = () => { if (lastR.value) uni.navigateTo({ url: '/pages/room/index?r=' + lastR.value.id }) }
function goBack() {
  const b = back.value
  if (!b) return
  if (b.kind === 'room') uni.navigateTo({ url: '/pages/room/index?r=' + b.id })
  else mode.value = 'play'
}
const toPast = () => uni.navigateTo({ url: '/pages/past/index' })
// 0.32：主理人（申请、开局、想来下一局的人）；长按版本号 = 总后台（只有总主理人进得去，云上判断）
const toHost = () => uni.navigateTo({ url: '/pages/host/index' })
const toAdmin = () => uni.navigateTo({ url: '/pages/admin/index' })
// 0.33：另一款游戏「山海来信」（Oracle）
const toOracle = () => uni.navigateTo({ url: '/pages/oracle/index' })
onShareAppMessage(() => ({ title: 'WRMTHS · Find your people, not your followers.', path: '/pages/ice/index' }))
</script>

<style>
/* 首页：夜里的两簇火（WRMTHS 的头像），下面一句话 */
.hm-embw { display: flex; justify-content: center; flex-shrink: 0; }
.hm-emb { width: 28vh; height: 28vh; max-width: 480rpx; max-height: 480rpx; min-width: 200rpx; min-height: 200rpx; border-radius: 50%; -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 61%, rgba(0,0,0,0) 71%); mask-image: radial-gradient(circle at 50% 50%, #000 61%, rgba(0,0,0,0) 71%); animation: hm-breathe 7s ease-in-out infinite alternate; }
@keyframes hm-breathe { from { transform: scale(1); opacity: .92; } to { transform: scale(1.035); opacity: 1; } }
.hm-lab { margin-top: 46rpx; }
/* 矮屏（16:9 的手机，比如 iPhone SE、iPhone 8）：火苗按剩下的高度收小、上下收紧，整个首页一屏放得下。
   848rpx = 这一页除了顶上一行和火苗以外的东西加起来的高度（量出来的，留了一点余量） */
.hm-sp { min-height: 8rpx; }
@media (max-height: 740px) {
  .hm-emb { width: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - 848rpx); height: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - 848rpx); max-width: 28vh; max-height: 28vh; }
  .hm-lab { margin-top: 2rpx; }
}
.hm-hero { margin-top: 34rpx; font-family: var(--f-en); font-size: 62rpx; line-height: 1.24; letter-spacing: .005em; }
.hm-s1, .hm-s2 { white-space: nowrap; }
.hm-s2 { font-style: italic; }
.hm-inv { margin-bottom: 28rpx; color: var(--soft); }
.hm-en { margin-top: 36rpx; font-family: var(--f-en); font-style: italic; font-size: 25rpx; line-height: 1.5; letter-spacing: .03em; color: var(--soft); white-space: nowrap; }
.hm-ver { margin-top: 20rpx; letter-spacing: .2em; opacity: .7; }
.hm-ct { margin-top: 18rpx; }
/* 暗号：六个格子，下面是页面自己的数字键（三列四行），最下面「入席」。整张纸不靠手机键盘，所以按钮一直看得见 */
.hm-slots { display: flex; justify-content: center; margin-top: 30rpx; }
.hm-sl { width: 68rpx; height: 96rpx; margin: 0 10rpx; display: flex; align-items: center; justify-content: center; font-family: var(--f-en); font-size: 60rpx; line-height: 1; border-bottom: 1px solid var(--faint); transition: border-color .2s ease; }
.hm-sl.on { border-bottom-color: var(--ink); }
.hm-sl.cur { border-bottom-color: var(--acc); }
/* 这张纸排成一列。手机上放得下，什么都不变；窗口很矮时（网页预览的小窗口）四排键一起变矮，
   「入席」不会掉到要滑才看得见的地方。矮到连最矮的键也放不下，这张纸才自己滑 */
.hm-csh { display: flex; flex-direction: column; max-height: 96vh; }
.hm-csh .grab, .hm-csh .lab, .hm-csh .hm-ct, .hm-slots, .hm-cgo { flex-shrink: 0; }
.hm-kp { flex: 0 1 auto; min-height: 256rpx; display: flex; flex-direction: column; margin: 28rpx -8rpx 0; }
.hm-kr { flex: 0 1 104rpx; min-height: 0; display: flex; }
.hm-k { flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; font-family: var(--f-en); font-size: 46rpx; line-height: 1; border-radius: 20rpx; transition: background-color .15s ease; }
.hm-k.del { font-family: var(--f-zh); font-size: 25rpx; letter-spacing: .2em; padding-left: .2em; color: var(--soft); }
.hm-kh { background: var(--slip); }
.hm-cgo { margin-top: 28rpx; }
/* 一台手机 */
.hm-top { margin-top: 72rpx; }
.hm-t { margin: 20rpx 0 16rpx; }
.hm-pre { display: flex; flex-wrap: wrap; justify-content: center; margin: 36rpx -10rpx 0; }
.hm-pi { display: flex; flex-direction: column; align-items: center; width: 108rpx; margin: 0 4rpx 20rpx; }
.hm-pn { font-size: 20rpx; color: var(--soft); margin-top: 8rpx; max-width: 108rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hm-no { font-style: italic; font-size: 34rpx; margin-right: 20rpx; }
.hm-actp { margin-top: 36rpx; }
.hm-done { margin: auto 0; }
.hm-done .h { margin-top: 12rpx; }
@media (prefers-reduced-motion: reduce) { .hm-emb { animation: none; } }
</style>
