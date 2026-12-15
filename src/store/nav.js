// 回上一页。前面没有页面可回时（这一页是从卡片或别的入口直接打开的），去空间主页，不让人卡在原地。
export function back(delta = 1) {
  if (getCurrentPages().length > delta) uni.navigateBack({ delta })
  else uni.switchTab({ url: '/pages/home/index' })
}
