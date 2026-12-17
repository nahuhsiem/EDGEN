<template>
  <view v-if="ev" class="wrap">
    <view class="en km-k">moonlight specimen<text class="zh"> · 月光标本</text></view>
    <view class="h1 km-t">{{ ev.title }}</view>
    <view class="muted">{{ ev.date }} {{ ev.time }} · 送给签到过的人</view>

    <view v-if="!started" class="banner">活动开始以后才能做。</view>
    <view v-else-if="ev.cancelled" class="banner">这场活动取消了。</view>
    <!-- 先看看：客人收到的样子 -->
    <block v-else-if="look">
      <view class="muted km-look-n">{{ sample ? sample.name + ' 会收到这样一份' : '来的人会收到这样一份' }}<text v-if="sample && sample.note">（写给 TA 的那句，只有 TA 和你看得到）</text></view>
      <KeepCard :k="previewK" :note-label="'写给你的'" />
      <view class="row km-btns">
        <button class="btn ghost km-b1" @click="look = false">再改改</button>
        <button v-if="showSend" :class="['btn', 'km-b2', (!canSend || busy) && 'off']" @click="send">{{ busy ? '正在送…' : sendLabel }}</button>
      </view>
    </block>
    <block v-else>
      <view v-if="sent" class="banner">已经送给 {{ sentNames }}。</view>

      <view class="label km-l1">一张照片（可以不放，就是那天的月亮）</view>
      <scroll-view scroll-x class="km-pics">
        <view class="km-pics-in">
          <view :class="['km-pic', 'km-none', !f.photo && 'on']" @click="f.photo = ''"><image class="km-none-m" :src="moonImg" mode="aspectFit" /></view>
          <view class="km-pic km-add" @click="pickOne"><text class="km-add-t">从手机里选</text></view>
          <view v-if="extraPic" class="km-pic on"><image class="km-pic-i" :src="extraPic" mode="aspectFill" @error="imgFail(extraPic)" /></view>
          <view v-for="p in wallPics" :key="p" :class="['km-pic', f.photo === p && 'on']" @click="f.photo = p"><image class="km-pic-i" :src="p" mode="aspectFill" @error="imgFail(p)" /></view>
        </view>
      </scroll-view>
      <view class="muted km-n">{{ wallPics.length ? '后面几张是现场照片墙上的。' : '' }}用一张照片里的人都愿意被分享的。</view>

      <view class="label">给大家的一句话</view>
      <input class="input km-line" v-model="f.line" :maxlength="KEEP_LINE" placeholder="谢谢你们那天来" />

      <view v-if="rows.length" class="between km-one" @click="openNotes = !openNotes"><text>写给某一位（可不写）</text><text class="link">{{ openNotes ? '收起' : '展开' }}</text></view>
      <block v-if="openNotes && rows.length">
        <view v-for="r in rows" :key="r.id" class="km-nr">
          <view class="km-nn">{{ r.name }}</view>
          <input class="input km-ni" :value="f.notes[r.id] || ''" @input="f.notes[r.id] = $event.detail.value" :maxlength="KEEP_LINE" placeholder="只有 TA 和你看得到" />
        </view>
      </block>

      <view v-if="!sent || fresh.length || skipNames.length || plus" class="card km-to">
        <view v-if="!rows.length">还没有人签到。签到过的人才会收到。</view>
        <view v-else-if="!sent">会送给：{{ rows.map((r) => r.name).join('、') }}</view>
        <view v-else-if="fresh.length">{{ fresh.map((r) => r.name).join('、') }} 是后来签到的，还没收到。</view>
        <view v-if="skipNames.length" class="muted km-skip">{{ skipNames.join('、') }} 是你手记的名字（或者发卡片来的），收不到。</view>
        <view v-if="plus" class="muted km-skip">带来的朋友没有自己的票，收不到。</view>
      </view>

      <view class="row km-btns">
        <button class="btn ghost km-b1" @click="look = true">先看看</button>
        <button v-if="showSend" :class="['btn', 'km-b2', (!canSend || busy) && 'off']" @click="send">{{ busy ? '正在送…' : sendLabel }}</button>
      </view>
      <view v-if="sent && !showSend" class="muted km-done">都送到了。改了照片或者话，再送一遍就会更新。</view>
      <view v-if="sent" class="acts">
        <text class="link" @click="toView">看看大家收到的样子</text>
        <text v-if="sent.photo" class="link" @click="withdraw">撤回照片</text>
      </view>
    </block>
  </view>
  <view v-else class="wrap"><view class="banner">这场活动已经不在了。</view></view>
