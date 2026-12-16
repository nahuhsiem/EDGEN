// 跨界联动：两个空间互相介绍各自的社群，一起办活动。
// 活动按「活动地点」出现在城市地图上；每个人看自己附近 10 公里内的活动。
import { CITIES } from './city'

// 演示里「我」的位置：三江口（正式版用 uni.getLocation）
export const ME_POS = { name: '三江口', x: 52, y: 42, lat: 29.873, lng: 121.553 }
export const RADIUS_KM = 10

// 城市里几个公共的活动地点
export const PLACES = {
  yuehu: { name: '月湖公园', x: 33, y: 55, lat: 29.866, lng: 121.541 },
  bund: { name: '老外滩码头', x: 62, y: 19, lat: 29.884, lng: 121.565 },
  nantang: { name: '南塘老街', x: 42, y: 70, lat: 29.856, lng: 121.548 },
  dongqian: { name: '东钱湖', x: 93, y: 93, lat: 29.770, lng: 121.640 },
  cicheng: { name: '慈城古县城', x: 8, y: 6, lat: 29.982, lng: 121.452 },
}

export function km(a, b) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export const spacePos = (type) => {
  const s = CITIES['宁波'].spaces.find((x) => x.type === type)
  return s ? { x: s.x, y: s.y, lat: s.lat, lng: s.lng } : ME_POS
}

// 示例联动活动（d = 距今天数）。place：某个空间的 type，或 PLACES 的 key
export const SAMPLE_COLLABS = [
  { id: 'x1', hosts: ['gallery', 'bookstore'], title: '纸上展览：带一本书来看展', place: 'gallery', d: 4, time: '15:00', capacity: 20, price: 0,
    desc: '书店选了 12 本和展览有关的书，读者带着书看展，看完交换读后感。两边的社群第一次见面。', going: 11 },
  { id: 'x2', hosts: ['cafe', 'bar'], title: '从咖啡到鸡尾酒：一天的两种杯子', place: 'bar', d: 6, time: '18:30', capacity: 16, price: 88,
    desc: '咖啡主理人做三杯咖啡特调，调酒师接着做三杯咖啡鸡尾酒。熟客坐一排，旁边是另一家的熟客。', going: 9 },
  { id: 'x3', hosts: ['restaurant', 'boutique'], title: '穿着去吃饭：冬至长桌', place: 'restaurant', d: 10, time: '18:00', capacity: 14, price: 268,
    desc: '买手店帮大家搭一套「去吃冬至饭」的衣服，主厨做一桌应季宁波菜。', going: 8 },
  { id: 'x4', hosts: ['bookstore', 'cafe'], title: '月湖边读书，咖啡外带', place: 'yuehu', d: 3, time: '10:00', capacity: 25, price: 0,
    desc: '在湖边铺一块布，各读各的书，十一点交换一句最喜欢的话。咖啡店现场外带。', going: 17 },
  { id: 'x5', hosts: ['bar', 'gallery'], title: '江边夜画', place: 'bund', d: 8, time: '20:00', capacity: 18, price: 0,
    desc: '艺术空间带纸笔，酒吧带热红酒，在老外滩码头画夜里的江。画得好坏都没关系。', going: 6 },
  { id: 'x6', hosts: ['boutique', 'cafe'], title: '南塘周末小市集', place: 'nantang', d: 12, time: '13:00', capacity: 60, price: 0,
    desc: '两家的社群成员都可以摆一个小摊：旧衣、手作、自己烤的饼干。', going: 23 },
  { id: 'x7', hosts: ['gallery', 'restaurant'], title: '东钱湖写生野餐', place: 'dongqian', d: 15, time: '10:30', capacity: 12, price: 128,
    desc: '艺术空间的老师带写生，餐厅准备野餐篮。需要自己去东钱湖。', going: 5 },
  { id: 'x8', hosts: ['bookstore', 'boutique'], title: '慈城旧书与老布', place: 'cicheng', d: 20, time: '14:00', capacity: 20, price: 0,
    desc: '在慈城古县城淘旧书、找老布料，傍晚一起吃一碗年糕汤。', going: 7 },
]

// 别的空间向「我」发来的联动邀请（按当前空间类型）
export const INCOMING = {
  gallery: { from: 'bar', title: '一晚两个社群：艺术空间之夜', idea: '闭馆后在艺术空间办一场小酒会，我们出酒，你们出画，两边各带 8 位社群成员互相认识。' },
  cafe: { from: 'bookstore', title: '咖啡配书：盲选一本书', idea: '书店包好 20 本书放在你店里，点咖啡可以抽一本，读完回书店交流。' },
  restaurant: { from: 'gallery', title: '一道菜一幅画', idea: '主厨按我们展览里的一幅画做一道菜，艺术家来讲画，你来讲菜。' },
  bookstore: { from: 'cafe', title: '早八点的共读', idea: '每周六早上在你的二楼共读一小时，我们带咖啡来。' },
  boutique: { from: 'gallery', title: '穿着去看展', idea: '你帮社群成员搭配看展穿搭，我们开一场专属导览，拍一组照片。' },
  bar: { from: 'restaurant', title: '吃完再喝一杯', idea: '我们的晚宴结束后，客人一起走到你那里喝最后一杯，两边社群坐一桌。' },
}

// ---------- 借空间：没有店的手作人 / 创作者，借空间办自己的活动 ----------
// 每个空间默认可借的时段（主理人可以在「借场地」里改）
export const LENDABLE = {
  gallery: { when: '周二、周三下午', cap: 12, note: '一层展厅有一张 3 米长桌，适合手作、绘画、小型分享。' },
  cafe: { when: '周一店休日、每天 19:00 以后', cap: 10, note: '十个座位，打烊后可以整间用。' },
  restaurant: { when: '周一、周二下午 14:00–17:00', cap: 14, note: '午市和晚市之间空着，厨房可借做烘焙类活动。' },
  bookstore: { when: '周三下午、周日晚上', cap: 16, note: '二楼阅读区，有投影和白板。' },
  boutique: { when: '工作日上午', cap: 8, note: '试衣间外的沙龙区，适合针织、缝补、穿搭类。' },
  bar: { when: '每天 18:00 以前', cap: 14, note: '开门前的吧台和散座，适合品鉴、写作、桌游。' },
}
export const DEFAULT_SPLIT = 50 // 活动发起人拿的比例（%），其余给空间
