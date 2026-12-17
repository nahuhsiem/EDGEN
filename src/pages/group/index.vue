<template>
  <view class="wrap g">
    <TopMark />
    <!-- 示例空间：还没加入社群 -->
    <view v-if="gate === 'join'" class="card" style="border-top:0">
      <view class="h2">{{ state.space.name }}的小组</view>
      <view class="muted">小组只对社群成员开放。加入后可以发图、评论，认识同样喜欢这里的人。</view>
      <view class="gap" />
      <button class="btn" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
    </view>
    <!-- 真实空间：还进不来 -->
    <view v-else-if="gate" class="card" style="border-top:0">
      <view class="h2">{{ title }}</view>
      <view class="muted">{{ gateText }}</view>
      <block v-if="gate === 'gate' && !state.gone">
        <view class="gap" />
        <button class="btn" @click="toYue">看看最近的活动</button>
      </block>
    </view>

    <block v-else>
      <view class="g-head">
        <view class="disp g-title">{{ title }}</view>
        <view class="muted">{{ subline }}</view>
      </view>

      <view v-if="weekly" class="weekly" @click="go('/pages/group/new?topic=' + weekly.id)">
        <view class="w-k">主理人的本周一问</view>
        <view class="disp w-q">{{ weekly.title }}</view>
        <view class="between"><text class="muted">{{ answered }}</text><text class="link">我来答</text></view>
      </view>

      <scroll-view scroll-x class="topics">
        <text :class="['chip', cur === '' && 'on']" @click="cur = ''">全部</text>
        <text :class="['chip', cur === 'featured' && 'on']" @click="cur = 'featured'">精选</text>
        <text v-for="t in topics" :key="t.id" :class="['chip', cur === t.id && 'on']" @click="cur = t.id">{{ t.title }}</text>
      </scroll-view>
      <view v-if="curTopic && curTopic.desc" class="muted" style="margin:-4rpx 0 20rpx">{{ curTopic.desc }}</view>
      <view v-if="isOwner" class="owner-tools">
        <text class="link" @click="go('/pages/group/topic')">开话题 / 发本周一问</text>
      </view>

      <view class="fall">
        <view v-for="(col, ci) in cols" :key="ci" class="col">
          <view v-for="p in col" :key="p.id" :class="['pc', p.hidden && 'hid']" @click="go('/pages/group/post?id=' + p.id)">
            <image v-if="p.images.length" class="pc-img" :src="pic(p)" mode="widthFix" @error="imgFail(p.images[0].src)" />
            <view v-else class="pc-q">{{ p.text }}</view>
            <view class="pc-body">
              <view v-if="p.images.length && p.text" class="pc-t">{{ p.text }}</view>
              <view class="between">
                <view class="row pc-a"><view class="av">{{ gWho(p).slice(0, 1) }}</view><text>{{ gWho(p) }}</text></view>
                <text v-if="p.st" :class="['pst', p.st]">{{ p.st === 'up' ? '发送中' : '没发出去' }}</text>
                <text v-else :class="['like', p.liked && 'on']" @click.stop="gLike(p.id)">{{ p.liked ? '♥' : '♡' }} {{ p.nl }}</text>
              </view>
            </view>
            <text v-if="p.featured" class="badge">精选</text>
            <text v-if="p.hidden" class="badge hb">已隐藏</text>
          </view>
        </view>
      </view>
      <view v-if="!shown.length" class="muted" style="text-align:center;margin-top:60rpx">这里还没有帖子，来发第一篇吧</view>
      <view class="fab" @click="go('/pages/group/new' + (curTopic ? '?topic=' + curTopic.id : ''))">+</view>
    </block>
    <PillBar current="group" />
  </view>
</template>

<script setup>
import TopMark from '../../components/TopMark.vue'
import PillBar from '../../components/PillBar.vue'
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { state, isOwner, ensureEventWalls, shortName as short } from '../../store'
import { gMode, gPosts, gTopics, gWeekly, gCount, gGate, gLike, gWho } from '../../store/group'
import { pull, pullGroup, net } from '../../store/sync'
import { imgSrc, broken, imgFail } from '../../store/img'
import { art } from '../../store/art'

