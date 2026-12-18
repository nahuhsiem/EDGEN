// 把 cloudfunctions/ 下的云函数部署到微信云开发环境，不需要打开微信开发者工具。需要：
//   MP_APPID   小程序 AppID
//   MP_KEY     代码上传密钥文件路径（和上传小程序用的是同一个）
//   WM_ENV     云开发环境 ID（云开发控制台左上角，形如 withmoon-xxxxxxxx）
// 用法：
//   MP_APPID=wx... MP_KEY=./private.key WM_ENV=withmoon-xxxx node scripts/deploy-cloud.cjs          部署 wm
//   … CHECK=1 node scripts/deploy-cloud.cjs                                                        只看环境和函数状态，不改动
//   … SELFTEST=1 node scripts/deploy-cloud.cjs                                                     部署并打开「真实环境自检」（见 cloudfunctions/wm/selftest.js）
// 可选：FN=函数名（默认 wm） RUNTIME=Nodejs16.13 TIMEOUT=10 MEMORY=256
// 自检要在云开发控制台里跑（云函数 → wm → 云端测试，参数 {"action":"selftest"}）：微信给这把上传密钥的权限只够部署，不能调用函数、看日志或读数据库。
// 跑完记得不带 SELFTEST 再部署一次，把自检关上。
//
// miniprogram-ci 自带的 ci.cloud.uploadFunction 会把新函数建成 Nodejs8.9、超时 3 秒，而且把 CreateFunction / UpdateFunctionCode
// 直接发到 scf.tencentcloudapi.com。这里用它内部同一套接口，但运行环境和超时自己定，并且默认全部经微信的代理（servicewechat.com）发出，
// 这样只放行了 servicewechat.com 的机器也能部署。VIA=direct 时改回 miniprogram-ci 原来的走法。
const path = require('path')
const fs = require('fs')
const ci = require('miniprogram-ci')
const base = path.dirname(require.resolve('miniprogram-ci/package.json'))
const cloudAPI = require(path.join(base, 'dist/common/cloud-api'))
const cloudapi = require(path.join(base, 'dist/ci/cloud/cloudapi'))
const { zipFile, zipToBuffer } = require(path.join(base, 'dist/ci/cloud/utils'))
const { request } = require(path.join(base, 'dist/utils/request'))
const { getSignature } = require(path.join(base, 'dist/utils/sign'))
const urlConfig = require(path.join(base, 'dist/config/url.config'))

const { MP_APPID, MP_KEY, WM_ENV, FN = 'wm', RUNTIME = 'Nodejs16.13', MEMORY = '256', VIA = 'agent', CHECK, SELFTEST } = process.env
const TIMEOUT = process.env.TIMEOUT || (SELFTEST ? '40' : '10')
// 关自检时写成 0，而不是把这个变量拿掉：传一个空的变量表，云上会原样保留旧的 WM_SELFTEST=1（2026-12-16 实测）
const VARS = [{ key: 'WM_SELFTEST', value: SELFTEST ? '1' : '0' }]
// 0.32：总主理人认领用的口令（BOSS_KEY=…，至少 8 位）。只在认领以前需要；口令不进仓库
if (process.env.BOSS_KEY) VARS.push({ key: 'WM_BOSS_KEY', value: process.env.BOSS_KEY })
if (!MP_APPID || !MP_KEY) { console.error('缺少 MP_APPID 或 MP_KEY'); process.exit(1) }
const fnPath = path.join(__dirname, '../cloudfunctions', FN)
const projectPath = path.join(__dirname, '../dist/build/mp-weixin')
if (!fs.existsSync(path.join(projectPath, 'project.config.json'))) { console.error('先 npm run build:mp-weixin（这里只用它来确认 AppID）'); process.exit(1) }

const project = new ci.Project({ appid: MP_APPID, type: 'miniProgram', projectPath, privateKeyPath: MP_KEY, ignores: ['node_modules/**/*'] })

function viaAgent(e) {
  return (async () => {
    const signature = await getSignature(project.privateKey, project.appid)
    const extAppid = await project.getExtAppid()
    const { resp, body } = await request({
      url: urlConfig.cloudAPIAgentURL, method: 'post',
      body: JSON.stringify({ appid: project.appid, extAppid: extAppid || undefined, signature, agentReq: Object.assign({ postdata: e.postdata, test: false }, e.identity) }),
      headers: Object.assign({}, e.headers, { 'content-type': 'application/json' }),
    })
    if (resp && resp.statusCode === 413) throw new Error('Body too large')
    if (!body) throw new Error('Empty body')
    const j = typeof body === 'string' ? JSON.parse(body) : body
    if (j.errCode) throw new Error(j.errCode + ' ' + j.errMsg)
    const d = j.data
    if (!d || !d.base_resp || String(d.base_resp.ret) !== '0') throw new Error('Base resp abnormal, ' + JSON.stringify(d && d.base_resp))
    return d.content
  })()
}
const topts = { request: VIA === 'direct' ? cloudapi.boundTransactRequest(project) : viaAgent, transactType: cloudAPI.TransactType.IDE }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const say = (...a) => console.log(...a)

