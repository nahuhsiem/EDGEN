// 这副牌的检查（改了卡、改了节奏以后跑一次；测试也会跑）：node scripts/deck-check.mjs
//   SHOW=n|h|f|all 把那一幕每张卡断成的几行打出来看（EN=1 连英文）。
// 查三件事：
// 1. 每张卡排成几行以后：没有一行超宽，最后一行不会只剩一两个字，字一个没少，最多四行（两两的卡最多三行）；英文每行也不超宽。
// 2. 每一幕按节奏一路抽到底：人少（6）和人多（10）两套节奏都能把牌抽完，「换一张」不占节奏。
// 3. 人不够的玩法不会出：两个人没有两两、选一位、猜是谁、两真一愿；七个人以上轮到谁说的不连着来、两两够多。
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
ok(new Set(Object.keys(d.BY_ID)).size === n, '有重复的编号')
ok(new Set(Object.values(d.BY_ID).map((c) => c.q)).size === n, '有重复的题目')

// ---------- 2、3. 按节奏抽 ----------
let seed = 7
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
function run(rk, people) {
  const used = []; let p = 0, last = ''; const seq = []
  for (let i = 0; i < 400; i++) {
    const x = d.planDraw(rk, used, rnd, { p, people, last, she: true })
    if (!x) break
    used.push(x.card.id); p = x.p; last = x.card.k
    seq.push(d.isSay(x.card) ? 'say' : x.card.k)
  }
  return { used, seq }
}
let total = 0
for (const rk of ['n', 'h', 'f']) {
  const small = run(rk, 6), big = run(rk, 10), two = run(rk, 2)
  total += small.used.length
  ok(small.used.length === d.DECK[rk].length, rk + ' 六个人没抽完：' + small.used.length)
  ok(big.used.length === d.DECK[rk].length, rk + ' 十个人没抽完：' + big.used.length)
  ok(!two.seq.some((k) => ['duet', 'vote', 'nod', 'write', 'truths'].includes(k)), rk + ' 两个人抽到了人不够的玩法')
  // 十个人：前二十张里，轮到谁说的不连着来，不超过一半；两两至少两次
  const head = big.seq.slice(0, 20)
  ok(!head.some((k, i) => i > 0 && k === 'say' && head[i - 1] === 'say'), rk + ' 十个人：轮到谁说的连着来了：' + head.join(' '))
  ok(head.filter((k) => k === 'say').length <= 9, rk + ' 十个人：轮到谁说的太多：' + head.join(' '))
  ok(head.filter((k) => k === 'duet').length >= 2, rk + ' 十个人：两两太少：' + head.join(' '))
  ok(d.slotOf(rk, 0, true) !== 'say' && d.slotOf(rk, 0, false) !== 'say', rk + ' 开场应该是大家一起的')
  // 「换一张」不占节奏
  const a = d.planDraw(rk, [], rnd, { p: 3, people: 6 }), b = d.planDraw(rk, [a.card.id], rnd, { p: a.p, say: true, people: 6, last: a.card.k })
  ok(b.p === a.p && d.isSay(b.card), rk + ' 换一张动了节奏')
  if (show) console.log(rk, '6 人', small.seq.slice(0, 24).join(' '), '\n ', '10 人', big.seq.slice(0, 24).join(' '))
}
// 不是全女生的局：带 * 的卡不出
for (const rk of ['n', 'h', 'f']) { const used = []; let p = 0; for (let i = 0; i < 400; i++) { const x = d.planDraw(rk, used, rnd, { p, people: 6, she: false }); if (!x) break; used.push(x.card.id); p = x.p; ok(!x.card.she, x.card.id + ' 只该在全女生的局里出') } }

if (fails.length) { console.log('DECK FAILED\n' + fails.slice(0, 30).join('\n')); process.exit(1) }
console.log('DECK OK', n, '张 | 最多', worst, '行 | 每幕按节奏抽完', total)
