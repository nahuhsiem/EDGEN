// 破冰卡（0.24 起）：活动开始的时候，每个人在自己的手机上抽一张，念给身边还不熟的人，请 TA 回答。
// 三轮：新月（轻松一点）、上弦（近一点）、满月（深一点）。卡上的问题都是我们自己写的。
// 不问收入、感情婚恋、身体外貌、政治、宗教。
// 不记分，不排名，不记谁抽了什么、怎么答的：这台手机上只记「这一场已经抽过哪几张」，同一场不会抽到重复的。
// 内置的这副不联网也能玩；主理人可以自己写几张（跟着活动走，云端会先过内容安全检测），排在新月这一轮最前面。
// 这个文件不引用别的 store 文件。
import { reactive } from 'vue'

export const ROUNDS = [
  { key: 'n', name: '新月', note: '轻松一点', moon: { name: '新月', f: 0 } },
  { key: 'h', name: '上弦', note: '近一点', moon: { name: '上弦月', f: 0.25 } },
  { key: 'f', name: '满月', note: '深一点', moon: { name: '满月', f: 0.5 } },
]

const Q = {
  n: [
    '你今天从哪里过来，路上看到了什么？',
    '宁波哪条街，你愿意一个人慢慢走？',
    '最近吃到的哪一口，让你想再去一次？',
    '手机相册里最近一张照片，拍的是什么？',
    '最近反复在听的是哪首歌？',
    '如果今晚能学会一样手艺，你想学什么？',
    '你最喜欢宁波的哪个季节？',
    '小时候常去的一家店，现在还在吗？',
    '最近一次笑出声，是因为什么？',
    '朋友来宁波玩，你会先带 TA 去哪儿？',
    '有没有一样东西，你用了很多年还舍不得换？',
    '下雨天，你更想待在家里，还是出门走走？',
    '你是怎么知道今天这场活动的？',
    '如果给今天起个名字，你会叫它什么？',
    '你上一次认真看月亮，是在哪里？',
    '你家附近有没有一家常去的早饭摊？',
    '最近有什么事，让你觉得「还好今天出门了」？',
    '周末不出门的时候，你最常做什么？',
    '你有没有一道拿手菜，或者一件拿手的小事？',
    '今天来之前，你在忙什么？',
  ],
  h: [
    '最近学会的一件小事是什么？',
    '有没有一个地方，你去了很多次还想再去？',
    '最近在为什么事情花心思？',
    '有什么话题，一聊起来你就停不下来？',
    '小时候的你，想成为什么样的人？',
    '最近做的哪个决定，让你觉得做对了？',
    '身边有没有一个让你佩服的人？TA 哪里好？',
    '做什么事的时候，你会忘了时间？',
    '你收到过最用心的一份礼物是什么？',
    '如果有一整天什么都不用做，你会怎么过？',
    '最近养成了、或者改掉了什么习惯？',
    '有没有一本书或一部电影，改变过你看事情的方式？',
    '有没有一件事，你以前不喜欢，现在喜欢了？',
    '第一次一个人出远门，你去了哪里？',
    '你会怎么跟没去过的人介绍你长大的地方？',
    '最近一次被陌生人帮到，是什么时候？',
    '你有没有一个每天都会做的小仪式？',
    '一个人的时候，你最喜欢去哪里待着？',
    '如果可以在宁波开一家小店，你想开什么？',
    '最近有什么事，让你觉得自己又长大了一点？',
  ],
  f: [
    '有没有一句别人对你说过的话，你一直记得？',
    '一年后的你，希望多了什么，少了什么？',
    '最近一次觉得被理解，是什么时候？',
    '现在最想感谢的一个人是谁？为什么？',
    '有什么事，你希望自己早一点知道？',
    '你在什么时候，觉得最像自己？',
    '有没有一个道理，是你后来才慢慢明白的？',
    '最近你在慢慢放下的是什么？',
    '什么样的一天，对你来说算是好好过了？',
    '如果可以给十年前的自己留一句话，你会说什么？',
    '你最近一次鼓起勇气，是做了什么？',
    '你希望朋友们怎么形容你？',
    '有什么事，你一个人也会好好去做？',
    '和什么样的人待在一起，你会觉得很自在？',
    '你现在在等的一件事是什么？',
    '如果明天可以重新安排生活，你最先改哪一件？',
    '你最喜欢自己身上的哪一点？',
    '有没有一个瞬间，让你觉得「这样就很好」？',
    '如果今晚的月亮能替你带一句话给某个人，你想带什么？',
    '今天在这里，你最想记住什么？',
  ],
}
// 每张卡有固定的编号（改了字也不变），手机上记「抽过哪几张」用编号
export const CARDS = {}
Object.keys(Q).forEach((k) => { CARDS[k] = Q[k].map((q, i) => ({ id: k + String(i + 1).padStart(2, '0'), q })) })

