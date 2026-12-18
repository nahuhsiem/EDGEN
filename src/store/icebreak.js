// 一台手机传着玩（0.25 起，0.30 重做）：不联网，不用云。写下今晚在座的人，手机递到谁手里，谁来答。
// 只用「轮到谁谁来说」的那几类卡（猜猜她、说说我、一起来、小冒险、心里话、送给她）；大家各自在手机上做的玩法，要开一局才有。
// 手机上只记：在座的名字、走到第几幕、每一幕翻过哪几张、现在翻开的是哪张、轮到谁。半天以内可以「回到刚才那一局」。
// 0.31：一幕翻十张就到头（可以「再来十张」）；第一张挑开场的、第十张挑收场的，先出这台手机上没见过的（deck.js 的 planSolo）；
// 翻过的卡记进「我的记录」（journal.js）。
import { reactive } from 'vue'
import { ACTS, CARDS, BY_ID, ACT_LEN, planSolo } from './deck'
import { seenSet, markSeen } from './seen'
import { noteSolo } from './journal'

const KEY = 'wrmths-solo'
export const NAMES_MAX = 12
export const NAME_LEN = 8
const HALF_DAY = 12 * 3600 * 1000

// 看不见的控制字符（用码位判断，不在源码里写这些字符）
const hidden = (c) => { const n = c.codePointAt(0); return n < 32 || (n >= 127 && n < 160) || n === 8232 || n === 8233 }
// 名字之间用空格、逗号、顿号隔开都行；每个最多 8 个字，最多 12 位，重复的只留一个
export function parseNames(t) {
  const out = []
  String(Array.isArray(t) ? t.join(' ') : t == null ? '' : t).split(/[\s,，、;；/]+/).forEach((x) => {
    x = Array.from(x).filter((c) => !hidden(c)).slice(0, NAME_LEN).join('')
    if (x && !out.includes(x) && out.length < NAMES_MAX) out.push(x)
  })
  return out
}

// step = 每一幕走到第几张（「换一张」不往前走）；born = 这一局是什么时候开始的（记录里用它认这一局）
const blank = () => ({ on: 0, names: [], she: 1, r: 0, seen: { n: [], h: [], f: [] }, step: { n: 0, h: 0, f: 0 }, cur: '', turn: 0, b: -1, at: 0, born: 0 })
function load() {
  const s = blank()
  try {
    const raw = uni.getStorageSync(KEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object' && !Array.isArray(o)) {
      s.on = o.on ? 1 : 0
      s.names = parseNames(o.names)
      s.she = o.she === 0 ? 0 : 1
      s.r = Number.isInteger(o.r) && o.r >= 0 && o.r < ACTS.length ? o.r : 0
      ACTS.forEach((a) => {
        s.seen[a.key] = Array.isArray(o.seen && o.seen[a.key]) ? o.seen[a.key].filter((id) => typeof id === 'string' && BY_ID[id]) : []
        // 老版本存下来的没有 step：按翻过几张算
        const st = o.step && o.step[a.key]
        s.step[a.key] = Number.isInteger(st) && st >= 0 ? st : s.seen[a.key].length
      })
      s.cur = typeof o.cur === 'string' && BY_ID[o.cur] ? o.cur : ''
      s.turn = Number.isInteger(o.turn) ? o.turn : 0
      s.b = Number.isInteger(o.b) ? o.b : -1
      s.at = Number(o.at) || 0
      s.born = Number(o.born) || s.at
    }
  } catch (e) {}
  return s
}
export const S = reactive(load())
function save() { S.at = Date.now(); try { uni.setStorageSync(KEY, JSON.stringify(S)) } catch (e) {} }

