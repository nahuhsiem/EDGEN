// 回上一页。前面没有页面可回时（这一页是从卡片或别的入口直接打开的），去空间主页，不让人卡在原地。
export function back(delta = 1) {
  if (getCurrentPages().length > delta) uni.navigateBack({ delta })
  else uni.switchTab({ url: '/pages/home/index' })
}

// 从头打开某一页（换身份看、切回主理人时用）：先重开到空间主页，再把这一页叠在上面。
// 直接 reLaunch 到这一页的话，它是唯一的一页：网页版里没有返回键，小程序里只有「回首页」。
export function reopen(url) {
  uni.reLaunch({ url: '/pages/home/index', success: () => uni.navigateTo({ url }) })
}
