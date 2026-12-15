// 上传微信小程序（体验版）。需要：
//   MP_APPID   小程序 AppID
//   MP_KEY     代码上传密钥文件路径（小程序后台 → 开发管理 → 开发设置 → 小程序代码上传）
// 用法：MP_APPID=wx... MP_KEY=./private.key VERSION=0.13.0 DESC="..." node scripts/upload-mp.cjs
const ci = require('miniprogram-ci')
const path = require('path')
const { MP_APPID, MP_KEY, VERSION = '0.1.0', DESC = '体验版' } = process.env
if (!MP_APPID || !MP_KEY) { console.error('缺少 MP_APPID 或 MP_KEY'); process.exit(1) }
const project = new ci.Project({
  appid: MP_APPID, type: 'miniProgram',
  projectPath: path.join(__dirname, '../dist/build/mp-weixin'),
  privateKeyPath: MP_KEY, ignores: ['node_modules/**/*'],
})
ci.upload({ project, version: VERSION, desc: DESC, setting: { es6: true, minify: true }, onProgressUpdate: () => {} })
  .then((r) => console.log('上传成功', JSON.stringify(r.subPackageInfo || r)))
  .catch((e) => { console.error('上传失败', e.message || e); process.exit(1) })