</template>

<script setup>
// 主理人做月光标本（0.24 起）：活动开始以后，一页做完：挑一张照片（现场照片墙上的，或者手机里的；也可以不放）、
// 写一句给大家的话、愿意的话给某一位写一句，先看看，再送给签到过的人。
// 送出去以后还能改：换照片、改话、补送给后来签到的人、撤回照片，都是再送一遍。
// 示例空间（不连云）：标本记在活动身上，示例成员直接看得到
import { ref, reactive, computed, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { state, eventById, memberById, hasStarted } from '../../store'
import { gPosts, gTopics } from '../../store/group'
import { net, pull, pullGroup } from '../../store/sync'
import { imgSrc, imgFail, pickCover } from '../../store/img'
import { cloudOn, isCloudFile } from '../../store/cloud'
import { moonOn, moonSvg } from '../../store/moon'
import { KEEP_LINE, hostKeep, fetchHostKeep, draftOf, setDraft, dropDraft, sendKeep, keepWhy, sampleSend } from '../../store/keep'
import KeepCard from '../../components/KeepCard.vue'

const id = ref('')
onLoad((q) => { id.value = q.id || '' })
const ev = computed(() => eventById(id.value))
// 连着云的自己的空间 / 示例空间（主理人视角）
const real = computed(() => state.kind === 'own')
const sid = computed(() => state.sid)
const started = computed(() => !!ev.value && hasStarted(ev.value))
const nameOf = (mid) => (memberById(mid) || {}).name || ''
const look = ref(false), busy = ref(false), openNotes = ref(false)
const f = reactive({ photo: '', line: '', notes: {} })

// 收得到的人：名额确认了、签到过的；真实空间里还要是自己在小程序里报的名（有微信身份，live）
const inRows = computed(() => (ev.value ? ev.value.registrations.filter((r) => r.status === 'confirmed' && r.checkedIn) : []))
const rows = computed(() => inRows.value.filter((r) => !real.value || r.live)
  .map((r) => ({ id: real.value ? r.rid : r.memberId, name: nameOf(r.memberId) })).filter((r) => r.id && r.name))
const skipNames = computed(() => (real.value ? inRows.value.filter((r) => !r.live).map((r) => nameOf(r.memberId)).filter(Boolean) : []))
const plus = computed(() => inRows.value.filter((r) => r.plusOne).length)

// 已经送出去的那一份（两种空间统一成一个样子）
const sent = computed(() => {
  if (!ev.value) return null
  if (real.value) return hostKeep(sid.value, ev.value.id)
  const k = ev.value.keep
  if (!k) return null
  return { photo: k.photo || '', line: k.line || '', to: (k.to || []).map((mid) => ({ rid: mid, name: nameOf(mid), note: (k.notes || {})[mid] || '' })) }
})
const sentNames = computed(() => (sent.value ? sent.value.to.map((t) => t.name).filter(Boolean).join('、') : ''))
// 签到了、但还没收到的人（后来签到的）
const fresh = computed(() => (sent.value ? rows.value.filter((r) => !sent.value.to.some((t) => t.rid === r.id)) : rows.value))
const notesNow = () => {
  const out = {}
  rows.value.forEach((r) => { const t = String(f.notes[r.id] || '').trim(); if (t) out[r.id] = t })
  return out
}
const dirty = computed(() => {
  const s = sent.value
  if (!s) return true
  if ((f.photo || '') !== (s.photo || '') || f.line.trim() !== (s.line || '')) return true
  // 收到过、但现在不算签到过的（主理人撤销了签到）：再送一遍会把那份收回
  if (s.to.some((t) => !rows.value.some((r) => r.id === t.rid))) return true
  const n = notesNow()
  return s.to.some((t) => (n[t.rid] || '') !== (t.note || ''))
})
const showSend = computed(() => !sent.value || dirty.value || fresh.value.length > 0)
const sendLabel = computed(() => (!sent.value ? '送给来的人' : dirty.value ? '送出修改' : '补送给后来签到的人'))
const canSend = computed(() => started.value && rows.value.length > 0 && (!real.value || net.on))

// 照片：现场照片墙上的（真实空间只用已经在云上的），和正在用的那张
const wallPics = computed(() => {
  if (!ev.value) return []
  const out = []
  // 这场活动的照片墙（真实空间里是 w-活动编号；示例空间里是种好的那个话题）
  const walls = ['w-' + ev.value.id, ...gTopics().filter((t) => t.kind === 'event' && t.eventId === ev.value.id).map((t) => t.id)]
  gPosts().filter((p) => walls.includes(p.topicId) && !p.hidden && !p.st).forEach((p) => (p.images || []).forEach((m) => {
    const src = (m && m.src) || (m && m.seed ? imgSrc(m) : '')
    if (!src || (real.value && cloudOn() && !isCloudFile(src))) return
    if (!out.includes(src)) out.push(src)
  }))
  return out.slice(0, 24)
})
const extraPic = computed(() => (f.photo && !wallPics.value.includes(f.photo) ? f.photo : ''))
const m = computed(() => (ev.value ? moonOn(ev.value.date, Date.parse(`${ev.value.date}T${ev.value.time || '20:00'}:00+08:00`)) : null))
const moonImg = computed(() => moonSvg(m.value))

// 先看看：用第一位收得到的人（有写给谁的话，就用那一位）
const sample = computed(() => {
  const n = notesNow()
  const r = rows.value.find((x) => n[x.id]) || rows.value[0]
  return r ? { name: r.name, note: n[r.id] || '' } : null
})
const previewK = computed(() => ({ title: ev.value.title, space: state.space.name, date: ev.value.date, time: ev.value.time, photo: f.photo, line: f.line.trim(),
  note: sample.value ? sample.value.note : '', name: sample.value ? sample.value.name : '' }))

// 表单从哪里来：没送出去的草稿 > 送出去的那一份 > 空的
let filled = false, base = ''
const snap = () => JSON.stringify([f.photo, f.line, f.notes])
function fill() {
  if (!ev.value) return
  const d = real.value ? draftOf(sid.value, ev.value.id) : null
  const s = sent.value
  let src = d
  if (!src && s) {
    const notes = {}
    s.to.forEach((t) => { if (t.note) notes[t.rid] = t.note })
    src = { photo: s.photo, line: s.line, notes }
  }
  f.photo = (src && src.photo) || ''
  f.line = (src && src.line) || ''
  f.notes = { ...((src && src.notes) || {}) }
  if (Object.keys(f.notes).length) openNotes.value = true
  filled = true
  base = snap()
}
onShow(async () => {
  if (!ev.value) return
  if (!filled) fill()
  if (!real.value || !net.on) return
  pull(true)
  pullGroup(true)
  const before = JSON.stringify(sent.value)
  await fetchHostKeep(sid.value, ev.value.id, true)
  // 云上那份和手机上记的不一样（换了手机、在别的手机上改过），这里也还没动过：换成云上的
  if (JSON.stringify(sent.value) !== before && snap() === base && !draftOf(sid.value, ev.value.id)) fill()
})
// 真实空间：没送出去的改动记成草稿（离开这一页再回来还在）
watch(() => snap(), () => {
  if (!filled || !real.value || !ev.value) return
  if (dirty.value) setDraft(sid.value, ev.value.id, { photo: f.photo, line: f.line, notes: f.notes })
  else dropDraft(sid.value, ev.value.id)
})

async function pickOne() {
  const p = await pickCover()
  if (p) f.photo = p
}
const ask = (title, content, confirmText, cancelText) => new Promise((resolve) => uni.showModal({ title, content, confirmText, cancelText, success: (r) => resolve(!!r.confirm), fail: () => resolve(false) }))
const tell = (content) => uni.showModal({ title: '没送出去', content, showCancel: false, confirmText: '知道了' })
const whoOf = (rid) => (rows.value.find((x) => x.id === rid) || {}).name || ''

async function send() {
  if (!canSend.value || busy.value) {
    if (!busy.value && real.value && !net.on) tell('要连上云才能送到客人手里。')
    return
  }
  if (f.photo && !(await ask('送出去之前', '照片里的人都愿意被分享吗？客人存进相册的图收不回来。', '送出', '再想想'))) return
  const data = { photo: f.photo, line: f.line.trim(), notes: notesNow() }
  if (!real.value) {
    sampleSend(ev.value, { ...data, to: rows.value.map((r) => r.id) })
    look.value = false
    return uni.showToast({ title: '送出去了', icon: 'success' })
  }
  busy.value = true
  const r = await sendKeep(sid.value, ev.value.id, data)
  busy.value = false
  if (!r.ok) return tell(keepWhy(r, whoOf))
  f.photo = r.keep.photo || ''
  look.value = false
  uni.showToast({ title: '送出去了', icon: 'success' })
}
async function withdraw() {
  const s = sent.value
  if (!s || busy.value) return
  if (!(await ask('撤回照片？', '大家的标本上会换成那天的月亮。已经存进相册的收不回来。', '撤回', '不撤回'))) return
  const notes = {}
  s.to.forEach((t) => { if (t.note) notes[t.rid] = t.note })
  if (!real.value) {
    sampleSend(ev.value, { photo: '', line: s.line, notes, to: s.to.map((t) => t.rid) })
    f.photo = ''
    return uni.showToast({ title: '照片撤回了', icon: 'none' })
  }
  busy.value = true
  const r = await sendKeep(sid.value, ev.value.id, { photo: '', line: s.line, notes })
  busy.value = false
  if (!r.ok) return tell(keepWhy(r, whoOf))
  f.photo = ''
  uni.showToast({ title: '照片撤回了', icon: 'none' })
}
const toView = () => uni.navigateTo({ url: real.value ? `/pages/keep/view?sid=${sid.value}&eid=${ev.value.id}&as=host` : `/pages/keep/view?demo=${ev.value.id}&as=host` })
</script>

<style>
.km-k { font-size: 20rpx; letter-spacing: 4rpx; color: var(--moon); margin-top: 24rpx; }
.km-t { margin: 8rpx 0 6rpx; }
.km-l1 { margin-top: 48rpx; }
.km-pics { width: 100%; white-space: nowrap; margin: 12rpx 0 8rpx; }
.km-pics-in { display: flex; gap: 16rpx; }
.km-pic { width: 168rpx; height: 168rpx; flex-shrink: 0; background: var(--wall); border: 2rpx solid transparent; box-sizing: border-box; display: flex; align-items: center; justify-content: center; }
.km-pic.on { border-color: var(--moon); }
.km-pic-i { width: 100%; height: 100%; display: block; }
.km-none-m { width: 96rpx; height: 96rpx; }
.km-add { border: 1px dashed var(--line); }
.km-add-t { font-size: 22rpx; color: var(--stone); letter-spacing: 2rpx; }
.km-n { margin: 8rpx 0 12rpx; line-height: 1.7; }
.km-line { margin-bottom: 8rpx; }
.km-one { margin: 28rpx 0 8rpx; padding: 16rpx 0; font-size: 28rpx; }
.km-nr { display: flex; align-items: center; gap: 24rpx; }
.km-nn { width: 140rpx; flex-shrink: 0; font-size: 26rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.km-ni { flex: 1; margin-bottom: 8rpx; }
.km-to { margin-top: 28rpx; line-height: 1.8; font-size: 26rpx; }
.km-skip { margin-top: 8rpx; line-height: 1.7; }
.km-btns { gap: 20rpx; margin-top: 12rpx; }
.km-b1 { flex: 1; }
.km-b2 { flex: 1.4; }
.km-done { margin-top: 20rpx; line-height: 1.7; }
.km-look-n { margin: 32rpx 0 20rpx; line-height: 1.7; }
.acts { display: flex; flex-wrap: wrap; align-items: center; gap: 24rpx 44rpx; margin: 36rpx 0 8rpx; }
</style>
