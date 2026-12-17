// 「我的标本」上放哪几份（0.24 起）。
// 示例空间里（演示时）：示例里的「我」收到的那几份（记在示例活动身上）；
// 其余时候（真实空间里、入口页上）：这个微信号在各家空间收到的，云上取来、记在这台手机上的那几份（keep.js 的 K.m）。
// 两边不混：示例里的「我」是假扮的，真实的标本只属于这个微信号。
import { state, me } from './index'
import { K, sampleMine } from './keep'

export const inSample = () => !state.kind && !!state.entered
export function allKeeps() {
  if (inSample()) return me.value ? sampleMine(state.events, me.value.id, state.space.name) : []
  return Object.values(K.m)
}
const when = (k) => `${k.date || ''} ${k.time || ''}`
// 最近的一份（没藏起来的）
export function newestKeep() {
  let best = null
  allKeeps().forEach((k) => { if (!k.hide && (!best || when(k) > when(best))) best = k })
  return best
}
