// 云端的入口：小程序里所有跟云有关的事都从这里发出去，而且只调一个云函数 wm（见 cloudfunctions/wm）。
// 网页演示里、或者没填环境 ID 的时候，cloudOn() 是 false：整套云同步都不动，得月照旧只用本机的数据和分享卡片。
import { CLOUD_ENV } from './cloud-config'

let ready = null // null = 还没试过；true / false = 能不能用
export function cloudOn() {
  if (ready !== null) return ready
  ready = false
  // #ifdef MP-WEIXIN
  try {
    if (CLOUD_ENV && typeof wx !== 'undefined' && wx.cloud) {
      wx.cloud.init({ env: CLOUD_ENV, traceUser: true })
      ready = true
    }
  } catch (e) { ready = false }
  // #endif
  return ready
}

// 调一次云函数。永远不抛错：
// 成功就是云函数自己的回答 { ok: true, ... } 或 { ok: false, code, msg }；
// 发不出去、超时、回答不像样，一律是 { ok: false, code: 'net' }，由调用的地方决定等会儿再试。
//
// 同一台手机的调用一个接一个地发，上一个有了回答才发下一个。
// 这样「先问的先答」：不会出现一份早先取的名单，晚到一步，把刚刚写成功的一行又盖掉。
let chain = Promise.resolve()
export function call(action, data, ms = 12000) {
  // #ifdef H5
  // 网页里没有云。截多人房间的图时，测试在页面上放一个 __wmCall，把房间的请求交给一朵假云（只认 room 开头的；0.32 起还有主理人和总后台的）
  if (typeof window !== 'undefined' && window.__wmCall && /^(room|host|wish|admin|boss|fee)/.test(action)) {
    const p = chain.then(() => Promise.resolve(window.__wmCall(action, JSON.parse(JSON.stringify(data || {})))).catch(() => ({ ok: false, code: 'net', msg: '' })))
    chain = p
    return p
  }
  // #endif
  if (!cloudOn()) return Promise.resolve({ ok: false, code: 'off', msg: '' })
  const run = () => new Promise((resolve) => {
    let done = false
    let timer = null
    const end = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r) }
    timer = setTimeout(() => end({ ok: false, code: 'net', msg: 'timeout' }), ms)
    // #ifdef MP-WEIXIN
    try {
      wx.cloud.callFunction({
        // 只发纯数据（页面上的数据带着响应式的壳，先脱掉）
        name: 'wm', data: JSON.parse(JSON.stringify({ ...(data || {}), action })), config: { env: CLOUD_ENV },
        success: (res) => { const r = res && res.result; end(r && typeof r === 'object' && typeof r.ok === 'boolean' ? r : { ok: false, code: 'net', msg: 'empty' }) },
        fail: (e) => end({ ok: false, code: 'net', msg: String((e && e.errMsg) || '').slice(0, 160) }),
      })
    } catch (e) { end({ ok: false, code: 'net', msg: String((e && e.message) || e).slice(0, 160) }) }
    // #endif
  })
  const p = chain.then(run)
  chain = p
  return p
}

// ---------- 照片：云存储 ----------
// 是不是这台手机上的文件（选照片时存下来的那种）。云上的（cloud://）、生成的插画（data:）、网址都不算
export const isLocalFile = (c) => typeof c === 'string' && c !== '' && !/^(cloud|data|https):/i.test(c)
export const isCloudFile = (c) => typeof c === 'string' && /^cloud:\/\//.test(c)

// 把手机上的一张照片传到云存储。永远不抛错：
// 成功 → { ok: true, fileID: 'cloud://…' }；照片文件在手机上已经没有了 → code 'nofile'；别的一律 code 'net'（调用的地方再看是不是真的没网）
export function upload(filePath, cloudPath, ms = 60000) {
  // #ifdef H5
  if (typeof window !== 'undefined' && window.__wmUpload && /^(faces|qrs)\//.test(cloudPath)) return Promise.resolve(window.__wmUpload(filePath, cloudPath)).catch(() => ({ ok: false, code: 'net' }))
  // #endif
  if (!cloudOn()) return Promise.resolve({ ok: false, code: 'off', msg: '' })
  return new Promise((resolve) => {
    let done = false
    let timer = null
    const end = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r) }
    timer = setTimeout(() => end({ ok: false, code: 'net', msg: 'timeout' }), ms)
    // #ifdef MP-WEIXIN
    try {
      wx.cloud.uploadFile({
        cloudPath, filePath, config: { env: CLOUD_ENV },
        success: (r) => end(r && isCloudFile(r.fileID) ? { ok: true, fileID: r.fileID } : { ok: false, code: 'net', msg: 'no fileID' }),
        fail: (e) => {
          const msg = String((e && e.errMsg) || '').slice(0, 160)
          end({ ok: false, code: /not ?exist|no such file|ENOENT|not found|不存在/i.test(msg) ? 'nofile' : 'net', msg })
        },
      })
    } catch (e) { end({ ok: false, code: 'net', msg: String((e && e.message) || e).slice(0, 160) }) }
    // #endif
  })
}

// 把云上的一张照片下载到手机上（画「存为图片」时用）。永远不抛错：{ ok: true, path } 或 { ok: false }
export function download(fileID, ms = 30000) {
  if (!cloudOn() || !isCloudFile(fileID)) return Promise.resolve({ ok: false })
  return new Promise((resolve) => {
    let done = false
    let timer = null
    const end = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r) }
    timer = setTimeout(() => end({ ok: false }), ms)
    // #ifdef MP-WEIXIN
    try {
      wx.cloud.downloadFile({
        fileID, config: { env: CLOUD_ENV },
        success: (r) => end(r && r.tempFilePath ? { ok: true, path: r.tempFilePath } : { ok: false }),
        fail: () => end({ ok: false }),
      })
    } catch (e) { end({ ok: false }) }
    // #endif
  })
}

// 手机上存下来的一张照片已经传到云上、用不着了：删掉，给后面的照片腾地方（微信给每个小程序存文件的地方只有 10 MB）
export function dropLocal(filePath) {
  if (!isLocalFile(filePath)) return
  // #ifdef MP-WEIXIN
  try { uni.removeSavedFile({ filePath, fail: () => {} }) } catch (e) {}
  // #endif
}

// 手机现在连着网吗（拿不准就当连着）
export function online() {
  return new Promise((resolve) => {
    try { uni.getNetworkType({ success: (r) => resolve(!r || r.networkType !== 'none'), fail: () => resolve(true) }) } catch (e) { resolve(true) }
  })
}

// 分享卡片的封面图：微信要的是手机上的文件或者网址，云上的照片（cloud://）先下载一份到手机上。
// warm 在页面打开时先下好；shareImage 分享那一刻直接拿（还没下好就不带图，微信会截当前页面）
const shareCache = {}
export function warm(c) {
  if (!isCloudFile(c) || shareCache[c] || !cloudOn()) return
  shareCache[c] = 'pending'
  // #ifdef MP-WEIXIN
  try {
    wx.cloud.downloadFile({
      fileID: c, config: { env: CLOUD_ENV },
      success: (r) => { if (r && r.tempFilePath) shareCache[c] = r.tempFilePath; else delete shareCache[c] },
      fail: () => { delete shareCache[c] },
    })
  } catch (e) { delete shareCache[c] }
  // #endif
}
export function shareImage(c) {
  if (!c || /^data:/.test(c)) return ''
  if (isCloudFile(c)) { const p = shareCache[c]; return p && p !== 'pending' ? p : '' }
  return c
}
