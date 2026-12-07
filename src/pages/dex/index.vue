<template>
  <view class="wrap">
    <view class="en kicker">ningbo · index</view>
    <view class="between head">
      <view class="h1" style="margin:0">宁波图鉴</view>
      <view><text class="en n">{{ litN }}</text><text class="of"> 块</text></view>
    </view>
    <view class="muted intro">宁波这张拼图有多大，没有人知道。去过、参加过，就拼上一块；认识的人去过的，会留下一个问号。</view>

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
        <text v-if="sel.no" class="en c-no">no. {{ sel.no }}</text>
        <block v-if="sel.status === 'lit'">
          <view class="pop-t">{{ sel.name }}</view>
          <view class="muted">{{ sel.label }} · {{ sel.how }}{{ sel.date ? ' · ' + sel.date.slice(5) : '' }}</view>
          <view class="link" style="display:inline-block;margin-top:28rpx" @click="toMap">在地图上看</view>
        </block>
        <block v-else-if="sel.status === 'clue'">
          <view class="pop-t">？？？</view>
          <view class="muted">一家{{ sel.label }}。线索：{{ sel.via.join('、') }} 去过这里。</view>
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
import { pieceSvg, cellOf } from '../../store/city'
const pc = (d) => { const k = d.s && d.s.x != null ? cellOf(d.s) : { c: 1, r: 1 }; return pieceSvg(k.c, k.r, '#e9c98e') }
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
.kicker { font-size: 22rpx; letter-spacing: 4rpx; color: #a8844e; margin-top: 24rpx; }
.head { align-items: flex-end; margin: 12rpx 0 16rpx; }
.n { font-size: 64rpx; }
.of { font-size: 28rpx; color: #8e8a83; }
.intro { margin-bottom: 40rpx; }
.grid { display: flex; flex-wrap: wrap; border-top: 1px solid #e9e6e1; border-left: 1px solid #e9e6e1; }
.cell { width: 33.333%; height: 210rpx; box-sizing: border-box; border-right: 1px solid #e9e6e1; border-bottom: 1px solid #e9e6e1; padding: 18rpx; display: flex; flex-direction: column; position: relative; }
.c-no { font-size: 20rpx; color: #b3afa8; letter-spacing: 2rpx; }
.c-pc { width: 56rpx; height: 56rpx; margin: 4rpx 0 4rpx -8rpx; flex-shrink: 0; }
.c-dot { flex-shrink: 0; width: 22rpx; height: 22rpx; border-radius: 50%; margin: 18rpx 0 14rpx; background: radial-gradient(circle at 38% 36%, #fff6e0, #e9c98e 60%, #c9a46a); box-shadow: 0 0 14rpx rgba(201, 164, 106, .6); }
.c-name { font-family: var(--f-title); font-size: 28rpx; color: #1c1b19; }
.c-l { font-size: 20rpx; color: #8e8a83; margin-top: 6rpx; }
.c-q { font-family: var(--f-title); font-size: 48rpx; color: #1c1b19; margin: 14rpx 0 4rpx; }
.c-q.dim { color: #d6d2cb; }
.cell.unknown { background: #f3f1ed; }
.cell.clue .c-q { color: #a8844e; }
.badges { display: flex; flex-wrap: wrap; gap: 32rpx 0; }
.b { width: 33.333%; display: flex; flex-direction: column; align-items: center; }
.b-ring { width: 72rpx; height: 72rpx; border-radius: 50%; border: 1px dashed #cfcac2; }
.b.on .b-ring { border: 1px solid #a8844e; background: radial-gradient(circle, #fff6e0, #e9c98e 70%); }
.b-t { font-size: 22rpx; color: #b3afa8; margin-top: 12rpx; }
.b.on .b-t { color: #1c1b19; }
.pop { position: fixed; inset: 0; background: rgba(28, 27, 25, .35); z-index: 30; display: flex; align-items: flex-end; }
.pop-in { width: 100%; background: #fbfaf8; padding: 48rpx 40rpx calc(48rpx + env(safe-area-inset-bottom)); }
.pop-t { font-family: var(--f-title); font-size: 48rpx; margin: 12rpx 0; }
</style>
