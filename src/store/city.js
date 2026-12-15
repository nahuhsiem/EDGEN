import { svgUri } from './svguri'
// 城市地图数据。x / y 是示意地图上的位置（0–100，百分比），lat / lng 为大致坐标，
// 正式版换成小程序 <map> 组件时直接用 lat / lng。
// 「点亮」= 被选中的空间：由在得月上的主理人互相推荐，编辑部每月复核。
export const CITIES = {
  宁波: {
    en: 'NINGBO',
    landmarks: [
      { name: '月湖', x: 34, y: 50 },
      { name: '天一阁', x: 26, y: 45 },
      { name: '老外滩', x: 62, y: 23 },
      { name: '三江口', x: 52, y: 42 },
      { name: '南塘老街', x: 42, y: 66 },
      { name: '东部新城', x: 80, y: 55 },
    ],
    districts: [
      { name: '海曙', x: 18, y: 60 },
      { name: '江北', x: 40, y: 18 },
      { name: '鄞州', x: 74, y: 72 },
    ],
    spaces: [
      { id: 'gallery', type: 'gallery', lit: true, x: 36, y: 51, lat: 29.868, lng: 121.540, why: '小而安静的白盒子，常有长三角青年艺术家的第一次个展。', week: '周六「潮汐线」群展开幕', by: '半页书店' },
      { id: 'bookstore', type: 'bookstore', lit: true, x: 25, y: 47, lat: 29.872, lng: 121.534, why: '选书很挑，二楼的阅读座位适合一个下午。', week: '十二月共读会', by: '月湖白盒子' },
      { id: 'cafe', type: 'cafe', lit: true, x: 44, y: 67, lat: 29.857, lng: 121.548, why: '十个座位，主理人记得每位熟客的口味。', week: '周六埃塞新豆杯测', by: '夜航船酒吧' },
      { id: 'restaurant', type: 'restaurant', lit: true, x: 53, y: 29, lat: 29.880, lng: 121.560, why: '应季宁波菜，冬至有主厨长桌晚宴。', week: '冬至主厨晚宴', by: '慢半拍咖啡' },
      { id: 'bar', type: 'bar', lit: true, x: 71, y: 31, lat: 29.878, lng: 121.563, why: '老外滩一间安静的鸡尾酒吧，适合两个人慢慢聊。', week: '艾雷岛威士忌品鉴夜', by: '甬上小馆' },
      { id: 'boutique', type: 'boutique', lit: true, x: 82, y: 56, lat: 29.866, lng: 121.616, why: '小众设计师品牌，私人试穿时会提前备好你的尺码。', week: '春夏新品预览', by: '月湖白盒子' },
      // 还没被点亮的空间：只显示暗点，不显示名字
      ...[[12, 38], [20, 70], [29, 30], [47, 24], [50, 58], [55, 76], [63, 48], [76, 66], [88, 44], [90, 70], [16, 54], [38, 80], [66, 86], [30, 88], [84, 30], [8, 24], [58, 14]]
        .map(([x, y], i) => ({ id: 'dim' + i, lit: false, x, y })),
    ],
  },
}

