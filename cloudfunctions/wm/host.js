// 主理人、「想来下一局」、总后台（0.32 起，云函数 VERSION 6）。
// - 主理人：在小程序里申请（称呼、城市、空间、想组什么样的局、自己的微信二维码），总主理人（Mei）审核。
//   有了总主理人以后，只有审核通过的主理人（和总主理人自己）能开局；还没有总主理人的时候谁都能开（和 0.30 一样）。
// - 想来下一局：玩过一局的人点一下（可以写一句话），这一局的主理人（开局的人和合办）看得到，点「同意」以后，
//   想来的人那边出现主理人的微信二维码，长按加上，主理人再拉进群。微信不让小程序直接加好友、拉进群，这是最近的做法。
// - 档案：每一局在收尾时、和两天后删掉以前，另存一份到 wm_arch（谁说了什么、抽到哪些卡、写给彼此的话、想加她），不删。
// - 总后台：只有总主理人看得到：所有局（进行中的和档案里的）、每一局的详情、主理人申请、想来下一局、数字面板、导出。
// 总主理人是谁：wm_hosts 里 _id = 'boss' 的那一份（oids）。第一次由 Mei 在小程序里输入部署时设的口令（环境变量 WM_BOSS_KEY）认领。
// openid 只在云上：手机拿到的永远是随机的编号（申请的 pid、想来的 _id、房间里的 m）。
// 写法和 core.js 一样保守（不用 ?. ?? 和对象展开）。这个文件不依赖微信的 SDK。
'use strict'

