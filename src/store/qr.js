// 二维码 → SVG data URI（小程序和网页都能用）
import qrcode from 'qrcode-generator'
import { svgUri } from './svguri'
export function qrSvg(text, ink = '#1c1b19') {
  const q = qrcode(0, 'M'); q.addData(text); q.make()
  const n = q.getModuleCount(); let d = ''
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path d="${d}" fill="${ink}"/></svg>`)
}

