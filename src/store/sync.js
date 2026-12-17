// 云同步：把本机排着的改动发到云上，再把云上的最新情况取回来。
// 三条规矩：
//  1. 本机永远先改、先存。云只是让别的手机也看得到：断网、云端出错都不耽误用，改动排着队，网好了自己补上。
//  2. 主理人这边，一场活动的名单以云上的为准（朋友是直接往云上报名的）；
//     客人这边，自己那张票以云上那一行为准（是不是候补、票号是多少）。
//  3. 「用朋友的眼睛看」和网页演示从不碰云（markOp 不排队，这里也不取）。
// 这个文件只管「发」和「取」；每一种请求在云上怎么判断，见 cloudfunctions/wm/core.js。
import { reactive } from 'vue'
import { state, markOp, dropOps, onMark, myGid, newRid, newMemberIn, addPiece, adoptOwn, removeSpace, ymd, qt } from './index'
import { TEMPLATES } from './templates'
import { cloudOn, call, upload, online, isLocalFile, isCloudFile, dropLocal } from './cloud'
import { setGroup, putPost, dropCached, dropCachedCm, viewOf } from './gcache'
import { miniOf } from './mini'
import { mineOf, mineFromCloud, mineStatus, rowsIn } from './answers'
import { iceData } from './icebreak'
import { fetchMyKeeps, setHide, hideSent, pendingHides } from './keep'

// 给页面看的状态：on = 这台手机连着云；bad = 最近一次没发出去（多半是没网）
export const net = reactive({ on: false, bad: false, at: 0 })

const isRealKind = (k) => k === 'own' || k === 'remote'
// 一家空间现在放在哪：正开着的就是 state 本身，收起来的在 state.g.shelf 里。预览用的临时空间不算
const worldOf = (sid) => (state.sid === sid && isRealKind(state.kind) && !state.preview ? state : state.g.shelf[sid] || null)
const eventOf = (w, eid) => (w && w.events ? w.events.find((e) => e.id === eid) : null) || null
const queued = (test) => state.g.out.some(test)
const ROSTER = ['add', 'remove', 'check', 'mark']
const rosterBusy = (sid, eid) => queued((o) => o.sid === sid && o.eid === eid && ROSTER.includes(o.t))
// 页面用：我这场的报名是不是还排着队没发出去
export const joinQueued = (sid, eid) => queued((o) => o.t === 'join' && o.sid === sid && o.eid === eid)

// ---------- 发到云上的内容（发送的那一刻才取，所以总是最新的） ----------
// keep = 这次不带封面，云上原来那张不动（手机上的照片还没传上去的时候）。封面只发云上的编号（cloud://…）
function spaceData(w, keep) {
  const s = w.space
  const d = { sid: w.sid, type: w.type, openDays: w.openDays, space: { name: s.name, district: s.district || '', districtName: s.districtName || '', area: s.area || '', address: s.address || '',
    hours: s.hours || '', intro: s.intro || '', cover: keep ? '' : coverOut(s.cover), x: s.x, y: s.y, placed: !!s.placed, mini: miniOf(s.mini) }, book: bookData(w), topics: topicsData(w) }
  if (keep) d.keepCover = true
  return d
}
// 小组的话题（0.22 起跟着空间资料一起发）：主理人开的话题和本周一问。活动的「现场」照片墙不发，各台手机按活动自己算
const topicsData = (w) => (w.topics || []).filter((t) => t && t.kind !== 'event' && t.id && String(t.title || '').trim())
  .map((t) => ({ id: t.id, kind: t.kind === 'weekly' ? 'weekly' : 'theme', title: String(t.title).trim(), desc: t.desc || '', at: t.at || '' }))
// 预约设置：预约项目、预约须知、是不是预约制（0.21 起跟着空间资料一起发）
const BT_KEYS = ['id', 'name', 'desc', 'duration', 'slots', 'capacity', 'unit', 'maxParty', 'approval', 'advanceHours', 'horizonDays', 'enabled']
function bookData(w) {
  const types = (w.bookingTypes || []).map((t) => {
    const o = {}
    BT_KEYS.forEach((k) => { if (t[k] !== undefined) o[k] = k === 'slots' ? [...t[k]] : t[k] })
    if (!String(o.name || '').trim()) o.name = '预约' // 名字正删空了：云上先用这个，不然这个项目在朋友那边会消失
    return o
  })
  return { types, note: w.space.bookingNote || '', appt: !!w.space.appointmentOnly }
}
// 键的顺序不算的 JSON（云上的数据库读回来时键的顺序可能变）
const stable = (v) => (Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v))
// suit = 这场适合谁，ask = 想问来的人一个问题，ice = 破冰卡的设置，kp = 留念票的设置
// （0.24 起；旧的云函数不认得、也不会带回来，手机上的照旧留着）
const EV_FIELDS = ['title', 'date', 'time', 'place', 'capacity', 'price', 'membersOnly', 'allowPlusOne', 'desc', 'suit', 'ask', 'ice', 'kp']
// 留念票：{ price, what, n }，不提供就是 null
const kpData = (e) => (e && e.kp && Number(e.kp.n) > 0 ? { price: Number(e.kp.price) || 0, what: String(e.kp.what || ''), n: Number(e.kp.n) } : null)
function eventData(e, keep) {
  return { title: e.title, date: e.date, time: e.time, place: e.place, capacity: e.capacity, price: e.price, membersOnly: !!e.membersOnly, allowPlusOne: !!e.allowPlusOne, desc: e.desc || '',
    suit: e.suit || '', ask: e.ask || '', ice: iceData(e), kp: kpData(e), cover: keep ? '' : coverOut(e.cover) }
}
const coverOut = (c) => (isCloudFile(c) ? c : '')
// 这位是谁带来的。本机记的是邀请码或「by:名字」，云上只记名字
function byOf(w, m) {
  const code = String(m.referredBy || '')
  if (code.slice(0, 3) === 'by:') return code.slice(3)
  const p = code ? w.members.find((x) => x.inviteCode === code) : null
  return p ? p.name : ''
}
// 反过来：云上说是某某带来的，本机名单上有这个人就连到 TA 身上
function refOf(w, by) {
  const p = by ? w.members.find((x) => x.name === by) : null
  return p ? p.inviteCode : by ? 'by:' + by : ''
}
function rowData(w, reg) {
  const m = w.members.find((x) => x.id === reg.memberId)
  if (!m) return null
  if (!reg.rid) reg.rid = newRid()
  return { rid: reg.rid, gid: m.gid || '', name: m.name, plusOne: !!reg.plusOne, status: reg.status, code: reg.code, checkedIn: !!reg.checkedIn, by: byOf(w, m),
    kp: reg.kp || reg.kw || reg.kx ? 1 : 0, paid: reg.paid ? 1 : 0, gave: reg.gave ? 1 : 0 }
}
// 名单上一行的留念票、付款、给了没有，以云上的为准（旧的云函数不带这几项：不动）
const KP_KEYS = ['kp', 'kw', 'kx', 'paid', 'gave']
function kpRowIn(reg, row) {
  if (!reg || !row || row.kp === undefined) return
  KP_KEYS.forEach((k) => { if (row[k]) { if (reg[k] !== 1) reg[k] = 1 } else if (reg[k] !== undefined) delete reg[k] })
}

