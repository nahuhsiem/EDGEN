// 得月的云端：空间、活动和报名名单都从这里读写。
// 小程序不直接碰数据库，所有改动都经过这一个云函数：谁是主理人、谁能改什么，在这里判断。
// 这个文件不依赖微信的 SDK：数据库（db）、调用者的 openid 和时间都由 index.js 传进来，
// 所以同一份代码能在测试里用一个假的数据库原样跑（见 edgen-tests/mp/cloud.mjs）。
// 写法保守（不用 ?. ?? 和对象展开），云函数的 Node 版本新旧都能跑。
'use strict'

var C_SPACE = 'wm_spaces' // _id = sid
var C_EVENT = 'wm_events' // _id = sid + '.' + eid
// 一家空间的全部预约放在一份记录里（名额要一起算，改的时候带版本号，和一场活动的名单一样）。
// 这份记录也放在 wm_events 里（_id = sid + '..books'），上线时不用在正式环境里新建集合。
// 活动的 _id 是 sid + '.' + eid，sid 和 eid 里都不会有点，所以带两个点的编号不会和任何一场活动撞上；
// 也只用了数据库里已经验证过的字符（字母、数字、点、横线）。
// 它没有 sid 字段（用的是 bsid），所以按 sid 找一家空间的活动时不会把它当成一场活动。
var BOOK_KEY = '..books'
var VERSION = 7 // 4 = 0.26 多人破冰房间（room.js）；5 = 0.30 的新玩法；6 = 0.31 名字和写的话按宽度算长短；7 = 0.32 主理人、档案、总后台（host.js）
var MAX_REGS = 600
var TRIES = 12 // 同一场活动的名单被别人先改了，最多重来这么多次
var TYPES = ['gallery', 'cafe', 'restaurant', 'bookstore', 'boutique', 'bar']
var MAX_BOOKS = 800 // 一家空间最多留这么多个预约
var KEEP_DAYS = 120 // 只留最近四个月的预约
var MAX_MINE = 10 // 一位客人在一家空间同时最多约着这么多个（还没到的）
var FLEX = '再商量' // 「都不合适」：客人写下方便的时间，主理人回一个
// 小组（0.22 起）：一篇帖子一份记录，也放在 wm_events 里，_id = sid + '..' + pid（pid 以 p 开头，和 '..books' 撞不上）。
// 它用 psid 记是哪家空间（没有 sid、bsid），按 sid 找活动、找预约时都碰不到它。
// 只有这家的主理人和社群成员（在小程序里报过名、或者约过的人）看得到、发得了。点赞的人只存 openid，给手机的只有个数和「我点过没有」
var POST_KEY = '..'
var MAX_TEXT = 1000 // 一篇帖子最多这么多字
var MAX_IMGS = 9
var MAX_CMS = 200 // 一篇帖子最多这么多条评论
var MAX_CM = 300 // 一条评论最多这么多字
var SHOW_POSTS = 200 // 一次带回去最近的这么多篇
var SHOW_CHARS = 300000 // 一次带回去的帖子合起来最多这么多字（回答别太大，手机上收得快）
var MAX_POSTS = 900 // 一家空间最多留这么多篇（列帖子的查询最多翻到 1000 份）
var MAX_TOPICS = 30
var HOLD = ['pending', 'confirmed', 'arrived', 'proposed'] // 这些状态占着名额
// 预约的状态怎么变（和小程序本地的规矩一致：见 src/store/index.js 的 FLOW）
var FLOW = {
  pending: ['confirmed', 'declined', 'cancelled', 'proposed'],
  confirmed: ['arrived', 'noshow', 'cancelled', 'proposed'],
  proposed: ['confirmed', 'cancelled', 'proposed'],
  arrived: [], noshow: ['arrived'], declined: [], cancelled: [],
}

// ---------- 小工具 ----------
function str(v, max) {
  var s = v == null ? '' : String(v)
  s = s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim()
  var a = Array.from(s)
  return a.length > max ? a.slice(0, max).join('') : s
}
function int(v, min, max, dflt) {
  var n = Math.round(Number(v))
  if (!isFinite(n)) n = dflt
  return Math.max(min, Math.min(max, n))
}
function num(v, min, max, dflt) {
  var n = Number(v)
  if (!isFinite(n)) n = dflt
  return Math.max(min, Math.min(max, n))
}
function okId(v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) }
function fail(code, msg) { return { ok: false, code: code, msg: msg || '' } }
// 服务器在哪个时区不一定，活动的日期按北京时间算
function todayCN(now) { return new Date(now + 8 * 3600000).toISOString().slice(0, 10) }
function code6() { return String(Math.floor(100000 + Math.random() * 900000)) }
function rid(prefix, now) { return prefix + now.toString(36) + Math.random().toString(36).slice(2, 7) }
function dateOk(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false
  var t = Date.parse(v + 'T00:00:00Z')
  return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === v // 2 月 30 日这种不存在的日子不收
}
function timeOk(v) { return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) }
function dateAdd(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10) }
function weekday(d) { return new Date(d + 'T00:00:00Z').getUTCDay() }

// 预约设置：预约项目（时段、每个时段的容量、按人还是按组、每次最多几人、要不要主理人确认……）、预约须知、是不是预约制
function cleanBook(b) {
  b = b || {}
  var ids = {}
  var types = (Array.isArray(b.types) ? b.types : []).slice(0, 12).map(function (t) {
    t = t || {}
    var slots = (Array.isArray(t.slots) ? t.slots : []).filter(timeOk)
    slots = slots.filter(function (x, i) { return slots.indexOf(x) === i }).sort().slice(0, 24)
    return {
      id: okId(t.id) ? t.id : '', name: str(t.name, 20), desc: str(t.desc, 60), duration: int(t.duration, 10, 720, 60), slots: slots,
      capacity: int(t.capacity, 1, 999, 4), unit: t.unit === '组' ? '组' : '人', maxParty: int(t.maxParty, 1, 50, 2), approval: !!t.approval,
      advanceHours: int(t.advanceHours, 0, 168, 2), horizonDays: int(t.horizonDays, 1, 60, 14), enabled: t.enabled !== false,
    }
  }).filter(function (t) {
    if (!t.id || !t.name || ids[t.id]) return false
    ids[t.id] = 1
    return true
  })
  return { types: types, note: str(b.note, 200), appt: !!b.appt }
}

// 小组的话题：主理人开的（每周一问只留最新的一个）。活动结束后的「现场」照片墙不存在这里，各台手机按活动自己算
function cleanTopics(list) {
  var ids = {}, weekly = false
  return (Array.isArray(list) ? list : []).slice(0, MAX_TOPICS).map(function (t) {
    t = t || {}
    var kind = t.kind === 'weekly' && !weekly ? 'weekly' : 'theme'
    if (kind === 'weekly') weekly = true
    return { id: okId(t.id) ? t.id : '', kind: kind, title: str(t.title, 30), desc: str(t.desc, 60), at: dateOk(t.at) ? t.at : '' }
  }).filter(function (t) {
    if (!t.id || !t.title || ids[t.id]) return false
    ids[t.id] = 1
    return true
  })
}

// 店家自己的小程序（0.23 起）：主理人贴的链接（那个小程序右上角「…」→「复制链接」拿到的 #小程序://…），
// 或者 AppID 加页面路径。和小程序里 src/store/mini.js 的 miniOf 规矩一致；不像样的当没有（null）
var MINI_LINK = '#小程序://'
function cleanMini(m) {
  if (!m || typeof m !== 'object') return null
  var label = str(m.label, 10)
  var link = typeof m.link === 'string' ? m.link.trim() : ''
  if (link.indexOf(MINI_LINK) === 0 && link.length > MINI_LINK.length && link.length <= 200 && !/[\x00-\x1f]/.test(link)) return { link: link, appId: '', path: '', label: label }
  var appId = typeof m.appId === 'string' ? m.appId : ''
  var path = typeof m.path === 'string' ? m.path : ''
  if (/^wx[0-9a-f]{16}$/.test(appId) && path.length <= 200 && /^[\w\-./?=&%~+,;:@]*$/.test(path)) return { link: '', appId: appId, path: path, label: label }
  return null
}

