<template>
  <view class="pg th-night" :style="nav.vars">
    <view class="atm" />
    <view class="grain" />
    <view class="veil"><view class="atm" /><view class="grain" /></view>
    <view class="nav" :style="nav.style"><view class="nav-bk" @click="home"><view class="ch" /></view><text class="wm">WRMTHS</text></view>

    <view class="main hs">
      <view v-if="busy && !loaded" class="wait hs-top">稍等…</view>
      <view v-else-if="!loaded" class="ctr hs-top">
        <view class="h">{{ err || '要在微信里打开' }}</view>
        <view class="acts"><text class="lnk" @click="load">再试一次</text><text class="lnk" @click="home">回去</text></view>
      </view>

      <block v-else>
        <!-- 我是主理人：开一局、想来下一局的人 -->
        <block v-if="isHost && !editing">
          <view class="lab ctr hs-top in">Host<text class="z">· 主理人</text></view>
          <view class="h ctr in d1">{{ app && app.n ? app.n + '，' : '' }}今晚想组一局吗？</view>
          <view v-if="app && app.sp" class="p ctr in d1">{{ app.sp }}{{ app.city ? ' · ' + app.city : '' }}</view>
          <view class="hs-go in d2">
            <view class="btn" hover-class="btn-h" @click="toRoom">开一局</view>
          </view>
          <view v-if="!boss && app && app.pay" class="p ctr hs-pay in d2">你开的每一局，要总主理人点了通过才能开始。{{ fee }}</view>
          <view v-if="!(app && app.qr)" class="slip hs-warn in d2">
            <view class="t">还没有放你的微信二维码</view>
            <view class="ft">有人想来下一局时，你点「同意」，她就能扫你的二维码加你。先放一张吧。</view>
            <view class="acts hs-l"><text class="lnk" @click="editing = true">放上二维码</text></view>
          </view>

          <view class="sec">
            <view class="lab">Next Time<text class="z">· 想来下一局的人</text></view>
            <view v-if="!inbox.length" class="p hs-empty">玩过你的局的人点了「想来下一局」，会出现在这里。</view>
            <view v-for="w in inbox" :key="w.id" class="slip">
              <view class="t">{{ w.n || '一位朋友' }}<text v-if="w.st !== 'wait'" class="tag">{{ WISH_ST[w.st] }}</text></view>
              <view v-if="w.t" class="hs-say">「{{ w.t }}」</view>
              <view class="ft">来自 {{ w.rt || '一局' }} · {{ when(w.rb, false) }}</view>
              <view v-if="w.st === 'wait'" class="hs-yn">
                <view class="btn sm2" hover-class="btn-h" @click="answer(w, true)">同意，让她加我</view>
                <view class="acts"><text class="lnk" @click="answer(w, false)">先不</text></view>
              </view>
            </view>
            <view v-if="inbox.length" class="sm hs-note">同意以后，她会看到你的微信二维码。加上以后，你再拉她进群。「先不」她那边只会看到「已经告诉主理人了」。</view>
          </view>

          <view class="sec">
            <view class="lab">Profile<text class="z">· 我的主理人资料</text></view>
            <view class="rows">
              <view class="row"><text class="a"><text class="by">称呼</text>{{ app ? app.n : '' }}</text></view>
              <view class="row"><text class="a"><text class="by">城市 · 空间</text>{{ (app && [app.city, app.sp].filter(Boolean).join(' · ')) || '没写' }}</text></view>
              <view class="row"><text class="a"><text class="by">想组的局</text>{{ app ? app.how : '' }}</text></view>
              <view class="row"><text class="a"><text class="by">微信二维码</text>{{ app && app.qr ? '放好了' : '还没放' }}</text></view>
            </view>
            <view class="acts hs-l"><text class="lnk" @click="startEdit">改一改</text></view>
          </view>
        </block>

        <!-- 申请 / 改资料 -->
        <!-- 还不是主理人、点过「想来下一局」：先看那几局，想组局再展开申请表 -->
        <block v-else-if="!app && mine.length && !editing">
          <view class="lab ctr hs-top in">Next Time<text class="z">· 下一局</text></view>
          <view class="h ctr in d1">我想去的下一局</view>
          <view class="p ctr in d1">主理人同意以后，这里会出现她的微信二维码。</view>
        </block>

        <block v-else-if="showForm">
          <view class="lab ctr hs-top in">Host<text class="z">· 做主理人</text></view>
          <view class="h ctr in d1">{{ app && app.st === 'ok' ? '改一改我的资料' : '我想组局' }}</view>
          <view v-if="!(app && app.st === 'ok')" class="p ctr in d1 hs-intro">
            <view>主理人可以自己开局，邀请朋友来玩。</view>
            <view>写一点你自己，WRMTHS 看过以后会通过。</view>
            <view v-if="app && app.st === 'no'" class="hs-no">上一次先没有通过，可以改一改再交一次。</view>
          </view>
          <view class="fld"><view class="sm">称呼</view><input class="inp" :value="f.n" maxlength="24" placeholder="大家怎么叫你" placeholder-class="ph" @input="(e) => set('n', e)" /></view>
          <view class="fld"><view class="sm">城市</view><input class="inp" :value="f.city" maxlength="24" placeholder="比如 宁波" placeholder-class="ph" @input="(e) => set('city', e)" /></view>
          <view class="fld"><view class="sm">你的空间（没有可以不写）</view><input class="inp" :value="f.sp" maxlength="48" placeholder="空间、店或者工作室的名字" placeholder-class="ph" @input="(e) => set('sp', e)" /></view>
          <view class="fld"><view class="sm">想组什么样的局</view>
            <textarea class="ta" :value="f.how" maxlength="240" :auto-height="true" placeholder="一两句就好：在哪里、什么样的人、想一起做什么" placeholder-class="ph" @input="(e) => set('how', e)" />
            <view v-if="over('how', HOW_LEN)" class="sm hs-over">写得有点长了，删短一点</view>
          </view>
          <view class="fld"><view class="sm">你的微信二维码（想来下一局的人，你同意以后才看得到）</view>
            <image v-if="qrSrc" class="qr" :src="qrSrc" mode="aspectFit" />
            <view class="acts hs-l">
              <text class="lnk" @click="pickQr">{{ uploading ? '放上去…' : f.qr ? '换一张' : '从相册选一张' }}</text>
              <text v-if="f.qr" class="lnk" @click="f.qr = ''">拿掉</text>
            </view>
            <view class="sm">微信里：我 → 右上角二维码 → 右上角 ··· → 保存图片</view>
          </view>
        </block>

        <!-- 等审核 -->
        <block v-else>
          <view class="lab ctr hs-top in">Host<text class="z">· 做主理人</text></view>
          <view class="h ctr in d1">{{ app.st === 'off' ? '主理人暂时停用了' : '收到了，等 WRMTHS 看一眼' }}</view>
          <view class="p ctr in d1">{{ app.st === 'off' ? '有问题可以直接问 WRMTHS。' : '通过以后，这一页会出现「开一局」。' }}</view>
          <view class="acts hs-c"><text class="lnk" @click="startEdit">改一改我写的</text></view>
        </block>

        <!-- 我想去的局 -->
        <view v-if="mine.length && !editing" :class="app ? 'sec' : 'hs-mine'">
          <view v-if="app" class="lab">I'm In<text class="z">· 我想去的下一局</text></view>
          <view v-for="w in mine" :key="w.id" class="slip">
            <view class="t">{{ w.hn || '主理人' }} 的局<text class="tag">{{ w.st === 'ok' ? '可以加她了' : '已经告诉主理人了' }}</text></view>
            <view class="ft">{{ w.rt || '一局' }} · {{ when(w.rb, false) }}</view>
            <block v-if="w.st === 'ok' && w.qr">
              <image class="qr" :src="pic(w.qr)" mode="aspectFit" :show-menu-by-longpress="true" />
              <view class="sm ctr">长按识别二维码，加{{ w.byn || '主理人' }}为好友，她会拉你进群</view>
            </block>
          </view>
        </view>

        <view v-if="!app && mine.length && !editing" class="acts hs-c"><text class="lnk" @click="startEdit">我也想组局</text></view>
        <view v-if="boss && !editing" class="sec ctr">
          <view class="acts"><text class="lnk" @click="toAdmin">总后台</text></view>
        </view>
        <view class="sp" />
      </block>
    </view>

    <view v-if="loaded && showForm" class="foot">
      <view :class="['btn', !canSend && 'off']" hover-class="btn-h" @click="send">{{ app && app.st === 'ok' ? '存好' : '交给 WRMTHS' }}</view>
      <view class="acts">
        <text v-if="editing" class="lnk" @click="editing = false">先不改了</text>
        <text class="lnk" @click="home">回到首页</text>
      </view>
    </view>
    <view v-else-if="loaded" class="foot">
      <view class="acts"><text class="lnk" @click="home">回到首页</text></view>
    </view>
  </view>