// ---------- 把云上的东西落到本机 ----------
function seatsIn(ev, s) {
  if (!s) return
  if (!ev.seats) ev.seats = { used: s.used, wait: s.wait, cap: s.cap }
  else ['used', 'wait', 'cap'].forEach((k) => { if (ev.seats[k] !== s[k]) ev.seats[k] = s[k] })
  // 留念票还有没有（0.24 起；只说有没有）
  if (s.kpLeft !== undefined) { if (ev.seats.kpLeft !== s.kpLeft) ev.seats.kpLeft = s.kpLeft }
  else if (ev.seats.kpLeft !== undefined) delete ev.seats.kpLeft
}
// 云上的封面落到手机上：以云上的为准（主理人在另一台手机上换了、去掉了，这里跟着变）。
// 例外：主理人这台手机上刚选、还没传上去的照片（手机上的文件），别让云上原来那张把它盖掉
function coverIn(h, c) {
  c = isCloudFile(c) ? c : ''
  if (isLocalFile(h.cover)) return
  if (h.keepCover) delete h.keepCover
  if (h.cover !== c) h.cover = c
}
function eventIn(ev, d) {
  EV_FIELDS.forEach((k) => {
    if (d[k] === undefined) return
    // 破冰卡的设置是一个小对象：内容一样就不换（不然每次取回来都算改过）
    if (k === 'ice') { const v = iceData(d); if (stable(v) !== stable(ev.ice === undefined ? null : iceData(ev))) ev.ice = v; return }
    if (k === 'kp') { const v = kpData(d); if (stable(v) !== stable(kpData(ev))) ev.kp = v; return }
    if (ev[k] !== d[k]) ev[k] = d[k]
  })
  coverIn(ev, d.cover)
}
function spaceIn(w, r, own) {
  const s = r.space || {}
  const keys = own ? ['name', 'district', 'districtName', 'area', 'address', 'hours', 'intro', 'x', 'y', 'placed'] : ['name', 'district', 'address', 'hours', 'intro', 'x', 'y']
  keys.forEach((k) => { if (s[k] !== undefined && w.space[k] !== s[k]) w.space[k] = s[k] })
  // 自家小程序的链接（0.23 起）：云上没有这一项（旧的云函数）就不动；null = 主理人拿掉了
  if (s.mini !== undefined) { const m = miniOf(s.mini); if (JSON.stringify(miniOf(w.space.mini)) !== JSON.stringify(m)) w.space.mini = m }
  coverIn(w.space, s.cover)
  if (TEMPLATES[r.type] && w.type !== r.type) w.type = r.type
  if (Array.isArray(r.openDays) && r.openDays.length && JSON.stringify(w.openDays) !== JSON.stringify(r.openDays)) w.openDays = r.openDays
  if (r.book) bookIn(w, r.book, own)
  if (own && r.topics) topicsIn(w, r.topics)
  const p = state.g.pieces.find((x) => x.sid === w.sid)
  if (p) { if (p.name !== w.space.name) p.name = w.space.name; if (p.type !== w.type) p.type = w.type }
}

// 云上的预约设置落到手机上（主理人在另一台手机上改了的；朋友那边能约的项目和时段）
// 主理人：只有云上那份和这台手机上次发上去（或收下来）的不一样，才是别处改过的，才落下来。
// 不然云上收拾过的那份会盖掉正在改的（比如名字删空了、正要重写）
function bookIn(w, b, own) {
  if (!Array.isArray(b.types)) return
  if (own) { const sig = stable(b); if (w.bookSig === sig) return; w.bookSig = sig }
  const types = b.types.map((t) => ({ ...t, slots: [...(t.slots || [])], membersOnly: false }))
  if (JSON.stringify(types) !== JSON.stringify(w.bookingTypes || [])) w.bookingTypes = types
  if ((w.space.bookingNote || '') !== (b.note || '')) w.space.bookingNote = b.note || ''
  if (!!w.space.appointmentOnly !== !!b.appt) w.space.appointmentOnly = !!b.appt
}
// 主理人：云上的话题落到手机上（在另一台手机上开的）。和预约设置一样，只有云上那份变了才落下来
function topicsIn(w, list) {
  if (!Array.isArray(list)) return
  const sig = stable(list)
  if (w.topicSig === sig) return
  w.topicSig = sig
  const next = list.map((t) => ({ id: t.id, kind: t.kind === 'weekly' ? 'weekly' : 'theme', title: t.title || '', desc: t.desc || '', at: t.at || '' }))
  if (JSON.stringify(next) !== JSON.stringify(w.topics || [])) w.topics = next
}
const OPEN_B = ['pending', 'confirmed', 'proposed'] // 还没到、还能取消的
const B_FIELDS = ['typeId', 'date', 'time', 'party', 'note', 'status', 'ownerMsg']
function bookFields(b, row) {
  B_FIELDS.forEach((k) => { if (row[k] !== undefined && b[k] !== row[k]) b[k] = row[k] })
  const p = row.proposal || null
  if (JSON.stringify(b.proposal || null) !== JSON.stringify(p)) b.proposal = p ? { date: p.date, time: p.time } : null
}
const bookRow = (row, memberId) => ({ id: row.kid, memberId, typeId: row.typeId, date: row.date, time: row.time, party: row.party, note: row.note || '', status: row.status,
  ownerMsg: row.ownerMsg || '', proposal: row.proposal ? { date: row.proposal.date, time: row.proposal.time } : null, at: ymd(row.at ? new Date(row.at) : new Date()), cloud: 1 })

// 主理人：云上的预约落到本机（客人是直接往云上约的）。正在改、还没发出去的那几个先不动
function booksIn(w, rows) {
  if (!Array.isArray(rows)) return
  const busy = (kid) => queued((o) => o.t === 'bSet' && o.sid === w.sid && o.kid === kid)
  rows.forEach((row) => {
    const b = w.bookings.find((x) => x.id === row.kid)
    if (b && busy(row.kid)) return
    if (!b) {
      // 新来的预约：先认人（同一台手机的那位；没有就找同名、还没有记号的），找不到就新记一位成员
      let m = (row.gid && w.members.find((x) => x.gid === row.gid)) || w.members.find((x) => !x.gid && x.name === row.name) || null
      if (!m) m = newMemberIn(w, { name: row.name || '客人', referredBy: refOf(w, row.by), joinedAt: row.at ? ymd(new Date(row.at)) : '' })
      if (row.gid && !m.gid) m.gid = row.gid
      w.bookings.push(bookRow(row, m.id))
      if (row.status === 'arrived') m.visits = (m.visits || 0) + 1
      return
    }
    const was = b.status
    bookFields(b, row)
    const m = w.members.find((x) => x.id === b.memberId)
    if (m && was !== b.status && (was === 'arrived' || b.status === 'arrived')) m.visits = Math.max(0, (m.visits || 0) + (b.status === 'arrived' ? 1 : -1))
    if (b.cloud !== 1) b.cloud = 1
  })
}

// 客人：我在这家的预约，以云上的为准（主理人确认了、婉拒了、提议改时间）
const GUEST_B = ['book', 'unbook', 'bAccept']
function myBooksIn(w, rows) {
  if (!Array.isArray(rows)) return
  const busy = (kid) => queued((o) => GUEST_B.includes(o.t) && o.sid === w.sid && o.kid === kid)
  rows.forEach((row) => {
    const b = w.bookings.find((x) => x.id === row.kid)
    if (b && busy(row.kid)) return
    if (!b) {
      // 这台手机上没有这个预约（换了手机、删过小程序）：按云上的把我和它认回来
      let m = w.meId ? w.members.find((x) => x.id === w.meId) : null
      if (!m) {
        m = newMemberIn(w, { name: row.name || state.g.profile.name || '' })
        m.gid = myGid()
        w.meId = m.id
        if (!state.g.profile.name && m.name) state.g.profile.name = m.name
      }
      if (w.role !== 'member') w.role = 'member'
      w.bookings.push(bookRow(row, m.id))
      const bt = (w.bookingTypes || []).find((t) => t.id === row.typeId)
      addPiece({ sid: w.sid, type: w.type, name: w.space.name, how: `预约了${qt(bt ? bt.name : '到访')}` })
      return
    }
    bookFields(b, row)
    if (b.cloud !== 1) b.cloud = 1
    if (b.refused) delete b.refused
  })
  // 本机约过、云上还没有的（之前没网，或者发了很多次都没成）：再排一次。云上没收下的（refused）不再发
  w.bookings.forEach((b) => {
    if (b.memberId !== w.meId || b.cloud === 1 || b.refused || !OPEN_B.includes(b.status) || busy(b.id)) return
    b.tries = (b.tries || 0) + 1
    if (b.tries <= 3) markOp({ t: 'book', sid: w.sid, kid: b.id })
  })
}
function useIn(w, use) {
  if (use && JSON.stringify(w.slotUse || {}) !== JSON.stringify(use)) w.slotUse = use
}

