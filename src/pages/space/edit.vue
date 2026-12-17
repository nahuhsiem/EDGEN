<template>
  <view class="wrap sp">
    <view class="en sp-k">{{ isNew ? 'your space' : 'space' }}<text class="zh"> · {{ isNew ? '添加我的空间' : '空间资料' }}</text></view>
    <view v-if="isNew" class="sp-lead">几样基本的就够了，之后随时能改。</view>

    <view class="label">空间名称</view>
    <input class="input" v-model="f.name" maxlength="20" :placeholder="'比如：' + sample.name" />

    <view class="label">这是一家</view>
    <view class="tags"><text v-for="k in TYPE_KEYS" :key="k" :class="['tag', f.type === k && 'on']" @click="pickType(k)">{{ TEMPLATES[k].label }}</text></view>

    <view class="label">在哪个区</view>
    <view class="tags"><text v-for="d in DISTRICTS" :key="d.name" :class="['tag', f.district === d.name && 'on']" @click="pickDistrict(d.name)">{{ d.name }}</text></view>
    <view class="label">街区 / 地标</view>
    <input class="input" v-model="f.area" maxlength="16" placeholder="比如：月湖、南塘老街、老外滩" />
    <view class="label">详细地址（朋友怎么找到你，可以不填）</view>
    <input class="input" v-model="f.address" maxlength="40" placeholder="路名、门牌、几楼" />

    <view class="label">在地图上的位置（点一下可以挪）</view>
    <view class="pm-wrap">
      <view class="pm" @click="place">
        <image class="pm-bg" :src="bg" mode="aspectFill" />
        <text v-for="l in landmarks" :key="l.name" class="pm-l" :style="'left:' + l.x + '%;top:' + l.y + '%'">{{ l.name }}</text>
        <view class="pm-dot" :style="'left:' + pos.x + '%;top:' + pos.y + '%'" />
      </view>
    </view>

    <view class="label">哪几天开门</view>
    <view class="tags"><text v-for="d in DAYS" :key="d.k" :class="['tag', f.openDays.includes(d.k) && 'on']" @click="toggleDay(d.k)">{{ d.t }}</text></view>
    <view class="label">营业时间</view>
    <input class="input" v-model="f.hours" maxlength="30" :placeholder="'比如：' + sample.hours" />

    <view class="label">一句话介绍</view>
    <textarea class="textarea sp-intro" v-model="f.intro" maxlength="80" :placeholder="sample.intro" />

    <view class="label">封面照片（可以先不放）</view>
    <image v-if="f.cover" class="cover-prev" :src="f.cover" mode="aspectFill" />
    <view class="row" style="gap:36rpx;margin:12rpx 0 40rpx"><text class="link" @click="pick">{{ f.cover ? '换一张' : '选一张照片' }}</text><text v-if="f.cover" class="link" @click="dropCover">去掉</text></view>

    <block v-if="!isNew">
      <view class="label">自家小程序（有的话）</view>
      <view class="muted mini-s">店里已经有自己的小程序，比如预约、点单？在它右上角「…」里点「复制链接」，粘贴到这里。朋友在得月的空间主页上点一下就能过去。</view>
      <input class="input" v-model="f.mini" maxlength="240" placeholder="#小程序://…" />
      <view v-if="!mini.ok" class="mini-err">这不像小程序链接。没有「复制链接」的话，填小程序的 AppID 和页面路径，中间空一格。</view>
      <block v-else-if="!mini.empty">
        <view class="label">按钮上写</view>
        <input class="input" v-model="f.miniLabel" maxlength="10" :placeholder="MINI_LABEL" />
        <view class="tags"><text v-for="t in MINI_LABELS" :key="t" :class="['tag', f.miniLabel === t && 'on']" @click="f.miniLabel = f.miniLabel === t ? '' : t">{{ t }}</text></view>
        <view class="mini-try"><text class="link" @click="tryMini">试一下</text></view>
      </block>
    </block>

    <button :class="['btn', 'sp-save', !(ok && mini.ok) && 'off']" @click="save">{{ isNew ? '建好了' : '保存' }}</button>
    <view v-if="isNew" class="muted sp-note">{{ net.on ? '空间的资料会存到云端。换了手机，用同一个微信打开得月就能找回来。' : '空间的资料现在只存在这台手机上。发出去的活动卡片会带着它，朋友点开就能看到。' }}</view>
    <view v-else class="sp-del"><text class="link" @click="del">删除这个空间</text></view>
  </view>
