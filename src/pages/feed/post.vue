<template>
  <view class="wrap">
    <view class="card">
      <view class="label">{{ kind === 'announce' ? '公告标题' : '话题名称（比如某个展、某场活动）' }}</view>
      <input class="input" v-model="title" placeholder="写个标题" />
      <view class="label">内容</view>
      <textarea class="textarea" v-model="body" placeholder="写点什么" />
      <view v-if="kind === 'announce'" class="between">
        <text>置顶</text><switch :checked="pinned" @change="pinned = $event.detail.value" color="#12365a" />
      </view>
    </view>
    <button class="btn" :disabled="!title" @click="submit">发布</button>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { postAnnouncement } from '../../store'
const kind = ref('announce'), title = ref(''), body = ref(''), pinned = ref(false)
onLoad((q) => {
  kind.value = q.kind || 'announce'
  uni.setNavigationBarTitle({ title: kind.value === 'announce' ? '发公告' : '新话题' })
})
function submit() {
  if (kind.value === 'announce') postAnnouncement({ title: title.value, body: body.value, pinned: pinned.value })
  uni.showToast({ title: '已发布' })
  setTimeout(() => goBack(), 500)
}
</script>
