// 破冰卡（0.24 起，0.25 重写）：一局里大家轮流抽卡，念出来，照着做。
// 怎么排的（社会心理学）：
// - 一层层加深、两个人都说（Aron 等 1997 年「快速亲近」实验：分享一步步加深、彼此回应，陌生人 45 分钟就会亲近很多）。
//   所以三轮：初见（笑一笑，猜一猜）→ 熟络（多说一点自己）→ 交心（说点心里话）；「说说我」的卡都提醒问回去。
// - 被看见：「猜猜她」让人笑，也让被猜的人觉得被注意到。
// - 一起笑、找共同点，最快拉近距离：「一起来」。
// - 人们总是低估一句具体的夸奖能让对方多开心（Zhao & Epley 2021）：每一轮都有「送给她」。
// - 结尾要暖（峰终定律）：交心这一轮最后多是谢谢和带走的话。
// 玩法参考了成熟的派对卡牌和派对游戏（分轮加深、几类卡、一台手机写名字轮流点名、不想答就喝一口换一张），问题、名字、画面都是我们自己的。
// 不问收入、感情婚恋、身体外貌、政治、宗教。不记分，不排名，不记谁怎么答的：手机上只记「这一局抽过哪几张」，同一局不会重复。
// 内置的这副不联网也能玩；主理人可以自己写几张（跟着活动走，云端会先过内容安全检测），排在第一轮最前面。
// 这个文件不引用别的 store 文件。
import { reactive } from 'vue'

