// 这副牌的检查（改了卡、改了排法以后跑一次；测试也会跑）：node scripts/deck-check.mjs
//   SHOW=n|h|f|all 把那一幕每张卡断成的几行打出来看（EN=1 连英文），再打几种十张的排法。
// 查五件事：
// 1. 每张卡排成几行以后：没有一行超宽，最后一行不会只剩一两个字，字一个没少，最多四行（两两的卡最多三行）；英文每行也不超宽。
// 2. 一幕十张的排法（0.31，recipeOf）：几百个房间、各种人数都排一遍。第一张是大家一起的开场，第十张是收场；
//    人少的一桌四张轮到谁说、不会连着三张；七个人以上三张轮到谁说、不连着；0.35 起不出两两，也没有点名另一个人（{b}）的卡；人不够的玩法不出；同一种玩法不超过上限。
// 3. 照着排法真的抽（planDraw）：第一张是带 ^ 的卡，第十张是带 $ 的卡，中间不出收场的卡；「换一张」不往前走；
//    先出这台手机没见过的；一轮一轮抽下去能把牌抽完，一张不重复；不是全女生的局不出带 * 的卡。
// 4. 一台手机传着玩（planSolo）：第一张开场、第十张收场，一路抽完不重复。
// 5. 0.30 的老排法（classic，只有测试在用）还是原样：按节奏表一路抽到底。
import * as d from '../src/store/deck.js'
import { cardLines, enLines, BIG, SMALL } from '../src/store/type.js'

const fails = []
const ok = (c, msg) => { if (!c) fails.push(msg) }
const show = process.env.SHOW
const o = { b: process.env.B === undefined ? '小林' : process.env.B, she: true, a: 'Lena' }
const bare = (s) => String(s).replace(/[ \u00a0]/g, '')

// ---------- 1. 每张卡排出来的样子 ----------
let n = 0, worst = 0
for (const rk of ['n', 'h', 'f']) for (const c of d.DECK[rk]) {
  n++
  for (const who of [o, { ...o, b: '' }, { ...o, b: 'Alexandria-May', she: false }]) {
    const r = cardLines(c.id, c.q, who)
    const max = r.long ? SMALL : BIG
    const L = r.lines.map((l) => l.s.map((x) => (x.n ? '<' + x.t + '>' : x.t)).join(''))
    const joined = r.lines.map((l) => l.s.map((x) => x.t).join('')).join('')
    // 名字太长会截短，所以带长名字的那一遍不比字
    if (who.b !== 'Alexandria-May') ok(bare(joined) === bare(d.cardText(c.q, who)), c.id + ' 字变了：' + joined)
    ok(!r.lines.some((x) => x.w > max + 0.01), c.id + ' 有一行太宽：' + L.join(' / '))
    ok(!(r.lines.length > 1 && r.lines[r.lines.length - 1].w <= 2.01), c.id + ' 最后一行只剩一两个字：' + L.join(' / '))
    ok(r.lines.length <= 4, c.id + ' 超过四行：' + L.join(' / '))
    worst = Math.max(worst, r.lines.length)
    if (who === o) {
      const E = enLines(d.cardTextEn(c.e, who))
      ok(E.length >= 1 && E.length <= 4, c.id + ' 英文行数不对：' + E.join(' / '))
      // 两两的卡底下还要放一对人、钟和别的几对：四行的话，十个人的一桌在手机上一屏放不下，按钮会被挤出去
      if (c.mode === 'duet') ok(r.lines.length <= 3 && E.length <= 3, c.id + ' 两两的卡最多三行中文、三行英文：' + L.join(' / ') + ' | ' + E.join(' / '))
      if (show && (show === 'all' || c.id.startsWith(show))) console.log(c.id.padEnd(7), (r.long ? 's ' : 'B ') + L.join(' / ') + (process.env.EN ? '\n          ' + E.join(' / ') : ''))
    }
  }
  ok(/^[nhf][a-z]{2}\d{2}$/.test(c.id) && c.q && c.e, c.id + ' 编号或者中英文不全')
  ok(c.q.length <= 120, c.id + ' 太长（云上最多 120 个字）')
  if (c.mode === 'line') { const p = d.poles(c); ok(p.a && p.b && p.ae && p.be, c.id + ' 光谱缺两头') }
}
ok(new Set(Object.keys(d.BY_ID)).size === Object.keys(d.BY_ID).length, '有重复的编号')
// 0.35：围坐一桌，不点名另一个人，不两两
for (const rk of ['n', 'h', 'f']) for (const c of d.DECK[rk]) ok(!/\{b\}/.test(c.q + c.e) && c.k !== 'duet', c.id + ' 还在点名另一个人或者两两')
ok(new Set(Object.values(d.BY_ID).map((c) => c.q)).size === Object.keys(d.BY_ID).length, '有重复的题目')

