// 月光标本（0.24 起）：活动开始以后，主理人挑一张照片、写一句给大家的话（还可以给某一位写一句），送给签到过的人。
// 连着云的真实空间：标本在云上（cloudfunctions/wm/core.js 的 keepSend / keepGet），这里是这台手机上的一份：
//   K.m['sid.eid'] = 我收到的那一份（客人）{ sid, eid, title, space, date, time, photo, line, note, name, at, upd, hide }
//   K.h['sid.eid'] = 我送出去的那一份（主理人）{ photo, line, at, upd, title, date, time, to: [{ rid, name, note, at }] }
//   K.d['sid.eid'] = 主理人还没送出去的草稿 { photo, line, notes: { 名单那一行的编号: 字 }, at }
//   K.t['sid.eid'] = 上次问云的时间（同一场一分钟内不重复问）
//   K.p['sid.eid'] = 客人刚藏起来（true）或放回来（false）、还没告诉云的（sync.js 的 khide 发出去以后拿掉）
// 不放进 state：state 整个存在一个存储键里（微信限每个键 1 MB）。
// 示例空间（不连云）的标本记在活动自己身上：ev.keep = { photo, line, notes: { 成员编号: 字 }, at, upd }。
// 这个文件不引用 store/index.js（index.js 以后也许要用它，不能绕成一圈）。
import { reactive } from 'vue'
import { call, upload, isLocalFile, cloudOn, dropLocal } from './cloud'

const KKEY = 'edgen-keep'
export const KEEP_LINE = 40
const GAP = 60000