onShow(() => {
  if (gMode() === 'demo') return ensureEventWalls()
  // 先看空间（活动、我是不是报了名），再看小组
  pull().then(() => pullGroup())
})
const cur = ref('')
const gate = computed(() => gGate())
const posts = computed(() => gPosts())
const topics = computed(() => gTopics())
const curTopic = computed(() => (cur.value && cur.value !== 'featured' ? topics.value.find((t) => t.id === cur.value) || null : null))
const weekly = computed(() => gWeekly())
const title = computed(() => `${short(state.space.name)}的小组`)
const shown = computed(() => posts.value.filter((p) => !cur.value || (cur.value === 'featured' ? p.featured : p.topicId === cur.value)))
const answered = computed(() => { const n = weekly.value ? gCount(weekly.value.id) : 0; return n ? `${n} 人回答了` : '还没有人回答' })
// 示例空间照旧写社群有多少人；真实空间里客人的手机不知道人数，只说谁看得到
const subline = computed(() => (gMode() === 'demo' ? `${state.members.length} 位社群成员 · ${shown.value.length} 篇` : `来过这里的人才看得到 · ${shown.value.length} 篇`))
const GATE = {
  gate: '小组只对来过的人开放。报名一场活动、或者约一次到访，就能进来看大家发的照片和话。',
  wait: '你的报名还在路上，发出去以后就能进来。',
  off: '这家空间的小组暂时打不开：主理人用的还是旧版本。',
  gone: '这家空间已经不在得月上了。',
}
const gateText = computed(() => GATE[gate.value] || (net.bad ? '没连上网，连上以后再看。' : '正在打开小组…'))
// 两列瀑布流：按估算高度依次放进较矮的一列
const cols = computed(() => {
  const c = [[], []], h = [0, 0]
  for (const p of shown.value) {
    const i = h[0] <= h[1] ? 0 : 1
    c[i].push(p); h[i] += (p.images.length ? p.images[0].ratio || 1.2 : 0.6) + 0.45
  }
  return c
})
// 云上的照片读不出来（删掉了、没网）：换成一张生成的插画，不留一个空框
const pic = (p) => { const im = p.images[0]; return im.src && broken[im.src] ? art(p.id, state.type, im.ratio || 1.25) : imgSrc(im) }
const go = (url) => uni.navigateTo({ url })
const toYue = () => uni.switchTab({ url: '/pages/yue/index' })
</script>

<style>
.g { padding-top: 16rpx; }
.g-head { margin-bottom: 20rpx; }
.g-title { font-size: 44rpx; }
.w-k { font-size: 20rpx; letter-spacing: 4rpx; color: #e9c98e; }
.w-q { font-size: 36rpx; margin: 12rpx 0 16rpx; }
.weekly .link { color: #e9c98e; border-color: #e9c98e; }
.topics { white-space: nowrap; margin-bottom: 20rpx; }
.chip { display: inline-block; padding: 8rpx 0; margin-right: 40rpx; font-size: 26rpx; color: #9a8a86; border-bottom: 1px solid transparent; }
.chip.on { color: #4a3b3d; border-bottom-color: #4a3b3d; }
.owner-tools { margin-bottom: 20rpx; }
.fall { display: flex; gap: 20rpx; align-items: flex-start; }
.col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20rpx; }
.pc { position: relative; background: transparent; overflow: hidden; padding-bottom: 12rpx; border-bottom: 1px solid #eadfd8; }
.pc.hid { opacity: .4; }
.pc-img { width: 100%; display: block; background: #f4ebe4; }
.pc-q { background: #f5f3ee; padding: 36rpx 24rpx 40rpx; font-size: 28rpx; line-height: 1.7; color: #4a3b3d; display: -webkit-box; -webkit-line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }
.pc-body { padding: 16rpx 18rpx 18rpx; }
.pc-t { font-size: 26rpx; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 12rpx; }
.pc-a { font-size: 22rpx; color: #9a8a86; min-width: 0; }
.av { width: 36rpx; height: 36rpx; border-radius: 50%; background: #f4ebe4; color: #a85a64; font-size: 20rpx; display: flex; align-items: center; justify-content: center; margin-right: 8rpx; flex-shrink: 0; }
.like { font-size: 22rpx; color: #9a8a86; padding: 4rpx 0 4rpx 12rpx; }
.like.on { color: #9b4a2f; }
.pst { font-size: 20rpx; color: #9a8a86; padding-left: 12rpx; white-space: nowrap; }
.pst.no { color: #9b4a2f; }
.badge { position: absolute; left: 0; top: 0; font-size: 20rpx; letter-spacing: 2rpx; padding: 4rpx 12rpx; background: #ffffff; color: #4a3b3d; }
.badge.hb { left: auto; right: 14rpx; }
</style>