// 可以重复的随机数
let seed = 7
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const RKS = ['n', 'h', 'f']
const NEED = { duet: 4, vote: 3, nod: 3, write: 3, truths: 3 }
const CAP = { metoo: 2 }
const LATE = { n: [], h: ['nod'], f: ['nod', 'pact'] }
const roomId = (i) => 'r' + (1000003 * (i + 1)).toString(36) + 'x' + i.toString(36)

// ---------- 2. 一幕十张的排法 ----------
let recipes = 0
const variety = {}
for (const rk of RKS) for (const people of [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16]) {
  const seen = new Set()
  for (let i = 0; i < 240; i++) for (const block of [0, 1, 2]) {
    const id = roomId(i), R = d.recipeOf(rk, block, people, id), tag = rk + ' ' + people + ' 人 ' + id + ' 第 ' + block + ' 轮：' + R.join(' ')
    recipes++
    ok(R.join() === d.recipeOf(rk, block, people, id).join(), '同一个房间排了两次不一样：' + tag)
    ok(R.length === d.ACT_LEN && R[9] === 'close', '不是十张，或者最后一张不是收场：' + tag)
    const group = R.slice(0, 9).filter((k) => k !== 'say')
    ok(!group.some((k) => NEED[k] > people), '排了人不够的玩法：' + tag)
    ok(!group.some((k) => !d.KINDS[k] || d.KINDS[k].mode === 'say'), '排了不认识的玩法：' + tag)
    if (block === 0) {
      ok(R[0] !== 'say' && d.DECK[rk].some((c) => c.k === R[0] && c.open), '开场不是大家一起的，或者这种玩法没有开场的卡：' + tag)
      seen.add(R.join())
    }
    if (people >= 3) {
      const count = {}
      group.forEach((k) => { count[k] = (count[k] || 0) + 1 })
      const big = people >= d.BIG_TABLE
      ok(!Object.keys(count).some((k) => count[k] > (k === 'duet' && big ? 2 : CAP[k] || 1)), '同一种玩法太多：' + tag)
      ok(!R.slice(0, 9).some((k, j) => j > 0 && k !== 'say' && k === R[j - 1]), '同一种玩法连着出：' + tag)
      const mid = R.slice(1, 9), says = mid.filter((k) => k === 'say').length, str = R.slice(0, 9).map((k) => (k === 'say' ? 's' : 'g')).join('')
      if (big) {
        ok(says === 3 && !str.includes('ss') && R[8] !== 'say', '人多的一桌：轮到谁说的不是三张，或者连着来了：' + tag)
        ok(!count.duet, '0.35 起不出两两：' + tag)
      } else if (people >= 4) {
        ok(says === 4 && !str.includes('sss') && !str.includes('gggg'), '人少的一桌：轮到谁说的不是四张，或者连着三张：' + tag)
      }
      // 要先聊过一阵才合适的玩法（选一位、约定）：不在前三张
      ok(!R.slice(0, 3).some((k) => LATE[rk].includes(k)), '选一位 / 约定排得太靠前：' + tag)
    }
  }
  variety[rk + people] = seen.size
  if (people >= 4) ok(seen.size >= 60, rk + ' ' + people + ' 人：240 个房间只有 ' + seen.size + ' 种排法，不够随机')
}