function cleanSpace(d) {
  var s = (d && d.space) || {}
  var days = Array.isArray(d && d.openDays) ? d.openDays.map(Number).filter(function (x) { return x >= 0 && x <= 6 && Math.floor(x) === x }) : []
  days = days.filter(function (x, i) { return days.indexOf(x) === i })
  return {
    type: TYPES.indexOf(d && d.type) >= 0 ? d.type : 'cafe',
    openDays: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
    // 预约设置：没带（旧版本的小程序不带）就是 undefined，保存时云上原来的不动
    book: d && d.book !== undefined ? cleanBook(d.book) : undefined,
    // 小组的话题：同上，旧版本不带，云上原来的不动
    topics: d && d.topics !== undefined ? cleanTopics(d.topics) : undefined,
    space: {
      name: str(s.name, 20), district: str(s.district, 40), districtName: str(s.districtName, 12), area: str(s.area, 16), address: str(s.address, 40),
      hours: str(s.hours, 30), intro: str(s.intro, 80), cover: /^cloud:\/\//.test(s.cover || '') ? str(s.cover, 300) : '',
      x: num(s.x, 0, 100, 50), y: num(s.y, 0, 100, 50), placed: !!s.placed,
      // 旧版本的小程序不带这一项：undefined，保存时云上原来的不动（见 saveSpace）
      mini: s.mini === undefined ? undefined : cleanMini(s.mini),
    },
  }
}
function cleanEvent(e) {
  e = e || {}
  return {
    title: str(e.title, 30), date: /^\d{4}-\d\d-\d\d$/.test(e.date || '') ? e.date : '', time: /^\d\d:\d\d$/.test(e.time || '') ? e.time : '',
    place: str(e.place, 20), capacity: int(e.capacity, 1, 9999, 1), price: num(e.price, 0, 999999, 0),
    membersOnly: !!e.membersOnly, allowPlusOne: !!e.allowPlusOne, desc: str(e.desc, 300),
    cover: /^cloud:\/\//.test(e.cover || '') ? str(e.cover, 300) : '',
    // 0.24 起：这场适合谁、想问来的人一个问题。旧版本的小程序不带这两项（undefined），保存时云上原来的不动（见 keepNew）
    suit: e.suit === undefined ? undefined : str(e.suit, 30),
    ask: e.ask === undefined ? undefined : str(e.ask, 40),
    // 破冰卡：放不放、最深玩到第几轮（1 新月、2 上弦、3 满月）、主理人自己写的卡（最多 6 张，每张 40 字）
    ice: e.ice === undefined ? undefined : cleanIce(e.ice),
    // 留念票：普通票之外的另一种票，主理人定价钱、含什么（60 字）、一共几张。null = 不提供
    kp: e.kp === undefined ? undefined : cleanKp(e.kp),
  }
}
var KP_WHAT = 60, KP_MAX = 99
function cleanKp(k) {
  if (!k || typeof k !== 'object') return null
  var n = int(k.n, 0, KP_MAX, 0)
  if (!n) return null
  return { price: num(k.price, 0, 999999, 0), what: str(k.what, KP_WHAT), n: n }
}
var ICE_MAX = 6, ICE_LEN = 40
function cleanIce(i) {
  i = i && typeof i === 'object' ? i : {}
  var own = []
  ;(Array.isArray(i.own) ? i.own : []).forEach(function (c) {
    var t = str(c, ICE_LEN)
    if (t && own.indexOf(t) < 0 && own.length < ICE_MAX) own.push(t)
  })
  return { on: i.on !== false, deep: int(i.deep, 1, 3, 3), own: own }
}
// 主理人自己写的破冰卡，朋友会看到：先过内容安全检测（scene 1 = 资料）。云上已经存过的不再查；
// 没通过的拿掉，告诉主理人拿掉了几张（不整场拒收，免得改的时间地点也存不上）
function checkIce(cx, ice, old) {
  if (!ice || !ice.own.length) return Promise.resolve(0)
  var had = (old && Array.isArray(old.own)) ? old.own : []
  var fresh = ice.own.filter(function (c) { return had.indexOf(c) < 0 })
  return Promise.all(fresh.map(function (c) { return checkText(cx, c, 1) })).then(function (pass) {
    var bad = fresh.filter(function (c, k) { return !pass[k] })
    if (bad.length) ice.own = ice.own.filter(function (c) { return bad.indexOf(c) < 0 })
    return bad.length
  })
}
// 0.24 起活动上新加的几项。旧版本保存活动时不带它们：留着云上原来的；数据库里不存 undefined
var NEW_EV = ['suit', 'ask', 'ice', 'kp']
function keepNew(ev, old) {
  NEW_EV.forEach(function (k) {
    if (ev[k] !== undefined) return
    if (old && old[k] !== undefined) ev[k] = old[k]
    else delete ev[k]
  })
  return ev
}
// 活动几点开始（毫秒）。日期和时间都按北京时间
function startOf(ev) { return Date.parse(ev.date + 'T' + (ev.time || '00:00') + ':00+08:00') }
function cleanReg(r, now) {
  r = r || {}
  return {
    rid: okId(r.rid) ? r.rid : rid('r', now), oid: '', gid: str(r.gid, 40), name: str(r.name, 20), plusOne: !!r.plusOne,
    status: r.status === 'waitlist' ? 'waitlist' : 'confirmed', code: /^\d{6}$/.test(String(r.code || '')) ? String(r.code) : code6(),
    checkedIn: !!r.checkedIn, by: str(r.by, 20), src: 'owner', at: now,
    kp: r.kp ? 1 : undefined, paid: r.paid ? 1 : undefined, gave: r.gave && r.kp ? 1 : undefined,
  }
}
// 数据库里不存 undefined
function bare(o) { Object.keys(o).forEach(function (k) { if (o[k] === undefined) delete o[k] }); return o }

// ---------- 名单的规矩（和小程序本地的规矩一致：见 src/store/index.js 的 register / promoteWaitlist） ----------
function seatsUsed(regs) {
  var n = 0
  for (var i = 0; i < regs.length; i++) if (regs[i].status === 'confirmed') n += 1 + (regs[i].plusOne ? 1 : 0)
  return n
}
function waiting(regs) { return regs.filter(function (r) { return r.status === 'waitlist' }).length }
// 新来的人：放得下、前面也没人在候补，才直接确认；否则排候补
function place(regs, cap, plusOne) {
  var need = 1 + (plusOne ? 1 : 0)
  return seatsUsed(regs) + need > cap || waiting(regs) > 0 ? 'waitlist' : 'confirmed'
}
// 有人取消或名额调大以后，按候补顺序补位（放得下才补，不跳队）。
// kp = 这场的留念票：候补时说过想要留念票的，补上的这一刻还有才给（见 kpPlace）
function settle(regs, cap, kp) {
  for (var i = 0; i < regs.length; i++) {
    var r = regs[i]
    if (r.status !== 'waitlist') continue
    if (seatsUsed(regs) + 1 + (r.plusOne ? 1 : 0) <= cap) { r.status = 'confirmed'; kpPlace(regs, r, kp) }
    else break
  }
}

// ---------- 留念票的规矩（0.24 起；和小程序本地的规矩一致：见 src/store/index.js 的 register / promoteWaitlist） ----------
// 名单上一行：kp = 拿着一张留念票；kw = 在候补、想要留念票（补上时还有才算）；kx = 想要、但轮到 TA 时没有了（这次是普通票）；
// paid = 主理人记下已经付过；gave = 主理人记下留念的东西已经给了。都是 1 或者没有。一次报名最多一张（带来的朋友按普通票）
function kpHeld(regs) { var n = 0; for (var i = 0; i < regs.length; i++) if (regs[i].kp) n++; return n }
function kpLeft(regs, kp) { return kp ? Math.max(0, kp.n - kpHeld(regs)) : 0 }
// 刚确认（新报名，或者候补补上）的这一行：想要留念票的，还有就给，没有就记下「没轮上」
function kpPlace(regs, r, kp) {
  if (!r.kw) return
  delete r.kw
  if (!kp) return
  if (kpHeld(regs) < kp.n) { r.kp = 1; delete r.kx } else r.kx = 1
}
// 新的一行想要留念票：确认了的马上给（没有了就记下）；候补的只记下想要
function kpWant(regs, r, kp) {
  if (!kp) return false
  if (r.status === 'waitlist') { r.kw = 1; return false }
  if (kpHeld(regs) < kp.n) { r.kp = 1; return false }
  r.kx = 1
  return true // 没轮上
}
// 主理人改活动：已经有人拿着留念票，就不能关掉，张数也不能比已经选了的少（拿着的人不会被收回）。
// 关掉了：候补里说想要的、没轮上的记号都清掉
function kpFix(ev, regs, old) {
  var held = kpHeld(regs)
  var out = ''
  if (held && !ev.kp) { ev.kp = old ? { price: old.price, what: old.what, n: Math.max(old.n, held) } : { price: 0, what: '', n: held }; out = 'kept' }
  else if (ev.kp && ev.kp.n < held) { ev.kp.n = held; out = 'raised' }
  if (!ev.kp) regs.forEach(function (r) { delete r.kw; delete r.kx })
  return out
}
// 票号在一场活动里不能撞：撞了就换一个
function freeCode(regs, want, self) {
  var used = {}
  regs.forEach(function (r) { if (r !== self) used[r.code] = 1 })
  var c = /^\d{6}$/.test(String(want || '')) ? String(want) : code6()
  for (var i = 0; i < 50 && used[c]; i++) c = code6()
  return c
}
function seatsOf(doc) {
  var s = { used: seatsUsed(doc.regs), wait: waiting(doc.regs), cap: doc.ev.capacity }
  // 留念票还有没有（不说还剩几张）
  if (doc.ev.kp) s.kpLeft = kpLeft(doc.regs, doc.ev.kp) > 0 ? 1 : 0
  return s
}
// 给主理人看的名单：不带 openid，只说这一行是不是本人在小程序里报的
function ownerRegs(doc) {
  return doc.regs.map(function (r) {
    return { rid: r.rid, gid: r.gid, name: r.name, plusOne: !!r.plusOne, status: r.status, code: r.code, checkedIn: !!r.checkedIn, by: r.by || '', src: r.src, live: !!r.oid, at: r.at,
      ans: r.ans || '', ansAt: r.ansAt || 0, kp: r.kp ? 1 : 0, kw: r.kw ? 1 : 0, kx: r.kx ? 1 : 0, paid: r.paid ? 1 : 0, gave: r.gave ? 1 : 0 }
  })
}
function myView(doc, openid) {
  for (var i = 0; i < doc.regs.length; i++) {
    var r = doc.regs[i]
    if (r.oid && r.oid === openid) return { rid: r.rid, name: r.name, plusOne: !!r.plusOne, status: r.status, code: r.code, checkedIn: !!r.checkedIn, ans: r.ans || '',
      kp: r.kp ? 1 : 0, kw: r.kw ? 1 : 0, kx: r.kx ? 1 : 0, paid: r.paid ? 1 : 0, gave: r.gave ? 1 : 0 }
  }
  return null
}

// ---------- 预约的规矩（和小程序本地的规矩一致：见 src/store/index.js 的 book / slotUsed） ----------
function bookId(sid) { return sid + BOOK_KEY }
function typeOf(sp, id) {
  var ts = (sp && sp.book && sp.book.types) || []
  for (var i = 0; i < ts.length; i++) if (ts[i].id === id) return ts[i]
  return null
}
function holds(b) { return HOLD.indexOf(b.status) >= 0 }
// 一个时段已经约掉多少：按人的项目数人头，按组的数组数
function slotUse(list, bt, date, time) {
  var n = 0
  list.forEach(function (b) { if (b.typeId === bt.id && b.date === date && b.time === time && holds(b)) n += bt.unit === '组' ? 1 : b.party })
  return n
}
// 给客人看的：近期每个时段已经约掉多少（只有个数，看不到是谁）
function useOf(list, sp, today) {
  var out = {}
  list.forEach(function (b) {
    if (!holds(b) || b.time === FLEX || b.date < today) return
    var bt = typeOf(sp, b.typeId)
    if (!bt) return
    var k = b.typeId + '|' + b.date + '|' + b.time
    out[k] = (out[k] || 0) + (bt.unit === '组' ? 1 : b.party)
  })
  return out
}
// 给客人看的：我自己的预约
function myBooks(list, openid) {
  return list.filter(function (b) { return !!b.oid && b.oid === openid }).map(function (b) {
    return { kid: b.kid, name: b.name, typeId: b.typeId, date: b.date, time: b.time, party: b.party, note: b.note, status: b.status, ownerMsg: b.ownerMsg || '', proposal: b.proposal || null }
  })
}
// 给主理人看的：全部预约，不带任何人的 openid
function ownerBooks(list) {
  return list.map(function (b) {
    return { kid: b.kid, gid: b.gid, name: b.name, typeId: b.typeId, date: b.date, time: b.time, party: b.party, note: b.note, status: b.status,
      ownerMsg: b.ownerMsg || '', proposal: b.proposal || null, by: b.by || '', live: !!b.oid, at: b.at }
  })
}

