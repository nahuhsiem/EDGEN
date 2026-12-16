// 小组（0.22 起）：云上的帖子在这台手机上的一份。
// 帖子不放进 state：state 整个存在一个存储键里，微信限每个键 1 MB；帖子一多，会把名单、票这些要紧的东西拖得一起存不下。
// 这里按空间各记一份 G[sid] = { posts, topics, member, unknown, gone, seen }，posts 是给页面看的样子（viewOf）。
// 另外存一份删减过的到 edgen-grp（最近看过的三家，每家最近的几十篇），下次打开小程序先拿它垫着，云上的回来再换。
// 这个文件不引用别的 store 文件（index.js、sync.js 都要用它，不能绕成一圈）。
import { reactive } from 'vue'

const GKEY = 'edgen-grp'
const KEEP_SPACES = 3, KEEP_CMS = 20, KEEP_CHARS = 80000

function load() {
  try {
    const raw = uni.getStorageSync(GKEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object' && !Array.isArray(o)) return o
  } catch (e) {}
  return {}
}
export const G = reactive(load())

// 存一份删减过的（过一会儿再存，连着改好几下只存一次）。存不下也不要紧：只是下次打开时先空着，等云上的
let saveT = null
function save() {
  if (saveT) clearTimeout(saveT)
  saveT = setTimeout(() => {
    saveT = null
    try {
      const sids = Object.keys(G).sort((a, b) => (G[b].seen || 0) - (G[a].seen || 0)).slice(0, KEEP_SPACES)
      let text = '{}'
      for (const n of [40, 20, 10, 4, 0]) {
        const out = {}
        sids.forEach((sid) => {
          const c = G[sid]
          out[sid] = { ...c, posts: (c.posts || []).slice(0, n).map((p) => ({ ...p, comments: (p.comments || []).slice(-KEEP_CMS) })) }
        })
        text = JSON.stringify(out)
        if (text.length <= KEEP_CHARS) break
      }
      uni.setStorageSync(GKEY, text)
    } catch (e) {}
  }, 600)
}

// 云上回答里的一篇帖子 → 页面看的样子（和示例空间的帖子用同一套字段名）
export function viewOf(v) {
  return {
    id: v.pid, topicId: v.topic || '', text: v.text || '',
    images: (v.imgs || []).map((m) => ({ src: m.f, ratio: Number(m.r) || 1.25 })),
    name: v.name || '', host: !!v.host, mine: !!v.mine, nl: Number(v.nl) || 0, liked: !!v.liked,
    featured: !!v.feat, hidden: !!v.hid, at: Number(v.at) || 0,
    comments: (v.cms || []).map((c) => ({ id: c.cid, name: c.name || '', host: !!c.host, mine: !!c.mine, text: c.text || '', re: c.re || '', at: Number(c.at) || 0 })),
  }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const slot = (sid) => G[sid] || (G[sid] = { posts: [], topics: [], member: null })

// 一家空间的小组整个换成云上的（只改真的变了的那几样，页面不用白白重画）
export function setGroup(sid, patch) {
  const c = slot(sid)
  Object.keys(patch).forEach((k) => { if (!same(c[k], patch[k])) c[k] = patch[k] })
  c.seen = Date.now()
  save()
}
// 发帖、评论、点赞之后，云上带回来这一篇改完的样子：换掉手机上的那一篇（没有就按时间插进去）
export function putPost(sid, v) {
  if (!v || !v.pid) return
  const c = slot(sid)
  // 云上收下了我发的东西：我当然是这里的成员
  if (c.member !== true) c.member = true
  const p = viewOf(v), list = c.posts || (c.posts = [])
  const i = list.findIndex((x) => x.id === p.id)
  if (i >= 0) { if (!same(list[i], p)) list.splice(i, 1, p) }
  else {
    const j = list.findIndex((x) => (x.at || 0) < p.at)
    list.splice(j < 0 ? list.length : j, 0, p)
  }
  save()
}
export function dropCached(sid, pid) {
  const c = G[sid]
  const i = c && c.posts ? c.posts.findIndex((x) => x.id === pid) : -1
  if (i >= 0) { c.posts.splice(i, 1); save() }
}
export function dropCachedCm(sid, pid, cid) {
  const c = G[sid]
  const p = c && c.posts ? c.posts.find((x) => x.id === pid) : null
  const i = p ? p.comments.findIndex((x) => x.id === cid) : -1
  if (i >= 0) { p.comments.splice(i, 1); save() }
}
// 这家空间从手机上拿掉了：它的小组也不留
export function forgetGroup(sid) {
  if (G[sid]) { delete G[sid]; save() }
}
