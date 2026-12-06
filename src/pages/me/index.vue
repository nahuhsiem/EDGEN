<template>
  <view class="wrap">
    <view class="card">
      <view class="h2">演示：切换视角</view>
      <view class="muted" style="margin-bottom:16rpx">同一个空间，主理人、社群成员、访客看到的内容不一样。</view>
      <view class="seg" style="margin:0">
        <view v-for="r in roles" :key="r.k" :class="['seg-i', state.role === r.k && 'on']" @click="setRole(r.k)">{{ r.t }}</view>
      </view>
      <view v-if="state.role === 'member'" class="muted" style="margin-top:14rpx">当前以「{{ me?.name }}」的身份浏览</view>
    </view>

    <view class="card">
      <view class="h2">演示：空间类型</view>
      <view class="muted" style="margin-bottom:16rpx">切换后会换成对应的示例数据（会清掉当前演示数据）。</view>
      <view><text v-for="k in TYPE_KEYS" :key="k" :class="['tag', state.type === k && 'on']" @click="switchType(k)">{{ TEMPLATES[k].label }}</text></view>
    </view>

    <view v-if="isOwner" class="card">
      <view class="h2">空间资料</view>
      <view class="label">空间名称</view>
      <input class="input" v-model="state.space.name" />
      <view class="label">城市</view>
      <input class="input" v-model="state.space.city" />
      <view class="label">区域 / 地址</view>
      <input class="input" v-model="state.space.district" />
      <view class="label">营业时间</view>
      <input class="input" v-model="state.space.hours" />
      <view class="label">介绍</view>
      <textarea class="textarea" v-model="state.space.intro" />
    </view>

    <button class="btn ghost" @click="reset">恢复演示数据</button>
    <view class="muted" style="text-align:center;margin-top:20rpx">得月 EDGEN · 原型 v0.1 · 数据只保存在本机</view>
  </view>
</template>

<script setup>
import { state, isOwner, me, resetDemo } from '../../store'
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
const roles = [{ k: 'owner', t: '主理人' }, { k: 'member', t: '社群成员' }, { k: 'guest', t: '访客' }]
function setRole(k) {
  state.role = k
  if (k === 'member' && !state.members.find((m) => m.id === state.meId)) state.meId = state.members[0].id
}
function switchType(k) {
  if (k === state.type) return
  uni.showModal({ title: `切换为${TEMPLATES[k].label}？`, content: '会换成该类型的示例数据', success: (r) => r.confirm && resetDemo(k) })
}
const reset = () => uni.showModal({ title: '恢复演示数据？', success: (r) => r.confirm && resetDemo() })
</script>
