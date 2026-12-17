<template>
  <view class="ss" @click="$emit('close')">
    <view class="ss-in" @click.stop>
      <view class="between">
        <view class="en ss-k">wechat<text class="zh"> · 对方会收到这样一张卡片</text></view>
        <text class="ss-x" @click="$emit('close')">×</text>
      </view>
      <view class="ss-card">
        <view class="ss-app"><view class="ss-dot" /><text>得月 WITH MOON</text></view>
        <view class="ss-title">{{ info.title }}</view>
        <image v-if="info.image" class="ss-img" :src="info.image" mode="aspectFill" />
        <!-- 没有封面：微信会截这一页当封面 -->
        <view v-else class="ss-img ss-shot">这一页的截图</view>
        <view class="ss-foot">小程序</view>
      </view>
      <view class="muted ss-note">网页演示里没有微信，这里只是模拟。在小程序里，这一步会打开微信的「发送给朋友」。</view>
      <button v-if="info.sim" class="btn" @click="simulate">{{ info.sim === 'owner' ? '模拟：主理人点开这张卡片' : '模拟：朋友点开这张卡片' }}</button>
      <view class="ss-copy"><text class="link" @click="copy">复制卡片路径</text></view>
    </view>
  </view>
</template>

<script setup>
// 网页演示用：模拟微信的转发。info = { title, path, image, sim: 'friend' | 'owner' | '' }
const props = defineProps({ info: { type: Object, required: true } })
const emit = defineEmits(['close'])
function simulate() {
  emit('close')
  uni.reLaunch({ url: props.info.path + (props.info.sim === 'friend' ? '&as=guest' : '') })
}
function copy() {
  uni.setClipboardData({ data: props.info.path, fail: () => uni.showToast({ title: '没复制成', icon: 'none' }) })
}
</script>

<style>
.ss { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 200; background: rgba(28, 27, 25, .4); display: flex; align-items: flex-end; }
.ss-in { width: 100%; box-sizing: border-box; background: #ffffff; padding: 40rpx 48rpx calc(48rpx + env(safe-area-inset-bottom)); }
.ss-k { font-size: 20rpx; color: #9a8a86; }
.ss-x { font-size: 48rpx; line-height: 1; color: #9a9a9a; padding: 0 8rpx; }
.ss-card { width: 440rpx; margin: 32rpx auto 24rpx; padding: 24rpx 24rpx 16rpx; border: 1px solid #eadfd8; border-radius: 12rpx; background: #ffffff; box-shadow: 0 8rpx 32rpx rgba(110, 70, 72, .08); }
.ss-app { display: flex; align-items: center; font-size: 20rpx; color: #9a9a9a; }
.ss-dot { width: 24rpx; height: 24rpx; border-radius: 50%; border: 1px solid #4a3b3d; margin-right: 10rpx; box-sizing: border-box; }
.ss-title { font-size: 26rpx; line-height: 1.5; color: #1c1b19; margin: 10rpx 0 12rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ss-img { width: 100%; height: 314rpx; display: block; background: #f4ebe4; }
.ss-shot { display: flex; align-items: center; justify-content: center; font-size: 22rpx; letter-spacing: 4rpx; color: #9a9a9a; }
.ss-foot { font-size: 18rpx; color: #9a9a9a; margin-top: 12rpx; padding-top: 10rpx; border-top: 1px solid #f0f0f0; }
.ss-note { text-align: center; margin-bottom: 28rpx; }
.ss-copy { text-align: center; margin-top: 28rpx; }
</style>