</template>

<script setup>
import { back as goBack } from '../../store/nav'
import { reactive, ref, computed, getCurrentInstance } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { state, createSpace, updateSpace, removeSpace, placeOnMap, DISTRICTS, shortName } from '../../store'
import { TEMPLATES, TYPE_KEYS } from '../../store/templates'
import { CITIES, cityMapSvg } from '../../store/city'
import { pickCover } from '../../store/img'
import { setFlash } from '../../store/flash'
import { net } from '../../store/sync'
import { K } from '../../store/keep'
import { parseMini, miniOf, miniText, openMini, MINI_LABEL, MINI_LABELS } from '../../store/mini'

const inst = getCurrentInstance()
const isNew = ref(true)
const DAYS = [{ k: 1, t: '周一' }, { k: 2, t: '周二' }, { k: 3, t: '周三' }, { k: 4, t: '周四' }, { k: 5, t: '周五' }, { k: 6, t: '周六' }, { k: 0, t: '周日' }]
const f = reactive({ name: '', type: 'cafe', district: '', area: '', address: '', openDays: [...TEMPLATES.cafe.openDays], hours: '', intro: '', cover: '', mini: '', miniLabel: '' })
// 自家小程序的链接：边填边认
const mini = computed(() => parseMini(f.mini))
const miniData = () => (mini.value.empty ? null : { link: mini.value.link, appId: mini.value.appId, path: mini.value.path, label: f.miniLabel.trim() })
const tryMini = () => openMini(miniData(), f.name.trim())
const touched = reactive({ days: false })
// 地图上的位置：点过就用点的（placed）；没点过，跟着区和地标自动放
const placed = ref(false), spot = ref(null), seed = ref('n' + Math.random())
const bg = cityMapSvg()
const landmarks = CITIES['宁波'].landmarks
// 示例文字跟着类型换，帮人想怎么写
const sample = computed(() => {
  const s = TEMPLATES[f.type].space
  return { name: s.name.replace(/（.*）/, ''), hours: s.hours, intro: s.intro }
})
const pos = computed(() => (placed.value && spot.value ? spot.value : placeOnMap(f.district, f.area, seed.value)))
const ok = computed(() => !!f.name.trim())

onLoad((q) => {
  isNew.value = !!q.new || state.kind !== 'own'
  if (isNew.value) return
  uni.setNavigationBarTitle({ title: '空间资料' })
  const s = state.space
  const m = miniOf(s.mini)
  Object.assign(f, { name: s.name, type: state.type, district: s.districtName || '', area: s.area || '', address: s.address || '', openDays: [...state.openDays], hours: s.hours || '', intro: s.intro || '', cover: s.cover || '',
    mini: miniText(m), miniLabel: m ? m.label : '' })
  touched.days = true
  seed.value = state.sid
  if (s.placed) { placed.value = true; spot.value = { x: s.x, y: s.y } }
})

function pickType(k) {
  f.type = k
  if (!touched.days) f.openDays = [...TEMPLATES[k].openDays]
}
const pickDistrict = (d) => { f.district = f.district === d ? '' : d }
function toggleDay(k) {
  touched.days = true
  const i = f.openDays.indexOf(k)
  if (i < 0) f.openDays.push(k)
  else if (f.openDays.length > 1) f.openDays.splice(i, 1)
}
// 在示意地图上点一下，把店放到那里
function place(e) {
  const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]) || null
  const px = t && t.clientX != null ? t.clientX : e.detail && e.detail.x != null ? e.detail.x : e.clientX
  const py = t && t.clientY != null ? t.clientY : e.detail && e.detail.y != null ? e.detail.y : e.clientY
  if (px == null || py == null) return
  uni.createSelectorQuery().in(inst.proxy).select('.pm').boundingClientRect((r) => {
    if (!r || !r.width) return
    const clamp = (v) => Math.max(4, Math.min(96, Math.round(v)))
    spot.value = { x: clamp(((px - r.left) / r.width) * 100), y: clamp(((py - r.top) / r.height) * 100) }
    placed.value = true
  }).exec()
}
// 封面只在这一页上动过（选了、去掉了）才跟着保存：没动过就不写，免得把这期间传到云上、换成云上编号的那张又写回旧的
const coverTouched = ref(false)
const pick = async () => { const c = await pickCover(); if (c) { f.cover = c; coverTouched.value = true } }
const dropCover = () => { f.cover = ''; coverTouched.value = true }