// ---------- 3. 照着排法抽 ----------
// 抽一整幕（block 轮十张），返回每一张
function evening(rk, people, id, o = {}) {
  const used = [], out = []
  let p = 0, last = ''
  for (let i = 0; i < 600; i++) {
    const x = d.planDraw(rk, used, rnd, { p, people, last, she: o.she !== false, seed: id, seen: o.seen })
    if (!x) break
    ok(x.p === p + 1, rk + ' 抽一张应该往前走一格')
    used.push(x.card.id); p = x.p; last = x.card.k
    out.push(x.card)
    if (o.max && out.length >= o.max) break
  }
  return out
}
let drawn = 0
for (const rk of RKS) for (const people of [2, 4, 6, 10]) for (let i = 0; i < 40; i++) {
  const id = roomId(i), R = d.recipeOf(rk, 0, people, id), cards = evening(rk, people, id, { max: 10 })
  const tag = rk + ' ' + people + ' 人 ' + id + '：' + cards.map((c) => c.id).join(' ')
  drawn += cards.length
  ok(cards.length === 10, '没抽满十张：' + tag)
  ok(cards[0].open && d.isGroup(cards[0]) && cards[0].k === R[0], '第一张不是这一局排好的开场卡：' + tag)
  ok(cards[9].close, '第十张不是收场的卡：' + tag)
  ok(!cards.slice(0, 9).some((c) => c.close), '中间出了收场的卡：' + tag)
  ok(new Set(cards.map((c) => c.id)).size === 10, '十张里有重复的：' + tag)
  ok(!cards.some((c) => NEED[c.k] > people), '抽到了人不够的玩法：' + tag)
  // 中间八张：排的是轮到谁说就出轮到谁说的，排的是哪种玩法就出哪种
  for (let j = 1; j < 9; j++) ok(R[j] === 'say' ? d.isSay(cards[j]) : cards[j].k === R[j], '第 ' + (j + 1) + ' 张和排法对不上（' + R[j] + '）：' + tag)
  ok(!cards.some((c, j) => j > 0 && d.isSay(c) && c.k === cards[j - 1].k), '同一类轮到谁说的连着出：' + tag)
}
for (const rk of RKS) {
  // 「换一张」：还是轮到谁说的，不往前走，也不出收场的卡
  for (let i = 0; i < 30; i++) {
    const a = d.planDraw(rk, [], rnd, { p: 3, people: 6, seed: roomId(i) }), b = d.planDraw(rk, [a.card.id], rnd, { p: a.p, say: true, people: 6, last: a.card.k, seed: roomId(i) })
    ok(b.p === a.p && d.isSay(b.card) && !b.card.close, rk + ' 换一张动了格子，或者换出来的不对：' + b.card.id)
  }
  // 一轮一轮抽下去：六个人、十个人都能把牌抽完，一张不重复；两个人不出人不够的玩法
  for (const people of [6, 10]) {
    const all = evening(rk, people, roomId(3))
    ok(all.length === d.DECK[rk].length && new Set(all.map((c) => c.id)).size === all.length, rk + ' ' + people + ' 人没抽完，或者有重复：' + all.length + ' / ' + d.DECK[rk].length)
    // 每一轮的第十张：还有收场的卡就出收场的
    const closers = d.DECK[rk].filter((c) => c.close).length
    for (let b = 0; b * 10 + 9 < all.length && b < closers; b++) ok(all[b * 10 + 9].close, rk + ' ' + people + ' 人第 ' + (b + 1) + ' 轮的第十张不是收场的卡：' + all[b * 10 + 9].id)
  }
  const two = evening(rk, 2, roomId(5))
  ok(!two.some((c) => NEED[c.k] > 2), rk + ' 两个人抽到了人不够的玩法')
  ok(two.length === d.DECK[rk].filter((c) => !(NEED[c.k] > 2)).length, rk + ' 两个人没把能玩的卡抽完：' + two.length)
  // 不是全女生的局：带 * 的卡不出
  ok(!evening(rk, 6, roomId(7), { she: false }).some((c) => c.she), rk + ' 不是全女生的局抽到了带 * 的卡')
  // 先出这台手机没见过的：把一半的卡标成见过，前十张里一张见过的都没有
  for (let i = 0; i < 20; i++) {
    const seenIds = new Set(d.DECK[rk].filter((c, j) => (j + i) % 2 === 0).map((c) => c.id))
    const cards = evening(rk, 6, roomId(i), { max: 10, seen: seenIds })
    // （同一种、还没在这一局里出过的没见过的卡要是还有，就不该出见过的）
    const stale = cards.filter((c, j) => seenIds.has(c.id) && d.DECK[rk].some((x) => !seenIds.has(x.id) && !cards.slice(0, j).includes(x) && x.k === c.k && !!x.close === !!c.close && (j > 0 || x.open)))
    ok(!stale.length, rk + ' 还有没见过的卡，却出了见过的：' + stale.map((c) => c.id).join(' '))
  }
  if (show) for (const people of [4, 10]) for (let i = 0; i < 3; i++) console.log(rk, people + ' 人', d.recipeOf(rk, 0, people, roomId(i)).join(' '))
}

