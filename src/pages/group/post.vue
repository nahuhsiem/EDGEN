<template>
  <view v-if="p" class="pp">
    <swiper class="sw" :style="{ height: swH }" :indicator-dots="p.images.length > 1" indicator-active-color="#12365a">
      <swiper-item v-for="(im, i) in p.images" :key="i"><image class="sw-img" :src="imgSrc(im)" mode="aspectFill" /></swiper-item>
    </swiper>
    <view class="wrap" style="padding-top:28rpx">
      <view class="between">
        <view class="row"><view class="avatar">{{ authorName(p.authorId).slice(0, 1) }}</view><view><view>{{ authorName(p.authorId) }}</view><view class="muted">{{ p.at }}</view></view></view>
        <text v-if="topic" class="tag" @click="back">{{ topic.title }}</text>
      </view>
      <view class="body pp-text">{{ p.text }}</view>
      <view class="row acts">
        <text :class="['like-b', liked && 'on']" @click="toggleLike(p)">{{ liked ? '♥' : '♡' }} {{ p.likes.length }}</text>
        <text class="muted">评论 {{ p.comments.length }}</text>
      </view>
      <view v-if="isOwner" class="row" style="gap:16rpx;margin-bottom:12rpx">
        <button class="btn small ghost" @click="p.featured = !p.featured">{{ p.featured ? '取消精选' : '精选到首页' }}</button>
        <button class="btn small ghost" @click="p.hidden = !p.hidden">{{ p.hidden ? '恢复显示' : '隐藏' }}</button>
      </view>

      <view class="card">
        <view v-for="c in p.comments" :key="c.id" class="cm" @click="replyTo = c.authorId">
          <view class="row"><view class="avatar sm">{{ authorName(c.authorId).slice(0, 1) }}</view>
            <view style="flex:1">
              <text class="cm-n">{{ authorName(c.authorId) }}</text><text v-if="c.authorId === 'owner'" class="tag moon" style="margin-left:10rpx">主理人</text>
              <view class="cm-t"><text v-if="c.replyTo" class="muted">回复 {{ authorName(c.replyTo) }}：</text>{{ c.text }}</view>
            </view>
          </view>
        </view>
        <view v-if="!p.comments.length" class="muted">还没有评论，说点什么吧</view>
      </view>
      <view style="height:140rpx" />
    </view>
    <view v-if="state.role !== 'guest'" class="bar">
      <input class="bar-in" v-model="text" :placeholder="replyTo ? '回复 ' + authorName(replyTo) : '写评论…'" confirm-type="send" @confirm="send" />
      <text class="bar-send" @click="send">发送</text>
    </view>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, isOwner, authorName, postById, topicById, toggleLike, addComment, myId } from '../../store'
import { imgSrc } from '../../store/img'
const id = ref(''), text = ref(''), replyTo = ref('')
onLoad((q) => (id.value = q.id))
const p = computed(() => postById(id.value))
const topic = computed(() => topicById(p.value?.topicId))
const liked = computed(() => p.value.likes.includes(myId()))
const swH = computed(() => `${Math.min(1.4, p.value.images[0]?.ratio || 1.2) * 750}rpx`)
function send() { addComment(p.value, text.value, replyTo.value); text.value = ''; replyTo.value = '' }
const back = () => goBack()
</script>

<style>
.pp { background: #ffffff; min-height: 100vh; }
.sw { width: 100%; background: #f5f5f5; }
.sw-img { width: 100%; height: 100%; }
.pp-text { margin: 24rpx 0; font-size: 30rpx; }
.acts { gap: 32rpx; margin-bottom: 20rpx; }
.like-b { font-size: 28rpx; }
.like-b.on { color: #9b4a2f; }
.cm { padding: 16rpx 0; }
.avatar.sm { width: 56rpx; height: 56rpx; font-size: 24rpx; }
.cm-n { font-size: 24rpx; color: #777777; }
.cm-t { font-size: 28rpx; line-height: 1.6; }
.bar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 20rpx; padding: 18rpx 32rpx calc(18rpx + env(safe-area-inset-bottom)); background: #ffffff; border-top: 1px solid #e3e3e3; }
.bar-in { flex: 1; background: #f5f5f5; border-radius: 0; padding: 14rpx 28rpx; font-size: 26rpx; }
.bar-send { font-size: 28rpx; }
</style>
