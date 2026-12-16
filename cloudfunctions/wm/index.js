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

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const db = cloud.database()
  // 真实环境自检：平时关着，只有部署时特意打开（环境变量 WM_SELFTEST=1）才能跑
  if (event && event.action === 'selftest') {
    if (process.env.WM_SELFTEST !== '1') return { ok: false, code: 'denied', msg: '' }
    return require('./selftest').run({ db, budget: 20000 }, core)
  }
  return core.handle(event || {}, { db, openid: OPENID || '', now: Date.now(), files })
}
