<template>
  <view class="pg th-night" :style="nav.vars">
    <view class="atm" />
    <view class="grain" />
    <view class="veil"><view class="atm" /><view class="grain" /></view>
    <view class="nav" :style="nav.style"><view class="nav-bk" @click="back"><view class="ch" /></view><text class="wm">WRMTHS</text></view>

    <view class="main ad">
      <view v-if="state === 'load'" class="wait ad-top">稍等…</view>
      <view v-else-if="state === 'err'" class="ctr ad-top">
        <view class="h">{{ err }}</view>
        <view class="acts"><text class="lnk" @click="load">再试一次</text><text class="lnk" @click="back">回去</text></view>
      </view>

      <!-- 还不是总主理人：输入口令认领 -->
      <block v-else-if="state === 'claim'">
        <view class="lab ctr ad-top">Back Office<text class="z">· 总后台</text></view>
        <view class="h ctr">只给总主理人看</view>
        <view class="p ctr">第一次进来，输入口令认领。</view>
        <view class="fld"><input class="inp c" :value="key" password placeholder="口令" placeholder-class="ph" @input="(e) => (key = val(e))" /></view>
        <view :class="['btn', 'ad-go', !key.trim() && 'off']" hover-class="btn-h" @click="claim">认领</view>
      </block>

      <!-- 一局的全部 -->
      <block v-else-if="state === 'room' && rm">
        <view class="lab ad-top">{{ rm.live ? 'Live' : 'Archive' }}<text class="z">· {{ rm.live ? '进行中' : '档案' }}</text></view>
        <view class="h">{{ rm.t || '没起名字的一局' }}</view>
        <view class="p">{{ when(rm.t1 || rm.born) }}{{ mins(rm.t1, rm.last) ? ' · ' + mins(rm.t1, rm.last) + ' 分钟' : '' }}</view>
        <view class="p">主理人 {{ rm.hostN || '—' }}{{ rm.coN.length ? ' · 合办 ' + rm.coN.join('、') : '' }} · {{ rm.people }} 人 · {{ rm.cards }} 张卡</view>
        <view class="ad-mem">
          <text v-for="x in rm.mem" :key="x.n + x.j" class="pill">{{ x.n || '·' }}{{ x.h === 1 ? ' · 主理' : x.h === 2 ? ' · 合办' : '' }}{{ x.out ? ' · 先走' : '' }}</text>
        </view>

        <view v-for="g in acts" :key="g.rk" class="sec">
          <view class="lab">{{ g.name }}<text class="z">· {{ g.list.length }} 张</text></view>
          <view v-for="(c, i) in g.list" :key="c.id + i" class="slip">
            <view class="ft ad-k"><text>{{ kindName(c.k) }}</text><text v-if="c.a" class="ad-dim">　轮到 {{ c.a }}{{ c.b ? '，点到 ' + c.b : '' }}</text><text v-if="c.skip" class="tag">被换掉</text></view>
            <view class="t">{{ c.q }}</view>
            <view v-if="c.x" class="sm">{{ c.x.split('|').join(' ←→ ') }}</view>
            <view v-for="(a, j) in c.ans || []" :key="j" class="ad-ans"><text class="ad-n">{{ a.n }}</text>{{ a.t }}<text v-if="a.rx" class="ad-dim">　♡ {{ a.rx }}</text></view>
            <view v-if="c.pos" class="ad-ans"><text v-for="(p, j) in c.pos" :key="j" class="ad-pos"><text class="ad-n">{{ p.n }}</text>→ {{ p.v }}</text></view>
            <view v-if="c.tr" class="ad-ans"><view v-for="(s, j) in c.tr.s" :key="j">{{ j === c.tr.w ? '（愿望）' : '' }}{{ s }}</view></view>
            <view v-if="c.pairs" class="sm">两两：{{ c.pairs.map((p) => p.join(' + ')).join('　') }}</view>
            <view v-if="c.me2.length" class="sm">有同感：{{ c.me2.join('、') }}</view>
          </view>
        </view>

        <view v-if="rm.giftsList.length" class="sec">
          <view class="lab">Notes<text class="z">· 写给彼此的话</text></view>
          <view v-for="(g, i) in rm.giftsList" :key="i" class="slip">
            <view class="t">{{ g.t }}</view>
            <view class="ft">{{ g.f }} → {{ g.to }}{{ g.w.length ? ' · 送的词 ' + g.w.join(' ') : '' }}</view>
          </view>
        </view>
        <view v-if="rm.wants.length || rm.eye.length" class="sec">
          <view class="lab">Ties<text class="z">· 连接</text></view>
          <view v-if="rm.wants.length" class="p">想加她：{{ rm.wants.map((w) => w.f + '→' + w.to + (w.both ? '（互相）' : '')).join('　') }}</view>
          <view v-if="rm.eye.length" class="p">悄悄留意：{{ rm.eye.map((w) => w.f + '→' + w.to).join('　') }}</view>
        </view>
        <view class="acts ad-back"><text class="lnk" @click="state = 'home'">回到所有局</text></view>
      </block>

      <!-- 总后台首页 -->
      <block v-else>
        <view class="lab ctr ad-top">Back Office<text class="z">· 总后台</text></view>
        <view class="ad-tabs">
          <text v-for="t in TABS" :key="t.k" :class="['pill', tab === t.k && 'on']" @click="pick(t.k)">{{ t.n }}{{ t.k === 'hosts' && waitN ? ' · ' + waitN : '' }}{{ t.k === 'rooms' && passN ? ' · ' + passN : '' }}</text>
        </view>

        <!-- 所有局 -->
        <block v-if="tab === 'rooms'">
          <!-- 每场审核的主理人开的局：等她点通过才能开始 -->
          <block v-if="home.wait && home.wait.length">
            <view class="lab ad-sec">等你点通过</view>
            <view v-for="r in home.wait" :key="'w' + r.id" class="slip">
              <view class="t">{{ r.t || '没起名字的一局' }}<text class="tag">{{ r.pass === -1 ? '没通过' : '等审核' }}</text></view>
              <view class="ft">{{ r.hostN || '—' }}{{ r.sp ? ' · ' + r.sp : '' }} · 开房 {{ when(r.born) }} · 现在 {{ r.people }} 人</view>
              <view class="acts ad-l">
                <text class="lnk" @click="passRoom(r, 1)">通过</text>
                <text v-if="r.pass !== -1" class="lnk" @click="passRoom(r, 0)">不通过</text>
              </view>
            </view>
          </block>
          <view class="sm ad-sum">一共 {{ home.roomsN }} 局（还在进行的和档案里的）</view>
          <view v-if="!home.rooms.length" class="p">还没有人开过局。</view>
          <view v-for="r in home.rooms" :key="r.id" class="slip" @click="openRoom(r.id)">
            <view class="t">{{ r.t || '没起名字的一局' }}<text v-if="r.live" class="tag">{{ r.pass === 1 ? '进行中' : r.pass === 0 ? '等审核' : '没通过' }}</text></view>
            <view class="ft">{{ when(r.t1 || r.born) }} · {{ r.hostN || '—' }}{{ r.coN.length ? ' + ' + r.coN.join('、') : '' }}</view>
            <view class="ft">{{ r.people }} 人 · {{ r.cards }} 张卡 · {{ r.gifts }} 句写给彼此的话 · {{ r.both }} 对互相想加</view>
          </view>
        </block>

        <!-- 主理人申请 -->
        <block v-else-if="tab === 'hosts'">
          <view class="p ad-sum">通过的主理人默认免费：开了就能玩。改成「每场审核」的人，每开一局都要你在「所有局」里点通过才能开始（收费的，微信转给你）。</view>
          <view class="fld ad-fee"><view class="sm">收费说明（每场审核的人开局时看到，可以不写）</view><input class="inp" :value="fee" maxlength="140" placeholder="比如：每场 99 元，微信转给 Mei" placeholder-class="ph" @input="(e) => (fee = val(e))" /></view>
          <view v-if="fee !== feeSaved" class="acts ad-l"><text class="lnk" @click="saveFee">存好收费说明</text></view>
          <view v-if="!home.apps.length" class="p ad-sum">还没有人申请。</view>
          <view v-for="a in home.apps" :key="a.pid" class="slip">
            <view class="t">{{ a.n }}<text class="tag">{{ APP_ST[a.st] }}{{ a.st === 'ok' ? ' · ' + (a.pay ? '每场审核' : '免费') : '' }}</text></view>
            <view class="ft">{{ [a.city, a.sp].filter(Boolean).join(' · ') || '没写城市和空间' }} · {{ when(a.at, false) }}</view>
            <view class="ad-ans">{{ a.how }}</view>
            <view class="ft">{{ a.qr ? '放了微信二维码' : '没放微信二维码' }} · 想来下一局 {{ a.wish }}（同意 {{ a.wishOk }}）</view>
            <image v-if="a.qr && showQr[a.pid]" class="qr" :src="pic(a.qr)" mode="aspectFit" :show-menu-by-longpress="true" />
            <view class="acts ad-l">
              <text v-if="a.qr" class="lnk" @click="showQr[a.pid] = !showQr[a.pid]">{{ showQr[a.pid] ? '收起二维码' : '看二维码' }}</text>
              <text v-if="a.st !== 'ok'" class="lnk" @click="setHost(a, 'ok')">通过</text>
              <text v-if="a.st === 'wait'" class="lnk" @click="setHost(a, 'no')">先不</text>
              <text v-if="a.st === 'ok'" class="lnk" @click="setHost(a, 'ok', a.pay ? 0 : 1)">{{ a.pay ? '改成免费' : '改成每场审核' }}</text>
              <text v-if="a.st === 'ok'" class="lnk" @click="setHost(a, 'off')">停用</text>
            </view>
          </view>
        </block>

        <!-- 想来下一局 -->
        <block v-else-if="tab === 'wish'">
          <view v-if="!home.wishes.length" class="p ad-sum">还没有人点过「想来下一局」。</view>
          <view v-for="w in home.wishes" :key="w.id" class="slip">
            <view class="t">{{ w.n || '一位朋友' }} → {{ w.hn || '主理人' }}<text class="tag">{{ WISH_ST[w.st] }}</text></view>
            <view v-if="w.t" class="ad-ans">「{{ w.t }}」</view>
            <view class="ft">{{ w.rt || '一局' }} · {{ when(w.at) }}</view>
          </view>
        </block>

        <!-- 数字 -->
        <block v-else-if="tab === 'stats'">
          <view v-if="!stats" class="wait">稍等…</view>
          <block v-else>
            <view class="ad-tiles">
              <view v-for="x in tiles" :key="x.k" class="ad-tile"><view class="ad-v num">{{ x.v }}</view><view class="sm">{{ x.k }}</view></view>
            </view>
            <view class="sec">
              <view class="lab">Kinds<text class="z">· 每种玩法</text></view>
              <view class="rows ad-rows">
                <view v-for="k in stats.kinds" :key="k.k" class="row"><text class="a"><text class="by">{{ kindName(k.k) }}</text>抽到 {{ k.drawn }} · 被换 {{ k.skip }} · 有同感 {{ k.me2 }} · 写了 {{ k.ans }} · 想听 {{ k.rx }}</text></view>
              </view>
            </view>
            <view class="sec">
              <view class="lab">Warmest<text class="z">· 最让人打开的卡</text></view>
              <view class="sm">按「有同感 + 想听 + 写得长 − 被换掉」排</view>
              <view v-for="c in stats.top" :key="c.id" class="slip">
                <view class="t">{{ c.q }}</view>
                <view class="ft">{{ RK_NAME[c.rk] }} · {{ kindName(c.k) }} · 抽到 {{ c.drawn }} · 被换 {{ c.skip }} · 有同感 {{ c.me2 }}{{ c.ans ? ' · 平均 ' + c.avg + ' 字' : '' }}</view>
              </view>
            </view>
            <view v-if="stats.low.length" class="sec">
              <view class="lab">Coldest<text class="z">· 常被换掉的卡</text></view>
              <view v-for="c in stats.low" :key="c.id" class="slip">
                <view class="t">{{ c.q }}</view>
                <view class="ft">抽到 {{ c.drawn }} · 被换 {{ c.skip }} · 有同感 {{ c.me2 }}</view>
              </view>
            </view>
            <view class="sec">
              <view class="lab">Hosts<text class="z">· 每位主理人</text></view>
              <view class="rows ad-rows">
                <view v-for="h in stats.hosts" :key="h.n + h.rooms" class="row"><text class="a"><text class="by">{{ h.n || '—' }}{{ h.sp ? ' · ' + h.sp : '' }}</text>{{ h.rooms }} 局 · {{ h.people }} 人次 · 想来下一局 {{ h.wish }}（同意 {{ h.wishOk }}）</text></view>
              </view>
            </view>
          </block>
        </block>

        <!-- 导出 -->
        <block v-else-if="tab === 'out'">
          <view class="p ad-sum">把所有局、主理人和「想来下一局」导成一个文件（不带微信号，每个人换成一个匿名编号）。链接会复制好，发给 Claude，就能读完写一份分析给你。链接七天内有效。</view>
          <view :class="['btn', 'ad-go', exporting && 'off']" hover-class="btn-h" @click="doExport">{{ exporting ? '导出中…' : '导出并复制链接' }}</view>
          <view v-if="link" class="slip"><view class="ft">已经复制：</view><view class="ad-ans ad-url">{{ link }}</view></view>
        </block>
      </block>
      <view class="sp" />
    </view>
    <view v-if="state !== 'room'" class="foot">
      <view class="acts"><text v-if="state === 'home'" class="lnk" @click="load">刷新</text><text class="lnk" @click="back">回去</text></view>
    </view>
  </view>
