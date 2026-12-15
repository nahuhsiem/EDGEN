// 上传微信小程序的开发版（在小程序后台把它选为体验版后，体验版会跟着之后的每次上传更新）。需要：
//   MP_APPID   小程序 AppID
//   MP_KEY     代码上传密钥文件路径（小程序后台 → 开发管理 → 开发设置 → 小程序代码上传）
// 用法：先 npm run build:mp-weixin，再
//   MP_APPID=wx... MP_KEY=./private.key VERSION=0.17.0 DESC="..." node scripts/upload-mp.cjs
// 只想在本地用微信的编译器试编译、不上传：加 DRY=1
const ci = require('miniprogram-ci')
const path = require('path')
const { MP_APPID, MP_KEY, VERSION = '0.1.0', DESC = '体验版', ROBOT = '1', DRY } = process.env
if (!MP_APPID || !MP_KEY) { console.error('缺少 MP_APPID 或 MP_KEY'); process.exit(1) }
const projectPath = path.join(__dirname, '../dist/build/mp-weixin')
if (require(path.join(projectPath, 'project.config.json')).appid !== MP_APPID) {
  console.error('dist/build/mp-weixin 里的 appid 和 MP_APPID 不一致：先把 AppID 写进 src/manifest.json 再重新编译')
  process.exit(1)
}
const project = new ci.Project({
  appid: MP_APPID, type: 'miniProgram', projectPath,
  privateKeyPath: MP_KEY, ignores: ['node_modules/**/*'],
})
const options = { project, version: VERSION, desc: DESC, robot: Number(ROBOT), setting: { es6: true, minify: true }, onProgressUpdate: () => {} }
// miniprogram-ci 做完以后进程不会自己退出，所以成功和失败都明确退出
const done = (label) => (r) => { console.log(label, JSON.stringify((r && (r.subPackageInfo || r.pluginInfo)) || '').slice(0, 400)); process.exit(0) }
const failed = (label) => (e) => { console.error(label, (e && (e.message || e)) || ''); process.exit(1) }
if (DRY) ci.getCompiledResult(options, path.join(__dirname, '../dist/build/mp-weixin-compiled.zip')).then(done('试编译通过'), failed('试编译失败'))
else ci.upload(options).then(done('上传成功'), failed('上传失败'))