// 轮的 key（n / h / f）和「玩到第几轮」（deep 1–3）跟 0.24 一样，旧的活动、云上的设置都不用改
export const ROUNDS = [
  { key: 'n', name: '初见', note: '笑一笑，猜一猜', c: '#c9767c', bg: '#fcefeb', art: '/static/ice/r-n.jpg', by: 'Agnes Pelton' },
  { key: 'h', name: '熟络', note: '多说一点自己', c: '#c77a52', bg: '#fcebe0', art: '/static/ice/r-h.jpg', by: 'Agnes Pelton' },
  { key: 'f', name: '交心', note: '说点心里话', c: '#93496b', bg: '#f3e2e9', art: '/static/ice/r-f.jpg', by: 'Agnes Pelton' },
]
// 五类卡，一类一种颜色。{ta} 是「她」或「TA」
// 卡面的画（0.25.0 起）：Mei 的 FOUNDHER 文件夹里女性画家的画（by = 画家），r-*/k-* 是裁好的 640 宽 jpg；k-own 是自己画的花。
// Georgia O'Keeffe 的画在中国到 2036 年底还有版权：体验版私下玩可以，正式上线前要授权或换掉（k-guess，可能还有 k-me、k-gift）。
// Agnes Pelton（1961 年去世）、Hilma af Klint（1944）在中国已过版权期。
export const KINDS = {
  guess: { name: '猜猜{ta}', c: '#c4707a', bg: '#fbece9', art: '/static/ice/k-guess.jpg', by: "Georgia O'Keeffe", hint: '猜完，请{b}揭晓。' },
  me: { name: '说说我', c: '#c27c4c', bg: '#fcefe4', art: '/static/ice/k-me.jpg', hint: '说完，问问{b}：你呢？' },
  all: { name: '一起来', c: '#7d6cad', bg: '#f1edf8', art: '/static/ice/k-all.jpg', by: 'Hilma af Klint', hint: '' },
  heart: { name: '心里话', c: '#8e4466', bg: '#f6e8ee', art: '/static/ice/k-heart.jpg', by: 'Agnes Pelton', hint: '慢慢说。大家只听，不评价。' },
  gift: { name: '送给{ta}', c: '#5f8262', bg: '#eef4eb', art: '/static/ice/k-gift.jpg', hint: '看着{ta}说。' },
  own: { name: '主理人写的', c: '#8a6a55', bg: '#f6f0ea', art: '/static/ice/k-own.jpg', hint: '' },
  // 0.26 多人房间：大家一起的两类（画是自己画的花，scripts/ice-art.cjs）
  write: { name: '匿名写', c: '#5d8b8c', bg: '#e9f2f1', art: '/static/ice/k-write.jpg', hint: '写一句交上去，不显示名字。大家都写好了，一起猜是谁写的。' },
  metoo: { name: '我也是', c: '#a8823a', bg: '#f8f0de', art: '/static/ice/k-metoo.jpg', hint: '是的话，点「我也是」。' },
}
// {b}：被点到的另一个人（写了名字就是名字，没写就是「右手边的她」）
const Q = {
  n: [
    ['guess', '猜猜{b}小时候是哪种小孩：班长、捣蛋鬼，还是安静看书的那个？'],
    ['guess', '猜猜{b}手机相册里，最多的是哪一类照片？'],
    ['guess', '猜猜{b}一个人在家时，最常做的事是什么？'],
    ['guess', '猜猜{b}今天出门前，犹豫最久的是哪一件？'],
    ['guess', '猜猜{b}最拿手的一道菜是什么？'],
    ['guess', '猜猜{b}如果明天不用上班，第一件事做什么？'],
    ['guess', '猜猜{b}在朋友里，是负责组局的，还是负责笑的？'],
    ['me', '说一件你最近偷偷开心了很久的小事。'],
    ['me', '你最近一次笑到停不下来，是因为什么？'],
    ['me', '你包里一定会带、别人想不到的东西是什么？拿出来看看。'],
    ['me', '你身上哪个小习惯，是从妈妈或外婆那里来的？'],
    ['me', '今年你送给自己最开心的一样东西是什么？'],
    ['me', '你的手机屏保（或头像）背后有什么故事？'],
    ['all', '数到三，一起指向最可能说走就走去旅行的人。被指最多的讲讲上一次。'],
    ['all', '数到三，一起指向最可能多点一份甜品的人。请{ta}推荐一家。'],
    ['all', '从拿手机的人开始，每人用一个词形容今天的自己。'],
    ['all', '每人轮流说一件「我从来没有……」，做过的人举一下杯。'],
    ['all', '一分钟内，大家找出所有人都有的一个共同点。'],
    ['gift', '认真夸一夸{b}今天身上的一个细节，要具体。'],
    ['gift', '对{b}说一句：「今天认识你，我觉得……」'],
  ],
  h: [
    ['me', '说一个你这两年改变了想法的事。'],
    ['me', '你在做什么的时候，会完全忘了时间？'],
    ['me', '最近你在悄悄努力的一件事是什么？'],
    ['me', '说一个你很喜欢、但身边人不太懂的小爱好。'],
    ['me', '有没有一句别人对你说的话，你一直记到现在？'],
    ['me', '你理想中的一个周末，从早到晚怎么过？越具体越好。'],
    ['me', '什么样的女生，会让你一见面就想和她做朋友？'],
    ['me', '你最近一次为自己骄傲，是什么时候？'],
    ['guess', '猜猜{b}最欣赏的一位女性是谁，再请{ta}说说为什么。'],
    ['guess', '猜猜十年前的{b}，会怎么看现在的{ta}？'],
    ['guess', '猜猜{b}最近一次哭，是因为感动、委屈，还是看剧？'],
    ['guess', '猜猜{b}最想重新过一遍的是哪一年？'],
    ['guess', '猜猜{b}心情不好的时候，会去哪里待着？'],
    ['all', '数到三，一起指向最会照顾别人的人。大家各说一句为什么。'],
    ['all', '每人说一样最近让自己变好一点的东西：一本书、一个习惯都行。'],
    ['all', '和{b}一起，一分钟内找出你们俩的三个共同点，越意外越好。'],
    ['all', '数到三，一起指向最可能突然去学一门手艺的人。{ta}想学什么？'],
    ['gift', '说说{b}身上，你想学的一点。'],
    ['gift', '告诉{b}：{ta}今晚说的哪句话，你记住了。'],
    ['gift', '认真夸一夸{b}，要具体，不能只说「好看」。'],
  ],
  f: [
    ['heart', '有哪件事，你很希望身边的人多理解你一点？'],
    ['heart', '说一个你曾经很怕、后来慢慢放下的东西。'],
    ['heart', '如果能回到十八岁，你最想对那时的自己说什么？'],
    ['heart', '什么时候，你觉得自己被好好地爱着？'],
    ['heart', '有没有一个决定，当时很难，现在很庆幸自己做了？'],
    ['heart', '你最近一次觉得孤单是什么时候？后来是什么让你好一点？'],
    ['heart', '你希望十年后的朋友们，怎么形容你？'],
    ['heart', '说一段你和妈妈（或一位长辈）之间，想一直记住的时刻。'],
    ['heart', '你身上有哪一点，是花了很久才学会喜欢的？'],
    ['heart', '最近有什么事，你一直放在心里，还没跟人说？'],
    ['heart', '你觉得自己最温柔的时候，是在做什么？'],
    ['heart', '如果可以送自己一句话挂在床头，会是哪句？'],
    ['gift', '对{b}说：你给我的第一印象是……，今晚之后我觉得你……'],
    ['gift', '告诉{b}，{ta}身上哪一点让你觉得很安心。'],
    ['gift', '说一句今晚你听到、会记很久的话，是谁说的？'],
    ['gift', '对{b}说一句，你希望十八岁的{ta}能听到的话。'],
    ['gift', '想一想{b}今晚的样子，送{ta}一个词。'],
    ['all', '大家轮流说一句：今晚，我最想带走的是……'],
    ['all', '每人说一件今晚以后，想和这里某个人一起做的事。'],
    ['all', '一起举杯，每人对左手边的人说声谢谢，再说为什么。'],
  ],
}
// 每张卡有固定的编号（改了字也不变），手机上记「抽过哪几张」用编号
export const CARDS = {}
Object.keys(Q).forEach((k) => { CARDS[k] = Q[k].map(([kind, q], i) => ({ id: k + String(i + 1).padStart(2, '0'), q, k: kind })) })

