// 小组：页面看到的帖子和话题都从这里拿，改也从这里改。三种情况合成同一个样子：
//   demo  = 示例空间：帖子就在 state.posts 里（作者是示例成员的编号），只在这台手机上。
//   local = 「用朋友的眼睛看」的预览、没连云的网页演示：帖子也在 state.posts 里（已经是页面看的样子），只在这台手机上。
//   cloud = 连着云的真实空间（0.22 起）：云上的帖子在 gcache.js；我刚发、还没发出去的在排队的改动里（state.g.out），
//           云上没收下的在这家空间的 gbad 里。三样在这里叠成一份。
// 页面看的一篇帖子：{ id, topicId, text, images: [{ src | seed, ratio }], name, host, mine, nl（赞数）, liked, featured, hidden, at, comments, st, why }
//   st：'' = 好了；'up' = 还在发；'no' = 没发出去（why = 原因）。评论同样有 st / why
import { state, me, markOp, dropOps, touchSpace, qt, ymd, authorName, myId, postById, createTopic, createPost, toggleLike, addComment, shortName } from './index'
import { cloudOn, dropLocal } from './cloud'
import { G } from './gcache'

// 小组整个开关。个人主体的小程序正式发布时不能有用户发的内容（社交类），到时候改成 false：底栏不放「小组」
export const GROUP_ON = true

const realKind = () => state.kind === 'own' || state.kind === 'remote'
export const gMode = () => (!realKind() ? 'demo' : state.preview || !cloudOn() ? 'local' : 'cloud')
const newPid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const newCid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const hostHere = () => state.role === 'owner'

// 云上没收下的原因（给作者看的）
const REFUSED = {
  risky: '内容没有通过微信的安全检测', notmember: '你还不是这里的社群成员', max: '这个小组的帖子太多了，请联系主理人',
  many: '这篇的评论太多了', gone: '这家空间已经不在了', pics: '照片没传上去', unknown: '这家空间还没连上云', error: '云端一直出错',
}
export const whyText = (code) => REFUSED[code] || '没发出去'

// ---------- 读 ----------
function demoView(p) {
  const my = myId()
  return {
    id: p.id, topicId: p.topicId, text: p.text, images: p.images || [], name: authorName(p.authorId), host: p.authorId === 'owner', mine: !!my && p.authorId === my,
    nl: p.likes.length, liked: !!my && p.likes.includes(my), featured: !!p.featured, hidden: !!p.hidden, at: p.at, st: '',
    comments: p.comments.map((c) => ({ id: c.id, name: authorName(c.authorId), host: c.authorId === 'owner', mine: !!my && c.authorId === my, text: c.text,
      re: c.replyTo ? (c.replyTo === 'owner' ? hostName() : authorName(c.replyTo)) : '', reId: c.replyTo || '', aid: c.authorId, at: c.at, st: '' })),
  }
}
const cmOf = (o, st, why) => ({ id: o.cid, name: o.name || '', host: hostHere() && !o.name, mine: true, text: o.text || '', re: o.re || '', at: o.at || 0, st, why: why || '' })
const postOf = (o, st, why) => ({ id: o.pid, topicId: o.topic || '', text: o.text || '', images: (o.imgs || []).map((m) => ({ src: m.src, ratio: m.ratio || 1.25 })),
  name: o.name || '', host: hostHere() && !o.name, mine: true, nl: 0, liked: false, featured: false, hidden: false, at: o.at || 0, comments: [], st, why: why || '' })

function cloudViews() {
  const sid = state.sid, c = G[sid] || {}
  const ops = state.g.out.filter((o) => o.sid === sid)
  const gone = {}, likes = {}, flags = {}, uncm = {}, cms = {}
  ops.forEach((o) => {
    if (o.t === 'unpost') gone[o.pid] = 1
    else if (o.t === 'like') likes[o.pid] = o.on !== false
    else if (o.t === 'pmod') flags[o.pid] = o
    else if (o.t === 'uncomment') uncm[o.cid] = 1
    else if (o.t === 'comment') (cms[o.pid] = cms[o.pid] || []).push(cmOf(o, 'up'))
  })
  const bad = state.gbad || []
  bad.forEach((b) => { if (b.t === 'comment' && !uncm[b.cid]) (cms[b.pid] = cms[b.pid] || []).push(cmOf(b, 'no', b.code)) })
  const dress = (p) => {
    const l = likes[p.id], f = flags[p.id], more = cms[p.id]
    if (l === undefined && !f && !more && !p.comments.some((x) => uncm[x.id])) return p
    const v = { ...p }
    if (l !== undefined && l !== p.liked) { v.liked = l; v.nl = Math.max(0, p.nl + (l ? 1 : -1)) }
    if (f) { v.featured = !!f.feat; v.hidden = !!f.hid }
    v.comments = p.comments.filter((x) => !uncm[x.id])
    if (more) more.forEach((x) => { if (!v.comments.some((y) => y.id === x.id)) v.comments.push(x) })
    return v
  }
  const pend = ops.filter((o) => o.t === 'post' && !gone[o.pid]).map((o) => postOf(o, 'up')).reverse()
  const refused = bad.filter((b) => b.t === 'post').map((b) => postOf(b, 'no', b.code)).reverse()
  const server = (c.posts || []).filter((p) => !gone[p.id])
  return [...pend, ...refused, ...server].map(dress)
}
// 这家空间的全部帖子（新的在前）。主理人收起来的：只有主理人和作者自己看得到
export function gPosts() {
  const mode = gMode()
  if (mode === 'demo') return state.posts.filter((p) => !p.hidden || state.role === 'owner').map(demoView)
  if (mode === 'local') return (state.posts || []).filter((p) => !p.hidden || hostHere() || p.mine).map((p) => ({ st: '', ...p }))
  return cloudViews()
}
export const gPost = (id) => gPosts().find((p) => p.id === id) || null

