// 一句话的临时提示：上一页做完了事，下一页显示出来（比如「收到 周可 的报名」）
// 只在几秒内有效：下一页没有接住的话就作废，免得过了很久才在别的页面冒出来
let msg = '', at = 0
export const setFlash = (m) => { msg = m || ''; at = Date.now() }
export function showFlash() {
  if (!msg) return
  const m = msg, fresh = Date.now() - at < 6000
  msg = ''
  if (fresh) setTimeout(() => uni.showToast({ title: m, icon: 'none', duration: 2600 }), 350)
}
