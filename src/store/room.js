// 一局（0.26 起是多人房间，0.30 重做）：手机这一头。规矩都在云上（cloudfunctions/wm/room.js），这里管：
// - 我是谁：名字、自己挑的颜色（一粒光），可以不放的头像（微信的「头像昵称填写」），
//   还有可以不放的个人微信二维码（只给互相都想加的人看）。都存在这台手机上，下次开局、入席直接用；
// - 现在在哪个房间、手上那一份是第几版（rev）：每隔一两秒问一次云上（桌上安静的时候三四秒），没变就只回「谁在线」；
// - 能监听 wm_pulse 的话（控制台里设成「所有用户可读」），一变就去取，平时问得慢一点；不能也照样玩；
// - 每一步（开始、抽卡、写、猜、我也是、收尾、想加她）都是一次云函数调用，回来的就是最新的房间。
import { reactive } from 'vue'
import { call, upload, cloudOn, isCloudFile } from './cloud'
import { CLOUD_ENV } from './cloud-config'
import { planDraw, HUES } from './deck'

export const NICK_LEN = 12
export const TITLE_LEN = 16
export const ANS_LEN = 60
export const GIFT_LEN = 100
export const TRUTH_LEN = 30
export const GUESS_MIN = 3 // 匿名写：猜够这么多句就算猜好了（和云上的 GUESS 一样）
export const RKEYS = ['n', 'h', 'f']

// ---------- 我是谁 ----------
const MEKEY = 'edgen-me'
function loadMe() {
  const me = { n: '', av: '', qr: '', c: -1, last: null }
  try {
    const raw = uni.getStorageSync(MEKEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object') {
      me.n = typeof o.n === 'string' ? o.n.slice(0, 40) : ''
      me.av = isCloudFile(o.av) ? o.av : ''
      me.qr = isCloudFile(o.qr) ? o.qr : ''
      if (Number.isInteger(o.c) && o.c >= 0 && o.c < HUES.length) me.c = o.c
      if (o.last && typeof o.last.id === 'string') me.last = { id: o.last.id, t: String(o.last.t || ''), at: Number(o.last.at) || 0 }
    }
  } catch (e) {}
  // 第一次来：先随手给一种颜色，入席前可以自己换
  if (me.c < 0) me.c = Math.floor(Math.random() * HUES.length)
  return me
}
export const ME = reactive(loadMe())
function saveMe() { try { uni.setStorageSync(MEKEY, JSON.stringify({ n: ME.n, av: ME.av, qr: ME.qr, c: ME.c, last: ME.last })) } catch (e) {} }
export function setHue(c) { if (Number.isInteger(c) && c >= 0 && c < HUES.length) { ME.c = c; saveMe() } }
export function dropAvatar() { ME.av = ''; saveMe() }
// 名字：去掉换行和多余的空格，最多 12 个字
export const cleanNick = (t) => Array.from(String(t == null ? '' : t).replace(/\s+/g, ' ').trim()).slice(0, NICK_LEN).join('')
export function setNick(t) { ME.n = cleanNick(t); saveMe() }
const fid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
const extOf = (p) => (/\.png(\?|$)/i.test(String(p)) ? 'png' : 'jpg')
// 头像：微信给的是手机上的临时文件，传到云存储（faces/）别人才看得到
export async function setAvatar(path) {
  if (!path) return { ok: false, code: 'bad' }
  const r = await upload(path, 'faces/' + fid() + '.' + extOf(path))
  if (r.ok) { ME.av = r.fileID; saveMe() }
  return r
}
// 个人微信二维码（微信里「我 → 个人资料 → 我的二维码」存下来的图）：传到 qrs/。不压缩，压了怕扫不出来
export async function setQr(path) {
  if (!path) return { ok: false, code: 'bad' }
  const r = await upload(path, 'qrs/' + fid() + '.' + extOf(path))
  if (r.ok) { ME.qr = r.fileID; saveMe() }
  return r
}
export function dropQr() { ME.qr = ''; saveMe() }
// 最近进过的房间（半天以内）：首页上「回到刚才的房间」
export const lastRoom = (now = Date.now()) => (ME.last && now - ME.last.at < 12 * 3600 * 1000 ? ME.last : null)
export function forgetRoom() { ME.last = null; saveMe() }

// 云上的图片：小程序里直接用 cloud://；网页里没有云（截图时测试会给一个换图的办法）
export function pic(f) {
  if (!f) return ''
  // #ifdef H5
  return (typeof window !== 'undefined' && window.__wmPic && window.__wmPic(f)) || ''
  // #endif
  // #ifndef H5
  return f
  // #endif
}
// 能不能开一局：要连着云（网页里没有云）
export const roomOn = () => {
  // #ifdef H5
  if (typeof window !== 'undefined' && window.__wmCall) return true
  // #endif
  return cloudOn()
}