// ---------- 多人房间（0.26 起）：每人用自己的手机，多两类大家一起玩的卡 ----------
// 匿名写：每人在自己手机上写一句交上去；大家都写好了一起翻开，猜是谁写的，再揭晓（派对游戏里「人人一台手机作答」的玩法）。
//   被猜、被认出来，就是「被看见」；猜错了大家一起笑。只写好猜又安全的事。
// 我也是：卡上一句话，是的人点「我也是」，大家当场看到彼此的共同点（相似和共同点让人亲近）。越往后越走心。
// 编号：轮的字母 + w（匿名写）或 m（我也是）+ 两位数，比如 nw01、fm03
const W = {
  n: [
    '你包里此刻最意外的一样东西是什么？',
    '你手机相册里最近的一张照片，拍的是什么？',
    '小时候的你，最想长大以后做什么？',
    '你最近一次自己下厨，做的是什么？',
    '如果明天突然放假一整天，你第一件事做什么？',
    '你最常点的一杯饮品是什么？',
    '你有一个什么样的奇怪小习惯？',
    '你最近单曲循环的一首歌是什么？',
  ],
  h: [
    '你最近一次被陌生人温暖到，是因为什么？',
    '今年你学会的一件小事是什么？',
    '一天里，什么事情会让你突然很开心？',
    '你理想中一个人的周日早晨，是什么样子？',
    '别人常常误会你的一点是什么？',
    '你最想重新过一遍的是哪一天？',
  ],
  f: [
    '你最近一次对自己说「辛苦了」，是因为什么？',
    '有一句话，你很想对过去的自己说，是什么？',
    '你最近在慢慢学着放下的，是什么？',
    '什么时候，你觉得自己最像自己？',
  ],
}
const M = {
  n: [
    '我会把喜欢的歌单曲循环到听腻。',
    '我今天出门前，至少换过一次衣服。',
    '我有一个坚持了很多年的小习惯。',
    '我手机里存着很多舍不得删的截图。',
    '我会给家里的植物或者玩偶起名字。',
    '我一个人去看过电影。',
    '吃火锅时，我一定要点一样别人不太懂的东西。',
    '走在路上，我会忍不住看别人家的猫和狗。',
  ],
  h: [
    '我一个人旅行过。',
    '我最近开始学一样新东西。',
    '我有一位认识十年以上的朋友。',
    '我为自己做过一个别人不太理解的决定。',
    '我很容易被小事感动到哭。',
    '在朋友里，我常常是听别人说话的那个。',
  ],
  f: [
    '我有时候会觉得，自己还不够好。',
    '我曾经很想听到有人对我说：「你已经做得很好了」。',
    '最近有一件事，我还没跟任何人说。',
    '今晚，我比来之前放松了一点。',
  ],
}
export const GROUP_CARDS = {}
Object.keys(W).forEach((k) => {
  GROUP_CARDS[k] = [
    ...W[k].map((q, i) => ({ id: k + 'w' + String(i + 1).padStart(2, '0'), q, k: 'write' })),
    ...M[k].map((q, i) => ({ id: k + 'm' + String(i + 1).padStart(2, '0'), q, k: 'metoo' })),
  ]
})
// 房间里一轮的全部卡（轮到谁说的那几类 + 大家一起的两类）
export const roomDeck = (rk) => [...(CARDS[rk] || []), ...(GROUP_CARDS[rk] || [])]
export const isGroup = (c) => !!c && (c.k === 'write' || c.k === 'metoo')
// 房间里抽下一张（抽卡的那台手机来定，云上记下来，大家看到的是同一张）：
// 每三张里一张是大家一起的（第一张就是，开场先让每个人都动起来），匿名写和我也是轮流来；
// 抽过的不再抽；这一类抽完了就抽另一类；都抽完了返回 null。
// o.say = 「不想答，换一张」：还是她来说，给她换一张轮到谁说的卡（这一类没有了才给大家一起的）
export function pickRoomCard(rk, used, rnd = Math.random, o = {}) {
  const seen = new Set(Array.isArray(used) ? used : [])
  const left = (list) => list.filter((c) => !seen.has(c.id))
  const say = left(CARDS[rk] || [])
  const wr = left((GROUP_CARDS[rk] || []).filter((c) => c.k === 'write'))
  const mt = left((GROUP_CARDS[rk] || []).filter((c) => c.k === 'metoo'))
  const n = seen.size
  const groups = [...seen].filter((id) => /^[nhf][wm]/.test(id)).length
  let pool
  if (o && o.say && say.length) pool = say
  else if (n % 3 === 0) {
    pool = groups % 2 === 0 ? (wr.length ? wr : mt) : (mt.length ? mt : wr)
    if (!pool.length) pool = say
  } else pool = say.length ? say : wr.length ? wr : mt
  if (!pool.length) return null
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]
}
// 房间里的卡上字：大家都有手机，「拿手机的人」改成「轮到的人」
export const roomText = (s, o = {}) => cardText(String(s == null ? '' : s).replace(/拿手机的人/g, '轮到的人'), o)

