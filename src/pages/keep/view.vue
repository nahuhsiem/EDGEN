<template>
  <view class="wrap">
    <block v-if="k">
      <view v-if="asHost" class="muted kv-host">{{ k.name ? k.name + ' 收到的样子。' : '' }}写给某一位的话，只有 TA 和你看得到。</view>
      <KeepCard :k="k" :note-label="asHost && k.name ? '写给 ' + k.name + ' 的' : '写给你的'" />
      <button :class="['btn', 'kv-save', saving && 'off']" @click="save">{{ saving ? '正在画…' : '存为图片' }}</button>
      <view v-if="!asHost" class="muted kv-n">存进相册，可以发给那天一起的人。</view>
      <view v-if="!asHost" class="kv-hide">
        <block v-if="k.hide"><text class="muted">已经从「我的标本」里藏起来了。</text><text class="link" @click="setHid(false)">放回去</text></block>
        <text v-else class="link kv-hl" @click="askHide">从「我的标本」里藏起来</text>
      </view>
      <!-- #ifdef MP-WEIXIN -->
      <canvas type="2d" id="kcv" class="kv-cv" />
      <!-- #endif -->
    </block>
    <view v-else class="banner">{{ loading ? '正在取…' : '这里还没有月光标本。' }}</view>
    <!-- #ifdef H5 -->
    <view v-if="shot" class="kv-shot" @click="shot = ''">
      <image class="kv-shot-i" :src="shot" mode="widthFix" />
      <view class="kv-shot-n">长按图片可以存下来（电脑上右键另存为）。点一下关掉。</view>
    </view>
    <!-- #endif -->
  </view>
</template>

<script setup>
// 看一份月光标本，存成图片（0.24 起）。
//   ?sid=&eid=          客人：我收到的那一份（云上的）
//   ?sid=&eid=&as=host  主理人：看大家收到的样子（用第一位收到的人）
//   ?demo=活动编号        示例空间：标本记在活动身上（as=host 同上）
import { ref, computed, getCurrentInstance } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { state, eventById, memberById, me } from '../../store'
import { myKeep, hostKeep, fetchMyKeep, fetchHostKeep, sampleHide } from '../../store/keep'
import { hideMyKeep } from '../../store/sync'
import { paintKeep, KW } from '../../store/keepdraw'
import { download, isCloudFile } from '../../store/cloud'
import KeepCard from '../../components/KeepCard.vue'

const q = ref({})
onLoad((o) => { q.value = o || {} })
const inst = getCurrentInstance()
const asHost = computed(() => q.value.as === 'host')
const loading = ref(false), saving = ref(false), shot = ref('')
const nameOf = (mid) => (memberById(mid) || {}).name || ''

const k = computed(() => {
  const o = q.value
  if (o.demo) {
    if (state.kind) return null
    const ev = eventById(o.demo)
    const kp = ev && ev.keep
    if (!kp) return null
    const base = { title: ev.title, space: state.space.name, date: ev.date, time: ev.time, photo: kp.photo || '', line: kp.line || '' }
    const notes = kp.notes || {}
    if (asHost.value) {
      const to = kp.to || []
      const mid = to.find((x) => notes[x]) || to[0]
      return { ...base, name: mid ? nameOf(mid) : '', note: mid ? notes[mid] || '' : '' }
    }
    const mine = me.value
    if (!mine || !(kp.to || []).includes(mine.id)) return null
    return { ...base, name: mine.name, note: notes[mine.id] || '', hide: (kp.hid || []).includes(mine.id) }
  }
  if (!o.sid || !o.eid) return null
  if (asHost.value) {
    const h = hostKeep(o.sid, o.eid)
    if (!h) return null
    const t = (h.to || []).find((x) => x.note) || (h.to || [])[0]
    return { title: h.title, space: h.space, date: h.date, time: h.time, photo: h.photo, line: h.line, name: t ? t.name : '', note: t ? t.note : '' }
  }
  return myKeep(o.sid, o.eid)
})

onShow(async () => {
  const o = q.value
  if (o.demo || !o.sid || !o.eid) return
  loading.value = !k.value
  if (asHost.value) await fetchHostKeep(o.sid, o.eid)
  else await fetchMyKeep(o.sid, o.eid)
  loading.value = false
})

// 客人：从自己的「我的标本」里藏起来（主理人那边不变），或者放回去
function askHide() {
  uni.showModal({
    title: '藏起来？', content: '只从你的「我的标本」里拿开，主理人那里不变。想看的时候，在「我的标本」最下面找得回来。', confirmText: '藏起来', cancelText: '不藏',
    success: (r) => {
      if (!r.confirm) return
      setHid(true)
      // 从「我的标本」点进来的：回到那里（这一份已经不在上面了）
      const pages = getCurrentPages()
      const prev = pages.length > 1 ? pages[pages.length - 2] : null
      if (prev && /pages\/keep\/list/.test(prev.route || (prev.$page && prev.$page.route) || '')) uni.navigateBack()
    },
  })
}
function setHid(on) {
  const o = q.value
  if (o.demo) { if (me.value && !state.kind) sampleHide(eventById(o.demo), me.value.id, on) }
  else if (o.sid && o.eid) hideMyKeep(o.sid, o.eid, on)
  uni.showToast({ title: on ? '藏起来了' : '放回去了', icon: 'none' })
}

