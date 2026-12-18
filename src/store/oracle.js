// 山海来信（ORACLE，0.33）：抽一张神话牌。一个人可以抽；一桌人可以一台手机传着，轮流抽。
// 只存在这台手机上，不联网，不用云。手机上记三样：
//   seen / lastv  每张牌见过几次、上次是哪一句讯息：下一次先出没见过的牌，同一张牌换另一句；
//   cur           抽到一半停在哪（三张扣着的牌、翻开的那张、一桌人轮到谁）：切出去再回来，接着刚才的；
//   log           收到过的信：一个人抽的按天放在一起，一桌人抽的一轮放在一起。还有她留给自己的那句话。
// 不记分，不排名，不显示这副牌一共有多少张。
import { reactive } from 'vue'
import { ORACLE, BY_ID } from './oracle-deck'
import { parseNames } from './icebreak'

const KEY = 'wrmths-oracle'
const HALF_DAY = 12 * 3600 * 1000
const TWO_H = 2 * 3600 * 1000
const MAX_LOG = 60, MAX_DRAWS = 48
export const NOTE_MAX = 300 // 留给自己的话最多几个字
export const DEAL = 3 // 一次扣着几张

const str = (x, n) => Array.from(String(x == null ? '' : x)).slice(0, n).join('')
const pad = (n) => String(n).padStart(2, '0')
// 一个人抽的：同一天的放在一起（按手机上的日子算）
const dayKey = (t) => { const d = new Date(t); return 'd' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) }
const vOf = (id, v) => { const c = BY_ID[id]; return c && Number.isInteger(v) && v >= 0 && v < c.ms.length ? v : 0 }

const blank = () => ({ seen: {}, lastv: {}, cur: null, log: [] })
function cleanCur(o) {
  if (!o || typeof o !== 'object') return null
  const m = o.m === 't' ? 't' : 's'
  const st = ['hold', 'pick', 'card', 'gal'].includes(o.st) ? o.st : ''
  if (!st) return null
  const names = m === 't' ? parseNames(o.names) : []
  if (m === 't' && names.length < 2) return null
  const round = (Array.isArray(o.round) ? o.round : []).filter((x) => x && BY_ID[x.id]).slice(0, names.length || 1).map((x) => ({ n: str(x.n, 24), id: x.id, v: vOf(x.id, x.v) }))
  const opts = (Array.isArray(o.opts) ? o.opts : []).filter((id) => typeof id === 'string' && BY_ID[id]).slice(0, DEAL)
  const cur = { m, st, k: str(o.k, 24), names, turn: Number.isInteger(o.turn) && o.turn >= 0 ? o.turn : 0, opts, id: BY_ID[o.id] ? o.id : '', v: vOf(o.id, o.v), round, at: Number(o.at) || 0, born: Number(o.born) || Number(o.at) || 0 }
  // 存下来的东西对不上（少了牌）：退回到还说得通的那一步
  if (cur.st === 'pick' && cur.opts.length < DEAL) cur.st = 'hold'
  if (cur.st === 'card' && !cur.id) cur.st = 'hold'
  if (cur.st === 'gal' && (m !== 't' || !round.length)) return null
  if (m === 't' && cur.turn >= names.length) cur.turn = names.length - 1
  return cur
}
function load() {
  const s = blank()
  try {
    const raw = uni.getStorageSync(KEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object' && !Array.isArray(o)) {
      ORACLE.forEach((c) => {
        const n = o.seen && o.seen[c.id]
        if (Number.isInteger(n) && n > 0) s.seen[c.id] = n
        const v = o.lastv && o.lastv[c.id]
        if (Number.isInteger(v) && v >= 0 && v < c.ms.length) s.lastv[c.id] = v
      })
      s.cur = cleanCur(o.cur)
      s.log = (Array.isArray(o.log) ? o.log : []).filter((g) => g && typeof g === 'object' && typeof g.k === 'string' && Array.isArray(g.draws)).slice(0, MAX_LOG).map((g) => ({
        k: str(g.k, 24), m: g.m === 't' ? 't' : 's', at: Number(g.at) || 0,
        who: (Array.isArray(g.who) ? g.who : []).filter((x) => typeof x === 'string').slice(0, 12).map((x) => str(x, 24)),
        draws: g.draws.filter((d) => d && BY_ID[d.id]).slice(-MAX_DRAWS).map((d) => ({ id: d.id, v: vOf(d.id, d.v), at: Number(d.at) || 0, n: str(d.n, 24), note: str(d.note, NOTE_MAX) })),
      })).filter((g) => g.draws.length)
    }
  } catch (e) {}
  return s
}
export const O = reactive(load())
let saved = ''
function save(touch = true) {
  if (touch && O.cur) O.cur.at = Date.now()
  let s = ''
  try { s = JSON.stringify(O) } catch (e) { return }
  if (s === saved) return
  saved = s
  try { uni.setStorageSync(KEY, s) } catch (e) {
    // 手机上放不下了：只留最近的二十次再试一次
    try { O.log.splice(20); saved = JSON.stringify(O); uni.setStorageSync(KEY, saved) } catch (e2) {}
  }
}

