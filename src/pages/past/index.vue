<template>
  <view class="pg th-night" :style="nav.vars">
    <view class="atm" />
    <view class="grain" />
    <view class="veil"><view class="atm" /><view class="grain" /></view>
    <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>

    <!-- ① 玩过的每一局 -->
    <block v-if="!cur">
      <view class="main">
        <view class="lab ctr pa-top in">Journal<text class="z">· 我的记录</text></view>
        <block v-if="games.length">
          <view class="h ctr pa-t in d1">玩过的每一局</view>
          <view class="sm ctr in d1">只记在这台手机上</view>
          <view class="rows pa-rows in d2">
            <view v-for="g in games" :key="g.k" class="row" hover-class="lnk-h" @click="open(g.k)">
              <view class="pa-d"><text class="num pa-dn">{{ g.day }}</text><text class="num pa-dm">{{ g.mon }}</text></view>
              <view class="a"><view class="pa-gt">{{ g.t }}</view><view class="pa-gs">{{ g.sub }}</view></view>
              <view class="pa-go" />
            </view>
          </view>
        </block>
        <block v-else>
          <view class="sp" />
          <view class="h ctr in d1">{{ letters ? '破冰还没有记录' : '还没有记录' }}</view>
          <view class="p ctr pa-ep in d2"><view>玩过的每一局、翻到的每一张卡、</view><view>你自己写过的话，都会留在这里。</view></view>
          <view class="sp" />
        </block>
        <!-- 山海来信收到过的信：在它自己那一页看（0.33） -->
        <view v-if="letters" class="rows pa-or in d2">
          <view class="row" hover-class="lnk-h" @click="toLetters">
            <view class="pa-d"><view class="pa-os"><view class="pa-od" /></view></view>
            <view class="a"><view class="pa-gt pa-ot">山海来信</view><view class="pa-gs">收到过的信</view></view>
            <view class="pa-go" />
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot"><view class="btn ghost" hover-class="btn-h" @click="home">回到首页</view></view>
    </block>

    <!-- ② 这一局：一张一张 -->
    <block v-else>
      <view class="main">
        <view class="lab ctr pa-top in"><text class="num">{{ cur.date }}</text></view>
        <view class="h ctr pa-t nm in d1">{{ cur.t }}</view>
        <view v-if="cur.people.length" class="pa-who in d1">
          <view class="who"><view v-for="(x, i) in cur.people" :key="i" :class="['orb', 's', 'c' + x.c]">{{ x.ini }}</view></view>
        </view>
        <view v-if="cur.names" class="sm ctr pa-names in d1">{{ cur.names }}</view>

        <view v-for="s in cur.acts" :key="s.key" class="pa-act">
          <view class="pa-al"><text class="num pa-no">{{ s.no }}</text><view class="lab">{{ s.en }}<text class="z">· {{ s.name }}</text></view></view>
          <view v-for="c in s.cards" :key="c.key" class="slip pa-card">
            <view class="pa-k">{{ c.kname }}<text v-if="c.to" class="pa-to">{{ c.to }}</text></view>
            <view class="pa-q"><view v-for="(l, i) in c.lines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j" :class="x.n ? 'qn' : ''">{{ x.t }}</text></view></view>
            <view v-if="c.mine" class="pa-m">
              <view v-if="c.mine.lab" class="pa-ml">{{ c.mine.lab }}</view>
              <view class="pa-mr"><view v-if="c.mine.hue" :class="['swd', 'pa-sw', 'sw' + c.mine.hue]" /><text class="pa-mt">{{ c.mine.t }}</text></view>
            </view>
          </view>
        </view>

        <!-- 余温：写给我的、我写给她的 -->
        <view v-if="cur.got.length || cur.gave.length" class="pa-act">
          <view class="pa-al"><text class="num pa-no">{{ FINALE.no }}</text><view class="lab">{{ FINALE.en }}<text class="z">· {{ FINALE.name }}</text></view></view>
          <view v-for="(g, i) in cur.got" :key="'g' + i" class="slip">
            <view class="t">{{ g.t }}</view>
            <view class="ft"><text>{{ g.f }} 写给我的{{ g.wt ? ' · ' + g.wt : '' }}</text></view>
          </view>
          <view v-for="(g, i) in cur.gave" :key="'v' + i" class="slip">
            <view class="t">{{ g.t }}</view>
            <view class="ft"><text>我写给 {{ g.to }} 的{{ g.wt ? ' · ' + g.wt : '' }}</text></view>
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot">
        <view class="btn ghost" hover-class="btn-h" @click="close">回到我的记录</view>
        <view class="acts"><text class="lnk" @click="drop">删掉这一局的记录</text></view>
      </view>
    </block>
  </view>
