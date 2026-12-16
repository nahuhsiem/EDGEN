// The Newt 式列表：左边一个大号花体首字母。中文名没有字母，就给常用的名字配一个英文词。
// 找不到的（主理人自己新建的项目），首字母用名字的第一个汉字，宋体大字。
const EN = {
  预约看展: 'Viewing', 私人导览: 'Private Tour', 订座: 'Seat', '包场 / 小型聚会': 'Gathering', 订位: 'Table', 包间: 'Private Room',
  阅读座位: 'Reading Seat', '场地预约（读书会 / 小型分享）': 'Salon', 私人试穿: 'Fitting', 造型咨询: 'Styling', '卡座 / 包场': 'Booth',
  艺术空间: 'Art Space', 咖啡店: 'Café', 餐厅: 'Restaurant', 独立书店: 'Bookstore', 买手店: 'Boutique', 酒吧: 'Bar',
}
const clean = (name) => String(name || '').replace(/（示例.*?）|（示例）|（测试版本）/g, '').trim()
export const enOf = (name) => EN[clean(name)] || EN[name] || ''
export function initialOf(name, en) {
  const e = en || enOf(name)
  if (e) return { ch: e[0].toUpperCase(), script: true, en: e }
  return { ch: clean(name).slice(0, 1), script: false, en: '' }
}