function load() {
  const out = { m: {}, h: {}, d: {}, t: {}, p: {}, all: 0 }
  try {
    const raw = uni.getStorageSync(KKEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object') ['m', 'h', 'd', 'p'].forEach((k) => { if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) out[k] = o[k] })
  } catch (e) {}
  return out
}
export const K = reactive(load())

// 只留最近的：收到的 300 份（「我的标本」一次也最多取这么多）、送出去的 60 份、草稿 20 份
const CAP = { m: 300, h: 60, d: 20 }
let saveT = null
function save() {
  if (saveT) clearTimeout(saveT)
  saveT = setTimeout(() => {
    saveT = null
    try {
      Object.keys(CAP).forEach((part) => {
        const o = K[part], keys = Object.keys(o)
        if (keys.length <= CAP[part]) return
        keys.sort((a, b) => ((o[b].upd || o[b].at || 0) - (o[a].upd || o[a].at || 0))).slice(CAP[part]).forEach((k) => delete o[k])
      })
      uni.setStorageSync(KKEY, JSON.stringify({ m: K.m, h: K.h, d: K.d, p: K.p }))
    } catch (e) {}
  }, 200)
}

const kk = (sid, eid) => sid + '.' + eid
export const myKeep = (sid, eid) => K.m[kk(sid, eid)] || null
export const hostKeep = (sid, eid) => K.h[kk(sid, eid)] || null
export const draftOf = (sid, eid) => K.d[kk(sid, eid)] || null
export function setDraft(sid, eid, d) {
  K.d[kk(sid, eid)] = { photo: d.photo || '', line: String(d.line || ''), notes: { ...(d.notes || {}) }, at: Date.now() }
  save()
}
export function dropDraft(sid, eid) {
  const k = kk(sid, eid)
  if (K.d[k]) { delete K.d[k]; save() }
}
// 草稿里还在用的手机上的照片（打开小程序时清理照片文件，别把它们删了）
export const draftFiles = () => Object.values(K.d).map((d) => d && d.photo).filter(isLocalFile)

// 问云的结果：一份 / null = 云上说没有 / undefined = 这次没问成（没网、云端没更新、示例空间）
async function ask(sid, eid, force) {
  if (!cloudOn() || !sid || !eid) return undefined
  const k = kk(sid, eid)
  if (!force && Date.now() - (K.t[k] || 0) < GAP) return undefined
  K.t[k] = Date.now()
  const r = await call('keepGet', { sid, eid })
  if (!r.ok) { delete K.t[k]; return undefined }
  return r
}
// 客人：看一眼云上有没有送给我的那一份
export async function fetchMyKeep(sid, eid, force) {
  const r = await ask(sid, eid, force)
  if (!r) return r === undefined ? undefined : null
  const k = kk(sid, eid)
  if (r.host) { putHost(k, r.keep); return null }
  if (r.keep) {
    const v = withPending(k, r.keep)
    if (JSON.stringify(K.m[k] || null) !== JSON.stringify(v)) { K.m[k] = v; save() }
  } else if (K.m[k]) { delete K.m[k]; save() }
  return r.keep ? K.m[k] : null
}
// 藏起来、放回来还没告诉云的：以手机上的为准
function withPending(k, v) { return k in K.p ? { ...v, hide: !!K.p[k] } : v }

// ---------- 我的标本（0.24 起）：各家空间送给我的，按我的微信一次取齐 ----------
// 换了手机、删过小程序、空间不在这台手机上了，都找得回来。云上没有了的（主理人撤销了签到）这里也拿掉。
// 回答：true = 取到了；false = 这次没取成（没网、云端没更新、网页演示）
const GAP_ALL = 30000
export async function fetchMyKeeps(force) {
  if (!cloudOn()) return false
  if (!force && Date.now() - K.all < GAP_ALL) return false
  K.all = Date.now()
  const r = await call('keeps', {})
  if (!r.ok || !Array.isArray(r.keeps)) { K.all = 0; return false }
  const m = {}
  r.keeps.forEach((x) => { if (x && x.sid && x.eid) m[kk(x.sid, x.eid)] = withPending(kk(x.sid, x.eid), x) })
  if (JSON.stringify(m) !== JSON.stringify(K.m)) { K.m = m; save() }
  return true
}
// 客人：藏起来 / 放回来，先记在手机上（云那边由 sync.js 排队去说）
export function setHide(sid, eid, on) {
  const k = kk(sid, eid)
  K.p[k] = !!on
  if (K.m[k]) K.m[k] = { ...K.m[k], hide: !!on }
  save()
}
// 云那边已经知道了（或者那一份已经不在了）：不用再记着
export function hideSent(sid, eid, on) {
  const k = kk(sid, eid)
  if (k in K.p && K.p[k] === !!on) { delete K.p[k]; save() }
}
export const pendingHides = () => Object.keys(K.p).map((k) => { const i = k.indexOf('.'); return { sid: k.slice(0, i), eid: k.slice(i + 1), on: !!K.p[k] } })

// 按季节分组，最近的在前：春 3–5 月，夏 6–8 月，秋 9–11 月，冬 12–2 月（跨年的冬天记成「2026–27 冬」）
const SEASONS = [['spring', '春'], ['summer', '夏'], ['autumn', '秋'], ['winter', '冬']]
export function seasonOf(date) {
  const m = /^(\d{4})-(\d\d)-\d\d$/.exec(String(date || ''))
  if (!m) return { key: '0', en: 'earlier', zh: '更早' }
  let y = Number(m[1])
  const mo = Number(m[2])
  if (mo <= 2) y -= 1
  const i = mo >= 3 && mo <= 5 ? 0 : mo >= 6 && mo <= 8 ? 1 : mo >= 9 && mo <= 11 ? 2 : 3
  const zh = i === 3 ? `${y}–${String((y + 1) % 100).padStart(2, '0')} ${SEASONS[i][1]}` : `${y} ${SEASONS[i][1]}`
  return { key: `${y}-${i}`, en: SEASONS[i][0], zh }
}
const whenOf = (k) => `${k.date || ''} ${k.time || ''}`
export function bySeason(list) {
  const sorted = list.slice().sort((a, b) => (whenOf(a) < whenOf(b) ? 1 : whenOf(a) > whenOf(b) ? -1 : (b.at || 0) - (a.at || 0)))
  const out = []
  sorted.forEach((k) => {
    const s = seasonOf(k.date)
    const last = out[out.length - 1]
    if (last && last.key === s.key) last.list.push(k)
    else out.push({ ...s, list: [k] })
  })
  return out
}
// 主理人：取回送出去的那一份（换了手机、在别的手机上改过）
export async function fetchHostKeep(sid, eid, force) {
  const r = await ask(sid, eid, force)
  if (!r) return r === undefined ? undefined : null
  if (!r.host) return null
  putHost(kk(sid, eid), r.keep)
  return r.keep || null
}
function putHost(k, v) {
  if (v) { if (JSON.stringify(K.h[k] || null) !== JSON.stringify(v)) { K.h[k] = v; save() } }
  else if (K.h[k]) { delete K.h[k]; save() }
}

// 主理人：送出去。第一次送、改了照片或者话、补送给后来签到的人、撤回照片，都是这一个：每次按现在签到的人送一遍。
// photo：'' = 不放照片；手机上的文件（先传到云存储 keeps/<sid>/）；cloud://（照片墙上的，或者已经传过的）。
// 回答云端的话：{ ok, keep, skip, plus } 或 { ok: false, code, msg }（code 'nofile' = 照片在手机上找不到了，'net' = 没网）
export async function sendKeep(sid, eid, { photo, line, notes }) {
  if (!cloudOn()) return { ok: false, code: 'off' }
  const k = kk(sid, eid)
  let ph = photo || ''
  if (isLocalFile(ph)) {
    const up = await upload(ph, `keeps/${sid}/${eid}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`)
    if (!up.ok) return { ok: false, code: up.code === 'nofile' ? 'nofile' : 'net' }
    // 草稿记下传上去的编号：这次没送成，再送时不用重传
    const d = K.d[k]
    if (d && d.photo === ph) { d.photo = up.fileID; save() }
    ph = up.fileID
  }
  const r = await call('keepSend', { sid, eid, photo: ph, line: String(line || '').slice(0, 80), notes: notes || {} })
  if (r.ok) {
    K.h[k] = r.keep
    K.t[k] = Date.now()
    if (K.d[k]) { if (isLocalFile(photo)) dropLocal(photo); delete K.d[k] }
    save()
  }
  return r
}

// 云端没送成的原因（给主理人看的）。who = 名单那一行的编号 → 名字
export function keepWhy(r, who) {
  const code = r && r.code
  if (code === 'risky') return r.msg === 'line' ? '给大家的那句没有通过微信的内容检查，改一改再送' : `写给${(who && who(r.msg)) || '某一位'}的那句没有通过微信的内容检查，改一改再送`
  return ({
    early: '活动开始以后才能送', nobody: '还没有人签到。签到过的人才会收到', gone: '这场活动已经删掉了', unknown: '这场活动还没传到云上',
    photo: '这张照片没复制成，换一张试试', nofile: '这张照片在手机上找不到了，重新选一张', denied: '只有主理人能送',
    bad: '云端还没更新，过一阵再试', off: '要连上云才能送到客人手里', busy: '云端正忙，等一下再试',
  })[code] || '网络不太好，等一下再试'
}

// ---------- 示例空间：标本记在活动身上 ----------
// to = 收到的成员编号（签到过的）；notes = { 成员编号: 写给 TA 的话 }；hid = 自己藏起来的成员编号
export function sampleSend(ev, { photo, line, notes, to }) {
  const at = ev.keep && ev.keep.at ? ev.keep.at : Date.now()
  const hid = ev.keep && Array.isArray(ev.keep.hid) ? ev.keep.hid.filter((x) => (to || []).includes(x)) : []
  ev.keep = { photo: photo || '', line: String(line || '').slice(0, KEEP_LINE), notes: { ...(notes || {}) }, to: (to || []).slice(), hid, at, upd: Date.now() }
}
// 示例空间里「我」收到的那几份（和云上给客人的那一份长得一样，多一个 demo = 活动编号）
export function sampleMine(events, mid, spaceName) {
  if (!mid) return []
  return (events || []).filter((e) => e.keep && (e.keep.to || []).includes(mid)).map((e) => ({
    demo: e.id, title: e.title, space: spaceName, date: e.date, time: e.time, photo: e.keep.photo || '', line: e.keep.line || '',
    note: (e.keep.notes || {})[mid] || '', at: e.keep.at || 0, upd: e.keep.upd || 0, hide: (e.keep.hid || []).includes(mid),
  }))
}
export function sampleHide(ev, mid, on) {
  if (!ev || !ev.keep || !mid) return
  const hid = (ev.keep.hid || []).filter((x) => x !== mid)
  if (on) hid.push(mid)
  ev.keep.hid = hid
}