// 这家空间送出去过月光标本没有（删空间不收回）
const keptAny = () => Object.keys(K.h).some((k) => k.startsWith(state.sid + '.'))
// 删除自己建的空间（试着建的、建错的）。删完去剩下的空间；一个都不剩就回入口页
function del() {
  uni.showModal({
    title: `删除「${shortName(state.space.name)}」？`, content: (net.on ? '这家空间的活动、报名名单和成员备注都会删掉，朋友那边也会看到它不在了。找不回来。' : '这家空间的活动、报名名单和成员备注，都会从这台手机上删掉，找不回来。') + (keptAny() ? '已经送出的月光标本会留在客人那里。' : ''), confirmText: '删除', cancelText: '再想想',
    success: (r) => {
      if (!r.confirm) return
      removeSpace(state.sid)
      setFlash('删掉了')
      if (state.kind) uni.switchTab({ url: '/pages/home/index' })
      else uni.reLaunch({ url: '/pages/gate/index' })
    },
  })
}

function save() {
  if (!ok.value) return uni.showToast({ title: '先给空间起个名字', icon: 'none' })
  if (!mini.value.ok) return uni.showToast({ title: '小程序链接不对，改一下或清空', icon: 'none' })
  const data = { ...f, name: f.name.trim(), x: pos.value.x, y: pos.value.y, placed: placed.value }
  delete data.miniLabel
  if (isNew.value) delete data.mini
  else data.mini = miniData()
  if (isNew.value) {
    const sid = createSpace(data)
    uni.reLaunch({ url: '/pages/lit/index?mine=1&sid=' + sid })
  } else {
    if (!coverTouched.value) delete data.cover
    updateSpace(data)
    setFlash('改好了')
    goBack()
  }
}
</script>

<style>
.sp { padding-bottom: 120rpx; }
.sp-k { font-size: 20rpx; color: var(--stone); margin-top: 24rpx; }
.sp-lead { font-family: var(--f-title); font-size: 34rpx; line-height: 1.6; margin: 16rpx 0 24rpx; }
.tags { margin: 8rpx 0 4rpx; }
.tags .tag { margin-bottom: 16rpx; }
.sp-intro { height: 180rpx; }
.pm-wrap { width: 64%; margin: 12rpx auto 20rpx; }
.pm { position: relative; width: 100%; padding-top: 140%; overflow: hidden; background: #1f1b17; }
.pm-bg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.pm-l { position: absolute; transform: translate(-50%, -50%); font-size: 18rpx; color: rgba(243, 236, 225, .55); white-space: nowrap; }
.pm-dot { position: absolute; width: 20rpx; height: 20rpx; margin: -10rpx 0 0 -10rpx; border-radius: 50%; background: #f4ebe4; box-shadow: 0 0 0 6rpx rgba(233, 201, 142, .35), 0 0 0 1px #e9c98e; }
.cover-prev { width: 100%; height: 300rpx; display: block; margin-top: 12rpx; background: var(--wall); }
.sp-note { margin-top: 20rpx; text-align: center; }
.mini-s { margin: 4rpx 0 12rpx; line-height: 1.7; }
.mini-err { font-size: 22rpx; color: #9a3b2e; line-height: 1.7; margin-top: 10rpx; }
.mini-try { margin: 8rpx 0 0; }
.sp-save { margin-top: 48rpx; }
.sp-del { margin-top: 56rpx; text-align: center; }
.sp-del .link { color: var(--stone); border-bottom-color: var(--stone); }
</style>
