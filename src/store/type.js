// 卡上的话居中排版：一行一行自己断，像印出来的卡片。
// 中文只在词和词之间断（词在 deck-seg.js 里先分好了）：优先在标点后面断；一句太长，就在读起来顺的地方分开，
// 每行差不多长；「的、了、吗」不落在行首，「在、最、一」不落在行尾；短的引号、括号里的话不拆开；最后一行不会只剩一两个字。
// 行尾是标点（字面只占左边一小块）时，整行往右挪一点，看上去才是正中。
// 英文按词分，每行差不多长。
import { SEG } from './deck-seg.js'

const PAUSE = '，。？！：；、…'
const CLOSE = '」』）》'
const OPEN = '「『（《'
// 标点的字面离字框边上有多远（在 Noto Serif SC 里量的，单位是一个字宽）
const INSET_R = { '，': 0.77, '。': 0.68, '、': 0.71, '；': 0.71, '：': 0.71, '？': 0.54, '！': 0.7, '」': 0.66, '』': 0.66, '）': 0.65, '》': 0.6 }
const INSET_L = { '「': 0.66, '『': 0.66, '（': 0.65, '《': 0.6 }
// 跟着前面的词走的字
const GLUE = ['的', '了', '吗', '呢', '吧', '着', '过', '得', '地', '们', '里', '中', '后', '前', '的是', '的话', '过的', '着眼', '过得']
// 和后面的词是一起的字：不放在行尾
const TAIL_BAD = '在是把给和跟对向从被让为最很更太都也就还又再不没会要想能可去来用请当比等一二两三四五六七八九十几半这那哪某每另各'
// 一行从这些词开始很自然
const HEAD_GOOD = ['还是', '或者', '然后', '但', '却', '再', '并', '是', '在', '和', '给', '让', '把', '用', '对', '向', '跟']
// 「一个、哪种、那张」这样的词后面还跟着名词：不放在行尾
const MEASURE = /^[一二两三四五六七八九十几这那哪某每另][个件样张句次位段种家条道首本份笔座顿声口遍刻部点些]$/
export const BIG = 12 // 大字一行最多几个字
export const SMALL = 14 // 小一号的字
const NAME_MAX = 8

