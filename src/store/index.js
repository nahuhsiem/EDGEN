// 原型阶段的数据层：全部存在本地（小程序 storage / 浏览器 localStorage）。
// 以后换成微信云开发或自建后端时，只需替换这里的读写函数。
import { reactive, watch, computed } from 'vue'
import { TEMPLATES, TYPE_KEYS } from './templates'
import { NEARBY, RECIPES, MUTUAL, OFFERS } from './extras'
import { SAMPLE_COLLABS, INCOMING, PLACES, ME_POS, RADIUS_KM, km, spacePos, LENDABLE, DEFAULT_SPLIT } from './collab'
import { CITIES } from './city'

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
    { id: 't2', kind: 'event', eventId: 'e0', title: `「${past.title}」现场`, desc: '活动结束后自动开的照片墙。', at: past.date },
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
  events.push({ id: 'e0', title: '十一月社群小聚', place: '店内', capacity: 20, membersOnly: true, price: 0, desc: '上个月的小聚，谢谢每一位来的人。', ...daysFromNow(-9, '19:00'), allowPlusOne: true,
    registrations: ['m1', 'm2', 'm3', 'm5', 'm7', 'm10'].map((m) => ({ memberId: m, plusOne: false, status: 'confirmed', code: code6(), checkedIn: true })) })
  events.push({ id: 'e00', title: '十月附近散步', place: '店门口集合', capacity: 12, membersOnly: false, price: 0, desc: '主理人带大家走了一圈附近。', ...daysFromNow(-30, '16:00'), allowPlusOne: false,
    registrations: ['m1', 'm3', 'm4', 'm7', 'm9'].map((m) => ({ memberId: m, plusOne: false, status: 'confirmed', code: code6(), checkedIn: true })) })
  // 第一个活动预置一些报名，第二个活动接近满员
  ;['m1', 'm2', 'm3', 'm4', 'm6'].forEach((m, i) =>
    events[0].registrations.push({ memberId: m, plusOne: i % 2 === 0, status: 'confirmed', code: code6(), checkedIn: false })
  )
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
watch(() => state.font, (f) => { if (typeof document !== 'undefined') document.documentElement.dataset.font = f }, { immediate: true })
export const tpl = computed(() => TEMPLATES[state.type])
export const isOwner = computed(() => state.role === 'owner')
export const me = computed(() => (state.role === 'member' ? state.members.find((m) => m.id === state.meId) : null))

export function resetDemo(type = state.type) {
  const font = state.font, entered = state.entered
  const fresh = seed(type)
  fresh.font = font; fresh.entered = entered
  Object.keys(state).forEach((k) => delete state[k])
  Object.assign(state, fresh)
}

export const memberById = (id) => state.members.find((m) => m.id === id)
export const eventById = (id) => state.events.find((e) => e.id === id)

export function referrerLabel(code) {
  if (!code) return '直接加入'
  const ch = state.channels.find((c) => c.code === code)
  if (ch) return ch.label
  const m = state.members.find((x) => x.inviteCode === code)
  return m ? `${m.name} 邀请` : '未知来源'
}

export function referredMembers(member) {
  return state.members.filter((m) => m.referredBy === member.inviteCode)
}

// ---------- 活动与报名 ----------
export const seatsUsed = (ev) =>
  ev.registrations.filter((r) => r.status === 'confirmed').reduce((s, r) => s + 1 + (r.plusOne ? 1 : 0), 0)
export const waitlist = (ev) => ev.registrations.filter((r) => r.status === 'waitlist')
export const myReg = (ev, memberId) => ev.registrations.find((r) => r.memberId === memberId)

export function register(ev, memberId, plusOne) {
  if (myReg(ev, memberId)) return { ok: false, msg: '已经报过名了' }
  const need = 1 + (plusOne ? 1 : 0)
  const full = seatsUsed(ev) + need > ev.capacity || waitlist(ev).length > 0
  const reg = { memberId, plusOne: !!plusOne, status: full ? 'waitlist' : 'confirmed', code: code6(), checkedIn: false }
  ev.registrations.push(reg)
  return { ok: true, reg, msg: full ? '名额已满，已加入候补' : '报名成功' }
}

export function cancel(ev, memberId) {
  const i = ev.registrations.findIndex((r) => r.memberId === memberId)
  if (i < 0) return
  ev.registrations.splice(i, 1)
  promoteWaitlist(ev)
}

// 有人取消后，按候补顺序补位（放得下才补，不跳队）
export function promoteWaitlist(ev) {
  for (const r of ev.registrations) {
    if (r.status !== 'waitlist') continue
    if (seatsUsed(ev) + 1 + (r.plusOne ? 1 : 0) <= ev.capacity) r.status = 'confirmed'
    else break
  }
}

export function checkInByCode(ev, code) {
  const r = ev.registrations.find((x) => x.code === String(code).trim())
  if (!r) return { ok: false, msg: '没有找到这张票' }
  if (r.status !== 'confirmed') return { ok: false, msg: '这位还在候补中' }
  if (r.checkedIn) return { ok: false, msg: `${memberById(r.memberId)?.name} 已签到过` }
  r.checkedIn = true
  const m = memberById(r.memberId)
  if (m) m.visits += 1
  return { ok: true, msg: `${m?.name || ''} 签到成功${r.plusOne ? '（+1）' : ''}` }
}

