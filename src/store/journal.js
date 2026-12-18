// 我的记录（0.31）：玩过的每一局、翻到的每一张卡、我自己写的选的，都记在这台手机上，下次打开看得到。
// 只存在这台手机上，不发到云上：删掉小程序、换一台手机就没有了。最多留最近的三十局，每一局最多八十张卡。
// 记什么：这一局叫什么、哪些人在；每一张卡问了什么、轮到谁；我自己写的、选的；收尾时写给我的话和词（那本来就是给我的），还有我写给别人的。
// 不记什么：别人在卡上写的话、别人选了什么（匿名写的更不记）。
import { reactive } from 'vue'
import { BY_ID, KINDS, PALETTE, kOf, poles, wordOf, cardOf } from './deck'

const KEY = 'wrmths-journal'
const MAX_GAMES = 30, MAX_CARDS = 80, MAX_WHO = 16
const RK = ['n', 'h', 'f']
const str = (x, n) => Array.from(String(x == null ? '' : x)).slice(0, n).join('')

function load() {
  try {
    const raw = uni.getStorageSync(KEY)
    const a = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (Array.isArray(a)) {
      return a.filter((g) => g && typeof g === 'object' && typeof g.k === 'string' && Array.isArray(g.cards)).slice(0, MAX_GAMES).map((g) => ({
        k: g.k, m: g.m === 's' ? 's' : 'r', at: Number(g.at) || 0, up: Number(g.up) || 0, t: str(g.t, 40), she: g.she === 0 ? 0 : 1, me: str(g.me, 24),
        who: (Array.isArray(g.who) ? g.who : []).filter((x) => x && typeof x.n === 'string').slice(0, MAX_WHO).map((x) => ({ n: str(x.n, 24), c: Number(x.c) || 0 })),
        cards: g.cards.filter((c) => c && typeof c.id === 'string' && typeof c.q === 'string').slice(-MAX_CARDS),
        got: Array.isArray(g.got) ? g.got : [], gave: Array.isArray(g.gave) ? g.gave : [], mc: Number(g.mc) || 0,
      }))
    }
  } catch (e) {}
  return []
}
export const J = reactive({ list: load() })
let saved = ''
function save() {
  let s = ''
  try { s = JSON.stringify(J.list) } catch (e) { return }
  if (s === saved) return
  saved = s
  try { uni.setStorageSync(KEY, s) } catch (e) {
    // 手机上放不下了：只留最近的十局再试一次
    try { J.list.splice(10); saved = JSON.stringify(J.list); uni.setStorageSync(KEY, saved) } catch (e2) {}
  }
}
function gameOf(k, m, now) {
  let g = J.list.find((x) => x.k === k)
  if (g) return g
  J.list.unshift({ k, m, at: now, up: now, t: '', she: 1, me: '', mc: 0, who: [], cards: [], got: [], gave: [] })
  if (J.list.length > MAX_GAMES) J.list.splice(MAX_GAMES)
  return J.list[0]
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const sayKind = (k) => !KINDS[k] || KINDS[k].mode === 'say'

// 这张卡上，我自己做了什么（写的、选的）。还没做就是空的
function mineOf(v, c, k, nm) {
  const mode = c.mode
  if (mode === 'say') return ''
  if (mode === 'wall' || mode === 'write') return v.w && v.w.mine ? { t: str(v.w.mine, 120) } : ''
  if (mode === 'metoo') return (v.me2 || []).includes(v.me) ? { also: 1 } : ''
  if (mode === 'line') {
    const i = v.p ? v.p.mine : undefined
    if (!(i >= 1 && i <= 5)) return ''
    if (k === 'hue') return { hue: i }
    return { pos: i }
  }
  if (mode === 'vote') {
    const out = {}
    if (v.p && typeof v.p.mine === 'string' && nm(v.p.mine)) out.pick = nm(v.p.mine)
    // 揭晓以后：几个人选了我
    if (v.p && v.p.st === 'show' && v.p.pos) out.got = Object.keys(v.p.pos).filter((m) => v.p.pos[m] === v.me).length
    return out.pick || out.got ? out : ''
  }
  if (mode === 'truths') {
    const t = v.tr
    if (!t) return ''
    // 轮到我写：三件事和哪件是愿望。别人写的：只记我猜了哪一件、猜中没有（她写的三件事不记）
    if (c.a === v.me) return t.s && t.s.length === 3 ? { three: t.s.map((x) => str(x, 60)), wish: Number.isInteger(t.w) ? t.w : -1 } : ''
    if (t.mine === undefined) return ''
    return t.st === 'show' ? { guess: 1, right: t.mine === t.w ? 1 : 0 } : { guess: 1 }
  }
  if (mode === 'duet') {
    const g = (c.pairs || []).find((p) => p.includes(v.me))
    const names = g ? g.filter((m) => m !== v.me).map(nm).filter(Boolean) : []
    return names.length ? { duo: names } : ''
  }
  return ''
}

// 多人的一局：云上的房间每变一次，页面把手上那一份（v）递过来
export function noteRoom(v, now = Date.now()) {
  try {
    if (!v || !v.id || !Array.isArray(v.mem) || v.out || v.ph === 'lobby') return
    const nm = (m) => { const x = v.mem.find((y) => y.m === m); return x ? str(x.n || '朋友', 24) : '' }
    const g = gameOf('r' + v.id, 'r', now)
    const host = v.mem.find((x) => x.h === 1) || v.mem.find((x) => x.h) // 0.32：h = 1 开局的人，2 合办
    g.t = str(v.t || ((host && host.n) || '朋友') + ' 的局', 40)
    g.she = v.she ? 1 : 0
    g.me = nm(v.me)
    const meX = v.mem.find((y) => y.m === v.me)
    g.mc = meX ? meX.c || 0 : 0
    v.mem.forEach((x) => {
      if (x.m === v.me || x.out || !x.n) return
      const n = str(x.n, 24), old = g.who.find((w) => w.n === n)
      if (old) { if (old.c !== (x.c || 0)) old.c = x.c || 0 } else if (g.who.length < MAX_WHO) g.who.push({ n, c: x.c || 0 })
    })
    const c = v.ph === 'play' ? v.card : null
    if (c && c.id) {
      const rk = RK[v.rd || 0] || 'n', k = kOf(c), d = cardOf(c) || c
      const p = v.pp && Number.isInteger(v.pp[rk]) ? v.pp[rk] : -1
      let e = g.cards.find((x) => x.n === v.n && x.id === c.id)
      if (!e) {
        // 「不想答，换一张」：这一幕没往前走（p 没变），上一张没人答，记录里也换掉
        const last = g.cards[g.cards.length - 1]
        if (last && p >= 0 && last.rk === rk && last.p === p && sayKind(last.kd) && sayKind(k)) g.cards.pop()
        g.cards.push({ n: v.n, p, rk, id: c.id, kd: k, q: str(d.q || c.q, 120), x: str(d.x || c.x || '', 40), b: nm(c.b), a: nm(c.a), me: c.a === v.me ? 1 : 0, mine: '' })
        if (g.cards.length > MAX_CARDS) g.cards.splice(0, g.cards.length - MAX_CARDS)
        e = g.cards[g.cards.length - 1]
      }
      const mine = mineOf(v, c, k, nm)
      // 「我也是」可以点了再取消；别的做过就留着（卡换走以后云上不再说我写了什么，记着的不要被空的盖掉）
      if ((mine || c.mode === 'metoo') && !same(mine, e.mine)) e.mine = mine
    }
    if (v.ph === 'end' && v.end) {
      const end = v.end
      const gave = (end.to || []).map((m) => ({ to: nm(m), t: str((end.mine || {})[m] || '', 120), w: ((end.words || {})[m] || []).map(wordOf).filter(Boolean) })).filter((x) => x.to && x.t)
      if (gave.length && !same(gave, g.gave)) g.gave = gave
      if (end.st === 'show' && Array.isArray(end.got)) {
        const got = end.got.map((x) => ({ f: nm(x.f) || '朋友', t: str(x.t, 120), w: (x.w || []).map(wordOf).filter(Boolean), eye: x.eye ? 1 : 0 }))
        if (!same(got, g.got)) g.got = got
      }
    }
    g.up = now
    save()
  } catch (e) {}
}

// 一台手机传着玩的一局：key 是开始的时间；每翻一张记一张。swap = 「不想答，换一张」（把上一张换掉）
export function noteSolo(S, card, o = {}, now = Date.now()) {
  try {
    if (!S || !S.on || !card || !card.id) return
    const g = gameOf('s' + (S.born || 0), 's', now)
    const names = Array.isArray(S.names) ? S.names : []
    g.t = '一台手机'
    g.she = S.she ? 1 : 0
    g.who = names.slice(0, MAX_WHO).map((n, i) => ({ n: str(n, 24), c: i % 8 }))
    if (o.swap && g.cards.length) g.cards.pop()
    g.cards.push({ n: g.cards.length ? g.cards[g.cards.length - 1].n + 1 : 1, p: -1, rk: RK[S.r] || 'n', id: card.id, kd: card.k, q: str(card.q, 120), x: '', b: str(o.b || '', 24), a: str(o.a || '', 24), me: 0, mine: '' })
    if (g.cards.length > MAX_CARDS) g.cards.splice(0, g.cards.length - MAX_CARDS)
    g.up = now
    save()
  } catch (e) {}
}

export function dropGame(k) {
  const i = J.list.findIndex((x) => x.k === k)
  if (i >= 0) { J.list.splice(i, 1); save() }
}
export const gameByKey = (k) => J.list.find((x) => x.k === k) || null

// 「我」在这张卡上做了什么，写成一句话（给记录那一页看）。返回 { lab, t, hue }：lab 是前面的小字，t 是内容
const POS = ['', '最靠近', '偏向', '', '偏向', '最靠近']
export function mineText(e, she) {
  const m = e && e.mine
  const ta = she === false ? 'TA' : '她'
  if (!m || typeof m !== 'object') return null
  if (m.t) return { lab: e.kd === 'write' ? '我写的（不显示名字）' : '我写的', t: m.t }
  if (m.also) return { lab: '', t: '我也是' }
  if (m.hue) { const p = PALETTE[m.hue - 1]; return p ? { lab: '我选的颜色', t: p.zh, hue: m.hue } : null }
  if (m.pos) {
    const pl = poles({ id: e.id, x: e.x })
    if (m.pos === 3) return { lab: '我站在', t: '正中间' }
    const side = m.pos < 3 ? pl.a : pl.b
    return side ? { lab: '我站在', t: POS[m.pos] + '「' + side + '」' } : { lab: '我站在', t: '第 ' + m.pos + ' 格' }
  }
  if (m.pick || m.got) {
    const parts = []
    if (m.pick) parts.push('我选了 ' + m.pick)
    if (m.got) parts.push(m.got + ' 个人选了我')
    return { lab: '', t: parts.join(' · ') }
  }
  if (m.three) return { lab: '我写的三件事', t: m.three.map((s, i) => s + (i === m.wish ? '（愿望）' : '')).join(' / ') }
  if (m.guess) return { lab: '', t: m.right === 1 ? '我猜中了' + ta + '的愿望' : m.right === 0 ? '这一次我没猜中' : '我猜了一件' }
  if (m.duo) return { lab: '这一张，我和', t: m.duo.join('、') }
  return null
}
// 这张卡还在不在这副牌里（别的版本的卡，照记下来的字显示）
export const known = (id) => !!BY_ID[id]
