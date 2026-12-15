import { state } from './index'
import { art } from './art'
// 图片：上传的用 src；示例数据用种子生成
export const imgSrc = (img) => (img && img.src) || art(img?.seed || 'x', state.type, img?.ratio || 1.25)

// 选一张封面照片。网页演示：压成小图存在本机；小程序：存成本地文件（正式版会上传到云存储）
export function pickCover() {
  return new Promise((resolve) => {
    uni.chooseImage({
      count: 1, sizeType: ['compressed'],
      success: (r) => {
        const path = r.tempFilePaths[0]
        // #ifdef H5
        const img = new Image()
        img.onload = () => {
          const w = Math.min(900, img.width), h = Math.round((img.height / img.width) * w)
          const c = document.createElement('canvas'); c.width = w; c.height = h
          c.getContext('2d').drawImage(img, 0, 0, w, h)
          resolve(c.toDataURL('image/jpeg', 0.74))
        }
        img.onerror = () => resolve('')
        img.src = path
        // #endif
        // #ifndef H5
        // 临时文件过后会被微信清掉，存不下来就老实说，不拿一张过几天会消失的照片当封面
        uni.saveFile({ tempFilePath: path, success: (s) => resolve(s.savedFilePath), fail: () => { uni.showToast({ title: '照片没存下来，再试一次', icon: 'none' }); resolve('') } })
        // #endif
      },
      // 自己点了取消不用提示；别的失败（比如小程序后台还没声明「选照片」的用途）说一声，不然点了没反应
      fail: (e) => { if (!/cancel/i.test((e && e.errMsg) || '')) uni.showToast({ title: '暂时选不了照片', icon: 'none' }); resolve('') },
    })
  })
}