// 主理人：把云上的名单（rows）落到本机的这场活动上。只在这场活动没有待发的名单改动时调用。
// settled = 刚发完的那一行的编号：云上要是没有单独给它一行，说明它和名单上已有的某一行是同一个人，本机这行就不留了。
function applyRoster(w, ev, rows, settled) {
  const regs = ev.registrations
  const memberOf = (reg) => w.members.find((m) => m.id === reg.memberId) || null
  // 认行。先按编号；剩下的再按「同一台手机」（gid）；最后是主理人手记的、同名的、还没传上去的那一行
  const hit = rows.map((row) => regs.find((x) => x.rid && x.rid === row.rid) || null)
  rows.forEach((row, i) => {
    if (hit[i]) return
    const free = regs.filter((x) => hit.indexOf(x) < 0)
    let reg = row.gid ? free.find((x) => (memberOf(x) || {}).gid === row.gid) : null
    if (!reg) reg = free.find((x) => { const m = memberOf(x); return !x.up && !!m && !m.gid && m.name === row.name })
    hit[i] = reg || null
  })
  // 云上没有的本机行：传上去过的 = 云上已经拿掉了（客人自己取消，或者另一台手机删的），本机也拿掉；
  // 没传上去过的留着，重新排一次队（最多三次，免得为同一行没完没了地试）
  const kept = []
  regs.forEach((x) => {
    if (hit.indexOf(x) >= 0) return
    if (x.up || (settled && x.rid === settled)) return
    kept.push(x)
  })
  const busy = {}
  hit.concat(kept).forEach((x) => { if (x) busy[x.memberId] = 1 })
  // 名字跟着本人走：本人在小程序里填的名字变了，主理人又没另外改过，名单上就跟着改
  const follow = (m, row) => {
    if (!(row.live || row.gid) || !row.name) return
    if ((row.at || 0) < (m.nameAt || 0)) return
    if (m.name !== row.name && (m.cardName == null || m.cardName === m.name)) m.name = row.name
    if (m.cardName !== row.name) m.cardName = row.name
    if (m.nameAt !== (row.at || 0)) m.nameAt = row.at || 0
  }
  const next = rows.map((row, i) => {
    const status = row.status === 'waitlist' ? 'waitlist' : 'confirmed'
    const code = String(row.code || '')
    let reg = hit[i]
    if (reg) {
      const m = memberOf(reg)
      if (reg.rid !== row.rid) reg.rid = row.rid
      if (!reg.up) reg.up = 1
      if (!!reg.live !== !!row.live) { if (row.live) reg.live = 1; else delete reg.live }
      if (reg.plusOne !== !!row.plusOne) reg.plusOne = !!row.plusOne
      if (reg.status !== status) reg.status = status
      if (code && reg.code !== code) reg.code = code
      if (!!reg.checkedIn !== !!row.checkedIn) {
        reg.checkedIn = !!row.checkedIn
        if (m) m.visits = Math.max(0, (m.visits || 0) + (row.checkedIn ? 1 : -1))
      }
      if (reg.no) delete reg.no
      if (reg.tries) delete reg.tries
      kpRowIn(reg, row)
      if (m) { if (row.gid && !m.gid) m.gid = row.gid; follow(m, row) }
      return reg
    }
    // 本机还没有这一行：先找人（同一台手机的那位；没有就找同名的、这场还不在名单上的），找不到就新记一位
    let m = row.gid ? w.members.find((x) => x.gid === row.gid && !busy[x.id]) : null
    if (!m) m = w.members.find((x) => (row.gid ? !x.gid : true) && x.name === row.name && !busy[x.id]) || null
    if (!m) m = newMemberIn(w, { name: row.name, referredBy: refOf(w, row.by), joinedAt: row.at ? ymd(new Date(row.at)) : '' })
    busy[m.id] = 1
    if (row.gid && !m.gid) m.gid = row.gid
    follow(m, row)
    reg = { memberId: m.id, plusOne: !!row.plusOne, status, code, checkedIn: !!row.checkedIn, rid: row.rid, up: 1 }
    kpRowIn(reg, row)
    if (row.live) reg.live = 1
    if (reg.checkedIn) m.visits = (m.visits || 0) + 1
    return reg
  })
  kept.forEach((x) => {
    next.push(x)
    if (x.no) return
    x.tries = (x.tries || 0) + 1
    if (x.tries > 3) { x.no = 1; return }
    if (!x.rid) x.rid = newRid()
    markOp({ t: 'add', sid: w.sid, eid: ev.id, rid: x.rid })
  })
  // 顺序和内容都没变就不动它（不然每次取回来都会让页面重画、让本机重存一遍）
  if (next.length !== regs.length || next.some((x, i) => x !== regs[i])) regs.splice(0, regs.length, ...next)
}
function rosterIn(w, ev, rows, settled) {
  if (Array.isArray(rows) && !rosterBusy(w.sid, ev.id)) applyRoster(w, ev, rows, settled)
  // 朋友报名时的回答（0.24 起）：另存一份，不进主存储（见 answers.js）。旧的云函数不带，就当没有
  if (Array.isArray(rows) && rows.some((row) => row && row.ans !== undefined)) rowsIn(w.sid, ev.id, rows)
}

// 主理人：一家空间在云上的全部（资料、活动、每场的名单）落到本机
function applySync(w, r) {
  const sid = w.sid
  if (!w.cloud) w.cloud = 1
  if (!queued((o) => o.t === 'space' && o.sid === sid)) spaceIn(w, r, true)
  const seen = {}
  ;(r.events || []).forEach((x) => {
    seen[x.eid] = 1
    if (queued((o) => o.t === 'delEvent' && o.sid === sid && o.eid === x.eid)) return // 我刚删掉，只是还没发出去
    let ev = eventOf(w, x.eid)
    if (!ev) {
      // 本机没有的活动：在另一台手机上发的，或者这台手机是刚找回来的
      w.events.push({ id: x.eid, ...eventData(x.ev), registrations: [], cloud: 1 })
      ev = w.events[w.events.length - 1]
    } else if (!queued((o) => o.t === 'event' && o.sid === sid && o.eid === x.eid)) eventIn(ev, x.ev)
    if (!ev.cloud) ev.cloud = 1
    rosterIn(w, ev, x.regs || [])
  })
  // 在另一台手机上删掉的活动：这台也拿掉
  ;(r.gone || []).forEach((eid) => {
    seen[eid] = 1
    const i = w.events.findIndex((e) => e.id === eid)
    if (i < 0) return
    w.events.splice(i, 1)
    if (w.topics) w.topics = w.topics.filter((t) => t.eventId !== eid)
    dropOps((o) => o.sid === sid && o.eid === eid)
  })
  // 本机有、云上没有的活动：还没传上去（比如开通云之前发的），排队传
  w.events.forEach((e) => {
    if (seen[e.id]) return
    if (e.cloud) e.cloud = 0
    markOp({ t: 'event', sid, eid: e.id })
  })
  booksIn(w, r.books)
}

// 客人：我在一场活动里的那张票，以云上的为准
function mineIn(w, ev, my) {
  // 我自己刚报名或刚取消、还没发完：等发完再说，别让旧的回答把新的盖掉
  if (queued((o) => o.sid === w.sid && o.eid === ev.id && (o.t === 'join' || o.t === 'quit'))) return
  const reg = w.meId ? ev.registrations.find((x) => x.memberId === w.meId) : null
  if (my) {
    let m = w.meId ? w.members.find((x) => x.id === w.meId) : null
    if (!m) {
      // 这台手机上没有我在这家的记录（换了手机、删过小程序）：按云上的把我认回来
      m = newMemberIn(w, { name: my.name || state.g.profile.name || '' })
      m.gid = myGid()
      w.meId = m.id
      if (!state.g.profile.name && m.name) state.g.profile.name = m.name
    }
    if (w.role !== 'member') w.role = 'member'
    let mine = reg
    if (!mine) {
      ev.registrations.push({ memberId: m.id, plusOne: !!my.plusOne, status: my.status, code: String(my.code || ''), checkedIn: !!my.checkedIn, rid: my.rid, cloud: 1 })
      mine = ev.registrations[ev.registrations.length - 1]
      addPiece({ sid: w.sid, type: w.type, name: w.space.name, how: `报名了${qt(ev.title)}` })
    }
    if (mine.plusOne !== !!my.plusOne) mine.plusOne = !!my.plusOne
    if (mine.status !== my.status) mine.status = my.status
    if (my.code && mine.code !== String(my.code)) mine.code = String(my.code)
    if (!!mine.checkedIn !== !!my.checkedIn) mine.checkedIn = !!my.checkedIn
    if (mine.rid !== my.rid) mine.rid = my.rid
    if (mine.cloud !== 1) mine.cloud = 1
    if (mine.no) delete mine.no
    // 留念票、主理人记下的付款：云上的为准。我刚换了票、还没发出去的除外
    if (!queued((o) => o.t === 'kpset' && o.sid === w.sid && o.eid === ev.id)) kpRowIn(mine, my)
    if (ev.dropped) delete ev.dropped
    // 我的回答：云上记着的为准（换了手机也找得回来）。我刚改了、还没发出去的除外
    if (my.ans !== undefined && !queued((o) => o.t === 'ans' && o.sid === w.sid && o.eid === ev.id)) mineFromCloud(w.sid, ev.id, my.ans)
  } else if (reg) {
    if (reg.cloud) {
      // 云上已经没有我这一行了：主理人把我从名单上拿掉了
      ev.registrations.splice(ev.registrations.indexOf(reg), 1)
      ev.dropped = 1
    } else if (!reg.no) markOp({ t: 'join', sid: w.sid, eid: ev.id }) // 本机报过、云上还没有（之前没网，或者主理人那时还没连上云）：现在补上
  }
}

