// 六种空间类型的模板：只影响文案、等级名称和成员档案里的可选字段。
// 成员在所有空间里统一叫「社群成员」。
export const TEMPLATES = {
  gallery: {
    label: '画廊',
    eventWord: '开幕 / 导览',
    tiers: ['社群成员', '常客', '核心成员'],
    fields: [
      { key: 'collectPref', label: '收藏偏好' },
      { key: 'purchases', label: '购藏记录' },
      { key: 'artists', label: '关注艺术家' },
    ],
    tags: ['新媒体', '纸本', '雕塑', '青年艺术家', '企业收藏'],
    space: {
      name: '月湖白盒子（示例画廊）',
      district: '海曙区 · 月湖',
      intro: '专注长三角青年艺术家的小型画廊。社群成员优先收到开幕、导览与新作预览。',
      hours: '周二至周日 10:30–18:30',
    },
    openDays: [2,3,4,5,6,0],
    bookingTypes: [{"name": "预约看展", "desc": "按时段入场，人少更好看。", "duration": 60, "slots": ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"], "capacity": 8, "unit": "人", "maxParty": 4, "membersOnly": false, "approval": false}, {"name": "私人导览", "desc": "策展人一对一带看，可预约看作品库存。", "duration": 90, "slots": ["11:00", "14:00", "16:00"], "capacity": 1, "unit": "组", "maxParty": 6, "membersOnly": true, "approval": true}],
    sampleEvents: [
      { title: '「潮汐线」群展开幕', place: '一层展厅', capacity: 40, membersOnly: false, price: 0, desc: '开幕茶会，艺术家在场。' },
      { title: '社群成员私享导览', place: '二层', capacity: 12, membersOnly: true, price: 0, desc: '策展人带看，限社群成员。' },
    ],
    sampleTopics: ['「潮汐线」展讨论区', '想看的下一个展'],
  },
  cafe: {
    label: '咖啡店',
    eventWord: '杯测 / 品鉴',
    tiers: ['社群成员', '熟客', '老朋友'],
    fields: [
      { key: 'taste', label: '口味偏好' },
      { key: 'usual', label: '常点' },
      { key: 'beans', label: '买过的豆子' },
    ],
    tags: ['手冲', '浓缩', '燕麦奶', '带电脑', '周末来'],
    space: {
      name: '慢半拍咖啡（示例）',
      district: '鄞州区 · 南塘老街',
      intro: '一间只有十个座位的小店。新豆到店、杯测和闭店后的小活动会先在这里通知。',
      hours: '每天 8:00–19:00，周一休',
    },
    openDays: [2,3,4,5,6,0],
    bookingTypes: [{"name": "订座", "desc": "店里座位少，周末建议提前订。", "duration": 90, "slots": ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"], "capacity": 10, "unit": "人", "maxParty": 4, "membersOnly": false, "approval": false}, {"name": "包场 / 小型聚会", "desc": "闭店后可包场，主理人确认后生效。", "duration": 120, "slots": ["19:30"], "capacity": 1, "unit": "组", "maxParty": 12, "membersOnly": true, "approval": true}],
    sampleEvents: [
      { title: '周六埃塞新豆杯测', place: '吧台', capacity: 8, membersOnly: false, price: 39, desc: '三支新豆，杯测后可购豆。' },
      { title: '熟客闭店夜聊', place: '店内', capacity: 10, membersOnly: true, price: 0, desc: '仅社群成员，闭店后小聚。' },
    ],
    sampleTopics: ['新豆试喝反馈', '想喝什么季节特调'],
  },
  restaurant: {
    label: '餐厅',
    eventWord: '主题晚宴',
    tiers: ['社群成员', '常客', '主桌'],
    fields: [
      { key: 'diet', label: '忌口 / 过敏' },
      { key: 'anniv', label: '纪念日' },
      { key: 'seat', label: '偏好座位' },
    ],
    tags: ['海鲜', '素食', '带孩子', '商务宴请', '品酒'],
    space: {
      name: '甬上小馆（示例）',
      district: '江北区 · 老外滩',
      intro: '做应季宁波菜的小馆。时令菜单、主厨晚宴和订位提醒都在这里。',
      hours: '午市 11:00–14:00，晚市 17:00–21:30',
    },
    openDays: [0,1,2,3,4,5,6],
    bookingTypes: [{"name": "订位", "desc": "午市、晚市都可订，请备注忌口。", "duration": 90, "slots": ["11:30", "12:00", "12:30", "17:30", "18:00", "18:30", "19:00", "19:30"], "capacity": 24, "unit": "人", "maxParty": 8, "membersOnly": false, "approval": false}, {"name": "包间", "desc": "最多 12 人，主理人确认菜单后生效。", "duration": 150, "slots": ["12:00", "18:00"], "capacity": 1, "unit": "组", "maxParty": 12, "membersOnly": false, "approval": true}],
    sampleEvents: [
      { title: '冬至主厨晚宴', place: '长桌', capacity: 16, membersOnly: false, price: 388, desc: '七道时令菜，可加配酒。' },
      { title: '新菜试吃会', place: '包间', capacity: 8, membersOnly: true, price: 0, desc: '仅社群成员，试吃并给反馈。' },
    ],
    sampleTopics: ['冬季菜单反馈', '想吃的时令菜'],
  },
  bookstore: {
    label: '独立书店',
    eventWord: '读书会 / 分享会',
    tiers: ['社群成员', '书友', '共读者'],
    fields: [
      { key: 'reading', label: '阅读偏好' },
      { key: 'bought', label: '买过的书' },
      { key: 'wishlist', label: '想要的书' },
    ],
    tags: ['小说', '社科', '诗歌', '绘本', '读书会常客'],
    space: {
      name: '半页书店（示例）',
      district: '海曙区 · 天一阁附近',
      intro: '一间选书很挑的小书店。新书到店、读书会和作者分享会先在这里通知书友。',
      hours: '每天 10:00–21:00',
    },
    openDays: [0,1,2,3,4,5,6],
    bookingTypes: [{"name": "阅读座位", "desc": "二楼安静阅读区，每段 3 小时。", "duration": 180, "slots": ["10:00", "13:00", "16:00", "19:00"], "capacity": 6, "unit": "人", "maxParty": 2, "membersOnly": false, "approval": false}, {"name": "场地预约（读书会 / 小型分享）", "desc": "社群成员可预约场地自办活动。", "duration": 120, "slots": ["14:00", "19:00"], "capacity": 1, "unit": "组", "maxParty": 20, "membersOnly": true, "approval": true}],
    sampleEvents: [
      { title: '十二月共读：《海边的房间》', place: '二楼阅读区', capacity: 15, membersOnly: false, price: 0, desc: '读到哪里都可以来聊。' },
      { title: '作者小范围见面', place: '店内', capacity: 20, membersOnly: true, price: 0, desc: '仅社群成员，现场签售。' },
    ],
    sampleTopics: ['本月共读讨论', '新书推荐墙'],
  },
  boutique: {
    label: '买手店',
    eventWord: '新品预览 / 私享会',
    tiers: ['社群成员', 'VIP', 'VVIP'],
    fields: [
      { key: 'size', label: '尺码' },
      { key: 'style', label: '风格偏好' },
      { key: 'purchases', label: '购买记录' },
    ],
    tags: ['日系', '设计师品牌', '古着', '配饰', '男装'],
    space: {
      name: '东岸买手店（示例）',
      district: '鄞州区 · 东部新城',
      intro: '小众设计师品牌买手店。新品预览、私享试穿和到货提醒只发给社群成员。',
      hours: '每天 11:00–21:00',
    },
    openDays: [0,1,2,3,4,5,6],
    bookingTypes: [{"name": "私人试穿", "desc": "店员一对一服务，提前把你的尺码备好。", "duration": 60, "slots": ["11:00", "13:00", "15:00", "17:00", "19:00"], "capacity": 1, "unit": "组", "maxParty": 3, "membersOnly": true, "approval": false}, {"name": "造型咨询", "desc": "带上你的衣橱照片，帮你搭配。", "duration": 45, "slots": ["14:00", "16:00", "18:00"], "capacity": 1, "unit": "组", "maxParty": 2, "membersOnly": false, "approval": true}],
    sampleEvents: [
      { title: '春夏新品预览', place: '店内', capacity: 20, membersOnly: true, price: 0, desc: '社群成员优先试穿、预订。' },
      { title: '设计师来店分享', place: '店内', capacity: 30, membersOnly: false, price: 0, desc: '设计师讲新系列。' },
    ],
    sampleTopics: ['到货许愿', '穿搭分享'],
  },
  bar: {
    label: '酒吧',
    eventWord: '品鉴 / 主题夜',
    tiers: ['社群成员', '熟客', '存酒会员'],
    fields: [
      { key: 'drinks', label: '偏好酒款' },
      { key: 'bottle', label: '存酒' },
      { key: 'seat', label: '常坐位置' },
    ],
    tags: ['威士忌', '鸡尾酒', '精酿', '低度', '周五常客'],
    space: {
      name: '夜航船酒吧（示例）',
      district: '江北区 · 老外滩',
      intro: '一间安静的鸡尾酒吧。主题夜、新酒单和存酒提醒都在这里。',
      hours: '每天 19:00–次日 2:00',
    },
    openDays: [0,1,2,3,4,5,6],
    bookingTypes: [{"name": "订位", "desc": "吧台和散座，留位 15 分钟。", "duration": 120, "slots": ["19:00", "20:00", "21:00", "22:00", "23:00"], "capacity": 16, "unit": "人", "maxParty": 6, "membersOnly": false, "approval": false}, {"name": "卡座 / 包场", "desc": "最多 10 人，主理人确认后生效。", "duration": 180, "slots": ["20:00", "21:30"], "capacity": 1, "unit": "组", "maxParty": 10, "membersOnly": true, "approval": true}],
    sampleEvents: [
      { title: '艾雷岛威士忌品鉴夜', place: '吧台', capacity: 12, membersOnly: false, price: 168, desc: '四款品鉴，含小食。' },
      { title: '存酒会员小聚', place: '里间', capacity: 10, membersOnly: true, price: 0, desc: '仅社群成员，调酒师新品试饮。' },
    ],
    sampleTopics: ['新酒单反馈', '想喝的主题夜'],
  },
}

export const TYPE_KEYS = ['gallery', 'cafe', 'restaurant', 'bookstore', 'boutique', 'bar']
