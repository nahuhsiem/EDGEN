<template>
  <view class="wrap">
    <view class="en kicker">my puzzle · ningbo</view>
    <view class="between head">
      <view class="h1" style="margin:0">我的拼图</view>
      <view><text class="en n">{{ litN }}</text><text class="of"> 块</text></view>
    </view>
    <view class="muted intro">第一块是你最先去的那家。之后每拼上一家，它就接在带你去的那家旁边。拼图没有边，拼到哪儿，就是你在宁波认识的样子。</view>

    <view class="pz-wrap"><image class="pz-img" :src="pz.src" mode="widthFix" /></view>
    <view class="sec" style="margin-top:48rpx"><text class="sec-t">每一块</text></view>
    <view class="grid">
      <view v-for="(d, i) in cells" :key="i" :class="['cell', d.status]" @click="tap(d)">
        <text class="en c-no">{{ d.no || '' }}</text>
        <block v-if="d.status === 'lit'">
          <image class="c-pc" :src="pc(d)" />
          <text class="c-name">{{ d.name }}</text>
          <text class="c-l">{{ d.label }}</text>
        </block>
        <block v-else-if="d.status === 'clue'">
          <text class="c-q">？</text>
          <text class="c-l">一家{{ d.label }}</text>
        </block>
        <block v-else><text class="c-q dim">·</text></block>
      </view>
    </view>

    <view class="sec" style="margin-top:56rpx"><text class="sec-t">徽章</text></view>
    <view class="badges">
 <view v-for="b in shownBadges" :key="b.k" :class="['b', b.on && 'on']"><view class="b-ring" /><text class="b-t">{{ b.on ? b.t : '？' }}</text></view>
    </view>

    <view v-if="sel" class="pop" @click="sel = null">
      <view class="pop-in" @click.stop>
        <text v-if="sel.no" class="en c-no">No. {{ sel.no }}</text>
        <block v-if="sel.status === 'lit'">
          <view class="pop-t">{{ sel.name }}</view>
          <view class="muted">{{ sel.label }} · {{ sel.how }}{{ sel.date ? ' · ' + sel.date.slice(5) : '' }}</view>
          <view class="link" style="display:inline-block;margin-top:28rpx" @click="toMap">在地图上看</view>
        </block>
        <block v-else-if="sel.status === 'clue'">
          <view class="pop-t">？？？</view>
          <view class="muted">一家{{ sel.label }}。线索来自 {{ sel.via.join('、') }}。</view>
          <view class="muted" style="margin-top:16rpx">问问他们，或者留意你常去的空间有没有和它联动。</view>
        </block>
        <block v-else>
          <view class="pop-t">还没有线索</view>
          <view class="muted">多去几次活动，多认识几个人，它会出现的。</view>
        </block>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { state, dex, badges } from '../../store'
import { pieceSvg, pieceOf as cellOf, myPuzzleSvg, myPieceSvg } from '../../store/city'
import { myPuzzle, spaceShort } from '../../store'
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
const EN = { gallery: 'art space', cafe: 'café', restaurant: 'restaurant', bookstore: 'bookstore', boutique: 'boutique', bar: 'bar' }
const names = Object.fromEntries(TYPE_KEYS.map((t) => [t, spaceShort(t)]))
const pieces = computed(() => myPuzzle())
const pz = computed(() => myPuzzleSvg(pieces.value, names, EN))
const pc = (d) => { const p = pieces.value.find((q) => (d.s.sid ? q.sid === d.s.sid : q.type === d.s.type)); return p ? myPieceSvg(p.x, p.y, '#e9c98e') : pieceSvg(1, 1, '#e9c98e') }
const list = computed(() => dex())
const bs = computed(() => badges())
const litN = computed(() => list.value.filter((d) => d.status === 'lit').length)
// 永远在后面留几个空格：还有很多，不知道有多少
const cells = computed(() => { const l = [...list.value]; const pad = 3 + ((3 - ((l.length + 3) % 3)) % 3); for (let i = 0; i < pad; i++) l.push({ status: 'unknown' }); return l })
const shownBadges = computed(() => [...bs.value.filter((b) => b.on), { k: 'q1', t: '？', on: false }, { k: 'q2', t: '？', on: false }])
const sel = ref(null)
const tap = (d) => (sel.value = d)
const toMap = () => { state.mapGo = { mode: 'spaces' }; uni.switchTab({ url: '/pages/map/index' }) }
</script>

<style>
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #12365a; margin-top: 24rpx; }
.head { align-items: flex-end; margin: 12rpx 0 16rpx; }
.n { font-size: 64rpx; }
.of { font-size: 28rpx; color: #777777; }
.intro { margin-bottom: 40rpx; }
.grid { display: flex; flex-wrap: wrap; border-top: 1px solid #e3e3e3; border-left: 1px solid #e3e3e3; }
.cell { width: 33.333%; height: 210rpx; box-sizing: border-box; border-right: 1px solid #e3e3e3; border-bottom: 1px solid #e3e3e3; padding: 18rpx; display: flex; flex-direction: column; position: relative; }
.c-no { font-size: 20rpx; color: #a8a8a8; letter-spacing: 2rpx; }
.c-pc { width: 56rpx; height: 56rpx; margin: 4rpx 0 4rpx -8rpx; flex-shrink: 0; }
.c-dot { flex-shrink: 0; width: 22rpx; height: 22rpx; border-radius: 50%; margin: 18rpx 0 14rpx; background: radial-gradient(circle at 38% 36%, #fff6e0, #e9c98e 60%, #c9a46a); box-shadow: 0 0 14rpx rgba(201, 164, 106, .6); }
.c-name { font-family: var(--f-title); font-size: 28rpx; color: #3a3a3a; display: block; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.c-l { font-size: 20rpx; color: #777777; margin-top: 6rpx; }
.c-q { font-family: var(--f-title); font-size: 48rpx; color: #3a3a3a; margin: 14rpx 0 4rpx; }
.c-q.dim { color: #d6d2cb; }
.cell.unknown { background: #f5f5f5; }
.cell.clue .c-q { color: #12365a; }
.badges { display: flex; flex-wrap: wrap; gap: 32rpx 0; }
.b { width: 33.333%; display: flex; flex-direction: column; align-items: center; }
.b-ring { width: 72rpx; height: 72rpx; border-radius: 50%; border: 1px dashed #cfcac2; }
.b.on .b-ring { border: 1px solid #12365a; background: radial-gradient(circle, #fff6e0, #e9c98e 70%); }
.b-t { font-size: 22rpx; color: #a8a8a8; margin-top: 12rpx; }
.b.on .b-t { color: #3a3a3a; }
.pop { position: fixed; inset: 0; background: rgba(28, 27, 25, .35); z-index: 30; display: flex; align-items: flex-end; }
.pop-in { width: 100%; background: #ffffff; padding: 48rpx 40rpx calc(48rpx + env(safe-area-inset-bottom)); }
.pop-t { font-family: var(--f-title); font-size: 48rpx; margin: 12rpx 0; }
.pz-wrap { margin: 8rpx -20rpx 0; padding: 24rpx 0; background: #f5f5f5; display: flex; justify-content: center; }
.pz-img { width: 100%; max-width: 640rpx; }
</style>