// 客人：一家空间现在的样子（资料、近期的活动、还剩几个位置、我的票）落到本机
function applyLook(w, r) {
  if (r.unknown) { if (w.cloud !== 0) w.cloud = 0; return } // 主理人还没连上云（还在用旧版本）：照旧靠卡片
  if (w.cloud !== 1) w.cloud = 1
  if (r.spaceGone) {
    // 主理人把这家空间拿掉了：还没办的活动都算取消，我的票收回，排着没发的也不用发了
    if (!w.gone) w.gone = true
    const from = ymd(new Date())
    w.events.forEach((ev) => {
      if (ev.date < from) return
      const mine = w.meId ? ev.registrations.findIndex((x) => x.memberId === w.meId) : -1
      if (mine >= 0) ev.registrations.splice(mine, 1)
      if (!ev.cancelled) ev.cancelled = true
    })
    ;(w.bookings || []).forEach((b) => { if (b.date >= from && OPEN_B.includes(b.status)) b.status = 'cancelled' })
    // 也不能再约了（项目留着，我约过的那几个还认得出是什么）
    ;(w.bookingTypes || []).forEach((t) => { if (t.enabled) t.enabled = false })
    dropOps((o) => o.sid === w.sid)
    return
  }
  if (w.gone) delete w.gone
  spaceIn(w, r, false)
  const today = ymd(new Date())
  const seen = {}
  ;(r.events || []).forEach((x) => {
    seen[x.eid] = 1
    let ev = eventOf(w, x.eid)
    if (!ev) {
      w.events.push({ id: x.eid, ...eventData(x.ev), registrations: [], cloud: 1 })
      ev = w.events[w.events.length - 1]
    } else eventIn(ev, x.ev)
    if (ev.cloud !== 1) ev.cloud = 1
    if (ev.cancelled) delete ev.cancelled
    seatsIn(ev, x.seats)
    mineIn(w, ev, x.my)
  })
  // 主理人取消了的活动：我报过名的留着（标上「取消了」，票收回），没报过的直接不显示
  ;(r.gone || []).forEach((eid) => {
    seen[eid] = 1
    const ev = eventOf(w, eid)
    if (!ev) return
    const mine = w.meId ? ev.registrations.findIndex((x) => x.memberId === w.meId) : -1
    if (mine < 0 && !ev.cancelled || ev.date < today) { w.events.splice(w.events.indexOf(ev), 1); dropOps((o) => o.sid === w.sid && o.eid === eid); return }
    if (mine >= 0) ev.registrations.splice(mine, 1)
    if (!ev.cancelled) ev.cancelled = true
    dropOps((o) => o.sid === w.sid && o.eid === eid)
  })
  // 本机有、云上没提到的活动：多半是很久以前的，留着不动
  w.events.forEach((e) => { if (!seen[e.id] && e.cloud) e.cloud = 0 })
  useIn(w, r.use)
  myBooksIn(w, r.books)
}

// ---------- 一条一条发 ----------
const DONE = 'done', DROP = 'drop', WAIT = 'wait', AGAIN = 'again'
// 云端的回答该怎么办：发不出去 → 等网；云上忙、云上出错 → 过会儿再试（试太多次就放弃）；别的失败再发也没用
const verdict = (r) => (r.ok ? DONE : r.code === 'net' || r.code === 'off' ? WAIT : r.code === 'busy' || r.code === 'error' ? AGAIN : DROP)
// 云上说这家空间不归这个微信号管：以后不再替它同步（手机上的资料原样留着）
function refuse(sid) {
  const w = worldOf(sid)
  if (w) w.cloudNo = 1
  dropOps((o) => o.sid === sid)
}

// ---------- 封面照片 ----------
// 主理人手机上选的照片，发资料之前先传到云存储，资料里带云上的编号，朋友的手机才看得到。
// 回答：'ok' = 封面好了（刚传上去，或者本来就不用传）；'keep' = 这次不带封面，云上原来那张不动；
// { v: WAIT } = 没网，等网回来；{ v: AGAIN } = 有网却没传成，过会儿再试（同一张最多试三次，之后这次打开小程序期间不再试，资料照发）
const upTries = {}
const UP_TRIES = 3
const needsUp = (c) => isLocalFile(c) && (upTries[c] || 0) < UP_TRIES
function coverHolder(sid, eid) {
  const w = worldOf(sid)
  if (!w || w.kind !== 'own') return null
  return eid ? eventOf(w, eid) : w.space
}
async function coverUp(sid, eid) {
  const h = coverHolder(sid, eid)
  const c = h ? h.cover || '' : ''
  // 手机上的照片丢了、云上那张还没取回来（keepCover）：先别动云上的
  if (!c && h && h.keepCover) return 'keep'
  if (!isLocalFile(c)) return 'ok'
  if (!state.g.ups) state.g.ups = {}
  // 这张已经传过了（比如传的时候编辑页正开着，保存时又把手机上的文件名写了回来）：直接换成云上的
  if (state.g.ups[c]) { h.cover = state.g.ups[c]; return 'ok' }
  if (!needsUp(c)) return 'keep'
  const r = await upload(c, `covers/${sid}/${eid || 'space'}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`)
  const h2 = coverHolder(sid, eid)
  if (r.ok) {
    if (!state.g.ups) state.g.ups = {}
    state.g.ups[c] = r.fileID
    if (h2 && h2.cover === c) { h2.cover = r.fileID; if (h2.keepCover) delete h2.keepCover }
    return 'ok'
  }
  if (r.code === 'nofile') {
    // 照片文件在手机上已经没有了，这张传不了了：手机上先拿掉，云上原来那张不动，
    // 在取回云上那张之前，之后的保存也都不动它（keepCover）
    upTries[c] = UP_TRIES
    if (h2 && h2.cover === c) { h2.cover = ''; h2.keepCover = 1 }
    return 'keep'
  }
  if (!(await online())) return { v: WAIT }
  upTries[c] = (upTries[c] || 0) + 1
  return upTries[c] >= UP_TRIES ? 'keep' : { v: AGAIN }
}

async function pushSpace(sid) {
  const w0 = worldOf(sid)
  if (!w0 || w0.kind !== 'own' || w0.cloudNo) return { v: DROP }
  const up = await coverUp(sid, '')
  if (typeof up === 'object') return up
  const w = worldOf(sid)
  if (!w || w.kind !== 'own' || w.cloudNo) return { v: DROP }
  const r = await call('saveSpace', spaceData(w, up === 'keep'))
  if (r.ok) {
    const now = worldOf(sid)
    if (now && now.kind === 'own') { if (!now.cloud) now.cloud = 1; if (r.book) now.bookSig = stable(r.book); if (r.topics) now.topicSig = stable(r.topics) }
    return { v: DONE }
  }
  if (r.code === 'denied') return { v: DROP, after: () => refuse(sid) }
  return { v: verdict(r) }
}