// ---------- 数据库（只用最基本的几种操作，测试里的假数据库实现的也是这几种） ----------
function Store(db) { this.db = db; this._ = db.command }
Store.prototype.get = function (coll, id) {
  return this.db.collection(coll).where({ _id: id }).limit(1).get().then(function (r) { return (r.data && r.data[0]) || null })
}
Store.prototype.list = function (coll, where) {
  var db = this.db, out = []
  function page(skip) {
    var q = db.collection(coll).where(where)
    if (skip) q = q.skip(skip)
    return q.limit(100).get().then(function (r) {
      var rows = r.data || []
      out = out.concat(rows)
      return rows.length === 100 && out.length < 1000 ? page(skip + 100) : out
    })
  }
  return page(0)
}
Store.prototype.add = function (coll, doc) { return this.db.collection(coll).add({ data: doc }) }
// 只在版本号没变的时候写（别人先写了就返回 false，调用的地方重读再来）
Store.prototype.swap = function (coll, id, rev, patch) {
  var data = {}, _ = this._
  Object.keys(patch).forEach(function (k) {
    var v = patch[k]
    // 对象和数组整个换掉（直接传对象的话，数据库只会合并里面的字段）
    data[k] = v && typeof v === 'object' ? _.set(v) : v
  })
  data.rev = rev + 1
  return this.db.collection(coll).where({ _id: id, rev: rev }).update({ data: data }).then(function (r) { return !!(r.stats && r.stats.updated === 1) })
}
Store.prototype.removeWhere = function (coll, where) { return this.db.collection(coll).where(where).remove() }
// 只改这几项、不看版本号（几处各改各的字段，不会互相盖掉）
Store.prototype.patch = function (coll, id, patch) {
  var data = {}, _ = this._
  Object.keys(patch).forEach(function (k) { var v = patch[k]; data[k] = v && typeof v === 'object' ? _.set(v) : v })
  return this.db.collection(coll).where({ _id: id }).update({ data: data }).then(function (r) { return !!(r.stats && r.stats.updated === 1) })
}
// 集合还没建的时候建一下（已经有了会报错，不用管）
Store.prototype.ensure = function () {
  var db = this.db
  var one = function (name) { return db.createCollection(name).then(function () {}, function () {}) }
  return one(C_SPACE).then(function () { return one(C_EVENT) }).then(function () { return one(room.C_ROOM) }).then(function () { return one(room.C_PULSE) })
    .then(function () { return one(host.C_HOST) }).then(function () { return one(host.C_WISH) }).then(function () { return one(host.C_ARCH) })
}

// 读一场活动、改它、带着版本号写回去；撞车了就重读重来
function mutate(st, id, now, fn) {
  var tries = 0
  function once() {
    return st.get(C_EVENT, id).then(function (doc) {
      if (!doc) return fail('unknown')
      if (doc.gone) return fail('gone')
      var out = fn(doc)
      if (out && out.ok === false) return out
      if (out && out.same) return out
      return st.swap(C_EVENT, id, doc.rev, { ev: doc.ev, regs: doc.regs, at: now }).then(function (won) {
        if (won) return out
        tries += 1
        if (tries >= TRIES) return fail('busy')
        // 好几个人同时报同一场：各自错开一点再重来，不然会一直撞在一起
        return new Promise(function (go) { setTimeout(go, 5 + Math.floor(Math.random() * 40 * tries)) }).then(once)
      })
    })
  }
  return once()
}
// 一家空间的预约：读、改、带着版本号写回去，撞车了就重读重来。四个月以前的顺手清掉。
// 还没有这一份的时候：真要写了才建（只是看看、或者没约上，不留一份空的）
function mutateBooks(st, sp, now, fn) {
  var tries = 0, id = bookId(sp._id)
  function again() {
    tries += 1
    if (tries >= TRIES) return fail('busy')
    return new Promise(function (go) { setTimeout(go, 5 + Math.floor(Math.random() * 40 * tries)) }).then(once)
  }
  function once() {
    return st.get(C_EVENT, id).then(function (doc) {
      var fresh = !doc
      if (fresh) doc = { list: [] }
      var cut = dateAdd(todayCN(now), -KEEP_DAYS)
      doc.list = (doc.list || []).filter(function (b) { return b.date >= cut })
      var out = fn(doc)
      if (out && out.ok === false) return out
      if (out && out.same) return out
      // 这家空间的第一个预约。别人正好也在建这一份（同一个 _id 会被拒绝）：重读重来
      if (fresh) return st.add(C_EVENT, { _id: id, bsid: sp._id, owner: sp.owner, list: doc.list, rev: 1, at: now }).then(function () { return out }, again)
      return st.swap(C_EVENT, id, doc.rev, { list: doc.list, at: now }).then(function (won) { return won ? out : again() })
    })
  }
  return once()
}
function ownedSpace(st, sid, openid) {
  return st.get(C_SPACE, sid).then(function (sp) {
    if (!sp) return fail('unknown')
    if (sp.owner !== openid) return fail('denied')
    if (sp.gone) return fail('gone')
    return { ok: true, sp: sp }
  })
}

// 云存储里的封面照片：删空间、删活动的时候一起删掉，朋友那边也就看不到了。
// 只删这家空间自己目录下、小程序自己起的名字（covers/<sid>/<名字>.jpg）；check = 先看看这家空间别处是不是还在用同一张。
// 删不成不要紧（不影响这次请求），最多是云存储里多留一张没人用的照片。
// （换封面时不删旧的：主理人可能还有另一台手机拿着旧的编号，删了它那边一保存，封面就坏了）
function dropCovers(st, cx, sid, list, check) {
  if (!cx.files || !okId(sid)) return Promise.resolve()
  var mine = new RegExp('^cloud://[^/]+/covers/' + sid + '/[A-Za-z0-9_-]+\\.jpg$'), out = []
  list.forEach(function (c) { if (typeof c === 'string' && mine.test(c) && out.indexOf(c) < 0) out.push(c) })
  if (!out.length) return Promise.resolve()
  var used = !check ? Promise.resolve({}) : Promise.all([st.get(C_SPACE, sid), st.list(C_EVENT, { sid: sid })]).then(function (r) {
    var u = {}
    if (r[0] && !r[0].gone && r[0].space && r[0].space.cover) u[r[0].space.cover] = 1
    r[1].forEach(function (doc) { if (!doc.gone && doc.ev && doc.ev.cover) u[doc.ev.cover] = 1 })
    return u
  })
  return used.then(function (u) {
    var gone = out.filter(function (c) { return !u[c] })
    return gone.length ? cx.files.remove(gone) : null
  }).then(function () {}, function () {})
}
// 小组帖子里的照片（groups/<sid>/<名字>.jpg）：删帖子、删空间时一起删。一张照片只属于一篇帖子，不用看别处
function dropPics(cx, sid, list) {
  if (!cx.files || !okId(sid)) return Promise.resolve()
  var mine = new RegExp('^cloud://[^/]+/groups/' + sid + '/[A-Za-z0-9_-]+\\.jpg$'), out = []
  ;(list || []).forEach(function (c) { if (typeof c === 'string' && mine.test(c) && out.indexOf(c) < 0) out.push(c) })
  if (!out.length) return Promise.resolve()
  return Promise.resolve().then(function () { return cx.files.remove(out) }).then(function () {}, function () {})
}

// ---------- 月光标本（0.24 起） ----------
// 活动开始以后，主理人挑一张照片、写一句给大家的话（还可以给某一位写一句），送给签到过的人。
// 一场活动一份：_id = sid + '..k' + eid（记 ksid、keid，没有 sid：按 sid 找活动时碰不到它）。
// 每位收到的客人一份：_id = sid + '..q' + eid + '.' + 名单那一行的编号（koid = 那位客人的 openid，kq = 1），
// 里面抄一份活动名、空间名、日期、照片和给大家的那句：「我的标本」按 koid 一次查齐。写给某一位的话只在 TA 那一份里。
// 照片在云存储 keeps/<sid>/ 下：小组的照片墙删了帖子、删活动、删空间都不删它；主理人换掉、撤回时才删。
// 只送给签到过、用自己微信报名的人（主理人手记的名字、带来的朋友没有微信身份）
var KEEP_K = '..k', KEEP_Q = '..q', KEEP_LINE = 40, KEEP_MINE = 300
function keepId(sid, eid) { return sid + KEEP_K + eid }
function keepQId(sid, eid, rid) { return sid + KEEP_Q + eid + '.' + rid }
function keepPhotoOk(sid, v) { return typeof v === 'string' && v.length <= 300 && new RegExp('^cloud://[^/]+/keeps/' + sid + '/[A-Za-z0-9_-]+\\.jpg$').test(v) }
function wallPhotoOk(sid, v) { return typeof v === 'string' && v.length <= 300 && new RegExp('^cloud://[^/]+/groups/' + sid + '/[A-Za-z0-9_-]+\\.jpg$').test(v) }
function keepTo(doc) { return (doc.regs || []).filter(function (r) { return !!r.checkedIn && !!r.oid && r.status === 'confirmed' }) }
// 客人看到的那一份（没有别人的话，也没有任何人的 openid）
function keepGuestView(q) {
  return { sid: q.ksid, eid: q.keid, title: q.title || '', space: q.space || '', date: q.date || '', time: q.time || '', photo: q.photo || '',
    line: q.line || '', note: q.note || '', name: q.name || '', at: q.at || 0, upd: q.upd || 0, hide: !!q.hide }
}
// 主理人看到的：照片、给大家的话、送给了谁、写给每一位的话
function keepHostView(k, qs) {
  return { photo: k.photo || '', line: k.line || '', at: k.at || 0, upd: k.upd || 0, title: k.title || '', space: k.space || '', date: k.date || '', time: k.time || '',
    to: qs.map(function (q) { return { rid: q.krid, name: q.name || '', note: q.note || '', at: q.at || 0 } }) }
}
// 小组照片墙上的一张：复制一份到标本自己的位置（cx.files.copy，见 index.js）。复制不了返回 null
function copyWall(cx, sid, eid, src, now) {
  if (!cx.files || typeof cx.files.copy !== 'function') return Promise.resolve(null)
  var path = 'keeps/' + sid + '/' + eid + '-' + now.toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg'
  return Promise.resolve().then(function () { return cx.files.copy(src, path) }).then(function (id) { return keepPhotoOk(sid, id) ? id : null }, function () { return null })
}
// 不用了的标本照片（换掉了、撤回了）：删掉。只删 keeps/<sid>/ 下的
function dropKeepPhoto(cx, sid, list) {
  var out = (list || []).filter(function (c) { return keepPhotoOk(sid, c) })
  if (!cx.files || !out.length) return Promise.resolve()
  return Promise.resolve().then(function () { return cx.files.remove(out) }).then(function () {}, function () {})
}
// 一次并发写这么多份，写得快，也不至于把数据库挤满
function inChunks(list, n, fn) {
  var i = 0
  function next() {
    if (i >= list.length) return Promise.resolve()
    var part = list.slice(i, i + n)
    i += n
    return Promise.all(part.map(fn)).then(next)
  }
  return next()
}

