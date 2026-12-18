// 这台手机上翻到过的卡（最近的两百多张）：下一局先出没见过的，常组局的人不会老是看到同一批。
// 只存在这台手机上，不发到云上。这个文件不引用别的文件。
const KEY = 'wrmths-seen'
const MAX = 240
let ids = null, set = null
function load() {
  if (ids) return ids
  ids = []
  try {
    const raw = uni.getStorageSync(KEY)
    const a = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null
    if (Array.isArray(a)) ids = a.filter((x) => typeof x === 'string' && /^[nhf][a-z]{2}\d{2,3}$/.test(x)).slice(-MAX)
  } catch (e) {}
  return ids
}
export function seenSet() {
  if (!set) set = new Set(load())
  return set
}
export function markSeen(id) {
  if (typeof id !== 'string' || !/^[nhf][a-z]{2}\d{2,3}$/.test(id)) return
  const a = load()
  if (a[a.length - 1] === id) return
  const i = a.indexOf(id)
  if (i >= 0) a.splice(i, 1)
  a.push(id)
  if (a.length > MAX) a.splice(0, a.length - MAX)
  set = null
  try { uni.setStorageSync(KEY, JSON.stringify(a)) } catch (e) {}
}
