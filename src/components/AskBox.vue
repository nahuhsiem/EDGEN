<template>
  <view v-if="ev && ev.ask && (!started || mine)" class="askb">
    <view class="askb-k">主理人想问</view>
    <view class="askb-q">{{ ev.ask }}</view>
    <block v-if="editing">
      <textarea class="textarea askb-in" v-model="draft" maxlength="100" placeholder="可以不填" />
      <view class="muted">只有主理人看得到</view>
      <view class="askb-acts"><text class="link" @click="save">保存</text><text class="link" @click="editing = false">算了</text></view>
    </block>
    <block v-else>
      <view v-if="mine" class="askb-a">{{ mine }}</view>
      <view :class="['muted', bad && 'askb-bad']">{{ note }}</view>
      <view v-if="!started" class="askb-acts"><text class="link" @click="edit">{{ mine ? '改一下' : '回答一下' }}</text></view>
    </block>
  </view>
</template>

<script setup>
// 报名以后：主理人的那个问题和我的回答（0.24 起）。活动开始前随时可以改；只有主理人看得到
import { ref, computed } from 'vue'
import { answerOf, myAnswerState, setMyAnswer, hasStarted } from '../store'
const props = defineProps({ ev: Object, reg: Object })
const editing = ref(false), draft = ref('')
const mine = computed(() => answerOf(props.ev, props.reg))
const started = computed(() => hasStarted(props.ev))
const ast = computed(() => myAnswerState(props.ev))
const WHY = {
  risky: '这句没有通过微信的安全检测，换个说法吧', started: '活动已经开始，这句没来得及送到', noask: '主理人把这个问题拿掉了',
  noreg: '你的报名还不在名单上，这句没送到', old: '没送到主理人那里，等小程序更新以后再试',
}
const bad = computed(() => ast.value.st === 'no')
const note = computed(() => {
  if (started.value) return '活动开始了，回答不能再改'
  if (bad.value) return WHY[ast.value.why] || '没送到主理人那里，过一会儿再试'
  if (ast.value.st === 'up') return '只有主理人看得到 · 正在发给 TA'
  return mine.value ? '只有主理人看得到' : '可以不答。答了只有主理人看得到'
})
function edit() { draft.value = mine.value; editing.value = true }
function save() {
  const r = setMyAnswer(props.ev, draft.value)
  uni.showToast({ title: r.msg, icon: 'none' })
  if (r.ok) editing.value = false
}
</script>

<style>
.askb { margin: 36rpx 0 8rpx; padding: 32rpx 0 8rpx; border-top: 1px solid var(--line); }
.askb-k { font-size: 22rpx; color: var(--stone); letter-spacing: 2rpx; }
.askb-q { font-family: var(--f-title); font-size: 32rpx; line-height: 1.5; margin: 6rpx 0 12rpx; }
.askb-a { line-height: 1.8; margin-bottom: 8rpx; white-space: pre-wrap; }
.askb-in { margin-top: 8rpx; }
.askb-acts { display: flex; gap: 40rpx; margin-top: 20rpx; }
.askb-bad { color: #b4472e; }
</style>