// ---------- 小组 ----------
function okPid(v) { return okId(v) && v.charAt(0) === 'p' }
function postId(sid, pid) { return sid + POST_KEY + pid }
// 帖子里的照片：只收这家空间小组目录下的（groups/<sid>/<名字>.jpg），比例 r = 高 / 宽
function cleanImgs(list, sid) {
  var mine = new RegExp('^cloud://[^/]+/groups/' + sid + '/[A-Za-z0-9_-]+\\.jpg$')
  return (Array.isArray(list) ? list : []).slice(0, MAX_IMGS).map(function (m) {
    m = m || {}
    return { f: typeof m.f === 'string' && m.f.length <= 300 && mine.test(m.f) ? m.f : '', r: num(m.r, 0.3, 3, 1.25) }
  }).filter(function (m) { return !!m.f })
}
// 这个微信号在这家空间算什么：'owner' 主理人；'member' 社群成员（在小程序里报过这家的活动、或者约过）；'' 都不是
function roleIn(st, sp, openid) {
  if (!openid) return Promise.resolve('')
  if (sp.owner === openid) return Promise.resolve('owner')
  return Promise.all([st.list(C_EVENT, { sid: sp._id }), st.get(C_EVENT, bookId(sp._id))]).then(function (r) {
    var hit = r[0].some(function (doc) { return !doc.gone && (doc.regs || []).some(function (x) { return !!x.oid && x.oid === openid }) })
    if (!hit && r[1]) hit = (r[1].list || []).some(function (b) { return !!b.oid && b.oid === openid })
    return hit ? 'member' : ''
  })
}
// 发帖、评论、点赞之前：空间还在，我是主理人或者社群成员
function memberSpace(st, sid, openid) {
  return st.get(C_SPACE, sid).then(function (sp) {
    if (!sp) return fail('unknown')
    if (sp.gone) return fail('gone')
    return roleIn(st, sp, openid).then(function (role) { return role ? { ok: true, sp: sp, host: role === 'owner' } : fail('notmember') })
  })
}
// 给手机看的一篇帖子：不带任何人的 openid，只说哪篇、哪条是我自己的
function postView(doc, openid) {
  var likes = doc.likes || []
  return {
    pid: doc.pid, topic: doc.topic || '', text: doc.text || '', imgs: doc.imgs || [], name: doc.name || '', host: !!doc.host, mine: !!openid && doc.oid === openid,
    nl: likes.length, liked: !!openid && likes.indexOf(openid) >= 0, feat: !!doc.feat, hid: !!doc.hid, at: doc.at,
    cms: (doc.cms || []).map(function (c) { return { cid: c.cid, name: c.name || '', host: !!c.host, mine: !!openid && c.oid === openid, text: c.text, re: c.re || '', at: c.at } }),
  }
}
// 读一篇帖子、改它（点赞、评论、精选、隐藏）、带着版本号写回去；撞车了就重读重来。回答里带上改完的样子
function mutatePost(st, id, cx, fn) {
  var tries = 0
  function once() {
    return st.get(C_EVENT, id).then(function (doc) {
      if (!doc) return fail('nopost')
      var out = fn(doc)
      if (out && out.ok === false) return out
      if (out && out.same) { out.post = postView(doc, cx.openid); return out }
      return st.swap(C_EVENT, id, doc.rev, { likes: doc.likes || [], cms: doc.cms || [], feat: !!doc.feat, hid: !!doc.hid, up: cx.now }).then(function (won) {
        if (won) { out.post = postView(doc, cx.openid); return out }
        tries += 1
        if (tries >= TRIES) return fail('busy')
        return new Promise(function (go) { setTimeout(go, 5 + Math.floor(Math.random() * 40 * tries)) }).then(once)
      })
    })
  }
  return once()
}
// 发出去的字先过微信的内容安全检测（cx.check，见 index.js）。检测不了（权限没生效、超时、出错）就放行：
// 只有微信明确说 risky 才拦下。scene：3 = 论坛（帖子），2 = 评论
function checkText(cx, text, scene) {
  if (!cx.check || !text) return Promise.resolve(true)
  return Promise.resolve().then(function () { return cx.check(cx.openid, text, scene) }).then(function (v) { return v !== 'risky' }, function () { return true })
}

