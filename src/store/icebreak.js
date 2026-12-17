// 一台手机传着玩（0.25 起，0.30 重做）：不联网，不用云。写下今晚在座的人，手机递到谁手里，谁来答。
// 只用「轮到谁谁来说」的那几类卡（猜猜她、说说我、一起来、小冒险、心里话、送给她）；大家各自在手机上做的玩法，要开一局才有。
// 手机上只记：在座的名字、走到第几幕、每一幕翻过哪几张、现在翻开的是哪张、轮到谁。半天以内可以「回到刚才那一局」。
import { reactive } from 'vue'
import { ACTS, CARDS, BY_ID } from './deck'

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

const blank = () => ({ on: 0, names: [], she: 1, r: 0, seen: { n: [], h: [], f: [] }, cur: '', turn: 0, b: -1, at: 0 })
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
      ACTS.forEach((a) => { s.seen[a.key] = Array.isArray(o.seen && o.seen[a.key]) ? o.seen[a.key].filter((id) => typeof id === 'string' && BY_ID[id]) : [] })
      s.cur = typeof o.cur === 'string' && BY_ID[o.cur] ? o.cur : ''
      s.turn = Number.isInteger(o.turn) ? o.turn : 0
      s.b = Number.isInteger(o.b) ? o.b : -1
      s.at = Number(o.at) || 0
    }
  } catch (e) {}
  return s
}
export const S = reactive(load())
function save() { S.at = Date.now(); try { uni.setStorageSync(KEY, JSON.stringify(S)) } catch (e) {} }

// 半天以内玩过的那一局还在
export const soloAlive = (now = Date.now()) => !!S.on && now - (S.at || 0) < HALF_DAY
export function soloStart(o = {}) {
  Object.assign(S, blank(), { on: 1, names: parseNames(o.names), she: o.she === false ? 0 : 1 })
  save()
}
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
export const soloLeft = () => pool().length
// 翻一张。next = 先轮到下一位（「换一张」还是她）。同一类尽量不连着来；这一幕翻完了返回 null
export function soloDraw(next, rnd = Math.random) {
  const all = pool()
  if (!all.length) { S.cur = ''; save(); return null }
  const last = S.cur && BY_ID[S.cur] ? BY_ID[S.cur].k : ''
  const diff = all.filter((c) => c.k !== last)
  const list = diff.length ? diff : all
  const c = list[Math.min(list.length - 1, Math.floor(rnd() * list.length))]
  const rk = soloAct().key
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
  return c
}
// 换一幕：先看到这一幕的画，再翻第一张
export function soloGo(i) {
  if (!(i >= 0 && i < ACTS.length)) return
  S.r = i; S.cur = ''
  save()
}
// 这一幕从头再来
export function soloAgain() { S.seen[soloAct().key] = []; S.cur = ''; save() }
