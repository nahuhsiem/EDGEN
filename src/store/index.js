// 数据层：每一处改动都先记在本机（小程序 storage / 浏览器 localStorage），断网也能用。
// 0.19 起，真实空间的资料、活动和报名名单还会同步到微信云开发：这里只负责「排一条待发的改动」（markOp），
// 发出去、取回来都在 sync.js。网页演示和示例空间不连云。
import { reactive, watch, computed } from 'vue'
import { TEMPLATES, TYPE_KEYS, SAMPLE_TAG, typeTag } from './templates'
import { NEARBY, RECIPES, MUTUAL, OFFERS } from './extras'
import { SAMPLE_COLLABS, INCOMING, PLACES, ME_POS, RADIUS_KM, km, spacePos, LENDABLE, DEFAULT_SPLIT } from './collab'
import { CITIES } from './city'
import { unpackCard, cardPath } from './share'
import { cloudOn, shareImage } from './cloud'
import { G, forgetGroup } from './gcache'
import { miniOf } from './mini'
import { mineOf, setMine, rowAnswer } from './answers'
import { art } from './art'

const KEY = 'edgen-v8'
let seq = Date.now()
const uid = (p) => `${p}${(seq++).toString(36)}`
const code6 = () => String(Math.floor(100000 + Math.random() * 900000))
const daysFromNow = (d, hh = '19:00') => {
  const t = new Date(Date.now() + d * 86400000)
  const pad = (n) => String(n).padStart(2, '0')
  return { date: `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`, time: hh }
}

