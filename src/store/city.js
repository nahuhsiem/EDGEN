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
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
