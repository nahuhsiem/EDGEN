// 给每张卡（还有山海来信每张牌的讯息、肯定语、小邀请和那一问）的中文分好词，写进 src/store/deck-seg.js：卡上的话居中排版时只在词和词之间断行（见 src/store/type.js）。
// 改了卡上的字以后跑一次：node scripts/seg.mjs；node scripts/seg.mjs --check 只检查是不是最新的（测试会跑）。
// 分词用 Node 自带的 Intl.Segmenter（ICU 的中文词典）。小程序里不一定有它，所以在这里先分好。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DECK } from '../src/store/deck.js'
import { ORACLE } from '../src/store/oracle-deck.js'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'store', 'deck-seg.js')
const seg = new Intl.Segmenter('zh-CN', { granularity: 'word' })
// 词典分得太碎或者分错的地方：这些词不拆开
const KEEP = ['一个人', '第一印象', '说走就走', '停不下来', '一点点', '有一点', '舍不得', '怎么来的', '不知道', '多出', '一整天', '第一件事', '第一份', '第一眼', '没什么', '吵架用的', '哪一种', '哪一个', '哪一条', '哪一年', '哪一边', '哪一件', '哪一部分', '一样东西', '这一桌', '这一周', '这一年', '那一天', '那一年', '一道菜', '一首歌', '一句话', '一顿饭', '一家店', '一座城市', '一件事', '一件小事', '一笔', '好几', '此刻', '在座', '右手边', '左手边', '心里话', '悄悄', '慢慢', '偷偷', '好好', '常常', '谢谢', '讲讲', '说说', '猜猜', '问问', '听听', '看看', '三十秒', '十秒钟', '三十天', '一分钟', '半小时', '十年', '五年', '两年', '十八岁', '二十岁', '四点', '两周', '五次', '三个', '三件', '两件', '一件', '小时候', '哪种', '几种', '哪首', '哪句', '哪件', '哪天', '哪座', '那张', '那个', '某个', '某个人', '另一个', '另一种', '另一个人', '一个词', '一整晚', '一声', '一遍', '一刻', '喝一口', '领头', '三小时', '踩着点', '怪东西', '外卖', '最常点的', '越离谱越好', '越冷门越好', '英文名', '笑到', '最值的', '小钱', '拿出来', '闭着眼', '组局', '很多年', '小习惯', '带你来的', '数到三', '被指最多的', '上一次', '下一次', '下一个', '轮到的人', '报出', '谁和谁', '共同点', '举杯', '倒一点', '相册', '屏保', '说一说', '都行', '迷过路', '截图', '家里人', '小爱好', '有一点点', '等过车', '回来说', '聊上', '开店', '歌单', '最让人意外', '新朋友', '一份工', '差事', '这两年', '随口', '记到现在', '什么样的', '一见面', '留了下来', '踩过的坑', '合开', '播客', '买不买账', '举手', '不太好意思', '说出口', '只许', '离家', '哪一点', '哪句话', '偷学的', '本事', '创过业', '第一个', '出书', '打给谁', '靠谱', '你们俩', '各讲', '哪件事', '让你好一点', '不一样', '跟人说', '哪一刻', '床头', '挂在', '将就', '这句话', '说完', '不说话', '各说', '没敢', '缺个伴', '接下来', '睡不着', '只听', '想一想', '看着', '一家自己的店', '一本书', '一个习惯', '一条路线', '认真想过', '从头开始', '做过的', '住过的', '离开过的', '很想做', '还想做的', '一直在找', '花在哪里', '长大了', '多懂你一点', '好一点', '放在心里', '说多少都可以', '做成', '最想对', '那时的自己', '回答它', '不用写名字', '当地语言', '倒一点喝的', '一起指向', '最可能', '最会挑', '第一份工作', '所有城市', '一张照片', '重新过一遍', '很多人', '左手边的人', '右手边的人', '很少有人问的', '三件事', '猜完', '对答案', '给人看的', '不后悔', '还没', '几个人']
// 山海来信的牌另有一张不拆的词表：只用在那副牌上，破冰卡的分词一个字也不动
const KEEP_OR = ['松了一口气', '不用藏', '另一半', '长成了', '长成', '身后', '撑腰', '活法', '两个世界', '无处可归', '两边', '没人看见', '带着家', '接得住', '逞强', '担得起', '这件事', '这两件事', '这件小事', '说了算', '相击', '掷地有声', '关上门', '不长在脸上', '还没有', '更大声', '一只眼睛', '三个头', '松下来', '省着用', '好欺负', '绕着', '两个人', '并翅', '送出去', '在线', '飞走', '没在', '那一刻', '一开口', '一开', '十个', '很多样', '同一个', '看不看得见', '带着', '烦心的事', '先放一放', '有个', '朏朏', '日月', '那一样', '那一种', '那一仗', '那一句', '挡不住', '一来', '风雨', '去得了', '那点光', '九个头', '回不去', '就不回了', '落脚', '下起雨来', '乘黄', '五色石', '众神', '洗一洗', '歇一歇', '由她来赶', '不圆', '很多次', '高处', '树枝', '一场', '暴风雨', '古书上', '宜女子', '进场', '那座山', '骑豹', '折花', '抽得出', '很长很长', '几句话', '几千年', '长高了', '不急着', '不那么长', '千古名篇', '做到了', '往前走', '一个人', '一句话', '一件事', '不知道', '舍不得', '停下来', '慢慢', '悄悄', '好好', '每一样本事', '还没想好', '偷个懒', '每一面', '配得上', '眼里有光', '不圆满', '没人去过的', '长出了', '全都留着', '照得很远', '小处', '我的话', '守得住', '笑得出来', '找得到', '放得下', '做得成', '托起来', '修得好', '本事', '时区', '另一个', '手上', '一整年', '笑出声', '准备好', '开个头', '抱一抱', '摸一摸', '一会儿', '到点', '查一查', '动一动', '重来', '下一次', '进门', '我来了', '拿出来', '长高过', '有一处', '哪一点', '哪一件', '一门', '第一个', '数出', '三件', '一分钟', '一小时', '半小时', '留出', '哪件事', '两个', '只让自己', '十分钟', '二十分钟', '不合常理', '不按常理', '不正规', '太显眼', '做一点', '很多年', '一程']
function words(text, list = KEEP) {
  // 先把不拆的词挖出来（长的先匹配），剩下的交给词典
  const keep = list.slice().sort((a, b) => b.length - a.length)
  const out = []
  let rest = text
  while (rest) {
    let hit = -1, word = ''
    for (const k of keep) { const i = rest.indexOf(k); if (i >= 0 && (hit < 0 || i < hit)) { hit = i; word = k } }
    const head = hit < 0 ? rest : rest.slice(0, hit)
    if (head) for (const s of seg.segment(head)) out.push(s.segment)
    if (hit < 0) break
    out.push(word)
    rest = rest.slice(hit + word.length)
  }
  return out
}
function split(q) {
  const out = []
  String(q).split(/(\{b\}|\{ta\}|\{a\})/).forEach((part) => {
    if (!part) return
    if (/^\{(b|ta|a)\}$/.test(part)) out.push(part)
    else out.push(...words(part))
  })
  return out
}
const SEG = {}
Object.keys(DECK).forEach((rk) => DECK[rk].forEach((c) => {
  const t = split(c.q)
  if (t.join('') !== c.q) throw new Error('分词以后对不上：' + c.id)
  if (c.q.includes('|')) throw new Error('卡上的字里不能有 |：' + c.id)
  SEG[c.id] = t.join('|')
}))
// 山海来信的牌（0.33）：每句讯息（or-<牌>-<第几句>）、它的肯定语（后面多一个 a）和今天的小邀请（多一个 d），
// 还有每张牌说给大家听的那一问（or-<牌>-k；一个人看的另一句是 -ks），也先分好词
const deckN = Object.keys(SEG).length
const orSeg = (key, text, id) => {
  const t = words(text, KEEP_OR)
  if (t.join('') !== text) throw new Error('分词以后对不上：' + id)
  if (text.includes('|')) throw new Error('牌上的字里不能有 |：' + id)
  SEG[key] = t.join('|')
}
ORACLE.forEach((c) => {
  c.ms.forEach((m, v) => { ;[['', m.m], ['a', m.a], ['d', m.d]].forEach(([suf, text]) => orSeg('or-' + c.id + '-' + v + suf, text, c.id)) })
  orSeg('or-' + c.id + '-k', c.k, c.id)
  if (c.ks) orSeg('or-' + c.id + '-ks', c.ks, c.id)
  // 它的影子（无声之问里倒过来的那一张读的一句，0.34 起）
  orSeg('or-' + c.id + '-sh', c.sh, c.id)
})
const body = '// 这个文件是 scripts/seg.mjs 生成的，不要手改：每张卡的中文分好了词（| 隔开），居中排版时只在词和词之间断行。\n'
  + '// 改了 deck.js 里卡上的字以后，跑一次 node scripts/seg.mjs。\nexport const SEG = ' + JSON.stringify(SEG, null, 0).replace(/","/g, '",\n"').replace(/^\{/, '{\n').replace(/\}$/, '\n}') + '\n'
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''
  if (cur !== body) { console.log('deck-seg.js 不是最新的：跑一次 node scripts/seg.mjs'); process.exit(1) }
  console.log('SEG OK', deckN, '+ 山海来信', Object.keys(SEG).length - deckN)
} else {
  fs.writeFileSync(OUT, body)
  console.log('deck-seg.js', deckN, '张 + 山海来信', Object.keys(SEG).length - deckN, '句', Math.round(body.length / 1024), 'KB')
}
