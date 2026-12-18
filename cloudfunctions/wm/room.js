// 多人破冰房间（0.26 起）：每人用自己的手机进同一个房间，看得到谁在、轮到谁，同一张卡同时出现在每个人手机上。
// 一个房间 = wm_rooms 里的一份记录，只有云函数读写（手机拿到的是「给这个人看的那一份」，见 view）：
//   - 谁是谁只用房间里的编号 m（m 开头的几个字母），openid 从不发给手机；
//   - 「匿名写」的答案，揭晓以前不带作者；猜了谁，只给自己看；
//   - 收尾的悄悄话只给收到的人看，不带是谁写的；
//   - 「想加她」只有两个人都点了才会让双方知道，并且这时才给对方的微信二维码（她自己放上来的）。
// 手机怎么知道房间变了：每隔一两秒来问一次（带着自己手上的版本号 rev，没变就只回在线的人）。
// 0.30 起（VERSION 5）多了几种大家一起的玩法，规矩一样：揭晓以前，谁选了什么、谁写了什么都不发给别人；
//   一个词 / 地图 / 只有我 / 约定（wall：署名写一句，一起翻开，再互相点「想听」「我也是」「算我一个」）、
//   光谱 / 第一印象（pick：每人选一个位置或一个人，一起揭晓）、两真一愿（轮到的人写三件事，大家猜哪件是愿望）、
//   两两（云上分好组）、轮到谁说的卡上的「有同感」。
//   还有「悄悄留意」：开始时每人分到一个人（只有自己知道），收尾时署名写给她，再送她两个词。
// 另外每个房间在 wm_pulse 里有一份只有 { rev } 的小记录（编号 pk 是另一个随机数，进不了房间）：
// 控制台里把 wm_pulse 设成「所有用户可读」以后，手机可以监听它，一变就来取，问得就可以少一些。没设也照样能玩。
// 写法和 core.js 一样保守（不用 ?. ?? 和对象展开）。这个文件不依赖微信的 SDK。
'use strict'

