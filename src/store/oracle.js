// 山海来信（ORACLE，0.33）：抽一张神话牌。一个人可以抽；一桌人可以一台手机传着，轮流抽。
// 只存在这台手机上，不联网，不用云。手机上记三样：
//   seen / lastv  每张牌见过几次、上次是哪一句讯息：下一次先出没见过的牌，同一张牌换另一句；
//   cur           抽到一半停在哪（三张扣着的牌、翻开的那张、一桌人轮到谁）：切出去再回来，接着刚才的；
//   log           收到过的信：一个人抽的按天放在一起，一桌人抽的一轮放在一起。还有她留给自己的那句话。
// 0.34 起一桌人还可以玩「无声之问」（m = 'a'）：每一轮一个人当问者，把问题放在心里不说；她按住那团光、切牌，
// 别的人从摊开的一排牌里替她抽三张（来处、此刻、翅膀），一张一张翻开来读；读完她才说出心里的问题。
// 来处、此刻这两张有时倒过来（逆位），读的是它的影子（牌上的 sh）；翅膀那一张永远是正的。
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
export const FAN = 9 // 无声之问：摊开几张给读牌的人挑
// 无声之问的三个位：zh / en 名字；ask = 这个位问的是什么；hint = 给读牌的人的一句提示
export const ASK_POS = [
  { zh: '来处', en: 'Roots', ask: '她从哪里带来了这份力量？', hint: '看着画，说说你在她身上见过的这一面。' },
  { zh: '此刻', en: 'Now', ask: '此刻，这份力量在她身上是什么样子？', hint: '说说今晚你在她身上看到的。' },
  { zh: '翅膀', en: 'Wings', ask: '什么能托着她飞起来？', hint: '翅膀这一张永远是正的。说一句你想送给她的话。' },
]
export const REV_HINT = '它倒过来了：先说说它的影子，再说说怎么把它转回来。'

const str = (x, n) => Array.from(String(x == null ? '' : x)).slice(0, n).join('')
const pad = (n) => String(n).padStart(2, '0')
// 一个人抽的：同一天的放在一起（按手机上的日子算）
const dayKey = (t) => { const d = new Date(t); return 'd' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) }
const vOf = (id, v) => { const c = BY_ID[id]; return c && Number.isInteger(v) && v >= 0 && v < c.ms.length ? v : 0 }

