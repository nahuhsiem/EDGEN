// 真实环境自检。平时关着：只有云函数的环境变量 WM_SELFTEST=1 时 index.js 才放行（部署时加 SELFTEST=1）。
// 做两件事，只碰 zzselftest 开头的记录，走完全部删掉：
//   1) 数据库：core.js 依赖的那几种读写，在这个环境的数据库上是不是我以为的那样；
//   2) 流程：用几个假身份把「建空间 → 发活动 → 报名 → 候补 → 签到 → 取消 → 预约 → 小组 → 删除」走一遍；
//      0.26 起还有多人破冰房间（同时进来、「我还在」、匿名写、过期清理），房间也只碰自检自己开的。
// 结果是一行行的 ✓ / ✗，给人看的。写法和 core.js 一样保守。
'use strict'

function brief(v) {
  var s = typeof v === 'string' ? v : JSON.stringify(v)
  return String(s === undefined ? v : s).slice(0, 140)
}
// 深比较：键的顺序不算
function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  var ka = Object.keys(a).sort(), kb = Object.keys(b).sort()
  if (ka.length !== kb.length) return false
  for (var i = 0; i < ka.length; i++) if (ka[i] !== kb[i] || !same(a[ka[i]], b[kb[i]])) return false
  return true
}

function run(cx, core) {
  var db = cx.db, st = new core.Store(db)
  var S = core.C_SPACE, E = core.C_EVENT
  var budget = cx.budget || 20000
  var lines = [], pass = 0, failed = 0, skipped = 0, t0 = Date.now()
  var tag = 'zzselftest' + t0.toString(36) + Math.floor(Math.random() * 1000)

  function step(name, fn) {
    if (Date.now() - t0 > budget) { skipped++; return Promise.resolve() }
    var t = Date.now()
    return Promise.resolve().then(fn).then(function (res) {
      var ok = res === true || !!(res && res.ok === true)
      if (ok) pass++; else failed++
      lines.push((ok ? '✓ ' : '✗ ') + name + ' ' + (Date.now() - t) + 'ms' + (res && res.note ? ' ' + res.note : ok ? '' : ' ' + brief(res)))
    }, function (e) {
      failed++
      lines.push('✗ ' + name + ' ' + (Date.now() - t) + 'ms 抛错：' + brief((e && (e.errMsg || e.message)) || e))
    })
  }
  function note(name, fn) { // 只记下看到了什么，不算对错
    if (Date.now() - t0 > budget) { skipped++; return Promise.resolve() }
    var t = Date.now()
    return Promise.resolve().then(fn).then(function (v) { lines.push('· ' + name + ' ' + (Date.now() - t) + 'ms ' + brief(v)) },
      function (e) { lines.push('· ' + name + ' ' + (Date.now() - t) + 'ms 抛错：' + brief((e && (e.errMsg || e.message)) || e)) })
  }
  function raw(id) { return db.collection(E).where({ _id: id }).limit(1).get().then(function (r) { return (r.data && r.data[0]) || null }) }
  function call(openid, data) { return core.handle(data, { db: db, openid: openid, now: Date.now() }) }
  function reg(i) { return { rid: 'r' + i, oid: i % 2 ? 'zz-o' + i : '', gid: 'g' + i, name: '客人' + i, plusOne: i % 3 === 0, status: 'confirmed', code: String(100000 + i), checkedIn: false, by: '', src: 'guest', at: i } }

  var ev1 = { title: '自检 🌙 A/B', date: '2099-01-01', time: '19:30', place: '二楼', capacity: 2, price: 0, membersOnly: false, allowPlusOne: true, desc: '第一行\n第二行', cover: '', extra: 'x' }
  var ev2 = { title: '改过了', date: '2099-01-02', time: '20:00', place: '', capacity: 3, price: 68.5, membersOnly: true, allowPlusOne: false, desc: '', cover: '' }
  var idA = tag + '.a'
  var docA = { _id: idA, sid: tag, eid: 'a', owner: 'zz-owner', ev: ev1, regs: [], rev: 1, at: 1, gone: false }
  var owner = 'zz-owner-' + tag, g1 = 'zz-g1-' + tag, g2 = 'zz-g2-' + tag
  var eidF = 'f1', eidG = 'f2', ridG1 = ''
  var evF = { title: '自检活动', date: '2099-01-01', time: '19:30', place: '', capacity: 2, price: 0, membersOnly: false, allowPlusOne: true, desc: '' }

  var p = Promise.resolve()
  var then = function (f) { p = p.then(f) }

  // ---------- 1) 数据库 ----------
  then(function () { return note('建集合 ' + S, function () { return db.createCollection(S).then(function () { return '新建好了' }) }) })
  then(function () { return note('建集合 ' + E, function () { return db.createCollection(E).then(function () { return '新建好了' }) }) })
  then(function () { return step('写一条（自己定 _id）', function () { return db.collection(E).add({ data: docA }).then(function (r) { return r && r._id === idA ? true : { ok: false, note: '返回 ' + brief(r) } }) }) })
  then(function () { return step('同一个 _id 再写会被拒绝', function () { return db.collection(E).add({ data: docA }).then(function (r) { return { ok: false, note: '居然写进去了 ' + brief(r) } }, function () { return true }) }) })
  then(function () { return step('按 _id 读回来，内容一字不差', function () { return raw(idA).then(function (d) { return same(d, docA) ? true : { ok: false, note: brief(d) } }) }) })
  then(function () { return step('带版本号改：版本对得上就写', function () {
    return st.swap(E, idA, 1, { ev: ev2, regs: [reg(1), reg(2), reg(3)], at: 2 }).then(function (won) {
      if (!won) return { ok: false, note: '没写进去' }
      return raw(idA).then(function (d) {
        if (!d || d.rev !== 2) return { ok: false, note: 'rev=' + (d && d.rev) }
        if (!same(d.ev, ev2)) return { ok: false, note: '对象没有整个换掉：' + brief(d.ev) }
        if (!same(d.regs, [reg(1), reg(2), reg(3)])) return { ok: false, note: '名单不一样：' + brief(d.regs) }
        return d.sid === tag && d.owner === 'zz-owner' ? true : { ok: false, note: '别的字段被动了' }
      })
    })
  }) })
  then(function () { return step('带版本号改：版本过期就不写', function () {
    return st.swap(E, idA, 1, { ev: ev1, regs: [], at: 3 }).then(function (won) {
      if (won) return { ok: false, note: '过期的版本也写进去了' }
      return raw(idA).then(function (d) { return d && d.rev === 2 && d.regs.length === 3 ? true : { ok: false, note: brief(d) } })
    })
  }) })
  then(function () { return step('名单清空后读回来是空数组', function () {
    return st.swap(E, idA, 2, { ev: ev2, regs: [], at: 4 }).then(function (won) {
      return raw(idA).then(function (d) { return won && d && Array.isArray(d.regs) && d.regs.length === 0 && d.rev === 3 ? true : { ok: false, note: brief(d && d.regs) } })
    })
  }) })
  then(function () { return step('两个人同时改同一个版本：只有一个成功', function () {
    return Promise.all([st.swap(E, idA, 3, { ev: ev2, regs: [reg(1)], at: 5 }), st.swap(E, idA, 3, { ev: ev2, regs: [reg(2)], at: 5 })]).then(function (w) {
      return (w[0] ? 1 : 0) + (w[1] ? 1 : 0) === 1 ? true : { ok: false, note: brief(w) }
    })
  }) })
  then(function () { return step('600 人的名单写得进、读得回', function () {
    var big = []
    for (var i = 0; i < 600; i++) big.push(reg(i))
    return raw(idA).then(function (d) {
      return st.swap(E, idA, d.rev, { ev: ev2, regs: big, at: 6 }).then(function (won) {
        return raw(idA).then(function (d2) {
          return won && d2 && d2.regs.length === 600 && same(d2.regs[599], reg(599)) ? { ok: true, note: Math.round(JSON.stringify(d2).length / 1024) + 'KB' } : { ok: false, note: 'won=' + won + ' n=' + (d2 && d2.regs && d2.regs.length) }
        })
      })
    })
  }) })
  then(function () { return step('按 sid 找出一家空间的所有活动', function () {
    var b = { _id: tag + '.b', sid: tag, eid: 'b', owner: 'zz-owner', ev: ev1, regs: [], rev: 1, at: 1, gone: false }
    var c = { _id: tag + '.c', sid: tag, eid: 'c', owner: 'zz-owner', ev: ev1, regs: [], rev: 1, at: 1, gone: true }
    return db.collection(E).add({ data: b }).then(function () { return db.collection(E).add({ data: c }) }).then(function () { return st.list(E, { sid: tag }) }).then(function (rows) {
      var ids = rows.map(function (r) { return r.eid }).sort().join('')
      return ids === 'abc' ? true : { ok: false, note: '找到 ' + ids }
    })
  }) })
  then(function () { return note('翻页 skip(1).limit(1)', function () { return db.collection(E).where({ sid: tag }).skip(1).limit(1).get().then(function (r) { return (r.data || []).length + ' 条' }) }) })
  then(function () { return step('按 sid 删除', function () {
    return st.removeWhere(E, { sid: tag }).then(function (r) {
      return st.list(E, { sid: tag }).then(function (rows) { return rows.length === 0 ? { ok: true, note: '回报删了 ' + (r && r.stats && r.stats.removed) } : { ok: false, note: '还剩 ' + rows.length } })
    })
  }) })
  then(function () { return note('读一个不存在的集合', function () { return db.collection('wm_nope').where({ _id: 'x' }).limit(1).get().then(function (r) { return '没报错，' + (r.data || []).length + ' 条' }) }) })

  // ---------- 2) 流程 ----------
  then(function () { return step('主理人建空间', function () { return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', space: { name: '自检空间', district: 'haishu', districtName: '海曙' } }) }) })
  then(function () { return step('别人改不了这家空间', function () { return call(g1, { action: 'saveSpace', sid: tag, type: 'bar', space: { name: '抢' } }).then(function (r) { return r.code === 'denied' ? true : { ok: false, note: brief(r) } }) }) })
  then(function () { return step('没有身份的调用被拒绝', function () { return call('', { action: 'saveSpace', sid: tag + 'x', space: { name: '无名' } }).then(function (r) { return r.code === 'denied' ? true : { ok: false, note: brief(r) } }) }) })
  then(function () { return step('发布活动（2 个位置，可带一位）', function () { return call(owner, { action: 'saveEvent', sid: tag, eid: eidF, ev: evF }) }) })
  then(function () { return step('朋友看得到活动，还没人报', function () { return call(g1, { action: 'look', sid: tag }).then(function (r) { return r.ok && r.events.length === 1 && r.events[0].seats.used === 0 && !r.events[0].my && !r.mine ? true : { ok: false, note: brief(r) } }) }) })
  then(function () { return step('朋友甲带一位报名：占 2 个位置', function () { return call(g1, { action: 'signUp', sid: tag, eid: eidF, name: '甲', gid: 'gid-1', plusOne: true, code: '123456' }).then(function (r) { return r.ok && r.my.status === 'confirmed' && r.my.code === '123456' && r.seats.used === 2 ? true : { ok: false, note: brief(r) } }) }) })
  then(function () { return step('朋友乙报名：满了，排候补', function () { return call(g2, { action: 'signUp', sid: tag, eid: eidF, name: '乙', gid: 'gid-2' }).then(function (r) { return r.ok && r.my.status === 'waitlist' && r.seats.wait === 1 ? true : { ok: false, note: brief(r) } }) }) })
  then(function () { return step('主理人取名单：两行，不带任何人的 openid', function () {
    return call(owner, { action: 'sync', sid: tag }).then(function (r) {
      var regs = r.ok && r.events[0] && r.events[0].regs
      if (!regs || regs.length !== 2) return { ok: false, note: brief(r) }
      ridG1 = regs[0].rid
      return JSON.stringify(r).indexOf('zz-g') < 0 && regs[0].live && regs[1].live ? true : { ok: false, note: '名单里带出了身份' }
    })
  }) })
  then(function () { return step('主理人给甲签到', function () { return call(owner, { action: 'checkIn', sid: tag, eid: eidF, rid: ridG1 }).then(function (r) { return r.ok && r.regs[0].checkedIn ? true : { ok: false, note: brief(r) } }) }) })
  then(function () { return step('甲看自己的票：签到了，只带本人那一行', function () {
    return call(g1, { action: 'ticket', sid: tag, eid: eidF }).then(function (r) { return r.ok && r.my && r.my.checkedIn === true && !r.regs && JSON.stringify(r).indexOf('乙') < 0 ? true : { ok: false, note: brief(r) } })
  }) })
  then(function () { return step('月光标本：只送给签到过的人，写给某一位的话只有 TA 和主理人看得到', function () {
    // 今天零点开始的一场（已经开始了），甲报名、签到；乙报名、不签到
    var today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10), eidK = 'k1', ridK = ''
    var evK = { title: '自检标本', date: today, time: '00:00', place: '', capacity: 5, price: 0, membersOnly: false, allowPlusOne: false, desc: '' }
    return call(owner, { action: 'saveEvent', sid: tag, eid: eidK, ev: evK }).then(function () {
      return call(g1, { action: 'signUp', sid: tag, eid: eidK, name: '甲', gid: 'gid-1' })
    }).then(function () { return call(g2, { action: 'signUp', sid: tag, eid: eidK, name: '乙', gid: 'gid-2' }) }).then(function () {
      return call(owner, { action: 'sync', sid: tag })
    }).then(function (r) {
      var e = r.ok && r.events.filter(function (x) { return x.eid === eidK })[0]
      var row = e && e.regs.filter(function (x) { return x.name === '甲' })[0]
      if (!row) return { ok: false, note: brief(r) }
      ridK = row.rid
      return call(owner, { action: 'checkIn', sid: tag, eid: eidK, rid: ridK })
    }).then(function () {
      var notes = {}
      notes[ridK] = '谢谢你那天早到帮忙'
      return call(owner, { action: 'keepSend', sid: tag, eid: eidK, photo: '', line: '那晚的月亮替我们记着', notes: notes })
    }).then(function (r) {
      if (!r.ok || r.keep.to.length !== 1 || r.keep.to[0].note !== '谢谢你那天早到帮忙') return { ok: false, note: brief(r) }
      return Promise.all([call(g1, { action: 'keepGet', sid: tag, eid: eidK }), call(g2, { action: 'keepGet', sid: tag, eid: eidK })])
    }).then(function (r) {
      if (!r[0] || !r[0].ok) return r[0]
      var a = r[0].keep, b = r[1].keep
      if (!a || a.line !== '那晚的月亮替我们记着' || a.note !== '谢谢你那天早到帮忙' || a.name !== '甲' || a.title !== '自检标本') return { ok: false, note: brief(r[0]) }
      if (b !== null || JSON.stringify(r[0]).indexOf('zz-') >= 0) return { ok: false, note: '乙没签到也收到了，或者带出了身份 ' + brief(r[1]) }
      // 删掉这场活动：送出去的标本还在甲那里（后面几步数活动的场数，也不受这一场影响）
      return call(owner, { action: 'removeEvent', sid: tag, eid: eidK }).then(function () { return call(g1, { action: 'keepGet', sid: tag, eid: eidK }) }).then(function (g) {
        return g.ok && g.keep && g.keep.note === '谢谢你那天早到帮忙' ? true : { ok: false, note: '删了活动，标本跟着没了 ' + brief(g) }
      })
    })
  }) })
  then(function () { return step('我的标本：甲按自己的微信找回来，能藏起来；乙藏不了甲的', function () {
    return call(g1, { action: 'keeps' }).then(function (r) {
      var mine = r.ok && r.keeps.filter(function (x) { return x.sid === tag && x.eid === 'k1' })
      if (!mine || mine.length !== 1 || mine[0].hide || mine[0].note !== '谢谢你那天早到帮忙') return { ok: false, note: brief(r) }
      return call(g2, { action: 'keepHide', sid: tag, eid: 'k1', hide: true })
    }).then(function (r) {
      if (r.ok || r.code !== 'none') return { ok: false, note: '乙藏了甲的 ' + brief(r) }
      return call(g1, { action: 'keepHide', sid: tag, eid: 'k1', hide: true })
    }).then(function (r) {
      if (!r.ok || r.hide !== true) return { ok: false, note: brief(r) }
      return Promise.all([call(g1, { action: 'keeps' }), call(g2, { action: 'keeps' })])
    }).then(function (r) {
      var a = r[0].ok && r[0].keeps.filter(function (x) { return x.sid === tag && x.eid === 'k1' })[0]
      if (!a || a.hide !== true) return { ok: false, note: brief(r[0]) }
      return r[1].ok && !r[1].keeps.some(function (x) { return x.sid === tag }) ? true : { ok: false, note: '乙看到了甲的 ' + brief(r[1]) }
    })
  }) })
  then(function () { return step('甲取消：乙自动补上', function () {
    return call(g1, { action: 'cancel', sid: tag, eid: eidF }).then(function (r) {
      if (!r.ok || r.seats.used !== 1 || r.seats.wait !== 0) return { ok: false, note: brief(r) }
      return call(g2, { action: 'look', sid: tag }).then(function (l) { var e = l.ok && l.events.filter(function (x) { return x.eid === eidF })[0]; return e && e.my && e.my.status === 'confirmed' ? true : { ok: false, note: brief(e || l) } })
    })
  }) })
  then(function () { return step('回答问题：只有主理人和本人看得到；旧版本保存活动时问题不丢', function () {
    var ev = {}
    for (var k in evF) ev[k] = evF[k]
    ev.ask = '最近什么事让你开心？'
    ev.suit = '一个人来也不尴尬'
    return call(owner, { action: 'saveEvent', sid: tag, eid: eidF, ev: ev }).then(function () {
      return call(g2, { action: 'answer', sid: tag, eid: eidF, text: '自检的回答' })
    }).then(function (r) {
      if (!r.ok || !r.my || r.my.ans !== '自检的回答') return { ok: false, note: brief(r) }
      return call(owner, { action: 'saveEvent', sid: tag, eid: eidF, ev: evF }).then(function () { return call(owner, { action: 'sync', sid: tag }) }).then(function (s) {
        var e = s.ok && s.events.filter(function (x) { return x.eid === eidF })[0]
        if (!e || e.ev.ask !== ev.ask || e.ev.suit !== ev.suit || !e.regs[0] || e.regs[0].ans !== '自检的回答') return { ok: false, note: brief(e) }
        return call(g1, { action: 'look', sid: tag }).then(function (l) { return l.ok && JSON.stringify(l).indexOf('自检的回答') < 0 ? true : { ok: false, note: '别人看到了回答' } })
      })
    })
  }) })
  then(function () { return step('破冰卡：自己写的卡存得下（多的截掉），旧版本保存不丢，朋友看得到', function () {
    var ev = {}
    for (var k in evF) ev[k] = evF[k]
    ev.ice = { on: true, deep: 2, own: ['自检的一张卡', '自检的一张卡', '第二张', '3', '4', '5', '6', '第七张不收'] }
    return call(owner, { action: 'saveEvent', sid: tag, eid: eidF, ev: ev }).then(function (r) {
      if (!r.ok) return { ok: false, note: brief(r) }
      return call(owner, { action: 'saveEvent', sid: tag, eid: eidF, ev: evF })
    }).then(function () { return call(g1, { action: 'look', sid: tag }) }).then(function (l) {
      var e = l.ok && l.events.filter(function (x) { return x.eid === eidF })[0]
      var i = e && e.ev.ice
      return i && i.on === true && i.deep === 2 && i.own.length === 6 && i.own[0] === '自检的一张卡' && i.own[1] === '第二张' && i.own.indexOf('第七张不收') < 0 ? true : { ok: false, note: brief(e && e.ev) }
    })
  }) })
  then(function () { return step('主理人手记一位，再拿掉', function () {
    return call(owner, { action: 'ownerAdd', sid: tag, eid: eidF, rid: 'rhand1', name: '手记的人' }).then(function (r) {
      if (!r.ok || r.regs.length !== 2 || r.regs[1].live) return { ok: false, note: brief(r) }
      return call(owner, { action: 'ownerRemove', sid: tag, eid: eidF, rid: 'rhand1' }).then(function (r2) { return r2.ok && r2.regs.length === 1 ? true : { ok: false, note: brief(r2) } })
    })
  }) })
  then(function () { return step('主理人手记的名字和自己报名的人同名：不多出一行', function () {
    return call(owner, { action: 'ownerAdd', sid: tag, eid: eidF, rid: 'rhand2', name: '乙' }).then(function (r) { return r.ok && r.regs.length === 1 && r.regs[0].live ? true : { ok: false, note: brief(r) } })
  }) })
  then(function () { return step('主理人给手记的人改名：同一行跟着改', function () {
    return call(owner, { action: 'ownerAdd', sid: tag, eid: eidF, rid: 'rhand3', name: '丙' }).then(function (r) {
      if (!r.ok || r.regs.length !== 2) return { ok: false, note: brief(r) }
      return call(owner, { action: 'ownerAdd', sid: tag, eid: eidF, rid: 'rhand3', name: '丙丙' }).then(function (r2) {
        if (!r2.ok || r2.regs.length !== 2 || r2.regs[1].name !== '丙丙') return { ok: false, note: brief(r2) }
        return call(owner, { action: 'ownerRemove', sid: tag, eid: eidF, rid: 'rhand3' }).then(function (r3) { return r3.ok && r3.regs.length === 1 ? true : { ok: false, note: brief(r3) } })
      })
    })
  }) })
  then(function () { return step('5 个人同时报 3 个位置：3 个确认、2 个候补，一个不丢', function () {
    return call(owner, { action: 'saveEvent', sid: tag, eid: eidG, ev: { title: '抢位', date: '2099-02-01', time: '10:00', capacity: 3 } }).then(function () {
      var all = []
      for (var i = 0; i < 5; i++) all.push(call('zz-c' + i + '-' + tag, { action: 'signUp', sid: tag, eid: eidG, name: '并发' + i, gid: 'c' + i }))
      return Promise.all(all)
    }).then(function (rs) {
      var conf = 0, wait = 0, bad = 0, codes = {}
      rs.forEach(function (r) { if (!r.ok) bad++; else { codes[r.my.code] = 1; if (r.my.status === 'confirmed') conf++; else wait++ } })
      return bad === 0 && conf === 3 && wait === 2 && Object.keys(codes).length === 5 ? true : { ok: false, note: '确认 ' + conf + ' 候补 ' + wait + ' 失败 ' + bad + ' ' + brief(rs.filter(function (r) { return !r.ok })) }
    })
  }) })
  then(function () { return step('留念票：4 个人同时要 2 张，只有 2 个拿到；候补的补上时还有才给；取消就放出来', function () {
    var eidP = 'p1', who = function (i) { return 'zz-p' + i + '-' + tag }
    return call(owner, { action: 'saveEvent', sid: tag, eid: eidP, ev: { title: '留念票', date: '2099-03-01', time: '19:00', capacity: 5, price: 60, kp: { price: 160, what: '一张签名明信片', n: 2 } } }).then(function () {
      var all = []
      for (var i = 0; i < 4; i++) all.push(call(who(i), { action: 'signUp', sid: tag, eid: eidP, name: '留念' + i, gid: 'p' + i, kp: true }))
      return Promise.all(all)
    }).then(function (rs) {
      var got = rs.filter(function (r) { return r.ok && r.my.kp === 1 }).length, miss = rs.filter(function (r) { return r.ok && r.my.kp === 0 && r.my.kx === 1 && r.kpGone }).length
      if (got !== 2 || miss !== 2) return { ok: false, note: '拿到 ' + got + ' 没轮上 ' + miss + ' ' + brief(rs) }
      // 第 5、6 位：一位普通票占满名额，一位排候补、想要留念票
      return call(who(4), { action: 'signUp', sid: tag, eid: eidP, name: '留念4', gid: 'p4' }).then(function () {
        return call(who(5), { action: 'signUp', sid: tag, eid: eidP, name: '留念5', gid: 'p5', kp: true })
      }).then(function (r) {
        if (!r.ok || r.my.status !== 'waitlist' || r.my.kw !== 1 || r.my.kp !== 0) return { ok: false, note: '候补 ' + brief(r) }
        // 拿着留念票的一位取消：候补补上，留念票也给了 TA
        var holder = rs.map(function (x, k) { return x.my.kp ? k : -1 }).filter(function (k) { return k >= 0 })[0]
        return call(who(holder), { action: 'cancel', sid: tag, eid: eidP }).then(function () { return call(who(5), { action: 'ticket', sid: tag, eid: eidP }) }).then(function (t) {
          if (!t.ok || !t.my || t.my.status !== 'confirmed' || t.my.kp !== 1) return { ok: false, note: '补上 ' + brief(t) }
          return call(owner, { action: 'ownerMark', sid: tag, eid: eidP, rid: t.my.rid, f: 'paid', on: true })
        }).then(function (m) {
          var row = m.ok && m.regs.filter(function (x) { return x.name === '留念5' })[0]
          if (!row || row.paid !== 1 || row.kp !== 1 || m.regs.filter(function (x) { return x.kp }).length !== 2) return { ok: false, note: '记付款 ' + brief(m) }
          return call(owner, { action: 'removeEvent', sid: tag, eid: eidP }).then(function () { return true })
        })
      })
    })
  }) })
  then(function () { return step('封面：照片编号存得下，「先不动封面」留着原来那张', function () {
    var c1 = 'cloud://zz-selftest/covers/' + tag + '/space-a.jpg'
    return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', space: { name: '自检空间', cover: c1 } })
      .then(function () { return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', keepCover: true, space: { name: '自检空间', intro: '改了', cover: '' } }) })
      .then(function () { return call(g1, { action: 'look', sid: tag }) })
      .then(function (l) { return l.ok && l.space.cover === c1 && l.space.intro === '改了' ? true : { ok: false, note: brief(l.space) } })
  }) })
  // 自家小程序的链接（0.23）：真的数据库里也要「旧版本保存时不丢、拿掉就没了」
  then(function () { return step('自家小程序：链接存得下，旧版本保存不丢，拿掉就没了', function () {
    var c1 = 'cloud://zz-selftest/covers/' + tag + '/space-a.jpg', link = '#小程序://自检/预约/' + tag
    return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', space: { name: '自检空间', intro: '改了', cover: c1, mini: { link: link, label: '去小程序预约' } } })
      .then(function () { return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', keepCover: true, space: { name: '自检空间', intro: '改了', cover: '' } }) })
      .then(function () { return call(g1, { action: 'look', sid: tag }) })
      .then(function (l) {
        var m = l.ok && l.space.mini
        if (!(m && m.link === link && m.label === '去小程序预约' && l.space.cover === c1)) return { ok: false, note: brief(l.space) }
        return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', keepCover: true, space: { name: '自检空间', intro: '改了', cover: '', mini: null } })
          .then(function () { return call(g1, { action: 'look', sid: tag }) })
          .then(function (l2) { return l2.ok && l2.space.mini === null && l2.space.cover === c1 ? true : { ok: false, note: brief(l2.space) } })
      })
  }) })
  // 预约：一个项目、每个时段 1 位。日子用真的今天往后数（北京时间）
  var bookKey = tag + core.BOOK_KEY, winner = '', kidW = ''
  var bday = new Date(Date.now() + 8 * 3600000 + 3 * 86400000).toISOString().slice(0, 10)
  var bday2 = new Date(Date.now() + 8 * 3600000 + 4 * 86400000).toISOString().slice(0, 10)
  var btype = { id: 'zb1', name: '自检预约', slots: ['10:00', '15:00'], capacity: 1, unit: '人', maxParty: 1, approval: false, advanceHours: 0, horizonDays: 30 }
  function bookAs(who, kid) { return call(who, { action: 'book', sid: tag, kid: kid, typeId: 'zb1', date: bday, time: '10:00', party: 1, name: who === g1 ? '甲' : '乙', gid: who === g1 ? 'gid-1' : 'gid-2' }) }
  then(function () { return step('预约：主理人开放一个项目，朋友看得到，还没有预约那一份', function () {
    return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', openDays: [0, 1, 2, 3, 4, 5, 6], space: { name: '自检空间', intro: '改了', cover: 'cloud://zz-selftest/covers/' + tag + '/space-a.jpg' }, book: { types: [btype], note: '', appt: false } })
      .then(function () { return Promise.all([call(g1, { action: 'look', sid: tag }), raw(bookKey)]) })
      .then(function (r) { var l = r[0]; return l.ok && l.book && l.book.types.length === 1 && l.book.types[0].slots.join() === '10:00,15:00' && JSON.stringify(l.use) === '{}' && !r[1] ? true : { ok: false, note: brief([l.book, l.use, r[1]]) } })
  }) })
  then(function () { return step('两位朋友同时约最后一个位置：一位约上、一位约满', function () {
    return Promise.all([bookAs(g1, 'k1' + tag), bookAs(g2, 'k2' + tag)]).then(function (rs) {
      var okN = (rs[0].ok ? 1 : 0) + (rs[1].ok ? 1 : 0), fullN = (rs[0].code === 'full' ? 1 : 0) + (rs[1].code === 'full' ? 1 : 0)
      winner = rs[0].ok ? g1 : g2; kidW = rs[0].ok ? 'k1' + tag : 'k2' + tag
      return raw(bookKey).then(function (doc) {
        return okN === 1 && fullN === 1 && doc && doc.list.length === 1 && doc.bsid === tag && !doc.sid ? true : { ok: false, note: brief([rs, doc && doc.list.length]) }
      })
    })
  }) })
  then(function () { return step('主理人取预约：不带任何人的 openid，预约那一份不算活动', function () {
    return call(owner, { action: 'sync', sid: tag }).then(function (r) {
      return r.ok && r.books.length === 1 && r.books[0].live && JSON.stringify(r.books).indexOf('zz-') < 0 && r.events.length === 2 ? true : { ok: false, note: brief([r.books, r.events && r.events.length]) }
    })
  }) })
  then(function () { return step('主理人提议改到第二天 15:00，朋友接受：名额跟着挪过去', function () {
    return call(owner, { action: 'bSet', sid: tag, kid: kidW, s: 'proposed', date: bday2, time: '15:00', msg: '换个时间' }).then(function (r) {
      if (!r.ok || r.books[0].status !== 'proposed') return { ok: false, note: brief(r) }
      return call(winner, { action: 'bAccept', sid: tag, kid: kidW }).then(function (a) {
        var u = a.use || {}
        return a.ok && a.my[0].status === 'confirmed' && a.my[0].date === bday2 && u['zb1|' + bday2 + '|15:00'] === 1 && !u['zb1|' + bday + '|10:00'] ? true : { ok: false, note: brief(a) }
      })
    })
  }) })
  then(function () { return step('朋友取消预约：名额空出来', function () {
    return call(winner, { action: 'unbook', sid: tag, kid: kidW }).then(function (r) {
      return r.ok && r.my[0].status === 'cancelled' && JSON.stringify(r.use) === '{}' ? true : { ok: false, note: brief(r) }
    })
  }) })
  // ---------- 小组：帖子、评论、点赞，只给主理人和报过名、约过的人看 ----------
  var g3 = 'zz-g3-' + tag, pic = 'cloud://zz-selftest/groups/' + tag + '/p1-a.jpg'
  then(function () { return step('小组：没报过名、没约过的人看不到帖子，也发不了', function () {
    return Promise.all([call(g3, { action: 'group', sid: tag }), call(g3, { action: 'post', sid: tag, pid: 'pz', text: '路过', name: '丙' })]).then(function (r) {
      return r[0].ok && r[0].member === false && !r[0].posts && r[1].code === 'notmember' ? true : { ok: false, note: brief(r) }
    })
  }) })
  then(function () { return step('小组：主理人开一个本周一问、发一篇带照片的帖子', function () {
    return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', openDays: [0, 1, 2, 3, 4, 5, 6], space: { name: '自检空间', intro: '改了', cover: 'cloud://zz-selftest/covers/' + tag + '/space-a.jpg' },
      topics: [{ id: 'zt1', kind: 'weekly', title: '这周读了什么', desc: '', at: '2099-01-01' }] })
      .then(function (s1) {
        if (!s1.ok || !s1.topics || s1.topics.length !== 1) return { ok: false, note: brief(s1) }
        return call(owner, { action: 'post', sid: tag, pid: 'p1', topic: 'zt1', text: '第一篇 🌙', imgs: [{ f: pic, r: 1.25 }, { f: 'cloud://别处/x.jpg', r: 1 }] })
      }).then(function (r) { return r.ok === false ? r : r.ok && r.post.host && r.post.imgs.length === 1 && r.post.imgs[0].f === pic ? true : { ok: false, note: brief(r) } })
  }) })
  then(function () { return step('小组：报过名的朋友看得到，评论、点赞；同一条评论重发不记两次', function () {
    return call(g2, { action: 'group', sid: tag }).then(function (gr) {
      if (!(gr.ok && gr.member && gr.topics.length === 1 && gr.posts.length === 1 && gr.posts[0].text === '第一篇 🌙')) return { ok: false, note: brief(gr) }
      return call(g2, { action: 'comment', sid: tag, pid: 'p1', cid: 'c1', text: '好看', name: '乙', gid: 'gid-2' })
    }).then(function (c) {
      if (!c || c.ok === false || c.post.cms.length !== 1) return { ok: false, note: brief(c) }
      return call(g2, { action: 'comment', sid: tag, pid: 'p1', cid: 'c1', text: '好看', name: '乙', gid: 'gid-2' })
    }).then(function (c2) {
      if (!c2 || c2.ok === false || c2.post.cms.length !== 1) return { ok: false, note: brief(c2) }
      return Promise.all([call(g2, { action: 'like', sid: tag, pid: 'p1', on: true }), call(owner, { action: 'like', sid: tag, pid: 'p1', on: true })])
    }).then(function (ls) {
      if (!ls || ls.ok === false) return ls
      return raw(tag + core.POST_KEY + 'p1').then(function (doc) {
        return ls[0].ok && ls[1].ok && doc && doc.likes.length === 2 && doc.psid === tag && !doc.sid && !doc.bsid ? true : { ok: false, note: brief([ls, doc && doc.likes]) }
      })
    })
  }) })
  then(function () { return step('小组：帖子那一份不算活动；别人删不了主理人的帖子，作者删自己的', function () {
    return Promise.all([call(owner, { action: 'sync', sid: tag }), call(g2, { action: 'unpost', sid: tag, pid: 'p1' })]).then(function (r) {
      if (!(r[0].ok && r[0].events.length === 2 && r[0].topics.length === 1 && r[1].code === 'denied')) return { ok: false, note: brief([r[0].events && r[0].events.length, r[1]]) }
      return call(g2, { action: 'post', sid: tag, pid: 'p2', text: '我也发一篇', name: '乙', gid: 'gid-2' })
    }).then(function (p2) {
      if (!p2 || !p2.ok) return { ok: false, note: brief(p2) }
      return call(g2, { action: 'unpost', sid: tag, pid: 'p2' }).then(function (u) { return Promise.all([u, raw(tag + core.POST_KEY + 'p2')]) })
    }).then(function (r) { return r.ok === false ? r : r[0].ok && !r[1] ? true : { ok: false, note: brief(r) } })
  }) })
  then(function () { return step('删掉活动：朋友那边知道它取消了', function () {
    return call(owner, { action: 'removeEvent', sid: tag, eid: eidG }).then(function () { return call(g2, { action: 'look', sid: tag }) }).then(function (l) {
      return l.ok && l.gone.indexOf(eidG) >= 0 && l.events.length === 1 ? true : { ok: false, note: brief(l) }
    })
  }) })
  then(function () { return step('删掉空间：朋友那边知道它不在了', function () {
    return call(owner, { action: 'removeSpace', sid: tag }).then(function () { return Promise.all([call(g2, { action: 'look', sid: tag }), raw(tag + core.BOOK_KEY), st.list(E, { psid: tag })]) }).then(function (r) {
      return r[0].ok && r[0].spaceGone && !r[1] && !r[2].length ? true : { ok: false, note: brief([r[0], r[1] && '预约那一份还在', r[2].length && '帖子还在']) }
    })
  }) })

  // ---------- 多人破冰房间（0.26）：同时进来不丢人、每人的「我还在」分开记、匿名写、过期的房间清掉 ----------
  var RM = core.room, rooms = [], ra = 'zz-ra-' + tag, rb = 'zz-rb1-' + tag, rid = '', rcode = '', ma = '', mb = ''
  function rawRoom(id) { return db.collection(RM.C_ROOM).where({ _id: id }).limit(1).get().then(function (r) { return (r.data && r.data[0]) || null }) }
  function need(c, x) { if (!c) throw new Error(brief(x)) }
  function rgo(oid, op, x) { var d = { action: 'roomGo', id: rid, op: op }; Object.keys(x || {}).forEach(function (k) { d[k] = x[k] }); return call(oid, d) }
  then(function () { return step('房间：开一个，6 位房间号', function () {
    return call(ra, { action: 'roomNew', t: '自检房间', n: '自检甲' }).then(function (r) {
      need(r.ok, r)
      rid = r.id; rcode = r.code; ma = r.me; rooms.push({ id: r.id, pk: r.pk })
      return /^[0-9]{6}$/.test(r.code) && r.host === 1 && r.mem.length === 1 ? true : { ok: false, note: brief(r) }
    })
  }) })
  then(function () { return step('房间：五个人同时用房间号进来，一个都不丢', function () {
    need(rid, '没有房间')
    return Promise.all([1, 2, 3, 4, 5].map(function (i) { return call('zz-rb' + i + '-' + tag, { action: 'roomJoin', code: rcode, n: '自检' + i }) })).then(function (rs) {
      rs.forEach(function (x) { need(x.ok, x) })
      mb = rs[0].me
      return call(ra, { action: 'roomGet', id: rid, rev: 0 })
    }).then(function (v) { return v.ok && v.mem.length === 6 && v.mem.every(function (x) { return x.on === 1 }) ? true : { ok: false, note: brief(v.mem) } })
  }) })
  then(function () { return step('房间：每个人的「我还在」分开记（只改自己那一格，不会互相盖掉）', function () {
    need(rid, '没有房间')
    return rawRoom(rid).then(function (doc) {
      var keys = doc && doc.seen ? Object.keys(doc.seen) : []
      return keys.length === 6 && doc.mem.length === 6 ? true : { ok: false, note: brief(doc && doc.seen) }
    })
  }) })
  then(function () { return step('房间：匿名写，翻开时不署名，揭晓以后知道是谁写的、谁猜中了', function () {
    need(rid, '没有房间')
    return rgo(ra, 'start').then(function (s) {
      need(s.ok, s)
      return rgo(ra, 'draw', { n: 0, card: { id: 'nw01', k: 'write', q: '自检：写一句' } })
    }).then(function (d) {
      need(d.ok && d.card && d.card.mode === 'write', d)
      return Promise.all([rgo(ra, 'answer', { n: 1, t: '自检答案甲' }), rgo(rb, 'answer', { n: 1, t: '自检答案乙' })])
    }).then(function (as) {
      need(as[0].ok && as[1].ok, as)
      return rgo(ra, 'flip', { n: 1 })
    }).then(function (f) {
      need(f.ok && f.w && f.w.st === 'guess', f.w)
      need(!f.w.list.some(function (x) { return x.by }), f.w.list)
      var a = f.w.list.filter(function (x) { return x.mine })[0]
      need(a, f.w.list)
      return rgo(rb, 'guess', { n: 1, i: a.i, m: ma }).then(function (g) { need(g.ok, g); return rgo(ra, 'flip', { n: 1 }) })
    }).then(function (sh) {
      var a = sh.w && sh.w.list.filter(function (x) { return x.t === '自检答案甲' })[0]
      return sh.ok && sh.w.st === 'show' && a && a.by === ma && a.ok.indexOf(mb) >= 0 ? true : { ok: false, note: brief(sh.w) }
    })
  }) })
  // ---------- 0.30（VERSION 5）：悄悄留意、署名写一句、光谱、两真一愿、收尾署名带词 ----------
  function rb_(i) { return 'zz-rb' + i + '-' + tag }
  function rget(oid) { return call(oid, { action: 'roomGet', id: rid, rev: 0 }) }
  then(function () { return step('房间：悄悄留意，开始时每人分到一位，只有自己知道', function () {
    need(rid, '没有房间')
    return Promise.all([rget(ra), rget(rb), rawRoom(rid)]).then(function (x) {
      need(x[0].ok && x[1].ok, x)
      var eye = (x[2] && x[2].eye) || {}
      var okA = /^m/.test(x[0].eye) && x[0].eye !== x[0].me && x[0].eye === eye[x[0].me]
      var okB = /^m/.test(x[1].eye) && x[1].eye !== x[1].me && x[1].eye === eye[x[1].me]
      return okA && okB && Object.keys(eye).length === 6 ? true : { ok: false, note: brief([x[0].eye, x[1].eye, eye]) }
    })
  }) })
  then(function () { return step('房间：署名写一句（地图），翻开以前只看得到谁写好了，翻开以后可以点「想听」', function () {
    need(rid, '没有房间')
    return rgo(ra, 'draw', { n: 1, p: 4, card: { id: 'nat01', k: 'atlas', q: '自检：一个地方' } }).then(function (d) {
      need(d.ok && d.card && d.card.mode === 'wall' && d.w && d.w.st === 'write' && d.pp && d.pp.n === 4, d)
      return Promise.all([rgo(ra, 'answer', { n: 2, t: '自检甲地' }), rgo(rb, 'answer', { n: 2, t: '自检乙地' })])
    }).then(function (as) {
      need(as[0].ok && as[1].ok, as)
      return rget(rb)
    }).then(function (v) {
      need(v.ok && v.w && v.w.st === 'write' && !v.w.list && v.w.done.length === 2 && v.w.mine === '自检乙地', v.w)
      return rgo(ra, 'flip', { n: 2 })
    }).then(function (f) {
      need(f.ok && f.w.st === 'show' && f.w.list.length === 2, f.w)
      var a = f.w.list.filter(function (x) { return x.by === ma })[0]
      need(a, f.w.list)
      return rgo(rb, 'plus', { n: 2, i: a.i, on: true }).then(function (pl) { need(pl.ok, pl); return rget(ra) }).then(function (v) {
        var mine = v.w.list.filter(function (x) { return x.mine })[0]
        return mine && mine.rx.length === 1 && mine.rx[0] === mb ? true : { ok: false, note: brief(v.w) }
      })
    })
  }) })
  then(function () { return step('房间：光谱，六个人同时选位置，一个都不丢；都选好了自己揭晓', function () {
    need(rid, '没有房间')
    return rgo(ra, 'draw', { n: 2, card: { id: 'nln01', k: 'line', q: '自检：站在哪一边', x: '这一头|那一头' } }).then(function (d) {
      need(d.ok && d.card.mode === 'line' && d.card.x === '这一头|那一头' && d.p && d.p.st === 'pick', d)
      return Promise.all([rgo(ra, 'pick', { n: 3, v: 1 })].concat([1, 2, 3, 4, 5].map(function (i) { return rgo(rb_(i), 'pick', { n: 3, v: i }) })))
    }).then(function (rs) {
      rs.forEach(function (x) { need(x.ok, x) })
      return rget(rb)
    }).then(function (v) {
      var pos = (v.p && v.p.pos) || {}
      return v.ok && v.p.st === 'show' && Object.keys(pos).length === 6 && pos[ma] === 1 && pos[mb] === 1 ? true : { ok: false, note: brief(v.p) }
    })
  }) })
  then(function () { return step('房间：两真一愿，哪件是愿望只有写的人知道，揭晓以后才公开', function () {
    need(rid, '没有房间')
    return rgo(ra, 'draw', { n: 3, card: { id: 'ntr01', k: 'truths', q: '自检：两真一愿' } }).then(function (d) {
      need(d.ok && d.card.mode === 'truths' && d.tr && d.tr.st === 'write' && d.tr.by === ma, d)
      return rgo(ra, 'truths', { n: 4, s: ['自检真一', '自检真二', '自检愿望'], w: 2 })
    }).then(function (t) {
      need(t.ok && t.tr.st === 'pick' && t.tr.w === 2, t.tr)
      return rget(rb)
    }).then(function (v) {
      need(v.ok && v.tr.st === 'pick' && v.tr.s.length === 3 && v.tr.w === undefined, v.tr)
      return rgo(rb, 'pick', { n: 4, v: 2 })
    }).then(function (pk) {
      need(pk.ok && pk.tr.mine === 2 && pk.tr.w === undefined, pk.tr)
      return rgo(ra, 'flip', { n: 4 })
    }).then(function () { return rget(rb) }).then(function (v) {
      return v.ok && v.tr.st === 'show' && v.tr.w === 2 && v.tr.pos[mb] === 2 ? true : { ok: false, note: brief(v.tr) }
    })
  }) })
  then(function () { return step('房间：收尾，先写给悄悄留意的那一位，带两个词；翻开以后署名', function () {
    need(rid, '没有房间')
    var to = ''
    return rgo(ra, 'end').then(function (e) {
      need(e.ok && e.ph === 'end' && e.end && e.end.to.length === 2 && e.end.to[0] === e.eye, e.end)
      to = e.end.to[0]
      return rgo(ra, 'gift', { to: to, t: '自检：写给你的一句话', w: ['w01', 'w02', 'w03', 'bad'] })
    }).then(function (g) {
      need(g.ok && g.end.mine[to] && g.end.words[to].length === 2, g.end)
      return rgo(ra, 'flip', { n: 4 })
    }).then(function (f) {
      need(f.ok && f.end.st === 'show', f.end)
      return rawRoom(rid)
    }).then(function (doc) {
      var x = null
      doc.mem.forEach(function (y) { if (y.m === to) x = y })
      need(x, doc.mem)
      return rget(x.oid)
    }).then(function (v) {
      var g = (v.end && v.end.got && v.end.got[0]) || null
      return v.ok && g && g.f === ma && g.eye === 1 && g.w.join() === 'w01,w02' && g.t === '自检：写给你的一句话' ? true : { ok: false, note: brief(v.end) }
    })
  }) })
  then(function () { return step('房间：开新房间时，两天以前的房间清掉（born < 现在 - 2 天）', function () {
    var oldId = 'rzzold' + t0.toString(36), oldPk = 'pzzold' + t0.toString(36)
    rooms.push({ id: oldId, pk: oldPk })
    return db.collection(RM.C_ROOM).add({ data: { _id: oldId, code: 'zzold', pk: oldPk, rev: 1, at: 1, born: 1, mem: [], ph: 'end' } }).then(function () {
      return db.collection(RM.C_PULSE).add({ data: { _id: oldPk, rev: 1 } })
    }).then(function () {
      return call('zz-rc-' + tag, { action: 'roomNew', n: '自检丙' })
    }).then(function (r) {
      need(r.ok, r)
      rooms.push({ id: r.id, pk: r.pk })
      return Promise.all([rawRoom(oldId), db.collection(RM.C_PULSE).where({ _id: oldPk }).get()])
    }).then(function (x) { return !x[0] && !((x[1] && x[1].data) || []).length ? true : { ok: false, note: '旧房间还在' } })
  }) })
  then(function () {
    budget = Infinity
    return step('自检开的房间全部删掉', function () {
      return rooms.reduce(function (q, x) {
        return q.then(function () { return st.removeWhere(RM.C_ROOM, { _id: x.id }) }).then(function () { return x.pk ? st.removeWhere(RM.C_PULSE, { _id: x.pk }) : null })
          // 0.32：收尾以后、清掉过期房间时，房间会存进档案：自检的也删掉（集合还没建就算了）
          .then(function () { return core.host ? st.removeWhere(core.host.C_ARCH, { _id: x.id }).then(null, function () {}) : null })
      }, Promise.resolve()).then(function () { return Promise.all(rooms.map(function (x) { return rawRoom(x.id) })) }).then(function (left) {
        return left.every(function (d) { return !d }) ? true : { ok: false, note: '还剩 ' + left.filter(Boolean).length + ' 个房间' }
      })
    })
  })

  // ---------- 收拾干净（不受时间限制，一定做） ----------
  then(function () {
    budget = Infinity
    return step('自检留下的记录全部删掉', function () {
      return st.removeWhere(E, { sid: tag }).then(function () { return st.removeWhere(E, { _id: tag + core.BOOK_KEY }) }).then(function () { return st.removeWhere(E, { psid: tag }) }).then(function () { return st.removeWhere(E, { ksid: tag }) }).then(function () { return st.removeWhere(S, { _id: tag }) }).then(function () {
        return Promise.all([st.list(E, { sid: tag }), st.get(S, tag), st.get(E, tag + core.BOOK_KEY), st.list(E, { psid: tag }), st.list(E, { ksid: tag })])
      }).then(function (left) { return left[0].length === 0 && !left[1] && !left[2] && !left[3].length && !left[4].length ? true : { ok: false, note: '还剩 ' + left[0].length + ' 场活动' + (left[1] ? '和空间' : '') + (left[2] ? '和预约' : '') + (left[3].length ? '和帖子' : '') + (left[4].length ? '和标本' : '') } })
    })
  })
  return p.then(function () {
    if (skipped) lines.push('… 时间不够，有 ' + skipped + ' 步没跑')
    return { ok: failed === 0 && skipped === 0, v: core.VERSION, pass: pass, failed: failed, skipped: skipped, ms: Date.now() - t0, lines: lines }
  })
}

module.exports = { run: run }
