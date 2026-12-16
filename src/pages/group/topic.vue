<template>
  <view class="wrap">
    <view class="seg" style="margin-top:20rpx">
      <view :class="['seg-i', kind === 'theme' && 'on']" @click="kind = 'theme'">开一个话题</view>
      <view :class="['seg-i', kind === 'weekly' && 'on']" @click="kind = 'weekly'">本周一问</view>
    </view>
    <block v-if="kind === 'weekly'">
      <view class="label">挑一个问题，或者自己写</view>
      <view><text v-for="q in prompts" :key="q" :class="['tag', title === q && 'on']" @click="title = q">{{ q }}</text></view>
    </block>
    <view class="label">{{ kind === 'weekly' ? '问题' : '话题名称（比如某个展、某场活动、一件新品）' }}</view>
    <input class="input" v-model="title" placeholder="写个名字" maxlength="30" />
    <view class="label">一句说明（选填）</view>
    <input class="input" v-model="desc" placeholder="想让大家在这里聊什么" maxlength="60" />
    <button class="btn" :disabled="!title.trim()" @click="save">发布</button>
    <view class="muted" style="margin-top:20rpx">活动结束后，系统会自动为它开一个「现场」话题，方便大家发照片。</view>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { ref, computed } from 'vue'
import { state } from '../../store'
import { gNewTopic } from '../../store/group'
import { TEMPLATES } from '../../store/templates'
const kind = ref('theme'), title = ref(''), desc = ref('')
const prompts = computed(() => [TEMPLATES[state.type].weeklyQ, '最近让你开心的一件小事？', '下次想在这里做什么活动？', '推荐一个你喜欢的宁波角落'])
function save() {
  gNewTopic({ title: title.value.trim().slice(0, 30), desc: desc.value.trim().slice(0, 60), kind: kind.value })
  uni.showToast({ title: '已发布' })
  setTimeout(() => goBack(), 500)
}
</script>
