// 分享卡片自带内容。
// 还没有服务器的阶段，空间和活动的资料没法从云上取，所以让它们跟着微信卡片的路径走：
// 把要给对方看的几样东西压成一小段字母数字，放在路径的 d 参数里；对方点开卡片，小程序再把它还原。
// 以后接上云开发，路径里只需要放一个空间 id，这个文件就可以退休。
import { TYPE_KEYS } from './templates'

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function toBytes(str) {
  const out = []
  for (const ch of str) {
    const c = ch.codePointAt(0)
    if (c < 0x80) out.push(c)
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63))
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }
  return out
}
function fromBytes(b) {
  let out = ''
  for (let i = 0; i < b.length;) {
    const c = b[i++]
    let cp
    if (c < 0x80) cp = c
    else if (c < 0xe0) cp = ((c & 31) << 6) | (b[i++] & 63)
    else if (c < 0xf0) { cp = ((c & 15) << 12) | ((b[i] & 63) << 6) | (b[i + 1] & 63); i += 2 }
    else { cp = ((c & 7) << 18) | ((b[i] & 63) << 12) | ((b[i + 1] & 63) << 6) | (b[i + 2] & 63); i += 3 }
    out += String.fromCodePoint(cp)
  }
  return out
}
function encode(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0)
    out += ABC[(n >> 18) & 63] + ABC[(n >> 12) & 63]
    if (i + 1 < bytes.length) out += ABC[(n >> 6) & 63]
    if (i + 2 < bytes.length) out += ABC[n & 63]
  }
  return out
}
function decode(str) {
  const out = []
  let buf = 0, bits = 0
  for (const ch of str) {
    const v = ABC.indexOf(ch)
    if (v < 0) throw new Error('bad char')
    buf = (buf << 6) | v; bits += 6
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255) }
  }
  return out
}

// 路径总长留在 1000 个字符以内（小程序码、URL Link 这些入口的上限是 1024）
const LIMIT = 960
const cut = (s, n) => { const a = Array.from(String(s || '')); return a.length > n ? a.slice(0, Math.max(0, n - 1)).join('') + (n > 0 ? '…' : '') : a.join('') }
const daysMask = (days) => (days || []).reduce((m, d) => m | (1 << d), 0)
const maskDays = (m) => [0, 1, 2, 3, 4, 5, 6].filter((d) => m & (1 << d))
const evFlags = (e) => (e.membersOnly ? 1 : 0) | (e.allowPlusOne ? 2 : 0)

// card = { sid, type, openDays, space: { name, district, address, hours, intro, x, y }, event?, more?, inviter?, reg?: { name, plusOne, code, gid } }
export function packCard(card) {
  const sp = card.space
  const build = (introN, descN, withMore, withAddr, withSuit = true) => {
    const S = [card.sid, TYPE_KEYS.indexOf(card.type), sp.name || '', sp.district || '', withAddr ? sp.address || '' : '', sp.hours || '', cut(sp.intro, introN),
      Math.round(sp.x || 50), Math.round(sp.y || 50), daysMask(card.openDays)]
    const e = card.event
    // 第 10 位（0.24 起）：这场适合谁。旧版本读卡片时只看前 9 位，多出来的不管
    const E = e ? [e.id, e.title || '', e.date, e.time, e.place || '', Number(e.capacity) || 0, Number(e.price) || 0, evFlags(e), cut(e.desc, descN), withSuit ? e.suit || '' : ''] : 0
    const M = withMore && card.more && card.more.length
      ? card.more.slice(0, 2).map((x) => [x.id, x.title || '', x.date, x.time, x.place || '', Number(x.capacity) || 0, Number(x.price) || 0, evFlags(x)]) : 0
    const R = card.reg ? [card.reg.name || '', card.reg.plusOne ? 1 : 0, String(card.reg.code || ''), String(card.reg.gid || '')] : 0
    return encode(toBytes(JSON.stringify([1, S, E, card.inviter || '', R, M])))
  }
  // 太长就一步步收：先缩活动介绍，再缩空间介绍，再去掉「还有哪几场」和详细地址
  const tries = [[80, 120, true, true], [80, 60, true, true], [40, 60, true, true], [40, 30, false, true], [20, 0, false, true], [0, 0, false, false], [0, 0, false, false, false]]
  let out = ''
  for (const t of tries) { out = build(...t); if (out.length <= LIMIT) break }
  return out
}

export function unpackCard(d) {
  try {
    const a = JSON.parse(fromBytes(decode(String(d || '').trim())))
    if (!Array.isArray(a) || a[0] !== 1 || !Array.isArray(a[1])) return null
    const [, S, E, inviter, R, M] = a
    const type = TYPE_KEYS[S[1]]
    if (!S[0] || !type) return null
    const ev = (x, full) => {
      const o = { id: String(x[0]), title: String(x[1] || ''), date: String(x[2] || ''), time: String(x[3] || ''), place: String(x[4] || ''), capacity: Number(x[5]) || 0, price: Number(x[6]) || 0,
        membersOnly: !!(x[7] & 1), allowPlusOne: !!(x[7] & 2), desc: full ? String(x[8] || '') : '' }
      // 0.24 起的卡片多带「这场适合谁」；旧卡片没有这一位（undefined = 不知道，不去动手机上已有的）
      if (full && x.length > 9) o.suit = String(x[9] || '')
      return o
    }
    const okEv = (e) => /^\d{4}-\d\d-\d\d$/.test(e.date) && /^\d\d:\d\d$/.test(e.time) && e.title
    const event = Array.isArray(E) ? ev(E, true) : null
    return {
      sid: String(S[0]), type, openDays: maskDays(Number(S[9]) || 127),
      space: { name: String(S[2] || ''), district: String(S[3] || ''), address: String(S[4] || ''), hours: String(S[5] || ''), intro: String(S[6] || ''), x: Number(S[7]) || 50, y: Number(S[8]) || 50 },
      event: event && okEv(event) ? event : null,
      more: Array.isArray(M) ? M.map((x) => ev(x, false)).filter(okEv) : [],
      inviter: String(inviter || ''),
      reg: Array.isArray(R) && R[0] ? { name: String(R[0]), plusOne: !!R[1], code: String(R[2] || ''), gid: String(R[3] || '') } : null,
    }
  } catch (e) {
    return null
  }
}

export const cardPath = (card) => '/pages/open/index?d=' + packCard(card)