// 话题：主理人开的 + 活动结束后的「现场」照片墙（真实空间里不存，按最近办过的活动算）
function walls(posts) {
  const today = ymd(new Date())
  const used = {}
  posts.forEach((p) => { used[p.topicId] = 1 })
  return (state.events || []).filter((e) => e.date < today && !e.cancelled)
    .sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))
    .filter((e, i) => i < 3 || used['w-' + e.id])
    .map((e) => ({ id: 'w-' + e.id, kind: 'event', eventId: e.id, title: `${qt(e.title)}现场`, desc: '活动结束后的照片墙，来过的人都可以发。', at: e.date }))
}
export function gTopics() {
  const mode = gMode()
  if (mode === 'demo') return state.topics
  const own = mode === 'local' || state.kind === 'own' ? state.topics || [] : (G[state.sid] || {}).topics || []
  const weekly = own.filter((t) => t.kind === 'weekly'), rest = own.filter((t) => t.kind !== 'weekly' && t.kind !== 'event')
  return [...weekly, ...walls(gPosts()), ...rest]
}
export const gTopic = (id) => (id ? gTopics().find((t) => t.id === id) || null : null)
export const gWeekly = () => gTopics().find((t) => t.kind === 'weekly') || null
export const gCount = (tid) => gPosts().filter((p) => p.topicId === tid && !p.hidden && p.st !== 'no').length

// 能不能进小组。'' = 能；示例空间：'join' = 还没加入社群；
// 真实空间：'gate' = 还不是成员（报名一场活动或约一次到访就能进）；'wait' = 报名还在路上；
// 'off' = 主理人还没连上云（还在用旧版本）；'gone' = 空间不在了；'load' = 正在问云上
export function gGate() {
  const mode = gMode()
  if (mode === 'demo') return state.role === 'guest' ? 'join' : ''
  if (hostHere()) return ''
  if (mode === 'local') return me.value ? '' : 'gate'
  const c = G[state.sid]
  if (state.gone || (c && c.gone)) return 'gone'
  if (state.cloud === 0 || (c && c.unknown)) return 'off'
  if (!me.value) return 'gate'
  if (c && c.member) return ''
  if (c && c.member === false) return state.g.out.some((o) => o.sid === state.sid && (o.t === 'join' || o.t === 'book')) ? 'wait' : 'gate'
  return 'load'
}

// 「12月3日」「今天 14:05」：示例数据里的日期原样显示
export function gWhen(at) {
  if (typeof at !== 'number') return at || ''
  if (!at) return ''
  const t = new Date(at), now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  if (ymd(t) === ymd(now)) return `今天 ${pad(t.getHours())}:${pad(t.getMinutes())}`
  const md = `${t.getMonth() + 1}月${t.getDate()}日`
  return t.getFullYear() === now.getFullYear() ? md : `${t.getFullYear()}年${md}`
}
// 主理人发的、回的：写空间的名字（旁边再标「主理人」），不写两遍「主理人」
const hostName = () => shortName(state.space && state.space.name) || '主理人'
export const gWho = (x) => (x.host ? hostName() : x.name || '社群成员')
export const gCanDel = (p) => !!p && (hostHere() || p.mine)

// ---------- 写 ----------
const localPost = (id) => (state.posts || []).find((p) => p.id === id) || null
const myName = () => (hostHere() ? '' : me.value ? me.value.name : '')

// 发一篇。images：[{ src, ratio }]（示例空间里没选照片时，页面给一张生成的插画）
export function gCreate({ topicId, text, images }) {
  const mode = gMode()
  text = String(text || '').trim()
  images = images || []
  if (mode === 'demo') {
    const p = createPost({ topicId, text, images })
    return p ? { ok: true, id: p.id } : { ok: false, msg: '请先加入社群' }
  }
  if (!hostHere() && !me.value) return { ok: false, msg: '先报名一场活动，或者约一次到访' }
  if (!text && !images.length) return { ok: false, msg: '写点什么，或者选几张照片' }
  const id = newPid(), at = Date.now(), imgs = images.slice(0, 9).map((m) => ({ src: m.src, ratio: Number(m.ratio) || 1.25 }))
  if (mode === 'local') {
    if (!state.posts) state.posts = []
    state.posts.unshift({ id, topicId: topicId || '', text, images: imgs, name: myName(), host: hostHere(), mine: true, nl: 0, liked: false, featured: false, hidden: false, at, comments: [] })
    return { ok: true, id }
  }
  markOp({ t: 'post', sid: state.sid, pid: id, topic: topicId || '', text, imgs, name: myName(), at })
  return { ok: true, id }
}