</template>

<script setup>
// 总后台（0.32）：只有总主理人（Mei）看得到。所有局（进行中的和档案里的）、每一局的全部（每张卡下谁说了什么）、
// 主理人申请（通过 / 先不 / 停用）、想来下一局、数字面板、导出给 Claude 分析。
// 云上判断是不是总主理人（cloudfunctions/wm/host.js）；第一次用口令认领。
import { ref, reactive, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { adminHome, adminRoom, adminStats, adminExport, hostSet, roomPass, feeSet, bossClaim, when, mins, failText, kindName, APP_ST, WISH_ST, RK_NAME } from '../../store/host'
import { pic } from '../../store/room'
import { navBox, setTheme, haptic, warm } from '../../store/ui'
const nav = navBox()
// 也可能是从别处直接打开的第一页：先把「接着玩」那一套准备好（见 store/ui.js 的 warm）
onLoad(() => warm())
const TABS = [{ k: 'rooms', n: '所有局' }, { k: 'hosts', n: '主理人' }, { k: 'wish', n: '下一局' }, { k: 'stats', n: '数字' }, { k: 'out', n: '导出' }]
const state = ref('load'), err = ref(''), tab = ref('rooms'), key = ref('')
const home = ref({ rooms: [], roomsN: 0, apps: [], wishes: [], wait: [], fee: '' })
const fee = ref(''), feeSaved = ref('')
const rm = ref(null), stats = ref(null), exporting = ref(false), link = ref('')
const showQr = reactive({})
const val = (e) => String((e && e.detail && e.detail.value) || '')
const waitN = computed(() => home.value.apps.filter((a) => a.st === 'wait').length)
const passN = computed(() => (home.value.wait || []).filter((r) => r.pass === 0).length)

async function load() {
  state.value = 'load'
  const r = await adminHome()
  if (r.ok) { home.value = r; fee.value = feeSaved.value = r.fee || ''; state.value = 'home'; if (tab.value === 'stats') loadStats(); return }
  if (r.code === 'denied') { state.value = 'claim'; return }
  err.value = failText(r); state.value = 'err'
}
onShow(() => { setTheme('night', true); if (state.value !== 'room') load() })

async function claim() {
  if (!key.value.trim()) return
  const r = await bossClaim(key.value)
  if (!r.ok) return uni.showToast({ title: r.code === 'denied' ? '口令不对' : failText(r), icon: 'none' })
  key.value = ''
  load()
}
async function loadStats() {
  const r = await adminStats()
  if (!r.ok) return uni.showToast({ title: failText(r), icon: 'none' })
  stats.value = r
}
function pick(k) { tab.value = k; if (k === 'stats') loadStats() }
const tiles = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { k: '局', v: s.rooms }, { k: '来过的人', v: s.players }, { k: '来过不止一局', v: s.again },
    { k: '平均每局人数', v: s.avgPeople }, { k: '平均每局卡数', v: s.avgCards }, { k: '平均每局分钟', v: s.avgMin },
    { k: '写给彼此的话', v: s.gifts }, { k: '互相想加', v: s.both }, { k: '想来下一局', v: s.wish + ' / ' + s.wishOk },
  ]
})
async function openRoom(id) {
  haptic()
  const r = await adminRoom(id)
  if (!r.ok) return uni.showToast({ title: failText(r), icon: 'none' })
  rm.value = r
  state.value = 'room'
  uni.pageScrollTo({ scrollTop: 0, duration: 0 })
}
const acts = computed(() => {
  const r = rm.value
  if (!r) return []
  return ['n', 'h', 'f'].map((rk) => ({ rk, name: RK_NAME[rk], list: r.cardsList.filter((c) => c.rk === rk) })).filter((g) => g.list.length)
})
async function setHost(a, st, pay) {
  haptic()
  const r = await hostSet(a.pid, st, pay)
  if (!r.ok) return uni.showToast({ title: failText(r), icon: 'none' })
  a.st = r.st
  a.pay = r.pay
}
async function passRoom(rm1, ok) {
  haptic()
  const r = await roomPass(rm1.id, ok)
  if (!r.ok) return uni.showToast({ title: r.code === 'phase' ? '这一局已经开始了' : failText(r), icon: 'none' })
  if (r.pass === 1) home.value.wait = home.value.wait.filter((x) => x.id !== rm1.id)
  else rm1.pass = -1
  const s = home.value.rooms.find((x) => x.id === rm1.id)
  if (s) s.pass = r.pass
  uni.showToast({ title: r.pass === 1 ? '通过了，主理人那边可以开始' : '没通过', icon: 'none' })
}
async function saveFee() {
  const r = await feeSet(fee.value)
  if (!r.ok) return uni.showToast({ title: failText(r), icon: 'none' })
  fee.value = feeSaved.value = r.fee
}
async function doExport() {
  if (exporting.value) return
  exporting.value = true
  const r = await adminExport()
  exporting.value = false
  if (!r.ok || !r.url) return uni.showToast({ title: failText(r), icon: 'none' })
  link.value = r.url
  uni.setClipboardData({ data: r.url, success: () => uni.showToast({ title: '链接复制好了', icon: 'none' }) })
}
function back() {
  if (state.value === 'room') { state.value = 'home'; return }
  if (getCurrentPages().length > 1) uni.navigateBack(); else uni.reLaunch({ url: '/pages/ice/index' })
}
</script>

