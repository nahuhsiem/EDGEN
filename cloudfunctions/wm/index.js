// 云函数入口：微信告诉我们是谁在调用（openid），其余的都交给 core.js。
const cloud = require('wx-server-sdk')
const core = require('./core')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// 删云存储里的文件（删空间、删活动时，它们的封面照片一起删掉）。微信一次最多删 50 个
const files = {
  remove: async (list) => {
    for (let i = 0; i < list.length; i += 50) await cloud.deleteFile({ fileList: list.slice(i, i + 50) })
  },
}

// 小组里发的字（帖子、评论）先过微信的内容安全检测：云调用 security.msgSecCheck，权限写在 config.json。
// 三秒没有回答、或者调不了（比如权限还没生效），都当没问题，不耽误发帖；只有微信明确说 risky 才拦下（见 core.js 的 checkText）
const check = (openid, content, scene) => Promise.race([
  cloud.openapi.security.msgSecCheck({ openid, scene: scene || 3, version: 2, content: String(content).slice(0, 2500) })
    .then((r) => (r && r.result && r.result.suggest) || 'pass'),
  new Promise((resolve) => setTimeout(() => resolve('timeout'), 3000)),
]).catch(() => 'error')

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const db = cloud.database()
  // 真实环境自检：平时关着，只有部署时特意打开（环境变量 WM_SELFTEST=1）才能跑
  if (event && event.action === 'selftest') {
    if (process.env.WM_SELFTEST !== '1') return { ok: false, code: 'denied', msg: '' }
    return require('./selftest').run({ db, budget: 30000 }, core)
  }
  return core.handle(event || {}, { db, openid: OPENID || '', now: Date.now(), files, check })
}
