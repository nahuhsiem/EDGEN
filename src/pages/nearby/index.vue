<template>
  <view class="wrap">
    <view class="h1" style="margin-top:24rpx">我们的附近</view>
    <view class="body muted-ink">附近，是你每天打招呼的那些人和店。这里记着{{ short }}周围，我们认识的人、喜欢的店、常去的地方。</view>

    <view class="walk">
      <view class="en walk-k">A WALK NEARBY</view>
      <view class="walk-t serif">{{ state.walk.title }}</view>
      <view class="stops">
        <view v-for="(s, i) in state.walk.stops" :key="i" class="stop"><text class="en stop-n">{{ i + 1 }}</text><text>{{ s }}</text></view>
      </view>
      <view v-if="isOwner" class="walk-btn" @click="go('/pages/recipes/detail?id=walk')">按这条路线办一场散步 ›</view>
    </view>

    <view class="row chips">
      <text v-for="k in kinds" :key="k" :class="['tag', kind === k && 'on']" @click="kind = k">{{ k }}</text>
    </view>

    <view v-for="n in list" :key="n.id" class="card">
      <view class="between">
        <view class="row"><text class="kind">{{ n.kind }}</text><text class="h2" style="margin:0">{{ n.name }}</text></view>
        <text class="muted">{{ n.dist ? '步行 ' + n.dist + ' 分钟' : '就在楼里' }}</text>
      </view>
      <view class="body" style="margin-top:8rpx">{{ n.note }}</view>
      <view class="between" style="margin-top:8rpx">
        <text class="muted">{{ n.by === 'owner' ? '主理人记的' : authorName(n.by) + ' 发现的' }}</text>
        <text v-if="isOwner || n.by === myId()" class="muted del" @click="removeNearby(n.id)">删除</text>
      </view>
    </view>

    <block v-if="state.role !== 'guest'">
      <view class="sec"><text class="sec-t">{{ isOwner ? '再记一个' : '我也发现了一个' }}</text></view>
      <view class="card">
        <view><text v-for="k in ['人', '店', '地方']" :key="k" :class="['tag', f.kind === k && 'on']" @click="f.kind = k">{{ k }}</text></view>
        <input class="input" v-model="f.name" placeholder="比如：巷口修鞋的陈师傅" />
        <input class="input" type="number" v-model="f.dist" placeholder="从店里走过去几分钟" />
        <textarea class="textarea" style="height:160rpx" v-model="f.note" placeholder="你们之间的一件小事" />
        <button class="btn" :disabled="!f.name" @click="add">写进附近志</button>
      </view>
    </block>
    <view class="muted foot">不是地图上的点，是有名字、有故事的邻居。</view>
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { state, isOwner, myId, authorName, addNearby, removeNearby } from '../../store'
const kinds = ['全部', '人', '店', '地方']
const kind = ref('全部')
const short = computed(() => state.space.name.replace(/（.*）/, ''))
const list = computed(() => state.nearby.filter((n) => kind.value === '全部' || n.kind === kind.value).sort((a, b) => a.dist - b.dist))
const f = reactive({ kind: '人', name: '', dist: '', note: '' })
function add() {
  if (addNearby(f)) { Object.assign(f, { name: '', dist: '', note: '' }); uni.showToast({ title: '已写进附近志', icon: 'none' }) }
}
const go = (url) => uni.navigateTo({ url })
</script>

<style>
.muted-ink { color: #6b6158; margin: 16rpx 0 32rpx; }
.walk { background: #2b2620; color: #faf7f2; padding: 40rpx; margin: 0 -40rpx 40rpx; }
.walk-k { font-size: 20rpx; letter-spacing: 6rpx; color: #e9c98e; }
.walk-t { font-size: 36rpx; margin: 12rpx 0 24rpx; }
.stop { display: flex; align-items: center; gap: 20rpx; padding: 8rpx 0; font-size: 26rpx; color: #e8dfd3; }
.stop-n { width: 40rpx; height: 40rpx; border-radius: 50%; border: 1px solid #b8925a; color: #e9c98e; font-size: 20rpx; text-align: center; line-height: 40rpx; flex-shrink: 0; }
.walk-btn { margin-top: 24rpx; font-size: 24rpx; color: #e9c98e; }
.chips { margin-bottom: 8rpx; }
.kind { font-size: 20rpx; color: #b8925a; border: 1px solid #b8925a; border-radius: 6rpx; padding: 0 8rpx; margin-right: 14rpx; line-height: 32rpx; }
.del { text-decoration: underline; }
.foot { text-align: center; margin-top: 48rpx; }
.input, .textarea { margin-top: 16rpx; }
.card .btn { margin-top: 24rpx; }
</style>
