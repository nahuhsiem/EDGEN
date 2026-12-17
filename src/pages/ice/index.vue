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
        <view class="lab in hm-lab">Icebreaker<text class="z">· 破冰</text></view>
        <view class="hero in d1 hm-hero"><view class="hm-h1">把陌生人，</view><view class="hm-h2">聊成自己人。</view></view>
        <view class="en in d2 hm-en">an icebreaker for the first dinner</view>
        <view class="sp hm-sp" />
      </view>
      <view class="foot in d3">
        <view class="btn" hover-class="btn-h" @click="toRoom">开一局</view>
        <view class="btn ghost" hover-class="btn-h" @click="openCode">我有暗号</view>
        <view class="acts">
          <text v-if="lastR" class="lnk" @click="backRoom">回到刚才那一局</text>
          <text class="lnk" @click="toSolo">一台手机传着玩</text>
        </view>
        <view class="sm ctr hm-ver">v{{ VERSION }}</view>
      </view>
      <block v-if="codeOpen">
        <view class="mask" @click="closeCode" />
        <view class="sheet">
          <view class="grab" />
          <view class="lab ctr">Password<text class="z">· 暗号</text></view>
          <view class="h ctr hm-ct">朋友给你的六个数字</view>
          <input class="inp c num hm-code" type="number" :maxlength="6" :focus="codeFocus" :value="codeIn" placeholder="· · · · · ·" placeholder-class="ph" @input="codeInput" />
          <view :class="['btn', 'hm-cgo', codeIn.length !== 6 && 'off']" hover-class="btn-h" @click="joinCode">入席</view>
        </view>
      </block>
    </block>

    <!-- ② 一台手机：写下今晚在座的人 -->
    <block v-else-if="mode === 'setup'">
      <view class="nav" :style="nav.style"><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="lab hm-top in">One Phone<text class="z">· 一台手机</text></view>
        <view class="h hm-t in d1">写下今晚在座的人</view>
        <view class="p in d1"><view>卡上会点名：手机递到谁手里，谁来答。</view><view>不写名字也可以玩。</view></view>
        <view class="fld in d2"><input class="inp c" :value="namesIn" placeholder="名字之间空一格：小雨 阿May Lena" placeholder-class="ph" @input="namesInput" /></view>
        <view v-if="preview.length" class="hm-pre">
          <view v-for="x in preview" :key="x.n" class="hm-pi"><view :class="['orb', 'c' + x.c]">{{ x.ini }}</view><text class="hm-pn">{{ x.n }}</text></view>
        </view>
        <view class="chk c in d3" @click="she = !she"><view :class="['bx', she && 'on']" /><text>今晚都是女生（卡上写「她」）</text></view>
      </view>
      <view class="foot">
        <view class="btn" hover-class="btn-h" @click="begin">开始</view>
        <view class="acts">
          <text v-if="alive" class="lnk" @click="resume">回到刚才那一局</text>
          <text class="lnk" @click="toHome">回到首页</text>
        </view>
      </view>
    </block>

    <!-- ③ 一台手机：三幕，轮到谁谁来说 -->
    <block v-else>
      <view class="nav" :style="nav.style"><text class="num hm-no">{{ act.no }}</text><view class="lab">{{ act.en }}<text class="z">· {{ act.name }}</text></view></view>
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
          <view class="h">这一幕的卡，都翻过了。</view>
          <view class="p hm-actp">{{ nextAct ? '可以去下一幕，也可以就这样慢慢聊。' : '可以从头再来一遍，或者就这样慢慢聊。' }}</view>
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
          <block v-if="!card && !left">{{ nextAct ? '下一幕' : '从头再来' }}<block v-if="nextAct"><view class="dot" /><text>{{ nextAct.name }}</text></block></block>
          <block v-else-if="!card">翻开第一张</block>
          <block v-else-if="nextWho">下一位<view class="dot" /><text class="u">{{ nextWho }}</text></block>
          <block v-else>下一张</block>
        </view>
        <view class="acts">
          <text v-if="card && left" class="lnk" @click="skip">不想答，换一张</text>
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
// ?one=1 直接到「一台手机」；别的参数都当首页。一台手机的那一局只存在这台手机上（store/icebreak.js）。
import { ref, computed, watch } from 'vue'
import { onLoad, onShow, onShareAppMessage } from '@dcloudio/uni-app'
import { ACTS, PAINTER, KINDS, cardText, cardTextEn, kindEn } from '../../store/deck'
import { cardLines, enLines, noteLines } from '../../store/type'
import { S, parseNames, soloAlive, soloStart, soloEnd, soloCard, soloWho, soloNext, soloPair, soloLeft, soloDraw, soloGo, soloAgain } from '../../store/icebreak'
import { lastRoom } from '../../store/room'
import { navBox, picVars, setTheme, haptic, ini, VERSION } from '../../store/ui'

const nav = navBox()
const mode = ref('home') // home / setup / play
const lastR = ref(null), alive = ref(false)
const codeOpen = ref(false), codeFocus = ref(false), codeIn = ref('')
const namesIn = ref(''), she = ref(true), menuOpen = ref(false)
const lightA = ref(true)