</template>

<script setup>
// 我的记录（0.31）：玩过的每一局，翻到的每一张卡，我自己写的选的，收尾时写给我的话。只记在这台手机上（store/journal.js）。
// 先是一局一局的清单，点开一局是一张一张的卡。
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { ACTS, FINALE, KINDS, cardText } from '../../store/deck'
import { cardLines } from '../../store/type'
import { J, dropGame, mineText } from '../../store/journal'
import { O } from '../../store/oracle'
import { navBox, setTheme, ini, dateLine, warm } from '../../store/ui'

const nav = navBox()
const key = ref('')
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
onLoad(() => warm())
onShow(() => setTheme('night', true))

// 翻过卡的、或者收到过话的才算一局（刚开始就散了的不列）
const kept = computed(() => J.list.filter((g) => g.cards.length || (g.got || []).length || (g.gave || []).length))
const games = computed(() => kept.value.map((g) => {
  const d = new Date(g.at || 0), solo = g.m === 's'
  const n = g.cards.length
  return {
    k: g.k, day: d.getDate(), mon: ROMAN[d.getMonth()] + ' · ' + d.getFullYear(),
    t: solo ? (g.who.length ? g.who.map((x) => x.n).join('、') : '一台手机传着玩') : g.t || '一局',
    sub: (solo ? '一台手机' : g.who.length + 1 + ' 位') + (n ? ' · ' + n + ' 张卡' : ''),
  }
}))
// 山海来信有没有收到过信（有才多出那一行）
const letters = computed(() => O.log.length > 0)
const toLetters = () => uni.navigateTo({ url: '/pages/oracle/index?log=1' })
const cur = computed(() => {
  const g = key.value ? kept.value.find((x) => x.k === key.value) : null
  if (!g) return null
  const solo = g.m === 's', she = !!g.she
  const people = (solo ? [] : [{ n: g.me || '我', c: Number.isInteger(g.mc) ? g.mc : 0 }]).concat(g.who).map((x) => ({ ini: ini(x.n), c: x.c || 0 }))
  const names = (solo ? [] : ['我']).concat(g.who.map((x) => x.n)).join('、')
  const acts = ACTS.map((a) => ({
    key: a.key, no: a.no, en: a.en, name: a.name,
    cards: g.cards.filter((c) => c.rk === a.key).map((c, i) => {
      const k = KINDS[c.kd] || KINDS.me, say = k.mode === 'say' || k.mode === 'truths'
      const o = { b: c.b || '', a: c.me ? '你' : c.a || '', she }
      return {
        key: a.key + i + c.id, kname: cardText(k.name, o), lines: cardLines(c.id, c.q, { ...o, small: true }).lines,
        to: say ? (c.me ? '轮到我' : c.a ? '轮到 ' + c.a : '') : '大家一起',
        mine: mineText(c, she),
      }
    }),
  })).filter((a) => a.cards.length)
  const wt = (w) => (Array.isArray(w) ? w.join('、') : '')
  return {
    k: g.k, t: solo ? '一台手机传着玩' : g.t || '一局', date: dateLine(new Date(g.at || 0)), people, names, acts,
    got: (g.got || []).map((x) => ({ t: x.t, f: x.f, wt: wt(x.w) })), gave: (g.gave || []).map((x) => ({ t: x.t, to: x.to, wt: wt(x.w) })),
  }
})