// ---------- 每一种请求 ----------
var actions = {
  hello: function (st, d, cx) { return Promise.resolve({ ok: true, v: VERSION, now: cx.now, who: cx.openid ? 1 : 0 }) },

  // 主理人：建空间 / 改空间资料
  saveSpace: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    var c = cleanSpace(d)
    if (!c.space.name) return Promise.resolve(fail('bad', 'name'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      // 没带小程序链接（旧版本）：留着云上原来的；数据库里不存 undefined
      if (c.space.mini === undefined) {
        if (sp && sp.space && sp.space.mini) c.space.mini = sp.space.mini
        else delete c.space.mini
      }
      if (!sp) {
        var book = c.book || cleanBook(null), topics = c.topics || []
        return st.add(C_SPACE, { _id: d.sid, owner: cx.openid, type: c.type, openDays: c.openDays, space: c.space, book: book, topics: topics, rev: 1, at: cx.now, gone: false })
          .then(function () { return { ok: true, rev: 1, book: book, topics: topics } })
      }
      if (sp.owner !== cx.openid) return fail('denied')
      if (sp.gone) return fail('gone')
      // 手机上新选的照片还没传上去：封面先不动，留着云上原来那张
      if (d.keepCover) c.space.cover = (sp.space && sp.space.cover) || ''
      var patch = { type: c.type, openDays: c.openDays, space: c.space, at: cx.now }
      if (c.book) patch.book = c.book
      if (c.topics) patch.topics = c.topics
      // 存下来的预约设置和话题带回去（收拾过的样子），主理人的手机认得出「这是我刚发的那份」
      return st.swap(C_SPACE, d.sid, sp.rev, patch).then(function (won) {
        return won ? { ok: true, rev: sp.rev + 1, book: c.book || sp.book || null, topics: c.topics || sp.topics || [] } : fail('busy')
      })
    })
  },

  // 主理人：删掉自己的空间（留一个「已经不在了」的记号，朋友那边才知道）
  removeSpace: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    var tries = 0, covers = [], pics = []
    function once() {
      return st.get(C_SPACE, d.sid).then(function (sp) {
        if (!sp || sp.gone) return { ok: true }
        if (sp.owner !== cx.openid) return fail('denied')
        if (sp.space && sp.space.cover) covers.push(sp.space.cover)
        return st.list(C_EVENT, { sid: d.sid }).then(function (docs) {
          docs.forEach(function (doc) { if (doc.ev && doc.ev.cover) covers.push(doc.ev.cover) })
          return st.removeWhere(C_EVENT, { sid: d.sid })
        }).then(function () {
          return st.removeWhere(C_EVENT, { _id: bookId(d.sid) }) // 预约一起删掉
        }).then(function () {
          // 小组的帖子和照片也一起删掉
          return st.list(C_EVENT, { psid: d.sid }).then(function (posts) {
            posts.forEach(function (p) { (p.imgs || []).forEach(function (m) { if (m && m.f) pics.push(m.f) }) })
            return posts.length ? st.removeWhere(C_EVENT, { psid: d.sid }) : null
          })
        }).then(function () {
          return st.swap(C_SPACE, d.sid, sp.rev, { gone: true, at: cx.now, space: { name: sp.space.name } })
        }).then(function (won) {
          if (won) return dropCovers(st, cx, d.sid, covers, false).then(function () { return dropPics(cx, d.sid, pics) }).then(function () { return { ok: true } })
          // 正好在另一台手机上改了资料：重读一遍再删
          tries += 1
          return tries >= TRIES ? fail('busy') : once()
        })
      })
    }
    return once()
  },

  // 主理人：发布 / 修改一场活动。第一次上传时可以带上手机里已有的名单（云端开通前记下的那些）
  saveEvent: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    var ev = cleanEvent(d.ev)
    if (!ev.title || !ev.date || !ev.time) return Promise.resolve(fail('bad', 'event'))
    var id = d.sid + '.' + d.eid
    var iceOff = 0, kpNote = '', saved = ev
    // 破冰卡里有没通过检测的卡：回话里带上拿掉了几张和存下来的那一份。留念票没按主理人说的改（已经有人拿着）：带上存下来的那一份
    var told = function (out) { if (iceOff) { out.iceOff = iceOff; out.ice = saved.ice } if (kpNote) { out.kpNote = kpNote; out.kp = saved.kp } return out }
    return ownedSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      return st.get(C_EVENT, id).then(function (doc) {
        return checkIce(cx, ev.ice, doc && doc.ev && doc.ev.ice).then(function (n) {
          iceOff = n
          if (!doc) {
            var regs = (Array.isArray(d.regs) ? d.regs : []).slice(0, MAX_REGS).map(function (r) { return cleanReg(r, cx.now) }).filter(function (r) { return r.name })
            regs.forEach(function (r) { r.code = freeCode(regs, r.code, r) })
            settle(regs, ev.capacity, ev.kp)
            // 主理人手记时选了留念票的：按名单顺序，最多这场的张数，只给确认了的（候补的记下想要；没轮上的记下）
            var held = 0
            regs.forEach(function (r) {
              var want = !!(r.kp && ev.kp)
              delete r.kp
              if (want && r.status === 'confirmed' && held < ev.kp.n) { r.kp = 1; held++ }
              else {
                delete r.gave
                if (want) { if (r.status === 'waitlist') r.kw = 1; else r.kx = 1 }
              }
              bare(r)
            })
            if (!ev.kp) ev.kp = undefined
            var fresh = { _id: id, sid: d.sid, eid: d.eid, owner: cx.openid, ev: keepNew(ev, null), regs: regs, rev: 1, at: cx.now, gone: false }
            return st.add(C_EVENT, fresh).then(function () { return told({ ok: true, eid: d.eid, regs: ownerRegs(fresh), seats: seatsOf(fresh), rev: 1 }) })
          }
          return mutate(st, id, cx.now, function (cur) {
            // 撞车重来时，从主理人发来的那一份重新开始（上一次按旧名单补过的留念票不算）
            var e1 = JSON.parse(JSON.stringify(ev))
            // 手机上新选的照片还没传上去：封面先不动，留着云上原来那张
            if (d.keepCover) e1.cover = (cur.ev && cur.ev.cover) || ''
            var oldKp = (cur.ev && cur.ev.kp) || null
            cur.ev = keepNew(e1, cur.ev)
            kpNote = kpFix(cur.ev, cur.regs, oldKp)
            saved = cur.ev
            settle(cur.regs, cur.ev.capacity, cur.ev.kp)
            return told({ ok: true, eid: d.eid, regs: ownerRegs(cur), seats: seatsOf(cur), rev: cur.rev + 1 })
          })
        })
      })
    })
  },

  // 主理人：删掉一场活动（名单一起清掉，留一个「取消了」的记号）
  removeEvent: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    var id = d.sid + '.' + d.eid, tries = 0
    function once() {
      return st.get(C_EVENT, id).then(function (doc) {
        if (!doc || doc.gone) return { ok: true }
        if (doc.owner !== cx.openid) return fail('denied')
        var cover = doc.ev && doc.ev.cover
        var ev = {}
        Object.keys(doc.ev || {}).forEach(function (k) { ev[k] = doc.ev[k] })
        ev.cover = ''
        return st.swap(C_EVENT, id, doc.rev, { gone: true, regs: [], ev: ev, at: cx.now }).then(function (won) {
          if (won) return dropCovers(st, cx, d.sid, [cover], true).then(function () { return { ok: true } })
          // 正好有人在报名（名单刚被改过）：重读一遍再删
          tries += 1
          return tries >= TRIES ? fail('busy') : once()
        })
      })
    }
    return once()
  },

  // 主理人：把这家空间的活动和名单都取下来
  sync: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    return ownedSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      return Promise.all([st.list(C_EVENT, { sid: d.sid }), st.get(C_EVENT, bookId(d.sid))]).then(function (r) {
        var docs = r[0], events = [], gone = []
        docs.forEach(function (doc) {
          if (doc.gone) gone.push(doc.eid)
          else events.push({ eid: doc.eid, ev: doc.ev, regs: ownerRegs(doc), seats: seatsOf(doc), rev: doc.rev })
        })
        return { ok: true, type: o.sp.type, openDays: o.sp.openDays, space: o.sp.space, rev: o.sp.rev, events: events, gone: gone,
          book: o.sp.book || null, books: r[1] ? ownerBooks(r[1].list || []) : [], topics: o.sp.topics || [] }
      })
    })
  },

  // 这个微信号建过的空间（换了手机、重装以后找回来用）
  mine: function (st, d, cx) {
    return st.list(C_SPACE, { owner: cx.openid }).then(function (rows) {
      return { ok: true, spaces: rows.filter(function (s) { return !s.gone }).map(function (s) { return { sid: s._id, type: s.type, openDays: s.openDays, space: s.space, book: s.book || null } }) }
    })
  },

  // 任何拿到卡片的人：看这家空间现在的资料、近期的活动、还剩几个位置、我自己的报名
  look: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      if (!sp) return { ok: true, unknown: true }
      if (sp.gone) return { ok: true, spaceGone: true }
      return Promise.all([st.list(C_EVENT, { sid: d.sid }), st.get(C_EVENT, bookId(d.sid))]).then(function (r) {
        var docs = r[0], bl = (r[1] && r[1].list) || []
        var from = todayCN(cx.now - 60 * 86400000), events = [], gone = []
        docs.forEach(function (doc) {
          if (doc.gone) { gone.push(doc.eid); return }
          var my = myView(doc, cx.openid)
          if (doc.ev.date < from && !my) return
          events.push({ eid: doc.eid, ev: doc.ev, seats: seatsOf(doc), my: my })
        })
        return { ok: true, mine: sp.owner === cx.openid, type: sp.type, openDays: sp.openDays, space: sp.space, events: events, gone: gone,
          book: sp.book || null, use: useOf(bl, sp, todayCN(cx.now)), books: cx.openid ? myBooks(bl, cx.openid) : [] }
      })
    })
  },

  // 客人：报名（或者把之前手机里的报名补到云上）
  signUp: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    var name = str(d.name, 20), gid = str(d.gid, 40), plusOne = !!d.plusOne, by = str(d.by, 20)
    if (!name) return Promise.resolve(fail('bad', 'name'))
    if (!cx.openid) return Promise.resolve(fail('denied'))
    return mutate(st, d.sid + '.' + d.eid, cx.now, function (doc) {
      var regs = doc.regs, cap = doc.ev.capacity
      var find = function (f) { for (var i = 0; i < regs.length; i++) if (f(regs[i])) return regs[i]; return null }
      var past = doc.ev.date < todayCN(cx.now)
      plusOne = plusOne && !!doc.ev.allowPlusOne
      var r = find(function (x) { return x.oid === cx.openid })
      // 主理人之前替我记过（点开过我的报名卡片，或者手记了我的名字）：那一行就是我
      if (!r && gid) r = find(function (x) { return !x.oid && x.gid === gid })
      if (!r) r = find(function (x) { return !x.oid && !x.gid && x.name === name })
      var keep = null
      if (r && r.plusOne !== plusOne && !past && !r.checkedIn) {
        // 带不带朋友变了：等于取消后重新报一次，位置重新排（留念票也重新排：还想要、还有才给；付过的记号跟着人走）
        keep = { by: r.by, code: r.code, ans: r.ans, ansAt: r.ansAt, kp: r.kp || r.kw, paid: r.paid }
        regs.splice(regs.indexOf(r), 1)
        settle(regs, cap, doc.ev.kp)
        r = null
      }
      if (r) {
        r.oid = cx.openid
        if (gid) r.gid = gid
        if (r.name !== name) { r.name = name; r.at = cx.now }
        r.code = freeCode(regs, d.code || r.code, r)
        if (by && !r.by) r.by = by
        return { ok: true, my: myView(doc, cx.openid), seats: seatsOf(doc), again: true }
      }
      if (past) return fail('past')
      if (regs.length >= MAX_REGS) return fail('full')
      var row = { rid: rid('g', cx.now), oid: cx.openid, gid: gid, name: name, plusOne: plusOne, status: place(regs, cap, plusOne), code: freeCode(regs, d.code || (keep && keep.code), null),
        checkedIn: false, by: (keep && keep.by) || by, src: 'guest', at: cx.now }
      // 带不带朋友变了、重新排一次：之前写的回答跟着走
      if (keep && keep.ans) { row.ans = keep.ans; row.ansAt = keep.ansAt || cx.now }
      if (keep && keep.paid) row.paid = 1
      // 选了留念票（0.24 起）：确认了的马上给，没有了就报成普通票、告诉 TA；候补的记下想要
      var kpGone = (d.kp || (keep && keep.kp)) ? kpWant(regs, row, doc.ev.kp) : false
      regs.push(row)
      var out = { ok: true, my: myView(doc, cx.openid), seats: seatsOf(doc) }
      if (kpGone) out.kpGone = 1
      return out
    })
  },

  // 客人：取消自己的报名，空出来的位置给候补
  cancel: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    return mutate(st, d.sid + '.' + d.eid, cx.now, function (doc) {
      var i = -1
      doc.regs.forEach(function (r, k) { if (r.oid && r.oid === cx.openid) i = k })
      if (i < 0) return { ok: true, same: true, seats: seatsOf(doc) }
      // 拿着的留念票跟着这一行一起放出来；候补里想要的人补上时还有就给
      doc.regs.splice(i, 1)
      settle(doc.regs, doc.ev.capacity, doc.ev.kp)
      return { ok: true, seats: seatsOf(doc) }
    }).then(function (r) { return r.code === 'unknown' || r.code === 'gone' ? { ok: true } : r })
  },

  // 客人：换票（0.24 起）。on = 换成留念票（候补中的只是记下「补上时想要」），否则换回普通票。
  // 活动开始以后不能换；主理人已经记下付过钱、给过东西的，要换先找主理人（免得钱对不上）
  kpSet: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    var on = !!d.on
    return mutate(st, d.sid + '.' + d.eid, cx.now, function (doc) {
      var r = null
      doc.regs.forEach(function (x) { if (x.oid && x.oid === cx.openid) r = x })
      var no = function (code) { var f = fail(code); f.my = myView(doc, cx.openid); f.seats = seatsOf(doc); return f }
      if (!r) return fail('noreg')
      if (cx.now >= startOf(doc.ev)) return no('started')
      var same = { ok: true, same: true, my: myView(doc, cx.openid), seats: seatsOf(doc) }
      if (on) {
        if (!doc.ev.kp) return no('nokp')
        if (r.kp || (r.status === 'waitlist' && r.kw)) return same
        if (r.paid || r.gave) return no('paid')
        if (r.status === 'waitlist') { r.kw = 1; delete r.kx }
        else if (kpHeld(doc.regs) >= doc.ev.kp.n) return no('kpgone')
        else { r.kp = 1; delete r.kw; delete r.kx }
      } else {
        if (!r.kp && !r.kw && !r.kx) return same
        if (r.kp && (r.paid || r.gave)) return no('paid')
        delete r.kp; delete r.kw; delete r.kx
      }
      return { ok: true, my: myView(doc, cx.openid), seats: seatsOf(doc) }
    })
  },

  // 客人：只看自己这一张票（0.24 起）。票开着的时候隔几秒问一次，主理人一签到，票就变成欢迎页。
  // 只读一份文档、只回本人那一行，比整家空间的 look 轻得多
  ticket: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    return st.get(C_EVENT, d.sid + '.' + d.eid).then(function (doc) {
      if (!doc) return { ok: true, unknown: true }
      if (doc.gone) return { ok: true, gone: true }
      return { ok: true, my: myView(doc, cx.openid) }
    })
  },

  // 主理人：做好月光标本，送给签到过的人（0.24 起）。同一个动作也用来改（换照片、撤回照片、改那句话）和补送给后来签到的人：
  // 每次都按现在的名单送一遍。photo：'' = 不放照片（撤回）；keeps/<sid>/ 下手机传上来的；或者小组照片墙上的（复制一份）。
  // 给大家的那句、写给每一位的话：新写的、改过的先过内容安全检测，没通过就整份不送，告诉主理人是哪一句
  keepSend: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    if (d.photo != null && typeof d.photo !== 'string') return Promise.resolve(fail('bad', 'photo'))
    var line = str(d.line, KEEP_LINE), notes = {}, photo = d.photo || ''
    if (d.notes && typeof d.notes === 'object' && !Array.isArray(d.notes)) {
      Object.keys(d.notes).slice(0, MAX_REGS).forEach(function (rid) { var t = okId(rid) ? str(d.notes[rid], KEEP_LINE) : ''; if (t) notes[rid] = t })
    }
    var kid = keepId(d.sid, d.eid)
    return ownedSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      return Promise.all([st.get(C_EVENT, d.sid + '.' + d.eid), st.get(C_EVENT, kid), st.list(C_EVENT, { ksid: d.sid, keid: d.eid, kq: 1 })]).then(function (r) {
        var doc = r[0], k = r[1], qs = r[2]
        if (!doc) return fail('unknown')
        if (doc.gone) return fail('gone')
        if (cx.now < startOf(doc.ev)) return fail('early')
        if (photo && !keepPhotoOk(d.sid, photo) && !wallPhotoOk(d.sid, photo)) return fail('bad', 'photo')
        var to = keepTo(doc)
        if (!to.length) return fail('nobody')
        var had = {}
        qs.forEach(function (q) { had[q.krid] = q })
        // 新写的、改过的字才查
        var checks = []
        if (line && !(k && k.line === line)) checks.push({ what: 'line', text: line })
        to.forEach(function (x) { var t = notes[x.rid]; if (t && !(had[x.rid] && had[x.rid].note === t)) checks.push({ what: x.rid, text: t }) })
        return Promise.all(checks.map(function (c) { return checkText(cx, c.text, 1) })).then(function (pass) {
          for (var i = 0; i < pass.length; i++) if (!pass[i]) return fail('risky', checks[i].what)
          var same = k && photo === k.photo
          return (wallPhotoOk(d.sid, photo) && !same ? copyWall(cx, d.sid, d.eid, photo, cx.now) : Promise.resolve(photo)).then(function (ph) {
            if (ph === null) return fail('photo')
            var base = { title: doc.ev.title, space: (o.sp.space && o.sp.space.name) || '', date: doc.ev.date, time: doc.ev.time, photo: ph, line: line, upd: cx.now }
            var oldPhoto = k ? k.photo || '' : ''
            var write = k
              ? st.patch(C_EVENT, kid, base)
              : st.add(C_EVENT, { _id: kid, ksid: d.sid, keid: d.eid, owner: cx.openid, title: base.title, space: base.space, date: base.date, time: base.time, photo: ph, line: line, at: cx.now, upd: cx.now })
            return write.then(function () {
              var keepRids = {}
              return inChunks(to, 10, function (x) {
                keepRids[x.rid] = 1
                var q = had[x.rid], id = keepQId(d.sid, d.eid, x.rid)
                var mine = { koid: x.oid, name: x.name, note: notes[x.rid] || '', title: base.title, space: base.space, date: base.date, time: base.time, photo: ph, line: line, upd: cx.now }
                if (q) return st.patch(C_EVENT, id, mine)
                mine._id = id; mine.ksid = d.sid; mine.keid = d.eid; mine.krid = x.rid; mine.kq = 1; mine.owner = cx.openid; mine.at = cx.now; mine.hide = false
                return st.add(C_EVENT, mine)
              }).then(function () {
                // 已经不在「签到过」里的（主理人撤销了签到、把这一行拿掉了）：收回那一份
                var gone = qs.filter(function (q) { return !keepRids[q.krid] })
                return inChunks(gone, 10, function (q) { return st.removeWhere(C_EVENT, { _id: q._id }) })
              }).then(function () {
                return oldPhoto && oldPhoto !== ph ? dropKeepPhoto(cx, d.sid, [oldPhoto]) : null
              }).then(function () { return st.list(C_EVENT, { ksid: d.sid, keid: d.eid, kq: 1 }) }).then(function (now) {
                var k2 = { photo: ph, line: line, at: k ? k.at : cx.now, upd: cx.now, title: base.title, space: base.space, date: base.date, time: base.time }
                // 还送不到的人：签到了、但不是自己在小程序里报的名（主理人手记的、发卡片来的），和带来的朋友
                var skip = (doc.regs || []).filter(function (x) { return x.checkedIn && x.status === 'confirmed' && !x.oid }).map(function (x) { return x.name })
                return { ok: true, keep: keepHostView(k2, now), skip: skip, plus: to.filter(function (x) { return x.plusOne }).length }
              })
            })
          })
        })
      })
    })
  },

  // 看一份月光标本。主理人：照片、那句话、送给了谁、写给每一位的话；客人：只有自己那一份。没有就是 keep: null
  keepGet: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    return st.get(C_EVENT, keepId(d.sid, d.eid)).then(function (k) {
      if (!k) return { ok: true, keep: null }
      if (k.owner === cx.openid) return st.list(C_EVENT, { ksid: d.sid, keid: d.eid, kq: 1 }).then(function (qs) { return { ok: true, host: true, keep: keepHostView(k, qs) } })
      return st.list(C_EVENT, { ksid: d.sid, keid: d.eid, koid: cx.openid }).then(function (qs) { return { ok: true, keep: qs.length ? keepGuestView(qs[0]) : null } })
    })
  },

  // 客人：「我的标本」，各家空间送给我的都在这里（0.24 起）。按 koid 一次查齐：换了手机、空间不在这台手机上也找得回来。
  // 最近的在前，最多 KEEP_MINE 份；藏起来的也给（hide: true），页面上放在最下面
  keeps: function (st, d, cx) {
    return st.list(C_EVENT, { koid: cx.openid, kq: 1 }).then(function (qs) {
      var list = qs.map(keepGuestView)
      list.sort(function (a, b) {
        var x = (b.date || '') + ' ' + (b.time || ''), y = (a.date || '') + ' ' + (a.time || '')
        return x < y ? -1 : x > y ? 1 : (b.at || 0) - (a.at || 0)
      })
      return { ok: true, keeps: list.slice(0, KEEP_MINE) }
    })
  },

  // 客人：把一份标本从自己的「我的标本」里藏起来（hide: true），或者放回来。只动自己那一份；主理人那边不变
  keepHide: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    var hide = !!d.hide
    return st.list(C_EVENT, { ksid: d.sid, keid: d.eid, koid: cx.openid, kq: 1 }).then(function (qs) {
      if (!qs.length) return fail('none')
      return Promise.all(qs.map(function (q) { return st.patch(C_EVENT, q._id, { hide: hide }) })).then(function () { return { ok: true, hide: hide } })
    })
  },

  // 客人：回答主理人在这场活动上问的那个问题（0.24 起）。只写自己那一行，活动开始以后不能再改；
  // 先过内容安全检测。回答只有本人和主理人看得到（ownerRegs 给主理人，myView 只给本人）。空的 = 不答了
  answer: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    var text = str(d.text, 100)
    var id = d.sid + '.' + d.eid
    var look = function (doc) {
      if (!doc) return fail('unknown')
      if (doc.gone) return fail('gone')
      var r = null
      doc.regs.forEach(function (x) { if (x.oid && x.oid === cx.openid) r = x })
      if (!r) return fail('noreg')
      if (!doc.ev.ask && text) return fail('noask')
      if (cx.now >= startOf(doc.ev)) return fail('started')
      return { ok: true, r: r }
    }
    return st.get(C_EVENT, id).then(function (doc) {
      var pre = look(doc)
      if (!pre.ok) return pre
      if ((pre.r.ans || '') === text) return { ok: true, same: true, my: myView(doc, cx.openid) }
      return checkText(cx, text, 2).then(function (pass) {
        if (!pass) return fail('risky')
        return mutate(st, id, cx.now, function (cur) {
          var x = look(cur)
          if (!x.ok) return x
          if ((x.r.ans || '') === text) return { ok: true, same: true, my: myView(cur, cx.openid) }
          if (text) { x.r.ans = text; x.r.ansAt = cx.now } else { delete x.r.ans; delete x.r.ansAt }
          return { ok: true, my: myView(cur, cx.openid) }
        })
      })
    })
  },

  // 主理人：手记一位（微信里说要来的人），或者把点开的报名卡片记上
  ownerAdd: function (st, d, cx) { return ownerOp(st, d, cx, function (doc) {
    var regs = doc.regs, name = str(d.name, 20), gid = str(d.gid, 40), plusOne = !!d.plusOne
    if (!name) return fail('bad', 'name')
    var find = function (f) { for (var i = 0; i < regs.length; i++) if (f(regs[i])) return regs[i]; return null }
    var r = okId(d.rid) ? find(function (x) { return x.rid === d.rid }) : null
    if (!r && gid) r = find(function (x) { return x.gid === gid })
    if (!r) r = find(function (x) { return !x.gid && !x.oid && x.name === name })
    // 手记的名字（没有 gid）和名单上已有的人同名：算同一个人，不另起一行。
    // 小程序本地也是这个规矩（手记同名的人会提示「已经报过名了」）；这里接住的是主理人断网时记下、后来才发上来的那种
    if (!r && !gid) r = find(function (x) { return x.name === name })
    if (r) {
      if (gid && !r.gid) r.gid = gid
      // 本人已经在小程序里报上了的，以 TA 自己报的为准；否则卡片上的票号和 +1 说了算
      if (!r.oid) {
        if (d.code) r.code = freeCode(regs, d.code, r)
        r.name = name // 卡片上的名字，或者主理人后来给 TA 改的名字
        if (r.plusOne !== plusOne) { r.plusOne = plusOne; settle(regs, doc.ev.capacity, doc.ev.kp) }
      }
      return { ok: true }
    }
    if (regs.length >= MAX_REGS) return fail('full')
    var row = { rid: okId(d.rid) ? d.rid : rid('r', cx.now), oid: '', gid: gid, name: name, plusOne: plusOne, status: place(regs, doc.ev.capacity, plusOne), code: freeCode(regs, d.code, null), checkedIn: false, by: str(d.by, 20), src: 'owner', at: cx.now }
    // 主理人记的时候选了留念票（0.24 起）：和朋友自己报名一样的规矩；付过了也可以一起记上
    var kpGone = d.kp ? kpWant(regs, row, doc.ev.kp) : false
    if (d.paid) row.paid = 1
    regs.push(row)
    return kpGone ? { ok: true, kpGone: 1 } : { ok: true }
  }) },

  // 主理人：从名单上拿掉一行
  ownerRemove: function (st, d, cx) { return ownerOp(st, d, cx, function (doc) {
    var i = -1
    doc.regs.forEach(function (r, k) { if (r.rid === d.rid) i = k })
    if (i < 0) return { ok: true, same: true }
    doc.regs.splice(i, 1)
    settle(doc.regs, doc.ev.capacity, doc.ev.kp)
    return { ok: true }
  }) },

  // 主理人：在名单上记一笔（0.24 起）。f = 'paid' 付过了、'gave' 留念的东西给了、'kp' 这一位拿留念票还是普通票；on = 是 / 不是。
  // 留念票的张数照样算数：没有了就记不上（回话带上最新的名单）
  ownerMark: function (st, d, cx) { return ownerOp(st, d, cx, function (doc) {
    var r = null
    doc.regs.forEach(function (x) { if (x.rid === d.rid) r = x })
    if (!r) return { ok: true, same: true, missing: true }
    var on = !!d.on
    var no = function (code) { var f = fail(code); f.regs = ownerRegs(doc); f.seats = seatsOf(doc); return f }
    if (d.f === 'paid') {
      if (!!r.paid === on) return { ok: true, same: true }
      if (on) r.paid = 1; else delete r.paid
    } else if (d.f === 'gave') {
      if (!!r.gave === on) return { ok: true, same: true }
      if (on && !r.kp) return no('nokp')
      if (on) r.gave = 1; else delete r.gave
    } else if (d.f === 'kp') {
      if (on) {
        if (!doc.ev.kp) return no('nokp')
        if (r.kp || (r.status === 'waitlist' && r.kw)) return { ok: true, same: true }
        if (r.status === 'waitlist') { r.kw = 1; delete r.kx }
        else if (kpHeld(doc.regs) >= doc.ev.kp.n) return no('kpgone')
        else { r.kp = 1; delete r.kw; delete r.kx }
      } else {
        if (!r.kp && !r.kw && !r.kx) return { ok: true, same: true }
        delete r.kp; delete r.kw; delete r.kx; delete r.gave
      }
    } else return fail('bad')
    return { ok: true }
  }) },

  // 主理人：签到
  checkIn: function (st, d, cx) { return ownerOp(st, d, cx, function (doc) {
    var r = null
    doc.regs.forEach(function (x) { if (x.rid === d.rid) r = x })
    if (!r) return { ok: true, same: true, missing: true }
    if (r.status !== 'confirmed') return { ok: true, same: true, waiting: true }
    var on = d.on !== false
    if (r.checkedIn === on) return { ok: true, same: true }
    r.checkedIn = on
    // 几点签到的（0.24 起）：月光标本只送给签到了的人；撤销签到就拿掉
    if (on) r.inAt = cx.now
    else delete r.inAt
    return { ok: true }
  }) },

  // ---------- 预约 ----------
  // 客人：约一个时段（或者把之前手机里的预约补到云上）。kid 由客人的手机起，同一个预约重发不会记两次。
  // 约不上的时候也把最新的名额带回去，手机上好跟着改
  book: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.kid) || !okId(d.typeId)) return Promise.resolve(fail('bad'))
    var name = str(d.name, 20), gid = str(d.gid, 40), note = str(d.note, 100), by = str(d.by, 20)
    var date = dateOk(d.date) ? d.date : '', time = d.time === FLEX ? FLEX : timeOk(d.time) ? d.time : ''
    if (!name || !date || !time) return Promise.resolve(fail('bad'))
    if (time === FLEX && !note) return Promise.resolve(fail('bad', 'note'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      if (!sp) return fail('unknown')
      if (sp.gone) return fail('gone')
      var bt = typeOf(sp, d.typeId), today = todayCN(cx.now)
      var view = function (doc, out) { out.my = myBooks(doc.list, cx.openid); out.use = useOf(doc.list, sp, today); return out }
      return mutateBooks(st, sp, cx.now, function (doc) {
        var list = doc.list, old = null
        list.forEach(function (b) { if (b.kid === d.kid) old = b })
        // 已经约上了（上次的回答没收到，又发了一次）：照旧把现在的样子带回去
        if (old) return old.oid === cx.openid ? view(doc, { ok: true, same: true }) : fail('bad', 'kid')
        var no = function (code) { return view(doc, { ok: false, code: code, msg: '' }) }
        if (!bt || !bt.enabled) return no('closed')
        var party = int(d.party, 1, 999, 1)
        if (party > bt.maxParty) return no('party')
        if (date < today || date > dateAdd(today, bt.horizonDays)) return no('range')
        if ((sp.openDays || []).indexOf(weekday(date)) < 0) return no('closed')
        if (time !== FLEX) {
          if (bt.slots.indexOf(time) < 0) return no('slot')
          var at = Date.parse(date + 'T' + time + ':00+08:00')
          if (at <= cx.now) return no('past')
          // 手机上的钟和云上的钟可能差几分钟：差十分钟以内不拦
          if (at - cx.now < bt.advanceHours * 3600000 - 600000) return no('soon')
          if (list.some(function (b) { return b.oid === cx.openid && b.date === date && b.time === time && holds(b) })) return no('dup')
          if (slotUse(list, bt, date, time) + (bt.unit === '组' ? 1 : party) > bt.capacity) return no('full')
        }
        var mine = list.filter(function (b) { return b.oid === cx.openid && holds(b) && b.status !== 'arrived' && b.date >= today })
        if (mine.length >= MAX_MINE) return no('many')
        // 这一份太长了：先让出已经过去的（最早的先走；主理人手机上还留着），还不够就不收
        if (list.length >= MAX_BOOKS) {
          var past = list.filter(function (b) { return b.date < today }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
          var drop = past.slice(0, list.length - MAX_BOOKS + 1)
          list = doc.list = list.filter(function (b) { return drop.indexOf(b) < 0 })
          if (list.length >= MAX_BOOKS) return no('max')
        }
        list.push({ kid: d.kid, oid: cx.openid, gid: gid, name: name, typeId: bt.id, date: date, time: time, party: party, note: note,
          status: bt.approval || time === FLEX ? 'pending' : 'confirmed', ownerMsg: '', proposal: null, by: by, at: cx.now })
        return view(doc, { ok: true })
      })
    })
  },

  // 客人：取消自己的一个预约，时段空出来
  unbook: function (st, d, cx) { return guestBook(st, d, cx, function (b) {
    if (!b || ['pending', 'confirmed', 'proposed'].indexOf(b.status) < 0) return { ok: true, same: true }
    b.status = 'cancelled'
    return { ok: true }
  }) },

  // 客人：接受主理人提议的新时间
  bAccept: function (st, d, cx) { return guestBook(st, d, cx, function (b) {
    if (!b || b.status !== 'proposed' || !b.proposal) return { ok: true, same: true }
    b.date = b.proposal.date; b.time = b.proposal.time; b.proposal = null; b.status = 'confirmed'
    return { ok: true }
  }) },

  // 主理人：确认、婉拒、到店、未到，或者提议换个时间（都可以带一句话给客人）
  bSet: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.kid)) return Promise.resolve(fail('bad'))
    var s = d.s, msg = str(d.msg, 100)
    if (['confirmed', 'declined', 'arrived', 'noshow', 'proposed'].indexOf(s) < 0) return Promise.resolve(fail('bad'))
    if (s === 'proposed' && !(dateOk(d.date) && timeOk(d.time))) return Promise.resolve(fail('bad'))
    return ownedSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      var list = null
      return mutateBooks(st, o.sp, cx.now, function (doc) {
        list = doc.list
        var b = null
        list.forEach(function (x) { if (x.kid === d.kid) b = x })
        if (!b) return { ok: true, same: true, missing: true }
        // 客人那边正好先改了（比如已经取消了）：这次不改，把最新的带回去
        if ((FLOW[b.status] || []).indexOf(s) < 0 || (s === 'confirmed' && b.time === FLEX)) return { ok: true, same: true }
        if (s === 'proposed') b.proposal = { date: d.date, time: d.time }
        b.status = s
        if (msg) b.ownerMsg = msg
        return { ok: true }
      }).then(function (out) {
        if (out && out.ok && list) out.books = ownerBooks(list)
        return out
      })
    })
  },

  // ---------- 小组 ----------
  // 看这家的小组：主理人和社群成员拿到话题和最近的帖子；别人只知道自己还不是成员（看不到任何一篇）
  group: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      if (!sp) return { ok: true, unknown: true }
      if (sp.gone) return { ok: true, spaceGone: true }
      return roleIn(st, sp, cx.openid).then(function (role) {
        if (!role) return { ok: true, member: false }
        var host = role === 'owner'
        return st.list(C_EVENT, { psid: d.sid }).then(function (docs) {
          // 主理人收起来的帖子：只有主理人和作者自己看得到
          var posts = [], size = 0, more = false
          docs.filter(function (doc) { return !doc.hid || host || doc.oid === cx.openid })
            .sort(function (a, b) { return b.at - a.at }).slice(0, SHOW_POSTS).forEach(function (doc) {
              if (more) return
              var v = postView(doc, cx.openid), n = JSON.stringify(v).length
              if (posts.length && size + n > SHOW_CHARS) { more = true; return }
              size += n
              posts.push(v)
            })
          return { ok: true, member: true, host: host, topics: sp.topics || [], posts: posts }
        })
      })
    })
  },

  // 发一篇帖子。pid 由手机起，同一篇重发（上次的回答没收到）不会发成两篇
  post: function (st, d, cx) {
    if (!okId(d.sid) || !okPid(d.pid)) return Promise.resolve(fail('bad'))
    var text = str(d.text, MAX_TEXT), imgs = cleanImgs(d.imgs, d.sid), topic = okId(d.topic) ? d.topic : '', name = str(d.name, 20), gid = str(d.gid, 40)
    if (!text && !imgs.length) return Promise.resolve(fail('bad', 'empty'))
    var id = postId(d.sid, d.pid)
    var again = function (doc) { return doc && doc.oid === cx.openid ? { ok: true, same: true, post: postView(doc, cx.openid) } : fail('bad', 'pid') }
    return memberSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      if (!o.host && !name) return fail('bad', 'name')
      return st.get(C_EVENT, id).then(function (old) {
        if (old) return again(old)
        return checkText(cx, text, 3).then(function (pass) {
          if (!pass) return fail('risky')
          return st.list(C_EVENT, { psid: d.sid }).then(function (all) {
            if (all.length >= MAX_POSTS) return fail('max')
            var doc = { _id: id, psid: d.sid, pid: d.pid, owner: o.sp.owner, oid: cx.openid, gid: gid, name: o.host ? '' : name, host: o.host,
              topic: topic, text: text, imgs: imgs, likes: [], cms: [], feat: false, hid: false, rev: 1, at: cx.now }
            // 同一篇正好同时发了两次：第二次加不进去，读出来照旧算发上了
            return st.add(C_EVENT, doc).then(function () { return { ok: true, post: postView(doc, cx.openid) } }, function () { return st.get(C_EVENT, id).then(again) })
          })
        })
      })
    })
  },

  // 删一篇帖子：作者自己，或者这家的主理人。照片一起删
  unpost: function (st, d, cx) {
    if (!okId(d.sid) || !okPid(d.pid)) return Promise.resolve(fail('bad'))
    var id = postId(d.sid, d.pid)
    return Promise.all([st.get(C_SPACE, d.sid), st.get(C_EVENT, id)]).then(function (r) {
      var sp = r[0], doc = r[1]
      if (!doc || doc.psid !== d.sid) return { ok: true, same: true }
      if (doc.oid !== cx.openid && !(sp && sp.owner === cx.openid)) return fail('denied')
      return st.removeWhere(C_EVENT, { _id: id }).then(function () {
        return dropPics(cx, d.sid, (doc.imgs || []).map(function (m) { return m && m.f }))
      }).then(function () { return { ok: true } })
    })
  },

  // 点赞 / 取消点赞（on = false）。重发不会多算
  like: function (st, d, cx) {
    if (!okId(d.sid) || !okPid(d.pid)) return Promise.resolve(fail('bad'))
    return memberSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      return mutatePost(st, postId(d.sid, d.pid), cx, function (doc) {
        var likes = doc.likes = doc.likes || [], i = likes.indexOf(cx.openid), on = d.on !== false
        if (on === (i >= 0)) return { ok: true, same: true }
        if (on) likes.push(cx.openid)
        else likes.splice(i, 1)
        return { ok: true }
      })
    })
  },

  // 评论（re = 回复谁，写名字）。cid 由手机起，重发不会记两条
  comment: function (st, d, cx) {
    if (!okId(d.sid) || !okPid(d.pid) || !okId(d.cid)) return Promise.resolve(fail('bad'))
    var text = str(d.text, MAX_CM), name = str(d.name, 20), gid = str(d.gid, 40), re = str(d.re, 20)
    if (!text) return Promise.resolve(fail('bad', 'empty'))
    var id = postId(d.sid, d.pid)
    var has = function (doc) { return (doc.cms || []).some(function (c) { return c.cid === d.cid }) }
    return memberSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      if (!o.host && !name) return fail('bad', 'name')
      return st.get(C_EVENT, id).then(function (doc) {
        if (!doc) return fail('nopost')
        if (has(doc)) return { ok: true, same: true, post: postView(doc, cx.openid) }
        return checkText(cx, text, 2).then(function (pass) {
          if (!pass) return fail('risky')
          return mutatePost(st, id, cx, function (cur) {
            if (has(cur)) return { ok: true, same: true }
            var cms = cur.cms = cur.cms || []
            if (cms.length >= MAX_CMS) return fail('many')
            cms.push({ cid: d.cid, oid: cx.openid, gid: gid, name: o.host ? '' : name, host: o.host, text: text, re: re, at: cx.now })
            return { ok: true }
          })
        })
      })
    })
  },

  // 删一条评论：写评论的人自己，或者这家的主理人
  uncomment: function (st, d, cx) {
    if (!okId(d.sid) || !okPid(d.pid) || !okId(d.cid)) return Promise.resolve(fail('bad'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      if (!sp || sp.gone) return { ok: true, gone: true }
      var host = sp.owner === cx.openid
      return mutatePost(st, postId(d.sid, d.pid), cx, function (doc) {
        var cms = doc.cms = doc.cms || [], i = -1
        cms.forEach(function (c, k) { if (c.cid === d.cid) i = k })
        if (i < 0) return { ok: true, same: true }
        if (!host && cms[i].oid !== cx.openid) return fail('denied')
        cms.splice(i, 1)
        return { ok: true }
      }).then(function (r) { return r.code === 'nopost' ? { ok: true, gone: true } : r })
    })
  },

  // 主理人：精选到小组最上面 / 收起来（feat、hid 没带的不动）
  pmod: function (st, d, cx) {
    if (!okId(d.sid) || !okPid(d.pid)) return Promise.resolve(fail('bad'))
    return ownedSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      return mutatePost(st, postId(d.sid, d.pid), cx, function (doc) {
        var feat = d.feat === undefined ? !!doc.feat : !!d.feat, hid = d.hid === undefined ? !!doc.hid : !!d.hid
        if (feat === !!doc.feat && hid === !!doc.hid) return { ok: true, same: true }
        doc.feat = feat
        doc.hid = hid
        return { ok: true }
      })
    })
  },
}

