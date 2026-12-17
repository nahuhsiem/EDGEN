<template>
  <!-- 报名以后：我是哪种票、一共多少、主理人记下付过没有；开始以前可以换 -->
  <view v-if="show" class="kpl">
    <view class="between">
      <text class="kpl-k">{{ kind }}<text v-if="price" class="kpl-p"> · {{ price }}</text></text>
      <text v-if="canSwitch" class="link" @click="flip">{{ reg.kp ? '换回普通票' : reg.kw ? '不要留念票了' : '换成留念票' }}</text>
    </view>
    <view v-if="reg.kp && ev.kp && ev.kp.what" class="muted kpl-l">含：{{ ev.kp.what }}</view>
    <view v-if="reg.kw" class="muted kpl-l">补上的时候还有留念票，才按留念票算。</view>
    <view v-if="reg.kx && !reg.kp && !reg.kw" class="muted kpl-l">想要的留念票没有了，这次是普通票。</view>
    <view v-if="reg.status === 'confirmed' && total > 0" class="muted kpl-l">合计 {{ yuan(total) }}<text v-if="reg.plusOne">{{ ev.price > 0 ? `（带来的朋友按普通票 ${yuan(ev.price)}）` : '（带来的朋友免费）' }}</text> · {{ reg.paid ? '主理人记下已付' : '费用现场或微信里交给主理人' }}</view>
    <view v-if="reg.gave" class="muted kpl-l">留念的东西，主理人已经交给你了。</view>
    <view v-if="reg.kpNo" class="muted kpl-l kpl-bad">{{ kpRefused(reg.kpNo) }}</view>
  </view>
</template>

<script setup>
// 留念票（0.24 起）：票下面的一小段。活动开始以前、主理人还没记下付款的，可以自己换
import { computed } from 'vue'
import { yuan, regTotal, kpLeft, setMyKp, kpRefused, hasStarted } from '../store'
const props = defineProps({ ev: Object, reg: Object })
const total = computed(() => regTotal(props.ev, props.reg))
const show = computed(() => !!props.ev && !!props.reg && (!!props.ev.kp || total.value > 0 || !!props.reg.kp))
const kind = computed(() => (props.reg.kp ? '留念票' : props.reg.kw ? '想要留念票' : '普通票'))
const price = computed(() => {
  const ev = props.ev, r = props.reg
  if (!ev.kp && !(ev.price > 0)) return ''
  return yuan((r.kp || r.kw) && ev.kp ? ev.kp.price : ev.price)
})
const canSwitch = computed(() => {
  const ev = props.ev, r = props.reg
  if (!ev.kp || hasStarted(ev) || r.checkedIn || r.paid || r.gave) return false
  return !!(r.kp || r.kw || r.status === 'waitlist' || kpLeft(ev))
})
function flip() {
  const on = !(props.reg.kp || props.reg.kw)
  const go = () => { const r = setMyKp(props.ev, on); if (r.msg) uni.showToast({ title: r.msg, icon: 'none' }) }
  if (!on && props.reg.kp) return uni.showModal({ title: '换回普通票？', content: '留念票会让给别人，之后不一定还有。', confirmText: '换回', cancelText: '不换', success: (res) => res.confirm && go() })
  go()
}
</script>

<style>
.kpl { margin: 28rpx 0 8rpx; padding: 28rpx 0 4rpx; border-top: 1px solid var(--line); }
.kpl-k { font-size: 28rpx; color: var(--ink); }
.kpl-p { font-family: var(--f-num); }
.kpl-l { margin-top: 8rpx; line-height: 1.7; }
.kpl-bad { color: #b4472e; }
</style>
