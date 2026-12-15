<template>
  <view class="wrap g">
    <TopMark />
    <view v-if="state.role === 'guest'" class="card" style="border-top:0">
      <view class="h2">{{ state.space.name }}的小组</view>
      <view class="muted">小组只对社群成员开放。加入后可以发图、评论，认识同样喜欢这里的人。</view>
      <view class="gap" />
      <button class="btn" @click="go('/pages/invite/join?inv=ch_store')">加入社群</button>
    </view>

    <block v-else>
      <view class="g-head">
        <view class="disp g-title">{{ shortName }}的小组</view>
        <view class="muted">{{ state.members.length }} 位社群成员 · {{ shown.length }} 篇</view>
      </view>

      <view v-if="weekly" class="weekly" @click="go('/pages/group/new?topic=' + weekly.id)">
        <view class="w-k">主理人的本周一问</view>
        <view class="disp w-q">{{ weekly.title }}</view>
        <view class="between"><text class="muted">{{ count(weekly.id) }} 人回答了</text><text class="link">我来答</text></view>
      </view>

      <scroll-view scroll-x class="topics">
        <text :class="['chip', cur === '' && 'on']" @click="cur = ''">全部</text>
        <text :class="['chip', cur === 'featured' && 'on']" @click="cur = 'featured'">精选</text>
        <text v-for="t in state.topics" :key="t.id" :class="['chip', cur === t.id && 'on']" @click="cur = t.id">{{ t.kind === 'event' ? '' : '' }}{{ t.title }}</text>
      </scroll-view>
      <view v-if="curTopic && curTopic.desc" class="muted" style="margin:-4rpx 0 20rpx">{{ curTopic.desc }}</view>
      <view v-if="isOwner" class="owner-tools">
        <text class="link" @click="go('/pages/group/topic')">开话题 / 发本周一问</text>
      </view>

      <view class="fall">
        <view v-for="(col, ci) in cols" :key="ci" class="col">
          <view v-for="p in col" :key="p.id" :class="['pc', p.hidden && 'hid']" @click="go('/pages/group/post?id=' + p.id)">
            <image class="pc-img" :src="imgSrc(p.images[0])" mode="widthFix" />
            <view class="pc-body">
              <view class="pc-t">{{ p.text }}</view>
              <view class="between">
                <view class="row pc-a"><view class="av">{{ authorName(p.authorId).slice(0, 1) }}</view><text>{{ authorName(p.authorId) }}</text></view>
                <text :class="['like', liked(p) && 'on']" @click.stop="toggleLike(p)">{{ liked(p) ? '♥' : '♡' }} {{ p.likes.length }}</text>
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
import { state, isOwner, authorName, toggleLike, myId, ensureEventWalls, visiblePosts, topicById } from '../../store'
import { imgSrc } from '../../store/img'

onShow(() => ensureEventWalls())
const cur = ref('')
const curTopic = computed(() => (cur.value && cur.value !== 'featured' ? topicById(cur.value) : null))
const weekly = computed(() => state.topics.find((t) => t.kind === 'weekly'))
const shortName = computed(() => state.space.name.replace(/（.*?）/g, ''))
const shown = computed(() => visiblePosts().filter((p) => !cur.value || (cur.value === 'featured' ? p.featured : p.topicId === cur.value)))
const count = (tid) => state.posts.filter((p) => p.topicId === tid && !p.hidden).length
// 两列瀑布流：按估算高度依次放进较矮的一列
const cols = computed(() => {
  const c = [[], []], h = [0, 0]
  for (const p of shown.value) {
    const i = h[0] <= h[1] ? 0 : 1
    c[i].push(p); h[i] += (p.images[0]?.ratio || 1.2) + 0.45
  }
  return c
})
const liked = (p) => p.likes.includes(myId())
const go = (url) => uni.navigateTo({ url })
</script>

<style>
.g { padding-top: 16rpx; }
.g-head { margin-bottom: 20rpx; }
.g-title { font-size: 44rpx; }
.w-k { font-size: 20rpx; letter-spacing: 4rpx; color: #e9c98e; }
.w-q { font-size: 36rpx; margin: 12rpx 0 16rpx; }
.weekly .link { color: #e9c98e; border-color: #e9c98e; }
.topics { white-space: nowrap; margin-bottom: 20rpx; }
.chip { display: inline-block; padding: 8rpx 0; margin-right: 40rpx; font-size: 26rpx; color: #777777; border-bottom: 1px solid transparent; }
.chip.on { color: #3a3a3a; border-bottom-color: #3a3a3a; }
.owner-tools { margin-bottom: 20rpx; }
.fall { display: flex; gap: 20rpx; align-items: flex-start; }
.col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20rpx; }
.pc { position: relative; background: transparent; overflow: hidden; padding-bottom: 12rpx; border-bottom: 1px solid #e3e3e3; }
.pc.hid { opacity: .4; }
.pc-img { width: 100%; display: block; background: #f5f5f5; }
.pc-body { padding: 16rpx 18rpx 18rpx; }
.pc-t { font-size: 26rpx; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 12rpx; }
.pc-a { font-size: 22rpx; color: #777777; min-width: 0; }
.av { width: 36rpx; height: 36rpx; border-radius: 50%; background: #f5f5f5; color: #12365a; font-size: 20rpx; display: flex; align-items: center; justify-content: center; margin-right: 8rpx; flex-shrink: 0; }
.like { font-size: 22rpx; color: #777777; padding: 4rpx 0 4rpx 12rpx; }
.like.on { color: #9b4a2f; }
.badge { position: absolute; left: 0; top: 0; font-size: 20rpx; letter-spacing: 2rpx; padding: 4rpx 12rpx; background: #ffffff; color: #3a3a3a; }
.badge.hb { left: auto; right: 14rpx; }
</style>
