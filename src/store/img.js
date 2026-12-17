import { reactive } from 'vue'
import { state } from './index'
import { art } from './art'
import { isLocalFile } from './cloud'
import { draftFiles } from './keep'
// 图片：上传的用 src；示例数据用种子生成
export const imgSrc = (img) => (img && img.src) || art(img?.seed || 'x', state.type, img?.ratio || 1.25)

// 选一张封面照片。网页演示：压成小图存在本机；小程序：压到手机屏幕够用的大小，存成本地文件。
// 连着云的时候，这张照片随后由 sync.js 传到云存储（换成 cloud:// 的编号），朋友的手机才看得到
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
        const keep = (p) => uni.saveFile({ tempFilePath: p, success: (s) => resolve(s.savedFilePath), fail: () => { uni.showToast({ title: '照片没存下来，再试一次', icon: 'none' }); resolve('') } })
        // 封面最宽占满手机屏幕：压到 1080 像素宽就够清楚，传得快，也省朋友的流量。压不了就用原图
        uni.compressImage({ src: path, quality: 80, compressedWidth: 1080, success: (c) => keep(c.tempFilePath || path), fail: () => keep(path) })
        // #endif
      },
      // 自己点了取消不用提示；别的失败（比如小程序后台还没声明「选照片」的用途）说一声，不然点了没反应
      fail: (e) => { if (!/cancel/i.test((e && e.errMsg) || '')) uni.showToast({ title: '暂时选不了照片', icon: 'none' }); resolve('') },
    })
  })
}

// 给帖子选几张照片（最多 max 张）。回答 [{ src, ratio }]，ratio = 高 / 宽。
// 网页演示：压成小图存在本机；小程序：压到 1080 像素宽，存成本地文件（连着云的时候，发帖时再传到云存储，传完就删）
export function pickPhotos(max) {
  max = Math.max(1, Math.min(9, max || 9))
  return new Promise((resolve) => {
    uni.chooseImage({
      count: max, sizeType: ['compressed'],
      success: async (r) => {
        const out = []
        for (const path of (r.tempFilePaths || []).slice(0, max)) { const im = await onePhoto(path); if (im) out.push(im) }
        resolve(out)
      },
      fail: (e) => { if (!/cancel/i.test((e && e.errMsg) || '')) uni.showToast({ title: '暂时选不了照片', icon: 'none' }); resolve([]) },
    })
  })
}
function onePhoto(path) {
  return new Promise((resolve) => {
    // #ifdef H5
    const img = new Image()
    img.onload = () => {
      const w = Math.min(720, img.width), h = Math.round((img.height / img.width) * w)
      const c = document.createElement('canvas'); c.width = w; c.height = h
      c.getContext('2d').drawImage(img, 0, 0, w, h)
      resolve({ src: c.toDataURL('image/jpeg', 0.72), ratio: h / w })
    }
    img.onerror = () => resolve(null)
    img.src = path
    // #endif
    // #ifndef H5
    const keep = (p, ratio) => uni.saveFile({ tempFilePath: p, success: (s) => resolve({ src: s.savedFilePath, ratio }),
      fail: () => { uni.showToast({ title: '照片没存下来，再试一次', icon: 'none' }); resolve(null) } })
    const shrink = (ratio) => uni.compressImage({ src: path, quality: 80, compressedWidth: 1080, success: (c) => keep(c.tempFilePath || path, ratio), fail: () => keep(path, ratio) })
    uni.getImageInfo({ src: path, success: (i) => shrink(i && i.width && i.height ? Math.min(3, Math.max(0.3, i.height / i.width)) : 1.25), fail: () => shrink(1.25) })
    // #endif
  })
}

// 显示不出来的照片（云上已经删了、没网、权限不对）：这次打开小程序期间改用后面的那一张（最后是生成的插画）。
// 回到前台时清空，再试一次
export const broken = reactive({})
export const firstShown = (list, fallback) => list.find((s) => s && !broken[s]) || fallback
export function imgFail(src) { if (src && !/^data:/.test(src) && !broken[src]) broken[src] = 1 }
export function retryImages() { Object.keys(broken).forEach((k) => delete broken[k]) }

// 手机上存着、但已经没有封面在用的照片文件（换掉了，或者已经传到云上了）：删掉。微信给每个小程序存文件的地方很小，攒多了会存不下新照片。
// 只在小程序刚打开时做：那时候没有正在填的表单还拿着某张照片
export function sweepFiles() {
  // #ifdef MP-WEIXIN
  const used = {}
  const take = (c) => { if (isLocalFile(c)) used[c] = 1 }
  const pics = (list) => (list || []).forEach((m) => take(m && m.src))
  const world = (w) => {
    if (!w) return
    take(w.space && w.space.cover); (w.events || []).forEach((e) => take(e.cover))
    // 小组里还在用的照片：手机上的帖子（示例、预览、网页演示），没发出去的帖子
    ;(w.posts || []).forEach((p) => pics(p.images)); (w.gbad || []).forEach((b) => pics(b.imgs))
  }
  world(state)
  Object.values(state.g.shelf || {}).forEach(world)
  ;(state.g.out || []).forEach((o) => { if (o.t === 'post') pics(o.imgs) })
  // 还没送出去的月光标本草稿里的照片
  draftFiles().forEach(take)
  // 记着「这张已经传过」的：照片文件不在了，记录也不用留
  const ups = state.g.ups || {}
  Object.keys(ups).forEach((p) => { if (!used[p]) delete ups[p] })
  try {
    uni.getSavedFileList({
      success: (r) => (r.fileList || []).forEach((f) => { if (f && f.filePath && !used[f.filePath]) uni.removeSavedFile({ filePath: f.filePath, fail: () => {} }) }),
    })
  } catch (e) {}
  // #endif
}
