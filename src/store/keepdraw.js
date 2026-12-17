// 把一份月光标本画成一张图（「存为图片」用）：和 KeepCard 一样的排法，宽 1080 像素，高按字数算。
// 小程序用 <canvas type="2d"> 的节点，网页演示用一张看不见的 canvas，两边都是标准的 2D 画法。
// 字体用手机自带的宋体 / 黑体（和页面上的字不完全一样）；照片画不出来就画那天的月亮
import { moonOn } from './moon'

export const KW = 1080
const PAD = 84
const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "Noto Serif CJK SC", "Source Han Serif SC", serif'
const SANS = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif'
const C = { paper: '#ffffff', ink: '#4a3b3d', stone: '#777777', line: '#e3e3e3', wall: '#f5f5f5', moon: '#a85a64', lit: '#e6cf9c', dark: '#f1efea', rim: '#dcd8cf' }
const W = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

// 按宽度折行：中文一个字一个字地折，英文单词尽量不拆开
export function wrapText(ctx, text, max) {
  const out = []
  String(text || '').split('\n').forEach((para) => {
    const parts = para.match(/[A-Za-z0-9'’.,!?-]+|\s+|./gu) || []
    let cur = ''
    parts.forEach((p) => {
      const next = cur + p
      if (!cur || ctx.measureText(next).width <= max) { cur = next; return }
      if (/^\s+$/.test(p)) { out.push(cur); cur = ''; return }
      out.push(cur.replace(/\s+$/, ''))
      // 单独一个词就比一行还宽：按字母拆
      if (ctx.measureText(p).width > max) {
        cur = ''
        Array.from(p).forEach((ch) => { if (cur && ctx.measureText(cur + ch).width > max) { out.push(cur); cur = ch } else cur += ch })
      } else cur = p
    })
    out.push(cur.replace(/\s+$/, ''))
  })
  return out.filter((l, i, a) => l || (i > 0 && i < a.length - 1))
}

// 画月亮：和 moon.js 的 moonSvg 一样（亮的部分在右边是渐圆，在左边是渐缺）
export function drawMoon(ctx, cx, cy, r, m) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath()
  ctx.fillStyle = C.dark; ctx.fill()
  ctx.lineWidth = Math.max(1, r * 0.016); ctx.strokeStyle = C.rim; ctx.stroke()
  const f = m ? m.f : 0.5, name = m ? m.name : ''
  const near = (x) => Math.abs(x) < 0.012
  if (name === '新月' || (name !== '满月' && (near(f) || near(1 - f)))) return
  ctx.beginPath()
  if (name === '满月' || near(f - 0.5)) ctx.arc(cx, cy, r, 0, Math.PI * 2)
  else {
    const rx = Math.max(0.01, Math.abs(Math.cos(2 * Math.PI * f)) * r)
    const half = (acw) => {
      if (typeof ctx.ellipse === 'function') ctx.ellipse(cx, cy, rx, r, 0, Math.PI / 2, -Math.PI / 2, acw)
      else { ctx.save(); ctx.translate(cx, cy); ctx.scale(rx / r, 1); ctx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2, acw); ctx.restore() }
    }
    if (f < 0.5) { ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false); half(f < 0.25) }
    else { ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, true); half(f < 0.75) }
  }
  ctx.closePath(); ctx.fillStyle = C.lit; ctx.fill()
}

// 照片按「铺满、居中裁」画进一个方框
function cover(ctx, img, x, y, w, h) {
  const iw = img.width, ih = img.height
  if (!iw || !ih) return false
  const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h)
  return true
}

// 画一份标本。k = { title, space, date, time, line, note, name }；img = 已经加载好的照片（没有就 null）。
// dry = true 只量高度不画。回答这张图要多高
export function paintKeep(ctx, k, img, dry) {
  const inner = KW - PAD * 2
  let y = PAD
  const m = moonOn(k.date, Date.parse(`${k.date}T${k.time || '20:00'}:00+08:00`))
  const text = (s, x, yy, font, color, align) => { if (dry) return; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, yy) }
  if (!dry) { ctx.fillStyle = C.paper; ctx.fillRect(0, 0, KW, 100000) }
  // 照片（或者月亮）
  if (!dry) {
    ctx.fillStyle = C.wall; ctx.fillRect(PAD, y, inner, inner)
    let drawn = false
    if (img) { try { drawn = cover(ctx, img, PAD, y, inner, inner) } catch (e) { drawn = false } }
    if (!drawn) drawMoon(ctx, KW / 2, y + inner / 2, inner * 0.23, m)
  }
  y += inner + 76
  text('MOONLIGHT SPECIMEN · 月光标本', PAD, y, `600 24px ${SANS}`, C.moon)
  y += 30
  // 活动名
  ctx.font = `56px ${SERIF}`
  wrapText(ctx, k.title, inner).forEach((l) => { y += 76; text(l, PAD, y, `56px ${SERIF}`, C.ink) })
  // 给大家的那句
  if (k.line) {
    y += 28
    ctx.font = `40px ${SERIF}`
    wrapText(ctx, k.line, inner).forEach((l) => { y += 64; text(l, PAD, y, `40px ${SERIF}`, C.ink) })
  }
  // 写给这一位的话
  if (k.note) {
    y += 56
    const top = y
    text(k.noteLabel || '写给你的', PAD + 30, y, `24px ${SANS}`, C.stone)
    ctx.font = `34px ${SERIF}`
    wrapText(ctx, k.note, inner - 30).forEach((l) => { y += 56; text(l, PAD + 30, y, `34px ${SERIF}`, C.ink) })
    if (!dry) { ctx.fillStyle = C.moon; ctx.fillRect(PAD, top - 24, 3, y - top + 36) }
  }
  // 标签：那天、地点、月相、给谁
  y += 64
  if (!dry) { ctx.fillStyle = C.line; ctx.fillRect(PAD, y, inner, 2) }
  y += 8
  const rows = []
  if (/^\d{4}-\d\d-\d\d$/.test(String(k.date || ''))) rows.push(['那天', `${k.date.replace(/-/g, '.')} ${W[new Date(k.date + 'T00:00:00').getDay()]} ${k.time || ''}`.trim()])
  if (k.space) rows.push(['地点', k.space])
  if (m) rows.push(['月相', m.name, true])
  if (k.name) rows.push(['给', k.name])
  rows.forEach(([a, b, moonRow]) => {
    y += 62
    text(a, PAD, y, `26px ${SANS}`, C.stone)
    let x = PAD + 132
    if (moonRow && !dry) { drawMoon(ctx, x + 18, y - 11, 18, m); x += 54 }
    else if (moonRow) x += 54
    ctx.font = `32px ${SANS}`
    const v = wrapText(ctx, b, KW - PAD - x)[0] || ''
    text(v, x, y, `32px ${SANS}`, C.ink)
  })
  y += 72
  text('得月 WITH MOON', KW - PAD, y, `24px ${SANS}`, C.stone, 'right')
  y += PAD - 20
  return Math.ceil(y)
}