// 多人破冰房间（0.26 起）：规矩都在 room.js 里，这里只是把它的几种请求接进来
var room = require('./room')({ str: str, fail: fail, checkText: checkText })
Object.keys(room.actions).forEach(function (k) { actions[k] = room.actions[k] })
// 主理人、想来下一局、档案、总后台（0.32 起）：规矩在 host.js
var host = require('./host')({ str: str, fail: fail, checkText: checkText, room: room })
Object.keys(host.actions).forEach(function (k) { actions[k] = host.actions[k] })
room.setHooks({ canOpen: host.canOpen, archive: host.archive })

// 客人改自己的一个预约：改完把我的预约和最新的名额带回去。空间不在了、预约不在了，都算办完（没什么可改的）
function guestBook(st, d, cx, fn) {
  if (!okId(d.sid) || !okId(d.kid)) return Promise.resolve(fail('bad'))
  return st.get(C_SPACE, d.sid).then(function (sp) {
    if (!sp || sp.gone) return { ok: true, gone: true }
    var today = todayCN(cx.now), view = null
    return mutateBooks(st, sp, cx.now, function (doc) {
      var b = null
      doc.list.forEach(function (x) { if (x.kid === d.kid && x.oid && x.oid === cx.openid) b = x })
      var out = fn(b)
      view = { my: myBooks(doc.list, cx.openid), use: useOf(doc.list, sp, today) }
      return out
    }).then(function (out) {
      if (out && out.ok && view) { out.my = view.my; out.use = view.use }
      return out
    })
  })
}