async function pushEvent(sid, eid) {
  let w = worldOf(sid)
  if (!w || w.kind !== 'own' || w.cloudNo || !eventOf(w, eid)) return { v: DROP }
  if (!w.cloud) {
    // 空间自己还没传上去：先传空间
    const s = await pushSpace(sid)
    if (s.v !== DONE) return s
    w = worldOf(sid)
    if (!w || w.kind !== 'own') return { v: DROP }
  }
  if (!eventOf(w, eid)) return { v: DROP }
  const up = await coverUp(sid, eid)
  if (typeof up === 'object') return up
  w = worldOf(sid)
  const ev = w && w.kind === 'own' ? eventOf(w, eid) : null
  if (!ev) return { v: DROP }
  const data = { sid, eid, ev: eventData(ev, up === 'keep') }
  if (up === 'keep') data.keepCover = true
  // 第一次传这场活动：把手机里已经有的名单一起带上（云端开通前记下的那些）
  if (!ev.cloud) data.regs = ev.registrations.map((x) => rowData(w, x)).filter(Boolean)
  const r = await call('saveEvent', data)
  if (r.ok) {
    return { v: DONE, after: () => {
      const w2 = worldOf(sid), e2 = eventOf(w2, eid)
      if (!w2 || w2.kind !== 'own' || !e2) return
      if (!e2.cloud) e2.cloud = 1
      rosterIn(w2, e2, r.regs)
      // 破冰卡里自己写的卡有没通过内容检测的：云上拿掉了，这里也跟着拿掉，记下几张（活动页上告诉主理人）
      if (r.iceOff && r.ice && !queued((o) => o.t === 'event' && o.sid === sid && o.eid === eid && !o.fly)) { e2.ice = iceData({ ice: r.ice }); e2.iceOff = r.iceOff }
      else if (!r.iceOff && e2.iceOff) delete e2.iceOff
      // 留念票没按我说的改（已经有人拿着，不能关掉、不能更少）：跟着云上存下来的那一份，活动页上说一声
      if (r.kpNote && r.kp !== undefined && !queued((o) => o.t === 'event' && o.sid === sid && o.eid === eid && !o.fly)) { e2.kp = kpData({ kp: r.kp }); e2.kpNote = r.kpNote }
      else if (!r.kpNote && e2.kpNote) delete e2.kpNote
    } }
  }
  if (r.code === 'unknown') { const w2 = worldOf(sid); if (w2 && w2.cloud) w2.cloud = 0; return { v: AGAIN } } // 云上没有这家空间：下次先把空间传上去
  if (r.code === 'denied') return { v: DROP, after: () => refuse(sid) }
  return { v: verdict(r) }
}

// 主理人改名单：记一笔 / 拿掉一行 / 签到
async function pushRoster(op) {
  const sid = op.sid, eid = op.eid, rid = op.rid
  let w = worldOf(sid)
  if (w && (w.kind !== 'own' || w.cloudNo)) return { v: DROP }
  let ev = eventOf(w, eid)
  if (op.t === 'add' && !(ev && ev.registrations.some((x) => x.rid === rid))) return { v: DROP } // 这一行已经不在了
  if (ev && !ev.cloud) {
    // 这场活动还没传上去：先传活动（名单会跟着一起上去）
    const s = await pushEvent(sid, eid)
    if (s.v !== DONE) return s
    if (s.after) s.after()
    w = worldOf(sid); ev = eventOf(w, eid)
  }
  let r
  if (op.t === 'add') {
    const reg = ev ? ev.registrations.find((x) => x.rid === rid) : null
    const row = reg ? rowData(w, reg) : null
    if (!row) return { v: DROP }
    r = await call('ownerAdd', { sid, eid, rid, name: row.name, gid: row.gid, plusOne: row.plusOne, code: row.code, by: row.by, kp: row.kp, paid: row.paid })
  } else if (op.t === 'remove') r = await call('ownerRemove', { sid, eid, rid })
  else if (op.t === 'mark') r = await call('ownerMark', { sid, eid, rid, f: op.f, on: !!op.on })
  else r = await call('checkIn', { sid, eid, rid, on: op.on !== false })
  if (r.ok) {
    return { v: DONE, after: () => {
      const w2 = worldOf(sid), e2 = eventOf(w2, eid)
      if (w2 && w2.kind === 'own' && e2) rosterIn(w2, e2, r.regs, op.t === 'add' ? rid : '')
    } }
  }
  if (r.code === 'unknown') {
    // 本机记着传过，云上却没有这场活动：下次连活动带名单重传一遍
    const e2 = eventOf(worldOf(sid), eid)
    if (e2 && e2.cloud) { e2.cloud = 0; return { v: AGAIN } }
    return { v: DROP }
  }
  if (r.code === 'denied') return { v: DROP, after: () => refuse(sid) }
  const v = verdict(r)
  if (v === DROP && op.t === 'mark' && Array.isArray(r.regs)) {
    // 没记上（留念票已经没有了之类）：名单按云上的改回来，活动页上说一声
    return { v, after: () => {
      const w2 = worldOf(sid), e2 = eventOf(w2, eid)
      if (!w2 || w2.kind !== 'own' || !e2) return
      e2.kpNo = r.code || 'no'
      rosterIn(w2, e2, r.regs)
    } }
  }
  if (v === DROP && op.t === 'add') {
    // 云上不收这一行（比如名单已经满了）：本机留着，但不再反复试
    return { v, after: () => { const e2 = eventOf(worldOf(sid), eid), x = e2 ? e2.registrations.find((y) => y.rid === rid) : null; if (x) x.no = 1 } }
  }
  return { v }
}

// 客人：把我的报名发上去
async function pushJoin(op) {
  const sid = op.sid, eid = op.eid
  const w = worldOf(sid)
  if (!w || w.kind !== 'remote') return { v: DROP }
  const ev = eventOf(w, eid)
  const m = w.meId ? w.members.find((x) => x.id === w.meId) : null
  const reg = ev && m ? ev.registrations.find((x) => x.memberId === m.id) : null
  if (!reg) return { v: DROP } // 已经取消了
  if (!m.gid) m.gid = myGid()
  const r = await call('signUp', { sid, eid, name: m.name, gid: m.gid, plusOne: !!reg.plusOne, code: reg.code, by: w.inviter || '', kp: !!(reg.kp || reg.kw || reg.kx) })
  const mineNow = () => {
    const w2 = worldOf(sid), e2 = eventOf(w2, eid)
    const i = e2 && w2.kind === 'remote' && w2.meId ? e2.registrations.findIndex((x) => x.memberId === w2.meId) : -1
    return { w2, e2, i, reg2: i >= 0 ? e2.registrations[i] : null }
  }
  if (r.ok) {
    return { v: DONE, after: () => {
      const { w2, e2, reg2 } = mineNow()
      if (w2 && w2.cloud !== 1) w2.cloud = 1
      if (!e2) return
      if (e2.cloud !== 1) e2.cloud = 1
      if (e2.cancelled) delete e2.cancelled
      if (e2.refused) delete e2.refused
      if (e2.dropped) delete e2.dropped
      seatsIn(e2, r.seats)
      // 后面还排着我自己的新改动（比如又取消了）：这次的回答就不往票上写了
      if (reg2 && r.my && !queued((o) => o.sid === sid && o.eid === eid && (o.t === 'join' || o.t === 'quit'))) {
        Object.assign(reg2, { plusOne: !!r.my.plusOne, status: r.my.status, code: String(r.my.code || reg2.code), checkedIn: !!r.my.checkedIn, rid: r.my.rid, cloud: 1 })
        if (reg2.no) delete reg2.no
        // 留念票：云上给了没有（同时报名的人多，可能刚好没有了）。云函数还是旧的（不带这一项）：就是普通票
        if (r.my.kp !== undefined) { if (!queued((o) => o.t === 'kpset' && o.sid === sid && o.eid === eid)) kpRowIn(reg2, r.my) }
        else KP_KEYS.forEach((k) => { if (reg2[k] !== undefined) delete reg2[k] })
      }
    } }
  }
  const v = verdict(r)
  if (v !== DROP) return { v }
  return { v, after: () => {
    const { e2, i, reg2 } = mineNow()
    if (!e2) return
    if (r.code === 'unknown') { if (e2.cloud !== 0) e2.cloud = 0 } // 主理人那边还没把这场放到云上：票留在手机上，照旧发卡片告诉 TA
    else if (r.code === 'gone') { if (reg2) e2.registrations.splice(i, 1); e2.cancelled = true } // 这场活动被主理人取消了
    else if (r.code === 'full') { if (reg2) e2.registrations.splice(i, 1); e2.refused = 'full' } // 名单满了，没有报上
    else if (reg2) reg2.no = 1 // 活动已经结束之类：票留着，不再试
  } }
}

