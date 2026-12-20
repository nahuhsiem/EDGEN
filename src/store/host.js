// 主理人、想来下一局、总后台（0.32）：手机这一头。规矩都在云上（cloudfunctions/wm/host.js）。
// 这里只是把几种请求包一下，再加几个给页面用的小工具（日期、状态的说法）。
import { call, upload } from './cloud'

export const NAME_LEN = 12
export const CITY_LEN = 12
export const SPACE_LEN = 24
export const HOW_LEN = 120
export const WISH_LEN = 60

export const hostMe = () => call('hostMe', {})
export const hostApply = (d) => call('hostApply', d)
export const wishNew = (id, t) => call('wishNew', { id, t: t || '' })
export const wishSet = (id, ok) => call('wishSet', { id, ok: !!ok })
export const bossClaim = (key) => call('bossClaim', { key })
export const adminHome = () => call('adminHome', { limit: 300 }, 20000)
export const adminRoom = (id) => call('adminRoom', { id }, 20000)
export const adminStats = () => call('adminStats', {}, 20000)
export const adminExport = () => call('adminExport', {}, 30000)
export const hostSet = (pid, st, pay) => call('hostSet', pay === 0 || pay === 1 ? { pid, st, pay } : { pid, st })
export const roomPass = (id, ok) => call('roomPass', { id, ok: ok ? 1 : 0 })
export const feeSet = (t) => call('feeSet', { t: t || '' })

const fid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
const extOf = (p) => (/\.png(\?|$)/i.test(String(p)) ? 'png' : 'jpg')
// 主理人的微信二维码：传到 qrs/（和房间里「想加她」用的是同一个地方）。不压缩，压了怕扫不出来
export async function upQr(path) {
  if (!path) return { ok: false, code: 'bad' }
  return upload(path, 'qrs/' + fid() + '.' + extOf(path))
}

// 字数：中文算一个，英文字母、数字、空格算半个（和 0.31 的输入框一样宽松）
export const widthOf = (t) => Array.from(String(t || '')).reduce((n, ch) => n + (/[\u0000-\u024f]/.test(ch) ? 0.5 : 1), 0)

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const pad = (n) => String(n).padStart(2, '0')
// 北京时间：18 · XII · 2026　20:30（不管手机设在哪个时区，局都是在中国开的）
export function when(ms, withTime = true) {
  if (!ms) return ''
  const d = new Date(Number(ms) + 8 * 3600000)
  const day = d.getUTCDate() + ' · ' + ROMAN[d.getUTCMonth()] + ' · ' + d.getUTCFullYear()
  return withTime ? day + '　' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) : day
}
export const mins = (a, b) => (a && b && b > a ? Math.round((b - a) / 60000) : 0)

export const APP_ST = { wait: '等审核', ok: '主理人', no: '先不', off: '停用' }
export const WISH_ST = { wait: '等回音', ok: '已同意', no: '先不' }
export const RK_NAME = { n: '初见', h: '熟络', f: '交心' }
// 云上的卡种 → 中文（0.31 的 ask / hue 在线上用 me / line 传）
export const KIND_NAME = { guess: '猜猜她', me: '说说我', all: '大家来', dare: '一起做', heart: '交心话', gift: '送给她', ask: '问一桌', write: '匿名写', metoo: '我也是', word: '一个词', atlas: '地图', only: '只有我', pact: '约定', line: '光谱', vote: '第一印象', nod: '点名', truths: '两真一愿', duet: '两两' }
export const kindName = (k) => KIND_NAME[k] || k

// 失败的说法
export function failText(r) {
  const c = (r && r.code) || 'net'
  return ({ net: '网络不太好，再试一次', off: '要在微信里打开', denied: '没有权限', text: '有字没通过检测，换个说法', bad: '有一项没填好', none: '找不到了', noqr: '先在主理人资料里放上你的微信二维码', own: '这是你自己主持的局', full: '已经满了', nohost: '要先成为主理人', pass: '这一局要等总主理人点通过' })[c] || '没成功，再试一次'
}
