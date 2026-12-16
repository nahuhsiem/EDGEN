// 报名时回答主理人的那个问题（0.24 起）：回答在这台手机上的一份。
// 回答不放进 state：state 整个存在一个存储键里，微信限每个键 1 MB；一场活动几百个人的回答，会把名单、票这些要紧的东西拖得存不下。
// 这里按活动各记一份 A['sid.eid'] = { m, r, at }：
//   m = 我自己的回答（客人）{ t: 字, st: '' 发好了 | 'up' 还在发 | 'no' 没送到, why: 原因 }；
//   r = 主理人看到的全部回答 { 名单那一行的编号: 字 }（云上取回来的）；at = 最近一次用到的时间（只留最近的几十场）。
// 示例空间和「用朋友的眼睛看」不连云，回答直接记在名单那一行上（reg.ans），不经过这里。
// 这个文件不引用别的 store 文件（index.js、sync.js 都要用它，不能绕成一圈）。
import { reactive } from 'vue'

const AKEY = 'edgen-ans'
const KEEP = 40

function load() {
  try {
    const raw = uni.getStorageSync(AKEY)
    const o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (o && typeof o === 'object' && !Array.isArray(o)) return o
  } catch (e) {}
  return {}
}
export const A = reactive(load())

let saveT = null
function save() {
  if (saveT) clearTimeout(saveT)
  saveT = setTimeout(() => {
    saveT = null
    try {
      const keys = Object.keys(A).sort((a, b) => (A[b].at || 0) - (A[a].at || 0))
      keys.slice(KEEP).forEach((k) => delete A[k])
      uni.setStorageSync(AKEY, JSON.stringify(A))
    } catch (e) {}
  }, 300)
}
const key = (sid, eid) => sid + '.' + eid
function slot(sid, eid) {
  const k = key(sid, eid)
  if (!A[k]) A[k] = { m: null, r: {}, at: 0 }
  A[k].at = Date.now()
  return A[k]
}

// 我的回答（客人）。没有就是 null
export const mineOf = (sid, eid) => (A[key(sid, eid)] && A[key(sid, eid)].m) || null
export function setMine(sid, eid, t, st, why) {
  const s = slot(sid, eid)
  s.m = { t: String(t || ''), st: st || '', why: why || '' }
  save()
}
// 云上说我写的是什么（换了手机、或者别的手机上改过）
export function mineFromCloud(sid, eid, t) {
  const cur = mineOf(sid, eid)
  t = String(t || '')
  // 没送到的那句留在手机上，连同原因，等本人再改（云上还是之前那句）
  if (cur && cur.st === 'no') return
  if (cur && cur.t === t && !cur.st) return
  if (!cur && !t) return
  setMine(sid, eid, t, '')
}
export function mineStatus(sid, eid, st, why) {
  const cur = mineOf(sid, eid)
  if (!cur) return
  if (cur.st === st && (cur.why || '') === (why || '')) return
  cur.st = st
  cur.why = why || ''
  save()
}

// 主理人：一场活动的全部回答，以云上的名单为准
export function rowsIn(sid, eid, rows) {
  if (!Array.isArray(rows)) return
  const next = {}
  rows.forEach((row) => { if (row && row.rid && row.ans) next[row.rid] = String(row.ans) })
  const cur = A[key(sid, eid)]
  if (!cur && !Object.keys(next).length) return
  if (cur && JSON.stringify(cur.r || {}) === JSON.stringify(next)) return
  slot(sid, eid).r = next
  save()
}
export const rowAnswer = (sid, eid, rid) => (rid && A[key(sid, eid)] && A[key(sid, eid)].r && A[key(sid, eid)].r[rid]) || ''
// 一场活动不在了：它的回答也不用留
export function forget(sid, eid) {
  const k = key(sid, eid)
  if (A[k]) { delete A[k]; save() }
}