// 客人：票开着的时候看一眼自己这一张（0.24 起）。只问这一场、只回我那一行，比整家空间的 look 轻得多。
// 回 true = 问到了（签到了没有都落到本机）；'stop' = 不用再问了（云函数还是旧的、活动没了、不在云上）；false = 这次没问到（没网之类）
export async function peekTicket(sid, eid) {
  if (!cloudOn() || state.preview) return 'stop'
  const w = worldOf(sid)
  if (!w || w.kind !== 'remote' || w.cloudNo || w.cloud === 0) return 'stop'
  const ev = eventOf(w, eid)
  if (!ev) return 'stop'
  const r = await call('ticket', { sid, eid })
  if (!r.ok) return r.code === 'net' || r.code === 'off' || r.code === 'busy' || r.code === 'error' ? false : 'stop'
  // 活动取消了、空间不在了：交给平常那一眼（look）去收拾
  if (r.gone || r.unknown) { pull(true, sid); return 'stop' }
  mineIn(w, ev, r.my || null)
  return true
}

// 客人：把我的回答发上去（发的那一刻再取字，所以总是最新的那句）
async function pushAnswer(op) {
  const sid = op.sid, eid = op.eid
  const w = worldOf(sid)
  if (!w || w.kind !== 'remote') return { v: DROP }
  const ev = eventOf(w, eid)
  const reg = ev && w.meId ? ev.registrations.find((x) => x.memberId === w.meId) : null
  const m = mineOf(sid, eid)
  if (!reg || !m) return { v: DROP }
  const sent = m.t
  const r = await call('answer', { sid, eid, text: sent })
  // 发的路上又改了一句：那句还排在后面，这条回来时不去动它的状态
  const still = () => { const cur = mineOf(sid, eid); return !!cur && cur.t === sent }
  if (r.ok) return { v: DONE, after: () => { if (still()) mineStatus(sid, eid, '') } }
  const v = verdict(r)
  if (v !== DROP) return { v }
  // 没送到：内容没通过检测、活动已经开始了、主理人把问题拿掉了、云函数还是旧的……留在手机上，写明为什么
  return { v, after: () => { if (still()) mineStatus(sid, eid, 'no', r.code === 'bad' ? 'old' : r.code || 'no') } }
}

async function pushQuit(op) {
  const r = await call('cancel', { sid: op.sid, eid: op.eid })
  if (!r.ok) return { v: verdict(r) }
  return { v: DONE, after: () => { const e = eventOf(worldOf(op.sid), op.eid); if (e) seatsIn(e, r.seats) } }
}
// 客人：把我的预约发上去
async function pushBook(op) {
  const sid = op.sid, kid = op.kid
  const w = worldOf(sid)
  if (!w || w.kind !== 'remote') return { v: DROP }
  const b = w.bookings.find((x) => x.id === kid)
  const m = w.meId ? w.members.find((x) => x.id === w.meId) : null
  if (!b || !m || !OPEN_B.includes(b.status)) return { v: DROP } // 发出去之前就取消了：什么都不用发
  if (!m.gid) m.gid = myGid()
  const r = await call('book', { sid, kid, typeId: b.typeId, date: b.date, time: b.time, party: b.party, note: b.note || '', name: m.name, gid: m.gid, by: w.inviter || '' })
  if (r.ok) return { v: DONE, after: () => bookAnswer(sid, r) }
  const v = verdict(r)
  if (v !== DROP) return { v }
  return { v, after: () => {
    const w2 = worldOf(sid)
    if (!w2 || w2.kind !== 'remote') return
    useIn(w2, r.use)
    const b2 = w2.bookings.find((x) => x.id === kid)
    if (!b2) return
    // 云上没收下（时段刚被约满、太近了……）：留在手机上，写明为什么，不再发
    b2.refused = r.code || 'no'
    if (OPEN_B.includes(b2.status)) b2.status = 'declined'
  } }
}
function bookAnswer(sid, r) {
  const w = worldOf(sid)
  if (!w || w.kind !== 'remote') return
  if (w.cloud !== 1) w.cloud = 1
  useIn(w, r.use)
  myBooksIn(w, r.my)
}
// 客人：取消预约 / 接受主理人提议的新时间
async function pushGuestBook(op, action) {
  const r = await call(action, { sid: op.sid, kid: op.kid })
  if (!r.ok) return { v: verdict(r) }
  return { v: DONE, after: () => bookAnswer(op.sid, r) }
}
// 主理人：确认、婉拒、到店、未到、提议改时间
async function pushBSet(op) {
  const w = worldOf(op.sid)
  if (!w || w.kind !== 'own' || w.cloudNo) return { v: DROP }
  const r = await call('bSet', { sid: op.sid, kid: op.kid, s: op.s, msg: op.msg || '', date: op.date || '', time: op.time || '' })
  if (r.ok) return { v: DONE, after: () => { const w2 = worldOf(op.sid); if (w2 && w2.kind === 'own') booksIn(w2, r.books) } }
  if (r.code === 'denied') return { v: DROP, after: () => refuse(op.sid) }
  return { v: verdict(r) }
}
// ---------- 小组 ----------
// 发帖、评论的内容就在排队的那一条里（帖子不放进 state，见 gcache.js）；发出去以后，云上带回来的样子记进 gcache。
// 云上没收下的（内容没通过检测、不是成员了……）挪到这家空间的 gbad 里，留给作者看「没发出去」和原因，由作者自己删
const memberOf = (w) => (w && w.meId ? w.members.find((x) => x.id === w.meId) || null : null)
function badIn(sid, item) {
  const w = worldOf(sid)
  if (!w) return
  const key = (x) => x.t + ':' + (x.t === 'post' ? x.pid : x.cid)
  w.gbad = (w.gbad || []).filter((x) => key(x) !== key(item)).concat([item]).slice(-20)
}
const badPost = (op, code) => badIn(op.sid, { t: 'post', pid: op.pid, topic: op.topic || '', text: op.text || '', imgs: (op.imgs || []).map((m) => ({ src: m.src, ratio: m.ratio })), name: op.name || '', at: op.at || Date.now(), code })
const badCm = (op, code) => badIn(op.sid, { t: 'comment', pid: op.pid, cid: op.cid, text: op.text || '', re: op.re || '', name: op.name || '', at: op.at || Date.now(), code })
// 云端一直出错、试了很多次也没发成的帖子和评论：别让它悄悄不见
function lostOp(op) { if (op.t === 'post') badPost(op, 'error'); else if (op.t === 'comment') badCm(op, 'error') }

