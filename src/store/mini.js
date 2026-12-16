// 店家自己的小程序：主理人在「空间资料」里贴上它某一页的链接，朋友在空间主页上点一下就过去。
// 微信的规矩：必须是人点了才能跳，跳之前微信会弹窗问一次；不能自动跳，也不能把得月的页面换成别家的。
// 链接来自那个小程序右上角「…」里的「复制链接」（#小程序://…）；没有这一项的，填 AppID 和页面路径，中间空一格。
// 云函数 core.js 的 cleanMini 按同样的规矩收拾，两边要一致。

const LINK = '#小程序://'
export const MINI_LABEL = '打开我们的小程序'
export const MINI_LABELS = ['去小程序预约', '去小程序点单']
const APPID = /^wx[0-9a-f]{16}$/
const PATH = /^[\w\-./?=&%~+,;:@]*$/

// 主理人贴进来的一段字 → { ok, link, appId, path }；空的算 ok（就是不放）
export function parseMini(text) {
  const t = String(text || '').trim()
  if (!t) return { ok: true, empty: true, link: '', appId: '', path: '' }
  // 「复制链接」拿到的就是 #小程序://名字/…/编号；前后多粘了字也认得出（只取这一行）
  const at = t.indexOf(LINK)
  if (at >= 0) {
    const link = t.slice(at).split(/[\r\n]/)[0].trim()
    if (link.length > LINK.length && link.length <= 200) return { ok: true, link, appId: '', path: '' }
    return { ok: false }
  }
  const m = t.match(/(^|[^0-9a-zA-Z])([wW][xX][0-9a-fA-F]{16})(?![0-9a-zA-Z])/)
  if (!m) return { ok: false }
  const appId = m[2].toLowerCase()
  const path = t.slice(m.index + m[0].length).trim().replace(/^[,，:：]\s*/, '').replace(/^\/+/, '')
  if (!APPID.test(appId) || path.length > 200 || !PATH.test(path)) return { ok: false }
  return { ok: true, link: '', appId, path }
}

// 存着的那份收拾一下：不像样的当没有
export function miniOf(m) {
  if (!m || typeof m !== 'object') return null
  const label = String(m.label || '').trim().slice(0, 10)
  if (typeof m.link === 'string' && m.link.startsWith(LINK) && m.link.length > LINK.length && m.link.length <= 200 && !/[\r\n]/.test(m.link)) return { link: m.link, appId: '', path: '', label }
  const path = String(m.path || '')
  if (APPID.test(String(m.appId || '')) && path.length <= 200 && PATH.test(path)) return { link: '', appId: m.appId, path, label }
  return null
}
// 编辑页上显示的那一段字（和贴进来时一样的样子）
export const miniText = (m) => (!m ? '' : m.link || (m.appId + (m.path ? ' ' + m.path : '')))
export const miniLabel = (m) => (m && m.label) || MINI_LABEL

// 打开店家的小程序。网页演示里没有小程序，只说一声会发生什么
export function openMini(m, name) {
  m = miniOf(m)
  if (!m) return
  // #ifdef MP-WEIXIN
  const o = m.link ? { shortLink: m.link } : { appId: m.appId, path: m.path }
  wx.navigateToMiniProgram({
    ...o,
    fail: (e) => {
      // 微信弹窗里点了「取消」：什么都不用说
      if (/cancel/i.test(String((e && e.errMsg) || ''))) return
      uni.showToast({ title: '没能打开这个小程序', icon: 'none' })
    },
  })
  // #endif
  // #ifndef MP-WEIXIN
  uni.showModal({ title: '在微信里会打开', content: `「${name || '这家店'}」自己的小程序。网页演示里打不开小程序。`, showCancel: false, confirmText: '知道了' })
  // #endif
}