module.exports = function (h) {
  var str = h.str, fail = h.fail, checkText = h.checkText
  // 0.32：主理人和档案在 host.js（能不能开局、局的档案），由 core.js 接上（setHooks）
  var hooks = { canOpen: null, archive: null }
  var LOG = 160 // 一局最多记这么多张卡（档案用，见 logEntry）

  var C_ROOM = 'wm_rooms' // _id = 房间编号（r 开头）
  var C_PULSE = 'wm_pulse' // _id = pk（p 开头），只有 { rev }
  var MAX_MEM = 16 // 一个房间最多这么多人（个人主体的体验成员最多 15 位，加上开房的人）
  var NICK = 12 // 名字最多这么多字
  var TITLE = 16
  var ANS = 60 // 匿名写的答案
  var GIFT = 100 // 收尾写给她的一句话
  var TRUTH = 30 // 两真一愿的每一件
  var WORDS = 2 // 收尾送她的词，最多这么多个
  var GUESS = 3 // 匿名写：每人猜够这么多句就算猜好了（别人写的不到这么多句，就是全部）。十个人的一桌不用每句都猜
  var HUES = 8 // 每个人的颜色有这么多种
  var LIVE = 40000 // 这么久没来问过，算不在线
  var BEAT = 15000 // 「我还在」最多这么久写一次（来问得再勤也不每次都写）
  var KEEP = 2 * 86400000 // 房间留两天，过了就删
  var TRIES = 12
  var RK = ['n', 'h', 'f'] // 三轮：初见、熟络、交心（和 src/store/icebreak.js 一样）
  var SAY = ['guess', 'me', 'all', 'dare', 'heart', 'gift']
  // 大家一起的玩法（和 src/store/deck.js 的 KINDS 一样）。别的都是「轮到谁，谁来说」
  var MODE = { write: 'write', metoo: 'metoo', word: 'wall', atlas: 'wall', only: 'wall', pact: 'wall', line: 'line', vote: 'vote', nod: 'vote', truths: 'truths', duet: 'duet' }

  function rnd(n) { var s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n) }
  function code6() { return String(Math.floor(100000 + Math.random() * 900000)) }
  function okRoom(v) { return typeof v === 'string' && /^r[0-9a-z]{8,20}$/.test(v) }
  function okCode(v) { return typeof v === 'string' && /^[0-9]{6}$/.test(v) }
  function okM(v) { return typeof v === 'string' && /^m[0-9a-z]{2,8}$/.test(v) }
  function okI(v) { return typeof v === 'string' && /^[0-9a-z]{4,12}$/.test(v) }
  function okInt(v, lo, hi) { return typeof v === 'number' && v >= lo && v <= hi && Math.round(v) === v }
  // 颜色：0 到 7；不像样就用 dflt
  function hue(v, dflt) { return okInt(v, 0, HUES - 1) ? v : dflt }
  // 收尾送的词：发来的是编号（w01…），字在手机上
  function cleanWords(v) {
    var out = []
    ;(Array.isArray(v) ? v : []).forEach(function (x) { if (typeof x === 'string' && /^w[0-9]{2}$/.test(x) && out.indexOf(x) < 0 && out.length < WORDS) out.push(x) })
    return out
  }
  // 头像在 faces/ 下，个人微信二维码在 qrs/ 下，都是手机自己传的（见 src/store/room.js）
  function okFile(v, dir) { return typeof v === 'string' && v.length <= 300 && new RegExp('^cloud://[^/]+/' + dir + '/[A-Za-z0-9_-]+\\.(jpg|jpeg|png)$').test(v) }
  // undefined = 不改（返回 old）；'' = 拿掉；不像样 = null
  function fileOr(v, dir, old) { if (v === undefined) return old; if (v === '' || v === null) return ''; return okFile(v, dir) ? v : null }
  // 多长算长，按「宽度」算（0.31 起，VERSION 6；手机上 src/store/room.js 的 units 是同一个算法）：
  // 汉字算 1，英文字母、数字、空格、半角标点算半个。上限 12 的名字可以是 12 个汉字，也可以是 24 个字母。
  // 以前按字符数算：「一个词」里 exhausted 都交不上来，英文名字也常被截断。老版本的手机发来的都比这个短，照样收。
  function clipW(a, max) {
    var out = '', n = 0
    for (var i = 0; i < a.length; i++) {
      var c = a[i].codePointAt(0)
      n += c === 0x200d || (c >= 0xfe00 && c <= 0xfe0f) ? 0 : c < 0x1100 ? 0.5 : 1
      if (n > max) break
      out += a[i]
    }
    return out
  }
  // 名字、标题：去掉换行和看不见的字符
  function line(v, max) { return clipW(Array.from(str(v, max * 4).replace(/\s+/g, ' ').trim()), max).trim() }
  // 先按字符数粗截一刀（四倍：带连接符的表情，一个「宽度」里可以有两个多字符），再按宽度截
  function para(v, max) { return clipW(Array.from(str(v, max * 4).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n')), max).trim() }

  function alive(r, now) { return !!r && !r.gone && now - (r.born || 0) < KEEP }
  function meIn(r, oid) { for (var i = 0; i < r.mem.length; i++) if (r.mem[i].oid === oid) return r.mem[i]; return null }
  function byM(r, m) { for (var i = 0; i < r.mem.length; i++) if (r.mem[i].m === m) return r.mem[i]; return null }
  function isOn(r, x, now) { return !!x && !x.out && now - ((r.seen && r.seen[x.m]) || 0) < LIVE }
  function isActive(r, m) { var x = byM(r, m); return !!x && !x.out }
  function active(r) { return r.mem.filter(function (x) { return !x.out }) }
  function online(r, now) { return r.mem.filter(function (x) { return isOn(r, x, now) }) }
  // 主持这一局的人：开局的人和合办（0.32 起，最多三位）。他们能开始、抽卡、换幕、收尾、请人出去
  function isHost(r, oid) { return !!oid && (oid === r.host || (r.co || []).indexOf(oid) >= 0) }
  function byI(a, b) { return a.i < b.i ? -1 : a.i > b.i ? 1 : 0 }

  // 下一位：按进房的先后轮（离开的跳过）；先找在线的，都不在线就给顺序上的下一位
  function nextAfter(r, m, now) {
    var all = r.mem, n = all.length, i = -1, fallback = ''
    for (var k = 0; k < n; k++) if (all[k].m === m) i = k
    for (var s = 1; s <= n; s++) {
      var x = all[(i + s + n) % n]
      if (x.out) continue
      if (isOn(r, x, now)) return x.m
      if (!fallback) fallback = x.m
    }
    return fallback
  }
  // 卡上点到的另一个人（{b}）：在线的人里随便一位，不是正在说的那位
  function partner(r, a, now) {
    var on = [], act = []
    r.mem.forEach(function (x) { if (x.out || x.m === a) return; act.push(x.m); if (isOn(r, x, now)) on.push(x.m) })
    var pool = on.length ? on : act
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : ''
  }

  // 手机发来的卡：编号的第一个字母是这一轮（n / h / f），字和类别都要像样
  function cleanCard(c, rk) {
    if (!c || typeof c !== 'object') return null
    var id = typeof c.id === 'string' && /^[nhf][a-z]{0,2}[0-9]{2,3}$/.test(c.id) ? c.id : ''
    var k = typeof c.k === 'string' && (SAY.indexOf(c.k) >= 0 || MODE[c.k]) ? c.k : ''
    var q = para(c.q, 120)
    if (!id || !k || !q || id.charAt(0) !== rk) return null
    var out = { id: id, k: k, q: q, mode: MODE[k] || 'say' }
    // 光谱的两头（「这一头|那一头」）
    var x = line(c.x, 40)
    if (x) out.x = x
    return out
  }

  // ---------- 读写 ----------
  function getRoom(st, id) { return st.get(C_ROOM, id) }
  // 按房间号找：同一个号可能有过期的旧房间，取还在的、最新的那个
  function byCode(st, code, now) {
    return st.db.collection(C_ROOM).where({ code: code }).limit(20).get().then(function (res) {
      var best = null
      ;(res.data || []).forEach(function (r) { if (alive(r, now) && (!best || r.born > best.born)) best = r })
      return best
    })
  }
  function pulse(st, r, rev) {
    if (!r.pk) return Promise.resolve()
    return st.db.collection(C_PULSE).where({ _id: r.pk }).update({ data: { rev: rev } }).then(function (res) {
      if (!(res.stats && res.stats.updated)) return st.add(C_PULSE, { _id: r.pk, rev: rev })
    }).then(function () {}, function () {}) // 只是为了快一点：写不上也不要紧，手机会照常来问
  }
  // 读一个房间、改它、带着版本号写回去；撞车了就重读重来。改完把「给我看的那一份」带回去
  var FIELDS = ['t', 'she', 'ph', 'open', 'host', 'mem', 'rd', 'n', 'a', 'card', 'ans', 'st', 'gs', 'me2', 'used', 'to', 'gv', 'wt', 'pos', 'rx', 'tr', 'eye', 'pp', 'co', 'log', 't1', 't2', 'cat', 'pass']
  function mutateRoom(st, cx, id, fn) {
    var tries = 0
    function once() {
      return getRoom(st, id).then(function (r) {
        if (!alive(r, cx.now)) return fail('none')
        var me = meIn(r, cx.openid)
        var out = fn(r, me)
        if (out && out.ok === false) return out
        if (out && out.same) return { r: r, me: meIn(r, cx.openid) }
        var patch = { at: cx.now }
        FIELDS.forEach(function (k) { patch[k] = r[k] === undefined ? null : r[k] })
        return st.swap(C_ROOM, id, r.rev, patch).then(function (won) {
          if (won) {
            r.rev += 1
            return pulse(st, r, r.rev).then(function () {
              // 收尾以后的每一步都更新一下档案（写给彼此的话、想加她都在这时候）
              if (r.ph === 'end' && hooks.archive) return hooks.archive(st, r).then(function () {}, function () {})
            }).then(function () { return { r: r, me: meIn(r, cx.openid) } })
          }
          tries += 1
          if (tries >= TRIES) return fail('busy')
          return new Promise(function (go) { setTimeout(go, 5 + Math.floor(Math.random() * 40 * tries)) }).then(once)
        })
      })
    }
    return once().then(function (x) {
      if (!x || x.ok === false) return x
      return x.me ? view(x.r, x.me, cx.now) : fail('denied')
    })
  }
  // 总主理人审核一局（host.js roomPass 用；权限在那边查）。v = 1 通过 / -1 不通过
  function setPass(st, cx, id, v) {
    return mutateRoom(st, cx, id, function (r) {
      if (r.pass !== 0 && r.pass !== -1 && r.pass !== 1) return fail('free') // 不用审核的局
      if (r.pass === v) return { same: true }
      if (r.ph !== 'lobby') return fail('phase')
      r.pass = v
      return { ok: true }
    }).then(function (x) { return x && x.ok === false && x.code !== 'denied' ? x : { ok: true, id: id, pass: v } })
  }
  // 「我还在」：只改 seen 里自己那一格（数据库会合并，不碰别人的、也不改版本号）
  function beat(st, r, m, now) {
    if (now - ((r.seen && r.seen[m]) || 0) < BEAT) return Promise.resolve()
    var s = {}; s[m] = now
    r.seen = r.seen || {}
    r.seen[m] = now
    return st.db.collection(C_ROOM).where({ _id: r._id }).update({ data: { seen: s } }).then(function () {}, function () {})
  }

  // ---------- 给手机看的 ----------
  function guessedAll(r, m) {
    var my = (r.gs && r.gs[m]) || {}, need = 0, got = 0
    r.ans.forEach(function (x) { if (x.m === m) return; need++; if (my[x.i]) got++ })
    return need > 0 && got >= Math.min(need, GUESS)
  }
  function wroteAll(r, m) {
    var to = (r.to && r.to[m]) || []
    if (!to.length) return false
    return to.every(function (t) { return r.gv.some(function (g) { return g.f === m && g.to === t }) })
  }
  function memView(r, x, now) { return { m: x.m, n: x.n || '', av: x.av || '', c: hue(x.c, 0), on: isOn(r, x, now) ? 1 : 0, h: x.oid === r.host ? 1 : isHost(r, x.oid) ? 2 : 0, out: x.out ? 1 : 0 } }
  function copy(o) { var out = {}; Object.keys(o || {}).forEach(function (k) { out[k] = o[k] }); return out }
  function view(r, me, now) {
    var v = {
      ok: true, id: r._id, code: r.code, pk: r.pk || '', rev: r.rev, t: r.t || '', she: r.she ? 1 : 0, ph: r.ph, open: r.open ? 1 : 0,
      me: me.m, out: me.out ? 1 : 0, host: isHost(r, me.oid) ? 1 : 0,
      // 开局（按「开始」）的时间：留念卡上写（0.32）
      t1: r.t1 || 0,
      // 审核（0.32）：1 = 可以开始，0 = 等总主理人审核，-1 = 没通过；fee = 总主理人写的收费说明（只给主持的人）
      pass: r.pass === 0 || r.pass === -1 ? r.pass : 1,
      // 被请出去的人谁也看不到了（不在名单里，也不能再「想加」她）
      mem: r.mem.filter(function (x) { return !x.ban }).map(function (x) { return memView(r, x, now) }),
      rd: r.rd || 0, n: r.n || 0, a: r.a || '', card: r.card || null, used: r.used || {}, pp: r.pp || {},
      me2: r.card && (r.card.mode === 'metoo' || r.card.mode === 'say') ? (r.me2 || []) : [],
      // 今晚悄悄留意谁：只有自己知道
      eye: (r.eye && r.eye[me.m]) || '',
    }
    if (isHost(r, me.oid) && r.qrf) v.qrf = r.qrf
    if (isHost(r, me.oid) && v.pass !== 1) v.fee = r.fee || ''
    var mode = r.card ? r.card.mode : ''
    // 署名写一句，一起翻开：翻开以前只知道谁写好了
    if (mode === 'wall') {
      var mineW = '', doneW = []
      r.ans.forEach(function (x) { if (x.m === me.m) mineW = x.t; doneW.push(x.m) })
      var wl = { st: r.st, mine: mineW, done: doneW }
      if (r.st === 'show') wl.list = r.ans.slice().sort(byI).map(function (x) { return { i: x.i, t: x.t, by: x.m, mine: x.m === me.m ? 1 : 0, rx: ((r.rx && r.rx[x.i]) || []).slice() } })
      v.w = wl
    }
    // 每人选一个位置 / 选一位：揭晓以前只知道谁选好了
    if (mode === 'line' || mode === 'vote') {
      var pk = { st: r.st, done: Object.keys(r.pos || {}) }
      if (r.pos && r.pos[me.m] !== undefined) pk.mine = r.pos[me.m]
      if (r.st === 'show') pk.pos = copy(r.pos)
      v.p = pk
    }
    // 两真一愿：哪件是愿望，揭晓以前只有写的人知道
    if (mode === 'truths') {
      var tv = { st: r.st, by: r.card.a, done: Object.keys(r.pos || {}) }
      if (r.tr && (r.st !== 'write')) tv.s = r.tr.s.slice()
      if (r.pos && r.pos[me.m] !== undefined) tv.mine = r.pos[me.m]
      if (r.tr && (r.st === 'show' || me.m === r.card.a)) tv.w = r.tr.w
      if (r.st === 'show') tv.pos = copy(r.pos)
      v.tr = tv
    }
    if (r.card && r.card.mode === 'write') {
      var mine = '', done = []
      r.ans.forEach(function (x) { if (x.m === me.m) mine = x.t; done.push(x.m) })
      var w = { st: r.st, mine: mine, done: done }
      if (r.st === 'guess' || r.st === 'show') {
        w.my = (r.gs && r.gs[me.m]) || {}
        w.gdone = r.mem.filter(function (x) { return guessedAll(r, x.m) }).map(function (x) { return x.m })
        w.list = r.ans.slice().sort(byI).map(function (x) {
          var o = { i: x.i, t: x.t, mine: x.m === me.m ? 1 : 0 }
          if (r.st === 'show') {
            o.by = x.m
            o.ok = Object.keys(r.gs || {}).filter(function (k) { return r.gs[k] && r.gs[k][x.i] === x.m })
          }
          return o
        })
      }
      v.w = w
    }
    if (r.ph === 'end') {
      var to = (r.to && r.to[me.m]) || [], mineG = {}, mineWd = {}
      r.gv.forEach(function (g) { if (g.f === me.m) { mineG[g.to] = g.t; mineWd[g.to] = (g.w || []).slice() } })
      v.end = { st: r.st, to: to, mine: mineG, words: mineWd, done: r.mem.filter(function (x) { return wroteAll(r, x.m) }).map(function (x) { return x.m }) }
      // 翻开以后：写给我的话是署名的；eye = 这一位今晚一直在悄悄留意我（排在最前面）
      if (r.st === 'show') {
        v.end.got = r.gv.filter(function (g) { return g.to === me.m }).map(function (g) {
          return { i: g.i, t: g.t, f: g.f, w: (g.w || []).slice(), eye: r.eye && r.eye[g.f] === me.m ? 1 : 0 }
        }).sort(function (a, b) { return b.eye - a.eye || byI(a, b) })
      }
    }
    var want = [], both = []
    ;(r.wt || []).forEach(function (w) { if (w.f === me.m) want.push(w.to) })
    want.forEach(function (m) {
      if (!(r.wt || []).some(function (w) { return w.f === m && w.to === me.m })) return
      var x = byM(r, m)
      both.push({ m: m, qr: (x && x.qr) || '' })
    })
    v.want = want
    v.both = both
    v.myQr = me.qr ? 1 : 0
    return v
  }
  // 还没进房间的人看到的：谁开的、叫什么、几个人在
  function peek(r, now) {
    var host = null
    r.mem.forEach(function (x) { if (x.oid === r.host) host = x })
    return { ok: true, peek: 1, id: r._id, code: r.code, t: r.t || '', she: r.she ? 1 : 0, ph: r.ph, open: r.open ? 1 : 0,
      full: active(r).length >= MAX_MEM ? 1 : 0, on: online(r, now).length, hostN: (host && host.n) || '', hostAv: (host && host.av) || '', hostC: hue(host && host.c, 0) }
  }

  // ---------- 自动往下走 ----------
  // 匿名写：在线的人都写好了（至少两份），就翻开来猜；在线的人都猜够了（每人三句，见 GUESS），就揭晓
  function settleWrite(r, now) {
    if (!r.card) return
    var on = online(r, now), mode = r.card.mode
    var picked = function (x) { return r.pos && r.pos[x.m] !== undefined }
    // 署名写一句：在线的人都写好了就翻开
    if (mode === 'wall') {
      if (r.st === 'write' && r.ans.length && on.length && on.every(function (x) { return r.ans.some(function (a) { return a.m === x.m }) })) r.st = 'show'
      return
    }
    // 光谱、选一位：在线的人都选好了就揭晓
    if (mode === 'line' || mode === 'vote') {
      if (r.st === 'pick' && on.length && on.every(picked)) r.st = 'show'
      return
    }
    // 两真一愿：除了写的人，在线的都猜了就揭晓
    if (mode === 'truths') {
      var others = on.filter(function (x) { return x.m !== r.card.a })
      if (r.st === 'pick' && others.length && others.every(picked)) r.st = 'show'
      return
    }
    if (mode !== 'write') return
    if (r.st === 'write') {
      if (r.ans.length >= 2 && on.every(function (x) { return r.ans.some(function (a) { return a.m === x.m }) })) r.st = 'guess'
    } else if (r.st === 'guess') {
      var need = on.filter(function (x) { return r.ans.some(function (a) { return a.m !== x.m }) })
      if (need.length && need.every(function (x) { return guessedAll(r, x.m) })) r.st = 'show'
    }
  }
  // 收尾：在线、分到了人的，都写好了，就一起翻开
  function settleEnd(r, now) {
    if (r.ph !== 'end' || r.st !== 'write') return
    var need = online(r, now).filter(function (x) { return ((r.to && r.to[x.m]) || []).length })
    if (need.length && need.every(function (x) { return wroteAll(r, x.m) })) r.st = 'show'
  }
  // 收尾分人：先是今晚悄悄留意的那一位（还在的话），再按进房的顺序往后补，每人写给两位（两个人就互相写，一个人没得写）
  function assign(r) {
    var list = active(r).map(function (x) { return x.m }), to = {}, n = list.length
    list.forEach(function (m, i) {
      var t = [], e = r.eye && r.eye[m]
      if (e && e !== m && list.indexOf(e) >= 0 && n > 1) t.push(e)
      for (var s = 1; s <= n - 1 && t.length < Math.min(2, n - 1); s++) { var x = list[(i + s) % n]; if (t.indexOf(x) < 0) t.push(x) }
      to[m] = t
    })
    return to
  }
  // 悄悄留意：开始时按进房的顺序围成一圈，每人留意后面那一位（至少两个人）
  function watchRing(r) {
    var list = active(r).map(function (x) { return x.m }), eye = {}, n = list.length
    if (n > 1) list.forEach(function (m, i) { eye[m] = list[(i + 1) % n] })
    return eye
  }
  // 开始以后才进来的人：留意现在被留意得最少的那一位
  function watchFor(r, m) {
    var best = '', bestN = -1
    active(r).forEach(function (x) {
      if (x.m === m) return
      var n = 0
      Object.keys(r.eye || {}).forEach(function (k) { if (r.eye[k] === x.m && isActive(r, k)) n++ })
      if (bestN < 0 || n < bestN) { best = x.m; bestN = n }
    })
    return best
  }
  // 两两分组：在线的人打乱了两个一组，单出来的那位并进最后一组；不到四个人就不分（大家一起聊）
  function pairUp(r, now) {
    var on = online(r, now).map(function (x) { return x.m }), pairs = []
    if (on.length < 4) return pairs
    for (var i = on.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = on[i]; on[i] = on[j]; on[j] = t }
    for (var k = 0; k + 1 < on.length; k += 2) pairs.push([on[k], on[k + 1]])
    if (on.length % 2) pairs[pairs.length - 1].push(on[on.length - 1])
    return pairs
  }
  // 两真一愿的三件事：都要有字，不能一样
  function cleanThree(v) {
    if (!Array.isArray(v) || v.length !== 3) return null
    var out = v.map(function (x) { return line(x, TRUTH) })
    if (!out[0] || !out[1] || !out[2] || out[0] === out[1] || out[0] === out[2] || out[1] === out[2]) return null
    return out
  }
  // 档案里的一张卡：卡、谁说、谁有同感、大家写的（带作者）、选的、两真一愿、谁和谁一组、被换掉没有
  function logEntry(r) {
    var c = r.card, e = { rk: RK[r.rd || 0], id: c.id, k: c.k, q: c.q, a: c.a || '', b: c.b || '', at: r.cat || 0, st: r.st || '' }
    if (c.x) e.x = c.x
    if (c.skip) e.skip = 1
    if (c.pairs) e.pairs = c.pairs
    if ((r.me2 || []).length) e.me2 = r.me2.slice()
    if ((r.ans || []).length) e.ans = r.ans.map(function (x) { return { i: x.i, m: x.m, t: x.t } })
    if (r.pos && Object.keys(r.pos).length) e.pos = copy(r.pos)
    if (r.rx && Object.keys(r.rx).length) e.rx = copy(r.rx)
    if (r.gs && Object.keys(r.gs).length) e.gs = copy(r.gs)
    if (r.tr) e.tr = { s: r.tr.s.slice(), w: r.tr.w }
    return e
  }
  function clearCard(r) {
    if (r.card) r.log = (r.log || []).concat([logEntry(r)]).slice(-LOG)
    r.card = null; r.ans = []; r.st = ''; r.gs = {}; r.me2 = []; r.pos = {}; r.rx = {}; r.tr = null }

  // ---------- 每一步 ----------
  // 都是 (房间, 我, 参数, 现在, 我是不是开房的人) → 改房间；返回 fail(...) 不写，返回 { same: true } 什么都没变
  var OPS = {
    // 开始：从大厅进第一轮，开房的人先抽第一张
    start: function (r, me, d, now, host) {
      if (!host) return fail('host')
      if (r.ph !== 'lobby') return { same: true }
      // 0.32：主理人开的局要总主理人审核通过（按场收费，微信转给她）才能开始；0 = 等审核，-1 = 没通过
      if (r.pass === 0 || r.pass === -1) return fail('pass')
      r.ph = 'play'; r.rd = 0; clearCard(r); r.a = me.m
      r.t1 = now
      r.eye = watchRing(r)
      return { ok: true }
    },
    // 抽下一张（「下一位」「换一张」）：开房的人，或者现在轮到的人。d.n = 手机上看到的是第几张，两个人同时按只算一次
    draw: function (r, me, d, now, host) {
      if (r.ph !== 'play') return fail('phase')
      if (Number(d.n) !== (r.n || 0)) return { same: true }
      if (!host && me.m !== r.a) return fail('turn')
      var c = cleanCard(d.card, RK[r.rd || 0])
      if (!c) return fail('bad', 'card')
      var cur = r.card, a
      // 这一张谁来说：刚翻开第一张 = 轮到的人；上一张是「轮到谁说」= 下一位（「换一张」还是她）；
      // 上一张是大家一起的（匿名写、我也是）= 还是原来轮到的那位，不占一轮
      // （两真一愿也是轮到的人来写，算她的一轮）
      if (!cur) a = r.a && isActive(r, r.a) ? r.a : nextAfter(r, '', now)
      else if ((cur.mode === 'say' || cur.mode === 'truths') && !d.skip) a = nextAfter(r, cur.a, now)
      else a = isActive(r, cur.a) ? cur.a : nextAfter(r, cur.a, now)
      if (cur && d.skip) cur.skip = 1
      clearCard(r)
      r.cat = now
      r.card = { id: c.id, k: c.k, q: c.q, mode: c.mode, a: a, b: c.mode === 'say' ? partner(r, a, now) : '' }
      if (c.x) r.card.x = c.x
      if (c.mode === 'duet') r.card.pairs = pairUp(r, now)
      r.a = a
      r.n = (r.n || 0) + 1
      if (c.mode === 'write' || c.mode === 'wall' || c.mode === 'truths') r.st = 'write'
      else if (c.mode === 'line' || c.mode === 'vote') r.st = 'pick'
      var rk = RK[r.rd || 0]
      r.used = r.used || {}
      r.used[rk] = (r.used[rk] || []).filter(function (x) { return x !== c.id }).concat([c.id]).slice(-200)
      // 这一幕的节奏走到第几格（哪一格出哪种玩法在手机上，见 src/store/deck.js 的 RHYTHM；「换一张」不往前走）
      if (okInt(d.p, 0, 9999)) { r.pp = r.pp || {}; r.pp[rk] = d.p }
      return { ok: true }
    },
    // 换一轮（开房的人）。收尾时也可以回到游戏
    round: function (r, me, d, now, host) {
      if (!host) return fail('host')
      var rd = Number(d.rd)
      if (!(rd >= 0 && rd < RK.length) || Math.round(rd) !== rd) return fail('bad')
      if (r.ph !== 'play' && r.ph !== 'end') return fail('phase')
      if (r.ph === 'play' && r.rd === rd && !r.card) return { same: true }
      r.ph = 'play'; r.rd = rd; clearCard(r)
      return { ok: true }
    },
    // 这一轮的卡从头再来
    again: function (r, me, d, now, host) {
      if (!host) return fail('host')
      if (r.ph !== 'play') return fail('phase')
      r.used = r.used || {}
      r.used[RK[r.rd || 0]] = []
      r.pp = r.pp || {}
      r.pp[RK[r.rd || 0]] = 0
      clearCard(r)
      return { ok: true }
    },
    // 匿名写：交上自己的答案（还没翻开以前可以改）
    answer: function (r, me, d, now) {
      if (r.ph !== 'play' || !r.card || (r.card.mode !== 'write' && r.card.mode !== 'wall')) return fail('phase')
      if (Number(d.n) !== r.n) return fail('stale')
      if (r.st !== 'write') return fail('phase')
      var t = para(d.t, ANS)
      if (!t) return fail('bad', 'text')
      var x = null
      r.ans.forEach(function (a) { if (a.m === me.m) x = a })
      if (x) { if (x.t === t) return { same: true }; x.t = t } else r.ans.push({ i: rnd(8), m: me.m, t: t })
      settleWrite(r, now)
      return { ok: true }
    },
    // 翻开（写 → 猜）、揭晓（猜 → 看答案）、收尾时一起翻开：开房的人，或者轮到的人
    flip: function (r, me, d, now, host) {
      if (Number(d.n) !== r.n && r.ph === 'play') return { same: true }
      if (!host && me.m !== r.a) return fail('turn')
      if (r.ph === 'end') { if (r.st !== 'write') return { same: true }; r.st = 'show'; return { ok: true } }
      if (r.ph !== 'play' || !r.card) return fail('phase')
      var mode = r.card.mode
      if (mode === 'wall') {
        if (r.st !== 'write') return { same: true }
        if (!r.ans.length) return fail('empty')
        r.st = 'show'
        return { ok: true }
      }
      if (mode === 'line' || mode === 'vote') {
        if (r.st !== 'pick') return { same: true }
        if (!Object.keys(r.pos || {}).length) return fail('empty')
        r.st = 'show'
        return { ok: true }
      }
      if (mode === 'truths') {
        if (r.st !== 'pick') return r.st === 'write' ? fail('empty') : { same: true }
        r.st = 'show'
        return { ok: true }
      }
      if (mode !== 'write') return fail('phase')
      if (r.st === 'write') { if (!r.ans.length) return fail('empty'); r.st = r.ans.length >= 2 ? 'guess' : 'show'; return { ok: true } }
      if (r.st === 'guess') { r.st = 'show'; return { ok: true } }
      return { same: true }
    },
    // 翻开以后，在别人写的那一句上点「想听」「我也是」「算我一个」（再点一下取消）
    plus: function (r, me, d, now) {
      if (r.ph !== 'play' || !r.card || r.card.mode !== 'wall' || r.st !== 'show') return fail('phase')
      if (Number(d.n) !== r.n) return fail('stale')
      if (!okI(d.i)) return fail('bad')
      var a = null
      r.ans.forEach(function (x) { if (x.i === d.i) a = x })
      if (!a) return fail('bad')
      if (a.m === me.m) return fail('own')
      r.rx = r.rx || {}
      var list = r.rx[d.i] || [], has = list.indexOf(me.m) >= 0, on = !!d.on
      if (has === on) return { same: true }
      r.rx[d.i] = on ? list.concat([me.m]) : list.filter(function (m) { return m !== me.m })
      return { ok: true }
    },
    // 光谱选一个位置（1 到 5）、选一位、猜哪件是愿望（0 到 2）。揭晓以前可以改
    pick: function (r, me, d, now) {
      if (r.ph !== 'play' || !r.card) return fail('phase')
      if (Number(d.n) !== r.n) return fail('stale')
      var mode = r.card.mode, v = d.v
      if (r.st !== 'pick') return fail('phase')
      if (mode === 'line') { if (!okInt(v, 1, 5)) return fail('bad') }
      else if (mode === 'vote') { if (!okM(v) || v === me.m || !isActive(r, v)) return fail('bad') }
      else if (mode === 'truths') { if (me.m === r.card.a) return fail('own'); if (!okInt(v, 0, 2)) return fail('bad') }
      else return fail('phase')
      r.pos = r.pos || {}
      if (r.pos[me.m] === v) return { same: true }
      r.pos[me.m] = v
      settleWrite(r, now)
      return { ok: true }
    },
    // 两真一愿：轮到的人交上三件事，w = 第几件是愿望。交上去就开始猜，不能再改
    truths: function (r, me, d, now) {
      if (r.ph !== 'play' || !r.card || r.card.mode !== 'truths') return fail('phase')
      if (Number(d.n) !== r.n) return fail('stale')
      if (me.m !== r.card.a) return fail('turn')
      if (r.st !== 'write') return fail('phase')
      var s = cleanThree(d.s)
      if (!s || !okInt(d.w, 0, 2)) return fail('bad', 'text')
      r.tr = { s: s, w: d.w }
      r.pos = {}
      r.st = 'pick'
      return { ok: true }
    },
    // 猜这一份是谁写的（自己写的不用猜）
    guess: function (r, me, d, now) {
      if (r.ph !== 'play' || !r.card || r.card.mode !== 'write' || r.st !== 'guess') return fail('phase')
      if (Number(d.n) !== r.n) return fail('stale')
      if (!okI(d.i) || !okM(d.m) || !byM(r, d.m)) return fail('bad')
      var a = null
      r.ans.forEach(function (x) { if (x.i === d.i) a = x })
      if (!a) return fail('bad')
      if (a.m === me.m) return fail('own')
      r.gs = r.gs || {}
      var my = r.gs[me.m] || {}
      if (my[d.i] === d.m) return { same: true }
      my[d.i] = d.m
      r.gs[me.m] = my
      settleWrite(r, now)
      return { ok: true }
    },
    // 我也是；轮到别人说的时候是「有同感」（再点一下取消）
    metoo: function (r, me, d, now) {
      if (r.ph !== 'play' || !r.card || (r.card.mode !== 'metoo' && r.card.mode !== 'say')) return fail('phase')
      if (Number(d.n) !== r.n) return fail('stale')
      if (r.card.mode === 'say' && r.card.a === me.m) return fail('own')
      var has = r.me2.indexOf(me.m) >= 0, on = !!d.on
      if (has === on) return { same: true }
      r.me2 = on ? r.me2.concat([me.m]) : r.me2.filter(function (m) { return m !== me.m })
      return { ok: true }
    },
    // 去收尾：每人分到两个人，各写一句具体的好话
    end: function (r, me, d, now, host) {
      if (!host) return fail('host')
      if (r.ph === 'end') return { same: true }
      if (r.ph !== 'play') return fail('phase')
      clearCard(r)
      r.ph = 'end'; r.st = 'write'; r.to = assign(r); r.gv = []
      r.t2 = now
      return { ok: true }
    },
    // 收尾：写给分到的人（一起翻开以前可以改）
    gift: function (r, me, d, now) {
      if (r.ph !== 'end' || r.st !== 'write') return fail('phase')
      var to = (r.to && r.to[me.m]) || []
      if (!okM(d.to) || to.indexOf(d.to) < 0) return fail('bad')
      var t = para(d.t, GIFT), w = cleanWords(d.w)
      if (!t) return fail('bad', 'text')
      var g = null
      r.gv.forEach(function (x) { if (x.f === me.m && x.to === d.to) g = x })
      if (g) { if (g.t === t && (g.w || []).join() === w.join()) return { same: true }; g.t = t; g.w = w } else r.gv.push({ i: rnd(8), f: me.m, to: d.to, t: t, w: w })
      settleEnd(r, now)
      return { ok: true }
    },
    // 想加她（再点一下取消）。只有两个人都点了，双方才看得到
    want: function (r, me, d, now) {
      if (!okM(d.m) || d.m === me.m || !byM(r, d.m) || byM(r, d.m).ban) return fail('bad')
      r.wt = r.wt || []
      var has = r.wt.some(function (w) { return w.f === me.m && w.to === d.m }), on = !!d.on
      if (has === on) return { same: true }
      r.wt = on ? r.wt.concat([{ f: me.m, to: d.m }]) : r.wt.filter(function (w) { return !(w.f === me.m && w.to === d.m) })
      return { ok: true }
    },
    // 先走了（还能再回来）。开房的人走了，房间交给最早进来、还在的那位
    leave: function (r, me, d, now, host) {
      if (me.out) return { same: true }
      me.out = 1
      // 开局的人走了：先交给还在的合办，没有合办就交给最早进来、还在的那位
      if (me.oid === r.host) {
        var co = active(r).filter(function (x) { return (r.co || []).indexOf(x.oid) >= 0 })[0]
        var next = co || active(r)[0]
        if (next) { r.host = next.oid; r.co = (r.co || []).filter(function (o) { return o !== next.oid }) }
      }
      settleWrite(r, now); settleEnd(r, now)
      return { ok: true }
    },
    // 请出去（开房的人）：这个微信号不能再进这个房间
    kick: function (r, me, d, now, host) {
      if (!host) return fail('host')
      var x = okM(d.m) ? byM(r, d.m) : null
      if (!x || x.m === me.m) return fail('bad')
      if (x.out && x.ban) return { same: true }
      x.out = 1; x.ban = 1
      r.wt = (r.wt || []).filter(function (w) { return w.f !== x.m && w.to !== x.m })
      settleWrite(r, now); settleEnd(r, now)
      return { ok: true }
    },
    // 锁上房间（不让新的人进来）/ 打开
    lock: function (r, me, d, now, host) {
      if (!host) return fail('host')
      var open = !d.lock
      if (!!r.open === open) return { same: true }
      r.open = open
      return { ok: true }
    },
    // 合办（0.32）：开局的人把房间里的一位设成一起主持（再点一下取消）。最多三位
    co: function (r, me, d, now, host) {
      if (!host) return fail('host')
      var x = okM(d.m) ? byM(r, d.m) : null
      if (!x || x.ban || x.oid === r.host) return fail('bad')
      r.co = r.co || []
      var has = r.co.indexOf(x.oid) >= 0, on = !!d.on
      if (has === on) return { same: true }
      if (on && r.co.length >= 3) return fail('full')
      r.co = on ? r.co.concat([x.oid]) : r.co.filter(function (o) { return o !== x.oid })
      return { ok: true }
    },
    // 卡上写「她」还是「TA」
    she: function (r, me, d, now, host) {
      if (!host) return fail('host')
      var she = d.she ? 1 : 0
      if ((r.she ? 1 : 0) === she) return { same: true }
      r.she = she
      return { ok: true }
    },
  }

  var actions = {
    // 开一个房间。d = { t: 房间名（可以不写）, she, n: 我的名字, av: 我的头像 }
    roomNew: function (st, d, cx) {
      var t = line(d.t, TITLE), n = line(d.n, NICK), av = fileOr(d.av, 'faces', ''), qr = fileOr(d.qr, 'qrs', '')
      if (av === null || qr === null) return Promise.resolve(fail('bad', 'file'))
      // 0.32：有了总主理人以后，只有审核通过的主理人能开局
      return Promise.all([checkText(cx, t, 1), checkText(cx, n, 1), hooks.canOpen ? hooks.canOpen(st, cx.openid) : true]).then(function (pass) {
        if (!pass[2]) return fail('nohost')
        // canOpen 回 true（谁都能开 / 总主理人自己 / 自检）或 { pass: 0, fee }（主理人：这一局要等审核）
        var gate = pass[2] === true ? null : pass[2]
        if (!pass[0] || !pass[1]) return fail('text')
        var now = cx.now, tries = 0
        function freeCode() {
          var c = code6()
          return byCode(st, c, now).then(function (old) {
            if (!old) return c
            tries += 1
            return tries >= 8 ? '' : freeCode()
          })
        }
        return freeCode().then(function (code) {
          if (!code) return fail('busy')
          var m = 'm' + rnd(3), seen = {}
          seen[m] = now
          var r = { _id: 'r' + rnd(12), code: code, pk: 'p' + rnd(16), rev: 1, at: now, born: now, host: cx.openid, t: t, she: d.she === false || d.she === 0 ? 0 : 1,
            ph: 'lobby', open: true, mem: [{ m: m, oid: cx.openid, n: n, av: av, qr: qr, c: hue(d.c, 0), j: now }], seen: seen,
            rd: 0, n: 0, a: m, card: null, ans: [], st: '', gs: {}, me2: [], used: {}, to: {}, gv: [], wt: [], pos: {}, rx: {}, tr: null, eye: {}, pp: {} }
          if (gate) { r.pass = 0; r.fee = gate.fee || '' }
          return st.add(C_ROOM, r).then(function () {
            return pulse(st, r, 1)
          }).then(function () {
            return sweep(st, cx, now)
          }).then(function () {
            return view(r, r.mem[0], now)
          })
        })
      })
    },
    // 看一眼 / 我还在。d = { id 或 code, rev }。不在房间里的人只看得到 peek；
    // rev 和云上一样：只回在线的人（on），省得每次都把整个房间发一遍
    roomGet: function (st, d, cx) {
      var now = cx.now
      var find = okRoom(d.id) ? getRoom(st, d.id) : okCode(d.code) ? byCode(st, d.code, now) : Promise.resolve(null)
      return find.then(function (r) {
        if (!alive(r, now)) return r && r._id ? drop(st, cx, r).then(function () { return fail('none') }) : fail('none')
        var me = meIn(r, cx.openid)
        if (!me || me.out) {
          if (me && me.ban) return fail('kicked')
          if (!me) return peek(r, now)
        }
        return (me.out ? Promise.resolve() : beat(st, r, me.m, now)).then(function () {
          if (Number(d.rev) === r.rev && !me.out) return { ok: true, same: 1, rev: r.rev, on: online(r, now).map(function (x) { return x.m }) }
          return view(r, me, now)
        })
      })
    },
    // 进房间（或者离开以后回来）。d = { id 或 code, n, av, qr }
    roomJoin: function (st, d, cx) {
      var n = line(d.n, NICK), av = fileOr(d.av, 'faces', undefined), qr = fileOr(d.qr, 'qrs', undefined)
      var c = d.c === undefined ? undefined : hue(d.c, 0)
      if (av === null || qr === null) return Promise.resolve(fail('bad', 'file'))
      var now = cx.now
      var find = okRoom(d.id) ? Promise.resolve(d.id) : okCode(d.code) ? byCode(st, d.code, now).then(function (r) { return r ? r._id : '' }) : Promise.resolve('')
      return Promise.all([find, checkText(cx, n, 1)]).then(function (x) {
        var id = x[0]
        if (!id) return fail('none')
        if (!x[1]) return fail('text')
        return mutateRoom(st, cx, id, function (r, me) {
          if (me && me.ban) return fail('kicked')
          if (me) {
            if (!me.out && (!n || me.n === n) && (av === undefined || me.av === av) && (qr === undefined || me.qr === qr) && (c === undefined || me.c === c)) return { same: true }
            if (me.out && !r.open) return fail('locked')
            if (me.out && active(r).length >= MAX_MEM) return fail('full')
            me.out = 0
            if (n) me.n = n
            if (av !== undefined) me.av = av
            if (qr !== undefined) me.qr = qr
            if (c !== undefined) me.c = c
          } else {
            if (!r.open) return fail('locked')
            if (active(r).length >= MAX_MEM) return fail('full')
            var m = ''
            for (var i = 0; i < 20 && (!m || byM(r, m)); i++) m = 'm' + rnd(3 + Math.floor(i / 5))
            r.mem.push({ m: m, oid: cx.openid, n: n, av: av || '', qr: qr || '', c: c === undefined ? r.mem.length % HUES : c, j: now })
            me = r.mem[r.mem.length - 1]
            // 游戏已经开始了：也给她分一位悄悄留意的人
            if (r.ph !== 'lobby') { r.eye = r.eye || {}; var e = watchFor(r, m); if (e) r.eye[m] = e }
            // 第一次进来就让大家看到她在线
            r.seen = r.seen || {}
            r.seen[m] = now
          }
          // 房间里没有开房的人了（都走了）：交给最早进来、还在的那位
          if (!active(r).some(function (y) { return y.oid === r.host })) r.host = active(r)[0].oid
          settleWrite(r, now); settleEnd(r, now)
          return { ok: true }
        }).then(function (v) {
          if (v && v.ok && v.me) {
            // 刚进来的人：「我还在」立刻写上（swap 不写 seen）
            return getRoom(st, v.id).then(function (r) {
              if (!r) return v
              var s = {}; s[v.me] = now
              return st.db.collection(C_ROOM).where({ _id: r._id }).update({ data: { seen: s } }).then(function () {
                r.seen = r.seen || {}; r.seen[v.me] = now
                return view(r, meIn(r, cx.openid), now)
              }, function () { return v })
            })
          }
          return v
        })
      })
    },
    // 改我的名字、头像、微信二维码。d = { id, n?, av?, qr? }（qr 给 '' 是拿掉）
    roomMe: function (st, d, cx) {
      if (!okRoom(d.id)) return Promise.resolve(fail('bad'))
      var n = d.n === undefined ? undefined : line(d.n, NICK), av = fileOr(d.av, 'faces', undefined), qr = fileOr(d.qr, 'qrs', undefined)
      var c = d.c === undefined ? undefined : hue(d.c, 0)
      if (av === null || qr === null) return Promise.resolve(fail('bad', 'file'))
      return checkText(cx, n || '', 1).then(function (pass) {
        if (!pass) return fail('text')
        return mutateRoom(st, cx, d.id, function (r, me) {
          if (!me) return fail('denied')
          var same = (n === undefined || !n || me.n === n) && (av === undefined || me.av === av) && (qr === undefined || me.qr === qr) && (c === undefined || me.c === c)
          if (same) return { same: true }
          if (n) me.n = n
          if (av !== undefined) me.av = av
          if (qr !== undefined) me.qr = qr
          if (c !== undefined) me.c = c
          return { ok: true }
        })
      })
    },
    // 游戏里的每一步。d = { id, op, ... }（见 OPS）
    roomGo: function (st, d, cx) {
      if (!okRoom(d.id) || !OPS[d.op]) return Promise.resolve(fail('bad'))
      // 写的字先过内容安全检测（在改房间之前，撞车重来时不用再查）
      var text = d.op === 'answer' ? para(d.t, ANS) : d.op === 'gift' ? para(d.t, GIFT) : d.op === 'truths' ? (cleanThree(d.s) || []).join('\n') : ''
      return checkText(cx, text, 2).then(function (pass) {
        if (!pass) return fail('text')
        return mutateRoom(st, cx, d.id, function (r, me) {
          if (!me) return fail('denied')
          if (me.out) return fail('out')
          return OPS[d.op](r, me, d, cx.now, isHost(r, me.oid))
        })
      })
    },
    // 房间的小程序码（开房的人）：扫了直接进这个房间。微信给的图存进云存储，下次直接用。
    // 生成不了（权限没生效、版本不对）就算了：朋友打开小程序输房间号一样能进
    roomCode: function (st, d, cx) {
      if (!okRoom(d.id)) return Promise.resolve(fail('bad'))
      var env = d.env === 'release' || d.env === 'develop' ? d.env : 'trial'
      return getRoom(st, d.id).then(function (r) {
        if (!alive(r, cx.now)) return fail('none')
        if (!isHost(r, cx.openid)) return fail('host')
        if (r.qrf) return { ok: true, qrf: r.qrf }
        if (!cx.files || !cx.files.wxacode) return fail('off')
        return Promise.resolve().then(function () {
          return cx.files.wxacode({ scene: 'c=' + r.code, page: 'pages/room/index', env: env, cloudPath: 'rooms/' + r._id + '.jpg' })
        }).then(function (fileID) {
          if (!fileID) return fail('off')
          return st.db.collection(C_ROOM).where({ _id: r._id }).update({ data: { qrf: fileID } }).then(function () { return { ok: true, qrf: fileID } })
        }, function (e) { return fail('off', String((e && (e.errMsg || e.message)) || e).slice(0, 200)) })
      })
    },
  }

  // 删一个房间：记录、小记录、小程序码图片。玩过的局先存进档案（存不上就先不删，下次再来）
  function drop(st, cx, r) {
    var keep = hooks.archive && r.ph && r.ph !== 'lobby' ? hooks.archive(st, r) : Promise.resolve()
    return keep.then(function () { return st.removeWhere(C_ROOM, { _id: r._id }) }).then(function () {
      return r.pk ? st.removeWhere(C_PULSE, { _id: r.pk }) : null
    }).then(function () {
      if (r.qrf && cx.files && cx.files.remove) return cx.files.remove([r.qrf])
    }).then(function () {}, function () {})
  }
  // 开新房间时顺手清掉过期的（每次最多 20 个）
  function sweep(st, cx, now) {
    var _ = st.db.command
    if (!_ || !_.lt) return Promise.resolve()
    return st.db.collection(C_ROOM).where({ born: _.lt(now - KEEP) }).limit(20).get().then(function (res) {
      var list = res.data || []
      return list.reduce(function (p, r) { return p.then(function () { return drop(st, cx, r) }) }, Promise.resolve())
    }).then(function () {}, function () {})
  }

  function setHooks(x) { Object.keys(x || {}).forEach(function (k) { hooks[k] = x[k] }) }
  return { actions: actions, OPS: OPS, setHooks: setHooks, C_ROOM: C_ROOM, C_PULSE: C_PULSE, MAX_MEM: MAX_MEM, KEEP: KEEP, setPass: setPass, LIVE: LIVE, BEAT: BEAT, MODE: MODE, GUESS: GUESS, _: { line: line, para: para, logEntry: logEntry, isHost: isHost, assign: assign, nextAfter: nextAfter, cleanCard: cleanCard, view: view, watchRing: watchRing, watchFor: watchFor, pairUp: pairUp } }
}
