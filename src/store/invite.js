// 邀请制（0.32，Mei：「我想要邀请制，神秘一点，不希望谁都能搜到用」）。
// 第一次打开、没被邀请过的手机：首页只有「我有暗号」，开一局、一台手机传着玩、我的记录、组局都不出现。
// 被邀请过 = 这台手机进过一局（暗号、链接、小程序码），或者是审核通过的主理人 / 总主理人，或者以前就玩过（不把老朋友关在外面）。
// 只记在这台手机上；真正挡住开局的是云上的主理人审核（cloudfunctions/wm/host.js canOpen）。
// 网页版（作品集里的演示）不设门：网页进不了多人的局，设了门就什么都看不到了。
import { J } from './journal'
import { seenSet } from './seen'
import { lastRoom } from './room'
import { S } from './icebreak'

const KEY = 'wrmths-in'
let on = null

export function invited() {
  // #ifndef MP-WEIXIN
  return true
  // #endif
  // #ifdef MP-WEIXIN
  if (on) return true
  try { on = !!uni.getStorageSync(KEY) } catch (e) { on = false }
  // 以前玩过的人：记录、翻过的卡、上一局、一台手机的局，有一样就算
  if (!on && (J.list.length || seenSet().size || lastRoom(Date.now()) || S.born)) markIn()
  return !!on
  // #endif
}
export function markIn() {
  if (on) return
  on = true
  try { uni.setStorageSync(KEY, 1) } catch (e) {}
}
