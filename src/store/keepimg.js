// 留念卡存成一张图（0.32）：一张暖白的纸，从上到下是 我的名字 → 今晚收到的词 → 写给我的话 → 这一局抽到的卡（我答了什么）
// → 局名、开局的日子和时间、主理人、几个人 → WRMTHS。存进相册以后，可以发给朋友、发朋友圈（不需要小程序能转发）。
// 只画字和线，不画头像（云上的图要先下载，慢，也可能下不来）。字用系统字体：画布里用不了小程序加载的字体。
// drawKeep(ctx, data, W, draw) 用 ctx 量字、排好，draw = false 只回高度（先量好高度、把画布设成这么高，再画一遍）；网页（HTML canvas）和小程序（type="2d" canvas）都能用。

const PAPER_TOP = '#f9f3ea', PAPER_BOT = '#f3eadc'
const INK = '#2a2126', SOFT = 'rgba(42,33,38,0.62)', FAINT = 'rgba(42,33,38,0.36)', LINE = 'rgba(42,33,38,0.15)', ACC = '#b0565f'
const SANS = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const SERIF = '"Songti SC","STSong","Noto Serif SC","Source Han Serif SC",serif'
const ACT = { n: '初见 · First Glance', h: '熟络 · Warming Up', f: '交心 · Heart to Heart' }

const NO_HEAD = '，。、！？；：）」』”’…—,.!?;:)'
// 按宽度断行（中文一个字一个字断；英文尽量在空格处断）
function wrap(ctx, text, max, font, measure) {
  const out = []
  String(text || '').split('\n').forEach((para) => {
    let line = ''
    const chars = Array.from(para)
    for (let i = 0; i < chars.length; i++) {
      const next = line + chars[i]
      // 句号、逗号这些不放在一行的开头：挤进上一行（多出一点点没关系）
      if (measure(next, font) <= max || !line || NO_HEAD.indexOf(chars[i]) >= 0) { line = next; continue }
      // 英文单词别从中间断：往回找空格
      const sp = line.lastIndexOf(' ')
      if (/[A-Za-z0-9]/.test(chars[i]) && sp > line.length * 0.5) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + chars[i] } else { out.push(line); line = chars[i] }
    }
    out.push(line)
  })
  return out
}

