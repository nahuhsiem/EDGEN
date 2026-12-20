// 两页都用的小东西：顶上那一行放在哪（和微信右上角的胶囊对齐）、换光线时把状态栏的字色和窗口底色一起换、轻轻震一下、屏幕别灭。
// 这个文件不引用别的文件。

// 顶上一行：小程序里问微信胶囊在哪；网页里（外面画的那台手机）胶囊在状态栏下面 7px、高 32px 的地方
export function navBox() {
  let top = 7, h = 32, right = 102
  // #ifdef MP-WEIXIN
  try {
    const mb = uni.getMenuButtonBoundingClientRect()
    const w = (uni.getWindowInfo ? uni.getWindowInfo() : uni.getSystemInfoSync()).windowWidth
    if (mb && mb.height > 0 && mb.top >= 0) { top = mb.top; h = mb.height; right = Math.max(0, w - mb.left) + 8 }
  } catch (e) {}
  // #endif
  // #ifdef H5
  // 网页演示放进画出来的那台手机里时，页面和真机一样铺到状态栏底下：顶上一行往下让出状态栏那么高（外壳告诉我们是多少）
  try { if (typeof window !== 'undefined' && window.__wmTop > 0) top += Number(window.__wmTop) } catch (e) {}
  // #endif
  // vars 放在整页最外面那一层：样式里用 var(--nav) 知道顶上一行占了多高（矮屏上，首页的火苗和幕间的画按剩下的高度收小）
  return { top, h, right, style: 'padding-top:' + top + 'px;height:' + (top + h) + 'px;padding-right:' + right + 'px', vars: '--nav:' + (top + h) + 'px' }
}
// 幕间那幅画的大小：宽、高（rpx 数）和宽高比交给样式去算（见 App.vue 的 .plate .pic）
export const picVars = (a) => '--pw:' + a.w + ';--ph:' + a.h + ';--pr:' + (a.w / a.h).toFixed(4)

// 几种光线的底色（和 App.vue 里的 --bg 一样），哪几种是暗的。sky = 山海来信那一页的星空
export const THEME_BG = { night: '#17121a', a1: '#f1ebe4', a2: '#f0e2cc', a3: '#1f161b', end: '#191722', sky: '#10141f' }
const DARK = { night: 1, a3: 1, end: 1, sky: 1 }
let cur = ''
// 换光线：状态栏的字（亮底用黑字，暗底用白字）和页面拉到头露出来的底色跟着换。force = 刚回到这一页，不管上次是什么都设一遍
export function setTheme(th, force) {
  if (!THEME_BG[th] || (cur === th && !force)) return
  cur = th
  // #ifdef MP-WEIXIN
  try { uni.setNavigationBarColor({ frontColor: DARK[th] ? '#ffffff' : '#000000', backgroundColor: THEME_BG[th], animation: { duration: 600, timingFunc: 'easeIn' }, fail: () => {} }) } catch (e) {}
  try { uni.setBackgroundColor({ backgroundColor: THEME_BG[th], backgroundColorTop: THEME_BG[th], backgroundColorBottom: THEME_BG[th], fail: () => {} }) } catch (e) {}
  // #endif
}
export function haptic(type) {
  // #ifdef MP-WEIXIN
  try { uni.vibrateShort({ type: type || 'light', fail: () => {} }) } catch (e) {}
  // #endif
}
// 玩的时候屏幕别自己灭（离开页面时还回去）
export function keepAwake(on) {
  // #ifdef MP-WEIXIN
  try { uni.setKeepScreenOn({ keepScreenOn: !!on, fail: () => {} }) } catch (e) {}
  // #endif
}
// 名字的第一个字（英文大写）
export const ini = (n) => { const s = String(n == null ? '' : n).trim(); return s ? Array.from(s)[0].toUpperCase() : '·' }
// 留念上的日子：17 · XII · 2026
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
export const dateLine = (d = new Date()) => d.getDate() + ' · ' + ROMAN[d.getMonth()] + ' · ' + d.getFullYear()
// 暗号中间空一格：482 913
export const codeText = (c) => { const s = String(c || ''); return s.length === 6 ? s.slice(0, 3) + ' ' + s.slice(3) : s }
// 倒计时：3:00
export const clock = (sec) => { const s = Math.max(0, Math.round(sec)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
// 这一次打开小程序以后，首页是不是第一次出现：只有第一次才自己跳回刚才那一局（从那一局退回首页的不跳，不然永远回不到首页）
let cold = true
export function firstHome() { const f = cold; cold = false; return f }
// 不是从首页进来的（点了朋友发的卡片、扫了码，直接落在一局里）：这一次打开就不算「刚打开」了。
// 不然她从那一局点「回到首页」，首页会以为是刚打开，又把她送回那一局
export function warm() { cold = false }
export const VERSION = '0.35.0'

// 返回：有上一页就退回去，没有（这一页就是第一页，比如点卡片、扫码进来的）就回首页
export function goBack() {
  if (getCurrentPages().length > 1) uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/ice/index' }) })
  else uni.reLaunch({ url: '/pages/ice/index' })
}
