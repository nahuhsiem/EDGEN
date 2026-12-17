<template>
  <!-- 报名前：选普通票还是留念票，看清一共多少（带来的朋友按普通票） -->
  <view v-if="ev && (ev.kp || total > 0)" class="card kpk">
    <block v-if="ev.kp">
      <view class="label" style="margin-top:0">选一种票</view>
      <view class="kpk-opts">
        <view :class="['kpk-o', !modelValue && 'on']" @click="pick(false)">
          <text class="kpk-t">普通票</text><text class="kpk-p">{{ yuan(ev.price) }}</text>
        </view>
        <view :class="['kpk-o', modelValue && 'on', !can && 'gone']" @click="pick(true)">
          <text class="kpk-t">留念票</text><text class="kpk-p">{{ can ? yuan(ev.kp.price) : '没有了' }}</text>
        </view>
      </view>
      <view v-if="ev.kp.what" class="kpk-what">留念票含：{{ ev.kp.what }}</view>
      <view v-if="modelValue && full" class="muted kpk-n">名额满了，你会先排候补。补上的时候还有留念票，才按留念票算；没有了就是普通票。</view>
    </block>
    <view v-if="total > 0" class="kpk-sum">合计 {{ yuan(total) }}<text v-if="plusOne" class="muted kpk-br">{{ ev.price > 0 ? `你 ${yuan(own)}（${modelValue && ev.kp ? '留念票' : '普通票'}）+ 朋友 ${yuan(ev.price)}（普通票）` : `你 ${yuan(own)}（留念票），带来的朋友免费` }}</text></view>
    <view v-if="total > 0" class="muted">费用现场或微信里交给主理人</view>
  </view>
</template>

<script setup>
// 留念票（0.24 起）：报名前选哪一种票。一次报名最多一张留念票，带来的朋友按普通票
import { computed } from 'vue'
import { yuan, totalOf, kpLeft } from '../store'
const props = defineProps({ ev: Object, plusOne: Boolean, full: Boolean, modelValue: Boolean })
const emit = defineEmits(['update:modelValue'])
// 现在还有，或者反正要排候补（候补的只是记下想要，补上的时候还有才算）
const can = computed(() => kpLeft(props.ev) || props.full)
const own = computed(() => totalOf(props.ev, props.modelValue, false))
const total = computed(() => totalOf(props.ev, props.modelValue, props.plusOne))
function pick(kp) {
  if (kp && !can.value) return uni.showToast({ title: '留念票没有了', icon: 'none' })
  emit('update:modelValue', kp)
}
</script>

<style>
.kpk-opts { display: flex; gap: 24rpx; margin: 12rpx 0 4rpx; }
.kpk-o { flex: 1; border: 1px solid var(--line); padding: 24rpx 28rpx; display: flex; justify-content: space-between; align-items: baseline; }
.kpk-o.on { border-color: var(--ink); }
.kpk-o.gone { opacity: 0.45; }
.kpk-t { font-size: 28rpx; color: var(--ink); }
.kpk-o.on .kpk-t { font-weight: 600; }
.kpk-p { font-family: var(--f-num); font-size: 28rpx; color: var(--ink); }
.kpk-what { margin-top: 16rpx; font-size: 26rpx; line-height: 1.7; color: var(--ink); }
.kpk-n { margin-top: 12rpx; line-height: 1.7; }
.kpk-sum { margin: 24rpx 0 4rpx; font-size: 30rpx; color: var(--ink); }
.kpk-br { display: block; margin-top: 4rpx; }
</style>