// 示意地图（暖夜色）：三江交汇、月湖、主干道。返回 data URI，小程序与网页都能显示。
export function cityMapSvg() {
  const W = 400, H = 560
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="g" cx="55%" cy="40%" r="75%"><stop offset="0" stop-color="#3a332b"/><stop offset="1" stop-color="#1f1b17"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <g stroke="#4a4136" stroke-width="1" fill="none" opacity=".9">
    <path d="M0 140 L400 120"/><path d="M0 300 L400 330"/><path d="M0 420 L400 450"/>
    <path d="M90 0 L110 560"/><path d="M300 0 L290 560"/><path d="M190 300 L170 560"/>
    <path d="M0 230 C120 250 220 330 400 300"/><path d="M230 0 C240 120 260 200 330 560"/>
  </g>
  <g fill="none" stroke="#5b6a6e" stroke-linecap="round" opacity=".85">
    <path d="M-10 196 C60 200 120 214 160 224 S196 234 208 236" stroke-width="14"/>
    <path d="M208 236 C214 280 236 330 232 380 S252 480 268 570" stroke-width="13"/>
    <path d="M208 236 C250 214 300 186 340 150 S390 104 420 90" stroke-width="18"/>
  </g>
  <ellipse cx="138" cy="282" rx="14" ry="22" fill="#5b6a6e" opacity=".8"/>
  <ellipse cx="150" cy="300" rx="7" ry="10" fill="#5b6a6e" opacity=".7"/>
</svg>`
  return svgUri(svg)
}

// ---------- 拼图：城市地图是一张没拼完的拼图 ----------
// 5 列 × 7 行盖在示意地图上（viewBox 400×560）。去过的空间所在那一块被拼上，其余盖住。
export const PZ = { cols: 5, rows: 7, W: 400, H: 560 }
export const cellOf = (p) => ({ c: Math.min(PZ.cols - 1, Math.floor((p.x / 100) * PZ.cols)), r: Math.min(PZ.rows - 1, Math.floor((p.y / 100) * PZ.rows)) })
const sgn = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 2 ? 1 : -1
// 一条边：P0→P1，k 为凸起方向（全局坐标，+1 向下/向右），0 为平边
function edge(x0, y0, x1, y1, k) {
  if (!k) return `L${x1},${y1}`
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L
  const nx = uy === 0 ? 0 : k, ny = uy === 0 ? k : 0
  const p = (a, b) => `${(x0 + ux * a * L + nx * b * L).toFixed(1)},${(y0 + uy * a * L + ny * b * L).toFixed(1)}`
  return `L${p(0.36, 0)}C${p(0.4, 0)} ${p(0.28, 0.24)} ${p(0.5, 0.24)}C${p(0.72, 0.24)} ${p(0.6, 0)} ${p(0.64, 0)}L${x1},${y1}`
}
export function piecePath(c, r, w = PZ.W / PZ.cols, h = PZ.H / PZ.rows, ox = 0, oy = 0, cols = PZ.cols, rows = PZ.rows, seed = 0) {
  const x = ox + c * w, y = oy + r * h
  const H = (rr, cc) => sgn(rr + 11 + seed, cc + 3), V = (rr, cc) => sgn(rr + 5, cc + 17 + seed)
  return `M${x},${y}` +
    edge(x, y, x + w, y, r > 0 ? H(r - 1, c) : 0) +
    edge(x + w, y, x + w, y + h, c < cols - 1 ? V(r, c) : 0) +
    edge(x + w, y + h, x, y + h, r < rows - 1 ? H(r, c) : 0) +
    edge(x, y + h, x, y, c > 0 ? V(r, c - 1) : 0) + 'Z'
}
// 覆盖层：没拼上的块盖住（深色），拼上的露出地图，线索块用虚线
export function puzzleSvg(open, clue) {
  const has = (set, c, r) => set.some((p) => p.c === c && p.r === r)
  let covered = '', outline = '', clues = ''
  for (let r = 0; r < PZ.rows; r++) for (let c = 0; c < PZ.cols; c++) {
    const d = piecePath(c, r)
    if (has(open, c, r)) { outline += `<path d="${d}" fill="none" stroke="rgba(233,201,142,.55)" stroke-width="1.2"/>`; continue }
    const tone = ['#171512', '#1a1814', '#151310'][(c * 7 + r * 3) % 3]
    covered += `<path d="${d}" fill="${tone}" stroke="#2e2a24" stroke-width="1"/>`
    if (has(clue, c, r)) clues += `<path d="${d}" fill="none" stroke="#c9a46a" stroke-width="1.2" stroke-dasharray="4 4"/>`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PZ.W} ${PZ.H}" preserveAspectRatio="xMidYMid slice">${covered}${clues}${outline}</svg>`
  return svgUri(svg)
}
// 单独一块（拼上那一刻、图鉴里用）
export function pieceSvg(c = 1, r = 1, fill = '#e9c98e', stroke = 'none') {
  const w = 80, h = 80, pad = 24
  const d = piecePath(c, r, w, h, pad - c * w, pad - r * h)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w + pad * 2} ${h + pad * 2}"><path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/></svg>`
  return svgUri(svg)
}

// 一家店永远是一块拼图。空间集中的街区（同一块里有好几家），这一块本身就是一张小拼图：
// 点开它，每家店是里面的一小块。大块只要拼上其中一家就会露出来。
export const SUB = 3
export const pieceOf = (s) => cellOf(s)
export const pinOf = (s) => ({ x: s.x, y: s.y })
export function clusterAt(cell) {
  return CITIES['宁波'].spaces.filter((s) => { const k = cellOf(s); return k.c === cell.c && k.r === cell.r })
}
// 小拼图里的位置：按店在这一块里的相对位置落格，撞了就顺延到下一个空格
export function subLayout(cell) {
  const list = clusterAt(cell), taken = {}, out = {}
  const w = 100 / PZ.cols, h = 100 / PZ.rows
  list.forEach((s) => {
    let c = Math.min(SUB - 1, Math.floor(((s.x - cell.c * w) / w) * SUB)), r = Math.min(SUB - 1, Math.floor(((s.y - cell.r * h) / h) * SUB))
    let i = r * SUB + c
    while (taken[i]) i = (i + 1) % (SUB * SUB)
    taken[i] = 1; out[s.id] = { c: i % SUB, r: Math.floor(i / SUB) }
  })
  return out
}
export function subPuzzleSvg(cell, open, clue) {
  const W = 300, w = W / SUB, seed = cell.c * 7 + cell.r * 13
  const has = (set, c, r) => set.some((p) => p.c === c && p.r === r)
  let covered = '', clues = '', outline = ''
  for (let r = 0; r < SUB; r++) for (let c = 0; c < SUB; c++) {
    const d = piecePath(c, r, w, w, 0, 0, SUB, SUB, seed)
    if (has(open, c, r)) { outline += `<path d="${d}" fill="#e9c98e" stroke="#1c1b19" stroke-width="1.5"/>`; continue }
    covered += `<path d="${d}" fill="#24211c" stroke="#3a352f" stroke-width="1"/>`
    if (has(clue, c, r)) clues += `<path d="${d}" fill="none" stroke="#c9a46a" stroke-width="1.5" stroke-dasharray="5 5"/>`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 ${W + 12} ${W + 12}">${covered}${clues}${outline}</svg>`
  return svgUri(svg)
}
// 这一块叫什么：离它中心最近的地标
export function areaName(cell) {
  const cx = ((cell.c + 0.5) / PZ.cols) * 100, cy = ((cell.r + 0.5) / PZ.rows) * 100
  return CITIES['宁波'].landmarks.slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0].name
}

