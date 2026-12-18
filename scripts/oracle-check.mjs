// ORACLE 这副牌的检查（改了牌上的字以后跑一次；整套测试也会跑）：
// 1. 每张牌引的原文（q），省略号隔开的每一段，都要一字不差地出现在底稿里（项目文件 oracle/山海经原文-已核对.md，仓库里的副本在 scripts/oracle-sources.md）；
// 2. 自己写的话里没有算命、占卜、运势这一类词，也没有「药」「处方」；不出现总数；
// 3. 每张牌的每一栏都在，长度在卡上放得下；编号不重复；英文里没有汉字。
// 用法：node oracle-check.mjs [deck.js 的路径] [底稿的路径]
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const deckPath = process.argv[2] || path.join(here, '..', 'src', 'store', 'oracle-deck.js')
const srcPath = process.argv[3] || path.join(here, 'oracle-sources.md')
const { ORACLE, SUITS } = await import(pathToFileURL(path.resolve(deckPath)).href)
const norm = (s) => String(s).replace(/[\s"“”]/g, '')
const SRC = norm(fs.readFileSync(srcPath, 'utf8'))
const bad = []
const BAN = ['算命', '占卜', '算卦', '卜卦', '抽签', '求签', '灵签', '运势', '运气', '好运', '转运', '开运', '改运', '命运', '宿命', '天命', '吉凶', '吉利', '吉兆', '凶兆', '大吉', '预兆', '兆头', '预测', '预言', '预示', '注定', '塔罗', '星座', '风水', '八字', '灵验', '显灵', '保佑', '护身符', '药', '处方', '治愈', '疗效']
const wide = (s) => { let n = 0; for (const ch of String(s)) n += ch.codePointAt(0) >= 0x2e80 || ch === '…' || ch === '—' ? 1 : 0.55; return n }
const ids = new Set()
const HEX = /^#[0-9a-f]{6}$/
for (const c of ORACLE) {
  const at = (m) => bad.push(c.id + '（' + c.zh + '）：' + m)
  if (ids.has(c.id)) at('编号重复')
  ids.add(c.id)
  if (!SUITS[c.s]) at('没有这一类 ' + c.s)
  for (const k of ['zh', 'py', 'en', 'tag', 'te', 'q', 'f', 't', 'sp', 'k']) if (!c[k] || typeof c[k] !== 'string') at('缺 ' + k)
  // 原文：每一段都在底稿里
  String(c.q).split('……').forEach((part) => { const p = norm(part); if (p.length < 4) at('原文这一段太短：' + part); else if (!SRC.includes(p)) at('原文对不上底稿：' + part) })
  if (!/^《.+》$|^.+《.+》$/.test(c.f)) at('出处要写到书名篇名：' + c.f)
  if (!Array.isArray(c.c) || c.c.length !== 3 || !c.c.every((x) => HEX.test(x))) at('颜色要三种 #rrggbb')
  if (!(Number.isInteger(c.n) && c.n >= 1 && c.n <= 12)) at('星数要 1 到 12')
  if (!Array.isArray(c.ms) || c.ms.length !== 2) at('要两句讯息')
  const own = [c.tag, c.t, c.sp, c.k, c.sh]
  // 它的影子（无声之问里逆位时读的一句）：一行半以内
  if (!c.sh || typeof c.sh !== 'string' || !c.she || typeof c.she !== 'string') at('缺 sh / she（它的影子）')
  else { if (wide(c.sh) > 22) at('影子太长（' + wide(c.sh) + '）：' + c.sh); if (c.she.length > 60) at('英文影子太长：' + c.she); if (/[\u2e80-\u9fff]/.test(c.she)) at('英文影子里有汉字') }
  ;(c.ms || []).forEach((m, i) => {
    for (const k of ['m', 'e', 'a', 'ae', 'd']) if (!m[k] || typeof m[k] !== 'string') at('第 ' + (i + 1) + ' 句缺 ' + k)
    own.push(m.m, m.a, m.d)
    if (wide(m.m) > 40) at('讯息太长（' + wide(m.m) + '）：' + m.m)
    if (wide(m.a) > 15) at('肯定语太长（' + wide(m.a) + '）：' + m.a)
    if (wide(m.d) > 30) at('小邀请太长（' + wide(m.d) + '）：' + m.d)
    if (String(m.e).length > 118) at('英文讯息太长（' + m.e.length + '）：' + m.e)
    if (String(m.ae).length > 48) at('英文肯定语太长（' + m.ae.length + '）：' + m.ae)
    if (/[\u2e80-\uffff]/.test(m.e + m.ae)) at('英文里有汉字或全角符号：' + m.e + ' / ' + m.ae)
    if (!/^我/.test(m.a) && !/我/.test(m.a)) at('肯定语要用「我」来说：' + m.a)
    if (!/^(I|My|Every|Wherever|Where|What|With|When|On|From|This|Alone|One|There|A )/.test(m.ae)) at('英文肯定语的开头看一下：' + m.ae)
  })
  if (wide(c.tag) > 12) at('称呼太长：' + c.tag)
  if (wide(c.t) > 118) at('白话太长（' + wide(c.t) + '）')
  if (wide(c.k) > 32) at('一桌的那一问太长（' + wide(c.k) + '）：' + c.k)
  // 一个人抽的时候也用这一问（留一句给自己）：说到一桌人的，要另有一句 ks
  const TABLE = /在座|我们|大家|各位|这一桌/
  if (c.ks !== undefined && (typeof c.ks !== 'string' || !c.ks || wide(c.ks) > 32 || TABLE.test(c.ks))) at('ks（一个人看的那一问）不对：' + c.ks)
  if (TABLE.test(c.k) && !c.ks) at('这一问说到了一桌人，要另写一句 ks 给一个人看：' + c.k)
  if (c.ks) own.push(c.ks)
  if (c.sp.split(' · ').length !== 3) at('它代表什么：要三个词，用 · 隔开')
  if (/[\u2e80-\uffff]/.test(c.en + c.te)) at('英文名里有汉字')
  own.forEach((s) => BAN.forEach((w) => { if (String(s).includes(w)) at('自己写的话里有「' + w + '」：' + s) }))
  own.forEach((s) => { if (/一共|总共|全部 ?\d|共 ?\d+ ?张/.test(String(s))) at('不说总数：' + s) })
}
const nc = ORACLE.filter((c) => c.s === 'c').length, ng = ORACLE.filter((c) => c.s === 'g').length
if (bad.length) { console.log('ORACLE CHECK FAIL ' + bad.length + '\n' + bad.join('\n')); process.exit(1) }
console.log('ORACLE OK ' + ORACLE.length + ' 张（神兽 ' + nc + '，女神 ' + ng + '），原文 ' + ORACLE.reduce((n, c) => n + c.q.split('……').length, 0) + ' 段都和底稿对上了')
