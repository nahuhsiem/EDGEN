// 真实环境自检。平时关着：只有云函数的环境变量 WM_SELFTEST=1 时 index.js 才放行（部署时加 SELFTEST=1）。
// 做两件事，只碰 zzselftest 开头的记录，走完全部删掉：
//   1) 数据库：core.js 依赖的那几种读写，在这个环境的数据库上是不是我以为的那样；
//   2) 流程：用几个假身份把「建空间 → 发活动 → 报名 → 候补 → 签到 → 取消 → 删除」走一遍。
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
  then(function () { return step('甲取消：乙自动补上', function () {
    return call(g1, { action: 'cancel', sid: tag, eid: eidF }).then(function (r) {
      if (!r.ok || r.seats.used !== 1 || r.seats.wait !== 0) return { ok: false, note: brief(r) }
      return call(g2, { action: 'look', sid: tag }).then(function (l) { return l.events[0].my && l.events[0].my.status === 'confirmed' ? true : { ok: false, note: brief(l.events[0]) } })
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
  then(function () { return step('封面：照片编号存得下，「先不动封面」留着原来那张', function () {
    var c1 = 'cloud://zz-selftest/covers/' + tag + '/space-a.jpg'
    return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', space: { name: '自检空间', cover: c1 } })
      .then(function () { return call(owner, { action: 'saveSpace', sid: tag, type: 'cafe', keepCover: true, space: { name: '自检空间', intro: '改了', cover: '' } }) })
      .then(function () { return call(g1, { action: 'look', sid: tag }) })
      .then(function (l) { return l.ok && l.space.cover === c1 && l.space.intro === '改了' ? true : { ok: false, note: brief(l.space) } })
  }) })
  then(function () { return step('删掉活动：朋友那边知道它取消了', function () {
    return call(owner, { action: 'removeEvent', sid: tag, eid: eidG }).then(function () { return call(g2, { action: 'look', sid: tag }) }).then(function (l) {
      return l.ok && l.gone.indexOf(eidG) >= 0 && l.events.length === 1 ? true : { ok: false, note: brief(l) }
    })
  }) })
  then(function () { return step('删掉空间：朋友那边知道它不在了', function () {
    return call(owner, { action: 'removeSpace', sid: tag }).then(function () { return call(g2, { action: 'look', sid: tag }) }).then(function (l) { return l.ok && l.spaceGone ? true : { ok: false, note: brief(l) } })
  }) })

  // ---------- 收拾干净（不受时间限制，一定做） ----------
  then(function () {
    budget = Infinity
    return step('自检留下的记录全部删掉', function () {
      return st.removeWhere(E, { sid: tag }).then(function () { return st.removeWhere(S, { _id: tag }) }).then(function () {
        return Promise.all([st.list(E, { sid: tag }), st.get(S, tag)])
      }).then(function (left) { return left[0].length === 0 && !left[1] ? true : { ok: false, note: '还剩 ' + left[0].length + ' 场活动' + (left[1] ? '和空间' : '') } })
    })
  })
  return p.then(function () {
    if (skipped) lines.push('… 时间不够，有 ' + skipped + ' 步没跑')
    return { ok: failed === 0 && skipped === 0, v: core.VERSION, pass: pass, failed: failed, skipped: skipped, ms: Date.now() - t0, lines: lines }
  })
}

module.exports = { run: run }