// 半天以内玩过的那一局还在
export const soloAlive = (now = Date.now()) => !!S.on && now - (S.at || 0) < HALF_DAY
export function soloStart(o = {}) {
  Object.assign(S, blank(), { on: 1, names: parseNames(o.names), she: o.she === false ? 0 : 1, born: Date.now() })
  save()
}
// 中途改了在座的人：名字换掉，翻到哪里不动
export function soloNames(o = {}) {
  S.names = parseNames(o.names); S.she = o.she === false ? 0 : 1
  if (S.turn >= S.names.length) S.turn = 0
  S.b = -1
  save()
}
// 刚才还在玩（两个小时以内）：再打开小程序，直接回到那一张
export const soloFresh = (now = Date.now()) => !!S.on && now - (S.at || 0) < 2 * 3600 * 1000
export function soloEnd() { S.on = 0; save() }
export const soloAct = () => ACTS[S.r] || ACTS[0]
export const soloCard = () => (S.cur ? BY_ID[S.cur] || null : null)
// 轮到谁、卡上点到的另一个人（没写名字就都是空的）
export const soloWho = () => (S.names.length ? S.names[((S.turn % S.names.length) + S.names.length) % S.names.length] : '')
export const soloNext = () => (S.names.length > 1 ? S.names[(S.turn + 1) % S.names.length] : '')
export const soloPair = () => (S.b >= 0 && S.b < S.names.length ? S.names[S.b] : '')
function pool() {
  const rk = soloAct().key, seen = new Set(S.seen[rk] || [])
  return (CARDS[rk] || []).filter((c) => !seen.has(c.id) && !(c.she && !S.she))
}
// 这一幕还有没有没翻过的卡
export const soloAny = () => pool().length > 0
// 这一幕的十张翻完了没有（「再来十张」以后，到下一个十张再算翻完）
export const soloOver = () => { const p = S.step[soloAct().key] || 0; return p > 0 && p % ACT_LEN === 0 }
// 这一幕还接着翻吗：还有卡，十张也没到头
export const soloLeft = () => (soloAny() && !soloOver() ? pool().length : 0)
// 测试可以放一个全局的 __wmClassic：0.30 的老翻法（一幕不限十张，纯随机、同类不连着，不看这台手机见过哪些）。真机上没有这个东西
const classic = () => typeof __wmClassic !== 'undefined' && !!__wmClassic
// 翻一张。next = 先轮到下一位（「换一张」还是她，也不算进十张里）。同一类尽量不连着来；这一幕翻完了返回 null
export function soloDraw(next, rnd = Math.random) {
  const all = pool()
  if (!all.length) { S.cur = ''; save(); return null }
  const last = S.cur && BY_ID[S.cur] ? BY_ID[S.cur].k : ''
  const rk = soloAct().key
  const swap = !next && !!S.cur
  let c
  if (classic()) {
    const diff = all.filter((x) => x.k !== last)
    const list = diff.length ? diff : all
    c = list[Math.min(list.length - 1, Math.floor(rnd() * list.length))]
  } else {
    c = planSolo(rk, S.seen[rk] || [], rnd, { n: S.step[rk] || 0, last, she: !!S.she, seen: seenSet(), swap })
    if (!c) { S.cur = ''; save(); return null }
    if (!swap) S.step[rk] = (S.step[rk] || 0) + 1
    markSeen(c.id)
  }
  S.seen[rk] = [...(S.seen[rk] || []), c.id]
  const n = S.names.length
  if (n) {
    if (next && S.cur) S.turn = (S.turn + 1) % n
    const a = ((S.turn % n) + n) % n
    let b = -1
    if (n > 1) { b = Math.min(n - 2, Math.floor(rnd() * (n - 1))); if (b >= a) b++ }
    S.b = b
  }
  S.cur = c.id
  save()
  if (!classic()) noteSolo(S, c, { swap, a: soloWho(), b: soloPair() })
  return c
}
// 换一幕：先看到这一幕的画，再翻第一张
export function soloGo(i) {
  if (!(i >= 0 && i < ACTS.length)) return
  S.r = i; S.cur = ''
  save()
}
// 这一幕从头再来
export function soloAgain() { const rk = soloAct().key; S.seen[rk] = []; S.step[rk] = 0; S.cur = ''; save() }