function open(k) { key.value = k; uni.pageScrollTo({ scrollTop: 0, duration: 0, fail: () => {} }) }
// 顶上的返回：在一局的详情里先回到列表，在列表上就退出这一页
const navBack = () => { if (cur.value) close(); else home() }
function close() { key.value = ''; uni.pageScrollTo({ scrollTop: 0, duration: 0, fail: () => {} }) }
function drop() {
  const k = key.value
  if (!k) return
  uni.showModal({ title: '删掉这一局的记录？', content: '只是从这台手机上删掉，删了就找不回来了。', confirmText: '删掉', cancelText: '留着', success: (res) => { if (res.confirm) { dropGame(k); close() } } })
}
// 从首页点进来的：退回去；这一页就是第一页的时候（没有上一页可退）：直接回首页
const home = () => { if (getCurrentPages().length > 1) uni.navigateBack(); else uni.reLaunch({ url: '/pages/ice/index' }) }
</script>

<style>
/* 我的记录这一页自己的摆放（颜色、字、纸条都在 App.vue） */
.pa-top { margin-top: 72rpx; }
.pa-t { margin: 20rpx 0 8rpx; }
.pa-rows { margin-top: 52rpx; }
.pa-d { width: 132rpx; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-start; }
.pa-dn { font-size: 52rpx; line-height: 1.1; }
.pa-dm { font-size: 18rpx; letter-spacing: .14em; color: var(--faint); margin-top: 6rpx; white-space: nowrap; }
.pa-rows .row .a { margin: 0 20rpx 0 8rpx; }
.pa-gt { font-size: 32rpx; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pa-gs { font-size: 22rpx; color: var(--faint); letter-spacing: .08em; margin-top: 4rpx; }
.pa-go { width: 14rpx; height: 14rpx; border-top: 1px solid var(--soft); border-right: 1px solid var(--soft); transform: rotate(45deg); flex-shrink: 0; margin-right: 8rpx; opacity: .7; }
.pa-ep { margin-top: 20rpx; }
/* 山海来信那一行：日子的位置放一个小小的星图（一圈，中间一粒） */
.pa-or { margin-top: 64rpx; }
.pa-os { position: relative; width: 60rpx; height: 60rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--faint); }
.pa-od { position: absolute; left: 50%; top: 50%; width: 14rpx; height: 14rpx; margin: -7rpx 0 0 -7rpx; border-radius: 50%; background: var(--acc); }
.pa-ot { font-family: var(--f-zh); letter-spacing: .14em; }
.pa-who { display: flex; justify-content: center; margin-top: 28rpx; padding-right: 12rpx; }
.pa-names { margin-top: 16rpx; padding: 0 12rpx; }
.pa-act { margin-top: 72rpx; }
.pa-al { display: flex; align-items: baseline; justify-content: center; }
.pa-no { font-style: italic; font-size: 30rpx; margin-right: 18rpx; color: var(--soft); }
.pa-card { text-align: center; padding: 34rpx 28rpx 36rpx; }
.pa-k { font-family: var(--f-zh); font-size: 21rpx; letter-spacing: .28em; padding-left: .28em; color: var(--faint); line-height: 1.6; }
.pa-to { font-family: var(--f-ui); letter-spacing: .06em; margin-left: 1.2em; }
.pa-q { font-family: var(--f-zh); font-size: 33rpx; line-height: 1.62; letter-spacing: .03em; margin-top: 16rpx; }
.pa-q .qn { font-family: var(--f-ui); color: var(--acc); margin: 0 .14em; letter-spacing: .02em; }
.pa-m { margin-top: 26rpx; padding-top: 24rpx; position: relative; }
.pa-m::before { content: ""; position: absolute; left: 50%; top: 0; width: 44rpx; height: 1px; margin-left: -22rpx; background: var(--faint); }
.pa-ml { font-size: 20rpx; letter-spacing: .14em; color: var(--faint); line-height: 1.6; }
.pa-mr { display: flex; align-items: center; justify-content: center; margin-top: 4rpx; }
.pa-mt { font-size: 30rpx; line-height: 1.55; color: var(--acc); word-break: break-word; overflow-wrap: anywhere; }
.pa-sw { margin-right: 16rpx; }
</style>