</template>

<script setup>
// 主理人（0.32）：申请做主理人、等审核；通过以后开局、看「想来下一局」的人并回答；也看我自己想去的局（同意了就有主理人的二维码）。
// 规矩在云上（cloudfunctions/wm/host.js）。这一页每次打开都从云上取一遍。
import { ref, reactive, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { hostMe, hostApply, wishSet, upQr, widthOf, when, failText, WISH_ST, NAME_LEN, CITY_LEN, SPACE_LEN, HOW_LEN } from '../../store/host'
import { markIn } from '../../store/invite'
import { pic } from '../../store/room'
import { navBox, setTheme, haptic, warm } from '../../store/ui'
const nav = navBox()
// 也可能是从别处直接打开的第一页：先把「接着玩」那一套准备好（见 store/ui.js 的 warm）
onLoad(() => warm())
const loaded = ref(false), busy = ref(false), err = ref('')
const fee = ref('')
const app = ref(null), boss = ref(false), can = ref(false), inbox = ref([]), mine = ref([])
const editing = ref(false), uploading = ref(false), sending = ref(false)
const f = reactive({ n: '', city: '', sp: '', how: '', qr: '' })
const isHost = computed(() => !!(app.value && app.value.st === 'ok') || boss.value)
// 申请表：改资料的时候；被「先不」以后；没申请过、也没点过想来下一局（第一次来就是为了组局）
const showForm = computed(() => editing.value || (!!app.value && app.value.st === 'no') || (!app.value && !mine.value.length && !boss.value))
const qrSrc = computed(() => pic(f.qr))

function fill(r) {
  // 审核通过的主理人和总主理人：算被邀请过
  if (r.boss || (r.app && r.app.st === 'ok')) markIn()
  app.value = r.app || null
  boss.value = !!r.boss
  fee.value = r.fee || ''
  can.value = !!r.can
  inbox.value = r.inbox || []
  mine.value = r.mine || []
  loaded.value = true
}
async function load() {
  busy.value = true
  const r = await hostMe()
  busy.value = false
  if (!r.ok) { err.value = failText(r); return }
  err.value = ''
  fill(r)
}
onShow(() => { setTheme('night', true); load() })

function startEdit() {
  const a = app.value || {}
  f.n = a.n || ''; f.city = a.city || ''; f.sp = a.sp || ''; f.how = a.how || ''; f.qr = a.qr || ''
  editing.value = true
}
const val = (e) => String((e && e.detail && e.detail.value) || '')
// 打字的时候不改输入框里的字（拼音还没打完），只记下来
function set(k, e) { f[k] = val(e) }
const LIM = { n: NAME_LEN, city: CITY_LEN, sp: SPACE_LEN, how: HOW_LEN }
const over = (k, max) => widthOf(f[k].trim()) > max
const canSend = computed(() => !!f.n.trim() && !!f.how.trim() && !Object.keys(LIM).some((k) => over(k, LIM[k])) && !uploading.value && !sending.value)

function pickQr() {
  if (uploading.value) return
  uni.chooseImage({
    count: 1, sizeType: ['original'], sourceType: ['album'],
    success: async (res) => {
      const p = res && res.tempFilePaths && res.tempFilePaths[0]
      if (!p) return
      uploading.value = true
      const r = await upQr(p)
      uploading.value = false
      if (!r.ok) return uni.showToast({ title: '没放上去，再试一次', icon: 'none' })
      f.qr = r.fileID
    },
  })
}
async function send() {
  if (!canSend.value) {
    if (!f.n.trim() || !f.how.trim()) uni.showToast({ title: '称呼和想组的局要写', icon: 'none' })
    else if (Object.keys(LIM).some((k) => over(k, LIM[k]))) uni.showToast({ title: '有一项写得太长了', icon: 'none' })
    return
  }
  sending.value = true
  haptic()
  const r = await hostApply({ n: f.n, city: f.city, sp: f.sp, how: f.how, qr: f.qr })
  sending.value = false
  if (!r.ok) return uni.showToast({ title: failText(r), icon: 'none' })
  editing.value = false
  fill(r)
  uni.showToast({ title: r.app && r.app.st === 'ok' ? '存好了' : '交上去了', icon: 'none' })
}

async function answer(w, yes) {
  if (yes && !(app.value && app.value.qr)) { startEdit(); return uni.showToast({ title: '先放上你的微信二维码', icon: 'none' }) }
  haptic()
  const r = await wishSet(w.id, yes)
  if (!r.ok) return uni.showToast({ title: failText(r), icon: 'none' })
  w.st = r.st
}
const toRoom = () => uni.navigateTo({ url: '/pages/room/index?new=1' })
const toAdmin = () => uni.navigateTo({ url: '/pages/admin/index' })
function home() { if (getCurrentPages().length > 1) uni.navigateBack(); else uni.reLaunch({ url: '/pages/ice/index' }) }
</script>

<style>
.hs-top { margin-top: 64rpx; }
.hs-go { margin-top: 56rpx; }
.hs-intro { margin-top: 12rpx; }
.hs-no { color: var(--acc); margin-top: 8rpx; }
.hs-empty { margin-top: 24rpx; }
.hs-say { font-size: 28rpx; color: var(--soft); margin-top: 10rpx; line-height: 1.6; }
.hs-yn { margin-top: 24rpx; }
.hs-yn .acts { margin-top: 16rpx; }
.hs-note { margin-top: 24rpx; }
.hs-l { justify-content: flex-start; margin-top: 20rpx; }
.hs-c { margin-top: 40rpx; }
.hs-warn { margin-top: 40rpx; }
.hs-pay { margin-top: 28rpx; }
.hs-mine { margin-top: 32rpx; }
.hs-over { color: var(--acc); margin-top: 8rpx; }
.fld .sm + .inp, .fld .sm + .ta { margin-top: 4rpx; }
</style>
