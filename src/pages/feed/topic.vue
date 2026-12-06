<template>
  <view v-if="t" class="wrap">
    <view class="card">
      <view class="h2">{{ t.title }}</view>
      <view class="body">{{ t.body }}</view>
      <view class="muted" style="margin-top:10rpx">{{ t.author }} · {{ t.at }}</view>
    </view>
    <view class="sec"><text class="sec-t">回复 {{ t.replies.length }}</text></view>
    <view v-for="(r, i) in t.replies" :key="i" class="card row" style="align-items:flex-start">
      <view class="avatar">{{ r.author.slice(0, 1) }}</view>
      <view style="flex:1">
        <view class="between"><text style="font-weight:600">{{ r.author }}</text><text class="muted">{{ r.at }}</text></view>
        <view class="body">{{ r.body }}</view>
      </view>
    </view>
    <view class="card">
      <textarea class="textarea" style="height:140rpx" v-model="text" placeholder="写下你的回复" />
      <button class="btn" :disabled="!text" @click="send">回复</button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, reply } from '../../store'
const id = ref(''), text = ref('')
onLoad((q) => (id.value = q.id))
const t = computed(() => state.topics.find((x) => x.id === id.value))
function send() { reply(t.value, text.value); text.value = '' }
</script>
