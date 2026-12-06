// 演示用的「照片」：按种子生成的暖色抽象画（SVG），不依赖外部图片。
const PALETTES = {
  gallery: [['#efe8dc', '#2b2620', '#b8925a', '#c9bfae'], ['#d9d3c7', '#5b6a6e', '#e9c98e', '#2b2620']],
  cafe: [['#e9dccb', '#6b4a33', '#c69a6a', '#faf7f2'], ['#d8c4ab', '#3d2b1f', '#e9c98e', '#efe3d2']],
  restaurant: [['#f0e2cf', '#9b4a2f', '#e0b07a', '#2b2620'], ['#e6d6bf', '#5d7d58', '#d9a066', '#faf7f2']],
  bookstore: [['#ece4d6', '#3f4a3c', '#b8925a', '#d6c9b3'], ['#e3dccf', '#7a5c44', '#c9bfae', '#2b2620']],
  boutique: [['#ebe5de', '#2b2620', '#9a8f83', '#d9c3b0'], ['#e8ddd5', '#8a6f63', '#2b2620', '#f3ece1']],
  bar: [['#2b2620', '#b8925a', '#5b6a6e', '#e9c98e'], ['#1f1b17', '#9b4a2f', '#e9c98e', '#3a332b']],
}
function rnd(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

export function art(seed, type = 'gallery', ratio = 1.25) {
  const r = rnd(seed)
  const pal = (PALETTES[type] || PALETTES.gallery)[Math.floor(r() * 2)]
  const W = 400, H = Math.round(W * ratio)
  const [bg, a, b, c] = pal
  const cx = 80 + r() * 240, cy = 60 + r() * (H - 160), rad = 40 + r() * 70
  const arch = `<path d="M${60 + r() * 60} ${H} V${H * 0.55} a${70 + r() * 40} ${70 + r() * 40} 0 0 1 ${150 + r() * 60} 0 V${H} Z" fill="${a}" opacity=".9"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${bg}"/>
<rect x="0" y="${H * (0.62 + r() * 0.1)}" width="${W}" height="${H}" fill="${c}" opacity=".55"/>
${r() > 0.4 ? arch : `<rect x="${40 + r() * 120}" y="${H * 0.3}" width="${140 + r() * 80}" height="${H * 0.5}" fill="${a}" opacity=".85"/>`}
<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${b}" opacity=".92"/>
<path d="M0 ${H * 0.86} Q ${W / 2} ${H * (0.78 + r() * 0.1)} ${W} ${H * 0.9}" stroke="${a}" stroke-width="2" fill="none" opacity=".35"/>
</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