// 我的拼图画出来：拼上的块是金色、写着店名；周围留几个虚线空位（还能往外长）
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const TONE = { gallery: '#e9c98e', cafe: '#dcb88a', restaurant: '#d9a98a', bookstore: '#c9c79a', boutique: '#d8bfa6', bar: '#c8b38f' }
export function myPuzzleSvg(pieces, names, labels) {
  const S = 120, OFF = 50 // 网格偏移，保证凸起方向在全局一致
  if (!pieces.length) {
    const d = piecePath(OFF, OFF, S, S, -OFF * S + 40, -OFF * S + 40, 999, 999)
    return { src: svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="${d}" fill="none" stroke="#b3afa8" stroke-dasharray="5 5"/></svg>`), ratio: 1 }
  }
  const xs = pieces.map((p) => p.x), ys = pieces.map((p) => p.y)
  const minX = Math.min(...xs) - 1, maxX = Math.max(...xs) + 1, minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1
  const pad = 30, W = (maxX - minX + 1) * S + pad * 2, H = (maxY - minY + 1) * S + pad * 2
  const at = {}; pieces.forEach((p) => (at[p.x + ',' + p.y] = p))
  const path = (x, y) => piecePath(x + OFF, y + OFF, S, S, (-minX - OFF) * S + pad, (-minY - OFF) * S + pad, 999, 999)
  let ghosts = '', solid = '', text = ''
  const seen = {}
  pieces.forEach((p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
    const k = p.x + dx + ',' + (p.y + dy); if (at[k] || seen[k]) return; seen[k] = 1
    ghosts += `<path d="${path(p.x + dx, p.y + dy)}" fill="none" stroke="#cfcac2" stroke-width="1.5" stroke-dasharray="6 6"/>`
  }))
  pieces.forEach((p) => {
    solid += `<path d="${path(p.x, p.y)}" fill="${TONE[p.type] || '#e9c98e'}" stroke="#1c1b19" stroke-width="1.5"/>`
    const cx = (p.x - minX) * S + pad + S / 2, cy = (p.y - minY) * S + pad + S / 2
    // 真实空间的块自己带名字；名字长了先截到 8 个字，再缩小一点，免得顶出这一块（全名在下面的格子和弹层里）
    const full = String(p.name || names[p.type] || '')
    const cut = full.length > 8 ? full.slice(0, 7) + '…' : full
    const nm = esc(cut)
    const fs = cut.length > 6 ? Math.max(11, Math.floor(100 / cut.length)) : 17
    text += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="${fs}" fill="#1c1b19" font-family="serif">${nm}</text>`
    text += `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="12" fill="#5f5b55" font-style="italic" font-family="serif">${labels[p.type] || ''}</text>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${ghosts}${solid}${text}</svg>`
  return { src: svgUri(svg), ratio: H / W }
}
// 单独一块（按它在我的拼图里的位置取形状）
export function myPieceSvg(x, y, fill = '#e9c98e', stroke = 'none') {
  const S = 80, pad = 24, OFF = 50
  const d = piecePath(x + OFF, y + OFF, S, S, pad - (x + OFF) * S, pad - (y + OFF) * S, 999, 999)
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S + pad * 2} ${S + pad * 2}"><path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/></svg>`)
}
// 地图：一整片夜色，只在你去过的店周围透出一圈；线索处是虚线问号（由页面画）
export function veilSvg(pts) {
  // 夜色是实的；去过的店是一扇清晰的圆窗（月亮），窗里看得见街道，边上一圈细金线
  const W = 400, H = 560, R = 44
  const P = pts.map((p) => [(p.x / 100) * W, (p.y / 100) * H])
  const holes = P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${R}" fill="#000"/>`).join('')
  const rings = P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#e9c98e" stroke-width="0.8" stroke-opacity=".9"/><circle cx="${x}" cy="${y}" r="${R + 7}" fill="none" stroke="#e9c98e" stroke-width="0.5" stroke-opacity=".25"/>`).join('')
  // 远处一点点星：只是质感，不代表任何店
  let stars = ''
  for (let i = 0; i < 46; i++) { const x = (i * 97.3) % W, y = (i * 61.7 + (i % 7) * 23) % H; stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 5 ? 0.5 : 0.9}" fill="#f3f1ed" fill-opacity="${i % 3 ? 0.12 : 0.22}"/>` }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><mask id="m"><rect width="${W}" height="${H}" fill="#fff"/>${holes}</mask></defs><rect width="${W}" height="${H}" fill="#121110" mask="url(#m)"/><g mask="url(#m)">${stars}</g>${rings}</svg>`
  return svgUri(svg)
}
