// 受 O'Keeffe 启发的原创大花特写：几层柔和的花瓣、渐变、近距离裁切。每次用固定的种子，画面稳定。
const { chromium } = require('playwright')
const fs = require('fs')
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
function petal(L, w) { return `M0,0 C${w},${-L * 0.28} ${w * 0.85},${-L * 0.86} 0,${-L} C${-w * 0.85},${-L * 0.86} ${-w},${-L * 0.28} 0,0 Z` }
function bloom({ W, H, light, base, deep, cx, cy, R, n, seed, rot = 0 }) {
  const r = rng(seed)
  let defs = `<linearGradient id="bg" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${base}" stop-opacity="0.35"/></linearGradient>
  <filter id="s1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.4"/></filter>
  <filter id="s2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>`
  let g = ''
  const layers = [
    { L: R * 1.05, w: R * 0.55, op: 0.92, k: n, off: 0, a: base, b: deep },
    { L: R * 0.8, w: R * 0.42, op: 0.9, k: n, off: 0.5, a: light, b: base },
    { L: R * 0.48, w: R * 0.26, op: 0.95, k: Math.max(5, n - 2), off: 0.25, a: '#fffaf6', b: base },
  ]
  layers.forEach((ly, li) => {
    for (let i = 0; i < ly.k; i++) {
      const ang = rot + (i + ly.off) * 360 / ly.k + (r() - 0.5) * 14
      const L = ly.L * (0.88 + r() * 0.22), w = ly.w * (0.85 + r() * 0.3)
      const id = `p${li}_${i}`
      defs += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${L}"><stop offset="0" stop-color="#fff8f2"/><stop offset="0.35" stop-color="${ly.a}"/><stop offset="1" stop-color="${ly.b}"/></radialGradient>`
      g += `<path d="${petal(L, w)}" transform="rotate(${ang.toFixed(1)})" fill="url(#${id})" opacity="${ly.op}" filter="url(#s1)"/>`
      // 花瓣上很淡的一道脉络
      g += `<path d="M0,${-L * 0.12} Q${w * 0.12},${-L * 0.55} 0,${-L * 0.9}" transform="rotate(${ang.toFixed(1)})" stroke="${ly.b}" stroke-opacity="0.18" stroke-width="2" fill="none" filter="url(#s1)"/>`
    }
  })
  // 花心：一团更深的柔光，像凑得很近看花心
  defs += `<radialGradient id="c0" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${deep}" stop-opacity="0.85"/><stop offset="0.35" stop-color="${base}" stop-opacity="0.55"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>`
  defs += `<radialGradient id="c1" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fffaf4" stop-opacity="0"/><stop offset="0.55" stop-color="#fffaf4" stop-opacity="0.75"/><stop offset="1" stop-color="#fffaf4" stop-opacity="0"/></radialGradient>`
  let c = `<circle r="${R * 0.34}" fill="url(#c1)" filter="url(#s1)"/><circle r="${R * 0.13}" fill="url(#c0)" filter="url(#s1)"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${R * 1.2}" fill="${base}" opacity="0.35" filter="url(#s2)"/>
  <g transform="translate(${cx},${cy})">${g}${c}</g></svg>`
}
const K = {
  guess: { light: '#fbe9e6', base: '#d7898f', deep: '#a9505c' },
  me: { light: '#fcebdd', base: '#e3a06f', deep: '#b8683b' },
  all: { light: '#efeaf7', base: '#a595cb', deep: '#6f5c9c' },
  heart: { light: '#f4e3ea', base: '#a2587a', deep: '#6e2d4b' },
  gift: { light: '#eaf1e6', base: '#8daa8a', deep: '#55745a' },
  own: { light: '#f3ece6', base: '#c8aa95', deep: '#8a6a55' },
  // 0.26 多人房间的两类大家一起的卡：匿名写（雾青）、我也是（暖金）
  write: { light: '#e8f1f0', base: '#7fa9a8', deep: '#4d7778' },
  metoo: { light: '#fbf1dc', base: '#d8b26a', deep: '#a67c2e' },
  n: { light: '#fcefeb', base: '#e7a59e', deep: '#b9676a' },
  h: { light: '#fcebe0', base: '#e49a76', deep: '#b35e3c' },
  f: { light: '#f3e2e9', base: '#a35a78', deep: '#6b2d48' },
}
;(async () => {
  const out = process.argv[2]
  fs.mkdirSync(out, { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage({ deviceScaleFactor: 1 })
  // 第二个参数可以只画其中几样（逗号隔开，比如 write,metoo）：卡面上换成画家的画的那几张不要被盖掉
  const only = process.argv[3] ? process.argv[3].split(',') : null
  const keys = Object.keys(K)
  for (const [k, c] of Object.entries(K)) {
    // 每一样的种子固定（按在 K 里的位置），只画几样时画面也一样
    let seed = 11 + keys.indexOf(k)
    if (only && !only.includes(k)) continue
    const round = k.length === 1
    const W = 640, H = round ? 520 : 360
    // 近距离裁切：花心偏到一边，花瓣出画
    const cx = round ? W * 0.55 : W * (0.32 + (seed % 3) * 0.18), cy = round ? H * 0.7 : H * 0.92
    const svg = bloom({ W, H, ...c, cx, cy, R: round ? 430 : 400, n: round ? 8 : 7, seed: seed++, rot: seed * 17 })
    await p.setViewportSize({ width: W, height: H })
    await p.setContent(`<html><body style="margin:0">${svg}</body></html>`)
    await p.screenshot({ path: `${out}/${round ? 'r-' : 'k-'}${k}.jpg`, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: W, height: H } })
  }
  await b.close()
  console.log('ok')
})()