// 帖子里手机上的照片，先一张一张传到云存储（groups/<sid>/…），排队的那一条里换成云上的编号，手机上的文件随手删掉。
// 回答 'ok'；没网 { v: WAIT }；有网却没传成 { v: AGAIN }（同一张最多试三次）；三次都没成 'bad'
const picTries = {}
async function picsUp(op) {
  const imgs = op.imgs || []
  for (let i = 0; i < imgs.length; i++) {
    const m = imgs[i], c = m.src
    if (!isLocalFile(c)) continue
    if ((picTries[c] || 0) >= UP_TRIES) return 'bad'
    const r = await upload(c, `groups/${op.sid}/${op.pid}-${i}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`)
    if (r.ok) { m.src = r.fileID; dropLocal(c); continue }
    // 照片文件在手机上已经没有了：这一张不发了，别的照发
    if (r.code === 'nofile') { m.src = ''; continue }
    if (!(await online())) return { v: WAIT }
    picTries[c] = (picTries[c] || 0) + 1
    return picTries[c] >= UP_TRIES ? 'bad' : { v: AGAIN }
  }
  if (imgs.some((m) => !m.src)) op.imgs = imgs.filter((m) => m.src)
  return 'ok'
}
async function pushPost(op) {
  const sid = op.sid
  let w = worldOf(sid)
  if (!w || w.cloudNo) return { v: DROP }
  if (w.kind === 'own' && !w.cloud) {
    // 空间自己还没传上去：先传空间
    const s = await pushSpace(sid)
    if (s.v !== DONE) return s
    w = worldOf(sid)
    if (!w) return { v: DROP }
  }
  const who = w.kind === 'remote' ? memberOf(w) : null
  if (w.kind === 'remote' && !who) return { v: DROP, after: () => badPost(op, 'notmember') }
  const up = await picsUp(op)
  if (up === 'bad') return { v: DROP, after: () => badPost(op, 'pics') }
  if (up !== 'ok') return up
  const imgs = (op.imgs || []).filter((m) => isCloudFile(m.src)).map((m) => ({ f: m.src, r: m.ratio || 1.25 }))
  if (!op.text && !imgs.length) return { v: DROP, after: () => badPost(op, 'pics') }
  if (who && !who.gid) who.gid = myGid()
  const r = await call('post', { sid, pid: op.pid, topic: op.topic || '', text: op.text || '', imgs, name: who ? who.name : '', gid: who ? who.gid : '' })
  if (r.ok) return { v: DONE, after: () => putPost(sid, r.post) }
  if (r.code === 'unknown' && w.kind === 'own') { const w2 = worldOf(sid); if (w2 && w2.cloud) { w2.cloud = 0; return { v: AGAIN } } } // 云上没有这家空间：下次先传空间
  const v = verdict(r)
  if (v !== DROP) return { v }
  return { v, after: () => badPost(op, r.code || 'bad') }
}
async function pushComment(op) {
  const sid = op.sid, w = worldOf(sid)
  if (!w || w.cloudNo) return { v: DROP }
  const who = w.kind === 'remote' ? memberOf(w) : null
  if (w.kind === 'remote' && !who) return { v: DROP, after: () => badCm(op, 'notmember') }
  if (who && !who.gid) who.gid = myGid()
  const r = await call('comment', { sid, pid: op.pid, cid: op.cid, text: op.text || '', re: op.re || '', name: who ? who.name : '', gid: who ? who.gid : '' })
  if (r.ok) return { v: DONE, after: () => putPost(sid, r.post) }
  const v = verdict(r)
  if (v !== DROP) return { v }
  // 帖子已经删掉了：评论也就不用留了
  return { v, after: () => { if (r.code === 'nopost') dropCached(sid, op.pid); else badCm(op, r.code || 'bad') } }
}
// 点赞、取消点赞、删帖、删评论、精选和隐藏（主理人）
async function pushGroupOp(op) {
  const sid = op.sid, w = worldOf(sid)
  if (!w || w.cloudNo) return { v: DROP }
  let r
  if (op.t === 'like') r = await call('like', { sid, pid: op.pid, on: op.on !== false })
  else if (op.t === 'unpost') r = await call('unpost', { sid, pid: op.pid })
  else if (op.t === 'uncomment') r = await call('uncomment', { sid, pid: op.pid, cid: op.cid })
  else {
    if (w.kind !== 'own') return { v: DROP }
    r = await call('pmod', { sid, pid: op.pid, feat: !!op.feat, hid: !!op.hid })
  }
  if (r.ok) {
    return { v: DONE, after: () => {
      if (op.t === 'unpost') dropCached(sid, op.pid)
      else if (r.post) putPost(sid, r.post)
      else if (op.t === 'uncomment') dropCachedCm(sid, op.pid, op.cid)
    } }
  }
  if (r.code === 'nopost') return { v: DROP, after: () => dropCached(sid, op.pid) }
  if (r.code === 'denied' && op.t === 'pmod') return { v: DROP, after: () => refuse(sid) }
  return { v: verdict(r) }
}

async function pushPlain(action, data) {
  const r = await call(action, data)
  return { v: verdict(r) }
}

// ---------- 留念票：客人换票（0.24 起） ----------
// 换成了：按云上那一行落到票上。没换成（没有了、活动开始了、主理人记过付款……）：票改回云上的样子，写明为什么
async function pushKpSet(op) {
  const sid = op.sid, eid = op.eid
  const w = worldOf(sid)
  if (!w || w.kind !== 'remote') return { v: DROP }
  const r = await call('kpSet', { sid, eid, on: !!op.on })
  const mine = () => {
    const w2 = worldOf(sid), e2 = eventOf(w2, eid)
    const reg2 = e2 && w2.kind === 'remote' && w2.meId ? e2.registrations.find((x) => x.memberId === w2.meId) : null
    return { e2, reg2 }
  }
  // 后面还排着我又换的一次：这次的回答就不往票上写了
  const later = () => queued((o) => o.t === 'kpset' && o.sid === sid && o.eid === eid && !o.fly)
  if (r.ok) return { v: DONE, after: () => { const { e2, reg2 } = mine(); if (e2) seatsIn(e2, r.seats); if (reg2 && !later()) { kpRowIn(reg2, r.my); if (reg2.kpNo) delete reg2.kpNo } } }
  const v = verdict(r)
  if (v !== DROP) return { v }
  return { v, after: () => {
    const { e2, reg2 } = mine()
    if (!e2) return
    if (r.seats) seatsIn(e2, r.seats)
    if (!reg2 || later()) return
    if (r.my) kpRowIn(reg2, r.my)
    else if (r.code === 'bad') KP_KEYS.forEach((k) => { if (reg2[k] !== undefined) delete reg2[k] }) // 云函数还是旧的：不认得换票，就是普通票
    reg2.kpNo = r.code || 'no'
  } }
}

// ---------- 我的标本：藏起来、放回来（0.24 起） ----------
// 云上那一份已经不在了（主理人撤销了签到）：也算说完了。云端还没更新（不认识这个动作）：手机上记着，下次取标本时再排
async function pushKeepHide(op) {
  const r = await call('keepHide', { sid: op.sid, eid: op.eid, hide: !!op.on })
  const v = verdict(r)
  if (v === DONE || r.code === 'none') hideSent(op.sid, op.eid, !!op.on)
  return { v }
}
export function hideMyKeep(sid, eid, on) {
  setHide(sid, eid, on)
  dropOps((o) => o.t === 'khide' && o.sid === sid && o.eid === eid)
  markOp({ t: 'khide', sid, eid, on: !!on })
}
// 取「我的标本」；取到了（云端认得标本）再把手机上记着、还没排上队的藏起来/放回来补排上
export async function pullKeeps(force) {
  const got = await fetchMyKeeps(force)
  if (got) pendingHides().forEach((h) => { if (!queued((o) => o.t === 'khide' && o.sid === h.sid && o.eid === h.eid)) markOp({ t: 'khide', sid: h.sid, eid: h.eid, on: h.on }) })
  return got
}
function sendOp(op) {
  switch (op.t) {
    case 'space': return pushSpace(op.sid)
    case 'event': return pushEvent(op.sid, op.eid)
    case 'add': case 'remove': case 'check': case 'mark': return pushRoster(op)
    case 'kpset': return pushKpSet(op)
    case 'join': return pushJoin(op)
    case 'quit': return pushQuit(op)
    case 'ans': return pushAnswer(op)
    case 'book': return pushBook(op)
    case 'unbook': return pushGuestBook(op, 'unbook')
    case 'bAccept': return pushGuestBook(op, 'bAccept')
    case 'bSet': return pushBSet(op)
    case 'delEvent': return pushPlain('removeEvent', { sid: op.sid, eid: op.eid })
    case 'delSpace': return pushPlain('removeSpace', { sid: op.sid })
    case 'post': return pushPost(op)
    case 'comment': return pushComment(op)
    case 'like': case 'unpost': case 'uncomment': case 'pmod': return pushGroupOp(op)
    case 'khide': return pushKeepHide(op)
    default: return Promise.resolve({ v: DROP })
  }
}

// ---------- 发送的队伍：一次只发一条，按先后顺序 ----------
let running = null, again = false, timer = null, fails = 0
const GIVE_UP = 8 // 同一条改动，云上连着出错这么多次就不再试（没网不算）
function later() {
  clearTimeout(timer)
  // 第一次失败 2 秒后再试，之后每次翻倍，最长一分钟
  timer = setTimeout(flush, Math.min(60000, 2000 * Math.pow(2, Math.min(Math.max(fails, 1) - 1, 5))))
}
async function drain() {
  const out = state.g.out
  for (let guard = 0; guard < 600 && out.length; guard++) {
    const k = out[0].k
    out[0].fly = 1
    let res
    try { res = await sendOp(out[0]) } catch (e) { res = { v: AGAIN } }
    const i = out.findIndex((o) => o.k === k)
    if (res.v === WAIT || res.v === AGAIN) {
      net.bad = res.v === WAIT
      if (i >= 0) {
        delete out[i].fly
        if (res.v === AGAIN) {
          out[i].n = (out[i].n || 0) + 1
          if (out[i].n >= GIVE_UP) { const lost = out.splice(i, 1)[0]; try { lostOp(lost) } catch (e) {} continue }
        }
      }
      fails++
      later()
      return false
    }
    if (i >= 0) out.splice(i, 1)
    fails = 0
    net.bad = false
    net.at = Date.now()
    if (res.after) { try { res.after() } catch (e) {} }
  }
  return true
}
// 把排着的改动发出去。同一时间只有一趟在发；正在发的时候又有人喊，就等这趟发完再看一眼。
export function flush() {
  if (!cloudOn()) return Promise.resolve()
  if (running) { again = true; return running }
  running = (async () => {
    try {
      let ok = true
      do { again = false; ok = await drain() } while (ok && again)
    } catch (e) {} finally { running = null }
  })()
  return running
}
// 页面用：等排着的改动发完（最多等 ms 毫秒）。发完了返回 true；没发完也不要紧，后台会接着试
export function settle(ms = 5000) {
  if (!cloudOn()) return Promise.resolve(false)
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), ms)
    flush().then(() => { clearTimeout(t); resolve(!state.g.out.length) })
  })
}
// 有新的改动排进来：等手头这一下做完（数据都改好了）再开始发
onMark(() => { Promise.resolve().then(flush) })