module.exports = function (h) {
  var str = h.str, fail = h.fail, checkText = h.checkText, room = h.room

  var C_HOST = 'wm_hosts' // _id = 'boss' 或 'h_' + openid
  var C_WISH = 'wm_wish' // _id = 'w' + 随机
  var C_ARCH = 'wm_arch' // _id = 房间编号
  var BOSS = 'boss'
  var MAX_BOSS = 3
  var NAME = 12, CITY = 12, SPACE = 24, HOW = 120, WISH = 60, FEE = 60
  var ST = ['wait', 'ok', 'no', 'off'] // 申请：等审核、通过、先不、停用
  var LOG_MAX = 160

  function rnd(n) { var s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n) }
  // 长短按宽度算（中文 1，英文字母、数字、空格 0.5），和 0.31 的房间一样（room.js 的 line / para）
  var line = room._.line, para = room._.para
  function okFile(v, dir) { return typeof v === 'string' && v.length <= 300 && new RegExp('^cloud://[^/]+/' + dir + '/[A-Za-z0-9_-]+\\.(jpg|jpeg|png)$').test(v) }
  function okPid(v) { return typeof v === 'string' && /^a[0-9a-z]{8,16}$/.test(v) }
  function okWid(v) { return typeof v === 'string' && /^w[0-9a-z]{8,16}$/.test(v) }
  function okRoom(v) { return typeof v === 'string' && /^r[0-9a-z]{8,20}$/.test(v) }
  function hid(oid) { return 'h_' + oid }
  function settle(p) { return p.then(function () {}, function () {}) }

  // ---------- 读 ----------
  function bossDoc(st) { return st.get(C_HOST, BOSS).then(function (b) { return b || null }, function () { return null }) }
  function bossOf(st) { return st.get(C_HOST, BOSS).then(function (b) { return (b && b.oids) || [] }, function () { return [] }) }
  function isBoss(st, oid) { return bossOf(st).then(function (l) { return !!oid && l.indexOf(oid) >= 0 }) }
  function appOf(st, oid) { return st.get(C_HOST, hid(oid)).then(function (a) { return a || null }, function () { return null }) }
  // 能不能开局：还没有总主理人 = 谁都能开；有了 = 总主理人和审核通过的主理人。
  // 回 true = 开了就能玩；{ pass: 0, fee } = 主理人开的局，每一场要总主理人审核通过（Mei 按场收费，微信转给她）才能开始；false = 不能开
  function canOpen(st, oid) {
    // 真实环境自检（selftest.js）用的假 openid 都以 zz- 开头；微信给的 openid 不会这样开头，手机也改不了自己的 openid
    if (/^zz-/.test(oid)) return Promise.resolve(true)
    return bossDoc(st).then(function (bd) {
      var b = (bd && bd.oids) || []
      if (!b.length || b.indexOf(oid) >= 0) return true
      // 主理人有两种（总主理人在后台给每个人定）：pay = 0 免费（朋友），开了就能玩；pay = 1 每一场要总主理人点通过（收费的，微信转给她）
      return appOf(st, oid).then(function (a) { return !!a && a.st === 'ok' ? (a.pay ? { pass: 0, fee: bd.fee || '' } : true) : false })
    })
  }
  function allApps(st) { return st.list(C_HOST, {}).then(function (l) { return l.filter(function (x) { return x._id !== BOSS }) }, function () { return [] }) }
  function list(st, coll, where) { return st.list(coll, where).then(null, function () { return [] }) }

  // ---------- 档案 ----------
  // 一局的档案：房间里的一切，除了 wm_pulse 的编号和小程序码。log = 抽过的每一张卡和卡下的回答（见 room.js 的 logCard）
  function archOf(r) {
    return {
      t: r.t || '', born: r.born || 0, pass: r.pass === 0 || r.pass === -1 ? r.pass : 1, t1: r.t1 || 0, t2: r.t2 || 0, last: r.at || 0, code: r.code || '',
      host: r.host || '', co: (r.co || []).slice(), she: r.she ? 1 : 0, ph: r.ph || '', st: r.st || '', rd: r.rd || 0, n: r.n || 0,
      mem: (r.mem || []).map(function (x) { return { m: x.m, oid: x.oid, n: x.n || '', c: x.c || 0, j: x.j || 0, out: x.out ? 1 : 0, ban: x.ban ? 1 : 0 } }),
      log: (r.log || []).concat(r.card ? [room._.logEntry(r)] : []).slice(-LOG_MAX),
      gv: (r.gv || []).map(function (g) { return { f: g.f, to: g.to, t: g.t, w: (g.w || []).slice() } }),
      wt: (r.wt || []).slice(), eye: r.eye || {}, to: r.to || {},
    }
  }
  function archive(st, r) {
    function once() {
      var doc = archOf(r)
      return st.patch(C_ARCH, r._id, doc).then(function (won) {
        if (won) return
        doc._id = r._id
        return st.add(C_ARCH, doc).then(null, function () { return st.patch(C_ARCH, r._id, archOf(r)) })
      })
    }
    // 第一次用的时候集合还没建（这里的错不会走到 core.js 的建集合那一步）：建好再试一次
    return once().then(null, function () { return st.db.createCollection(C_ARCH).then(null, function () {}).then(once) })
  }

  // ---------- 给手机看的 ----------
  function appView(a) {
    if (!a) return null
    return { pid: a.pid, n: a.n || '', city: a.city || '', sp: a.sp || '', how: a.how || '', qr: a.qr || '', st: a.st, pay: a.pay ? 1 : 0, at: a.at || 0, up: a.up || 0 }
  }
  function wishForHost(w) { return { id: w._id, n: w.n || '', t: w.t || '', rt: w.rt || '', rb: w.rb || 0, st: w.st, at: w.at || 0 } }
  // 想来的人看到的：同意了才有主理人的二维码
  function wishForMe(w, qrOf) {
    var o = { id: w._id, rid: w.rid, rt: w.rt || '', rb: w.rb || 0, hn: w.hn || '', st: w.st === 'no' ? 'wait' : w.st, at: w.at || 0 }
    if (w.st === 'ok') { o.qr = qrOf(w.by) || ''; o.byn = w.byn || '' }
    return o
  }

  // 总后台里一局的摘要
  function roomBrief(a, live) {
    var mem = a.mem || []
    var nameOf = function (oid) { var x = mem.filter(function (y) { return y.oid === oid })[0]; return x ? x.n : '' }
    var wt = a.wt || [], both = 0
    wt.forEach(function (w) { if (wt.some(function (v) { return v.f === w.to && v.to === w.f })) both++ })
    return { id: a._id, t: a.t || '', born: a.born || 0, pass: a.pass === 0 || a.pass === -1 ? a.pass : 1, t1: a.t1 || 0, t2: a.t2 || 0, last: a.last || a.at || 0, live: live ? 1 : 0, ph: a.ph || '',
      hostN: nameOf(a.host), coN: (a.co || []).map(nameOf), people: mem.filter(function (x) { return !x.ban }).length,
      cards: (a.log || []).length, gifts: (a.gv || []).length, both: both / 2 }
  }
  // 总后台里一局的全部：名字代替编号，不带 openid
  function roomFull(a) {
    var mem = (a.mem || []).filter(function (x) { return !x.ban })
    var name = {}
    ;(a.mem || []).forEach(function (x) { name[x.m] = x.n || '' })
    var nm = function (m) { return name[m] || '' }
    var cards = (a.log || []).map(function (e) {
      var o = { rk: e.rk, id: e.id, k: e.k, q: e.q, at: e.at || 0, a: nm(e.a), b: nm(e.b), skip: e.skip ? 1 : 0, me2: (e.me2 || []).map(nm) }
      if (e.x) o.x = e.x
      if (e.ans && e.ans.length) o.ans = e.ans.map(function (x) { return { n: nm(x.m), t: x.t, rx: ((e.rx && e.rx[x.i]) || []).length } })
      if (e.pos && Object.keys(e.pos).length) o.pos = Object.keys(e.pos).map(function (m) { var v = e.pos[m]; return { n: nm(m), v: typeof v === 'string' ? nm(v) : v } })
      if (e.tr) o.tr = { s: e.tr.s, w: e.tr.w }
      if (e.pairs) o.pairs = e.pairs.map(function (p) { return p.map(nm) })
      return o
    })
    var gifts = (a.gv || []).map(function (g) { return { f: nm(g.f), to: nm(g.to), t: g.t, w: g.w || [] } })
    var wants = (a.wt || []).map(function (w) { return { f: nm(w.f), to: nm(w.to), both: (a.wt || []).some(function (v) { return v.f === w.to && v.to === w.f }) ? 1 : 0 } })
    var eye = Object.keys(a.eye || {}).map(function (m) { return { f: nm(m), to: nm(a.eye[m]) } })
    var b = roomBrief(a, false)
    b.mem = mem.map(function (x) { return { n: x.n, j: x.j || 0, out: x.out ? 1 : 0, h: x.oid === a.host ? 1 : (a.co || []).indexOf(x.oid) >= 0 ? 2 : 0 } })
    b.cardsList = cards; b.giftsList = gifts; b.wants = wants; b.eye = eye; b.she = a.she ? 1 : 0
    return b
  }

  // 数字面板：从档案里算（最多 1000 局）
  function stats(arch, apps, wishes) {
    var card = {}, kind = {}, rooms = arch.length, people = 0, cardsN = 0, dur = 0, durN = 0, both = 0, gifts = 0, players = {}, again = 0
    var byHost = {}
    arch.forEach(function (a) {
      var mem = (a.mem || []).filter(function (x) { return !x.ban })
      people += mem.length
      mem.forEach(function (x) { if (x.oid) players[x.oid] = (players[x.oid] || 0) + 1 })
      var log = a.log || []
      cardsN += log.length
      if (a.t1 && a.last > a.t1) { dur += a.last - a.t1; durN++ }
      gifts += (a.gv || []).length
      var wt = a.wt || []
      wt.forEach(function (w) { if (wt.some(function (v) { return v.f === w.to && v.to === w.f })) both++ })
      var hostKey = a.host || ''
      byHost[hostKey] = byHost[hostKey] || { rooms: 0, people: 0, n: '' }
      byHost[hostKey].rooms++; byHost[hostKey].people += mem.length
      mem.forEach(function (x) { if (x.oid === a.host && x.n) byHost[hostKey].n = x.n })
      log.forEach(function (e) {
        var c = card[e.id] = card[e.id] || { id: e.id, q: e.q, k: e.k, rk: e.rk, drawn: 0, skip: 0, me2: 0, ans: 0, len: 0, rx: 0 }
        c.drawn++
        if (e.skip) c.skip++
        c.me2 += (e.me2 || []).length
        ;(e.ans || []).forEach(function (x) { c.ans++; c.len += Array.from(x.t || '').length; c.rx += ((e.rx && e.rx[x.i]) || []).length })
        var k = kind[e.k] = kind[e.k] || { k: e.k, drawn: 0, skip: 0, me2: 0, ans: 0, rx: 0 }
        k.drawn++; if (e.skip) k.skip++; k.me2 += (e.me2 || []).length; k.ans += (e.ans || []).length
        ;(e.ans || []).forEach(function (x) { k.rx += ((e.rx && e.rx[x.i]) || []).length })
      })
    })
    Object.keys(players).forEach(function (o) { if (players[o] > 1) again++ })
    var cards = Object.keys(card).map(function (id) { var c = card[id]; c.avg = c.ans ? Math.round(c.len / c.ans) : 0; delete c.len; return c })
    // 打开的程度：有同感、想听、写得长，减去被换掉
    cards.forEach(function (c) { c.warm = Math.round(((c.me2 + c.rx) / c.drawn + c.avg / 20 - (c.skip / c.drawn) * 2) * 100) / 100 })
    cards.sort(function (x, y) { return y.warm - x.warm || y.drawn - x.drawn })
    var hosts = Object.keys(byHost).map(function (oid) {
      var a = apps.filter(function (x) { return x.oid === oid })[0]
      var ws = wishes.filter(function (w) { return (w.hosts || []).indexOf(oid) >= 0 })
      return { n: (a && a.n) || byHost[oid].n, sp: (a && a.sp) || '', rooms: byHost[oid].rooms, people: byHost[oid].people,
        wish: ws.length, wishOk: ws.filter(function (w) { return w.st === 'ok' }).length }
    }).sort(function (x, y) { return y.rooms - x.rooms })
    return {
      rooms: rooms, people: people, players: Object.keys(players).length, again: again,
      avgPeople: rooms ? Math.round(people / rooms * 10) / 10 : 0, avgCards: rooms ? Math.round(cardsN / rooms * 10) / 10 : 0,
      avgMin: durN ? Math.round(dur / durN / 60000) : 0, gifts: gifts, both: both / 2,
      wish: wishes.length, wishOk: wishes.filter(function (w) { return w.st === 'ok' }).length,
      kinds: Object.keys(kind).map(function (k) { return kind[k] }).sort(function (x, y) { return y.drawn - x.drawn }),
      top: cards.slice(0, 20), low: cards.filter(function (c) { return c.drawn >= 2 }).slice(-10).reverse(), cardsSeen: cards.length, hosts: hosts,
    }
  }

  // 所有局：档案里的 + 还在进行、还没进档案的
  function allRooms(st, now) {
    return Promise.all([list(st, C_ARCH, {}), list(st, room.C_ROOM, {})]).then(function (x) {
      var arch = x[0], have = {}
      arch.forEach(function (a) { have[a._id] = 1 })
      var live = x[1].filter(function (r) { return !r.gone && now - (r.born || 0) < room.KEEP })
      return { arch: arch, live: live, liveIds: live.map(function (r) { return r._id }), have: have }
    })
  }

  function onlyBoss(st, cx, fn) {
    return isBoss(st, cx.openid).then(function (yes) { return yes ? fn() : fail('denied') })
  }

  var actions = {
    // 主理人这一页：我的申请、我能不能开局、我是不是总主理人、想来我下一局的人、我想去的局
    hostMe: function (st, d, cx) {
      return Promise.all([bossDoc(st), appOf(st, cx.openid), list(st, C_WISH, { oid: cx.openid })]).then(function (x) {
        var bd = x[0], boss = (bd && bd.oids) || [], app = x[1], mine = x[2]
        var me = boss.indexOf(cx.openid) >= 0
        var host = me || (app && app.st === 'ok')
        var byIds = {}
        mine.forEach(function (w) { if (w.st === 'ok' && w.by) byIds[w.by] = 1 })
        return Promise.all(Object.keys(byIds).map(function (oid) { return appOf(st, oid) })).then(function (apps) {
          var qr = {}
          apps.forEach(function (a) { if (a && a.qr) qr[a.oid] = a.qr })
          var forMe = host ? list(st, C_WISH, {}).then(function (all) {
            return all.filter(function (w) { return (w.hosts || []).indexOf(cx.openid) >= 0 })
          }) : Promise.resolve([])
          return forMe.then(function (inbox) {
            inbox.sort(function (a, b) { return (a.st === 'wait' ? 0 : 1) - (b.st === 'wait' ? 0 : 1) || b.at - a.at })
            mine.sort(function (a, b) { return b.at - a.at })
            return { ok: true, boss: me ? 1 : 0, gate: boss.length ? 1 : 0, fee: (bd && bd.fee) || '', can: (!boss.length || host) ? 1 : 0, app: appView(app),
              inbox: inbox.slice(0, 200).map(wishForHost), mine: mine.slice(0, 50).map(function (w) { return wishForMe(w, function (o) { return qr[o] }) }) }
          })
        })
      })
    },
    // 申请做主理人 / 改资料。已经通过的人改资料不用重新审核；被「先不」的人再交一次，重新等审核
    hostApply: function (st, d, cx) {
      var n = line(d.n, NAME), city = line(d.city, CITY), sp = line(d.sp, SPACE), how = para(d.how, HOW)
      var qr = d.qr === '' || d.qr === undefined || d.qr === null ? '' : okFile(d.qr, 'qrs') ? d.qr : null
      if (qr === null) return Promise.resolve(fail('bad', 'file'))
      if (!n || !how) return Promise.resolve(fail('bad', 'empty'))
      return checkText(cx, [n, city, sp, how].join('\n'), 1).then(function (pass) {
        if (!pass) return fail('text')
        return appOf(st, cx.openid).then(function (old) {
          var now = cx.now
          if (old) {
            var stt = old.st === 'ok' ? 'ok' : old.st === 'off' ? 'off' : 'wait'
            return st.patch(C_HOST, hid(cx.openid), { n: n, city: city, sp: sp, how: how, qr: qr, st: stt, up: now }).then(function () { return actions.hostMe(st, d, cx) })
          }
          var doc = { _id: hid(cx.openid), pid: 'a' + rnd(10), oid: cx.openid, n: n, city: city, sp: sp, how: how, qr: qr, st: 'wait', at: now, up: now }
          return st.add(C_HOST, doc).then(function () { return actions.hostMe(st, d, cx) })
        })
      })
    },
    // 总主理人认领：输入部署时设的口令（环境变量 WM_BOSS_KEY，至少 8 位）。最多三个微信号
    bossClaim: function (st, d, cx) {
      var key = cx.bossKey || ''
      if (key.length < 8 || typeof d.key !== 'string' || d.key.trim() !== key) return Promise.resolve(fail('denied'))
      return st.get(C_HOST, BOSS).then(function (b) {
        if (b && b.oids.indexOf(cx.openid) >= 0) return { ok: true, boss: 1 }
        if (b && b.oids.length >= MAX_BOSS) return fail('full')
        if (b) return st.patch(C_HOST, BOSS, { oids: b.oids.concat([cx.openid]) }).then(function () { return { ok: true, boss: 1 } })
        return st.add(C_HOST, { _id: BOSS, oids: [cx.openid], at: cx.now }).then(function () { return { ok: true, boss: 1 } })
      })
    },
    // 想来下一局。d = { id: 房间编号, t: 想说的一句话（可以不写） }。只有玩过这一局的人能点；同一局只算一次（再点是改那句话）
    wishNew: function (st, d, cx) {
      if (!okRoom(d.id)) return Promise.resolve(fail('bad'))
      var t = para(d.t, WISH)
      return checkText(cx, t, 2).then(function (pass) {
        if (!pass) return fail('text')
        return Promise.all([st.get(room.C_ROOM, d.id), st.get(C_ARCH, d.id)]).then(function (x) {
          var r = x[0] || x[1]
          if (!r) return fail('none')
          var me = (r.mem || []).filter(function (y) { return y.oid === cx.openid })[0]
          if (!me || me.ban) return fail('denied')
          var hosts = [r.host].concat(r.co || []).filter(function (o, i, a) { return o && a.indexOf(o) === i })
          if (hosts.indexOf(cx.openid) >= 0) return fail('own') // 主持这一局的人自己不用点
          var hn = ((r.mem || []).filter(function (y) { return y.oid === r.host })[0] || {}).n || ''
          return list(st, C_WISH, { oid: cx.openid, rid: d.id }).then(function (old) {
            if (old.length) {
              var w = old[0]
              return (w.t === t ? Promise.resolve() : st.patch(C_WISH, w._id, { t: t })).then(function () { return { ok: true, id: w._id, st: w.st === 'no' ? 'wait' : w.st } })
            }
            var doc = { _id: 'w' + rnd(12), oid: cx.openid, n: me.n || '', t: t, rid: d.id, rt: r.t || '', rb: r.t1 || r.born || 0, hn: hn, hosts: hosts, st: 'wait', at: cx.now }
            return st.add(C_WISH, doc).then(function () { return { ok: true, id: doc._id, st: 'wait' } })
          })
        })
      })
    },
    // 主理人回答「想来下一局」：同意 = 对方看到我的二维码；先不 = 对方只看到「已经告诉主理人了」
    wishSet: function (st, d, cx) {
      if (!okWid(d.id)) return Promise.resolve(fail('bad'))
      return Promise.all([st.get(C_WISH, d.id), isBoss(st, cx.openid), appOf(st, cx.openid)]).then(function (x) {
        var w = x[0], boss = x[1], app = x[2]
        if (!w) return fail('none')
        if ((w.hosts || []).indexOf(cx.openid) < 0 && !boss) return fail('denied')
        var ok = !!d.ok
        if (ok && !(app && app.qr)) return fail('noqr')
        return st.patch(C_WISH, w._id, { st: ok ? 'ok' : 'no', by: cx.openid, byn: (app && app.n) || '', dec: cx.now }).then(function () { return { ok: true, id: w._id, st: ok ? 'ok' : 'no' } })
      })
    },

    // ---------- 总后台（只有总主理人） ----------
    adminHome: function (st, d, cx) {
      return onlyBoss(st, cx, function () {
        return Promise.all([allApps(st), list(st, C_WISH, {}), allRooms(st, cx.now), bossDoc(st)]).then(function (x) {
          var apps = x[0], wishes = x[1], all = x[2], bd = x[3]
          apps.sort(function (a, b) { return (a.st === 'wait' ? 0 : 1) - (b.st === 'wait' ? 0 : 1) || b.at - a.at })
          var briefs = all.live.map(function (r) { return roomBrief(Object.assign({ _id: r._id }, archOf(r)), true) })
            .concat(all.arch.filter(function (a) { return all.liveIds.indexOf(a._id) < 0 }).map(function (a) { return roomBrief(a, false) }))
          briefs.sort(function (a, b) { return b.born - a.born })
          var hostWish = function (oid) { var ws = wishes.filter(function (w) { return (w.hosts || []).indexOf(oid) >= 0 }); return { n: ws.length, ok: ws.filter(function (w) { return w.st === 'ok' }).length } }
          // 等审核的局：主理人开了、还在大厅、还没被通过的（进行中的才算）
          var wait = all.live.filter(function (r) { return r.ph === 'lobby' && (r.pass === 0 || r.pass === -1) }).map(function (r) {
            var b = roomBrief(Object.assign({ _id: r._id }, archOf(r)), true)
            var app = apps.filter(function (a) { return a.oid === r.host })[0]
            b.hostN = (app && app.n) || b.hostN; b.sp = (app && app.sp) || ''; b.city = (app && app.city) || ''
            return b
          }).sort(function (a, b) { return (a.pass === 0 ? 0 : 1) - (b.pass === 0 ? 0 : 1) || b.born - a.born })
          return { ok: true, fee: (bd && bd.fee) || '', wait: wait,
            apps: apps.map(function (a) { var v = appView(a); var hw = hostWish(a.oid); v.wish = hw.n; v.wishOk = hw.ok; return v }),
            rooms: briefs.slice(0, Number(d.limit) > 0 ? Math.min(Number(d.limit), 300) : 60), roomsN: briefs.length,
            wishes: wishes.sort(function (a, b) { return b.at - a.at }).slice(0, 100).map(function (w) { var o = wishForHost(w); o.hn = w.hn || ''; return o }),
          }
        })
      })
    },
    // 审核主理人。d = { pid, st: ok / no / off }
    // d.pay（可以不带）：0 = 免费，开局不用审核；1 = 每一场都要总主理人点通过。新通过的人默认免费
    hostSet: function (st, d, cx) {
      if (!okPid(d.pid) || ST.indexOf(d.st) < 0) return Promise.resolve(fail('bad'))
      var set = { st: d.st, dec: cx.now }
      if (d.pay === 0 || d.pay === 1 || d.pay === true || d.pay === false) set.pay = d.pay ? 1 : 0
      return onlyBoss(st, cx, function () {
        return allApps(st).then(function (apps) {
          var a = apps.filter(function (x) { return x.pid === d.pid })[0]
          if (!a) return fail('none')
          return st.patch(C_HOST, a._id, set).then(function () { return { ok: true, pid: a.pid, st: d.st, pay: set.pay === undefined ? (a.pay ? 1 : 0) : set.pay } })
        })
      })
    },
    // 审核一局。d = { id, ok: 1 通过 / 0 不通过 }（钱是微信转给总主理人的，这里只记通过没有）
    roomPass: function (st, d, cx) {
      if (!okRoom(d.id)) return Promise.resolve(fail('bad'))
      return onlyBoss(st, cx, function () { return room.setPass(st, cx, d.id, d.ok ? 1 : -1) })
    },
    // 收费说明（主理人开局时看到，比如「每场 99 元，微信转给 Mei」）。d = { t }，可以写空
    feeSet: function (st, d, cx) {
      var t = line(d.t, FEE)
      return onlyBoss(st, cx, function () {
        return st.patch(C_HOST, BOSS, { fee: t }).then(function () { return { ok: true, fee: t } })
      })
    },
    // 一局的全部。d = { id }
    adminRoom: function (st, d, cx) {
      if (!okRoom(d.id)) return Promise.resolve(fail('bad'))
      return onlyBoss(st, cx, function () {
        return Promise.all([st.get(room.C_ROOM, d.id), st.get(C_ARCH, d.id)]).then(function (x) {
          var live = x[0] && !x[0].gone ? x[0] : null
          var a = live ? Object.assign({ _id: live._id }, archOf(live)) : x[1]
          if (!a) return fail('none')
          var out = roomFull(a)
          out.live = live ? 1 : 0
          out.ok = true
          return out
        })
      })
    },
    // 数字面板
    adminStats: function (st, d, cx) {
      return onlyBoss(st, cx, function () {
        return Promise.all([allRooms(st, cx.now), allApps(st), list(st, C_WISH, {})]).then(function (x) {
          var all = x[0]
          var docs = all.arch.filter(function (a) { return all.liveIds.indexOf(a._id) < 0 }).concat(all.live.map(function (r) { return Object.assign({ _id: r._id }, archOf(r)) }))
          var s = stats(docs, x[1], x[2])
          s.ok = true
          return s
        })
      })
    },
    // 导出：所有局（名字，不带 openid；每个人换成一个固定的匿名编号，看得出谁来了好几局）、主理人、想来下一局，
    // 存成一个 JSON 文件放在云存储 exports/ 下，回一个临时下载链接（复制给 Claude 分析）
    adminExport: function (st, d, cx) {
      return onlyBoss(st, cx, function () {
        if (!cx.files || !cx.files.put) return fail('off')
        return Promise.all([allRooms(st, cx.now), allApps(st), list(st, C_WISH, {})]).then(function (x) {
          var all = x[0], pseudo = {}, k = 0
          var who = function (oid) { if (!oid) return ''; if (!pseudo[oid]) pseudo[oid] = 'p' + (++k); return pseudo[oid] }
          var docs = all.arch.filter(function (a) { return all.liveIds.indexOf(a._id) < 0 }).concat(all.live.map(function (r) { return Object.assign({ _id: r._id }, archOf(r)) }))
          var rooms = docs.map(function (a) {
            var full = roomFull(a)
            full.mem = (a.mem || []).filter(function (y) { return !y.ban }).map(function (y) { return { n: y.n, who: who(y.oid), h: y.oid === a.host ? 1 : (a.co || []).indexOf(y.oid) >= 0 ? 2 : 0, j: y.j || 0, out: y.out ? 1 : 0 } })
            return full
          }).sort(function (p, q) { return p.born - q.born })
          var out = { app: 'WRMTHS', at: cx.now, rooms: rooms,
            hosts: x[1].map(function (a) { return { who: who(a.oid), n: a.n, city: a.city, sp: a.sp, how: a.how, st: a.st, at: a.at } }),
            wishes: x[2].map(function (w) { return { who: who(w.oid), n: w.n, t: w.t, rt: w.rt, rb: w.rb, hosts: (w.hosts || []).map(who), st: w.st, at: w.at } }),
            stats: stats(docs, x[1], x[2]) }
          var name = 'exports/wrmths-' + new Date(cx.now + 8 * 3600000).toISOString().slice(0, 10) + '-' + rnd(10) + '.json'
          return Promise.resolve(cx.files.put(name, JSON.stringify(out))).then(function (fileID) {
            return Promise.resolve(cx.files.url ? cx.files.url(fileID) : '').then(function (url) { return { ok: true, fileID: fileID, url: url || '', rooms: rooms.length } })
          })
        })
      })
    },
  }

  return { actions: actions, canOpen: canOpen, archive: archive, archOf: archOf, isBoss: isBoss, C_HOST: C_HOST, C_WISH: C_WISH, C_ARCH: C_ARCH, _: { stats: stats, roomFull: roomFull, roomBrief: roomBrief } }
}
