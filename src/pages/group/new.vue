<template>
  <view class="wrap">
    <view class="label">选几张照片（最多 9 张）</view>
    <view class="imgs">
      <view v-for="(im, i) in images" :key="i" class="im"><image :src="imgSrc(im)" mode="aspectFill" class="im-i" /><text class="im-x" @click="images.splice(i, 1)">×</text></view>
      <view v-if="images.length < 9" class="im add" @click="pick">＋</view>
    </view>
    <textarea class="textarea" v-model="text" :placeholder="topic && topic.kind === 'weekly' ? topic.title : '说说你看到的、喝到的、读到的…'" maxlength="1000" />
    <block v-if="topics.length">
      <view class="label">发到哪个话题{{ demo ? '' : '（不选也可以）' }}</view>
      <view><text v-for="t in topics" :key="t.id" :class="['tag', topicId === t.id && 'on']" @click="choose(t.id)">{{ t.title }}</text></view>
    </block>
    <view class="gap" />
    <button class="btn" :disabled="busy || (!text.trim() && !images.length)" @click="submit">发布</button>
    <view class="muted" style="margin-top:20rpx">{{ demo ? '只有这里的社群成员能看到。正式版发布前会经过微信内容安全检测。' : '只有来过这里的人看得到。' }}</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { gMode, gTopics, gCreate } from '../../store/group'
import { imgSrc, pickPhotos } from '../../store/img'
const text = ref(''), topicId = ref(''), images = ref([]), busy = ref(false)
const demo = gMode() === 'demo'
const topics = computed(() => gTopics())
onLoad((q) => {
  // 示例空间照旧默认发到第一个话题；真实空间默认不选话题（帖子在「全部」里）
  const ids = topics.value.map((t) => t.id)
  topicId.value = q.topic && ids.includes(q.topic) ? q.topic : demo ? topics.value.find((t) => t.kind !== 'weekly')?.id || ids[0] || '' : ''
})
const topic = computed(() => topics.value.find((t) => t.id === topicId.value) || null)
const choose = (id) => { topicId.value = topicId.value === id && !demo ? '' : id }

async function pick() {
  const got = await pickPhotos(9 - images.value.length)
  got.forEach((im) => { if (images.value.length < 9) images.value.push(im) })
}
function submit() {
  if (busy.value) return
  // 示例空间：没选照片就配一张生成的插画（和示例帖子一样）
  const imgs = images.value.length ? images.value : demo ? [{ seed: 'u' + Date.now(), ratio: 1.1 }] : []
  const r = gCreate({ topicId: topicId.value, text: text.value.trim(), images: imgs })
  if (!r.ok) return uni.showToast({ title: r.msg, icon: 'none' })
  busy.value = true
  uni.showToast({ title: '已发布' })
  setTimeout(() => uni.redirectTo({ url: '/pages/group/post?id=' + r.id }), 500)
}
</script>

<style>
.imgs { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 24rpx; }
.im { position: relative; width: 200rpx; height: 200rpx; border-radius: 0; overflow: hidden; background: #f4ebe4; }
.im-i { width: 100%; height: 100%; }
.im-x { position: absolute; right: 6rpx; top: 0; color: #ffffff; font-size: 36rpx; text-shadow: 0 0 6rpx #000; }
.im.add { display: flex; align-items: center; justify-content: center; font-size: 56rpx; color: #9a8a86; border: 1px dashed #eadfd8; background: transparent; }
</style>