// ---------- 取回来 ----------
const GAP = 8000 // 同一家空间，这么久之内不重复取
const last = {}, pulling = {}

// 云上记着是我建的空间：在这台手机上恢复成「我的空间」，活动和名单一起取回来
async function restoreOwn(sid) {
  const s = await call('sync', { sid })
  if (!s.ok) return false
  if (state.preview || queued((o) => o.t === 'delSpace' && o.sid === sid)) return false
  const now = worldOf(sid)
  if (now && now.kind === 'own') return false
  adoptOwn(sid, s)
  const w = worldOf(sid)
  if (w && w.kind === 'own') applySync(w, s)
  return true
}

async function pullWorld(sid) {
  let w = worldOf(sid)
  if (!w) return false
  if (w.kind === 'own') {
    if (!w.cloud) {
      // 这家空间还没上过云（云开通之前建的）：把空间和每场活动排队传上去
      markOp({ t: 'space', sid })
      w.events.forEach((e) => { if (!e.cloud) markOp({ t: 'event', sid, eid: e.id }) })
    }
    if (!w.cloudNo) {
      // 封面还是手机上的照片、没传上去的（0.20 之前选的，或者上次没传成）：排队传。已经排着（或者正在传）的不再排
      if (needsUp(w.space.cover) && !queued((o) => o.t === 'space' && o.sid === sid)) markOp({ t: 'space', sid })
      w.events.forEach((e) => { if (needsUp(e.cover) && !queued((o) => o.t === 'event' && o.sid === sid && o.eid === e.id)) markOp({ t: 'event', sid, eid: e.id }) })
    }
    await flush()
    w = worldOf(sid)
    if (!w || w.kind !== 'own' || !w.cloud || w.cloudNo) return false
    const r = await call('sync', { sid })
    w = worldOf(sid)
    if (!w || w.kind !== 'own') return false
    if (!r.ok) {
      net.bad = r.code === 'net'
      if (r.code === 'gone') {
        // 在另一台手机上删掉了：这台也拿掉
        removeSpace(sid, { local: true })
        uni.showToast({ title: '这家空间已经在另一台手机上删掉了', icon: 'none', duration: 2600 })
      } else if (r.code === 'unknown') w.cloud = 0
      else if (r.code === 'denied') refuse(sid)
      return false
    }
    net.bad = false
    applySync(w, r)
    return true
  }
  await flush()
  const r = await call('look', { sid })
  w = worldOf(sid)
  if (!r.ok) { net.bad = r.code === 'net'; return false }
  net.bad = false
  if (!w || w.kind !== 'remote') return false
  // 云上说这家空间是我建的（我在新手机上点开了自己的卡片）：恢复成主理人
  if (r.mine && !r.spaceGone) return restoreOwn(sid)
  applyLook(w, r)
  return true
}

// 取一家空间的最新情况。不传 sid = 正开着的这家。force = 不管刚才取没取过
export function pull(force, sid, gap) {
  if (!cloudOn()) return Promise.resolve(false)
  if (!sid) {
    if (state.preview || !isRealKind(state.kind)) return Promise.resolve(false)
    sid = state.sid
  }
  const w = worldOf(sid)
  if (!w || w.cloudNo) return Promise.resolve(false)
  if (pulling[sid]) return pulling[sid]
  const now = Date.now()
  if (!force && last[sid] && now - last[sid] < (gap || GAP)) return Promise.resolve(false)
  last[sid] = now
  pulling[sid] = pullWorld(sid).then((v) => { delete pulling[sid]; return v }, () => { delete pulling[sid]; return false })
  return pulling[sid]
}

// ---------- 小组：取回来 ----------
// 主理人和社群成员拿到话题和最近的帖子；不是成员的只知道自己还不是（一篇也看不到）
function groupIn(sid, r) {
  const w = worldOf(sid)
  if (!w) return
  if (r.unknown) return setGroup(sid, { unknown: 1, gone: 0, member: null, posts: [], topics: [] })
  if (r.spaceGone) return setGroup(sid, { gone: 1, unknown: 0, member: null, posts: [], topics: [] })
  if (!r.member) return setGroup(sid, { member: false, unknown: 0, gone: 0, posts: [], topics: [] })
  // 主理人：话题以云上的为准（在另一台手机上开的也带过来），手上正改着、还没发出去的除外
  if (w.kind === 'own' && !queued((o) => o.t === 'space' && o.sid === sid)) topicsIn(w, r.topics)
  setGroup(sid, { member: true, unknown: 0, gone: 0, topics: w.kind === 'own' ? [] : r.topics || [], posts: (r.posts || []).map(viewOf) })
}
const lastG = {}, pullingG = {}
// 取一家空间的小组。不传 sid = 正开着的这家。force = 不管刚才取没取过
export function pullGroup(force, sid) {
  if (!cloudOn()) return Promise.resolve(false)
  if (!sid) {
    if (state.preview || !isRealKind(state.kind)) return Promise.resolve(false)
    sid = state.sid
  }
  const w = worldOf(sid)
  // 朋友转来的空间：我在这家还什么都没报、没约过，不用问（问了也是「还不是成员」）；主理人还没连上云的也不问
  if (!w || w.cloudNo || (w.kind === 'remote' && (!w.meId || w.cloud === 0))) return Promise.resolve(false)
  if (pullingG[sid]) return pullingG[sid]
  const now = Date.now()
  if (!force && lastG[sid] && now - lastG[sid] < GAP) return Promise.resolve(false)
  lastG[sid] = now
  pullingG[sid] = (async () => {
    await flush()
    const r = await call('group', { sid })
    if (!r.ok) { net.bad = r.code === 'net'; return false }
    net.bad = false
    groupIn(sid, r)
    return true
  })().then((v) => { delete pullingG[sid]; return v }, () => { delete pullingG[sid]; return false })
  return pullingG[sid]
}

// 收起来的空间里，我有票的那几家：隔一阵看一眼（候补转正、活动取消，票上要跟着变）
function pullShelf() {
  if (state.preview) return
  const from = ymd(new Date(Date.now() - 86400000))
  const sids = Object.keys(state.g.shelf).filter((sid) => {
    const w = state.g.shelf[sid]
    return !!w && w.kind === 'remote' && !!w.meId && w.cloud !== 0 && ((w.events || []).some((e) => e.date >= from && e.registrations.some((x) => x.memberId === w.meId)) ||
      (w.bookings || []).some((b) => b.memberId === w.meId && b.date >= from && OPEN_B.includes(b.status)))
  })
  sids.slice(0, 4).reduce((p, sid) => p.then(() => pull(false, sid, 600000)), Promise.resolve())
}

// 这个微信号建过的空间，这台手机上没有的（换了手机、删过小程序）：找回来
let restoring = null
export function restoreMine() {
  if (!cloudOn() || state.preview) return Promise.resolve(0)
  if (restoring) return restoring
  restoring = (async () => {
    try {
      await flush()
      const r = await call('mine', {})
      if (!r.ok) return 0
      let n = 0
      for (const s of r.spaces || []) {
        const w = worldOf(s.sid)
        if (w && w.kind === 'own') continue
        if (await restoreOwn(s.sid)) n++
      }
      return n
    } catch (e) { return 0 } finally { restoring = null }
  })()
  return restoring
}

// 小程序打开、回到前台的时候：接着发没发完的，再看看云上有什么新的
let listening = false
export function wake(launch) {
  net.on = cloudOn()
  if (!net.on) return
  if (!listening) {
    listening = true
    // 网络回来了：马上把排着的改动补发，不等下一次定时重试
    try { uni.onNetworkStatusChange((r) => { if (r && r.isConnected && state.g.out.length) { fails = 0; flush() } }) } catch (e) {}
  }
  flush()
  pull()
  pullShelf()
  if (launch) restoreMine()
}