export const OWN_MAX = 6
export const OWN_LEN = 40

// 一场活动的破冰卡设置。没设置过的（0.24 以前的活动）：放一副，三轮都玩，没有自己写的
export function iceOf(ev) {
  const i = (ev && ev.ice) || {}
  const own = (Array.isArray(i.own) ? i.own : []).map((s) => Array.from(String(s == null ? '' : s).trim()).slice(0, OWN_LEN).join('')).filter(Boolean)
  return { on: i.on !== false, deep: [1, 2, 3].includes(i.deep) ? i.deep : 3, own: own.filter((s, k) => own.indexOf(s) === k).slice(0, OWN_MAX) }
}
// 存在活动上、发到云上的样子（干净的一份，不和页面上的表单共用）
export function iceData(ev) { const i = iceOf(ev); return { on: i.on, deep: i.deep, own: [...i.own] } }
export const iceRounds = (ice) => ROUNDS.slice(0, ice.deep)

// 一轮的全部卡：主理人写的放在新月这一轮最前面
export function deckOf(ice, rk) {
  const own = rk === 'n' ? ice.own.map((q) => ({ id: 'o:' + q, q, own: true })) : []
  return [...own, ...(CARDS[rk] || [])]
}

// ---------- 这台手机上记的：每一场抽到第几轮、哪几张抽过了、现在翻开的是哪张 ----------
const IKEY = 'edgen-ice'
const KEEP = 30 // 只留最近的这么多场
function load() {
  try {
    const raw = uni.getStorageSync(IKEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object' && !Array.isArray(o)) return o
  } catch (e) {}
  return {}
}
export const I = reactive(load())
let saveT = null
function save() {
  if (saveT) clearTimeout(saveT)
  saveT = setTimeout(() => {
    saveT = null
    try {
      Object.keys(I).sort((a, b) => (I[b].at || 0) - (I[a].at || 0)).slice(KEEP).forEach((k) => delete I[k])
      uni.setStorageSync(IKEY, JSON.stringify(I))
    } catch (e) {}
  }, 200)
}
export function iceSlot(key) {
  if (!I[key] || typeof I[key] !== 'object') I[key] = { r: 0, seen: {}, cur: {}, at: 0 }
  const s = I[key]
  if (!s.seen || typeof s.seen !== 'object') s.seen = {}
  if (!s.cur || typeof s.cur !== 'object') s.cur = {}
  return s
}
const touch = (s) => { s.at = Date.now(); save() }
export function setRound(key, r) { const s = iceSlot(key); s.r = r; touch(s) }
// 现在在第几轮（只读，不新建记录）
export const roundOf = (key) => (I[key] && Number(I[key].r)) || 0
// 现在翻开的那张（没有 = 还没抽，或者这一轮抽完了）
export function curCard(key, ice, rk) {
  const s = I[key]
  const id = s && s.cur ? s.cur[rk] : ''
  return id ? deckOf(ice, rk).find((c) => c.id === id) || null : null
}
// 这一轮还有几张没抽（只用来判断抽完没有，页面上不显示数字）
export function leftIn(key, ice, rk) {
  const s = I[key]
  const seen = new Set((s && s.seen && s.seen[rk]) || [])
  return deckOf(ice, rk).filter((c) => !seen.has(c.id)).length
}
// 抽一张没抽过的。主理人写的先抽到；都抽过了返回 null
export function drawCard(key, ice, rk, rnd = Math.random) {
  const s = iceSlot(key)
  const seen = new Set(s.seen[rk] || [])
  const left = deckOf(ice, rk).filter((c) => !seen.has(c.id))
  const own = left.filter((c) => c.own)
  const pool = own.length ? own : left
  if (!pool.length) { s.cur[rk] = ''; touch(s); return null }
  const c = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]
  s.seen[rk] = [...(s.seen[rk] || []), c.id]
  s.cur[rk] = c.id
  touch(s)
  return c
}
// 这一轮从头再抽一遍
export function restartRound(key, rk) { const s = iceSlot(key); s.seen[rk] = []; s.cur[rk] = ''; touch(s) }
export function forgetIce(key) { if (I[key]) { delete I[key]; save() } }