<style>
.ad-top { margin-top: 64rpx; }
.ad-go { margin-top: 48rpx; }
.ad-sec { margin: 8rpx 0 12rpx; }
.ad-fee { margin-bottom: 8rpx; }
.ad-tabs { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 28rpx; }
.ad-tabs .pill { margin: 0 6rpx 16rpx; padding: 0 20rpx; }
.ad-rows .row .a { font-size: 26rpx; margin: 0; }
.ad-sum { margin-top: 16rpx; }
.ad-mem { display: flex; flex-wrap: wrap; margin-top: 24rpx; }
.ad-mem .pill { margin: 0 12rpx 12rpx 0; }
.ad-k { margin: 0 0 12rpx; }
.ad-dim { color: var(--faint); }
.ad-ans { font-size: 27rpx; line-height: 1.7; margin-top: 10rpx; color: var(--ink); word-break: break-word; overflow-wrap: anywhere; }
.ad-n { color: var(--soft); margin-right: 16rpx; }
.ad-pos { margin-right: 28rpx; }
.ad-l { justify-content: flex-start; }
.ad-back { margin-top: 56rpx; }
.ad-url { font-size: 22rpx; }
.ad-tiles { display: flex; flex-wrap: wrap; margin-top: 24rpx; }
.ad-tile { width: 33.33%; padding: 24rpx 0; text-align: center; }
.ad-v { font-size: 44rpx; line-height: 1.3; }
</style>