// 一个字占多宽：汉字和全角标点算 1
const wide = (ch) => {
  const c = ch.codePointAt(0)
  if (c >= 0x2e80 || ch === '…' || ch === '—') return 1
  if (ch === ' ') return 0.3
  if (c >= 65 && c <= 90) return 0.72
  if (c >= 48 && c <= 57) return 0.6
  return 0.55
}
export const widthOf = (s) => { let n = 0; for (const ch of String(s == null ? '' : s)) n += wide(ch); return n }
// 名字太长：卡上只放前面一段
export function nameCut(name, max = NAME_MAX) {
  const s = String(name == null ? '' : name)
  if (widthOf(s) <= max) return s
  let out = '', w = 0
  for (const ch of s) { if (w + wide(ch) > max - 1) break; out += ch; w += wide(ch) }
  return out + '…'
}
// 没有分好词的话（别的版本发来的卡）：手机上有分词就用，没有就一个字一个字
function rough(text) {
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) return Array.from(new Intl.Segmenter('zh-CN', { granularity: 'word' }).segment(text), (s) => s.segment)
  } catch (e) {}
  return text.match(/[A-Za-z0-9']+|\s+|[\s\S]/gu) || []
}
function tokens(id, tpl) {
  const s = SEG[id]
  if (s && s.replace(/\|/g, '') === tpl) return s.split('|')
  const out = []
  String(tpl).split(/(\{b\}|\{ta\}|\{a\})/).forEach((part) => {
    if (!part) return
    if (/^\{(b|ta|a)\}$/.test(part)) out.push(part)
    else out.push(...rough(part))
  })
  return out
}
const textOf = (a) => a.s.map((x) => x.t).join('')
const lastOf = (t) => t[t.length - 1] || ''
// 词 → 一块一块（一块里面不换行）。每块：s = 几段字（n = 1 是名字），w = 宽，sp = 前面空一格，k = 最后放进来的词
function atoms(toks, o) {
  const she = o.she !== false
  const list = []
  let space = false
  const push = (t, n) => { list.push({ s: [{ t, n: n ? 1 : 0 }], w: widthOf(t), sp: space, k: t, n: n ? 1 : 0 }); space = false }
  const add = (t, n) => {
    const a = list[list.length - 1], last = a.s[a.s.length - 1]
    if (space) { last.t += ' '; a.w += 0.3; space = false }
    if (!!last.n === !!n) last.t += t
    else a.s.push({ t, n: n ? 1 : 0 })
    a.w += widthOf(t); a.k = t
  }
  const put = (t, n) => {
    const prev = list.length ? lastOf(textOf(list[list.length - 1])) : ''
    if (list.length && !n && (PAUSE.includes(t[0]) || CLOSE.includes(t[0]))) return add(t)
    if (list.length && OPEN.includes(prev)) return add(t, n)
    if (list.length && !n && !space && GLUE.includes(t) && !PAUSE.includes(prev)) return add(t)
    push(t, n)
  }
  toks.forEach((tok) => {
    if (!tok) return
    if (/^\s+$/.test(tok)) { space = true; return }
    if (tok === '{b}') {
      if (o.b) put(nameCut(o.b), 1)
      else ['右手边', '的', she ? '她' : '人'].forEach((x) => put(x))
    } else if (tok === '{ta}') put(she ? '她' : 'TA')
    else if (tok === '{a}') { if (o.a && o.a !== '你') put(nameCut(o.a), 1); else put(o.a || '轮到的人') }
    else put(tok)
  })
  // 短的引号、括号里的话不拆开
  for (let i = 0; i < list.length; i++) {
    const h = list[i].s[0].t[0]
    const close = h === '「' ? '」' : h === '（' ? '）' : h === '『' ? '』' : ''
    if (!close || textOf(list[i]).includes(close)) continue
    let j = i, w = 0
    for (; j < list.length; j++) { w += list[j].w + (j > i && list[j].sp ? 0.3 : 0); if (textOf(list[j]).includes(close)) break }
    if (j >= list.length || w > 9.01) continue
    const a = list[i]
    for (let x = i + 1; x <= j; x++) {
      const b = list[x]
      b.s.forEach((seg, y) => {
        const t = (y === 0 && b.sp ? ' ' : '') + seg.t, last = a.s[a.s.length - 1]
        if (!!last.n === !!seg.n) last.t += t
        else a.s.push({ t, n: seg.n })
      })
      a.k = b.k
    }
    a.w = w; a.n = 0
    list.splice(i + 1, j - i)
  }
  return list
}
// 在 a 后面换行好不好：越小越好。mid = 1 是在一句话中间
// had = 这半句在 a 以前（连 a）已经有多宽，rem = 这半句从 b 起还剩多宽，quote = 正在一对引号里面
function breakCost(a, b, had, rem, quote) {
  let t = textOf(a)
  while (t && CLOSE.includes(lastOf(t))) t = t.slice(0, -1)
  const end = lastOf(t)
  if ('。？！'.includes(end)) return { c: -4, mid: 0 }
  if (end === '…' && textOf(a) !== t) return { c: -3, mid: 0 }
  if ('：；'.includes(end)) return { c: -2, mid: 0 }
  if (end === '，') return { c: 0, mid: 0 }
  if (end === '、') return { c: 3, mid: 0 }
  let c = 9
  const at = textOf(a), bt = textOf(b)
  // 引号、括号前面是个自然的停顿
  if (OPEN.includes(bt[0]) && !quote) return { c: had <= 2.01 ? 9 : 5, mid: 1 }
  if (!a.n && a.w <= 1.01) c += TAIL_BAD.includes(at) ? 9 : 5
  else if (!a.n && a.k.length === 1 && TAIL_BAD.includes(a.k) && !GLUE.includes(a.k)) c += 6
  else if (!a.n && MEASURE.test(a.k)) c += 5
  if (HEAD_GOOD.includes(b.k) || HEAD_GOOD.includes(b.s[0].t)) c -= 3
  if ('的地得'.includes(end)) c -= 1.5
  if (b.n) c -= 1
  if (a.n) c += 2
  // 半句话只剩下一个短短的尾巴，或者刚开了个头：不在这里断
  if (rem <= 3.01) c += 8
  else if (rem <= 4.01) c += 4
  if (had <= 2.01) c += 6
  if (quote) c += 6
  return { c, mid: 1 }
}
// 把一块一块排成几行：试几种行数，挑最顺的
function layout(list, max) {
  const n = list.length
  if (!n) return { rows: [], mid: 0, bad: 0, cost: 0 }
  const pre = [0]
  list.forEach((a, i) => pre.push(pre[i] + a.w))
  const sps = [0]
  list.forEach((a, i) => sps.push(sps[i] + (a.sp ? 0.3 : 0)))
  // 第 i 块到第 j-1 块放一行有多宽（行首的那块前面不空格）
  const W = (i, j) => pre[j] - pre[i] + (sps[j] - sps[i + 1])
  const total = W(0, n)
  // 每一块属于哪半句（标点分开的）、是不是一句话的结尾、是不是在引号里
  const ends = list.map((a) => { let t = textOf(a); while (t && CLOSE.includes(lastOf(t))) t = t.slice(0, -1); return lastOf(t) })
  const isEnd = ends.map((e) => PAUSE.includes(e))
  const stop = ends.map((e) => '。？！'.includes(e))
  const bc = list.map((a, i) => {
    if (i >= n - 1) return { c: 0, mid: 0 }
    let s = i, e = i + 1
    while (s > 0 && !isEnd[s - 1]) s--
    while (e < n - 1 && !isEnd[e]) e++
    let depth = 0
    for (let x = 0; x <= i; x++) for (const ch of textOf(list[x])) { if (ch === '「' || ch === '（') depth++; else if (ch === '」' || ch === '）') depth-- }
    return breakCost(a, list[i + 1], W(s, i + 1), W(i + 1, e + 1), depth > 0)
  })
  // 一行中间有句号（后面还接着别的话）：不好，一句话最好从新的一行开始
  const stopsIn = [0]
  stop.forEach((x, i) => stopsIn.push(stopsIn[i] + (x ? 1 : 0)))
  const kmin = Math.max(1, Math.ceil(total / max - 1e-9))
  let best = null
  for (let k = kmin; k <= Math.min(n, kmin + 2); k++) {
    const target = total / k
    // dp[c][j]：前 j 块排成 c 行的最小代价
    const dp = [], from = []
    for (let c = 0; c <= k; c++) { dp.push(new Array(n + 1).fill(Infinity)); from.push(new Array(n + 1).fill(-1)) }
    dp[0][0] = 0
    for (let c = 1; c <= k; c++) {
      for (let j = c; j <= n; j++) {
        for (let i = c - 1; i < j; i++) {
          if (dp[c - 1][i] === Infinity) continue
          const w = W(i, j)
          let cost = 0.2 * (w - target) * (w - target)
          if (w > max + 0.01) cost += 1e6 * (w - max)
          if (w <= 2.01) cost += 30
          else if (w <= 3.01 && j === n) cost += 4
          cost += 10 * (stopsIn[j - 1] - stopsIn[i])
          if (j < n) cost += bc[j - 1].c
          const v = dp[c - 1][i] + cost
          if (v < dp[c][j]) { dp[c][j] = v; from[c][j] = i }
        }
      }
    }
    if (dp[k][n] === Infinity) continue
    const cost = dp[k][n] + 8 * k
    if (!best || cost < best.cost) {
      const cuts = []
      for (let c = k, j = n; c > 0; c--) { cuts.unshift([from[c][j], j]); j = from[c][j] }
      best = { cost, cuts, mid: cuts.slice(0, -1).reduce((m, x) => m + bc[x[1] - 1].mid, 0), bad: cuts.slice(0, -1).reduce((m, x) => m + Math.max(0, bc[x[1] - 1].c), 0) }
    }
  }
  const rows = best.cuts.map(([i, j]) => {
    const s = []
    for (let x = i; x < j; x++) {
      list[x].s.forEach((seg, y) => {
        const t = (y === 0 && x > i && list[x].sp ? ' ' : '') + seg.t, last = s[s.length - 1]
        if (last && !!last.n === !!seg.n) last.t += t
        else s.push({ t, n: seg.n ? 1 : 0 })
      })
    }
    // 行尾、行首是标点：往另一边垫一点，字看上去才在正中
    // 行里的空格换成不会被吃掉的空格（一段字的头尾有空格时，小程序和浏览器都会把它吃掉）
    s.forEach((x) => { x.t = x.t.replace(/ /g, '\u00a0') })
    const all = s.map((x) => x.t).join('')
    const d = (INSET_R[lastOf(all)] || 0) - (INSET_L[all[0]] || 0)
    const st = d > 0.1 ? 'padding-left:' + (d - 0.04).toFixed(2) + 'em' : d < -0.1 ? 'padding-right:' + (-d - 0.04).toFixed(2) + 'em' : ''
    return { s, st, w: W(i, j) }
  })
  return { rows, mid: best.mid, bad: best.bad, cost: best.cost }
}
// 一张卡的中文 → { lines: [{ s: [{ t, n }], st }], long }。long = 用小一号的字
// o：b = 卡上点到的人，a = 轮到的人，she = 是不是都写「她」，small = 一定用小一号（卡下面还要放别的东西），
//    max = 小一号时一行最多几个字（不写就是 14；山海来信牌下面的小字用得到更宽的一行）
export function cardLines(id, tpl, o = {}) {
  const list = atoms(tokens(id, String(tpl == null ? '' : tpl)), o)
  const B = layout(list, o.small && o.max > 0 ? o.max : SMALL)
  if (o.small) return { lines: B.rows, long: true }
  const A = layout(list, BIG)
  // 大字：最多三行，而且断的地方不比小字的差多少（多一处干净的断行可以）
  const big = A.rows.length <= 3 && A.bad <= B.bad + 9.5 && A.cost < 1e5
  return { lines: big ? A.rows : B.rows, long: !big }
}
// 小字的说明（卡上的提示）：一句一行；一句比一行还长，就在最靠近中间的逗号后面分开。max = 一行最多几个字
export function noteLines(text, max = 23) {
  const out = []
  const parts = String(text == null ? '' : text).match(/[^。？！]+[。？！」]*|[。？！]+/g) || []
  let line = ''
  parts.forEach((s0) => {
    const s = s0.trim()
    if (!s) return
    if (widthOf(line + s) <= max) { line += s; return }
    if (line) out.push(line)
    line = ''
    if (widthOf(s) <= max) { line = s; return }
    const chars = Array.from(s), mid = chars.length / 2, cuts = []
    chars.forEach((ch, i) => { if ('，：；、'.includes(ch) && i + 1 < chars.length) cuts.push(i + 1) })
    const at = cuts.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]
    if (at) { out.push(chars.slice(0, at).join('')); line = chars.slice(at).join('') } else line = s
  })
  if (line) out.push(line)
  return out
}
// 大家自己写的话（留念那张纸上）：居中，一行一行断好。这些话没有事先分好词：手机上有分词就用，没有就一个字一个字；
// 标点、「的了吗」照样跟着前面的字走，优先在标点后面断，每行差不多长。返回 [{ t, st }]。max = 一行最多几个字宽
export function proseLines(text, max = 16) {
  const out = []
  const cap = Math.max(4, max - 2)
  String(text == null ? '' : text).split(/\n+/).forEach((para) => {
    const p = para.trim()
    if (!p) return
    const toks = []
    rough(p).forEach((t) => {
      // 一长串不带空格的字母、数字：按宽度切开，免得一行放不下
      if (widthOf(t) <= cap) { toks.push(t); return }
      let cur = ''
      for (const ch of t) { if (cur && widthOf(cur + ch) > cap) { toks.push(cur); cur = '' } cur += ch }
      if (cur) toks.push(cur)
    })
    layout(atoms(toks, {}), max).rows.forEach((r) => out.push({ t: r.s.map((x) => x.t).join(''), st: r.st }))
  })
  return out
}
// 英文 → 几行，每行差不多长；一句话尽量从新的一行开始，行尾不留 a、the、to 这样的小词。
// 字母有多宽是在 Playfair Display Italic 里量的（一个字宽的百分之几）；max = 一行最宽几个字宽
const EN_CH = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~’‘“”…—–é'
const EN_W = [25, 26, 30, 64, 55, 77, 82, 19, 36, 36, 50, 58, 25, 50, 24, 47, 56, 34, 50, 48, 52, 46, 53, 49, 54, 51, 28, 29, 60, 66, 60, 44, 85, 63, 63, 67, 72, 61, 57, 70, 76, 34, 64, 68, 59, 87, 77, 73, 59, 78, 66, 55, 66, 68, 63, 90, 70, 67, 65, 30, 49, 30, 54, 74, 32, 52, 50, 43, 54, 43, 32, 45, 54, 30, 28, 52, 28, 81, 58, 49, 55, 51, 43, 38, 34, 57, 53, 68, 53, 48, 44, 31, 32, 31, 65, 24, 24, 40, 40, 80, 100, 73, 43]
const enW = (word) => { let n = 0; for (const ch of word) { const i = EN_CH.indexOf(ch); n += i >= 0 ? EN_W[i] : ch.codePointAt(0) >= 0x2e80 ? 100 : 50 } return n / 100 }
const SMALL_WORD = /^(a|an|the|to|of|in|on|at|and|or|for|you|your|is|it|if|but|that|who|what|which|when|where|with|from|by|as|i|i'm|i've)$/i
export function enLines(text, max = 18) {
  const words = String(text == null ? '' : text).split(/\s+/).filter(Boolean)
  const n = words.length
  if (!n) return []
  const pre = [0]
  words.forEach((w, i) => pre.push(pre[i] + enW(w)))
  const L = (i, j) => pre[j] - pre[i] + (j - i - 1) * 0.25
  const total = L(0, n)
  if (total <= max) return [words.join(' ')]
  const stop = words.map((w) => /[.?!]["”’)]?$/.test(w))
  const soft = words.map((w) => /[,;:—]$/.test(w))
  const kmin = Math.min(n, Math.ceil(total / max))
  let best = null
  for (let k = kmin; k <= Math.min(n, kmin + 1); k++) {
    const target = total / k
    const dp = [], from = []
    for (let c = 0; c <= k; c++) { dp.push(new Array(n + 1).fill(Infinity)); from.push(new Array(n + 1).fill(-1)) }
    dp[0][0] = 0
    for (let c = 1; c <= k; c++) for (let j = c; j <= n; j++) for (let i = c - 1; i < j; i++) {
      if (dp[c - 1][i] === Infinity) continue
      const w = L(i, j)
      if (w > max && j - i > 1) continue
      let cost = 0.5 * (w - target) * (w - target)
      // 最后一行只剩一个短词
      if (j === n && j - i === 1 && w < 3) cost += 40
      if (j < n) {
        if (stop[j - 1]) cost -= 20
        else if (soft[j - 1]) cost -= 4
        else if (SMALL_WORD.test(words[j - 1])) cost += 8
      }
      // 一行中间有句号：前后不要只剩一个词
      for (let x = i; x < j - 1; x++) if (stop[x]) cost += 10 + (x === i || x === j - 2 ? 30 : 0)
      const v = dp[c - 1][i] + cost
      if (v < dp[c][j]) { dp[c][j] = v; from[c][j] = i }
    }
    if (dp[k][n] === Infinity) continue
    const cost = dp[k][n] + 20 * k
    if (!best || cost < best.cost) {
      const rows = []
      for (let c = k, j = n; c > 0; c--) { rows.unshift(words.slice(from[c][j], j).join(' ')); j = from[c][j] }
      best = { cost, rows }
    }
  }
  return best ? best.rows : [words.join(' ')]
}
