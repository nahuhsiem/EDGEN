import { state } from './index'
import { art } from './art'
// 图片：上传的用 src；示例数据用种子生成
export const imgSrc = (img) => (img && img.src) || art(img?.seed || 'x', state.type, img?.ratio || 1.25)
