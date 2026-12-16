// 得月的云端：空间、活动和报名名单都从这里读写。
// 小程序不直接碰数据库，所有改动都经过这一个云函数：谁是主理人、谁能改什么，在这里判断。
// 这个文件不依赖微信的 SDK：数据库（db）、调用者的 openid 和时间都由 index.js 传进来，
// 所以同一份代码能在测试里用一个假的数据库原样跑（见 edgen-tests/mp/cloud.mjs）。
// 写法保守（不用 ?. ?? 和对象展开），云函数的 Node 版本新旧都能跑。
'use strict'

var C_SPACE = 'wm_spaces' // _id = sid
var C_EVENT = 'wm_events' // _id = sid + '.' + eid
var VERSION = 1
var MAX_REGS = 600
var TRIES = 12 // 同一场活动的名单被别人先改了，最多重来这么多次
var TYPES = ['gallery', 'cafe', 'restaurant', 'bookstore', 'boutique', 'bar']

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

function cleanSpace(d) {
  var s = (d && d.space) || {}
  var days = Array.isArray(d && d.openDays) ? d.openDays.map(Number).filter(function (x) { return x >= 0 && x <= 6 && Math.floor(x) === x }) : []
  days = days.filter(function (x, i) { return days.indexOf(x) === i })
  return {
    type: TYPES.indexOf(d && d.type) >= 0 ? d.type : 'cafe',
    openDays: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
    space: {
      name: str(s.name, 20), district: str(s.district, 40), districtName: str(s.districtName, 12), area: str(s.area, 16), address: str(s.address, 40),
      hours: str(s.hours, 30), intro: str(s.intro, 80), cover: /^cloud:\/\//.test(s.cover || '') ? str(s.cover, 300) : '',
      x: num(s.x, 0, 100, 50), y: num(s.y, 0, 100, 50), placed: !!s.placed,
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
  }
}
function cleanReg(r, now) {
  r = r || {}
  return {
    rid: okId(r.rid) ? r.rid : rid('r', now), oid: '', gid: str(r.gid, 40), name: str(r.name, 20), plusOne: !!r.plusOne,
    status: r.status === 'waitlist' ? 'waitlist' : 'confirmed', code: /^\d{6}$/.test(String(r.code || '')) ? String(r.code) : code6(),
    checkedIn: !!r.checkedIn, by: str(r.by, 20), src: 'owner', at: now,
  }
}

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
// 有人取消或名额调大以后，按候补顺序补位（放得下才补，不跳队）
function settle(regs, cap) {
  for (var i = 0; i < regs.length; i++) {
    var r = regs[i]
    if (r.status !== 'waitlist') continue
    if (seatsUsed(regs) + 1 + (r.plusOne ? 1 : 0) <= cap) r.status = 'confirmed'
    else break
  }
}
// 票号在一场活动里不能撞：撞了就换一个
function freeCode(regs, want, self) {
  var used = {}
  regs.forEach(function (r) { if (r !== self) used[r.code] = 1 })
  var c = /^\d{6}$/.test(String(want || '')) ? String(want) : code6()
  for (var i = 0; i < 50 && used[c]; i++) c = code6()
  return c
}
function seatsOf(doc) { return { used: seatsUsed(doc.regs), wait: waiting(doc.regs), cap: doc.ev.capacity } }
// 给主理人看的名单：不带 openid，只说这一行是不是本人在小程序里报的
function ownerRegs(doc) {
  return doc.regs.map(function (r) {
    return { rid: r.rid, gid: r.gid, name: r.name, plusOne: !!r.plusOne, status: r.status, code: r.code, checkedIn: !!r.checkedIn, by: r.by || '', src: r.src, live: !!r.oid, at: r.at }
  })
}
function myView(doc, openid) {
  for (var i = 0; i < doc.regs.length; i++) {
    var r = doc.regs[i]
    if (r.oid && r.oid === openid) return { rid: r.rid, name: r.name, plusOne: !!r.plusOne, status: r.status, code: r.code, checkedIn: !!r.checkedIn }
  }
  return null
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
// 集合还没建的时候建一下（已经有了会报错，不用管）
Store.prototype.ensure = function () {
  var db = this.db
  var one = function (name) { return db.createCollection(name).then(function () {}, function () {}) }
  return one(C_SPACE).then(function () { return one(C_EVENT) })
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

// ---------- 每一种请求 ----------
var actions = {
  hello: function (st, d, cx) { return Promise.resolve({ ok: true, v: VERSION, now: cx.now, who: cx.openid ? 1 : 0 }) },

  // 主理人：建空间 / 改空间资料
  saveSpace: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    var c = cleanSpace(d)
    if (!c.space.name) return Promise.resolve(fail('bad', 'name'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      if (!sp) {
        return st.add(C_SPACE, { _id: d.sid, owner: cx.openid, type: c.type, openDays: c.openDays, space: c.space, rev: 1, at: cx.now, gone: false })
          .then(function () { return { ok: true, rev: 1 } })
      }
      if (sp.owner !== cx.openid) return fail('denied')
      if (sp.gone) return fail('gone')
      // 手机上新选的照片还没传上去：封面先不动，留着云上原来那张
      if (d.keepCover) c.space.cover = (sp.space && sp.space.cover) || ''
      return st.swap(C_SPACE, d.sid, sp.rev, { type: c.type, openDays: c.openDays, space: c.space, at: cx.now }).then(function (won) {
        return won ? { ok: true, rev: sp.rev + 1 } : fail('busy')
      })
    })
  },

  // 主理人：删掉自己的空间（留一个「已经不在了」的记号，朋友那边才知道）
  removeSpace: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    var tries = 0, covers = []
    function once() {
      return st.get(C_SPACE, d.sid).then(function (sp) {
        if (!sp || sp.gone) return { ok: true }
        if (sp.owner !== cx.openid) return fail('denied')
        if (sp.space && sp.space.cover) covers.push(sp.space.cover)
        return st.list(C_EVENT, { sid: d.sid }).then(function (docs) {
          docs.forEach(function (doc) { if (doc.ev && doc.ev.cover) covers.push(doc.ev.cover) })
          return st.removeWhere(C_EVENT, { sid: d.sid })
        }).then(function () {
          return st.swap(C_SPACE, d.sid, sp.rev, { gone: true, at: cx.now, space: { name: sp.space.name } })
        }).then(function (won) {
          if (won) return dropCovers(st, cx, d.sid, covers, false).then(function () { return { ok: true } })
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
    return ownedSpace(st, d.sid, cx.openid).then(function (o) {
      if (!o.ok) return o
      return st.get(C_EVENT, id).then(function (doc) {
        if (!doc) {
          var regs = (Array.isArray(d.regs) ? d.regs : []).slice(0, MAX_REGS).map(function (r) { return cleanReg(r, cx.now) }).filter(function (r) { return r.name })
          regs.forEach(function (r) { r.code = freeCode(regs, r.code, r) })
          settle(regs, ev.capacity)
          var fresh = { _id: id, sid: d.sid, eid: d.eid, owner: cx.openid, ev: ev, regs: regs, rev: 1, at: cx.now, gone: false }
          return st.add(C_EVENT, fresh).then(function () { return { ok: true, eid: d.eid, regs: ownerRegs(fresh), seats: seatsOf(fresh), rev: 1 } })
        }
        return mutate(st, id, cx.now, function (cur) {
          // 手机上新选的照片还没传上去：封面先不动，留着云上原来那张
          if (d.keepCover) ev.cover = (cur.ev && cur.ev.cover) || ''
          cur.ev = ev
          settle(cur.regs, ev.capacity)
          return { ok: true, eid: d.eid, regs: ownerRegs(cur), seats: seatsOf(cur), rev: cur.rev + 1 }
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
      return st.list(C_EVENT, { sid: d.sid }).then(function (docs) {
        var events = [], gone = []
        docs.forEach(function (doc) {
          if (doc.gone) gone.push(doc.eid)
          else events.push({ eid: doc.eid, ev: doc.ev, regs: ownerRegs(doc), seats: seatsOf(doc), rev: doc.rev })
        })
        return { ok: true, type: o.sp.type, openDays: o.sp.openDays, space: o.sp.space, rev: o.sp.rev, events: events, gone: gone }
      })
    })
  },

  // 这个微信号建过的空间（换了手机、重装以后找回来用）
  mine: function (st, d, cx) {
    return st.list(C_SPACE, { owner: cx.openid }).then(function (rows) {
      return { ok: true, spaces: rows.filter(function (s) { return !s.gone }).map(function (s) { return { sid: s._id, type: s.type, openDays: s.openDays, space: s.space } }) }
    })
  },

  // 任何拿到卡片的人：看这家空间现在的资料、近期的活动、还剩几个位置、我自己的报名
  look: function (st, d, cx) {
    if (!okId(d.sid)) return Promise.resolve(fail('bad'))
    return st.get(C_SPACE, d.sid).then(function (sp) {
      if (!sp) return { ok: true, unknown: true }
      if (sp.gone) return { ok: true, spaceGone: true }
      return st.list(C_EVENT, { sid: d.sid }).then(function (docs) {
        var from = todayCN(cx.now - 60 * 86400000), events = [], gone = []
        docs.forEach(function (doc) {
          if (doc.gone) { gone.push(doc.eid); return }
          var my = myView(doc, cx.openid)
          if (doc.ev.date < from && !my) return
          events.push({ eid: doc.eid, ev: doc.ev, seats: seatsOf(doc), my: my })
        })
        return { ok: true, mine: sp.owner === cx.openid, type: sp.type, openDays: sp.openDays, space: sp.space, events: events, gone: gone }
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
        // 带不带朋友变了：等于取消后重新报一次，位置重新排
        keep = { by: r.by, code: r.code }
        regs.splice(regs.indexOf(r), 1)
        settle(regs, cap)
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
      regs.push({ rid: rid('g', cx.now), oid: cx.openid, gid: gid, name: name, plusOne: plusOne, status: place(regs, cap, plusOne), code: freeCode(regs, d.code || (keep && keep.code), null),
        checkedIn: false, by: (keep && keep.by) || by, src: 'guest', at: cx.now })
      return { ok: true, my: myView(doc, cx.openid), seats: seatsOf(doc) }
    })
  },

  // 客人：取消自己的报名，空出来的位置给候补
  cancel: function (st, d, cx) {
    if (!okId(d.sid) || !okId(d.eid)) return Promise.resolve(fail('bad'))
    return mutate(st, d.sid + '.' + d.eid, cx.now, function (doc) {
      var i = -1
      doc.regs.forEach(function (r, k) { if (r.oid && r.oid === cx.openid) i = k })
      if (i < 0) return { ok: true, same: true, seats: seatsOf(doc) }
      doc.regs.splice(i, 1)
      settle(doc.regs, doc.ev.capacity)
      return { ok: true, seats: seatsOf(doc) }
    }).then(function (r) { return r.code === 'unknown' || r.code === 'gone' ? { ok: true } : r })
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
        if (r.plusOne !== plusOne) { r.plusOne = plusOne; settle(regs, doc.ev.capacity) }
      }
      return { ok: true }
    }
    if (regs.length >= MAX_REGS) return fail('full')
    regs.push({ rid: okId(d.rid) ? d.rid : rid('r', cx.now), oid: '', gid: gid, name: name, plusOne: plusOne, status: place(regs, doc.ev.capacity, plusOne), code: freeCode(regs, d.code, null), checkedIn: false, by: str(d.by, 20), src: 'owner', at: cx.now })
    return { ok: true }
  }) },

  // 主理人：从名单上拿掉一行
  ownerRemove: function (st, d, cx) { return ownerOp(st, d, cx, function (doc) {
    var i = -1
    doc.regs.forEach(function (r, k) { if (r.rid === d.rid) i = k })
    if (i < 0) return { ok: true, same: true }
    doc.regs.splice(i, 1)
    settle(doc.regs, doc.ev.capacity)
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
    return { ok: true }
  }) },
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
// 入口：event = { action, ...参数 }，cx = { db, openid, now, files }（files.remove(编号列表) 删云存储里的文件，可以没有）
function handle(event, cx) {
  var fn = event && actions[event.action]
  if (!fn) return Promise.resolve(fail('bad', 'action'))
  // 除了打招呼和看一眼，别的都要知道是谁（微信会带上调用者的 openid；没有就是从控制台之类的地方来的）
  if (!cx.openid && !OPEN[event.action]) return Promise.resolve(fail('denied', 'who'))
  var st = new Store(cx.db)
  var run = function () { return fn(st, event, { openid: cx.openid || '', now: cx.now || Date.now(), files: cx.files || null }) }
  // 头一次用的时候集合还不存在：建好再试一次
  return Promise.resolve().then(run).catch(function (e) {
    return st.ensure().then(run)
  }).catch(function (e) {
    return fail('error', String((e && (e.errMsg || e.message)) || e).slice(0, 300))
  })
}

module.exports = { handle: handle, VERSION: VERSION, C_SPACE: C_SPACE, C_EVENT: C_EVENT, MAX_REGS: MAX_REGS, Store: Store, _rules: { seatsUsed: seatsUsed, place: place, settle: settle, freeCode: freeCode } }