// ---------- 单独开一局（0.24.1 起）：不用空间、不用活动、不用报名 ----------
// 一局 = 一个随机编号 + 一个可以不写的名字，两样都在转发出去的卡片路径里，云上什么都不存。
// 每台手机自己抽、自己记抽过哪几张（和活动里的破冰卡一样）；只有一台手机，就传着抽。
export const GAME_LEN = 16
// 编号只留字母和数字
const gameId = (g) => String(g == null ? '' : g).replace(/[^0-9a-z]/gi, '').slice(0, 16)
// 看不见的控制字符换成空格（用码位判断，不在源码里写这些字符）
const hidden = (c) => { const n = c.codePointAt(0); return n < 32 || (n >= 127 && n < 160) || n === 8232 || n === 8233 }
// 名字：微信里 onLoad 拿到的参数没有解码，网页版里已经解码过了，两种都接得住
export function gameName(t) {
  let s = String(t == null ? '' : t)
  if (/%[0-9a-f]{2}/i.test(s)) { try { s = decodeURIComponent(s) } catch (e) {} }
  s = Array.from(s).map((c) => (hidden(c) ? ' ' : c)).join('').replace(/\s+/g, ' ').trim()
  return Array.from(s).slice(0, GAME_LEN).join('')
}
const newGameId = () => Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 6)
// 转发出去、别人点开的路径
export const gamePath = (g, name) => '/pages/ice/index?g=' + gameId(g) + (name ? '&t=' + encodeURIComponent(name) : '')
// 一局长得像一场活动：破冰卡页面照常用（三轮都玩，没有自己写的卡）。host = 这一局是在这台手机上开的
export function gameOf(g, t) {
  g = gameId(g)
  if (!g) return null
  const name = gameName(t)
  const s = I['g.' + g]
  return { ev: { id: 'g-' + g, title: name, ice: { on: true } }, key: 'g.' + g, g, name, game: true, host: !!(s && s.mine) }
}
// 在这台手机上开一局
export function startGame(name) {
  const g = newGameId()
  const s = iceSlot('g.' + g)
  s.mine = 1
  s.t = gameName(name)
  touch(s)
  return { g, name: s.t, path: gamePath(g, s.t) }
}
// 点过「发给朋友一起抽」
export function markSent(key) { const s = iceSlot(key); s.sent = 1; touch(s) }
export const wasSent = (key) => !!(I[key] && I[key].sent)
// 这台手机上最近开的一局（半天以内抽过或开过的）：「回到刚才那一局」（同一毫秒的，后开的算）
export function lastGame(now = Date.now()) {
  let best = null
  Object.keys(I).forEach((k) => {
    const s = I[k]
    if (k.slice(0, 2) !== 'g.' || !s || !s.mine || now - (s.at || 0) > 12 * 3600 * 1000) return
    if (!best || (s.at || 0) >= best.at) best = { g: k.slice(2), name: s.t || '', at: s.at || 0 }
  })
  return best
}
