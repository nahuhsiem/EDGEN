// 原型阶段的数据层：全部存在本地（小程序 storage / 浏览器 localStorage）。
// 以后换成微信云开发或自建后端时，只需替换这里的读写函数。
import { reactive, watch, computed } from 'vue'
import { TEMPLATES } from './templates'

const KEY = 'edgen-v2'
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

const NAMES = ['林晓雯', '陈一舟', '周可', '王思远', '徐静', '应家豪', '俞佳', '胡晨', '邵雨桐', '史蔚然', '张默', '孙乐怡']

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
  }))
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
  // 第一个活动预置一些报名，第二个活动接近满员
  ;['m1', 'm2', 'm3', 'm4', 'm6'].forEach((m, i) =>
    events[0].registrations.push({ memberId: m, plusOne: i % 2 === 0, status: 'confirmed', code: code6(), checkedIn: false })
  )
  const cap2 = events[1].capacity
  members.slice(0, Math.min(cap2, 9)).forEach((m) =>
    events[1].registrations.push({ memberId: m.id, plusOne: false, status: 'confirmed', code: code6(), checkedIn: false })
  )
  const bookingTypes = tpl.bookingTypes.map((b, i) => ({ id: `b${i + 1}`, enabled: true, ...b, slots: [...b.slots] }))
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
  return {
    type,
    openDays: [...tpl.openDays],
    bookingTypes,
    bookings,
    space: { ...tpl.space, city: '宁波' },
    role: 'owner', // owner | member | guest
    meId: 'm10', // 社群成员视角下的「我」
    members,
    channels,
    events,
    announcements: [
      { id: 'a1', title: '本月安排', body: `欢迎来到${tpl.space.name}的社群。之后的${tpl.eventWord}、上新和临时变动都会在这里发，不用再翻群聊。`, pinned: true, at: daysFromNow(-2).date },
      { id: 'a2', title: '营业时间调整', body: `近期营业时间：${tpl.space.hours}。`, pinned: false, at: daysFromNow(-6).date },
    ],
    topics: tpl.sampleTopics.map((t, i) => ({
      id: `t${i + 1}`,
      title: t,
      body: '大家可以在这里留言，主理人会定期回复。',
      author: '主理人',
      at: daysFromNow(-3 - i).date,
      replies: i === 0 ? [{ author: '林晓雯', body: '很喜欢上次的安排！', at: daysFromNow(-1).date }] : [],
    })),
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

export const tpl = computed(() => TEMPLATES[state.type])
export const isOwner = computed(() => state.role === 'owner')
export const me = computed(() => (state.role === 'member' ? state.members.find((m) => m.id === state.meId) : null))

export function resetDemo(type = state.type) {
  const fresh = seed(type)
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
export function postTopic({ title, body }) {
  state.topics.unshift({ id: uid('t'), title, body, author: '主理人', at: daysFromNow(0).date, replies: [] })
}
export function reply(topic, body) {
  const author = state.role === 'owner' ? '主理人' : me.value?.name || '访客'
  topic.replies.push({ author, body, at: daysFromNow(0).date })
}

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
    joinedAt: daysFromNow(0).date, referredBy: inviteCode || '', inviteCode: id, visits: 0, spend: 0, extra: {},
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
  declined: { label: '已婉拒', cls: '' },
  cancelled: { label: '已取消', cls: '' },
}
const HOLDING = ['pending', 'confirmed', 'arrived'] // 这些状态占用名额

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
    return { time, left, past }
  })
}

// 未来 n 天里营业的日期
export function upcomingOpenDates(n = 14) {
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
  const slot = slotsFor(bt, date).find((s) => s.time === time)
  if (!slot) return { ok: false, msg: '没有这个时段' }
  if (slot.past) return { ok: false, msg: '这个时段已经过了' }
  const need = bt.unit === '组' ? 1 : party
  if (slot.left < need) return { ok: false, msg: '这个时段名额不够了' }
  const dup = state.bookings.find((b) => b.memberId === memberId && b.date === date && b.time === time && HOLDING.includes(b.status))
  if (dup) return { ok: false, msg: '这个时段你已经有预约了' }
  const b = { id: uid('k'), typeId, date, time, party, memberId, note: note || '', status: bt.approval ? 'pending' : 'confirmed', at: ymd(new Date()) }
  state.bookings.push(b)
  return { ok: true, booking: b, msg: bt.approval ? '已提交，等主理人确认' : '预约成功' }
}

// 状态流转：只允许合理的变化
const FLOW = {
  pending: ['confirmed', 'declined', 'cancelled'],
  confirmed: ['arrived', 'noshow', 'cancelled'],
  arrived: [], noshow: ['arrived'], declined: [], cancelled: [],
}
export function setBookingStatus(b, status) {
  if (!FLOW[b.status].includes(status)) return false
  b.status = status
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