// 卡上的字：{b} 换成被点到的人，{ta} 换成「她」或「TA」
export function cardText(s, o = {}) {
  const ta = o.she === false ? 'TA' : '她'
  const b = o.b || ('右手边的' + (o.she === false ? '人' : '她'))
  return String(s == null ? '' : s).replace(/\{b\}/g, b).replace(/\{ta\}/g, ta)
}
export const kindOf = (c) => KINDS[(c && (c.own ? 'own' : c.k)) || 'own'] || KINDS.own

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

// 一轮的全部卡：主理人写的放在第一轮最前面
export function deckOf(ice, rk) {
  const own = rk === 'n' ? ice.own.map((q) => ({ id: 'o:' + q, q, own: true, k: 'own' })) : []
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
// 在这台手机上开一局。o.names：今晚在场的人（可以不写）；o.she：都是女生，卡上写「她」（默认是）
export function startGame(name, o = {}) {
  const g = newGameId()
  const s = iceSlot('g.' + g)
  s.mine = 1
  s.t = gameName(name)
  s.names = parseNames(o.names)
  s.turn = 0
  s.pair = null
  s.she = o.she === false ? 0 : 1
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

// 微信认证以前，小程序不能转发（微信会提示「小程序没有完成认证，无法分享」）：转发的按钮先收起来，认证以后改成 true
export const SHARE_ON = false

// ---------- 在场的人（0.25 起，一台手机传着抽）----------
// 写了名字：卡上写「轮到谁」，{b} 换成另一个人；「下一位」按顺序轮，「换一张」不换人。名字只存在这台手机上。
export const NAMES_MAX = 12
export const NAME_LEN = 8
export function parseNames(t) {
  const out = []
  String(Array.isArray(t) ? t.join(' ') : t == null ? '' : t).split(/[\s,，、;；/]+/).forEach((x) => {
    x = Array.from(x).filter((c) => !hidden(c)).slice(0, NAME_LEN).join('')
    if (x && !out.includes(x) && out.length < NAMES_MAX) out.push(x)
  })
  return out
}
export function setNames(key, t) { const s = iceSlot(key); s.names = parseNames(t); s.turn = 0; s.pair = null; touch(s) }
export const namesOf = (key) => (I[key] && Array.isArray(I[key].names) ? I[key].names : [])
// 现在轮到第几个人（没写名字 = -1）
export function turnOf(key) {
  const n = namesOf(key).length
  return n ? (((Number(I[key].turn) || 0) % n) + n) % n : -1
}
// 这一张点到的另一个人（写了两个以上名字才有）
export function pairOf(key) {
  const s = I[key], n = namesOf(key)
  const b = s && s.pair ? s.pair.b : -1
  return typeof b === 'number' && b >= 0 && b < n.length && b !== turnOf(key) ? n[b] : ''
}
// 翻开一张新卡时点一个人；next = 先轮到下一位
export function dealTurn(key, next, rnd = Math.random) {
  const n = namesOf(key).length
  if (!n) return
  const s = iceSlot(key)
  if (next) s.turn = ((Number(s.turn) || 0) + 1) % n
  const a = turnOf(key)
  let b = -1
  if (n > 1) { b = Math.min(n - 2, Math.floor(rnd() * (n - 1))); if (b >= a) b++ }
  s.pair = { b }
  touch(s)
}
// 卡上写「她」还是「TA」：单独开的一局默认是「她」，活动里的破冰卡用「TA」
export const sheOf = (key) => !(I[key] && I[key].she === 0)