const blank = () => ({ seen: {}, lastv: {}, cur: null, log: [] })
function cleanAsk(o) {
  const st = ['aq', 'acut', 'afan', 'aread', 'aend'].includes(o.st) ? o.st : ''
  const names = parseNames(o.names)
  if (!st || names.length < 2) return null
  const picks = (Array.isArray(o.picks) ? o.picks : []).filter((x) => x && BY_ID[x.id]).slice(0, ASK_POS.length).map((x, i) => ({ id: x.id, v: vOf(x.id, x.v), r: i < ASK_POS.length - 1 && x.r === 1 ? 1 : 0 }))
  const fan = (Array.isArray(o.fan) ? o.fan : []).filter((id) => typeof id === 'string' && BY_ID[id]).slice(0, FAN)
  const cur = { m: 'a', st, k: str(o.k, 24), names, turn: Number.isInteger(o.turn) && o.turn >= 0 && o.turn < names.length ? o.turn : 0, fan, picks, flip: Math.max(0, Math.min(ASK_POS.length, Number(o.flip) || 0)), ri: Number.isInteger(o.ri) && o.ri >= 0 ? o.ri : 0, opts: [], id: '', v: 0, round: [], at: Number(o.at) || 0, born: Number(o.born) || Number(o.at) || 0 }
  // 对不上的退回去：三张没抽齐，回到摊开的牌；摊开的牌没了，回到切牌
  if ((cur.st === 'aread' || cur.st === 'aend') && cur.picks.length < ASK_POS.length) cur.st = 'afan'
  if (cur.st === 'afan' && !cur.fan.length) cur.st = 'acut'
  if (cur.st === 'aend') cur.flip = ASK_POS.length
  return cur
}
function cleanCur(o) {
  if (!o || typeof o !== 'object') return null
  if (o.m === 'a') return cleanAsk(o)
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
        k: str(g.k, 24), m: g.m === 't' || g.m === 'a' ? g.m : 's', at: Number(g.at) || 0,
        who: (Array.isArray(g.who) ? g.who : []).filter((x) => typeof x === 'string').slice(0, 12).map((x) => str(x, 24)),
        draws: g.draws.filter((d) => d && BY_ID[d.id]).slice(-MAX_DRAWS).map((d) => {
          const x = { id: d.id, v: vOf(d.id, d.v), at: Number(d.at) || 0, n: str(d.n, 24), note: str(d.note, NOTE_MAX) }
          // 无声之问的一张：第几个位、是不是倒过来、第几轮
          if (g.m === 'a') { x.p = Math.max(0, Math.min(ASK_POS.length - 1, Number(d.p) || 0)); x.r = d.r === 1 && x.p < ASK_POS.length - 1 ? 1 : 0; x.ri = Number(d.ri) || 0 }
          return x
        }),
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
  return c.m === 't' || c.m === 'a' ? true : c.st === 'pick' || c.st === 'card'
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

// ----- 无声之问 -----
// 问者是谁；替她读三个位的是谁（从她下一位起，跳过她自己；人不够三个就轮着来）
export const aAsker = () => (O.cur && O.cur.m === 'a' ? O.cur.names[O.cur.turn] || '' : '')
export function aReaders() {
  const c = O.cur
  if (!c || c.m !== 'a') return []
  const others = []
  for (let i = 1; i < c.names.length; i++) others.push(c.names[(c.turn + i) % c.names.length])
  return ASK_POS.map((_, p) => others[p % others.length] || '')
}
export const aNextAsker = () => (O.cur && O.cur.m === 'a' ? O.cur.names[(O.cur.turn + 1) % O.cur.names.length] || '' : '')
export function oAskStart(o = {}) {
  const names = parseNames(o.names)
  if (names.length < 2) return null
  const now = Date.now()
  O.cur = { m: 'a', st: 'aq', k: 'a' + now, names, turn: 0, fan: [], picks: [], flip: 0, ri: 0, opts: [], id: '', v: 0, round: [], at: now, born: now }
  save()
  return O.cur
}
// 按完那团光：去切牌
export function aToCut() { const c = O.cur; if (!c || c.m !== 'a' || c.st !== 'aq') return; c.st = 'acut'; save() }
// 切牌（点了三叠里的第 i 叠）：摊开一排牌。先出这台手机上见得最少的；切的那一叠决定从哪里摊开
export function oCut(i = 0, rnd = Math.random) {
  const c = O.cur
  if (!c || c.m !== 'a' || (c.st !== 'acut' && c.st !== 'afan')) return []
  const pl = planted()
  const fan = pl.slice(0, FAN)
  const levels = {}
  ORACLE.forEach((x) => { if (fan.includes(x.id)) return; const n = O.seen[x.id] || 0; (levels[n] = levels[n] || []).push(x.id) })
  Object.keys(levels).map(Number).sort((a, b) => a - b).forEach((n) => { shuffle(levels[n], rnd).forEach((id) => { if (fan.length < FAN) fan.push(id) }) })
  if (!pl.length) { shuffle(fan, rnd); const k = (Math.max(0, Math.min(2, i | 0)) * 3) % fan.length; c.fan = fan.slice(k).concat(fan.slice(0, k)) } else c.fan = fan
  c.picks = []; c.flip = 0; c.st = 'afan'
  save()
  return c.fan
}
// 测试可以放 __wmOracleR = [0, 1]：来处、此刻是不是倒过来（真机上没有）
const plantedR = () => (typeof __wmOracleR !== 'undefined' && Array.isArray(__wmOracleR) ? __wmOracleR : null)
// 读牌的人从摊开的牌里抽第 j 张，放到下一个位上。三张齐了，记进「收到过的信」，去翻牌
export function oAskPick(j, rnd = Math.random) {
  const c = O.cur
  if (!c || c.m !== 'a' || c.st !== 'afan' || c.picks.length >= ASK_POS.length) return null
  const id = c.fan[j]
  const card = BY_ID[id]
  if (!card) return null
  const p = c.picks.length
  const last = O.lastv[id]
  let v = Number.isInteger(last) ? (last + 1) % card.ms.length : Math.min(card.ms.length - 1, Math.floor(rnd() * card.ms.length))
  if (plantedV() >= 0) v = vOf(id, plantedV())
  const pr = plantedR()
  // 来处、此刻大约三张里有一张倒过来；翅膀永远是正的
  const r = p >= ASK_POS.length - 1 ? 0 : pr ? (pr[p] === 1 ? 1 : 0) : rnd() < 1 / 3 ? 1 : 0
  c.picks.push({ id, v, r })
  c.fan.splice(j, 1)
  if (c.picks.length === ASK_POS.length) {
    const now = Date.now()
    const asker = aAsker()
    let g = O.log.find((x) => x.k === c.k)
    if (!g) {
      O.log.unshift({ k: c.k, m: 'a', at: now, who: c.names.slice(), draws: [] })
      if (O.log.length > MAX_LOG) O.log.splice(MAX_LOG)
      g = O.log[0]
    }
    c.picks.forEach((x, i) => {
      O.seen[x.id] = (O.seen[x.id] || 0) + 1
      O.lastv[x.id] = x.v
      g.draws.push({ id: x.id, v: x.v, at: now, n: asker, note: '', p: i, r: x.r, ri: c.ri })
    })
    if (g.draws.length > MAX_DRAWS) g.draws.splice(0, g.draws.length - MAX_DRAWS)
    c.st = 'aread'; c.flip = 0
  }
  save()
  return card
}
// 翻开下一张；三张都翻过了，再按一次 = 请问者说出她的问题
export function oFlip() {
  const c = O.cur
  if (!c || c.m !== 'a' || c.st !== 'aread') return
  if (c.flip < ASK_POS.length) c.flip += 1
  else c.st = 'aend'
  save()
}
// 这一轮在记录里的三张
function askDraws() {
  const c = O.cur
  if (!c || c.m !== 'a') return []
  const g = O.log.find((x) => x.k === c.k)
  return g ? g.draws.filter((d) => d.ri === c.ri && d.n === aAsker()) : []
}
// 问者把心里的问题记下来（可以不记）：放在这一轮来处那一张的 note 上，一边打字一边存
export function oAskNote(text) {
  const d = askDraws()[0]
  if (!d) return
  const t = str(text, NOTE_MAX)
  if (d.note === t) return
  d.note = t
  save(false)
}
export const oAskNoteNow = () => { const d = askDraws()[0]; return d ? d.note : '' }
// 记录里的这一轮：key + 第几张
export function askAt(p) {
  const c = O.cur
  if (!c || c.m !== 'a') return null
  const g = O.log.find((x) => x.k === c.k)
  if (!g) return null
  const i = g.draws.findIndex((d) => d.ri === c.ri && d.p === p && d.n === aAsker())
  return i >= 0 ? { k: g.k, i } : null
}
// 下一位当问者
export function oAskNext() {
  const c = O.cur
  if (!c || c.m !== 'a') return
  c.turn = (c.turn + 1) % c.names.length
  c.ri += 1
  c.st = 'aq'; c.fan = []; c.picks = []; c.flip = 0
  save()
}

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
