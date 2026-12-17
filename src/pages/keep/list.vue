<template>
  <view class="wrap kl">
    <view class="en kl-k">moonlight specimens</view>
    <view class="h1">我的标本</view>
    <view class="muted kl-sub">去过的活动，主理人替你留下的那一天。</view>

    <block v-for="g in groups" :key="g.key">
      <view class="en kl-sec">{{ g.en }}<text class="zh"> · {{ g.zh }}</text></view>
      <view class="kl-grid">
        <view v-for="k in g.list" :key="idOf(k)" class="kl-i" @click="open(k)">
          <view class="kl-ph">
            <image v-if="k.photo && !bad[idOf(k)]" class="kl-img" :src="k.photo" mode="aspectFill" lazy-load @error="onBad(k)" />
            <view v-else class="kl-mbox"><image class="kl-moon" :src="moonImg(k)" mode="aspectFit" /></view>
          </view>
          <view class="kl-t">{{ k.title }}</view>
          <view class="kl-s">{{ dot(k.date) }}<text v-if="k.space"> · {{ short(k.space) }}</text></view>
        </view>
      </view>
    </block>

    <view v-if="!groups.length" class="kl-empty">
      <image class="kl-emoon" :src="tonight" mode="aspectFit" />
      <view class="kl-et">{{ loading ? '正在取…' : '参加一场活动，这里会留下那天的月亮。' }}</view>
    </view>

    <block v-if="hidden.length">
      <view class="kl-hid"><text class="link" @click="showHid = !showHid">{{ showHid ? '收起藏起来的' : '藏起来的' }}</text></view>
      <block v-if="showHid">
        <view v-for="k in hidden" :key="'h' + idOf(k)" class="kl-hr">
          <view class="kl-hb" @click="open(k)"><view class="kl-ht">{{ k.title }}</view><view class="kl-s">{{ dot(k.date) }}<text v-if="k.space"> · {{ short(k.space) }}</text></view></view>
          <text class="link" @click="unhide(k)">放回来</text>
        </view>
      </block>
    </block>
  </view>
</template>

<script setup>
// 我的标本（0.24 起）：各家空间主理人送来的月光标本，最近的在前，按季节分组。点开看大图；藏起来的放在最下面，能放回来。
// 不数一共几份，不留空格子，不给徽章
import { ref, reactive, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { state, me, eventById } from '../../store'
import { bySeason, sampleHide } from '../../store/keep'
import { allKeeps, inSample } from '../../store/keeplist'
import { pullKeeps, hideMyKeep } from '../../store/sync'
import { cloudOn } from '../../store/cloud'
import { moonOn, moonSvg } from '../../store/moon'
import { imgFail } from '../../store/img'

const loading = ref(false), showHid = ref(false)
const bad = reactive({})
const all = computed(() => allKeeps())
const groups = computed(() => bySeason(all.value.filter((k) => !k.hide)))
const hidden = computed(() => bySeason(all.value.filter((k) => k.hide)).reduce((a, g) => a.concat(g.list), []))
const idOf = (k) => (k.demo ? 'd.' + k.demo : k.sid + '.' + k.eid)
const short = (s) => String(s || '').replace(/（.*）/, '')
const dot = (d) => (/^\d{4}-\d\d-\d\d$/.test(String(d || '')) ? `${d.slice(5, 7)}.${d.slice(8)}` : '')
const at = (k) => Date.parse(`${k.date}T${k.time || '20:00'}:00+08:00`)
const moonImg = (k) => moonSvg(moonOn(k.date, at(k)))
const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10)
const tonight = computed(() => moonSvg(moonOn(today(), Date.now())))
const onBad = (k) => { bad[idOf(k)] = true; imgFail(k.photo) }

onShow(async () => {
  if (inSample() || !cloudOn()) return
  loading.value = !all.value.length
  await pullKeeps()
  loading.value = false
})

function open(k) {
  uni.navigateTo({ url: k.demo ? `/pages/keep/view?demo=${k.demo}` : `/pages/keep/view?sid=${k.sid}&eid=${k.eid}` })
}
function unhide(k) {
  if (k.demo) { if (me.value && !state.kind) sampleHide(eventById(k.demo), me.value.id, false) }
  else hideMyKeep(k.sid, k.eid, false)
  uni.showToast({ title: '放回来了', icon: 'none' })
}
</script>

<style>
.kl-k { font-size: 20rpx; color: var(--stone); margin-top: 24rpx; }
.kl .h1 { margin-top: 16rpx; }
.kl-sub { margin: 12rpx 0 8rpx; line-height: 1.8; }
.kl-sec { font-size: 20rpx; color: var(--stone); margin: 56rpx 0 20rpx; padding-top: 20rpx; border-top: 1px solid var(--ink); }
.kl-grid { display: flex; flex-wrap: wrap; justify-content: space-between; }
.kl-i { width: 47%; margin-bottom: 36rpx; }
.kl-ph { width: 100%; height: 0; padding-bottom: 100%; position: relative; background: var(--wall); overflow: hidden; }
.kl-img, .kl-mbox { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.kl-mbox { display: flex; align-items: center; justify-content: center; }
.kl-moon { width: 44%; height: 44%; }
.kl-t { font-family: var(--f-title); font-size: 28rpx; line-height: 1.4; margin-top: 14rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kl-s { font-size: 22rpx; color: var(--stone); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kl-empty { margin-top: 120rpx; display: flex; flex-direction: column; align-items: center; }
.kl-emoon { width: 120rpx; height: 120rpx; }
.kl-et { margin-top: 36rpx; font-size: 26rpx; color: var(--stone); line-height: 1.8; text-align: center; }
.kl-hid { margin-top: 56rpx; padding-top: 28rpx; border-top: 1px solid var(--line); }
.kl-hr { display: flex; align-items: center; gap: 20rpx; padding: 22rpx 0; border-bottom: 1px solid var(--line); }
.kl-hb { flex: 1; min-width: 0; }
.kl-ht { font-family: var(--f-title); font-size: 28rpx; line-height: 1.4; }
</style>