async function save() {
  if (saving.value || !k.value) return
  saving.value = true
  try {
    // #ifdef MP-WEIXIN
    await saveMp()
    // #endif
    // #ifdef H5
    await saveH5()
    // #endif
  } finally { saving.value = false }
}
const label = () => (asHost.value && k.value.name ? '写给 ' + k.value.name + ' 的' : '写给你的')

// #ifdef MP-WEIXIN
const canvasNode = () => new Promise((resolve) => {
  try {
    uni.createSelectorQuery().in(inst.proxy).select('#kcv').fields({ node: true, size: true }).exec((res) => resolve((res && res[0] && res[0].node) || null))
  } catch (e) { resolve(null) }
})
const loadImg = (canvas, src) => new Promise((resolve) => {
  if (!src) return resolve(null)
  let done = false
  const end = (v) => { if (!done) { done = true; resolve(v) } }
  const img = canvas.createImage()
  img.onload = () => end(img)
  img.onerror = () => end(null)
  setTimeout(() => end(null), 15000)
  img.src = src
})
async function saveMp() {
  const canvas = await canvasNode()
  if (!canvas) return uni.showToast({ title: '这台手机画不了图', icon: 'none' })
  const ctx = canvas.getContext('2d')
  let src = k.value.photo || ''
  if (isCloudFile(src)) { const d = await download(src); src = d.ok ? d.path : '' }
  // 示例空间的插画是 SVG，画不进图里：那就画月亮
  if (/^data:image\/svg/.test(src)) src = ''
  const img = await loadImg(canvas, src)
  const data = { ...k.value, noteLabel: label() }
  const h = paintKeep(ctx, data, img, true)
  canvas.width = KW
  canvas.height = h
  paintKeep(ctx, data, img, false)
  const file = await new Promise((resolve) => uni.canvasToTempFilePath({ canvas, fileType: 'jpg', quality: 0.92, success: (r) => resolve((r && r.tempFilePath) || ''), fail: () => resolve('') }))
  if (!file) return uni.showToast({ title: '图没画成，再试一次', icon: 'none' })
  await new Promise((resolve) => uni.saveImageToPhotosAlbum({
    filePath: file,
    success: () => { uni.showToast({ title: '存进相册了', icon: 'success' }); resolve() },
    fail: (e) => {
      const msg = String((e && e.errMsg) || '')
      if (/cancel/i.test(msg)) return resolve()
      // 隐私保护指引里还没写「相册（仅写入）」：只有主理人那边能补
      if (/privacy|scope is not declared/i.test(msg)) uni.showModal({ title: '存不进相册', content: '小程序的用户隐私保护指引里还没写上「相册（仅写入）」，要在微信公众平台补上。', showCancel: false, confirmText: '知道了' })
      else if (/auth|deny|denied|authorize/i.test(msg)) uni.showModal({ title: '存不进相册', content: '要在设置里允许得月「保存到相册」。', confirmText: '去设置', cancelText: '算了', success: (r) => { if (r.confirm) uni.openSetting({}) } })
      else uni.showToast({ title: '没存成，再试一次', icon: 'none' })
      resolve()
    },
  }))
}
// #endif

// #ifdef H5
// 示例空间的插画是没写宽高的 SVG：先按它的 viewBox 画到一张同样大小的画布上，再当照片用（直接裁着画会画错位置）
function flat(im, src) {
  if (!/^data:image\/svg/.test(src)) return im
  try {
    const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(atob(src.split(',')[1] || ''))
    const w = m ? Number(m[1]) : 400, h = m ? Number(m[2]) : 500
    const c = document.createElement('canvas')
    c.width = w * 2; c.height = h * 2
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    return c
  } catch (e) { return null }
}
async function saveH5() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const src = k.value.photo || ''
  const raw = !src ? null : await new Promise((resolve) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => resolve(null); im.src = src })
  const img = raw ? flat(raw, src) : null
  const data = { ...k.value, noteLabel: label() }
  const draw = (pic) => { const h = paintKeep(ctx, data, pic, true); canvas.width = KW; canvas.height = h; paintKeep(ctx, data, pic, false); return canvas.toDataURL('image/jpeg', 0.9) }
  try { shot.value = draw(img) } catch (e) { shot.value = draw(null) } // 照片读不出来（跨域）：不带照片再画一遍
}
// #endif
</script>

<style>
.kv-host { margin: 24rpx 0 20rpx; line-height: 1.7; }
.kv-save { margin-top: 40rpx; }
.kv-n { text-align: center; margin-top: 20rpx; }
.kv-hide { margin-top: 56rpx; padding-top: 24rpx; border-top: 1px solid var(--line); display: flex; align-items: center; justify-content: center; gap: 20rpx; flex-wrap: wrap; }
.kv-hl { color: var(--stone); border-bottom-color: var(--stone); }
.kv-cv { position: fixed; left: -4000px; top: 0; width: 360px; height: 640px; }
.kv-shot { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(20, 20, 20, 0.97); z-index: 99; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40rpx; }
.kv-shot-i { width: 86%; max-width: 640px; }
.kv-shot-n { color: #ffffff; font-size: 24rpx; margin-top: 24rpx; letter-spacing: 2rpx; text-align: center; line-height: 1.7; }
</style>