export function addEvent(data) {
  const ev = { id: uid('e'), registrations: [], ...data }
  state.events.push(ev)
  return ev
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
// 活动结束后自动开一个「现场」照片墙
export function ensureEventWalls() {
  const today = ymd(new Date())
  for (const e of state.events) {
    if (e.date < today && !state.topics.some((t) => t.eventId === e.id)) {
      state.topics.splice(1, 0, { id: uid('t'), kind: 'event', eventId: e.id, title: `「${e.title}」现场`, desc: '活动结束后自动开的照片墙。', at: today })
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
// 主理人提议一个新时间（改约）；客人接受后变成已确认
export function proposeTime(b, date, time, msg) {
  if (!FLOW[b.status].includes('proposed') || !date || !time) return false
  b.proposal = { date, time }
  b.status = 'proposed'
  if (msg && msg.trim()) b.ownerMsg = msg.trim()
  return true
}
export function acceptProposal(b) {
  if (b.status !== 'proposed' || !b.proposal) return false
  b.date = b.proposal.date; b.time = b.proposal.time; b.proposal = null; b.status = 'confirmed'
  return true
}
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
  return bt.unit === '组' ? list.length : list.reduce((s, b) => s + b.party, 0)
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
  const b = { id: uid('k'), typeId, date, time, party, memberId, note: note || '', status: bt.approval || time === FLEX ? 'pending' : 'confirmed', ownerMsg: '', proposal: null, at: ymd(new Date()) }
  state.bookings.push(b)
  return { ok: true, booking: b, msg: b.status === 'pending' ? '已提交，等主理人回复' : '预约成功' }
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
  if (msg !== undefined && msg.trim()) b.ownerMsg = msg.trim()
  if (status === 'arrived') { const m = memberById(b.memberId); if (m) m.visits += 1 }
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
export const spaceShort = (t) => (t === state.type ? state.space.name : TEMPLATES[t].space.name).replace(/（.*）/, '')
export const collabById = (id) => state.collabs.find((c) => c.id === id)
// 城市里所有能参加的活动：我这里的活动、联动活动、别的空间的活动；带上离「我」的距离
export function cityEvents() {
  const today = ymd(new Date())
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
  if (ev) add(state.type, `参加了「${ev.title}」`, ev.date)
  state.collabs.filter((c) => c.joined.includes(id)).forEach((c) => c.hosts.forEach((t) => add(t, `参加了联动「${c.title}」`, c.date, c.hosts.find((h) => h !== t))))
  ;(state.blinds || []).filter((b) => b.joined && b.revealed).forEach((b) => { add(b.dest, '去了一场盲盒之夜', b.date, b.from); add(b.from, '它发起的盲盒之夜', b.date, b.dest) })
  Object.keys(state.cityJoined).forEach((k) => {
    if (k.startsWith('other-')) add(k.slice(6), '报名了这里的活动', ymd(new Date()))
    if (k.startsWith('host-')) { const h = hostAppById(k.slice(5)); if (h) add(h.space, `参加了「${h.title}」`, h.date) }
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
  if (type !== state.type) resetDemo(type)
  state.role = 'guest'
  state.scanned = { [type]: ymd(new Date()) }
  state.entered = true
  state.boxes = []; state.boxClues = []
  giveBox(type, '第一次在店里扫码')
}
export function resetGate() { state.entered = false; state.scanned = {}; state.cityJoined = {} }

// ---------- 宁波图鉴：像收集一样，一处一处点亮 ----------
export function dex() {
  // 不显示总数：只列出你点亮的（按点亮的先后编号）和认识的人留下的线索
  const city = CITIES[state.space.city] || CITIES['宁波']
  const owner = state.role === 'owner'
  const un = owner ? ownerLit().map((t) => ({ type: t, how: t === state.type ? '你的空间' : '一起联动过', date: '' })) : myUnlocks()
  const found = un.map((u, i) => {
    const s = city.spaces.find((x) => x.type === u.type) || { type: u.type }
    return { no: String(i + 1).padStart(3, '0'), s, status: 'lit', name: spaceShort(u.type), label: TEMPLATES[u.type].label, how: u.how, date: u.date }
  })
  const clues = owner ? [] : revealed().map((r) => ({ s: city.spaces.find((x) => x.type === r.type) || { type: r.type }, status: 'clue', label: TEMPLATES[r.type].label, via: r.via }))
  return [...found, ...clues]
}
export const dexNoOf = (t) => dex().find((d) => d.s.type === t && d.status === 'lit')?.no || ''
// 徽章：每一类空间点亮一处，就得到那一类的徽章；再加几枚「真实连结」的里程碑
export function badges() {
  const lit = TYPE_KEYS.filter((t) => isUnlocked(t))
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
function qt(t) { return t.includes('「') ? t : `「${t}」` }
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
  const un = state.role === 'owner'
    ? ownerLit().map((t, i) => ({ type: t, how: t === state.type ? '你的空间' : '一起联动过', from: i ? state.type : undefined }))
    : myUnlocks()
  const placed = [], at = {}
  const free = (x, y) => !at[x + ',' + y]
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
  un.forEach((u, i) => {
    let x = 0, y = 0
    if (placed.length) {
      const parent = placed.find((p) => p.type === u.from) || placed[0]
      let spot = null
      for (let ring = 1; !spot && ring < 8; ring++) {
        for (let k = 0; k < 4 && !spot; k++) { const [dx, dy] = DIRS[(k + i) % 4]; if (free(parent.x + dx * ring, parent.y + dy * ring)) spot = [parent.x + dx * ring, parent.y + dy * ring] }
      }
      ;[x, y] = spot || [placed.length, 0]
    }
    const p = { ...u, x, y, parentType: placed.length ? (placed.find((q) => q.type === u.from) || placed[0]).type : null, no: i + 1 }
    placed.push(p); at[x + ',' + y] = p
  })
  return placed
}