// ---------- 4. 一台手机传着玩 ----------
for (const rk of RKS) for (let i = 0; i < 20; i++) {
  const used = []; let last = '', n = 0
  for (let j = 0; j < 400; j++) {
    const c = d.planSolo(rk, used, rnd, { n, last, she: true })
    if (!c) break
    ok(d.isSay(c) && !used.includes(c.id), rk + ' 一台手机：抽到了不该出的卡 ' + c.id)
    if (n === 0) ok(c.open, rk + ' 一台手机：第一张不是开场的卡 ' + c.id)
    if (n % 10 === 9 && d.CARDS[rk].some((x) => x.close && !used.includes(x.id))) ok(c.close, rk + ' 一台手机：第 ' + (n + 1) + ' 张不是收场的卡 ' + c.id)
    if (n % 10 !== 9 && d.CARDS[rk].some((x) => !x.close && !used.includes(x.id))) ok(!c.close, rk + ' 一台手机：中间出了收场的卡 ' + c.id)
    // 换一张：不是收场的卡
    if (j === 4) { const s2 = d.planSolo(rk, used.concat([c.id]), rnd, { n: n + 1, last: c.k, she: true, swap: true }); ok(s2 && d.isSay(s2) && !s2.close, rk + ' 一台手机：换一张换出了收场的卡') }
    used.push(c.id); last = c.k; n++
  }
  ok(used.length === d.CARDS[rk].length, rk + ' 一台手机没抽完：' + used.length + ' / ' + d.CARDS[rk].length)
}

// ---------- 5. 0.30 的老排法（classic）----------
function run(rk, people) {
  const used = []; let p = 0, last = ''; const seq = []
  for (let i = 0; i < 600; i++) {
    const x = d.planDraw(rk, used, rnd, { p, people, last, she: true, classic: true })
    if (!x) break
    used.push(x.card.id); p = x.p; last = x.card.k
    seq.push(d.isSay(x.card) ? 'say' : x.card.k)
  }
  return { used, seq }
}
let total = 0
for (const rk of RKS) {
  const small = run(rk, 6), big = run(rk, 10), two = run(rk, 2)
  total += small.used.length
  ok(small.used.length === d.DECK[rk].length, rk + ' 老排法：六个人没抽完：' + small.used.length)
  ok(big.used.length === d.DECK[rk].length, rk + ' 老排法：十个人没抽完：' + big.used.length)
  ok(!two.seq.some((k) => ['duet', 'vote', 'nod', 'write', 'truths'].includes(k)), rk + ' 老排法：两个人抽到了人不够的玩法')
  // 开头的几张照着节奏表来（这一格的玩法没卡了才跳过，开头不会）
  for (let j = 0; j < 8; j++) ok(small.seq[j] === d.slotOf(rk, j, false) && big.seq[j] === d.slotOf(rk, j, true), rk + ' 老排法：第 ' + (j + 1) + ' 张没照节奏表来')
  ok(d.slotOf(rk, 0, true) !== 'say' && d.slotOf(rk, 0, false) !== 'say', rk + ' 老排法：开场应该是大家一起的')
  const a = d.planDraw(rk, [], rnd, { p: 3, people: 6, classic: true }), b = d.planDraw(rk, [a.card.id], rnd, { p: a.p, say: true, people: 6, last: a.card.k, classic: true })
  ok(b.p === a.p && d.isSay(b.card), rk + ' 老排法：换一张动了节奏')
}

if (fails.length) { console.log('DECK FAILED ' + fails.length + '\n' + fails.slice(0, 30).join('\n')); process.exit(1) }
console.log('DECK OK', n, '张 | 最多', worst, '行 | 排法', recipes, '种都合规矩 | 照着抽了', drawn, '张 | 老排法抽完', total)