// data = { me, words: [词], notes: [{ t, by, eye }], cards: [{ rk, q, mine }], title, when, host, people, she }
export function drawKeep(ctx, data, W = 750, draw = true) {
  const pad = 72, inner = W - pad * 2
  const cache = {}
  const measure = (t, font) => {
    const k = font + '|' + t
    if (cache[k] === undefined) { ctx.font = font; cache[k] = ctx.measureText(t).width }
    return cache[k]
  }
  const ops = []
  let y = 0
  const text = (t, size, opt = {}) => {
    const font = (opt.w || 'normal') + ' ' + size + 'px ' + (opt.serif ? SERIF : SANS)
    const lh = Math.round(size * (opt.lh || 1.6))
    const lines = wrap(ctx, t, opt.max || inner, font, measure)
    lines.forEach((l) => { ops.push({ k: 't', t: l, x: W / 2, y: y + lh / 2, font, color: opt.color || INK, align: 'center', ls: opt.ls || 0 }); y += lh })
  }
  const gap = (h) => { y += h }
  const rule = (w = 44) => { ops.push({ k: 'l', x1: W / 2 - w / 2, x2: W / 2 + w / 2, y, color: FAINT }); }

  gap(96)
  text(data.me || '', 36, { lh: 1.4 })
  gap(6)
  text('今晚，' + (data.she ? '她' : 'TA') + '们眼里的你', 22, { color: SOFT, ls: 6 })
  if (data.words && data.words.length) { gap(36); text(data.words.join('  ·  '), 46, { serif: true, lh: 1.5, ls: 6 }) }
  ;(data.notes || []).forEach((g) => {
    gap(48); rule(); gap(44)
    text(g.t, 30, { lh: 1.8, max: inner - 40 })
    gap(10)
    text('— ' + g.by, 24, { color: SOFT })
    if (g.eye) text('今晚一直在悄悄留意你', 20, { color: ACC, ls: 4 })
  })
  if (!(data.notes || []).length) { gap(48); rule(); gap(44); text('写给你的话还在路上。', 28, { color: SOFT }) }

  // 这一局抽到的卡：按幕分开，我答过的写在下面
  const cards = data.cards || []
  if (cards.length) {
    gap(60); rule(); gap(44)
    text('今晚的卡', 22, { color: SOFT, ls: 8 })
    let last = ''
    cards.forEach((c) => {
      if (c.rk !== last) { last = c.rk; gap(30); text(ACT[c.rk] || '', 20, { color: ACC, ls: 4 }) }
      gap(14)
      text(c.q, 26, { lh: 1.65, max: inner - 20 })
      if (c.mine) { gap(2); text(c.mine, 24, { color: SOFT, lh: 1.6, max: inner - 60 }) }
    })
  }

  gap(60); rule(); gap(48)
  text('Afterglow', 54, { serif: true, color: ACC, lh: 1.2 })
  gap(14)
  text([data.title, data.when].filter(Boolean).join(' · '), 22, { color: SOFT, ls: 2 })
  const who = [data.host ? '主理人 ' + data.host : '', data.people ? data.people + ' 个人' : ''].filter(Boolean).join(' · ')
  if (who) text(who, 22, { color: SOFT, ls: 2 })
  gap(20)
  text('W R M T H S', 19, { color: FAINT, ls: 4 })
  gap(80)
  const H = Math.round(y)
  if (!draw) return H

  // 纸
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, PAPER_TOP); g.addColorStop(1, PAPER_BOT)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = LINE
  ctx.lineWidth = 1
  ctx.strokeRect(20.5, 20.5, W - 41, H - 41)
  ctx.textBaseline = 'middle'
  ops.forEach((o) => {
    if (o.k === 'l') { ctx.strokeStyle = o.color; ctx.beginPath(); ctx.moveTo(o.x1, o.y + 0.5); ctx.lineTo(o.x2, o.y + 0.5); ctx.stroke(); return }
    ctx.font = o.font
    ctx.fillStyle = o.color
    ctx.textAlign = o.align
    if ('letterSpacing' in ctx) ctx.letterSpacing = (o.ls || 0) + 'px'
    ctx.fillText(o.t, o.x, o.y)
  })
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  return H
}

// 小程序：在页面上一个 <canvas type="2d" id="…"> 里画好，导出临时文件，再存进相册。返回 { ok, path, code }
export function saveKeep(page, id, data) {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    let q = null
    try { q = uni.createSelectorQuery().in(page) } catch (e) { return resolve({ ok: false, code: 'canvas' }) }
    q.select('#' + id).fields({ node: true, size: true }).exec((res) => {
      const canvas = res && res[0] && res[0].node
      if (!canvas || !canvas.getContext) return resolve({ ok: false, code: 'canvas' })
      const W = 750, dpr = 2
      const ctx = canvas.getContext('2d')
      const H = drawKeep(ctx, data, W, false)
      canvas.width = W * dpr; canvas.height = H * dpr // 设了大小，画布上的设置都清掉了，下面重新 scale
      ctx.scale(dpr, dpr)
      drawKeep(ctx, data, W)
      wx.canvasToTempFilePath({
        canvas, fileType: 'jpg', quality: 0.92,
        success: (r) => {
          wx.saveImageToPhotosAlbum({
            filePath: r.tempFilePath,
            success: () => resolve({ ok: true, path: r.tempFilePath }),
            fail: (e) => resolve({ ok: false, code: /auth|deny/i.test(String(e && e.errMsg)) ? 'auth' : 'save', path: r.tempFilePath }),
          })
        },
        fail: () => resolve({ ok: false, code: 'canvas' }),
      })
    })
    // #endif
    // #ifdef H5
    try {
      const W = 750, dpr = 2
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const H = drawKeep(ctx, data, W, false)
      canvas.width = W * dpr; canvas.height = H * dpr
      ctx.scale(dpr, dpr)
      drawKeep(ctx, data, W)
      const url = canvas.toDataURL('image/jpeg', 0.92)
      if (typeof window !== 'undefined') window.__wmKeepImg = url
      const a = document.createElement('a'); a.href = url; a.download = 'WRMTHS-留念.jpg'; a.click()
      resolve({ ok: true, path: url })
    } catch (e) { resolve({ ok: false, code: 'canvas' }) }
    // #endif
  })
}