async function info(env) {
  try { return await cloudAPI.scfGetFunctionInfo({ namespace: env, region: '', functionName: FN, codeSecret: undefined }, topts) }
  catch (e) { if (e && e.code === 'ResourceNotFound.Function') return null; throw e }
}
async function settle(env, label) {
  const t0 = Date.now(); let last = ''
  for (;;) {
    const f = await info(env)
    const s = f ? f.status : 'missing'
    if (s !== last) { say('  ' + label + '：' + s + (f && f.statusDesc ? '（' + f.statusDesc + '）' : '')); last = s }
    if (s === 'Active') return f
    if (s === 'CreateFailed' || s === 'UpdateFailed' || s === 'missing') throw new Error(label + '失败：' + s + ' ' + ((f && f.statusDesc) || ''))
    if (Date.now() - t0 > 10 * 60 * 1000) throw new Error('等了 10 分钟还没有部署完')
    await sleep(2500)
  }
}

;(async () => {
  cloudapi.initCloudAPI(MP_APPID)
  const { envList } = await cloudAPI.tcbGetEnvironments({}, topts)
  if (CHECK || !WM_ENV) say('环境：', JSON.stringify((envList || []).map((e) => ({ envId: e.envId, alias: e.alias, status: e.status, packageName: e.packageName, region: e.functions && e.functions[0] && e.functions[0].region }))))
  if (!WM_ENV) { console.error('缺少 WM_ENV（上面列出了这个小程序名下的环境）'); process.exit(1) }
  const env = (envList || []).find((e) => e.envId === WM_ENV)
  if (!env) throw new Error('这个小程序名下没有环境 ' + WM_ENV)
  const region = env.functions[0].region
  let logset, topic
  try { logset = env.logServices[0].logsetId; topic = env.logServices[0].topicId } catch (e) { /* 没有日志服务也可以部署 */ }

  let f = await info(WM_ENV)
  const varsOf = (x) => ((x && x.environment && x.environment.variables) || []).map((v) => v.key + '=' + v.value).sort().join(',')
  if (CHECK) { say('函数 ' + FN + '：', f ? JSON.stringify({ status: f.status, runtime: f.runtime, timeout: f.timeout, memorySize: f.memorySize, installDependency: f.installDependency, vars: varsOf(f) }) : '还没有'); process.exit(0) }
  if (!fs.existsSync(path.join(fnPath, 'index.js'))) throw new Error('找不到 ' + fnPath + '/index.js')

  const zip = zipFile(fnPath, { ignore: ['node_modules'] })
  const buf = await zipToBuffer(zip)
  say('打包 ' + FN + '：' + Object.keys(zip.files).length + ' 个文件，' + buf.byteLength + ' 字节')
  if (f && f.status !== 'Active') f = await settle(WM_ENV, '等上一次部署')
  if (!f) {
    say('新建函数（' + RUNTIME + '，超时 ' + TIMEOUT + ' 秒）')
    await cloudAPI.scfCreateFunction({
      functionName: FN, code: { zipFile: buf.toString('base64') }, handler: 'index.main', description: '', memorySize: Number(MEMORY), timeout: Number(TIMEOUT),
      environment: { variables: VARS }, role: 'TCB_QcsRole', runtime: RUNTIME, namespace: WM_ENV, region, stamp: 'MINI_QCBASE', installDependency: true,
      codeSecret: undefined, clsLogsetId: logset, clsTopicId: topic,
    }, topts)
    f = await settle(WM_ENV, '新建')
  } else {
    const wantVars = VARS.map((v) => v.key + '=' + v.value).sort().join(',')
    if (f.installDependency !== 'TRUE' || Number(f.timeout) !== Number(TIMEOUT) || varsOf(f) !== wantVars) {
      say('更新函数设置（超时 ' + TIMEOUT + ' 秒，云端安装依赖，自检' + (SELFTEST ? '打开' : '关闭') + '）')
      await cloudAPI.scfUpdateFunctionInfo({ namespace: WM_ENV, region, functionName: FN, timeout: Number(TIMEOUT), installDependency: true, environment: { variables: VARS }, clsLogsetId: logset, clsTopicId: topic }, topts)
      await settle(WM_ENV, '设置')
    }
    say('更新代码')
    await cloudAPI.scfUpdateFunction({ functionName: FN, namespace: WM_ENV, region, handler: 'index.main', installDependency: true, fileData: buf.toString('base64'), codeSecret: undefined }, topts)
    f = await settle(WM_ENV, '更新')
  }
  say('部署完成：', JSON.stringify({ env: WM_ENV, fn: FN, runtime: f.runtime, timeout: f.timeout, memorySize: f.memorySize, vars: varsOf(f) }))
  if (SELFTEST) say('自检已打开。跑完后不带 SELFTEST 再部署一次。')
  process.exit(0)
})().catch((e) => { console.error('失败：', (e && (e.code ? e.code + ' ' : '') + (e.message || e)) || ''); process.exit(1) })