// ---------- 房间 ----------
// v = 云上给我的那一份（见 room.js 的 view）；peek = 还没进房间时看到的；gone = 房间不在了；kicked = 被请出去了；
// net = 最近一次没连上；live = 监听着 wm_pulse（问得可以慢一点）；qrf = 房间的小程序码
export const R = reactive({ id: '', v: null, peek: null, gone: false, kicked: false, net: false, live: false, qrf: '' })
export function take(r) {
  if (!r) return r
  if (r.ok && r.same) {
    R.net = false
    if (R.v && R.v.id === R.id) { const on = new Set(r.on || []); R.v.mem.forEach((x) => { const o = on.has(x.m) ? 1 : 0; if (x.on !== o) x.on = o }) }
    return r
  }
  if (r.ok && r.peek) { R.net = false; R.gone = false; R.peek = r; R.v = null; R.id = r.id; return r }
  if (r.ok && r.id && r.mem) {
    R.net = false; R.peek = null; R.gone = false; R.kicked = false
    if (!R.v || R.v.id !== r.id || r.rev > R.v.rev) stir()
    if (!R.v || R.v.id !== r.id || r.rev >= R.v.rev) R.v = r
    R.id = r.id
    if (r.qrf) R.qrf = r.qrf
    if (r.pk) watchPulse(r.pk)
    if (!ME.last || ME.last.id !== r.id || ME.last.t !== r.t || Date.now() - ME.last.at > 60000) { ME.last = { id: r.id, t: r.t, at: Date.now() }; saveMe() }
    return r
  }
  if (r.ok === false) {
    if (r.code === 'net') R.net = true
    else if (r.code === 'none') { R.gone = true; R.v = null; R.peek = null; if (ME.last && ME.last.id === R.id) forgetRoom() }
    else if (r.code === 'kicked') { R.kicked = true; R.v = null; R.peek = null; if (ME.last && ME.last.id === R.id) forgetRoom() }
  }
  return r
}
// 换一个房间：先把手上的清掉
export function enter(id) {
  if (R.id === id) return
  closeWatch()
  Object.assign(R, { id: id || '', v: null, peek: null, gone: false, kicked: false, net: false, live: false, qrf: '' })
}

// ---------- 跟着房间：每隔一两秒问一次 ----------
// 问得多勤跟着桌上的动静走：刚有人动过（换了卡、有人写好了、我自己点了一下）就一秒半一次；
// 安静了一会儿（有人在说话、两两在聊）就慢下来，一有动静马上又快起来。十台手机一晚上能少问一半。
let timer = null, running = false, busy = false, again = false, moved = 0
const QUICK = 1500, EASY = 2400, CALM = 3600, SLOW = 6000, AWAY = 4000
const stir = () => { moved = Date.now() }
function gap() {
  if (R.net) return AWAY
  if (R.live) return SLOW
  const quiet = Date.now() - moved
  return quiet < 15000 ? QUICK : quiet < 60000 ? EASY : CALM
}
function next(ms) {
  clearTimeout(timer)
  timer = null
  if (!running) return
  timer = setTimeout(poll, ms != null ? ms : gap())
}
async function poll() {
  if (!running || !R.id) return
  if (busy) { again = true; return }
  busy = true
  const id = R.id
  const r = await call('roomGet', { id, rev: R.v && R.v.id === id ? R.v.rev : 0 }, 8000)
  busy = false
  if (R.id === id) take(r)
  if (again) { again = false; return next(0) }
  // 房间不在了、被请出去了：不用再问
  if (R.gone || R.kicked) return stop()
  next()
}
// 页面显示时开始跟，藏起来（切到后台、去了别的页面）就停
export function follow(id) {
  if (id) enter(id)
  running = true
  stir()
  next(0)
}
export function stop() { running = false; clearTimeout(timer); timer = null; closeWatch() }
export const refresh = () => { if (running) next(0) }

// ---------- 监听 wm_pulse（能用就用，用不了照常问）----------
let watcher = null
function watchPulse(pk) {
  if (!running || (watcher && watcher.pk === pk)) return
  closeWatch()
  // #ifdef MP-WEIXIN
  try {
    if (!cloudOn() || !wx.cloud || !wx.cloud.database) return
    const w = wx.cloud.database({ env: CLOUD_ENV }).collection('wm_pulse').doc(pk).watch({
      onChange: (snap) => {
        const d = snap && snap.docs && snap.docs[0]
        if (!d || !watcher || watcher.pk !== pk) return // 读不到（控制台没设成所有用户可读）：照常问
        if (!R.live) { R.live = true; next() }
        if (!R.v || Number(d.rev) > R.v.rev) next(0)
      },
      onError: () => { if (watcher && watcher.pk === pk) { watcher = null; R.live = false; next() } },
    })
    watcher = { pk, w }
  } catch (e) { watcher = null }
  // #endif
}
function closeWatch() {
  if (watcher) { try { watcher.w.close() } catch (e) {} }
  watcher = null
  R.live = false
}

