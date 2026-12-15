// 二维码 → SVG data URI（小程序和网页都能用）
import qrcode from 'qrcode-generator'
import { svgUri } from './svguri'
export function qrSvg(text, ink = '#1c1b19') {
  const q = qrcode(0, 'M'); q.addData(text); q.make()
  const n = q.getModuleCount(); let d = ''
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path d="${d}" fill="${ink}"/></svg>`)
}

// 铜版画风格的月亮：横线排出暗面，像老图鉴里的蚀刻插画；左下一枝桂花
export function moonEtching(ink = '#24386b') {
  const R = 112, cx = 180, cy = 140
  let hatch = ''
  for (let i = -R + 2; i <= R - 2; i += 3.2) {
    const y = cy + i, half = Math.sqrt(R * R - i * i)
    const x1 = cx - half, xt = cx - half * 0.18 // 明暗交界线是一条弧
    const seg = (xt - x1) / 3
    ;[1.25, 0.8, 0.35].forEach((w, k) => {
      hatch += `<line x1="${(x1 + seg * k).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x1 + seg * (k + 1) + (k < 2 ? 0 : -2)).toFixed(1)}" y2="${y.toFixed(1)}" stroke-width="${w}"/>`
    })
  }
  // 亮面边缘一圈很淡的短线
  let limb = ''
  for (let a = -70; a <= 70; a += 6) {
    const r1 = R - 2, r2 = R - 9 - (Math.abs(a) < 30 ? 0 : 4), t = (a * Math.PI) / 180
    limb += `<line x1="${(cx + r1 * Math.cos(t)).toFixed(1)}" y1="${(cy + r1 * Math.sin(t)).toFixed(1)}" x2="${(cx + r2 * Math.cos(t)).toFixed(1)}" y2="${(cy + r2 * Math.sin(t)).toFixed(1)}" stroke-width=".5"/>`
  }
  // 环形山：椭圆 + 左半边几道短线
  const craters = [[214, 96, 15, 11], [232, 158, 9, 7], [196, 190, 12, 9], [248, 118, 6, 5]].map(([x, y, rx, ry]) => {
    let h = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" stroke-width=".7"/>`
    for (let j = -ry + 2; j < ry; j += 2.4) { const hw = rx * Math.sqrt(1 - (j * j) / (ry * ry)); h += `<line x1="${(x - hw + 1).toFixed(1)}" y1="${(y + j).toFixed(1)}" x2="${(x - hw * 0.2).toFixed(1)}" y2="${(y + j).toFixed(1)}" stroke-width=".45"/>` }
    return h
  }).join('')
  // 桂枝：叶子填白，挡住后面的月亮
  const leaf = (x, y, a, L) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 C ${L * .3} ${-L * .22}, ${L * .75} ${-L * .2}, ${L} 0 C ${L * .75} ${L * .2}, ${L * .3} ${L * .22}, 0 0 Z" fill="#fff" stroke-width="1"/><path d="M2 0 L${L - 4} 0" stroke-width=".55"/>${[.25, .45, .65].map((f) => `<path d="M${L * f} 0 l${L * .1} ${-L * .1} M${L * f} 0 l${L * .1} ${L * .1}" stroke-width=".4"/>`).join('')}</g>`
  const flower = (x, y) => `<g transform="translate(${x} ${y})" fill="#fff">${[0, 90, 180, 270].map((r) => `<ellipse cx="0" cy="-3.2" rx="2" ry="3" transform="rotate(${r})" stroke-width=".7"/>`).join('')}<circle r="1" fill="${ink}" stroke="none"/></g>`
  const sprig = `<path d="M30 300 C 60 268, 88 236, 104 196 S 126 150, 140 132" stroke-width="1.6"/>` +
    leaf(52, 276, -78, 46) + leaf(64, 262, 8, 52) + leaf(86, 232, -100, 44) + leaf(98, 214, -8, 50) + leaf(118, 170, -92, 40) + leaf(126, 156, 4, 42) +
    [[108, 192], [114, 200], [104, 202], [132, 140], [138, 148], [128, 150], [80, 246], [86, 254]].map(([x, y]) => flower(x, y)).join('')
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 310"><g fill="none" stroke="${ink}" stroke-linecap="round"><circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="1.3"/>${hatch}${limb}${craters}${sprig}</g></svg>`)
}