onLoad((q) => {
  q = q || {}
  // #ifdef MP-WEIXIN
  uni.hideShareMenu({})
  // #endif
  if (q.one === '1') mode.value = soloAlive() ? 'play' : 'setup'
})
onShow(() => { lastR.value = lastRoom(); alive.value = soloAlive(); setTheme(theme.value, true) })

// ----- 一台手机 -----
const act = computed(() => ACTS[S.r] || ACTS[0])
const nextAct = computed(() => ACTS[S.r + 1] || null)
const card = computed(() => (mode.value === 'play' ? soloCard() : null))
const left = computed(() => { S.cur; S.seen[act.value.key]; return soloLeft() })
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
  const k = KINDS[c.k] || KINDS.me, o = { b: soloPair(), she: !!S.she }
  const t = cardLines(c.id, c.q, o)
  return [{ id: c.id, lines: t.lines, long: t.long, en: enLines(cardTextEn(c.e, o)), kname: cardText(k.name, o), ken: kindEn(c.k, !!S.she), hint: k.hint ? noteLines(cardText(k.hint, o)) : [] }]
})
const preview = computed(() => parseNames(namesIn.value).map((n, i) => ({ n, ini: ini(n), c: i % 8 })))
const namesInput = (e) => { namesIn.value = String((e && e.detail && e.detail.value) || '') }

function toSolo() { namesIn.value = S.names.join(' '); she.value = !!S.she; alive.value = soloAlive(); mode.value = 'setup' }
function begin() { soloStart({ names: namesIn.value, she: she.value }); mode.value = 'play' }
function resume() { mode.value = 'play' }
function toHome() { mode.value = 'home'; lastR.value = lastRoom() }
function mainTap() {
  haptic()
  if (!card.value && !left.value) { if (nextAct.value) soloGo(S.r + 1); else soloAgain(); return }
  soloDraw(true)
}
const skip = () => { haptic(); soloDraw(false) }
function goAct(i) { menuOpen.value = false; if (i !== S.r) soloGo(i) }
function editNames() { menuOpen.value = false; namesIn.value = S.names.join(' '); she.value = !!S.she; alive.value = true; mode.value = 'setup' }
function finish() { menuOpen.value = false; soloEnd(); alive.value = false; mode.value = 'home' }

// ----- 首页 -----
const toRoom = () => uni.navigateTo({ url: '/pages/room/index?new=1' })
function openCode() { codeIn.value = ''; codeOpen.value = true; codeFocus.value = false; setTimeout(() => { codeFocus.value = true }, 350) }
function closeCode() { codeOpen.value = false; codeFocus.value = false }
function codeInput(e) {
  codeIn.value = String((e && e.detail && e.detail.value) || '').replace(/\D/g, '').slice(0, 6)
  return codeIn.value
}
function joinCode() {
  if (codeIn.value.length !== 6) return
  const c = codeIn.value
  closeCode()
  uni.navigateTo({ url: '/pages/room/index?c=' + c })
}
const backRoom = () => { if (lastR.value) uni.navigateTo({ url: '/pages/room/index?r=' + lastR.value.id }) }
onShareAppMessage(() => ({ title: 'WRMTHS · 把陌生人，聊成自己人', path: '/pages/ice/index' }))
</script>

<style>
/* 首页：夜里的两簇火（WRMTHS 的头像），下面一句话 */
.hm-embw { display: flex; justify-content: center; flex-shrink: 0; }
.hm-emb { width: 28vh; height: 28vh; max-width: 480rpx; max-height: 480rpx; min-width: 200rpx; min-height: 200rpx; border-radius: 50%; -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 61%, rgba(0,0,0,0) 71%); mask-image: radial-gradient(circle at 50% 50%, #000 61%, rgba(0,0,0,0) 71%); animation: hm-breathe 7s ease-in-out infinite alternate; }
@keyframes hm-breathe { from { transform: scale(1); opacity: .92; } to { transform: scale(1.035); opacity: 1; } }
.hm-lab { margin-top: 72rpx; }
/* 矮屏（16:9 的手机，比如 iPhone SE、iPhone 8）：火苗按剩下的高度收小、上下收紧，整个首页一屏放得下。
   848rpx = 这一页除了顶上一行和火苗以外的东西加起来的高度（量出来的，留了一点余量） */
.hm-sp { min-height: 8rpx; }
@media (max-height: 740px) {
  .hm-emb { width: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - 848rpx); height: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - 848rpx); max-width: 28vh; max-height: 28vh; }
  .hm-lab { margin-top: 28rpx; }
}
.hm-hero { margin-top: 26rpx; }
/* 行尾的标点只占字框左边一小块：整行往右垫一点，字看上去才在正中 */
.hm-h1 { padding-left: .73em; }
.hm-h2 { padding-left: .64em; }
.hm-en { margin-top: 30rpx; }
.hm-ver { margin-top: 20rpx; letter-spacing: .2em; opacity: .7; }
.hm-ct { margin-top: 18rpx; }
.hm-code { height: 140rpx; line-height: 140rpx; font-size: 68rpx; letter-spacing: .24em; margin-top: 24rpx; font-family: var(--f-en); }
.hm-cgo { margin-top: 56rpx; }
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
