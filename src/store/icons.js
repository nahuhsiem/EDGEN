// 底栏图标（实心，跟 The Newt 一样：选中藏青，没选中灰）
import { svgUri } from './svguri'
const P = {
  // 宁波：罗盘里一颗四角星
  map: (c) => `<circle cx="12" cy="12" r="10" fill="${c}"/><path d="M12 4.6l1.9 5.5 5.5 1.9-5.5 1.9-1.9 5.5-1.9-5.5-5.5-1.9 5.5-1.9z" fill="#fff"/>`,
  // 空间：带拱门的小房子
  home: (c) => `<path d="M3.5 21.5V9.6L12 3l8.5 6.6v11.9h-5.6v-5.2a2.9 2.9 0 0 0-5.8 0v5.2z" fill="${c}"/>`,
  // 小组：两个人
  group: (c) => `<circle cx="8.6" cy="8" r="3.4" fill="${c}"/><circle cx="16.2" cy="9" r="2.8" fill="${c}"/><path d="M2.4 20.5c0-4 2.8-6.6 6.2-6.6s6.2 2.6 6.2 6.6z" fill="${c}"/><path d="M15.6 20.5c0-2.4-.7-4.3-1.9-5.6.7-.4 1.6-.7 2.5-.7 2.9 0 5.4 2.3 5.4 6.3z" fill="${c}"/>`,
  // 邀约：一张票
  yue: (c) => `<path d="M3 7.2A1.7 1.7 0 0 1 4.7 5.5h14.6A1.7 1.7 0 0 1 21 7.2v2.6a2.3 2.3 0 0 0 0 4.4v2.6a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 16.8v-2.6a2.3 2.3 0 0 0 0-4.4z" fill="${c}"/><path d="M15 6.6v10.8" stroke="#fff" stroke-width="1.2" stroke-dasharray="1.6 1.6"/>`,
  // 我的：圆里一个人
  me: (c) => `<circle cx="12" cy="12" r="10" fill="${c}"/><circle cx="12" cy="9.6" r="3.3" fill="#fff"/><path d="M5.9 18.6c1.3-2.6 3.6-4 6.1-4s4.8 1.4 6.1 4a8.2 8.2 0 0 1-12.2 0z" fill="#fff"/>`,
}
export const tabIcon = (k, on) => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${P[k](on ? '#12365a' : '#8d8d8d')}</svg>`)