// 主理人对名单的改动：先确认这场活动是 TA 的，改完把最新的名单带回去
function ownerOp(st, d, cx, fn) {
  if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
  var view = null
  return mutate(st, d.sid + '.' + d.eid, cx.now, function (doc) {
    if (doc.owner !== cx.openid) return fail('denied')
    var out = fn(doc)
    view = { eid: doc.eid, regs: ownerRegs(doc), seats: seatsOf(doc) }
    return out
  }).then(function (out) {
    if (out && out.ok && view) { out.eid = view.eid; out.regs = view.regs; out.seats = view.seats }
    return out
  })
}

var OPEN = { hello: 1, look: 1 }
// 入口：event = { action, ...参数 }，cx = { db, openid, now, files, check }（files.remove(编号列表) 删云存储里的文件；
// check(openid, 字, 场景) 是内容安全检测，回答 'risky' 就拦下。两样都可以没有）
function handle(event, cx) {
  var fn = event && actions[event.action]
  if (!fn) return Promise.resolve(fail('bad', 'action'))
  // 除了打招呼和看一眼，别的都要知道是谁（微信会带上调用者的 openid；没有就是从控制台之类的地方来的）
  if (!cx.openid && !OPEN[event.action]) return Promise.resolve(fail('denied', 'who'))
  var st = new Store(cx.db)
  var run = function () { return fn(st, event, { openid: cx.openid || '', now: cx.now || Date.now(), files: cx.files || null, check: cx.check || null, bossKey: cx.bossKey || '' }) }
  // 头一次用的时候集合还不存在：建好再试一次
  return Promise.resolve().then(run).catch(function (e) {
    return st.ensure().then(run)
  }).catch(function (e) {
    return fail('error', String((e && (e.errMsg || e.message)) || e).slice(0, 300))
  })
}

module.exports = { handle: handle, VERSION: VERSION, room: room, host: host, C_SPACE: C_SPACE, C_EVENT: C_EVENT, BOOK_KEY: BOOK_KEY, POST_KEY: POST_KEY, MAX_REGS: MAX_REGS, Store: Store,
  _rules: { seatsUsed: seatsUsed, place: place, settle: settle, freeCode: freeCode, cleanBook: cleanBook, slotUse: slotUse, useOf: useOf } }