// 从今天起第 n 个营业日（n 为负数时往前数），返回 YYYY-MM-DD
export function nextOpenDate(openDays, n) {
  const step = n < 0 ? -1 : 1
  let t = new Date(), left = Math.abs(n)
  while (!openDays.includes(t.getDay())) t = new Date(t.getTime() + step * 86400000)
  while (left > 0) {
    t = new Date(t.getTime() + step * 86400000)
    if (openDays.includes(t.getDay())) left--
  }
  return ymd(t)
}
export const ymd = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`

function seedGroup(type, tpl, events) {
  const past = events.find((e) => e.id === 'e0')
  const topics = [
    { id: 't1', kind: 'weekly', title: tpl.weeklyQ, desc: '主理人的本周一问，随手答就好。', at: daysFromNow(-1).date },
    { id: 't2', kind: 'event', eventId: 'e0', title: `${qt(past.title)}现场`, desc: '活动结束后自动开的照片墙。', at: past.date },
    ...tpl.sampleTopics.map((t, i) => ({ id: `t${i + 3}`, kind: 'theme', title: t, desc: '', at: daysFromNow(-6 - i).date })),
  ]
  const authors = ['m1', 'm3', 'm2', 'm5', 'owner', 'm7', 'm4', 'm6']
  const ratios = [1.25, 1, 1.4, 1.1, 1.3, 0.9, 1.2, 1.35]
  const posts = authors.map((a, i) => ({
    id: `p${i + 1}`,
    topicId: topics[i % topics.length].id,
    authorId: a,
    text: a === 'owner' ? '谢谢大家这个月的陪伴。下周有新东西到，先在这里说一声。' : tpl.samplePosts[i % tpl.samplePosts.length],
    images: [{ seed: `${type}-${i}`, ratio: ratios[i] }, ...(i % 3 === 0 ? [{ seed: `${type}-${i}b`, ratio: ratios[i] }] : [])],
    likes: ['m1', 'm2', 'm3', 'm4', 'm6', 'm8', 'owner'].slice(0, (i * 3) % 7 + 1),
    comments: i % 2 === 0 ? [
      { id: `c${i}a`, authorId: 'm2', text: '好喜欢这张！', at: daysFromNow(-1).date },
      { id: `c${i}b`, authorId: 'owner', text: '谢谢你来～下次给你留位置。', replyTo: 'm2', at: daysFromNow(0).date },
    ] : [],
    featured: i === 0 || i === 5,
    hidden: false,
    at: daysFromNow(-i).date,
  }))
  return { topics, posts }
}

const NAMES = ['林晓雯', '陈一舟', '周可', '王思远', '徐静', '应家豪', '俞佳', '胡晨', '邵雨桐', '史蔚然', '张默', '孙乐怡']

// 哪些空间默认是「预约制」：不预约不能进门
const APPT = { gallery: true, boutique: true, bookstore: false, cafe: false, restaurant: true, bar: false }
// 示例空间第一场的留念票：价钱、含什么
const KEEPSAKE = {
  gallery: { price: 68, what: '一张这次展览的小版画，和一份展览手册' },
  cafe: { price: 69, what: '杯测后带走一包 100 克的新豆，和一张手写的风味卡' },
  restaurant: { price: 458, what: '主厨手写的这晚的菜单，和一小罐自家腌的冬菜' },
  bookstore: { price: 48, what: '这本书一册，夹着当天的手写书签' },
  boutique: { price: 88, what: '一只手缝的小布袋，装着新系列的面料小样' },
  bar: { price: 228, what: '一只刻了当天日期的品鉴杯，带走' },
}
const NOTE = {
  gallery: '本空间为预约制。请按预约时间到达，迟到 15 分钟以上时段会顺延给下一位。展厅内可拍照，请勿使用闪光灯。',
  cafe: '座位保留 15 分钟。临时有事请在小程序里取消，把位置留给别人。',
  restaurant: '本店为预约制，每晚只做少量的桌。忌口和过敏请写在备注里；需要改期请提前一天说。',
  bookstore: '二楼阅读座位可预约，安静区域请把手机调成静音。',
  boutique: '本店为预约制，一次只接待一组客人。写下想看的品牌或尺码，我们会提前备好。',
  bar: '吧台座位保留 20 分钟。未满 18 岁请勿预约。',
}

const placeOf = (place) => (PLACES[place] ? { placeName: PLACES[place].name, ...PLACES[place] } : { placeName: TEMPLATES[place].space.name.replace(/（.*）/, ''), ...spacePos(place) })
function seedCollabs(type) {
  const list = SAMPLE_COLLABS.map((c) => ({ ...c, ...placeOf(c.place), date: daysFromNow(c.d).date, status: 'open', joined: [] }))
  const inc = INCOMING[type]
  list.push({ id: 'xin', hosts: [inc.from, type], title: inc.title, desc: inc.idea, place: type, ...placeOf(type), date: daysFromNow(9).date, time: '19:00', capacity: 16, price: 0, going: 0, status: 'incoming', joined: [] })
  return list
}

function seedHostApps(type) {
  const other = type === 'bookstore' ? 'cafe' : 'bookstore'
  const at = (s) => ({ ts: daysFromNow(-1).date, ...s })
  return [
    { id: 'h1', by: 'm4', space: type, title: '针织入门：织一条冬天的围巾', skill: '针织', date: daysFromNow(8).date, time: '14:00', capacity: 8, price: 128,
      split: DEFAULT_SPLIT, note: '我自带毛线和棒针，空间只需要一张长桌和热水。', status: 'applied', log: [at({ who: 'host', text: '提出申请，分成 50 / 50' })] },
    { id: 'h0', by: 'm6', space: other, title: '手工书装帧：做一本自己的笔记本', skill: '手工', date: daysFromNow(5).date, time: '15:00', capacity: 10, price: 98,
      split: 60, note: '', status: 'agreed', going: 7, log: [at({ who: 'host', text: '提出申请，分成 50 / 50' }), at({ who: 'space', text: '空间提议：你 60%，空间 40%（材料是你出的）' }), at({ who: 'host', text: '同意' })] },
  ]
}

function seed(type) {
  const tpl = TEMPLATES[type]
  const members = NAMES.map((name, i) => ({
    id: `m${i + 1}`,
    name,
    phone: `138${String(5740000 + i * 137).padStart(8, '0')}`,
    wechat: `wx_${i + 1}`,
    tier: tpl.tiers[i < 2 ? 2 : i < 5 ? 1 : 0],
    tags: [tpl.tags[i % tpl.tags.length], ...(i % 3 === 0 ? [tpl.tags[(i + 2) % tpl.tags.length]] : [])],
    notes: i === 0 ? '最早的一批社群成员，常带朋友来。' : '',
    joinedAt: daysFromNow(-120 + i * 9).date,
    referredBy: i === 0 || i === 1 ? 'ch_store' : i < 6 ? 'm1' : i < 9 ? 'm2' : 'ch_xhs',
    inviteCode: `m${i + 1}`,
    visits: 18 - i,
    spend: Math.max(0, 6000 - i * 480),
    extra: {},
    offers: i % 2 === 0 ? [OFFERS[(i / 2) % OFFERS.length], ...(i === 0 ? [OFFERS[2]] : [])] : [],
  }))
  // 每位成员在别的空间留下的足迹（演示数据）：去过哪里、参加过什么
  const O = TYPE_KEYS.filter((t) => t !== type)
  const fp = (t, kind, d) => ({ type: t, kind, title: kind === '活动' ? TEMPLATES[t].sampleEvents[0].title : TEMPLATES[t].bookingTypes[0].name, date: daysFromNow(d).date })
  const TRAILS = { m1: [fp(O[0], '活动', -12), fp(O[1], '预约', -20)], m2: [fp(O[2], '预约', -8)], m3: [fp(O[0], '活动', -12)], m5: [fp(O[3], '活动', -15)], m4: [fp(O[4], '活动', -6)], m8: [fp(O[1], '活动', -3)] }
  members.forEach((m) => (m.trail = TRAILS[m.id] || []))
  members[0].extra[tpl.fields[0].key] = '偏好安静、小而精的内容'
  const channels = [
    { code: 'ch_store', label: '门店海报二维码' },
    { code: 'ch_xhs', label: '小红书主页链接' },
  ]
  const events = tpl.sampleEvents.map((e, i) => ({
    id: `e${i + 1}`,
    ...e,
    ...daysFromNow(i * 5 + 3, i ? '15:00' : '19:00'),
    allowPlusOne: true,
    registrations: [],
  }))
  events.push({ id: 'e0', title: '社群小聚', place: '店内', capacity: 20, membersOnly: true, price: 0, desc: '上次的小聚，谢谢每一位来的人。', ...daysFromNow(-9, '19:00'), allowPlusOne: true,
    registrations: ['m1', 'm2', 'm3', 'm5', 'm7', 'm10'].map((m) => ({ memberId: m, plusOne: false, status: 'confirmed', code: code6(), checkedIn: true })) })
  events.push({ id: 'e00', title: '附近散步', place: '店门口集合', capacity: 12, membersOnly: false, price: 0, desc: '主理人带大家走了一圈附近。', ...daysFromNow(-30, '16:00'), allowPlusOne: false,
    registrations: ['m1', 'm3', 'm4', 'm7', 'm9', 'm10'].map((m) => ({ memberId: m, plusOne: false, status: 'confirmed', code: code6(), checkedIn: true })) })
  // 那次散步，主理人已经送过月光标本（0.24 起）：社群成员的「我的标本」里一打开就有一份
  { const e = events[events.length - 1], t = Date.parse(`${e.date}T20:00:00+08:00`)
    e.keep = { photo: art(`${type}-walk`, type, 1), line: '那天走得很慢，谢谢你们陪我看附近。', notes: { m10: '你一路在拍落叶。下次散步，等你带照片来。' },
      to: e.registrations.map((r) => r.memberId), hid: [], at: t, upd: t } }
  // 第一个活动预置一些报名，第二个活动接近满员
  ;['m1', 'm2', 'm3', 'm4', 'm6'].forEach((m, i) =>
    events[0].registrations.push({ memberId: m, plusOne: i % 2 === 0, status: 'confirmed', code: code6(), checkedIn: false })
  )
  // 第一场演示「这场适合谁」和报名时的问题（0.24 起），前三位写了回答（只有主理人看得到）
  Object.assign(events[0], { suit: '一个人来也不尴尬', ask: '最近什么事让你开心？' })
  ;['上周第一次自己烤了面包，居然成功了。', '换了新工作，离这里很近。', '想认识几个周末能一起出门的人。'].forEach((t, i) => { events[0].registrations[i].ans = t })
  // 第一场也演示留念票（0.24 起）：两位选了，一位已经付过
  events[0].kp = { ...KEEPSAKE[type], n: 6 }
  Object.assign(events[0].registrations[0], { kp: 1, paid: 1 })
  events[0].registrations[3].kp = 1
  const cap2 = events[1].capacity
  members.slice(0, Math.min(cap2, 9)).forEach((m) =>
    events[1].registrations.push({ memberId: m.id, plusOne: false, status: 'confirmed', code: code6(), checkedIn: false })
  )
  const bookingTypes = tpl.bookingTypes.map((b, i) => ({ id: `b${i + 1}`, enabled: true, advanceHours: 2, horizonDays: 14, ...b, slots: [...b.slots] }))
  const bookings = []
  const mk = (typeIdx, dayOff, slotIdx, memberIdx, party, status, note = '') => {
    const bt = bookingTypes[typeIdx]
    const date = nextOpenDate(tpl.openDays, dayOff)
    bookings.push({ id: `k${bookings.length + 1}`, typeId: bt.id, date, time: bt.slots[slotIdx % bt.slots.length], party: Math.min(party, bt.maxParty), memberId: `m${memberIdx}`, note, status, at: daysFromNow(-1).date })
  }
  mk(0, 0, 2, 1, 2, 'confirmed', '靠窗位置')
  mk(0, 0, 2, 4, 1, 'confirmed')
  mk(0, 0, 3, 5, 3, 'confirmed')
  mk(0, 1, 1, 2, 2, 'confirmed')
  mk(0, -3, 1, 6, 2, 'arrived')
  mk(0, -3, 2, 7, 1, 'noshow')
  mk(1, 1, 0, 3, 2, 'pending', '想看一下新作品')
  mk(1, 2, 1, 8, 4, 'pending')
  // 一条「再商量」的请求，一条主理人提议改时间的预约
  bookings.push({ id: `k${bookings.length + 1}`, typeId: bookingTypes[bookingTypes.length - 1].id, date: nextOpenDate(tpl.openDays, 3), time: '再商量', party: 2, memberId: 'm9', note: '下周末下午都可以，想带外地来的朋友', status: 'pending', ownerMsg: '', proposal: null, at: daysFromNow(0).date })
  { const bt = bookingTypes[0]; bookings.push({ id: `k${bookings.length + 1}`, typeId: bt.id, date: nextOpenDate(tpl.openDays, 1), time: bt.slots[0], party: 2, memberId: 'm10', note: '', status: 'proposed', ownerMsg: '那天上午有布展，下午人少更舒服，可以吗？', proposal: { date: nextOpenDate(tpl.openDays, 1), time: bt.slots[Math.min(4, bt.slots.length - 1)] }, at: daysFromNow(-1).date }) }
  return {
    type,
    openDays: [...tpl.openDays],
    bookingTypes,
    bookings,
    space: { ...tpl.space, city: '宁波', appointmentOnly: APPT[type], bookingNote: NOTE[type], address: tpl.space.district },
    role: 'owner', // owner | member | guest
    meId: 'm10', // 社群成员视角下的「我」
    members,
    channels,
    events,
    announcements: [
      { id: 'a1', title: '本月安排', body: `欢迎来到${tpl.space.name}的社群。之后的${tpl.eventWord}、上新和临时变动都会在这里发，不用再翻群聊。`, pinned: true, at: daysFromNow(-2).date },
      { id: 'a2', title: '营业时间调整', body: `近期营业时间：${tpl.space.hours}。`, pinned: false, at: daysFromNow(-6).date },
    ],
    yueTab: 'booking',
    nearby: NEARBY[type].list.map((n, i) => ({ id: `n${i + 1}`, by: 'owner', ...n })),
    walk: { ...NEARBY[type].walk, stops: [...NEARBY[type].walk.stops] },
    intros: [{ id: 'i1', a: 'm3', b: 'm7', why: '上次散步一直走在最后，一个爱做饭一个爱画画，聊得停不下来。', at: daysFromNow(-5).date, met: true }],
    collabs: seedCollabs(type),
    lend: { enabled: true, ...LENDABLE[type] },
    hostApps: seedHostApps(type),
    cityJoined: {},
    scanned: {}, // 在店里扫「得月码」进来的空间
    ...seedBlind(type),
    mutual: MUTUAL.map((u) => ({ ...u, at: daysFromNow(u.at).date })),
    ...seedGroup(type, tpl, events),
  }
}

function load() {
  try {
    const raw = uni.getStorageSync(KEY)
    if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (e) {}
  return seed('gallery')
}

export const state = reactive(load())
watch(state, (v) => { try { uni.setStorageSync(KEY, JSON.stringify(v)) } catch (e) {} }, { deep: true })

// 字体风格（演示）：cute（现为「高级」）= 细宋体 + Instrument Serif；warm = 宋体 + Jost
if (!state.font) state.font = 'cute'
if (!state.scanned) state.scanned = {}
if (!state.boxes) Object.assign(state, seedBlind(state.type))
// 跨空间保留的东西：收起来的其他空间、拼图的先后、报名时填过的名字
// 0.18 之前存下的数据里没有 g：升级后第一次打开先回入口页，让人看见「添加我的空间」（示例数据原样留着）
if (!state.g) { state.g = { shelf: {}, pieces: [], profile: { name: '', phone: '' } }; state.entered = false }
// 等着发到云上的改动（见下面的 markOp）。上次没发完就关掉了小程序的，这次接着发
if (!state.g.out) state.g.out = []
state.g.out.forEach((o) => { if (o.fly) delete o.fly })
watch(() => state.font, (f) => { if (typeof document !== 'undefined') document.documentElement.dataset.font = f }, { immediate: true })
export const tpl = computed(() => TEMPLATES[state.type])
export const isOwner = computed(() => state.role === 'owner')
export const me = computed(() => (state.role === 'member' ? state.members.find((m) => m.id === state.meId) : null))

export function resetDemo(type = state.type) {
  const keep = { font: state.font, entered: state.entered, g: state.g }
  const fresh = seed(type)
  Object.keys(state).forEach((k) => delete state[k])
  Object.assign(state, fresh, keep)
}

export const memberById = (id) => state.members.find((m) => m.id === id)
export const eventById = (id) => state.events.find((e) => e.id === id)

// ---------- 云同步：排队 ----------
// 开通云开发以后，主理人和客人的每一处改动照旧先记在本机，同时在 state.g.out 里排一条「待发」。
// 这里只排队，不碰网络；sync.js 按顺序把它们发出去，发不出去就留着，下次再发。
// 一条待发的改动：{ k, t, sid, eid?, rid?, on? }
//   space / event / join：只是「这样东西变了」的记号，内容等发送的那一刻再取，所以同一样东西排一条就够；
//   add / remove / check（主理人改名单）、quit（客人取消）、delEvent / delSpace：一条是一条。
let kick = null
export const onMark = (fn) => { kick = fn }
const MARKS = ['space', 'event', 'join', 'ans']
export function markOp(op) {
  // 「用朋友的眼睛看」是假扮的，网页演示没有云：都不排
  if (!cloudOn() || state.preview) return
  const out = state.g.out
  const dup = MARKS.includes(op.t) && out.some((o) => !o.fly && o.t === op.t && o.sid === op.sid && o.eid === op.eid)
  if (!dup) out.push({ k: uid('o'), ...op })
  if (kick) kick()
}
// 拿掉还没发出去的改动（正在路上的那一条不动，它回来以后自己会收尾）
export function dropOps(test) {
  const out = state.g.out
  for (let i = out.length - 1; i >= 0; i--) if (!out[i].fly && test(out[i])) out.splice(i, 1)
}
const ownReal = () => state.kind === 'own' && !state.preview
// 名单上每一行在云上的编号（主理人这边记的行由手机起，客人自己报名的行由云端起）
export const newRid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

export function referrerLabel(code) {
  if (!code) return '直接加入'
  const ch = state.channels.find((c) => c.code === code)
  if (ch) return ch.label
  const m = state.members.find((x) => x.inviteCode === code)
  if (m) return `${m.name} 邀请`
  return code.startsWith('by:') ? `${code.slice(3)} 转发来的` : '未知来源'
}

export function referredMembers(member) {
  return state.members.filter((m) => m.referredBy === member.inviteCode)
}

// ---------- 活动与报名 ----------
export const seatsUsed = (ev) =>
  ev.registrations.filter((r) => r.status === 'confirmed').reduce((s, r) => s + 1 + (r.plusOne ? 1 : 0), 0)
export const waitlist = (ev) => ev.registrations.filter((r) => r.status === 'waitlist')
export const myReg = (ev, memberId) => ev.registrations.find((r) => r.memberId === memberId)

// kp = 选了留念票（0.24 起；这场提供的话）
export function register(ev, memberId, plusOne, kp) {
  if (myReg(ev, memberId)) return { ok: false, msg: '已经报过名了' }
  const need = 1 + (plusOne ? 1 : 0)
  const full = seatsUsed(ev) + need > ev.capacity || waitlist(ev).length > 0
  const reg = { memberId, plusOne: !!plusOne, status: full ? 'waitlist' : 'confirmed', code: code6(), checkedIn: false }
  const gone = kp && ev.kp ? kpWant(ev, reg) : false
  ev.registrations.push(reg)
  return { ok: true, reg, kpGone: gone, msg: full ? '名额已满，已加入候补' : gone ? '报上了，留念票刚好没有了' : '报名成功' }
}

// ---------- 留念票（0.24 起） ----------
// ev.kp = { price, what, n }：普通票之外的另一种票，主理人定价钱、含什么（60 字）、一共几张。没有 = 不提供。
// 名单上一行：kp = 拿着一张；kw = 在候补、想要（补上的时候还有才算）；kx = 想要、但轮到 TA 时没有了（这次是普通票）；
// paid = 主理人记下付过了；gave = 主理人记下留念的东西给了。一次报名最多一张，带来的朋友按普通票。
// 规矩和云上一样（cloudfunctions/wm/core.js 的 kpWant / kpPlace / kpSet / ownerMark）；连着云的真实空间以云上为准
export const kpHeld = (ev) => (ev.registrations || []).filter((r) => r.kp).length
// 留念票还有没有（只说有没有，不说还剩几张）。朋友的手机只知道自己那一行：按云上说的；主理人、示例空间按名单数
export function kpLeft(ev) {
  if (!ev || !ev.kp) return false
  if (state.preview) {
    const own = state.g.shelf[state.sid]
    const e = own && (own.events || []).find((x) => x.id === ev.id)
    return e ? kpHeld(e) < ev.kp.n : true
  }
  if (state.kind === 'remote') return !(ev.seats && ev.seats.kpLeft === 0)
  return kpHeld(ev) < ev.kp.n
}
// 新的一行想要留念票：确认了的还有就给（没有了就记下没轮上，回答 true）；候补的只记下想要
function kpWant(ev, r) {
  if (r.status === 'waitlist') { r.kw = 1; return false }
  if (kpLeft(ev)) { r.kp = 1; return false }
  r.kx = 1
  return true
}
// 候补补上的这一刻：想要的，还有就给
function kpPlace(ev, r) {
  if (!r.kw) return
  delete r.kw
  if (!ev.kp) return
  if (kpHeld(ev) < ev.kp.n) { r.kp = 1; delete r.kx } else r.kx = 1
}
// 价钱怎么写
export const yuan = (n) => (Number(n) > 0 ? '¥' + Number(n) : '免费')
// 一次报名一共多少：自己那张（留念票或者普通票），加上带来的朋友（按普通票）
export const totalOf = (ev, kp, plusOne) => (kp && ev.kp ? Number(ev.kp.price) || 0 : Number(ev.price) || 0) + (plusOne ? Number(ev.price) || 0 : 0)
export const regTotal = (ev, reg) => totalOf(ev, !!(reg && reg.kp), !!(reg && reg.plusOne))
// 名单上一行是哪种票（给主理人看）
export const kpKind = (r) => (r.kp ? '留念票' : r.kw ? '候补 · 想要留念票' : '普通票')
const KP_NO = { kpgone: '留念票没有了', paid: '主理人已经记下付过钱了。要换票，先跟 TA 说一声', started: '活动已经开始，不能再换了', nokp: '主理人把留念票关掉了', noreg: '报名还没到主理人那里，过一会儿再换' }
export const kpRefused = (code) => KP_NO[code] || '没换成，过一会儿再试'
// 客人：换成留念票（候补中的只是记下「补上时想要」），或者换回普通票。活动开始以后、主理人记过付款的不能自己换
export function setMyKp(ev, on) {
  const reg = ev && me.value ? myReg(ev, me.value.id) : null
  if (!reg) return { ok: false, msg: '先报名' }
  if (reg.kpNo) delete reg.kpNo
  if (hasStarted(ev)) return { ok: false, msg: KP_NO.started }
  if (on) {
    if (!ev.kp) return { ok: false, msg: KP_NO.nokp }
    if (reg.kp || (reg.status === 'waitlist' && reg.kw)) return { ok: true, msg: '' }
    if (reg.paid || reg.gave) return { ok: false, msg: KP_NO.paid }
    if (reg.status === 'waitlist') { reg.kw = 1; delete reg.kx }
    else if (!kpLeft(ev)) return { ok: false, msg: KP_NO.kpgone }
    else { reg.kp = 1; delete reg.kw; delete reg.kx }
  } else {
    if (!reg.kp && !reg.kw && !reg.kx) return { ok: true, msg: '' }
    if (reg.kp && (reg.paid || reg.gave)) return { ok: false, msg: KP_NO.paid }
    delete reg.kp; delete reg.kw; delete reg.kx
  }
  // 连着云：告诉云端（报名本身还排着没发的话，报名那一条发的时候会带上，不用另发）
  if (answersOnCloud() && state.kind === 'remote' && !state.g.out.some((o) => o.t === 'join' && o.sid === state.sid && o.eid === ev.id)) {
    dropOps((o) => o.t === 'kpset' && o.sid === state.sid && o.eid === ev.id)
    markOp({ t: 'kpset', sid: state.sid, eid: ev.id, on: !!on })
  }
  return { ok: true, msg: !on ? '换回普通票了' : reg.status === 'waitlist' ? '记下了：补上的时候还有，就是留念票' : '换成留念票了' }
}
// 主理人：在名单上记一笔。f = 'paid' 付过了、'gave' 留念的东西给了、'kp' 这一位拿留念票还是普通票
export function markReg(ev, reg, f, on) {
  if (!ev || !reg) return { ok: false, msg: '' }
  on = !!on
  if (f === 'paid') { if (on) reg.paid = 1; else delete reg.paid }
  else if (f === 'gave') {
    if (on && !reg.kp) return { ok: false, msg: '这位是普通票' }
    if (on) reg.gave = 1; else delete reg.gave
  } else if (f === 'kp') {
    if (on) {
      if (!ev.kp) return { ok: false, msg: '这场没有留念票' }
      if (reg.kp || (reg.status === 'waitlist' && reg.kw)) return { ok: true, msg: '' }
      if (reg.status === 'waitlist') { reg.kw = 1; delete reg.kx }
      else if (kpHeld(ev) >= ev.kp.n) return { ok: false, msg: '留念票没有了。可以在「编辑」里多给几张' }
      else { reg.kp = 1; delete reg.kw; delete reg.kx }
    } else { delete reg.kp; delete reg.kw; delete reg.kx; delete reg.gave }
  } else return { ok: false, msg: '' }
  if (ev.kpNo) delete ev.kpNo
  if (ownReal()) {
    if (!reg.rid) reg.rid = newRid()
    dropOps((o) => o.t === 'mark' && o.sid === state.sid && o.eid === ev.id && o.rid === reg.rid && o.f === f)
    markOp({ t: 'mark', sid: state.sid, eid: ev.id, rid: reg.rid, f, on })
  }
  return { ok: true, msg: '' }
}

// ---------- 报名时的那个问题（0.24 起） ----------
// 活动几点开始（毫秒）。日期和时间都按北京时间，和云上一样
export const startAt = (ev) => Date.parse(`${ev.date}T${ev.time || '00:00'}:00+08:00`)
export const hasStarted = (ev) => !!ev && Date.now() >= startAt(ev)
// 连着云的真实空间里，回答经云端到主理人手上（另存在 answers.js）；示例空间、「用朋友的眼睛看」、没连云的时候，就记在名单那一行上
const answersOnCloud = () => (state.kind === 'own' || state.kind === 'remote') && !state.preview && cloudOn()
// 名单上一行的回答（主理人看的，或者我自己的）
export function answerOf(ev, reg) {
  if (!ev || !reg) return ''
  if (answersOnCloud()) {
    if (state.kind === 'own') return rowAnswer(state.sid, ev.id, reg.rid)
    if (reg.memberId === state.meId) { const m = mineOf(state.sid, ev.id); return m ? m.t : '' }
    return ''
  }
  return reg.ans || ''
}
// 我的回答这会儿的样子：st '' 好了、'up' 还在发、'no' 没送到（why：risky / started / noask / old ……）
export function myAnswerState(ev) {
  if (!ev || !answersOnCloud() || state.kind !== 'remote') return { st: '', why: '' }
  const m = mineOf(state.sid, ev.id)
  return m ? { st: m.st || '', why: m.why || '' } : { st: '', why: '' }
}
// 写下（或者改）我的回答。空的 = 不答了。活动开始以后不能再改
export function setMyAnswer(ev, text) {
  const reg = ev && me.value ? myReg(ev, me.value.id) : null
  if (!reg) return { ok: false, msg: '先报名' }
  if (hasStarted(ev)) return { ok: false, msg: '活动已经开始，回答不能再改了' }
  text = Array.from(String(text || '').trim()).slice(0, 100).join('')
  if (answersOnCloud() && state.kind === 'remote') {
    setMine(state.sid, ev.id, text, 'up')
    markOp({ t: 'ans', sid: state.sid, eid: ev.id })
  } else if (text) reg.ans = text
  else delete reg.ans
  return { ok: true, msg: text ? '记下了' : '不答也没关系' }
}

export function cancel(ev, memberId) {
  const i = ev.registrations.findIndex((r) => r.memberId === memberId)
  if (i < 0) return
  const rid = ev.registrations[i].rid
  ev.registrations.splice(i, 1)
  promoteWaitlist(ev)
  if (ownReal()) {
    // 主理人拿掉一行：云上那一行也拿掉（这一行还没来得及发上去的改动就不用发了）
    if (rid) { dropOps((o) => o.sid === state.sid && o.eid === ev.id && o.rid === rid); markOp({ t: 'remove', sid: state.sid, eid: ev.id, rid }) }
  } else if (state.kind === 'remote' && memberId === state.meId) {
    // 客人自己取消：告诉云端，位置让给候补的人（还没发出去的换票也不用发了）
    dropOps((o) => (o.t === 'join' || o.t === 'kpset') && o.sid === state.sid && o.eid === ev.id)
    markOp({ t: 'quit', sid: state.sid, eid: ev.id })
  }
}

// 有人取消后，按候补顺序补位（放得下才补，不跳队）
// 候补里想要留念票的，补上的时候还有才给
export function promoteWaitlist(ev) {
  for (const r of ev.registrations) {
    if (r.status !== 'waitlist') continue
    if (seatsUsed(ev) + 1 + (r.plusOne ? 1 : 0) <= ev.capacity) { r.status = 'confirmed'; kpPlace(ev, r) }
    else break
  }
}

export function checkInByCode(ev, code) {
  return checkInReg(ev.registrations.find((x) => x.code === String(code).trim()), ev)
}
// 名单上点「手动签到」：按这一行签，不按票号找（万一两张票撞了号也不会签错人）
export function checkInReg(r, ev) {
  if (!r) return { ok: false, msg: '没有找到这张票' }
  if (r.status !== 'confirmed') return { ok: false, msg: '这位还在候补中' }
  // reg 带回去：签到页把这位的名字和报名时的回答放在眼前，好打招呼
  if (r.checkedIn) return { ok: false, msg: `${memberById(r.memberId)?.name} 已签到过`, reg: r }
  r.checkedIn = true
  const m = memberById(r.memberId)
  if (m) m.visits += 1
  // 这一行还没有云上的编号 = 整场活动还没传上去，到时候「已签到」会跟着名单一起传
  if (ownReal() && ev && r.rid) markOp({ t: 'check', sid: state.sid, eid: ev.id, rid: r.rid, on: true })
  return { ok: true, msg: `${m?.name || ''} 签到成功${r.plusOne ? '（+1）' : ''}`, reg: r }
}

export function addEvent(data) {
  const ev = { id: uid('e'), registrations: [], ...data }
  state.events.push(ev)
  if (ownReal()) markOp({ t: 'event', sid: state.sid, eid: ev.id })
  return ev
}
export function updateEvent(ev, data) {
  Object.assign(ev, data)
  // 留念票关掉了：候补里「想要」、「没轮上」的记号都不用了
  if (!ev.kp) ev.registrations.forEach((r) => { delete r.kw; delete r.kx })
  promoteWaitlist(ev) // 名额调大了，候补的人顺序补上
  if (ownReal()) markOp({ t: 'event', sid: state.sid, eid: ev.id })
  return ev
}
export function removeEvent(id) {
  const i = state.events.findIndex((e) => e.id === id)
  if (i >= 0) state.events.splice(i, 1)
  state.topics = (state.topics || []).filter((t) => t.eventId !== id)
  if (ownReal()) { dropOps((o) => o.sid === state.sid && o.eid === id); markOp({ t: 'delEvent', sid: state.sid, eid: id }) }
}
// 主理人手动记一笔：微信里说要来的人
export const addMember = (f) => newMemberIn(state, f)
// w = 记在哪个空间的名单上（不一定是正开着的那个：云上取回来的名单，可能属于收起来的空间）
export function newMemberIn(w, { name, phone = '', notes = '', referredBy = '', joinedAt = '' }) {
  const id = uid('m')
  const m = { id, name: String(name).trim(), phone, wechat: '', tier: TEMPLATES[w.type].tiers[0], tags: [], notes, joinedAt: joinedAt || ymd(new Date()), referredBy, inviteCode: id, visits: 0, spend: 0, extra: {}, offers: [], trail: [] }
  w.members.push(m)
  // 之前有人是「这个名字转发来的」，那时名单上还没有这个人：现在连到这个人身上，TA 带来了谁才数得对
  w.members.forEach((x) => { if (x.id !== id && x.referredBy === 'by:' + m.name) x.referredBy = id })
  return w.members[w.members.length - 1]
}
// 从名单里删掉一位：报名一起拿掉（空出来的位置给候补），牵线记录也清掉
export function removeMember(id) {
  state.events.forEach((e) => { if (myReg(e, id)) cancel(e, id) })
  state.intros = (state.intros || []).filter((i) => i.a !== id && i.b !== id)
  const i = state.members.findIndex((m) => m.id === id)
  if (i >= 0) state.members.splice(i, 1)
  if (state.meId === id) state.meId = ''
}
// 主理人给一位成员改了名字：TA 在各场名单上的那一行（本人自己在小程序里报的不算，那些跟着本人走）也改到云上
export function memberRenamed(id) {
  if (!ownReal()) return
  state.events.forEach((e) => { const r = myReg(e, id); if (r && r.rid && !r.live) markOp({ t: 'add', sid: state.sid, eid: e.id, rid: r.rid }) })
}
export function addRegByName(ev, name, plusOne, kp) {
  name = String(name || '').trim()
  if (!name) return { ok: false, msg: '写一下名字' }
  const m = state.members.find((x) => x.name === name) || addMember({ name })
  const r = register(ev, m.id, plusOne, kp)
  if (r.ok && ownReal()) { const reg = myReg(ev, m.id); reg.rid = newRid(); markOp({ t: 'add', sid: state.sid, eid: ev.id, rid: reg.rid }) }
  return r
}

// ---------- 公告与话题 ----------
export function postAnnouncement({ title, body, pinned }) {
  state.announcements.unshift({ id: uid('a'), title, body, pinned: !!pinned, at: daysFromNow(0).date })
}
// ---------- 小组：话题 + 图文帖 + 评论 ----------
export const myId = () => (state.role === 'owner' ? 'owner' : state.role === 'member' ? state.meId : null)
export const authorName = (id) => (id === 'owner' ? '主理人' : memberById(id)?.name || '已离开的成员')
export const postById = (id) => state.posts.find((p) => p.id === id)
export const topicById = (id) => state.topics.find((t) => t.id === id)

export function createTopic({ title, desc, kind = 'theme' }) {
  if (kind === 'weekly') state.topics.forEach((t) => { if (t.kind === 'weekly') t.kind = 'theme' }) // 每周一问只保留最新一个
  const t = { id: uid('t'), kind, title, desc: desc || '', at: ymd(new Date()) }
  state.topics.unshift(t)
  return t
}
// 活动结束后自动开一个「现场」照片墙（示例空间。真实空间里的照片墙不存，见 group.js）
export function ensureEventWalls() {
  if (state.kind) return
  const today = ymd(new Date())
  for (const e of state.events) {
    if (e.date < today && !state.topics.some((t) => t.eventId === e.id)) {
      state.topics.splice(1, 0, { id: uid('t'), kind: 'event', eventId: e.id, title: `${qt(e.title)}现场`, desc: '活动结束后自动开的照片墙。', at: today })
    }
  }
}
export function createPost({ topicId, text, images }) {
  const id = myId()
  if (!id) return null
  const p = { id: uid('p'), topicId, authorId: id, text, images, likes: [], comments: [], featured: false, hidden: false, at: ymd(new Date()) }
  state.posts.unshift(p)
  return p
}
export function toggleLike(p) {
  const id = myId(); if (!id) return
  const i = p.likes.indexOf(id)
  i < 0 ? p.likes.push(id) : p.likes.splice(i, 1)
}
export function addComment(p, text, replyTo) {
  const id = myId(); if (!id || !text.trim()) return
  p.comments.push({ id: uid('c'), authorId: id, text: text.trim(), replyTo: replyTo || '', at: ymd(new Date()) })
}
export const visiblePosts = () => state.posts.filter((p) => !p.hidden || state.role === 'owner')

// ---------- 邀请与加入 ----------
export function addChannel(label) {
  const c = { code: uid('ch_'), label }
  state.channels.push(c)
  return c
}

export function joinWithInvite({ name, phone, inviteCode }) {
  const id = uid('m')
  const m = {
    id, name, phone, wechat: '', tier: tpl.value.tiers[0], tags: [], notes: '',
    joinedAt: daysFromNow(0).date, referredBy: inviteCode || '', inviteCode: id, visits: 0, spend: 0, extra: {}, offers: [],
  }
  state.members.push(m)
  state.role = 'member'
  state.meId = id
  return m
}

export const inviteLink = (code) => `pages/invite/join?inv=${code}`

// ---------- 预约（所有空间类型共用一套逻辑） ----------
// 预约项目 bookingType：时段 slots、每个时段的容量 capacity、单位 unit（人 / 组）、
// 单次最多人数 maxParty、是否仅限社群成员 membersOnly、是否需要主理人确认 approval。
export const BOOKING_STATUS = {
  pending: { label: '待确认', cls: 'warn' },
  confirmed: { label: '已确认', cls: 'ok' },
  arrived: { label: '已到店', cls: 'ok' },
  noshow: { label: '未到', cls: 'warn' },
  proposed: { label: '主理人提议改时间', cls: 'warn' },
  declined: { label: '已婉拒', cls: '' },
  cancelled: { label: '已取消', cls: '' },
}
const HOLDING = ['pending', 'confirmed', 'arrived', 'proposed'] // 这些状态占用名额

export const FLEX = '再商量'
// 真实空间（0.21 起）：客人直接往云上约，主理人手机上的预约名单以云上的为准（sync.js）。
// 这里照旧先改本机，再排一条待发的改动：客人约 book / 取消 unbook / 接受新时间 bAccept，主理人改状态 bSet。
// 预约编号由手机起，各台手机之间不能撞，所以带上时间和随机数
const newKid = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const remoteReal = () => state.kind === 'remote' && !state.preview
// 主理人提议一个新时间（改约）；客人接受后变成已确认
export function proposeTime(b, date, time, msg) {
  if (!FLOW[b.status].includes('proposed') || !date || !time) return false
  b.proposal = { date, time }
  b.status = 'proposed'
  const said = msg && msg.trim() ? msg.trim() : ''
  if (said) b.ownerMsg = said
  if (ownReal()) markOp({ t: 'bSet', sid: state.sid, kid: b.id, s: 'proposed', date, time, msg: said })
  return true
}
export function acceptProposal(b) {
  if (b.status !== 'proposed' || !b.proposal) return false
  b.date = b.proposal.date; b.time = b.proposal.time; b.proposal = null; b.status = 'confirmed'
  if (remoteReal()) markOp({ t: 'bAccept', sid: state.sid, kid: b.id })
  return true
}
// 云上没收下一个预约的原因（客人看的）
const BOOK_REFUSED = {
  full: '这个时段刚刚约满了', soon: '离这个时段太近了', past: '这个时段已经过了', range: '这一天还不能约', closed: '这一天不接待预约',
  slot: '主理人改了时段，请重新选', party: '人数超过上限了', dup: '这个时段你已经约过了', many: '你在这家约得太多了', gone: '这家空间已经不在了', max: '这家的预约排满了，请直接联系主理人',
}
export const refusedText = (code) => BOOK_REFUSED[code] || '没有约上'
// 真实空间里的客人：留个名字就预约（同时成为这家的社群成员）。和报名活动一样，上次名字打错了这次可以改
export function bookReal(data, name) {
  name = String(name || '').trim()
  if (!me.value) {
    if (!name) return { ok: false, msg: '怎么称呼你？' }
    joinWithInvite({ name, phone: '', inviteCode: '' })
  } else if (name && name !== me.value.name) me.value.name = name
  if (!me.value.gid) me.value.gid = state.preview ? 'pv-' + me.value.name : myGid()
  if (!state.preview) state.g.profile.name = me.value.name
  return book({ ...data, memberId: me.value.id })
}
// 云上没收下、客人在预约页上已经看到原因的那个预约：从手机上拿掉，好重新选
export function dropBooking(id) { const i = state.bookings.findIndex((b) => b.id === id); if (i >= 0) state.bookings.splice(i, 1) }
// 主理人在「预约设置」里改了东西：资料（连同预约设置）排队发到云上
export function touchSpace() { if (ownReal()) markOp({ t: 'space', sid: state.sid }) }
export const bookingById = (id) => state.bookings.find((b) => b.id === id)
// 访客直接预约：填名字就加入社群并提交预约
export function bookAsGuest({ name, phone, ...rest }) {
  if (!(name || '').trim()) return { ok: false, msg: '请留个名字' }
  const m = joinWithInvite({ name: name.trim(), phone, inviteCode: 'ch_store' })
  return book({ ...rest, memberId: m.id })
}
export const bookingTypeById = (id) => state.bookingTypes.find((b) => b.id === id)
export const isOpenOn = (date) => state.openDays.includes(new Date(date + 'T00:00:00').getDay())

export function slotUsed(bt, date, time) {
  const list = state.bookings.filter((b) => b.typeId === bt.id && b.date === date && b.time === time && HOLDING.includes(b.status))
  const n = (l) => (bt.unit === '组' ? l.length : l.reduce((s, b) => s + b.party, 0))
  // 朋友转来的空间：这台手机上只有我自己的预约，别人约了多少看云上给的数（state.slotUse）。
  // 云上的数里已经有我发上去的那些，还没发上去的另外加上
  if (state.kind === 'remote' && state.slotUse) return (state.slotUse[`${bt.id}|${date}|${time}`] || 0) + n(list.filter((b) => b.cloud !== 1))
  return n(list)
}
// 每个时段约掉了多少（「用朋友的眼睛看」时，按主理人手机上的预约先算好，朋友那边看到的就是这个数）
function useLocal(list, types) {
  const out = {}, today = ymd(new Date())
  list.forEach((b) => {
    const bt = types.find((t) => t.id === b.typeId)
    if (!bt || !HOLDING.includes(b.status) || b.time === FLEX || b.date < today) return
    const k = `${b.typeId}|${b.date}|${b.time}`
    out[k] = (out[k] || 0) + (bt.unit === '组' ? 1 : b.party)
  })
  return out
}

// 某天某项目的所有时段及剩余名额；过去的时段不可约
export function slotsFor(bt, date) {
  const now = new Date()
  const today = ymd(now)
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return bt.slots.map((time) => {
    const left = bt.capacity - slotUsed(bt, date, time)
    const past = date < today || (date === today && time <= hm)
    // 至少提前几小时预约
    const soon = !past && new Date(`${date}T${time}:00`).getTime() - now.getTime() < (bt.advanceHours || 0) * 3600000
    return { time, left, past, soon }
  })
}

// 未来 n 天里营业的日期
export function upcomingOpenDates(n = 14) {
  n = Number(n) || 14
  const out = []
  for (let i = 0; i < n; i++) {
    const d = ymd(new Date(Date.now() + i * 86400000))
    if (isOpenOn(d)) out.push(d)
  }
  return out
}

export function book({ typeId, date, time, party, memberId, note }) {
  const bt = bookingTypeById(typeId)
  if (!bt || !bt.enabled) return { ok: false, msg: '这个预约项目已暂停' }
  const m = memberById(memberId)
  if (!m) return { ok: false, msg: '请先加入社群' }
  if (!isOpenOn(date)) return { ok: false, msg: '这天不营业' }
  party = Number(party) || 1
  if (party < 1 || party > bt.maxParty) return { ok: false, msg: `每次最多 ${bt.maxParty} 人` }
  if (time === FLEX) {
    // 约不上现成时段：留下想来的时间，由主理人回复一个时间
    if (!(note || '').trim()) return { ok: false, msg: '写一下你方便的时间' }
  } else {
    const slot = slotsFor(bt, date).find((s) => s.time === time)
    if (!slot) return { ok: false, msg: '没有这个时段' }
    if (slot.past) return { ok: false, msg: '这个时段已经过了' }
    if (slot.soon) return { ok: false, msg: `需要至少提前 ${bt.advanceHours} 小时预约` }
    const need = bt.unit === '组' ? 1 : party
    if (slot.left < need) return { ok: false, msg: '这个时段名额不够了' }
  }
  const dup = time !== FLEX && state.bookings.find((b) => b.memberId === memberId && b.date === date && b.time === time && HOLDING.includes(b.status))
  if (dup) return { ok: false, msg: '这个时段你已经有预约了' }
  const real = state.kind === 'own' || state.kind === 'remote'
  const b = { id: real ? newKid() : uid('k'), typeId, date, time, party, memberId, note: note || '', status: bt.approval || time === FLEX ? 'pending' : 'confirmed', ownerMsg: '', proposal: null, at: ymd(new Date()) }
  state.bookings.push(b)
  if (remoteReal()) {
    addPiece({ sid: state.sid, type: state.type, name: state.space.name, how: `预约了${qt(bt.name)}` })
    markOp({ t: 'book', sid: state.sid, kid: b.id })
  }
  return { ok: true, booking: state.bookings[state.bookings.length - 1], msg: b.status === 'pending' ? '已提交，等主理人回复' : '预约成功' }
}

// 状态流转：只允许合理的变化
const FLOW = {
  pending: ['confirmed', 'declined', 'cancelled', 'proposed'],
  confirmed: ['arrived', 'noshow', 'cancelled', 'proposed'],
  proposed: ['confirmed', 'cancelled', 'proposed'],
  arrived: [], noshow: ['arrived'], declined: [], cancelled: [],
}
export function setBookingStatus(b, status, msg) {
  if (!FLOW[b.status].includes(status)) return false
  if (status === 'confirmed' && b.time === FLEX) return false // 「再商量」的预约要先定一个时间
  b.status = status
  const said = msg !== undefined && msg.trim() ? msg.trim() : ''
  if (said) b.ownerMsg = said
  if (status === 'arrived') { const m = memberById(b.memberId); if (m) m.visits += 1 }
  if (ownReal()) markOp({ t: 'bSet', sid: state.sid, kid: b.id, s: status, msg: said })
  else if (remoteReal() && status === 'cancelled') markOp({ t: 'unbook', sid: state.sid, kid: b.id })
  return true
}

export const bookingsOf = (memberId) =>
  state.bookings.filter((b) => b.memberId === memberId).sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))

export function addBookingType(data) {
  const bt = { id: uid('b'), enabled: true, ...data }
  state.bookingTypes.push(bt)
  return bt
}

// ---------- 附近 ----------
export function addNearby({ kind, name, dist, note }) {
  const by = myId(); if (!by || !name.trim()) return null
  const n = { id: uid('n'), by, kind, name: name.trim(), dist: Number(dist) || 0, note: note.trim() }
  state.nearby.push(n)
  return n
}
export function removeNearby(id) { const i = state.nearby.findIndex((n) => n.id === id); if (i >= 0) state.nearby.splice(i, 1) }

// ---------- 活动配方 ----------
export const recipes = () => RECIPES[state.type]
export const recipeById = (id) => RECIPES[state.type].find((r) => r.id === id)
// 社群里会这项技能的人
export const whoOffers = (skill) => state.members.filter((m) => (m.offers || []).includes(skill))

// ---------- 熟面孔与牵线 ----------
// 一起到场过的次数：同一场活动都签到，或同一天同一时段都到店
export function coAttended(memberId) {
  const count = {}
  for (const e of state.events) {
    const here = e.registrations.filter((r) => r.checkedIn).map((r) => r.memberId)
    if (!here.includes(memberId)) continue
    here.forEach((x) => { if (x !== memberId) count[x] = (count[x] || 0) + 1 })
  }
  const mine = state.bookings.filter((b) => b.memberId === memberId && b.status === 'arrived')
  for (const b of mine) {
    state.bookings.filter((o) => o.memberId !== memberId && o.status === 'arrived' && o.date === b.date && o.time === b.time)
      .forEach((o) => { count[o.memberId] = (count[o.memberId] || 0) + 1 })
  }
  return Object.entries(count).map(([id, n]) => ({ m: memberById(id), n })).filter((x) => x.m).sort((a, b) => b.n - a.n)
}
export function introduce(a, b, why) {
  if (!a || !b || a === b) return null
  const i = { id: uid('i'), a, b, why: (why || '').trim(), at: ymd(new Date()), met: false }
  state.intros.unshift(i)
  return i
}
export const introsOf = (memberId) => state.intros.filter((i) => i.a === memberId || i.b === memberId)
export const introOther = (i, memberId) => memberById(i.a === memberId ? i.b : i.a)

// ---------- 主理人互助板 ----------
export function addMutual({ kind, text }) {
  if (!text.trim()) return null
  const u = { id: uid('u'), from: state.type, kind, text: text.trim(), at: ymd(new Date()), mine: true }
  state.mutual.unshift(u)
  return u
}

// ---------- 跨界联动与「附近 10 公里」 ----------
export const spaceShort = (t) => (t === state.type ? state.space.name : TEMPLATES[t] ? TEMPLATES[t].space.name : '').replace(/（.*）/, '')
export const collabById = (id) => state.collabs.find((c) => c.id === id)
// 城市里所有能参加的活动：我这里的活动、联动活动、别的空间的活动；带上离「我」的距离
// all = 连过了日子的也要（只给票页找那一场用）
export function cityEvents(all) {
  const today = all ? '' : ymd(new Date())
  if (state.kind === 'own' || state.kind === 'remote') {
    // 真实空间：只有你进过的空间里的活动，没有示例
    // 主理人取消了的活动、已经不在得月上的空间，不算「能参加的活动」
    const of = (w, sid, cur) => (w.gone ? [] : w.events || []).filter((e) => e.date >= today && !e.cancelled).map((e) => ({ id: (cur ? 'own-' : `sh-${sid}-`) + e.id, kind: cur ? 'own' : 'shelf', sid, eventId: e.id, hostName: '', hosts: [w.type],
      title: e.title, date: e.date, time: e.time, placeName: shortName(w.space.name), x: w.space.x, y: w.space.y, desc: e.desc, price: e.price, capacity: e.capacity, going: e.registrations.length, km: 0, near: true, access: { level: 'open' } }))
    const rest = Object.entries(state.g.shelf).filter(([sid]) => sid !== state.sid).flatMap(([sid, w]) => of(w, sid, false))
    return [...of(state, state.sid, true), ...rest].sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1))
  }
  const here = spacePos(state.type)
  const own = state.events.filter((e) => e.date >= today).map((e) => ({ id: 'own-' + e.id, kind: 'own', eventId: e.id, hostName: e.hostedBy ? authorName(e.hostedBy) : '', hosts: [state.type], title: e.title, date: e.date, time: e.time,
    placeName: spaceShort(state.type), ...here, x: here.x, y: here.y, desc: e.desc, price: e.price, capacity: e.capacity, going: e.registrations.length }))
  const collabs = state.collabs.filter((c) => c.status === 'open' && c.date >= today).map((c) => ({ ...c, kind: 'collab', going: c.going + c.joined.length }))
  const others = Object.keys(TEMPLATES).filter((t) => t !== state.type).map((t, i) => {
    const e = TEMPLATES[t].sampleEvents[0]; const pos = spacePos(t)
    return { id: 'other-' + t, kind: 'other', hosts: [t], title: e.title, date: daysFromNow(2 + i * 2).date, time: '19:00', placeName: spaceShort(t), ...pos, desc: e.desc, price: e.price, capacity: e.capacity, going: 6 + i * 2 }
  })
  const hosted = state.hostApps.filter((h) => h.status === 'agreed' && h.space !== state.type && h.date >= today).map((h) => {
    const pos = spacePos(h.space)
    return { id: 'host-' + h.id, kind: 'hosted', hostName: authorName(h.by), hosts: [h.space], title: h.title, date: h.date, time: h.time, placeName: spaceShort(h.space), ...pos, desc: h.note || `${authorName(h.by)} 借${spaceShort(h.space)}办的活动。`, price: h.price, capacity: h.capacity, going: h.going || 0 }
  })
  const blinds = (state.blinds || []).filter((b) => b.date >= today).map((b) => {
    const pos = spacePos(b.dest)
    return { id: 'blind-' + b.id, kind: 'blind', blindId: b.id, hosts: [b.from], title: b.title, date: b.date, time: b.time, placeName: b.revealed ? spaceShort(b.dest) : '？？？', ...pos, desc: b.hint, price: b.price, capacity: b.capacity, going: b.going + (b.joined ? 1 : 0), revealed: b.revealed }
  })
  return [...own, ...collabs, ...others, ...hosted, ...blinds].map((x) => ({ ...x, km: Math.round(km(ME_POS, x) * 10) / 10 }))
    .map((x) => ({ ...x, near: x.km <= RADIUS_KM, access: accessOf(x) })).sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1))
}
export const cityEventById = (id) => cityEvents().find((x) => x.id === id)
// 票页用：过了日子的那一场也找得到（票开着过了半夜、签到过的人回来看欢迎和标本）
export const ticketEventById = (id) => cityEventById(id) || cityEvents(true).find((x) => x.id === id)
// 我看得见的活动（暗处的不显示）
export const visibleEvents = () => cityEvents().filter((x) => x.access.level !== 'locked')
// 看得见、但还没解锁的活动（只露标题和是哪一类空间）
export const sealedEvents = () => cityEvents().filter((x) => x.access.level === 'locked')
// 封着的活动：一句"是谁办的"，不露店名
export function sealedWho(x) {
  const L = (t) => TEMPLATES[t].label
  if (x.kind === 'blind') return '一场盲盒之夜'
  if (x.kind === 'collab') return `一家${L(x.hosts[0])} × 一家${L(x.hosts[1])}`
  if (x.hostName) return `有人借一家${L(x.hosts[0])}办`
  return `一家${L(x.hosts[0])}`
}
export function isJoined(x) {
  if (x.kind === 'shelf') { const w = state.g.shelf[x.sid]; const e = w && w.events.find((v) => v.id === x.eventId); return !!(e && w.role === 'member' && e.registrations.some((r) => r.memberId === w.meId)) }
  if (x.kind === 'blind') return blindById(x.blindId).joined
  if (x.kind === 'own') { const e = eventById(x.eventId); return !!(me.value && e && myReg(e, me.value.id)) }
  if (x.kind === 'collab') return !!(me.value && collabById(x.id).joined.includes(me.value.id))
  return !!state.cityJoined[x.id]
}
export function joinCity(x) {
  if (!me.value) return { ok: false, msg: '先加入社群' }
  if (x.kind === 'blind') { blindById(x.blindId).joined = true; giveBox(x.hosts[0], '报名了盲盒之夜'); return { ok: true, msg: '报名成功，前一天中午揭晓去哪' } }
  giveBox(x.hosts[0], '报名了' + qt(x.title))
  if (x.kind === 'own') return register(eventById(x.eventId), me.value.id, false)
  if (x.kind === 'collab') { const c = collabById(x.id); if (!c.joined.includes(me.value.id)) c.joined.push(me.value.id); return { ok: true, msg: '报名成功' } }
  state.cityJoined[x.id] = true
  return { ok: true, msg: '报名成功' }
}
// 我常去的空间（当前空间）在和谁联动
export const myCollabs = () => state.collabs.filter((c) => c.hosts.includes(state.type) && c.status === 'open')
export const incomingCollabs = () => state.collabs.filter((c) => c.status === 'incoming')
export const sentCollabs = () => state.collabs.filter((c) => c.status === 'sent')
// 接受联动：两边社群互相介绍——在各自的公告里发一条
export function acceptCollab(c) {
  c.status = 'open'
  const partner = c.hosts.find((t) => t !== state.type)
  state.announcements.unshift({ id: uid('a'), pinned: false, at: ymd(new Date()),
    title: `我们和${spaceShort(partner)}一起办：${c.title}`,
    body: `${c.date.slice(5)} ${c.time} · ${c.placeName}\n${c.desc}\n\n${spaceShort(partner)}：${TEMPLATES[partner].space.intro}\n他们的社群成员也会来，欢迎互相认识。` })
}
export function declineCollab(c) { c.status = 'declined' }
export function proposeCollab({ partner, title, desc, date, time, at }) {
  const place = at === 'theirs' ? partner : state.type
  const c = { id: uid('x'), hosts: [state.type, partner], title, desc, place, ...placeOf(place), date, time, capacity: 20, price: 0, going: 0, status: 'sent', joined: [] }
  state.collabs.unshift(c)
  return c
}

// ---------- 借空间办活动（收入分成，默认一半一半，双方协商） ----------
export const hostAppById = (id) => state.hostApps.find((h) => h.id === id)
export const lendInfo = (t) => (t === state.type ? state.lend : { enabled: true, ...LENDABLE[t] })
export const myHostApps = () => (me.value ? state.hostApps.filter((h) => h.by === me.value.id) : [])
export const hostAppsForMe = () => state.hostApps.filter((h) => h.space === state.type && h.by !== (me.value && me.value.id))
export const income = (h, n) => { const total = (n ?? h.capacity) * h.price; const host = Math.round((total * h.split) / 100); return { total, host, space: total - host } }
const logIt = (h, who, text) => h.log.push({ who, text, ts: ymd(new Date()) })
export function applyHost(data) {
  if (!me.value) return null
  const h = { id: uid('h'), by: me.value.id, status: 'applied', log: [], split: DEFAULT_SPLIT, ...data, capacity: Number(data.capacity) || 8, price: Number(data.price) || 0 }
  logIt(h, 'host', `提出申请，分成 ${h.split} / ${100 - h.split}`)
  state.hostApps.unshift(h)
  return h
}
// 空间提议一个新的分成比例（split 是发起人拿的 %）
export function counterHost(h, split, msg) {
  h.split = split; h.status = 'countered'
  logIt(h, 'space', `空间提议：你 ${split}%，空间 ${100 - split}%${msg ? '（' + msg + '）' : ''}`)
}
export function hostCounter(h, split) { h.split = split; h.status = 'applied'; logIt(h, 'host', `再提议：你 ${split}%，空间 ${100 - split}%`) }
export function agreeHost(h, who) {
  h.status = 'agreed'; h.going = h.going || 0
  logIt(h, who, `同意，分成定为 ${h.split} / ${100 - h.split}`)
  // 在我这里办的活动，自动进入本空间的活动列表
  if (h.space === state.type && !state.events.some((e) => e.hostAppId === h.id)) {
    state.events.push({ id: uid('e'), hostAppId: h.id, hostedBy: h.by, title: h.title, date: h.date, time: h.time, place: '店内', capacity: h.capacity, price: h.price, membersOnly: false, allowPlusOne: false,
      desc: `${authorName(h.by)} 借我们的空间办的活动。${h.note || ''}`, registrations: [] })
  }
}
export function declineHost(h, who, msg) { h.status = who === 'space' ? 'declined' : 'withdrawn'; logIt(h, who, msg || (who === 'space' ? '这次婉拒了' : '撤回了申请')) }
export const HOST_STATUS = { applied: '等空间回复', countered: '空间提议了新比例', agreed: '谈好了', declined: '空间婉拒了', withdrawn: '已撤回' }

// ---------- 点亮：靠足迹解锁城市 ----------
// 社群成员一开始只看得到自己预约过的空间；参加活动、参加联动，才会点亮别的空间。
// 认识的人（一起到场过、被主理人介绍并见过面）去过的地方，你能看见，但要自己去过才算点亮。
const ACTIVE_B = ['pending', 'confirmed', 'proposed', 'arrived']
export function myUnlocks() {
  const out = [] // { type, how, date }
  const add = (type, how, date, from) => { if (!out.some((u) => u.type === type)) out.push({ type, how, date, from }) }
  Object.entries(state.scanned || {}).forEach(([t, d]) => add(t, '在店里扫了得月码', d))
  if (!me.value) return out
  const id = me.value.id
  const b = state.bookings.filter((x) => x.memberId === id && ACTIVE_B.includes(x.status)).sort((a, c) => (a.date > c.date ? 1 : -1))[0]
  if (b) add(state.type, `预约了「${bookingTypeById(b.typeId)?.name || '到访'}」`, b.date)
  const ev = state.events.find((e) => myReg(e, id))
  if (ev) add(state.type, `参加了${qt(ev.title)}`, ev.date)
  state.collabs.filter((c) => c.joined.includes(id)).forEach((c) => c.hosts.forEach((t) => add(t, `参加了联动「${c.title}」`, c.date, c.hosts.find((h) => h !== t))))
  ;(state.blinds || []).filter((b) => b.joined && b.revealed).forEach((b) => { add(b.dest, '去了一场盲盒之夜', b.date, b.from); add(b.from, '它发起的盲盒之夜', b.date, b.dest) })
  Object.keys(state.cityJoined).forEach((k) => {
    if (k.startsWith('other-')) add(k.slice(6), '报名了这里的活动', ymd(new Date()))
    if (k.startsWith('host-')) { const h = hostAppById(k.slice(5)); if (h) add(h.space, `参加了${qt(h.title)}`, h.date) }
  })
  return out
}
// 主理人：自己的空间 + 一起联动过的空间
export const ownerLit = () => [...new Set([state.type, ...state.collabs.filter((c) => c.status === 'open' && c.hosts.includes(state.type)).flatMap((c) => c.hosts)])]
export const isUnlocked = (t) => (state.role === 'owner' ? ownerLit().includes(t) : myUnlocks().some((u) => u.type === t))
// 认识的人：一起到场过的人 + 主理人介绍后见过面的人
export function friends() {
  if (!me.value) return []
  const id = me.value.id
  const map = {}
  coAttended(id).forEach((x) => (map[x.m.id] = { m: x.m, how: `一起到场 ${x.n} 次` }))
  introsOf(id).filter((i) => i.met).forEach((i) => { const o = introOther(i, id); if (o && !map[o.id]) map[o.id] = { m: o, how: '主理人介绍认识的' } })
  return Object.values(map)
}
// 透过认识的人看见、但自己还没点亮的空间
export function revealed() {
  const out = {}
  friends().forEach((f) => (f.m.trail || []).forEach((t) => {
    if (isUnlocked(t.type)) return
    ;(out[t.type] = out[t.type] || []).push(f.m.name)
  }))
  ;(state.boxClues || []).forEach((t) => { if (!isUnlocked(t)) (out[t] = out[t] || []).push('一个盲盒') })
  return Object.entries(out).map(([type, via]) => ({ type, via: [...new Set(via)] }))
}
// 一场活动对「我」是否可见：open = 在我点亮的空间 / 联动里有我点亮的空间；via = 认识的人去过；locked = 看不到
export function accessOf(x) {
  if (x.kind === 'blind') { const b = blindById(x.blindId); return state.role === 'owner' || b.invited || isUnlocked(b.from) ? { level: 'open' } : { level: 'locked', via: [] } }
  if (state.role === 'owner') return { level: 'open' }
  if (x.hosts.some((t) => isUnlocked(t))) return { level: 'open', bridge: x.kind === 'collab' ? x.hosts.find((t) => !isUnlocked(t)) : null }
  // 没拼上：活动看得见，但时间、地点、主办都封着；认识的人去过时给一条线索
  const r = revealed().find((v) => x.hosts.includes(v.type))
  return { level: 'locked', via: r ? r.via : [] }
}

// ---------- 入口：只能在店里扫码进来 ----------
export function scanIn(type) {
  stash()
  if (type !== state.type || state.kind) resetDemo(type)
  state.role = 'guest'
  state.scanned = { [type]: ymd(new Date()) }
  state.entered = true
  state.boxes = []; state.boxClues = []
  giveBox(type, '第一次在店里扫码')
}
export function resetGate() { state.entered = false; state.scanned = {}; state.cityJoined = {} }

// ---------- 宁波图鉴：像收集一样，一处一处点亮 ----------
export function dex() {
  if (state.kind === 'own' || state.kind === 'remote') {
    return state.g.pieces.map((p, i) => ({ no: String(i + 1).padStart(3, '0'), s: { type: p.type, sid: p.sid }, status: 'lit', name: shortName(nameOfSid(p.sid) || p.name), label: TEMPLATES[p.type].label, how: p.how, date: p.at }))
  }
  // 不显示总数：只列出你点亮的（按点亮的先后编号）和认识的人留下的线索
  const city = CITIES[state.space.city] || CITIES['宁波']
  const owner = state.role === 'owner'
  const un = owner ? ownerLit().map((t) => ({ type: t, how: t === state.type ? '你的空间' : '一起联动过', date: '' })) : myUnlocks()
  const found = un.map((u, i) => {
    const s = city.spaces.find((x) => x.type === u.type) || { type: u.type }
    return { no: String(i + 1).padStart(3, '0'), s, status: 'lit', name: spaceShort(u.type), label: SAMPLE_TAG, how: u.how, date: u.date }
  })
  const clues = owner ? [] : revealed().map((r) => ({ s: city.spaces.find((x) => x.type === r.type) || { type: r.type }, status: 'clue', label: TEMPLATES[r.type].label, via: r.via }))
  return [...found, ...clues]
}
export const dexNoOf = (t) => dex().find((d) => d.s.type === t && d.status === 'lit')?.no || ''
// 徽章：每一类空间点亮一处，就得到那一类的徽章；再加几枚「真实连结」的里程碑
export function badges() {
  const real = state.kind === 'own' || state.kind === 'remote'
  const lit = real ? [...new Set(state.g.pieces.map((p) => p.type))] : TYPE_KEYS.filter((t) => isUnlocked(t))
  const id = me.value && me.value.id
  const fr = state.role === 'owner' ? [] : friends()
  const went = id ? state.collabs.some((c) => c.joined.includes(id)) : false
  const intro = id ? introsOf(id).some((i) => i.met) : false
  return [
    ...TYPE_KEYS.map((t) => ({ k: t, t: TEMPLATES[t].label, on: lit.includes(t) })),
    { k: 'collab', t: '第一场联动', on: went },
    { k: 'met3', t: '认识三个人', on: fr.length >= 3 },
    { k: 'intro', t: '被牵线见面', on: intro },
  ]
}

// ---------- 盲盒 ----------
// 去店里、扫码、报名活动，都会收到一个盲盒。拆开可能是：主理人的小礼物、一块拼图的线索、
// 主理人帮你安排一位同桌，或者隐藏款——一场你本来看不到的「盲盒之夜」的邀请。
function giftsTable() { return {
  gallery: ['一张限量版画明信片', '开幕夜的一杯香槟', '策展人带你看一次库房'],
  cafe: ['一杯主理人手冲', '一块当天的司康', '下次来，豆子任你挑'],
  restaurant: ['一份餐前小食', '主厨手写的一张菜单', '一碗冬至汤圆'],
  bookstore: ['一枚手工书签', '一本主理人的旧书', '二楼靠窗的位子，留给你一个下午'],
  boutique: ['一次私人搭配', '一只帆布袋', '新品到店先给你看'],
  bar: ['一杯特调', '吧台边的一个好位子', '调酒师的一杯「看心情」'],
} }
export const GIFTS = giftsTable()
export const BOX_KIND = { gift: '小礼物', clue: '拼图线索', meet: '同桌', secret: '隐藏款' }
function seedBlind(type) {
  const others = TYPE_KEYS.filter((t) => t !== type)
  return {
    boxes: [
      { id: 'bx1', from: type, why: '上次预约到访', at: daysFromNow(-3).date, opened: false, prize: null },
      { id: 'bx2', from: type, why: '参加了' + qt(TEMPLATES[type].sampleEvents[0].title), at: daysFromNow(-1).date, opened: false, prize: null },
    ],
    boxClues: [],
    giftPool: [...giftsTable()[type]],
    blinds: [
      // 由「你常去的空间」发起：报名时不知道去哪，前一天中午揭晓
      { id: 'b1', from: type, dest: others[3], title: '盲盒之夜', date: daysFromNow(6).date, time: '19:30', hint: '走路能到。带一样你愿意交换的小东西，别带名片。', price: 88, capacity: 12, going: 7, invited: false, joined: false, revealed: false },
      // 隐藏款才看得到的一场
      { id: 'b2', from: others[1], dest: others[4], title: '隐藏款 · 深夜盲盒', date: daysFromNow(9).date, time: '21:00', hint: '只发给抽到隐藏款的人。十个人，一张长桌，一个你没去过的地方。', price: 0, capacity: 10, going: 4, invited: false, joined: false, revealed: false },
    ],
  }
}
export function qt(t) { return t.includes('「') ? t : `「${t}」` }
export const blindById = (id) => (state.blinds || []).find((b) => b.id === id)
export function giveBox(from, why) {
  if (!state.boxes) state.boxes = []
  const b = { id: uid('bx'), from, why, at: ymd(new Date()), opened: false, prize: null }
  state.boxes.unshift(b)
  return b
}
export const sealedBoxes = () => (state.boxes || []).filter((b) => !b.opened)
export const openedBoxes = () => (state.boxes || []).filter((b) => b.opened)
// 拆盒：第一次拆到拼图线索，第二次拆到隐藏款（演示里保证都能看到），之后随机
export function openBox(b) {
  if (b.opened) return b.prize
  const n = openedBoxes().length
  const clueable = TYPE_KEYS.filter((t) => !isUnlocked(t) && !(state.boxClues || []).includes(t) && !revealed().some((r) => r.type === t))
  const hidden = (state.blinds || []).find((x) => !x.invited && !isUnlocked(x.from))
  let kind
  if (n === 0 && clueable.length) kind = 'clue'
  else if (n === 1 && hidden) kind = 'secret'
  else { const r = Math.random(); kind = r < 0.5 ? 'gift' : r < 0.75 && clueable.length ? 'clue' : r < 0.92 ? 'meet' : hidden ? 'secret' : 'gift' }
  let prize
  if (kind === 'clue') { const t = clueable[0]; state.boxClues.push(t); prize = { kind, type: t, text: `一家${TEMPLATES[t].label}的线索`, note: '地图上多了一块虚线拼图。名字还藏着，去过才算拼上。' } }
  else if (kind === 'secret') { hidden.invited = true; prize = { kind, blindId: hidden.id, text: hidden.title, note: `${hidden.date.slice(5)} ${hidden.time}，地点前一天揭晓。这场只有抽到隐藏款的人看得见。` } }
  else if (kind === 'meet') prize = { kind, text: '下次活动，主理人帮你安排一位同桌', note: `${spaceShort(b.from)}的主理人会挑一位可能和你聊得来的人，坐在你旁边。` }
  else { const pool = b.from === state.type && state.giftPool?.length ? state.giftPool : GIFTS[b.from]; const g = pool[Math.floor(Math.random() * pool.length)]; prize = { kind: 'gift', text: g, note: `下次去${spaceShort(b.from)}，打开这一页给主理人看。` } }
  b.opened = true; b.prize = prize
  return prize
}
export function revealBlind(b) { b.revealed = true }

// ---------- 我的拼图：跟着人长，不跟着地图 ----------
// 第一块是你最先去的那家；之后每拼上一家，就接在「带你去的那家」旁边（联动的另一家、盲盒之夜的发起方）。
// 拼图没有固定大小，拼到最后，它就是你在宁波的连结图。
export function myPuzzle() {
  const real = state.kind === 'own' || state.kind === 'remote'
  const un = real
    ? state.g.pieces.map((p) => ({ type: p.type, sid: p.sid, name: shortName(nameOfSid(p.sid) || p.name), how: p.how, from: p.from }))
    : state.role === 'owner'
      ? ownerLit().map((t, i) => ({ type: t, how: t === state.type ? '你的空间' : '一起联动过', from: i ? state.type : undefined }))
      : myUnlocks()
  const keyOf = (p) => p.sid || p.type
  const placed = [], at = {}
  const free = (x, y) => !at[x + ',' + y]
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
  un.forEach((u, i) => {
    let x = 0, y = 0
    if (placed.length) {
      const parent = placed.find((p) => keyOf(p) === u.from) || placed[0]
      let spot = null
      for (let ring = 1; !spot && ring < 8; ring++) {
        for (let k = 0; k < 4 && !spot; k++) { const [dx, dy] = DIRS[(k + i) % 4]; if (free(parent.x + dx * ring, parent.y + dy * ring)) spot = [parent.x + dx * ring, parent.y + dy * ring] }
      }
      ;[x, y] = spot || [placed.length, 0]
    }
    const par = placed.length ? placed.find((q) => keyOf(q) === u.from) || placed[0] : null
    const p = { ...u, x, y, parentType: par ? par.type : null, parentName: par ? par.name || '' : '', no: i + 1 }
    placed.push(p); at[x + ',' + y] = p
  })
  return placed
}

// ---------- 真实空间 ----------
// 上面的数据大多是「示例」：六种空间的测试版本，用来看功能（名字只写类型和「测试版本」，不编店名）。
// 真实空间有两种：own = 这台手机的主人自己建的；remote = 别人转发来的（资料跟着分享卡片来，见 share.js）。
// 同一时间只打开一个空间（state 顶层就是它）；其余的收在 state.g.shelf 里，切换时整个换出换入。
// 每台手机先各存各的：主理人的名单在主理人手机上，客人的票在客人手机上。
// 连着云的时候（小程序里），两边的改动经云端互相看得到（sync.js）；
// 没连云、或者对方还在用旧版本的时候，照旧靠微信卡片传话（活动卡片发出去，报名卡片发回来）。
const GLOBAL = ['font', 'entered', 'g']
export const isReal = computed(() => state.kind === 'own' || state.kind === 'remote')
export const isOwn = computed(() => state.kind === 'own')
export const isRemote = computed(() => state.kind === 'remote')
export const shortName = (n) => String(n || '').replace(/（.*）/, '')
const plain = (o) => JSON.parse(JSON.stringify(o))
function worldOf() {
  const w = {}
  Object.keys(state).forEach((k) => { if (!GLOBAL.includes(k)) w[k] = state[k] })
  return plain(w)
}
function swapIn(world) {
  const keep = {}
  GLOBAL.forEach((k) => (keep[k] = state[k]))
  Object.keys(state).forEach((k) => delete state[k])
  Object.assign(state, world, keep)
}
// 把正开着的真实空间收起来（「用朋友的眼睛看」的临时空间不收，示例空间也不收）
function stash() {
  if ((state.kind === 'own' || state.kind === 'remote') && !state.preview) state.g.shelf[state.sid] = worldOf()
}
// 0.22.1：示例空间不再用编出来的店名，「画廊」改叫「艺术空间」（Mei 2026-12-16）。
// 手机里存着的示例数据跟着改：只有示例空间开着时它才存在（真实空间收起来时不存示例），长的先换
const OLD_NAMES = [
  ['月湖白盒子（示例画廊）', '艺术空间（测试版本）'], ['月湖白盒子画廊', '艺术空间（测试版本）'], ['月湖白盒子', '艺术空间（测试版本）'],
  ['慢半拍咖啡（示例）', '咖啡店（测试版本）'], ['慢半拍咖啡', '咖啡店（测试版本）'],
  ['甬上小馆（示例）', '餐厅（测试版本）'], ['甬上小馆', '餐厅（测试版本）'],
  ['半页书店（示例）', '独立书店（测试版本）'], ['半页书店', '独立书店（测试版本）'],
  ['东岸买手店（示例）', '买手店（测试版本）'], ['东岸买手店', '买手店（测试版本）'],
  ['夜航船酒吧（示例）', '酒吧（测试版本）'], ['夜航船酒吧', '酒吧（测试版本）'],
  ['缸鸭狗汤圆', '汤圆店'], ['画廊', '艺术空间'],
]
if (!state.kind) {
  const was = JSON.stringify(worldOf())
  if (OLD_NAMES.some(([a]) => was.includes(a))) swapIn(JSON.parse(OLD_NAMES.reduce((s, [a, b]) => s.split(a).join(b), was)))
}
// 一个空的真实空间：没有示例成员，也没有示例活动
function blankWorld(type) {
  const t = TEMPLATES[type]
  return {
    type, openDays: [...t.openDays], bookingTypes: [], bookings: [], members: [], channels: [], events: [], announcements: [], yueTab: 'events',
    nearby: [], walk: { title: '', stops: [] }, intros: [], collabs: [], lend: { enabled: false, ...LENDABLE[type] }, hostApps: [], cityJoined: {}, scanned: {},
    boxes: [], boxClues: [], giftPool: [], blinds: [], mutual: [], topics: [], posts: [], meId: '',
  }
}

// 宁波市区的六个区，和它们在示意地图上的大概位置
export const DISTRICTS = [
  { name: '海曙区', x: 22, y: 56 }, { name: '江北区', x: 44, y: 20 }, { name: '鄞州区', x: 72, y: 68 },
  { name: '镇海区', x: 88, y: 12 }, { name: '北仑区', x: 92, y: 40 }, { name: '奉化区', x: 30, y: 92 },
]
// 没在地图上点过位置时：街区名里有认识的地标就放在地标旁，否则放在区的中间，再按 id 错开一点
export function placeOnMap(district, area, seedStr) {
  const lm = CITIES['宁波'].landmarks.find((l) => String(area || '').includes(l.name))
  const base = lm || DISTRICTS.find((d) => d.name === district) || { x: 50, y: 50 }
  let h = 0
  for (const c of String(seedStr)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const clamp = (v) => Math.max(8, Math.min(92, v))
  return { x: clamp(base.x + (h % 9) - 4), y: clamp(base.y + ((h >> 4) % 9) - 4) }
}
export function addPiece(p) {
  if (!state.g.pieces.some((x) => x.sid === p.sid)) state.g.pieces.push({ at: ymd(new Date()), ...p })
}
const spaceFields = (f, sid) => {
  const district = [f.district, f.area].filter(Boolean).join(' · ')
  // 位置由表单给（自动放的，或主理人在地图上点的）；没给就按区和地标放
  const pos = f.x != null && f.y != null ? { x: f.x, y: f.y, placed: !!f.placed } : { ...placeOnMap(f.district, f.area, sid), placed: false }
  const out = { name: String(f.name).trim(), city: '宁波', district, districtName: f.district || '', area: String(f.area || '').trim(), address: String(f.address || '').trim(),
    hours: String(f.hours || '').trim(), intro: String(f.intro || '').trim(), ...pos }
  // 没给封面（编辑页上没动过）：保留原来的
  if (f.cover !== undefined) out.cover = f.cover || ''
  // 自家小程序：编辑页给了才动（null = 拿掉）
  if (f.mini !== undefined) out.mini = miniOf(f.mini)
  return out
}
// 主理人添加自己的空间
export function createSpace(f) {
  stash()
  const sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  swapIn({ ...blankWorld(f.type), kind: 'own', sid, role: 'owner', openDays: f.openDays && f.openDays.length ? [...f.openDays] : [0, 1, 2, 3, 4, 5, 6],
    space: { appointmentOnly: false, bookingNote: '', cover: '', ...spaceFields(f, sid) } })
  state.entered = true
  addPiece({ sid, type: f.type, name: state.space.name, how: '你的空间' })
  markOp({ t: 'space', sid })
  return sid
}
export function updateSpace(f) {
  if (state.kind !== 'own') return false
  Object.assign(state.space, spaceFields(f, state.sid))
  if (f.type && f.type !== state.type) state.type = f.type
  if (f.openDays && f.openDays.length) state.openDays = [...f.openDays]
  const p = state.g.pieces.find((x) => x.sid === state.sid)
  if (p) { p.name = state.space.name; p.type = state.type }
  markOp({ t: 'space', sid: state.sid })
  return true
}
// 云上记着这家空间是这个微信号建的（换了手机、删过小程序以后）：在这台手机上把它恢复成「我的空间」。
// d = 云端给的 { type, openDays, space }；活动和名单随后由 sync.js 填进来
export function adoptOwn(sid, d) {
  const sp = d.space || {}
  const type = TEMPLATES[d.type] ? d.type : 'cafe'
  const world = { ...blankWorld(type), kind: 'own', sid, role: 'owner', cloud: 1, openDays: Array.isArray(d.openDays) && d.openDays.length ? [...d.openDays] : [0, 1, 2, 3, 4, 5, 6],
    space: { appointmentOnly: false, bookingNote: '', name: String(sp.name || ''), city: '宁波', district: sp.district || '', districtName: sp.districtName || '', area: sp.area || '', address: sp.address || '',
      hours: sp.hours || '', intro: sp.intro || '', cover: sp.cover || '', x: Number(sp.x) || 50, y: Number(sp.y) || 50, placed: !!sp.placed, mini: miniOf(sp.mini) } }
  // 这台手机上正开着它（之前是当客人点卡片进来的）：原地换成主理人的；否则先收着，在「我的 · 空间」里能看到
  if (state.sid === sid && (state.kind === 'own' || state.kind === 'remote') && !state.preview) swapIn(world)
  else state.g.shelf[sid] = world
  const p = state.g.pieces.find((x) => x.sid === sid)
  if (p) { p.how = '你的空间'; p.name = world.space.name; p.type = type } else addPiece({ sid, type, name: world.space.name, how: '你的空间' })
  return true
}
const nameOfSid = (sid) => (state.sid === sid && state.kind ? state.space.name : state.g.shelf[sid] ? state.g.shelf[sid].space.name : '')
// 我有的真实空间：正开着的 + 收着的
export function realSpaces() {
  const row = (w, sid, cur) => ({ sid, kind: w.kind, type: w.type, cur, name: shortName(w.space.name), district: w.space.district, address: w.space.address || '', hours: w.space.hours, intro: w.space.intro, x: w.space.x, y: w.space.y,
    joined: state.g.pieces.some((p) => p.sid === sid) })
  const out = Object.entries(state.g.shelf).map(([sid, w]) => row(w, sid, state.preview && sid === state.sid))
  if ((state.kind === 'own' || state.kind === 'remote') && !state.preview) out.unshift(row(state, state.sid, true))
  return out
}
export function switchSpace(sid) {
  if (!state.g.shelf[sid]) return false
  const w = plain(state.g.shelf[sid])
  stash()
  delete state.g.shelf[sid]
  swapIn(w)
  state.entered = true
  return true
}
// 把一个真实空间从这台手机上拿掉：拼图上的那一块一起拿掉。
// 正开着的就是它时，换到另一个真实空间；一个都不剩就回到入口页的状态。
// opt.local：只从这台手机上拿掉，不去动云上的（云上已经说它不在了的时候用）
export function removeSpace(sid, opt = {}) {
  const cur = state.sid === sid && (state.kind === 'own' || state.kind === 'remote')
  if (!cur && !state.g.shelf[sid]) return false
  if (cloudOn() && !state.preview) {
    const w = cur ? state : state.g.shelf[sid]
    dropOps((o) => o.sid === sid)
    if (!opt.local) {
      // 自己的空间：云上也删掉，朋友那边才知道它不在了。朋友转来的空间：把我在那里的报名取消，位置让出来
      if (w.kind === 'own') markOp({ t: 'delSpace', sid })
      else {
        (w.events || []).forEach((e) => { if (w.meId && e.registrations.some((r) => r.memberId === w.meId)) markOp({ t: 'quit', sid, eid: e.id }) })
        ;(w.bookings || []).forEach((b) => { if (w.meId && b.memberId === w.meId && ['pending', 'confirmed', 'proposed'].includes(b.status)) markOp({ t: 'unbook', sid, kid: b.id }) })
      }
    }
  }
  delete state.g.shelf[sid]
  state.g.pieces = state.g.pieces.filter((p) => p.sid !== sid)
  forgetGroup(sid)
  if (cur) {
    // 换到剩下的空间：自己的店优先，其次才是朋友转来的
    const keys = Object.keys(state.g.shelf)
    const next = keys.find((k) => state.g.shelf[k].kind === 'own') || keys[0]
    if (next) { const w = plain(state.g.shelf[next]); delete state.g.shelf[next]; swapIn(w); state.entered = true }
    else { swapIn(seed('gallery')); state.entered = false }
  }
  return true
}
// 回到示例（入口页）：真实空间先收好
export function leaveToGate() { stash(); swapIn(seed('gallery')); state.entered = false }
// 以示例主理人的身份看一圈
export function enterDemoOwner() { stash(); if (state.kind) swapIn(seed('gallery')); state.entered = true; state.role = 'owner' }

// 这台手机在各家名单上用的同一个记号，随机生成，不含任何个人信息。
// 主理人靠它分清「同一个人又发来一张卡片」和「另一个同名的人」。
export function myGid() {
  if (!state.g.profile.gid) state.g.profile.gid = 'g' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7)
  return state.g.profile.gid
}

// ----- 分享卡片 -----
const byTime = (a, b) => (a.date + a.time > b.date + b.time ? 1 : -1)
// 当前空间的一张卡片：ev = 哪场活动（不传就是空间本身），reg = 把我的报名带给主理人
export function cardOf(ev, reg) {
  const today = ymd(new Date())
  const more = ev ? [] : state.events.filter((e) => e.date >= today && !e.cancelled).sort(byTime).slice(0, 2)
  // 是谁转发的：成员转发记成员的名字；还没报名的人转发，沿用带他来的那个人。
  // 报名卡片是「我」发给主理人的，上面要写的是当初把活动转给我的人，不是我自己
  const broughtBy = state.kind === 'remote' ? state.inviter || '' : ''
  const inviter = reg ? broughtBy : state.role === 'member' && me.value ? me.value.name : broughtBy
  return { sid: state.sid, type: state.type, openDays: state.openDays, space: state.space, event: ev || null, more, inviter,
    reg: reg && me.value ? { name: me.value.name, plusOne: reg.plusOne, code: reg.code, gid: me.value.gid || '' } : null }
}
const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
export const whenLabel = (e) => `${Number(e.date.slice(5, 7))}月${Number(e.date.slice(8))}日 ${WK[new Date(e.date + 'T00:00:00').getDay()]} ${e.time}`
// 卡片封面：手机上的照片直接用；云上的照片用页面打开时下载好的那份（见 cloud.js 的 warm）；
// 生成的插画（data:）不行，交给微信截当前页面
const cardImage = (src) => shareImage(src)
export function shareInfo(ev, reg) {
  const path = cardPath(cardOf(ev, reg))
  const imageUrl = cardImage((ev && ev.cover) || state.space.cover)
  const title = reg && me.value ? `${me.value.name} 报名了${qt(ev.title)} · ${whenLabel(ev)}`
    : ev ? `${ev.title} · ${whenLabel(ev)}`
      : `${shortName(state.space.name)} · ${typeTag(state.type, state.kind)}${state.space.district ? ' · ' + state.space.district : ''}`
  return imageUrl ? { title, path, imageUrl } : { title, path }
}

function remoteWorld(p) {
  return { ...blankWorld(p.type), kind: 'remote', sid: p.sid, role: 'guest', inviter: p.inviter || '',
    space: { name: p.space.name, city: '宁波', district: p.space.district, address: p.space.address, hours: p.space.hours, intro: p.space.intro, cover: '', appointmentOnly: false, bookingNote: '', x: p.space.x, y: p.space.y } }
}
// 卡片带来的资料并进当前空间（主理人后来改了时间、地点，再转发一次就会更新）
function mergeCard(p) {
  const sp = p.space
  Object.assign(state.space, { name: sp.name, district: sp.district, hours: sp.hours, x: sp.x, y: sp.y })
  if (sp.address) state.space.address = sp.address
  const cutOff = sp.intro.endsWith('…') && String(state.space.intro || '').startsWith(sp.intro.slice(0, -1))
  if (sp.intro && !cutOff) state.space.intro = sp.intro
  state.type = p.type
  state.openDays = p.openDays
  const up = (e, full) => {
    const old = state.events.find((x) => x.id === e.id)
    const data = { title: e.title, date: e.date, time: e.time, place: e.place, capacity: e.capacity, price: e.price, membersOnly: e.membersOnly, allowPlusOne: e.allowPlusOne }
    if (full) data.desc = e.desc
    // 这场适合谁（0.24 起卡片里带着；旧版本发的卡片没有这一项，就不动手机上的）
    if (full && e.suit !== undefined) data.suit = e.suit
    if (old) Object.assign(old, data)
    else state.events.push({ id: e.id, desc: '', ...data, registrations: [] })
  }
  if (p.event) up(p.event, true)
  p.more.forEach((e) => up(e, false))
  if (p.inviter && !state.inviter && state.role === 'guest') state.inviter = p.inviter
}
const refCode = (inviter) => { const m = inviter && state.members.find((x) => x.name === inviter); return m ? m.inviteCode : inviter ? 'by:' + inviter : '' }
// 主理人点开客人发回来的报名卡片：记进名单。
// 认人靠 gid（每台手机一个随机记号，见 myGid）：同一个人又发一张就更新，另一个同名的人各记各的；
// 主理人之前手记的同名的人（还没有 gid）算同一个人，票号换成客人手里的那个，签到时才对得上。
export function importReg(ev, reg, inviter) {
  const who = (r) => memberById(r.memberId)
  const same = (m) => !!m && (reg.gid && m.gid ? m.gid === reg.gid : m.name === reg.name)
  if (reg.code && ev.registrations.some((r) => r.code === reg.code && r.plusOne === !!reg.plusOne && same(who(r)))) return { ok: true, dup: true, msg: `${reg.name} 的报名已经记过了` }
  let m = reg.gid ? state.members.find((x) => x.gid === reg.gid) : null
  // 客人自己改了名字：主理人没有另外改过（名字还是上一张卡片上的那个），名单就跟着改
  if (m && reg.name && m.name !== reg.name && m.cardName === m.name) m.name = reg.name
  if (!m) m = state.members.find((x) => x.name === reg.name && !x.gid)
  if (!m) m = addMember({ name: reg.name, referredBy: refCode(inviter) })
  if (reg.gid) m.gid = reg.gid
  m.cardName = reg.name
  const old = myReg(ev, m.id)
  // 这一行也记到云上（云上已经有本人自己报的那一行时，以 TA 自己报的为准，这里不会改乱）
  const toCloud = (x) => { if (ownReal()) { if (!x.rid) x.rid = newRid(); markOp({ t: 'add', sid: state.sid, eid: ev.id, rid: x.rid }) } }
  if (old) {
    const changed = old.plusOne !== !!reg.plusOne
    if (reg.code) old.code = reg.code
    old.plusOne = !!reg.plusOne
    toCloud(old)
    if (!changed) return { ok: true, dup: true, msg: `${m.name} 已经在名单里了` }
    if (old.status === 'confirmed' && seatsUsed(ev) > ev.capacity) return { ok: true, msg: `${m.name} 多带 1 位朋友，超出名额了` }
    promoteWaitlist(ev)
    return { ok: true, msg: `${m.name} 改了：${reg.plusOne ? '带 1 位朋友' : '不带朋友了'}` }
  }
  const need = 1 + (reg.plusOne ? 1 : 0)
  const full = seatsUsed(ev) + need > ev.capacity || waitlist(ev).length > 0
  ev.registrations.push({ memberId: m.id, plusOne: !!reg.plusOne, status: full ? 'waitlist' : 'confirmed', code: reg.code || code6(), checkedIn: false })
  toCloud(myReg(ev, m.id))
  return { ok: true, msg: full ? `名额满了，${m.name} 排在候补` : `收到 ${m.name} 的报名` }
}
// 点开一张卡片。asGuest：主理人「用朋友的眼睛看」自己的卡片
export function openShared(d, opt = {}) {
  const p = unpackCard(d)
  if (!p) return { ok: false, msg: '这张卡片打不开了，请对方再发一次。' }
  const curIsIt = state.sid === p.sid && (state.kind === 'own' || state.kind === 'remote')
  const mine = (curIsIt && state.kind === 'own') || (state.g.shelf[p.sid] && state.g.shelf[p.sid].kind === 'own')
  if (mine && !opt.asGuest) {
    // 自己的空间：回到主理人视角；卡片里带着别人的报名，就记进名单
    if (!(curIsIt && state.kind === 'own')) switchSpace(p.sid)
    const ev = p.event ? eventById(p.event.id) : null
    const msg = p.reg ? (ev ? importReg(ev, p.reg, p.inviter).msg : '这场活动已经不在了。') : ''
    return { ok: true, mine: true, eventId: ev ? ev.id : '', msg }
  }
  // 别人的空间：进去做客
  if (!(curIsIt && state.kind === 'remote' && !!state.preview === !!opt.asGuest)) {
    stash()
    if (!opt.asGuest && state.g.shelf[p.sid] && state.g.shelf[p.sid].kind === 'remote') {
      const w = plain(state.g.shelf[p.sid])
      delete state.g.shelf[p.sid]
      swapIn(w)
    } else swapIn({ ...remoteWorld(p), ...(opt.asGuest ? { preview: true } : {}) })
  }
  mergeCard(p)
  state.entered = true
  return { ok: true, mine: false, eventId: p.event ? p.event.id : '', msg: '' }
}
// 主理人：用朋友的眼睛看这场活动 / 这个空间
export function previewAsGuest(ev) {
  if (state.kind !== 'own') return null
  // 预约设置不在卡片里（太长），朋友是从云上看到的：预览时直接带过去，名额按主理人手机上的预约算
  const bk = { types: plain(state.bookingTypes || []), note: state.space.bookingNote || '', appt: !!state.space.appointmentOnly, use: useLocal(state.bookings || [], state.bookingTypes || []) }
  // 小组也一样：话题和云上最近的帖子（主理人收起来的不带），朋友报了名以后在预览里看得到。只放这次预览里，不碰云
  const grp = { topics: plain((state.topics || []).filter((t) => t.kind !== 'event')),
    posts: plain(((G[state.sid] || {}).posts || []).filter((p) => !p.hidden).slice(0, 30)).map((p) => ({ ...p, mine: false, liked: false, comments: p.comments.slice(-20).map((c) => ({ ...c, mine: false })) })) }
  // 自家小程序的链接：卡片里不带（朋友从云上拿到），预览时也直接带过去
  const mini = miniOf(state.space.mini)
  // 报名时的问题也不在卡片里（朋友从云上拿到）：预览时照着主理人手机上的带过去
  // 破冰卡的设置（主理人自己写的卡）也一样
  // 留念票的设置也一样
  const asks = {}, ices = {}, kps = {}
  state.events.forEach((e) => { if (e.ask) asks[e.id] = e.ask; if (e.ice) ices[e.id] = JSON.parse(JSON.stringify(e.ice)); if (e.kp) kps[e.id] = { ...e.kp } })
  const r = openShared(cardPath(cardOf(ev || null)).split('?d=')[1], { asGuest: true })
  if (r && r.ok && state.preview) {
    Object.assign(state, { bookingTypes: bk.types, slotUse: bk.use, topics: grp.topics, posts: grp.posts })
    Object.assign(state.space, { bookingNote: bk.note, appointmentOnly: bk.appt, mini })
    state.events.forEach((e) => { if (asks[e.id]) e.ask = asks[e.id]; if (ices[e.id]) e.ice = ices[e.id]; if (kps[e.id]) e.kp = kps[e.id] })
  }
  return r
}
export function exitPreview() { return state.preview ? switchSpace(state.sid) : false }
// 一张票的 6 位票号（只有真实空间的活动才有；示例里的票用二维码）
export function ticketCode(x) {
  if (x.kind === 'own' && (state.kind === 'own' || state.kind === 'remote')) { const e = eventById(x.eventId); const r = e && me.value && myReg(e, me.value.id); return r ? r.code : '' }
  if (x.kind === 'shelf') { const w = state.g.shelf[x.sid]; const e = w && w.events.find((v) => v.id === x.eventId); const r = e && e.registrations.find((v) => v.memberId === w.meId); return r ? r.code : '' }
  return ''
}
// 我在一场活动里的那一行报名（真实空间才有；正开着的这家或者收起来的那家）
export function myTicket(x) {
  let r = null
  if (x.kind === 'own' && (state.kind === 'own' || state.kind === 'remote')) { const e = eventById(x.eventId); r = e && me.value && myReg(e, me.value.id) }
  else if (x.kind === 'shelf') { const w = state.g.shelf[x.sid]; const e = w && w.events.find((v) => v.id === x.eventId); r = e && e.registrations.find((v) => v.memberId === w.meId) }
  return r || null
}
// 我在这场活动里是不是还排在候补
export const ticketWait = (x) => { const r = myTicket(x); return !!r && r.status === 'waitlist' }
// 票页用：我这一行（示例空间的票也算，演示签到以后的欢迎页）
export function ticketReg(x) {
  if (!x) return null
  const r = myTicket(x)
  if (r) return r
  if (x.kind === 'own' && !state.kind && me.value) { const e = eventById(x.eventId); return (e && myReg(e, me.value.id)) || null }
  return null
}
// 破冰卡页用：活动票的编号（own-活动 / sh-空间-活动）找到那场活动本身，和这台手机上记抽卡的那个键
export function iceEvent(id) {
  id = String(id || '')
  let m = /^own-(.+)$/.exec(id)
  if (m) {
    const ev = eventById(m[1])
    return ev ? { ev, key: (state.sid || state.type) + '.' + ev.id, host: state.role === 'owner' } : null
  }
  m = /^sh-(.+)-([^-]+)$/.exec(id)
  if (m) {
    const w = state.g.shelf[m[1]]
    const ev = w && (w.events || []).find((e) => e.id === m[2])
    return ev ? { ev, key: m[1] + '.' + ev.id, host: w.role === 'owner' } : null
  }
  return null
}
// 票上写谁的名字：收起来的那家用我在那家留的名字
export function ticketHolder(x) {
  if (x && x.kind === 'shelf') {
    const w = state.g.shelf[x.sid]
    const m = w && w.meId ? (w.members || []).find((v) => v.id === w.meId) : null
    if (m && m.name) return m.name
  }
  return me.value?.name || state.g.profile.name || '你'
}
// 真实空间里的客人：留个名字就报名（同时成为这家的社群成员）
export function signUp(ev, name, plusOne, answer, kp) {
  name = String(name || '').trim()
  let renamed = false
  if (!me.value) {
    if (!name) return { ok: false, msg: '怎么称呼你？' }
    joinWithInvite({ name, phone: '', inviteCode: '' })
  } else if (name && name !== me.value.name) { me.value.name = name; renamed = true } // 上次名字打错了，这次报名时改过来
  // 预览里的「朋友」是假扮的：同一个名字算同一个人，主理人自己反复试也不会记出一串重名
  if (!me.value.gid) me.value.gid = state.preview ? 'pv-' + me.value.name : myGid()
  if (!state.preview) state.g.profile.name = me.value.name
  const r = register(ev, me.value.id, plusOne, kp)
  if (r.ok && !state.preview) addPiece({ sid: state.sid, type: state.type, name: state.space.name, how: `报名了${qt(ev.title)}` })
  // 报名时顺手回答了主理人的问题：先报名，回答排在报名后面发（云上要先有我这一行）
  const ans = String(answer || '').trim()
  if (r.ok && state.kind === 'remote' && !state.preview && cloudOn()) {
    // 这台手机只知道自己的报名；云上告诉过它这场已经报了多少，就按那个数先估一下是不是候补（准数等云端回话）
    const mine = myReg(ev, me.value.id), s = ev.seats
    if (s && (s.used + 1 + (mine.plusOne ? 1 : 0) > s.cap || s.wait > 0)) {
      mine.status = 'waitlist'; r.msg = '名额已满，已加入候补'
      // 排候补的话，留念票只是记下想要
      if (mine.kp || mine.kx) { delete mine.kp; delete mine.kx; mine.kw = 1 }
    }
    markOp({ t: 'join', sid: state.sid, eid: ev.id })
    // 改了名字：我在这家报过的别的场次，名单上的名字也跟着改
    if (renamed) state.events.forEach((e) => { if (e.id !== ev.id && myReg(e, me.value.id)) markOp({ t: 'join', sid: state.sid, eid: e.id }) })
  }
  if (r.ok && ans && ev.ask) setMyAnswer(ev, ans)
  return r
}
