<template>
  <view class="wrap">
    <view class="label">选几张图（最多 9 张）</view>
    <view class="imgs">
      <view v-for="(im, i) in images" :key="i" class="im"><image :src="imgSrc(im)" mode="aspectFill" class="im-i" /><text class="im-x" @click="images.splice(i, 1)">×</text></view>
      <view v-if="images.length < 9" class="im add" @click="pick">＋</view>
    </view>
    <textarea class="textarea" v-model="text" :placeholder="topic && topic.kind === 'weekly' ? topic.title : '说说你看到的、喝到的、读到的…'" maxlength="1000" />
    <view class="label">发到哪个话题</view>
    <view><text v-for="t in state.topics" :key="t.id" :class="['tag', topicId === t.id && 'on']" @click="topicId = t.id">{{ t.title }}</text></view>
    <view class="gap" />
    <button class="btn" :disabled="!text.trim() && !images.length" @click="submit">发布</button>
    <view class="muted" style="margin-top:20rpx">只有这里的社群成员能看到。正式版发布前会经过微信内容安全检测。</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, createPost, topicById } from '../../store'
import { imgSrc } from '../../store/img'
const text = ref(''), topicId = ref(''), images = ref([])
onLoad((q) => { topicId.value = q.topic || state.topics.find((t) => t.kind !== 'weekly')?.id || state.topics[0]?.id })
const topic = computed(() => topicById(topicId.value))

// 网页演示：把图片压缩成小图存在本机；小程序正式版会上传到云存储
function shrink(path) {
  return new Promise((resolve) => {
    // #ifdef H5
    const img = new Image()
    img.onload = () => {
      const w = Math.min(720, img.width), h = Math.round((img.height / img.width) * w)
      const c = document.createElement('canvas'); c.width = w; c.height = h
      c.getContext('2d').drawImage(img, 0, 0, w, h)
      resolve({ src: c.toDataURL('image/jpeg', 0.72), ratio: h / w })
    }
    img.onerror = () => resolve(null)
    img.src = path
    // #endif
    // #ifndef H5
    uni.getImageInfo({ src: path, success: (r) => resolve({ src: path, ratio: r.height / r.width }), fail: () => resolve({ src: path, ratio: 1.25 }) })
    // #endif
  })
}
function pick() {
  uni.chooseImage({
    count: 9 - images.value.length, sizeType: ['compressed'],
    success: async (r) => { for (const f of r.tempFilePaths) { const im = await shrink(f); if (im) images.value.push(im) } },
  })
}
function submit() {
  const imgs = images.value.length ? images.value : [{ seed: 'u' + Date.now(), ratio: 1.1 }]
  const p = createPost({ topicId: topicId.value, text: text.value.trim(), images: imgs })
  if (!p) return uni.showToast({ title: '请先加入社群', icon: 'none' })
  uni.showToast({ title: '已发布' })
  setTimeout(() => uni.redirectTo({ url: '/pages/group/post?id=' + p.id }), 500)
}
</script>

<style>
.imgs { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 24rpx; }
.im { position: relative; width: 200rpx; height: 200rpx; border-radius: 12rpx; overflow: hidden; background: #f1ebe2; }
.im-i { width: 100%; height: 100%; }
.im-x { position: absolute; right: 6rpx; top: 0; color: #faf7f2; font-size: 36rpx; text-shadow: 0 0 6rpx #000; }
.im.add { display: flex; align-items: center; justify-content: center; font-size: 56rpx; color: #9a8f83; border: 1px dashed #e6ded3; background: transparent; }
</style>
