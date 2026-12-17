<template>
  <view v-if="p" class="pp">
    <swiper v-if="p.images.length" class="sw" :style="{ height: swH }" :indicator-dots="p.images.length > 1" indicator-active-color="#a85a64">
      <swiper-item v-for="(im, i) in p.images" :key="i"><image class="sw-img" :src="pic(im, i)" mode="aspectFill" @error="imgFail(im.src)" /></swiper-item>
    </swiper>
    <view class="wrap" style="padding-top:28rpx">
      <view class="between">
        <view class="row"><view class="avatar">{{ gWho(p).slice(0, 1) }}</view>
          <view><view>{{ gWho(p) }}<text v-if="p.host" class="tag moon" style="margin-left:10rpx">主理人</text></view><view class="muted">{{ gWhen(p.at) }}</view></view></view>
        <text v-if="topic" class="tag" @click="back">{{ topic.title }}</text>
      </view>
      <view v-if="p.st" :class="['pst-line', p.st]">{{ p.st === 'up' ? upText : '没发出去：' + whyText(p.why) + '。可以删掉再发一次。' }}</view>
      <view v-else-if="p.hidden && !isOwner" class="pst-line">主理人把这篇收起来了，现在只有你和主理人看得到。</view>
      <view v-if="p.text" class="body pp-text">{{ p.text }}</view>
      <view class="row acts">
        <text v-if="!p.st" :class="['like-b', p.liked && 'on']" @click="gLike(p.id)">{{ p.liked ? '♥' : '♡' }} {{ p.nl }}</text>
        <text class="muted">评论 {{ p.comments.length }}</text>
        <text v-if="canDel" class="muted del" @click="delPost">删除</text>
      </view>
      <view v-if="isOwner && !p.st" class="row" style="gap:16rpx;margin-bottom:12rpx">
        <button class="btn small ghost" @click="gFlag(p.id, { featured: !p.featured })">{{ p.featured ? '取消精选' : '设为精选' }}</button>
        <button class="btn small ghost" @click="gFlag(p.id, { hidden: !p.hidden })">{{ p.hidden ? '恢复显示' : '隐藏' }}</button>
      </view>

      <view class="card">
        <view v-for="c in p.comments" :key="c.id" class="cm" @click="reply(c)">
          <view class="row"><view class="avatar sm">{{ gWho(c).slice(0, 1) }}</view>
            <view style="flex:1">
              <text class="cm-n">{{ gWho(c) }}</text><text v-if="c.host" class="tag moon" style="margin-left:10rpx">主理人</text>
              <view class="cm-t"><text v-if="c.re" class="muted">回复 {{ c.re }}：</text>{{ c.text }}</view>
              <view v-if="c.st || gCanDelCm(c)" class="row cm-f">
                <text v-if="c.st" :class="['pst', c.st]">{{ c.st === 'up' ? '发送中' : '没发出去 · ' + whyText(c.why) }}</text>
                <text v-if="gCanDelCm(c)" class="muted del" @click.stop="delCm(c)">删除</text>
              </view>
            </view>
          </view>
        </view>
        <view v-if="!p.comments.length" class="muted">还没有评论，说点什么吧</view>
      </view>
      <view style="height:140rpx" />
    </view>
    <view v-if="canTalk" class="bar">
      <input class="bar-in" v-model="text" :placeholder="re ? '回复 ' + re.name : '写评论…'" maxlength="300" confirm-type="send" @confirm="send" />
      <text class="bar-send" @click="send">发送</text>
    </view>
  </view>
  <view v-else class="wrap"><view class="muted" style="margin-top:120rpx;text-align:center">这篇帖子已经不在了</view></view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { state, isOwner } from '../../store'
import { gMode, gPost, gTopics, gGate, gLike, gComment, gUncomment, gUnpost, gFlag, gCanDel, gCanDelCm, gWho, gWhen, whyText } from '../../store/group'
import { pullGroup, net } from '../../store/sync'
import { imgSrc, broken, imgFail } from '../../store/img'
import { art } from '../../store/art'
const id = ref(''), text = ref(''), re = ref(null)
onLoad((q) => (id.value = q.id || ''))
onShow(() => { if (gMode() === 'cloud') pullGroup() })
const p = computed(() => (id.value ? gPost(id.value) : null))
const topic = computed(() => (p.value && p.value.topicId ? gTopics().find((t) => t.id === p.value.topicId) || null : null))
const canDel = computed(() => gCanDel(p.value))
// 能写评论：进得了小组，这篇也不是「没发出去」的
const canTalk = computed(() => !gGate() && p.value && p.value.st !== 'no')
const upText = computed(() => (net.bad ? '还没发出去：连上网会自动发。' : '正在发…'))
const swH = computed(() => `${Math.min(1.4, p.value.images[0]?.ratio || 1.2) * 750}rpx`)
const pic = (im, i) => (im.src && broken[im.src] ? art(p.value.id + i, state.type, im.ratio || 1.25) : imgSrc(im))
const reply = (c) => { if (canTalk.value) re.value = { id: c.aid || '', name: gWho(c) } }
function send() {
  if (!gComment(p.value.id, text.value, re.value)) return
  text.value = ''; re.value = null
}
function delCm(c) {
  uni.showModal({ title: '删除这条评论？', confirmText: '删除', cancelText: '取消', success: (r) => { if (r.confirm) gUncomment(p.value.id, c.id) } })
}
function delPost() {
  const pid = p.value.id
  uni.showModal({ title: '删除这篇帖子？', content: '照片和评论会一起删掉。', confirmText: '删除', cancelText: '取消', success: (r) => {
    if (!r.confirm) return
    gUnpost(pid)
    uni.showToast({ title: '已删除', icon: 'none' })
    setTimeout(() => goBack(), 400)
  } })
}
const back = () => goBack()
</script>

<style>
.pp { background: #fbf6f1; min-height: 100vh; }
.sw { width: 100%; background: #f4ebe4; }
.sw-img { width: 100%; height: 100%; }
.pp-text { margin: 24rpx 0; font-size: 30rpx; }
.acts { gap: 32rpx; margin-bottom: 20rpx; }
.like-b { font-size: 28rpx; }
.like-b.on { color: #9b4a2f; }
.del { margin-left: auto; padding: 4rpx 0 4rpx 20rpx; }
.pst-line { margin-top: 20rpx; font-size: 24rpx; color: #9a8a86; }
.pst-line.no { color: #9b4a2f; }
.cm { padding: 16rpx 0; }
.avatar.sm { width: 56rpx; height: 56rpx; font-size: 24rpx; }
.cm-n { font-size: 24rpx; color: #9a8a86; }
.cm-t { font-size: 28rpx; line-height: 1.6; }
.cm-f { margin-top: 6rpx; gap: 20rpx; }
.pst { font-size: 20rpx; color: #9a8a86; }
.pst.no { color: #9b4a2f; }
.bar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 20rpx; padding: 18rpx 32rpx calc(18rpx + env(safe-area-inset-bottom)); background: #fbf6f1; border-top: 1px solid #eadfd8; }
.bar-in { flex: 1; background: #f4ebe4; border-radius: 0; padding: 14rpx 28rpx; font-size: 26rpx; }
.bar-send { font-size: 28rpx; }
</style>
