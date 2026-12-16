// 月相：活动那天的月亮是什么样子。在手机上算，不联网，不用别的库。
// 朔（新月）、上弦、望（满月）、下弦的时刻按 Jean Meeus《Astronomical Algorithms》第 49 章的公式算（误差一两分钟）；
// 那一天（北京时间的一整天）里正好有其中一个时刻，就叫那个名字；不然看落在哪两个之间：
//   新月 → 蛾眉月 → 上弦月 → 盈凸月 → 满月 → 亏凸月 → 下弦月 → 残月 → 新月
// 测试拿 PyEphem 算的 2020–2035 年每一次朔望弦对过（见测试里的 moonref.json）。
import { svgUri } from './svguri'

const DAY = 86400000
const R = Math.PI / 180
const sin = (deg) => Math.sin(deg * R)
const cos = (deg) => Math.cos(deg * R)

// 地球自转越来越慢：天文时（TT）比世界时（UT）快几十秒。2005–2050 年用 Espenak 和 Meeus 的近似式
function deltaT(year) {
  const t = year - 2000
  if (year >= 2005 && year <= 2050) return 62.92 + 0.32217 * t + 0.005589 * t * t
  return 62.92 + 0.32217 * t // 范围外粗算，月相的名字不受这几十秒影响
}

// 第 k 个月相的时刻（毫秒，UTC）。k 是整数 = 朔，加 0.25 = 上弦，加 0.5 = 望，加 0.75 = 下弦；k = 0 是 2000 年 1 月 6 日的朔
export function phaseTime(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4
  const E = 1 - 0.002516 * T - 0.0000074 * T2, E2 = E * E
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4
  const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3
  const q = Math.round((k - Math.floor(k)) * 4) % 4 // 0 朔，1 上弦，2 望，3 下弦
  let c
  if (q === 0 || q === 2) {
    const n = q === 0
    c = (n ? -0.4072 : -0.40614) * sin(Mp) + (n ? 0.17241 : 0.17302) * E * sin(M) + (n ? 0.01608 : 0.01614) * sin(2 * Mp)
      + (n ? 0.01039 : 0.01043) * sin(2 * F) + (n ? 0.00739 : 0.00734) * E * sin(Mp - M) - (n ? 0.00514 : 0.00515) * E * sin(Mp + M)
      + (n ? 0.00208 : 0.00209) * E2 * sin(2 * M) - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
      - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) - 0.00024 * E * sin(2 * Mp - M)
      - 0.00017 * sin(Om) - 0.00007 * sin(Mp + 2 * M) + 0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F)
      + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F) - 0.00002 * sin(Mp - M - 2 * F)
      - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp)
  } else {
    c = -0.62801 * sin(Mp) + 0.17172 * E * sin(M) - 0.01183 * E * sin(Mp + M) + 0.00862 * sin(2 * Mp) + 0.00804 * sin(2 * F)
      + 0.00454 * E * sin(Mp - M) + 0.00204 * E2 * sin(2 * M) - 0.0018 * sin(Mp - 2 * F) - 0.0007 * sin(Mp + 2 * F) - 0.0004 * sin(3 * Mp)
      - 0.00034 * E * sin(2 * Mp - M) + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F) - 0.00028 * E2 * sin(Mp + 2 * M)
      + 0.00027 * E * sin(2 * Mp + M) - 0.00017 * sin(Om) - 0.00005 * sin(Mp - M - 2 * F) + 0.00004 * sin(2 * Mp + 2 * F)
      - 0.00004 * sin(Mp + M + 2 * F) + 0.00004 * sin(Mp - 2 * M) + 0.00003 * sin(Mp + M - 2 * F) + 0.00003 * sin(3 * M)
      + 0.00002 * sin(2 * Mp - 2 * F) + 0.00002 * sin(Mp - M + 2 * F) - 0.00002 * sin(3 * Mp + M)
    const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F)
    c += q === 1 ? W : -W
  }
  // 行星的摄动，各个月相都一样
  const A = [
    [299.77, 0.107408, 0.000325], [251.88, 0.016321, 0.000165], [251.83, 26.651886, 0.000164], [349.42, 36.412478, 0.000126],
    [84.66, 18.206239, 0.00011], [141.74, 53.303771, 0.000062], [207.14, 2.453732, 0.00006], [154.84, 7.30686, 0.000056],
    [34.52, 27.261239, 0.000047], [207.19, 0.121824, 0.000042], [291.34, 1.844379, 0.00004], [161.72, 24.198154, 0.000037],
    [239.56, 25.513099, 0.000035], [331.55, 3.592518, 0.000023],
  ]
  A.forEach((a, i) => { c += a[2] * sin(a[0] + a[1] * k - (i === 0 ? 0.009173 * T2 : 0)) })
  jde += c
  const ms = (jde - 2440587.5) * DAY
  return ms - deltaT(1970 + ms / (365.2425 * DAY)) * 1000
}