// ---------- 每一步 ----------
async function act(action, data, ms = 12000) {
  stir()
  const r = await call(action, data, ms)
  take(r)
  if (running) next()
  return r
}
// 开一个房间：我的名字、头像（和二维码）一起带上
export async function openRoom(o = {}) {
  enter('')
  const r = await act('roomNew', { t: o.t || '', she: o.she !== false, n: ME.n, av: ME.av, qr: ME.qr, c: ME.c }, 15000)
  return r
}
// 看一眼（还没进房间的人看到谁开的、几个人在）：{ id } 或 { code }
export function peekRoom(where) {
  if (where.id) enter(where.id)
  return act('roomGet', { id: where.id, code: where.code, rev: 0 }, 10000)
}
// 进房间（离开以后再回来也是它）
export function joinRoom(where) {
  return act('roomJoin', { id: where.id, code: where.code, n: ME.n, av: ME.av || undefined, qr: ME.qr || undefined, c: ME.c })
}
// 在房间里改名字、头像、二维码
export const saveMeInRoom = (o) => act('roomMe', { id: R.id, ...o })
export const go = (op, data = {}) => act('roomGo', { id: R.id, op, ...data })
// 抽下一张（这台手机来抽，云上记下来，大家看到同一张）。skip = 「不想答，换一张」（还是她来说，节奏不往前走）
function plan(v, skip, rnd) {
  const rk = RKEYS[v.rd || 0]
  const p = v.pp && Number.isInteger(v.pp[rk]) ? v.pp[rk] : undefined
  return planDraw(rk, (v.used && v.used[rk]) || [], rnd, { say: !!skip, p, people: Math.max(1, onlineOf(v).length), last: v.card ? v.card.k : '', she: !!v.she })
}
// 网页里测试可以放一个 __wmRnd，自己定抽到哪一张（截图时要固定的那几张）
function rnd() {
  // #ifdef H5
  if (typeof window !== 'undefined' && typeof window.__wmRnd === 'function') return window.__wmRnd()
  // #endif
  return Math.random()
}
export function drawNext(skip) {
  const v = R.v
  if (!v) return Promise.resolve({ ok: false, code: 'none' })
  const x = plan(v, skip, rnd)
  if (!x) return Promise.resolve({ ok: false, code: 'empty' })
  const c = x.card
  return go('draw', { n: v.n, skip: !!skip, p: x.p, card: { id: c.id, k: c.k, q: c.q, x: c.x || undefined } })
}
// 这一幕还有没有没抽过的
export const roundLeft = (v) => !!v && !!plan(v, false, () => 0)
// 房间的小程序码（开房的人才要）：扫了直接进这个房间。生不成就算了（朋友输房间号也能进）
export async function roomCodeImg() {
  if (!R.v || !R.v.host) return ''
  if (R.qrf) return R.qrf
  let env = 'trial'
  // #ifdef MP-WEIXIN
  try { env = (wx.getAccountInfoSync().miniProgram || {}).envVersion || 'trial' } catch (e) {}
  // #endif
  const r = await call('roomCode', { id: R.id, env }, 15000)
  if (r && r.ok && r.qrf) { R.qrf = r.qrf; return r.qrf }
  return ''
}

// ---------- 看房间用的小工具 ----------
export const memOf = (v, m) => (v && v.mem ? v.mem.find((x) => x.m === m) || null : null)
export const nameOf = (v, m) => { const x = memOf(v, m); return x ? x.n || '朋友' : '' }
// 还在房间里的人（离开的不算），进房的先后
export const inRoom = (v) => (v && v.mem ? v.mem.filter((x) => !x.out) : [])
export const onlineOf = (v) => inRoom(v).filter((x) => x.on)
// 下一位（和云上一样：按入席的先后，跳过离开的，先找在线的）
export function nextOf(v, m) {
  const all = v && v.mem ? v.mem : [], n = all.length
  const i = all.findIndex((x) => x.m === m)
  let fb = ''
  for (let s = 1; s <= n; s++) { const x = all[(i + s + n) % n]; if (x.out) continue; if (x.on) return x.m; if (!fb) fb = x.m }
  return fb
}