export function gLike(id) {
  const mode = gMode()
  if (mode === 'demo') { const p = postById(id); if (p) toggleLike(p); return }
  if (!hostHere() && !me.value) return
  if (mode === 'local') { const p = localPost(id); if (p) { p.liked = !p.liked; p.nl = Math.max(0, (p.nl || 0) + (p.liked ? 1 : -1)) } return }
  const v = gPost(id)
  if (!v || v.st) return
  // 还没发出去的那一下点赞不用发了，只发最后的结果
  dropOps((o) => o.t === 'like' && o.sid === state.sid && o.pid === id)
  markOp({ t: 'like', sid: state.sid, pid: id, on: !v.liked })
}

// 评论。re = 回复谁：{ name, id }（id 只有示例空间用）
export function gComment(id, text, re) {
  const mode = gMode()
  text = String(text || '').trim()
  if (!text) return false
  if (mode === 'demo') { const p = postById(id); if (!p) return false; addComment(p, text, re ? re.id : ''); return true }
  if (!hostHere() && !me.value) return false
  const c = { id: newCid(), name: myName(), host: hostHere(), mine: true, text: text.slice(0, 300), re: re ? re.name : '', at: Date.now() }
  if (mode === 'local') { const p = localPost(id); if (!p) return false; p.comments.push(c); return true }
  markOp({ t: 'comment', sid: state.sid, pid: id, cid: c.id, text: c.text, re: c.re, name: c.name, at: c.at })
  return true
}
export const gCanDelCm = (c) => !!c && (hostHere() || c.mine)

export function gUncomment(pid, cid) {
  const mode = gMode()
  if (mode === 'demo' || mode === 'local') {
    const p = mode === 'demo' ? postById(pid) : localPost(pid)
    const i = p ? p.comments.findIndex((c) => c.id === cid) : -1
    if (i >= 0) p.comments.splice(i, 1)
    return
  }
  const sid = state.sid
  // 没发出去的那条：从手机上拿掉就好
  if ((state.gbad || []).some((b) => b.t === 'comment' && b.cid === cid)) { state.gbad = state.gbad.filter((b) => !(b.t === 'comment' && b.cid === cid)); return }
  // 还排着没发：不用发了（正在发的那一条拿不掉，等它发完再删）
  const q = state.g.out.find((o) => o.t === 'comment' && o.sid === sid && o.cid === cid)
  if (q && !q.fly) { dropOps((o) => o === q); return }
  markOp({ t: 'uncomment', sid, pid, cid })
}

export function gUnpost(pid) {
  const mode = gMode()
  if (mode === 'demo' || mode === 'local') {
    const i = (state.posts || []).findIndex((p) => p.id === pid)
    if (i >= 0) state.posts.splice(i, 1)
    return
  }
  const sid = state.sid
  const bad = (state.gbad || []).find((b) => b.t === 'post' && b.pid === pid)
  if (bad) {
    ;(bad.imgs || []).forEach((m) => dropLocal(m.src))
    state.gbad = state.gbad.filter((b) => b !== bad && b.pid !== pid)
    return
  }
  const q = state.g.out.find((o) => o.t === 'post' && o.sid === sid && o.pid === pid)
  if (q && !q.fly) {
    // 还没发出去的帖子：连同它的照片和排着的评论、点赞一起拿掉，云上从来不知道它
    ;(q.imgs || []).forEach((m) => dropLocal(m.src))
    dropOps((o) => o.sid === sid && o.pid === pid)
    return
  }
  dropOps((o) => o.sid === sid && o.pid === pid && ['like', 'comment', 'uncomment', 'pmod'].includes(o.t))
  state.gbad = (state.gbad || []).filter((b) => b.pid !== pid)
  markOp({ t: 'unpost', sid, pid })
}

// 主理人：精选 / 隐藏。f = { featured } 或 { hidden }
export function gFlag(pid, f) {
  if (!hostHere()) return
  const mode = gMode()
  if (mode === 'demo' || mode === 'local') {
    const p = mode === 'demo' ? postById(pid) : localPost(pid)
    if (p) Object.assign(p, f)
    return
  }
  const v = gPost(pid)
  if (!v || v.st) return
  const feat = f.featured !== undefined ? !!f.featured : v.featured, hid = f.hidden !== undefined ? !!f.hidden : v.hidden
  dropOps((o) => o.t === 'pmod' && o.sid === state.sid && o.pid === pid)
  markOp({ t: 'pmod', sid: state.sid, pid, feat, hid })
}

// 主理人开话题 / 发本周一问：真实空间里跟着空间资料发到云上
export function gNewTopic(d) {
  const t = createTopic(d)
  touchSpace()
  return t
}