// ----- 现在这一次 -----
export const oCard = () => (O.cur && O.cur.id ? BY_ID[O.cur.id] || null : null)
// 一桌人：轮到谁、下一位是谁（一个人抽的时候都是空的）
export const oWho = () => (O.cur && O.cur.m === 't' ? O.cur.names[O.cur.turn] || '' : '')
export const oNextWho = () => (O.cur && O.cur.m === 't' ? O.cur.names[O.cur.turn + 1] || '' : '')
// 还有没有没看完的一次：一个人的要已经扣好牌或者翻开了；一桌人的开始了就算。半天以内
export function oAlive(now = Date.now()) {
  const c = O.cur
  if (!c || now - (c.at || 0) >= HALF_DAY) return false
  return c.m === 't' ? true : c.st === 'pick' || c.st === 'card'
}
// 刚才还在抽（两个小时以内）：再打开小程序，直接回到那一步
export const oFresh = (now = Date.now()) => oAlive(now) && now - (O.cur.at || 0) < TWO_H
export const oAt = () => (O.cur ? O.cur.at || 0 : 0)

// 开始：写了两位以上的名字就是一桌人轮流抽，不然是一个人
export function oStart(o = {}) {
  const names = parseNames(o.names)
  const now = Date.now()
  const m = names.length >= 2 ? 't' : 's'
  O.cur = { m, st: 'hold', k: m === 't' ? 't' + now : '', names: m === 't' ? names : [], turn: 0, opts: [], id: '', v: 0, round: [], at: now, born: now }
  save()
  return O.cur
}
// 测试可以放一个全局的 __wmOracle：一串牌的 id，扣牌的时候照这个顺序来（真机上没有这个东西）；__wmOracleV = 用第几句讯息
const planted = () => (typeof __wmOracle !== 'undefined' && Array.isArray(__wmOracle) ? __wmOracle.filter((id) => BY_ID[id]) : [])
const plantedV = () => (typeof __wmOracleV !== 'undefined' && Number.isInteger(__wmOracleV) ? __wmOracleV : -1)
function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(rnd() * (i + 1))); const t = a[i]; a[i] = a[j]; a[j] = t }
  return a
}
// 扣三张：先出这台手机上见得最少的；一桌人的一轮里不重样；刚翻过的那一张不马上再来
export function oDeal(rnd = Math.random) {
  const c = O.cur
  if (!c) return []
  const out = new Set(c.round.map((x) => x.id))
  if (c.id) out.add(c.id)
  let pool = ORACLE.filter((x) => !out.has(x.id))
  if (pool.length < DEAL) pool = ORACLE.slice()
  const opts = []
  planted().forEach((id) => { if (opts.length < DEAL && !out.has(id) && !opts.includes(id)) opts.push(id) })
  const levels = {}
  pool.forEach((x) => { if (opts.includes(x.id)) return; const n = O.seen[x.id] || 0; (levels[n] = levels[n] || []).push(x.id) })
  Object.keys(levels).map(Number).sort((a, b) => a - b).forEach((n) => { shuffle(levels[n], rnd).forEach((id) => { if (opts.length < DEAL) opts.push(id) }) })
  // 三张的左右也打乱（放进来的测试牌不动，测试要知道哪张在哪）
  c.opts = planted().length ? opts : shuffle(opts, rnd)
  c.st = 'pick'
  save()
  return c.opts
}
function logOf(c, now) {
  const k = c.m === 't' ? c.k : dayKey(now)
  let g = O.log.find((x) => x.k === k)
  if (!g) {
    g = { k, m: c.m, at: now, who: c.m === 't' ? c.names.slice() : [], draws: [] }
    O.log.unshift(g)
    if (O.log.length > MAX_LOG) O.log.splice(MAX_LOG)
    g = O.log[0]
  }
  return g
}
// 翻开第 i 张：这一张就是她的。记进「收到过的信」
export function oPick(i, rnd = Math.random) {
  const c = O.cur
  if (!c || c.st !== 'pick') return null
  const id = c.opts[i]
  const card = BY_ID[id]
  if (!card) return null
  const now = Date.now()
  const last = O.lastv[id]
  let v = Number.isInteger(last) ? (last + 1) % card.ms.length : Math.min(card.ms.length - 1, Math.floor(rnd() * card.ms.length))
  if (plantedV() >= 0) v = vOf(id, plantedV())
  O.seen[id] = (O.seen[id] || 0) + 1
  O.lastv[id] = v
  c.id = id; c.v = v; c.st = 'card'; c.opts = []
  const who = oWho()
  if (c.m === 't') c.round.push({ n: who, id, v })
  const g = logOf(c, now)
  g.draws.push({ id, v, at: now, n: who, note: '' })
  if (g.draws.length > MAX_DRAWS) g.draws.splice(0, g.draws.length - MAX_DRAWS)
  c.k = g.k
  save()
  return card
}
// 现在翻开的这一张，在记录里是哪一条
function drawNow() {
  const c = O.cur
  if (!c || !c.id) return null
  const g = O.log.find((x) => x.k === c.k)
  if (!g) return null
  for (let i = g.draws.length - 1; i >= 0; i--) if (g.draws[i].id === c.id) return g.draws[i]
  return null
}
// 留一句给自己（一边打字一边存，不用按确定）
export function oNote(text) {
  const d = drawNow()
  if (!d) return
  const t = str(text, NOTE_MAX)
  if (d.note === t) return
  d.note = t
  save(false)
}
export const oNoteNow = () => { const d = drawNow(); return d ? d.note : '' }
// 一个人：再抽一张（回到静一静的那一步）
export function oAgain() {
  const c = O.cur
  if (!c) return
  if (c.m === 't') { const now = Date.now(); c.round = []; c.turn = 0; c.id = ''; c.k = 't' + now; c.born = now }
  c.st = 'hold'; c.opts = []
  save()
}
// 一桌人：这一位看完了，手机递给下一位；都抽过了，去看这一桌
export function oNext() {
  const c = O.cur
  if (!c || c.m !== 't') return
  if (c.turn + 1 >= c.names.length) c.st = 'gal'
  else { c.turn += 1; c.st = 'hold'; c.opts = [] }
  save()
}
// 一桌人：还有人没抽，但是先到这里：直接去看已经抽了的这几位
export function oGal() {
  const c = O.cur
  if (!c || c.m !== 't' || !c.round.length) return false
  c.st = 'gal'; c.opts = []
  save()
  return true
}
// 扣着的三张不翻了，退回去静一静
export function oUnpick() {
  const c = O.cur
  if (!c || c.st !== 'pick') return
  c.st = 'hold'; c.opts = []
  save()
}
export function oEnd() { O.cur = null; save() }

// ----- 收到过的信 -----
// 一条记录里的一张：key = 哪一次 + 第几张
export function drawAt(k, i) {
  const g = O.log.find((x) => x.k === k)
  const d = g ? g.draws[i] : null
  return d && BY_ID[d.id] ? { g, d, card: BY_ID[d.id] } : null
}
export function dropDraw(k, i) {
  const gi = O.log.findIndex((x) => x.k === k)
  if (gi < 0 || !O.log[gi].draws[i]) return
  O.log[gi].draws.splice(i, 1)
  if (!O.log[gi].draws.length) O.log.splice(gi, 1)
  save(false)
}
// 记录里一共收到过几张（只给「我的记录」那一页的一行小字用）
export const logCount = () => O.log.reduce((n, g) => n + g.draws.length, 0)