export const PHASES = ['新月', '蛾眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月']
// 北京时间那一天从几点开始（毫秒）
const dayStart = (date) => Date.parse(date + 'T00:00:00+08:00')

// 某个时刻在月相周期里的位置：0 = 朔，0.25 上弦，0.5 望，0.75 下弦（在相邻两个时刻之间按时间平分）
// 返回 { k: 这一轮朔的编号, f: 0…1 }
function where(t) {
  let k = Math.floor(((t - Date.UTC(2000, 0, 6, 18, 14)) / DAY) / 29.530588861)
  while (phaseTime(k + 1) <= t) k++
  while (phaseTime(k) > t) k--
  for (let i = 1; i <= 4; i++) {
    const a = phaseTime(k + (i - 1) / 4), b = phaseTime(k + i / 4)
    if (t < b) return { k, f: (i - 1) / 4 + ((t - a) / (b - a)) / 4 }
  }
  return { k, f: 0.9999 }
}

// 一个日子（'YYYY-MM-DD'，北京时间）的月相：
//   name 名字；f 这天在周期里的位置（0…1，上面那样算）；lit 被照亮的比例（0…1）；waxing 是不是在变圆
//   at 可选：画图用哪个时刻（毫秒），默认这天的晚上八点
export function moonOn(date, at) {
  if (!/^\d{4}-\d\d-\d\d$/.test(String(date || ''))) return null
  const a = dayStart(date), b = a + DAY
  if (!isFinite(a)) return null
  const w = where(a)
  let name = ''
  // 这一天里正好有朔、上弦、望、下弦：就叫它
  for (let i = 0; i <= 4 && !name; i++) {
    const t = phaseTime(w.k + i / 4)
    if (t >= a && t < b) name = PHASES[(i * 2) % 8]
  }
  if (!name) name = PHASES[(Math.floor(w.f * 4) * 2 + 1) % 8]
  const t = at && isFinite(at) ? at : a + 20 * 3600000
  const f = where(t).f
  return { name, f, lit: (1 - Math.cos(2 * Math.PI * f)) / 2, waxing: f < 0.5 }
}

// 画一个月亮（SVG data URI）：亮的部分在右边是渐圆，在左边是渐缺（北半球看到的样子）
export function moonSvg(m, o = {}) {
  const lit = o.lit || '#e6cf9c', dark = o.dark || '#f1efea', line = o.line || '#dcd8cf'
  const r = 48, cx = 50, cy = 50
  const f = m ? m.f : 0.5
  const th = 2 * Math.PI * f // 0 朔 … π 望 … 2π
  const rx = Math.abs(Math.cos(th)) * r
  let path = ''
  const near = (x) => Math.abs(x) < 0.012
  // 名字是新月、满月的那一天，画的也是整个暗的、整个亮的（这一天晚上离朔望只差几个钟头，差的那一点看不出来）
  const name = m ? m.name : ''
  if (name === '新月' || (name !== '满月' && (near(f) || near(1 - f)))) path = ''
  else if (name === '满月' || near(f - 0.5)) path = `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx} ${cy - r}Z`
  else if (f < 0.5) {
    // 渐圆：右半边亮，明暗线在右（蛾眉）或在左（盈凸）
    path = `M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${f < 0.25 ? 0 : 1} ${cx} ${cy - r}Z`
  } else {
    // 渐缺：左半边亮，明暗线在右（亏凸）或在左（残月）
    path = `M${cx} ${cy - r}A${r} ${r} 0 0 0 ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${f < 0.75 ? 0 : 1} ${cx} ${cy - r}Z`
  }
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${dark}" stroke="${line}" stroke-width="0.8"/>` +
    (path ? `<path d="${path}" fill="${lit}"/>` : '') + '</svg>')
}
