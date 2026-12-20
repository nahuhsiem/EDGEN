// 这一副牌（0.30 起）：给第一次坐到一桌的「朋友的朋友」，先做全女生的局。
// 写给谁：二三十岁，做创作、自己做事、在好几个国家生活过、爱冒险的女生。
//
// 怎么排的（社会心理学）：
// - 一层层加深、两个人都说（Aron 等 1997「快速亲近」）：三幕，初见 → 熟络 → 交心；「说说我」都提醒问回去。
// - 被看见：猜她、第一印象、匿名写了再猜是谁，都是「有人在认真看我」。
// - 相似又特别（Brewer 的最优独特性）：「我也是」找相同，「只有我」找不同。
// - 陌生人其实愿意聊深的，只是都低估了（Kardas、Kumar、Epley 2022）：第三幕直接问心里话，随时可以换一张。
// - 多问一句的人更讨人喜欢（Huang 等 2017）：「想听」把好奇心点出来；两两那几张只让你追问和听。
// - 具体的夸奖比想的更让人开心（Zhao、Epley 2021），聊完也总以为对方没那么喜欢自己（Boothby 2018 的 liking gap）：
//   所以一开始每人悄悄留意一个人，收尾时署名写给她，再送她两个词。
// - 第二次见面才算数：收尾有「约定」和互相都点了才看得到的「想加她」。
// 玩法是派对上人人都会的那些（轮流说、匿名写、举手、站队、两两聊），题目、名字、画面都是自己写的，没有照搬任何一副现成的牌。
// 不问收入数字、婚恋状态、身体外貌、政治、宗教。不记分，不排名。
// 这个文件不引用别的文件：云函数的测试也直接读它。

// 四幕。key 是轮的字母（卡的编号以它开头，云上也认）；theme 是这一幕整屏的光线；
// art 是幕间挂在墙上的那幅画（Agnes Pelton，1961 年去世，在中国已过版权期），w / h 是它在屏幕上的大小（rpx，按原画的比例，不裁）
export const ACTS = [
  { key: 'n', no: 'I', name: '初见', en: 'First Light', note: '笑一笑，猜一猜。先从轻的开始。', theme: 'a1', art: '/static/ice/p1.jpg', work: 'Awakening: Memory of Father, 1943', w: 524, h: 421 },
  { key: 'h', no: 'II', name: '熟络', en: 'Golden Hour', note: '多说一点自己：去过的地方，做过的决定。', theme: 'a2', art: '/static/ice/p2.jpg', work: 'Ahmi in Egypt, 1931', w: 316, h: 480 },
  { key: 'f', no: 'III', name: '交心', en: 'Candlelight', note: '说点心里话。慢慢说，大家只听。', theme: 'a3', art: '/static/ice/p3.jpg', work: 'Messengers, 1932', w: 346, h: 480 },
]
export const FINALE = { key: 'e', no: 'IV', name: '余温', en: 'Afterglow', note: '写给她，带走今晚。', theme: 'end', art: '/static/ice/p4.jpg', work: 'Resurgence, 1938', w: 380, h: 480 }
export const PAINTER = 'Agnes Pelton'
// 老名字（一台手机传着玩的那一页、测试还在用）
export const ROUNDS = ACTS

// 卡的种类。mode：say = 轮到谁谁来说；别的都是大家一起在手机上做的。
// {ta} = 她 / TA；{b} = 卡上点到的另一个人；{a} = 轮到的人
export const KINDS = {
  // 轮到谁，谁来说
  // 0.35：猜猜她、送给她都是「全桌对着轮到的那一位」（{a}），不再点名另一个人；问问她改成「问一桌」：轮到的人问，大家轮流答
  guess: { code: 'gu', mode: 'say', name: '猜猜{ta}', en: 'Guess', hint: '大家各猜一句，{a}最后揭晓。' },
  me: { code: 'me', mode: 'say', name: '说说我', en: 'My Turn', hint: '说完，有同感的人接着说一句。' },
  all: { code: 'al', mode: 'say', name: '一起来', en: 'All Together', hint: '' },
  dare: { code: 'da', mode: 'say', name: '小冒险', en: 'Little Dare', hint: '不想做也没关系：喝一口，换一张。' },
  heart: { code: 'he', mode: 'say', name: '心里话', en: 'Heart to Heart', hint: '慢慢说。大家只听，不评价。' },
  gift: { code: 'gi', mode: 'say', name: '送给{ta}', en: 'For Her', hint: '大家轮流说，{a}只听，最后说声谢谢。' },
  // 0.31：问问她。发到云上还是 me（wire）：云函数不用跟着改，旧版本的手机也认得
  ask: { code: 'as', mode: 'say', wire: 'me', name: '问一桌', en: 'Ask the Table', hint: '{a}先答，再顺着桌子一人一句。不想答，说「过」。' },
  // 大家一起
  word: { code: 'wd', mode: 'wall', name: '一个词', en: 'One Word', how: '每人写一个词，一起翻开。', after: '从最让你好奇的那个词开始，请{ta}说一句。', plus: '想听', max: 12, ph: '点这里，写一个词' },
  metoo: { code: 'mt', mode: 'metoo', name: '我也是', en: 'Me Too', how: '是的话，点一下。', after: '点了的人里，谁愿意讲一个？' },
  vote: { code: 'vo', mode: 'vote', name: '第一印象', en: 'First Impressions', how: '每人悄悄选一位，一起揭晓。', after: '被选到最多的人说说：是真的吗？' },
  nod: { code: 'no', mode: 'vote', name: '选一位', en: 'One Name', how: '每人悄悄选一位，一起揭晓。', after: '被选到的人，听一听就好。' },
  truths: { code: 'tr', mode: 'truths', name: '两真一愿', en: 'Two Truths, One Wish', how: '大家来猜：哪一件是愿望？', after: '请{a}讲讲那两件真的，还有这个愿望。' },
  line: { code: 'ln', mode: 'line', name: '光谱', en: 'Spectrum', how: '每人选一个位置，一起揭晓。', after: '站在两头的人，各说一句为什么。' },
  // 0.31：调色盘（艺术疗愈里开场常用的「选一种颜色」）。云上就是一张光谱卡（wire），五种颜色 = 五个位置，从暖到冷
  hue: { code: 'hu', mode: 'line', wire: 'line', name: '调色盘', en: 'Palette', how: '每人选一种颜色，一起揭晓。', after: '每一种颜色，请一位说说：为什么是它。' },
  atlas: { code: 'at', mode: 'wall', name: '地图', en: 'Atlas', how: '每人写一个地方，一起翻开。', after: '「想听」最多的那个地方，先讲。', plus: '想听', max: 16, ph: '点这里，写一个地方' },
  write: { code: 'wr', mode: 'write', name: '匿名写', en: 'Anonymous', how: '写一句交上去，不显示名字。都写好了，一起猜是谁写的。', after: '写的人愿意的话，多说两句。' },
  only: { code: 'on', mode: 'wall', name: '只有我', en: 'Only Me', how: '写好一起翻开。别人也做过，就点「我也是」。', after: '没人点「我也是」的，就是真的只有你。讲讲看。', plus: '我也是', max: 40, ph: '点这里写：我……' },
  duet: { code: 'du', mode: 'duet', name: '两两', en: 'Duet', how: '两个人一组，三分钟。', after: '回到桌上：每人用一句话，介绍刚才的{ta}。', afterDeep: '回到桌上。刚才听到的，留在两个人之间。' },
  pact: { code: 'pa', mode: 'wall', name: '约定', en: 'Pact', how: '写好一起翻开。想一起的，点「算我一个」。', after: '有人「算我一个」的，现在就约个时间。', plus: '算我一个', max: 40, ph: '点这里写：我想……' },
}
export const SAY_KINDS = Object.keys(KINDS).filter((k) => KINDS[k].mode === 'say')

// 一行一张：[种类, 中文, English, 光谱两头（中文|中文，English|English）]。种类后面带 * = 只在全女生的局里出
const D = {
  // ───────────── I 初见 · First Light ─────────────
  n: [
    ['guess-', '猜猜{b}手机里，哪个 App 用得最多？', 'Guess the app {b} opens most.'],
    ['guess-', '猜猜{b}小时候是哪种小孩：领头的、捣蛋的，还是角落里看书的？', 'Guess what kind of kid {b} was: the leader, the troublemaker, or the one reading in the corner.'],
    ['guess-', '猜猜{b}在机场是哪一种：提前三小时到，还是踩着点狂奔？', 'Guess {b} at an airport: three hours early, or sprinting to the gate?'],
    ['guess-', '猜猜{b}的行李箱里，一定会带的一样怪东西。', 'Guess the one odd thing {b} always packs.'],
    ['guess-', '猜猜{b}一个人在家，放的是什么音乐？', 'Guess what {b} plays when home alone.'],
    ['guess-', '猜猜{b}最拿手的一道菜，或者最常点的外卖。', "Guess {b}'s signature dish, or most-ordered takeout."],
    ['guess-', '猜猜{b}做过的第一份工作是什么？越离谱越好。', "Guess {b}'s very first job. The wilder the better."],
    ['guess-', '猜猜{b}会说几种语言？哪一种是吵架用的？', 'Guess how many languages {b} speaks, and which one is for arguing.'],
    ['me^', '你的名字（或者英文名）是怎么来的？', 'How did you get your name, or the one you go by?'],
    ['me-', '最近一次笑到停不下来，是因为什么？', "The last time you laughed until you couldn't stop?"],
    ['me', '你住过的地方里，哪个房间你最想念？', "Of all the places you've lived, which room do you miss most?"],
    ['me-', '说一笔你花得最值的小钱。', 'The best small money you ever spent.'],
    ['me-', '你包里此刻最能说明「你是谁」的一样东西，拿出来看看。', 'Show us the one thing in your bag that says the most about you.'],
    ['me-', '你最近迷上的一件小事是什么？', "A small thing you're obsessed with lately."],
    ['me-', '哪个城市的哪一条街，你闭着眼都能走？', 'A street, in any city, you could walk with your eyes closed.'],
    ['me', '你做过最说走就走的一件事？', "The most spontaneous thing you've ever done."],
    ['me-', '你在朋友里通常是哪个角色：组局的、订餐厅的、迟到的，还是负责笑的？', 'In your friend group, are you the planner, the one who books, the late one, or the one who laughs?'],
    ['me-', '说一个你坚持了很多年、没什么道理的小习惯。', "A small habit you've kept for years for no good reason."],
    ['me^', '你今天是怎么坐到这一桌的？说说你和带你来的那个人。', 'How did you end up at this table? Tell us about you and whoever brought you.'],
    ['me$-', '如果今晚必须为这一桌点一首歌，你点哪首？', 'If you had to put on one song for this table tonight, which one?'],
    ['all-', '数到三，一起指向最可能明天就飞去另一个国家的人。被指最多的，说说上一次。', "On three, point at whoever's most likely to fly to another country tomorrow. Most-pointed tells us about the last time."],
    ['all-', '从轮到的人开始，每人报出自己住过的所有城市，看谁和谁重叠了。', "Starting with whoever's turn it is, name every city you've lived in. See who overlaps."],
    ['all$', '一分钟内，找出这一桌所有人都有的一个共同点，越冷门越好。', 'In one minute, find one thing everyone here has in common. The more obscure the better.'],
    ['all', '每人轮流说一件「我从来没有……」，做过的人举杯喝一口。', 'Take turns: "I have never..." Anyone who has, takes a sip.'],
    ['all^', '每人给右手边的人倒一点喝的，然后一起举杯，用各自会的语言说「干杯」。', 'Pour for the person on your right, then toast in every language you know.'],
    ['all$-', '数到三，一起指向最会挑餐厅的人。下一次的局，{ta}来选。', 'On three, point at whoever picks the best restaurants. Next time, that person chooses.'],
    ['dare-', '把相册里最近一张「没发出去」的照片给大家看，说说为什么没发。', "Show the most recent photo you didn't post, and say why."],
    ['dare', '用你会的另一种语言（或者方言），说一句你最喜欢的话，再翻译。', 'Say your favourite line in another language or dialect, then translate.'],
    ['dare-', '模仿一下你妈妈（或者老板）给你发语音的样子。', 'Do an impression of your mum (or your boss) leaving you a voice message.'],
    ['dare-', '给大家看你的手机屏保，用十秒钟讲它的故事。', 'Show your lock screen and give us its ten-second story.'],
    ['dare-', '请{b}随便说一个数字，翻到相册里对应的那张照片，讲讲它。', '{b} names any number. Scroll to that photo and tell its story.'],
    ['dare-', '用三个表情，讲你今天的一天。大家来猜。', 'Tell your day in three emoji. The table guesses.'],
    ['gift-', '说一说，{b}身上哪个细节让你第一眼就注意到了。', 'Name the detail about {b} you noticed first.'],
    ['gift-', '对{b}说：「见到你之前，我听说你……；见到之后，我觉得你……」', 'To {b}: "Before tonight I\'d heard you... Now that we\'ve met, I think you..."'],
    ['gift-', '凭直觉，送{b}一个{ta}可能会喜欢的地方：一座城市、一家店都行。', 'On instinct, recommend {b} one place: a city, a shop, anything.'],
    ['gift-', '猜一个{b}的隐藏技能，再请{ta}说说对不对。', 'Guess a hidden talent of {b}, then ask if you got it right.'],
    // 大家一起
    ['word^', '用一个词，说说此刻的自己。', 'One word for how you arrive tonight.'],
    ['word^-', '用一个词，形容你的这一周。', 'One word for your week.'],
    ['metoo^-', '我今天出门前，至少换过一次衣服。', 'I changed outfits at least once before coming tonight.'],
    ['metoo-', '我一个人去看过电影。', "I've gone to the movies alone."],
    ['metoo-', '我会给家里的植物、车或者行李箱起名字。', 'I name my plants, my car or my suitcase.'],
    ['metoo', '我在不会说当地语言的地方，迷过路。', "I've been lost somewhere I couldn't speak the language."],
    ['metoo-', '我手机里存着很多舍不得删的截图。', "My phone is full of screenshots I can't delete."],
    ['metoo', '我搬过五次以上的家。', "I've moved more than five times."],
    ['metoo-', '我曾经为了一顿饭，专门去一座城市。', "I've travelled to a city just for a meal."],
    ['metoo', '我有一个家里人不知道的小爱好。', "I have a hobby my family doesn't know about."],
    ['metoo^', '我来之前，其实有一点点紧张。', 'I was a little nervous before coming.'],
    ['metoo-', '飞机起飞的时候，我会偷偷许愿。', 'I make a secret wish when the plane takes off.'],
    ['metoo', '我在凌晨四点的机场或者车站等过车。', "I've waited at an airport or station at 4 a.m."],
    ['metoo-', '我至今留着一张很多年前的票根。', 'I still keep a ticket stub from years ago.'],
    ['vote', '凭第一印象：在座谁最像会突然消失两周，回来说「我去学潜水了」？', 'First impression: who here would vanish for two weeks and come back a certified diver?'],
    ['vote-', '凭第一印象：谁的行李箱收得最整齐？', 'First impression: who has the most perfectly packed suitcase?'],
    ['vote', '凭第一印象：谁最可能和路边的陌生人聊上半小时？', "First impression: who'd end up chatting with a stranger for half an hour?"],
    ['vote-', '凭第一印象：谁家里的书最多？', 'First impression: who owns the most books?'],
    ['vote', '凭第一印象：谁最可能在某个周一早上，给老板发一句「我想辞职去开店」？', 'First impression: who\'s most likely to text the boss one Monday: "I\'m quitting to open a shop"?'],
    ['vote-', '凭第一印象：谁的歌单最让人意外？', 'First impression: whose playlist would surprise us most?'],
    ['truths', '写三件关于你的事：两件真的，一件是你希望是真的。', 'Three things about you: two true, one you wish were true.'],
    ['truths', '旅途版：三件你在路上做过的事。两件真的，一件是你还想做的。', "Travel edition: three things you've done on the road. Two true, one still on your list."],
    ['line-', '旅行的时候，你是哪一种？', 'When you travel, which are you?', '做好攻略|落地再说', 'Plan everything|Figure it out there'],
    ['line^', '周五晚上，你更想要哪一种？', 'Friday night: which do you want more?', '一桌人的局|一个人的沙发', 'A full table|My own sofa'],
    ['line^', '认识新朋友的时候，你通常是？', 'Meeting new people, you usually...', '先开口的|等别人开口的', 'Speak first|Wait'],
    ['line-', '点菜的时候，你是？', 'When you order...', '永远点那一道|每次都试新的', 'Always the same dish|Something new every time'],
    ['write-', '你小时候最想成为什么？', 'What did you want to be as a kid?'],
    ['write-', '你相册里最近的一张照片，拍的是什么？', 'The most recent photo in your camera roll: what is it?'],
    ['write-', '你做过最离谱的一份工，或者一件差事，是什么？', "The most ridiculous job or errand you've ever done."],
    ['write', '如果明天突然多出一整天，你第一件事做什么？', "If tomorrow came with a free extra day, what's the first thing you'd do?"],
    ['write', '你最常被别人误会成哪一种人？', 'What do people most often mistake you for?'],
    ['only', '写一件事：你觉得在座只有你做过。', 'Write one thing you think only you, at this table, have done.'],
    ['duet-', '互相猜：早起还是熬夜，咖啡还是茶，做计划还是说走就走？', 'Guess about each other: early bird or night owl, coffee or tea, planner or just-go?'],
    ['duet-', '各挑一张手机里最近拍的、愿意给人看的照片，讲讲它背后的事。', "Each pick a recent photo on your phone you're happy to show, and tell the story behind it."],
    ['duet-', '各用一分钟介绍自己，但是不许提工作。', 'One minute each to introduce yourself. No mentioning work.'],
    ['duet-', '一起找出：一件你们都受不了的小事，和一样都偷偷喜欢的东西。', 'Find together: one small thing you both can\'t stand, and one thing you both secretly love.'],
    // ── 0.31 加的：从艺术疗愈里取材（颜色、意象、物件、感官、被看见），还有「问问她」和「调色盘」。轮到谁说的在前 ──
    ['guess-', '猜猜{b}的家里，哪一种颜色最多？', "Guess the colour there's most of in {b}'s home."],
    ['guess-', '猜猜{b}如果去学一门手艺，会选什么：陶艺、花艺、木工，还是调酒？', 'Guess the craft {b} would take up: pottery, flowers, woodwork, or cocktails?'],
    ['guess-', '猜猜{b}的相册里，哪一种照片最多：人、食物、天空，还是截图？', "Guess what fills {b}'s camera roll: people, food, skies, or screenshots?"],
    ['guess-', '猜猜{b}早上醒来，做的第一件事是什么？', 'Guess the first thing {b} does after waking up.'],
    ['guess-', '猜猜{b}上学的时候，最喜欢哪一门课？', "Guess {b}'s favourite subject at school."],
    ['guess-', '猜猜{b}会为了什么，排一个小时的队？', 'Guess what {b} would queue an hour for.'],
    ['me-', '你小时候的房间是什么样的？墙上有什么？', 'What was your childhood bedroom like? What was on the walls?'],
    ['me', '哪一种颜色，你小时候不喜欢，现在很喜欢？', 'A colour you disliked as a kid and love now.'],
    ['me-', '你身上（或者包里）哪一样东西，跟了你最久？', 'What on you, or in your bag, has been with you the longest?'],
    ['me', '说一件让你站着看了很久的作品：一幅画、一栋楼、一部电影都算。', 'A work you stood in front of for a long time: a painting, a building, a film.'],
    ['me-', '最近一次让你觉得「真好看」的东西是什么？', 'The last thing that made you think: how beautiful.'],
    ['me-', '如果给你一面空墙，你会挂什么？', 'Given one empty wall, what would you hang?'],
    ['me', '你的手，最会做的一件事是什么？', 'What are your hands best at?'],
    ['all^', '环顾四周：每人说一样这个房间里，你觉得好看的东西。', 'Look around: each name one thing in this room you find beautiful right now.'],
    ['all-', '每人用手机拍一张此刻的桌面，不许摆。放在一起看：哪一张最像今晚？', 'Each take one unposed photo of the table right now. Side by side: which one feels most like tonight?'],
    ['all', '从轮到的人开始，一人说一种颜色，凑出今晚这一桌的调色盘。', "Starting with whoever's turn it is, each add one colour to build this table's palette."],
    ['all$', '一起给今晚这一桌起个名字，像给一个展览起名字。', "Together, name this table, the way you'd title an exhibition."],
    ['dare-', '用十秒钟，在餐巾纸（或者手机）上画{b}。画得越不像越好。', 'Ten seconds to draw {b}, on a napkin or your phone. The less accurate the better.'],
    ['dare-', '翻出相册里一张最像「此刻的你」的照片，给大家看。', 'Find the photo in your camera roll that feels most like you right now, and show us.'],
    ['dare', '闭上眼睛十秒钟，然后说出你听到的三种声音。', 'Close your eyes for ten seconds, then name three sounds you heard.'],
    ['gift-', '送{b}一种颜色。说说为什么是它。', 'Give {b} a colour, and say why.'],
    ['gift-', '如果{b}是一种天气，你觉得是什么？', 'If {b} were weather, what would it be?'],
    ['gift-', '凭第一印象，给{b}配一首歌，或者一种歌。', 'On first impression, pair {b} with a song, or a kind of song.'],
    ['ask-', '问{b}一个问题：你一进门就想问的那个。', "Ask {b} the thing you've wanted to ask since you walked in."],
    ['ask-', '问{b}：最近什么事，让你一想到就开心？', "Ask {b}: what's making you happy lately, just thinking of it?"],
    ['ask-', '请{b}问你一个问题，什么都可以。你来答。', 'Invite {b} to ask you one question, anything at all. You answer.'],
    ['ask-', '问{b}：你今天过得怎么样？要听真的版本。', 'Ask {b}: how was your day? The real version.'],
    // 大家一起
    ['hue^', '选一种颜色，代表此刻的你。', 'Pick the colour of how you arrive tonight.'],
    ['hue^', '你的这一周，是哪一种颜色？', 'What colour has your week been?'],
    ['word^', '如果此刻的心情是一种天气，是什么？', 'If your mood right now were weather, what would it be?'],
    ['word-', '用一种味道，形容你的今天。', 'One flavour for your day.'],
    ['word', '如果你是一种材质，会是什么？丝、陶、玻璃、羊毛、木头……', 'If you were a material: silk, clay, glass, wool, wood... which?'],
    ['word^', '一天里，你最喜欢哪一段光？', 'Which light of the day is yours?'],
    ['word-', '用一种声音，形容你住的城市。', 'One sound for the city you live in.'],
    ['metoo', '我小时候很爱画画，后来不知道什么时候停了。', 'I loved drawing as a kid, and somewhere along the way I stopped.'],
    ['metoo-', '我会因为一家店的灯光好看，就走进去。', "I've walked into a place just because the light was beautiful."],
    ['metoo-', '我手机里，有一个只给自己看的相册。', "There's an album on my phone that's only for me."],
    ['metoo', '我一个人在美术馆，待过一整个下午。', "I've spent a whole afternoon alone in a museum."],
    ['metoo', '闻到某种味道，我会一下子回到小时候。', 'A certain smell can take me straight back to childhood.'],
    ['metoo-', '我曾经因为一首歌，在路上停下来。', 'A song has stopped me in the street.'],
    ['metoo', '在某座城市里，我有一个只属于自己的角落。', "In some city, there's a corner that's only mine."],
    ['vote-', '凭第一印象：谁小时候的房间，墙上贴得最满？', 'First impression: whose childhood bedroom walls were the most covered?'],
    ['vote', '凭第一印象：谁最可能站在一幅画前面，看到掉眼泪？', "First impression: who'd be moved to tears in front of a painting?"],
    ['vote-', '凭第一印象：谁的家里，颜色最多？', 'First impression: whose home has the most colour?'],
    ['vote$', '凭第一印象：谁最可能记住今晚每个人说过的话？', "First impression: who'll remember everything that was said tonight?"],
    ['vote-', '凭第一印象：谁会把一趟旅行，拍成一部好看的小电影？', "First impression: who'd turn a trip into a beautiful little film?"],
    ['line', '逛美术馆的时候，你是？', 'In a museum, you...', '一件一件慢慢看|直奔最想看的那件', 'See every piece slowly|Head straight for the one'],
    ['line-', '你的书桌更像？', 'Your desk is more...', '空空的|满满的', 'Bare|Gloriously full'],
    ['line-', '有人拿出相机的时候，你更常是？', 'When a camera comes out, you are...', '拍的那个|被拍的那个', 'Behind it|In front of it'],
    ['line-', '你喜欢的颜色，更靠近哪一边？', 'Your colours lean...', '黑白灰|越鲜艳越好', 'Black, white, grey|The brighter the better'],
    ['write-', '你小时候最常画的东西是什么？', 'What did you draw most as a child?'],
    ['write-', '开会或者打电话的时候，你会在纸上乱画什么？', 'What do you doodle during meetings or calls?'],
    ['write', '如果把你的今天画成一幅画，画的名字叫什么？', "If today were a painting, what's its title?"],
    ['write-', '你家里最舍不得扔的一样东西是什么？', "The one thing at home you can't throw away."],
    ['only-', '写一样东西：你觉得在座只有你在收藏。', 'Write something you think only you, at this table, collect.'],
    ['only', '写一个地方：你觉得在座只有你去过。', 'Write a place you think only you, at this table, have been.'],
    ['truths-', '物件版：三样你拥有的东西。两样真的，一样是你一直想要的。', "Objects edition: three things you own. Two true, one you've always wanted."],
    ['duet-', '各送对方一种颜色，再说为什么是它。', 'Give each other a colour, and say why that one.'],
    ['duet-', '各拿出身上的一样小东西，讲讲它是怎么来的。', 'Each take out one small thing you have on you, and tell where it came from.'],
    ['duet-', '互相猜：对方的家是什么样的？各猜三个细节，再对答案。', "Guess each other's home: three details each, then compare notes."],
    // 0.35：Mei 办完一场活动后重写。全桌都能接，不点名另一个人，更深一点
    ["guess", "大家猜猜：小时候，大人最常对{a}说的一句话是什么？", "Everyone guess: as a child, what did grown-ups say to {a} most often?"],
    ["guess", "大家猜猜：{a}做过最大胆的一个决定，是关于什么的？", "Everyone guess: what was the boldest decision {a} ever made about?"],
    ["guess", "大家猜猜：朋友们会用哪三个词形容{a}？", "Everyone guess: which three words do friends use to describe {a}?"],
    ["guess", "大家猜猜：{a}最容易被什么打动：一句话、一个画面，还是一段音乐？", "Everyone guess: what moves {a} most easily: a sentence, an image, or a piece of music?"],
    ["guess", "大家猜猜：十六岁的{a}，以为自己现在会在做什么？", "Everyone guess: at sixteen, what did {a} imagine doing by now?"],
    ["guess", "大家猜猜：{a}一个人待着的时候，最常想些什么？", "Everyone guess: when alone, what fills the mind of {a}?"],
    ["me", "最近哪一刻，你觉得自己特别「活着」？", "Lately, when did you feel most alive?"],
    ["me", "你身上有哪一点，是第一次见面的人通常看不出来的？", "What about you do people usually miss on first meeting?"],
    ["me", "最近有什么事，让你改变了一点想法？", "What changed your mind lately, even a little?"],
    ["me", "不许说工作和城市，你会怎么介绍自己？", "Without mentioning work or city, how would you introduce yourself?"],
    ["me", "有什么事，你一做就觉得「这才是我」？", "What do you do that makes you feel: this is me?"],
    ["me", "你最近在好奇什么？好奇到会半夜去查的那种。", "What are you curious about lately, the kind you look up at midnight?"],
    ["me", "有没有一个陌生人，在你的人生里留下过一个瞬间？", "Has a stranger ever left you a moment that stayed?"],
    ["me", "朋友遇到什么事，第一个会想到找你？", "What do friends come to you for first?"],
    ["me", "你第一次觉得「世界好大」，是在哪里？", "Where did you first feel how big the world is?"],
    ["all", "每人用一句话介绍自己：只说最近让你开心的一件小事。", "Everyone, introduce yourself in one sentence: only a small thing that made you happy lately."],
    ["all", "从轮到的人开始，每人说一样最近在学、还学得很烂的东西。", "Starting with whoever is up, everyone names something they are learning and still bad at."],
    ["all", "每人说一个一天里只属于自己的小仪式。", "Everyone shares a small daily ritual that belongs only to them."],
    ["all", "每人说一句：来之前，你心里对今晚的一个小念头。", "Everyone: one small thought you had about tonight before you came."],
    ["all$", "每人说一句：坐下到现在，谁的哪句话你记住了。", "Everyone: since sitting down, whose words have stayed with you?"],
    ["gift", "凭第一印象，大家各送{a}一个词。最喜欢的那个，留下。", "On first impression, everyone offers {a} one word. The favourite one stays."],
    ["gift", "大家各说一句：{a}今晚身上，哪一个细节最好看。", "Everyone: which detail about {a} tonight is the loveliest?"],
    ["gift", "凭直觉，大家各送{a}一座最适合生活的城市。", "Trust your gut: everyone gives {a} the city that would suit best."],
    ["ask", "向全桌问一个问题：你一坐下就想问大家的那个。", "Ask the table the question you wanted to ask the moment you sat down."],
    ["ask", "问大家：最近一次心里一亮，是因为什么？", "Ask the table: what last made something light up inside you?"],
    ["ask", "问大家：小时候最想成为的那个人，现在离你远吗？", "Ask the table: the person you wanted to be as a child, how far are you from them now?"],
    ["metoo", "我对今晚，其实有一点期待。", "I was secretly looking forward to tonight."],
    ["metoo", "我最近为一件很小的事，哭过一次。", "I cried recently over something small."],
    ["metoo", "我有一个很少跟人说起的梦想。", "I have a dream I rarely tell anyone."],
    ["metoo", "我最近，正在考虑一个大决定。", "I'm weighing a big decision right now."],
    ["metoo", "在人群里，我常常觉得自己有点不一样。", "In a crowd I often feel a little different."],
    ["metoo", "我现在过的生活，和小时候想的完全不一样。", "My life now is nothing like I imagined as a child."],
    ["metoo$", "坐下到现在，我已经想多认识这里的某个人了。", "Since sitting down, I already want to know someone here better."],
    ["vote", "凭第一印象：谁身上藏着最多还没讲的故事？", "First impression: who's carrying the most untold stories?"],
    ["vote", "凭第一印象：谁最可能某天突然寄来一张明信片？", "First impression: who is most likely to send a postcard out of nowhere?"],
    ["write", "写一个你希望今晚有人问你的问题。", "Write a question you hope someone asks you tonight."],
    ["write", "写一件你最近很骄傲、但没跟人说过的小事。", "Write a small thing you're proud of lately and haven't told anyone."],
    ["write", "写一个你最想再活一次的瞬间。", "Write a moment you'd love to live again."],
    ["word^", "用一个词，说说你最近在找的东西。", "One word: what you've been looking for lately."],
    ["word$", "第一幕结束，用一个词说说现在的你。", "End of act one: one word for who you are right now."],
    ["line^", "来之前，你对今晚是？", "Before coming, how did you feel about tonight?", "有点紧张|很期待", "A little nervous|Excited"],
    ["line", "你更常被什么带着走？", "What carries you more often?", "好奇心|责任感", "Curiosity|Duty"],
    ["line", "你的生活，现在更像？", "Your life right now is more like?", "一首慢歌|一段即兴", "A slow song|An improvisation"],
    ["only", "写一件你做过的勇敢的事：你觉得在座只有你做过。", "Write a brave thing you've done that you think no one else here has."],
    ["dare", "在餐巾纸上用一条线，画出你这一年的样子，给大家看。", "On a napkin, draw your year as a single line, then show everyone."],
    ["dare", "说一句你一直想对陌生人说的话，现在对这一桌说。", "Say something you've always wanted to tell strangers, to this table, now."],
  ],
  // ───────────── II 熟络 · Golden Hour ─────────────
  h: [
    ['me^', '哪座城市，把你变成了另一个人？', 'Which city turned you into someone else?'],
    ['me', '说一件你这两年彻底改变了看法的事。', "Something you've completely changed your mind about in the last two years."],
    ['me', '你做过最「不划算」、但一点也不后悔的决定是什么？', "The least sensible decision you've never regretted."],
    ['me^', '你在做什么的时候，会完全忘了时间？', 'What makes you lose track of time?'],
    ['me', '说一次你一个人在外面，突然觉得「我可以」的时刻。', 'A moment, out there on your own, when you suddenly thought: I can do this.'],
    ['me', '你现在做的事，和十八岁的你想的一样吗？', 'Is what you do now anything like what you imagined at eighteen?'],
    ['me', '你最近在悄悄努力的一件事是什么？', 'What are you quietly working on right now?'],
    ['me', '有没有一句别人随口说的话，你一直记到现在？', 'A throwaway line someone said that you still carry.'],
    ['me', '你离开过的地方里，哪一个你至今还会梦到？', "Of the places you've left, which one do you still dream about?"],
    ['me', '说一件你很想做、但一直在找借口的事。大家帮你把借口拆掉。', 'Something you want to do but keep finding excuses for. Let the table take the excuses apart.'],
    ['me-', '你的钱，花在哪里最不心疼？', 'Where does your money go without a flicker of guilt?'],
    ['me-', '什么样的人，会让你一见面就想和{ta}做朋友？', 'What kind of person makes you want to be friends on sight?'],
    ['me', '你到现在为止，最大的一次「重新开始」是什么时候？', 'Your biggest fresh start so far.'],
    ['me', '说一样你亲手做出来、很骄傲的东西。', "Something you made with your own hands that you're proud of."],
    ['me', '你正在做的事里，哪一部分别人看不到，你却最在乎？', 'In what you do, which part does no one see, yet you care about most?'],
    ['me', '说一次「差点就放弃了」的时候。是什么让你留了下来？', 'A time you nearly quit. What made you stay?'],
    ['guess-', '猜猜{b}最欣赏的一位女性是谁，再请{ta}说说为什么。', 'Guess a woman {b} deeply admires, then ask why.'],
    ['guess-', '猜猜{b}如果不做现在的事，会去做什么？', 'Guess what {b} would be doing, if not this.'],
    ['guess-', '猜猜十年前的{b}，会怎么看现在的{ta}？', "Guess what {b} of ten years ago would make of today's {b}."],
    ['guess-', '猜猜{b}心情不好的时候，会去哪里待着？', 'Guess where {b} goes when the day has gone wrong.'],
    ['guess-', '猜猜{b}最想重新过一遍的是哪一年？', 'Guess the year {b} would live all over again.'],
    ['guess-', '猜猜{b}上一次哭，是因为感动、生气，还是一部电影？', "Guess {b}'s last cry: moved, furious, or a film?"],
    ['all^', '每人说一样最近让自己变好一点的东西：一本书、一个习惯、一个人，都行。', "Each name one thing that's made you a little better lately: a book, a habit, a person."],
    ['all-', '数到三，一起指向最可能哪天突然开一家自己的店的人。{ta}想开什么？', "On three, point at whoever's most likely to open a place of their own one day. What would it be?"],
    ['all', '每人说一个自己踩过的坑，免费送给大家当经验。', 'Each share one mistake you paid for, free of charge to the table.'],
    ['all$', '一起决定：如果这一桌合开一家店，卖什么，叫什么名字？', "Decide together: if this table opened a shop, what would it sell and what's it called?"],
    ['all-', '每人推荐一样「小众但真的好」的东西：一家店、一个播客、一条路线。', 'Each recommend something niche but truly good: a shop, a podcast, a route.'],
    ['dare-', '翻出手机里你最喜欢的一张自己拍的照片，讲讲那一天。', 'Find your favourite photo you took yourself, and tell us about that day.'],
    ['dare', '现在就给一个很久没联系的朋友发一句：「突然想到你」。', 'Right now, text a friend you haven\'t spoken to in ages: "Just thought of you."'],
    ['dare-', '用三十秒，向大家「推销」一件你正在做的事。大家举手表示买不买账。', "Thirty seconds to pitch something you're working on. Hands up if we're sold."],
    ['dare', '说一个你还不太好意思说出口的梦想。大家只许回答：「去做」。', 'Say a dream you\'re still shy about. The table may only answer: "Do it."'],
    ['heart', '你最近一次为自己骄傲，是什么时候？', 'When were you last proud of yourself?'],
    ['heart', '离家很远的时候，什么会让你觉得「回到家了」？', 'Far from home, what makes you feel at home?'],
    ['heart', '这几年，你学会了对什么说「不」？', 'What have you learned to say no to?'],
    ['heart', '你身上有哪一点，是从妈妈或者外婆那里来的？', 'What in you came from your mother or your grandmother?'],
    ['heart', '你对「野心」这个词，是什么感觉？', 'How do you feel about the word "ambition"?'],
    ['gift$-', '告诉{b}：{ta}今晚说的哪句话，你记住了。', "Tell {b} which line from tonight you'll remember."],
    ['gift-', '说说{b}身上，你想偷学的一点。', "Name something about {b} you'd like to steal."],
    ['gift-', '如果{b}开一家店，你觉得会是什么样的？描述给{ta}听。', 'If {b} opened a shop, what would it be? Describe it.'],
    ['gift-', '给{b}推荐一样东西，并说说为什么觉得适合{ta}。', 'Recommend {b} one thing, and say why it fits.'],
    // 大家一起
    ['line^', '做决定的时候，你更靠近哪一边？', 'When you decide, where do you stand?', '想清楚再动|先动了再说', 'Think it through|Leap first'],
    ['line^', '对你来说，「家」更像是？', '"Home", for you, is more...', '一个地方|几个人', 'A place|A few people'],
    ['line', '工作在你生活里的位置？', 'Where does work sit in your life?', '只是工作|就是我', "Just a job|It's who I am"],
    ['line-', '遇到很喜欢的城市，你会？', 'When you fall for a city...', '搬去住一阵|记在心里就好', 'Move there for a while|Keep it as a memory'],
    ['line', '钱对你来说，更像是？', 'Money, to you, is more...', '安全感|自由', 'Safety|Freedom'],
    ['atlas^', '一个你想再回去住一个月的地方。', "A place you'd go back to for a month."],
    ['atlas', '一个改变过你的地方。', 'A place that changed you.'],
    ['atlas^-', '你心里的下一个目的地。', 'The next destination on your mind.'],
    ['atlas', '一个不是家乡、却最像家的地方。', "A place that feels like home but isn't your hometown."],
    ['write', '你最近一次被陌生人温暖到，是因为什么？', "The last time a stranger's kindness got to you."],
    ['write', '你做过最勇敢的一个小决定是什么？', "The bravest small decision you've made."],
    ['write', '别人常常误会你的一点是什么？', 'One thing people often get wrong about you.'],
    ['write-', '如果可以马上学会一样本事，你选什么？', 'If you could master one skill instantly, what would it be?'],
    ['write-', '你理想中，一个普通的星期二是怎么过的？', 'Your ideal ordinary Tuesday.'],
    ['write', '一句你很想对二十岁的自己说的话。', "One line you'd say to yourself at twenty."],
    ['metoo^-', '我一个人旅行过。', "I've travelled alone."],
    ['metoo', '我辞过一份别人眼里「很好」的工作。', "I've quit a job everyone else thought was great."],
    ['metoo', '我在一个谁也不认识的城市，从头开始过。', "I've started over in a city where I knew no one."],
    ['metoo', '我为自己做过一个家里人不太理解的决定。', "I've made a choice my family didn't quite understand."],
    ['metoo-', '我有一位认识十年以上的朋友。', 'I have a friend of more than ten years.'],
    ['metoo-', '我自己创过业，或者认真想过。', "I've started something of my own, or seriously thought about it."],
    ['metoo^-', '我最近开始学一样新东西。', "I've recently started learning something new."],
    ['metoo', '我很容易被小事感动到哭。', 'Small things make me cry easily.'],
    ['metoo', '在朋友里，我常常是听别人说话的那个。', "Among friends, I'm usually the listener."],
    ['metoo', '有过一段时间，我不知道下一步往哪走。', "There was a time I didn't know what came next."],
    ['nod-', '现在看：在座谁最可能第一个出书？', "Now that we've talked: who'll be the first to publish a book?"],
    ['nod$-', '谁最可能把今晚这一桌人，变成一个长期的局？', "Who's most likely to turn this table into a regular thing?"],
    ['nod$', '你最想听谁，讲一整晚{ta}的故事？', 'Whose stories would you listen to all night?'],
    ['nod', '遇到麻烦的时候，你觉得在座打给谁最靠谱？', 'In a crisis, who here would you call?'],
    ['truths-', '工作版：三件你做过的事。两件真的，一件是你希望自己做过的。', "Work edition: three things you've done. Two true, one you wish you had."],
    ['truths', '童年版：三件你小时候的事。两件真的，一件是你希望发生过的。', 'Childhood edition: three things from when you were little. Two true, one you wish had happened.'],
    ['duet-', '找出你们俩三个意外的共同点。星座和年龄不算。', "Find three unexpected things you two have in common. Star signs and age don't count."],
    ['duet-', '互相问：「最近让你最兴奋的一件事是什么？」一直追问到细节。', 'Ask each other: "What\'s exciting you most right now?" Keep asking until you reach the details.'],
    ['duet-', '各讲一个「差点没成」的故事。', "Each tell a story about something that almost didn't happen."],
    ['duet-', '各讲一座住过的城市：它教会了你什么？', "Each name a city you've lived in. What did it teach you?"],
    ['duet-', '互相问：「你现在最想学会的一件事是什么？」再问一句：是什么拦着你？', 'Ask each other: "What do you most want to learn right now?" Then ask: what\'s stopping you?'],
    ['only', '写一个你的冷门本事：你觉得在座只有你会。', 'A niche skill you think only you, at this table, have.'],
    // ── 0.31 加的：从艺术疗愈里取材（颜色、意象、物件、感官、被看见），还有「问问她」和「调色盘」。轮到谁说的在前 ──
    ['me-', '说一件你一直带在身边的旧东西。它为什么还在？', 'An old thing you still carry with you. Why is it still here?'],
    ['me-', '如果把你这几年画成一幅画，画面上最大的那一块是什么？', 'If the last few years were a painting, what takes up most of the canvas?'],
    ['me', '你是在哪里，第一次觉得「我属于这里」？', 'Where did you first feel: I belong here?'],
    ['me-', '你的家里，哪个角落最像你？', 'Which corner of your home is most you?'],
    ['me-', '说一个你亲手布置过、很喜欢的空间。', 'A space you set up yourself and loved.'],
    ['me', '有没有一本书、一部电影、一幅画或者一首歌，改变过你的一个决定？', 'Has a book, film, painting or song ever changed a decision of yours?'],
    ['me-', '你做事的「手感」是跟谁学的？', 'Who taught you the feel of doing things well?'],
    ['me-', '说一样别人觉得普通、你却觉得很美的东西。', 'Something others find ordinary and you find beautiful.'],
    ['me', '这几年，哪一件事，你做得越来越像自己？', 'What have you been making more and more your own?'],
    ['guess-', '猜猜{b}如果办一个展览，主题会是什么？', 'Guess the theme, if {b} curated an exhibition.'],
    ['guess-', '猜猜{b}的家里，最显眼的一样东西是什么？', "Guess the most striking object in {b}'s home."],
    ['guess-', '猜猜{b}一个人待着的时候，是在充电，还是在耗电？', 'Guess whether time alone charges {b} up or wears {ta} down.'],
    ['guess-', '猜猜{b}最近一次冲动消费，买的是什么？', "Guess {b}'s latest impulse buy."],
    ['guess-', '猜猜{b}做决定的时候，听心里的，还是听表格的？', 'Guess how {b} decides: by gut, or by spreadsheet?'],
    ['all', '每人说一个最近看到、还留在心里的画面：一部电影、一张照片、路上的一幕。', 'Each share an image still with you: from a film, a photo, something seen on the street.'],
    ['all-', '每人说一样自己做的、想让大家尝一尝（或者看一看）的东西。', "Each name one thing you make that you'd love this table to taste, or see."],
    ['all$', '每人说一句：「我以前以为……，现在觉得……」', 'One each: "I used to think... Now I think..."'],
    ['dare-', '翻出一张你自己拍的、最想放大挂在墙上的照片。', "Find the photo you took yourself that you'd most like to print large and hang."],
    ['dare-', '用手比划出你现在生活的形状。大家猜猜是什么意思。', 'Shape your life right now with your hands. Let the table guess what it means.'],
    ['dare-', '把你最近听得最多的一首歌，放十五秒给大家听。', 'Play us fifteen seconds of your most-played song lately.'],
    ['heart', '什么东西，会让你觉得自己被好好照顾着？', 'What makes you feel looked after?'],
    ['heart', '你上一次为自己做一件「没用但开心」的事，是什么？', 'The last useless, joyful thing you did just for yourself.'],
    ['heart', '哪一段日子，现在回头看，你觉得那时的自己很了不起？', 'Which stretch of your life do you look back on and think: I was remarkable?'],
    ['heart', '你想把哪一种颜色，多放一点到生活里？它代表什么？', 'Which colour do you want more of in your life? What does it stand for?'],
    ['gift-', '如果{b}是一幅画，它会挂在什么样的房间里？', 'If {b} were a painting, what kind of room would it hang in?'],
    ['gift-', '听了{b}今晚说的，送{ta}一个画面：一个地方、一种光、一样东西。', 'From what {b} has said tonight, give {ta} an image: a place, a light, an object.'],
    ['gift-', '给{b}的下一年，起一个标题。', "Give {b}'s next year a title."],
    ['ask-', '问{b}一个你真的想知道答案的问题。', 'Ask {b} a question you truly want the answer to.'],
    ['ask-', '问{b}：最近什么事，最占你的心？然后只听，不出主意。', "Ask {b}: what's taking up most of your heart lately? Then just listen. No advice."],
    ['ask-', '问{b}：你现在做的事里，最舍不得放下的是哪一部分？', 'Ask {b}: which part of what you do could you never give up?'],
    ['ask-', '请{b}问你一个你大概很少被问到的问题。', 'Invite {b} to ask you something you are probably rarely asked.'],
    // 大家一起
    ['hue^', '你现在做的事，是什么颜色？', 'What colour is the work you do now?'],
    ['hue', '你长大的那个家，是什么颜色？', 'What colour was the home you grew up in?'],
    ['atlas-', '一个你走进去，就会慢下来的地方。', 'A place that slows you down the moment you walk in.'],
    ['atlas-', '一个你想带在座某个人去的地方。', "A place you'd take someone at this table."],
    ['atlas', '你心里那个「安全的地方」：真的、想象的都行。', 'Your safe place: real or imagined.'],
    ['atlas', '一个你迷过路、却很庆幸迷了路的地方。', 'A place where you got lost, and were glad you did.'],
    ['line-', '把你的这一年画成一条河，现在这一段是？', 'If this year were a river, this stretch is...', '急流|开阔的水面', 'Rapids|Open water'],
    ['line-', '做东西的时候，你更像？', 'When you make things, you...', '想好了再动手|做着做着才知道', 'Plan, then make|Find out by making'],
    ['line', '你的生活，现在更需要？', 'Right now, your life needs more...', '多一点留白|多一点颜色', 'Blank space|Colour'],
    ['line-', '对你来说，一件事什么时候算做完？', 'A piece of work is finished when...', '到了期限|自己觉得对了', 'The deadline says so|It finally feels right'],
    ['write-', '如果办一个关于你的小展览，只放三样东西，是哪三样？', 'A tiny exhibition about you, three objects only. Which three?'],
    ['write-', '给你的这一年起一个标题，像给一幅画起名字。', "Title your year, the way you'd title a painting."],
    ['write-', '一件你搬了很多次家，都没扔的东西。', 'The one thing that survived every move.'],
    ['write-', '如果用一样东西（不是人）来代表你，会是什么？', 'If one object, not a person, stood for you, what would it be?'],
    ['write', '别人第一眼看不出来的你，是什么样的？', "What's the you that people don't see at first glance?"],
    ['metoo-', '我做过一样东西，只是因为想做，没有任何用处。', "I've made something for no reason other than wanting to."],
    ['metoo', '我有一个地方，心里乱的时候就会去。', "There's a place I go when my head is noisy."],
    ['metoo', '我留着一样东西，是因为送它的那个人。', 'I keep something because of who gave it to me.'],
    ['metoo-', '我在一座陌生的城市，突然觉得「我可以住在这里」。', "In a strange city, I've suddenly thought: I could live here."],
    ['metoo', '我曾经被一件作品说中，好像它认识我。', 'A work of art has read me as if it knew me.'],
    ['metoo', '我现在的生活，是十年前的我想象不到的。', "My life now is something I couldn't have imagined ten years ago."],
    ['metoo', '我有一个想了很久、还没动手的创作。', "There's something I've long wanted to make and haven't started."],
    ['nod-', '如果要一起做一件作品，你最想和在座的谁搭档？', 'If you had to make something together, who here would you pair with?'],
    ['nod-', '你觉得在座谁的家，最像一个小美术馆？', 'Whose home, you suspect, is a small museum?'],
    ['nod', '听到现在，你最想借谁的生活，过上一天？', 'So far, whose life would you most like to borrow for a day?'],
    ['truths-', '地方版：三个你住过的地方。两个真的，一个是你想去住的。', "Places edition: three places you've lived. Two true, one where you'd like to."],
    ['duet-', '各讲一样随身带了很久的东西，还有它背后的人。', 'Each describe an object you keep close, and the person behind it.'],
    ['duet-', '互相问：「你最近在做什么东西？」做饭、写字、装修都算。', 'Ask each other: "What are you making lately?" Cooking, writing, a home: it all counts.'],
    ['duet-', '各讲一个画面：它让你觉得「这就是我想过的生活」。', 'Each describe one image that says: this is the life I want.'],
    ['duet-', '各讲一个你的转折点。对方只问：那之前的你是什么样？', 'Each share a turning point. The other asks only: who were you before it?'],
    ['only-', '写一份工作：你觉得在座只有你做过。', 'A job you think only you, at this table, have done.'],
    ['only', '写一个你的小怪癖：你觉得在座只有你有。', 'A quirk you think only you, at this table, have.'],
    // 0.35：Mei 办完一场活动后重写。全桌都能接，不点名另一个人，更深一点
    ["guess", "大家猜猜：{a}最近在悄悄努力的事，和什么有关？", "Everyone guess: lately, what quiet work matters most to {a}?"],
    ["guess", "大家猜猜：{a}第一次离开家，去了哪里，为了什么？", "Everyone guess: the first time {a} left home, where to, and why?"],
    ["guess", "大家猜猜：{a}最不愿意妥协的一件事是什么？", "Everyone guess: what will {a} never compromise on?"],
    ["guess", "大家猜猜：如果{a}给自己放一整年的假，会去做什么？", "Everyone guess: given a whole year off, what would {a} do?"],
    ["guess", "大家猜猜：{a}这几年最大的一次转弯，是往哪里转？", "Everyone guess: in recent years, where did {a} make the biggest turn?"],
    ["me", "有什么事，你曾经以为很重要，现在不那么在乎了？", "What once felt essential that you care less about now?"],
    ["me", "你做过的选择里，哪一个最不像「家里人会做的」？", "Which of your choices is least like one your family would make?"],
    ["me", "你羡慕过谁？那份羡慕告诉了你什么？", "Who have you envied? What did that envy tell you?"],
    ["me", "什么时候，你会觉得自己在「演」？", "When do you feel like you're performing?"],
    ["me", "你身上哪一点「不合时宜」，你决定一直留着？", "What's out of step about you that you've decided to keep?"],
    ["me", "你给自己定的规矩里，最近打破了哪一条？", "Which of your own rules did you break recently?"],
    ["me", "有什么是小时候不被允许、现在终于可以做的？", "What weren't you allowed to do as a child that you finally can now?"],
    ["all", "每人说一样你这一年放下的东西，和放下以后的感觉。", "Everyone: something you let go of this year, and how it felt after."],
    ["all", "每人说一个你最近的「第一次」。", "Everyone: a recent first."],
    ["all*", "每人说一句，从一位女性长辈那里学到的话。", "Everyone: a sentence you learned from an older woman."],
    ["all", "在纸巾上用三笔画出你最近的生活，一起翻开，各说一句。", "Draw your life lately in three strokes on a napkin. Reveal together, one line each."],
    ["all$", "每人说一句：今晚到现在，你觉得自己和谁有点像，像在哪里。", "Everyone: so far tonight, who here feels a bit like you, and how?"],
    ["gift", "听到现在，大家各说一句：{a}身上，你最想学走的一点。", "From what you've heard, everyone: one thing about {a} you'd love to learn."],
    ["gift", "大家各送{a}一本书、一部电影或者一首歌，说说为什么。", "Everyone gives {a} a book, a film or a song, and says why."],
    ["gift", "大家各说：如果{a}开一家店，会是什么样的店。", "Everyone: if {a} opened a shop, what kind would it be?"],
    ["ask", "问大家：你最想回到哪一个年纪？为什么？", "Ask the table: which age would you go back to, and why?"],
    ["ask", "问大家：从家里带走的，和想留在家里的，各是什么？", "Ask the table: what did you take from home, and what would you leave there?"],
    ["ask", "向全桌问一个你最近一直想不通的问题，听听大家怎么想。", "Ask the table something you haven't been able to figure out lately. Hear what everyone thinks."],
    ["metoo", "我曾经为了自由，放弃过安全感。", "I've traded security for freedom."],
    ["metoo", "我有一段时间，假装自己很确定。", "I've spent a stretch pretending to be sure."],
    ["metoo", "在两种文化之间，我有时觉得哪边都不完全属于。", "Between two cultures, I sometimes feel I fully belong to neither."],
    ["metoo", "换一种语言说话，我好像变成了另一种性格。", "In another language, I become another personality."],
    ["metoo", "我曾经很努力，想成为别人期待的样子。", "I've worked hard to be who others expected."],
    ["metoo", "我现在做的事，家里人说不太清楚。", "My family can't quite explain what I do."],
    ["write", "写一个你还在怀疑、却很想相信的念头。", "Write a thought you still doubt but want to believe."],
    ["write", "写一句常在你脑子里响、其实是别人声音的话。", "Write a line that echoes in your head but is really someone else's voice."],
    ["write", "写一个你对自己的偏见。", "Write a prejudice you hold about yourself."],
    ["line", "你现在的生活，更多是？", "Your life now is mostly?", "自己选的|顺着走到的", "Chosen|Drifted into"],
    ["line", "独立对你来说，更像？", "Independence feels more like?", "一种骄傲|一种疲惫", "A pride|A tiredness"],
    ["nod", "听到现在：谁的故事，你最想听下集？", "So far: whose story do you most want the next episode of?"],
    ["nod", "今晚谁说的话，让你重新想了想自己的事？", "Whose words tonight made you rethink something of your own?"],
    ["only", "写一件你相信、你觉得在座可能只有你信的事。", "Write something you believe that you think no one else here does."],
    ["atlas", "一个让你哭过的地方。", "A place that made you cry."],
    ["atlas", "一个你离开时，没好好告别的地方。", "A place you left without a proper goodbye."],
    ["dare", "给十年前的自己说一段话，就现在，对着大家说。", "Speak to yourself of ten years ago, right now, out loud."],
    ["me$", "今晚到现在，哪一刻你觉得被好好听见了？", "So far tonight, when did you feel truly heard?"],
    ["gift$", "大家各说一句：今晚{a}说的哪句话，留在了你心里。", "Everyone names the words from {a} tonight that stayed."],
  ],
  // ───────────── III 交心 · Candlelight ─────────────
  f: [
    ['heart', '说一个你曾经很怕、后来慢慢放下的东西。', 'Something you used to fear, and slowly learned to put down.'],
    ['heart', '有哪件事，你很希望身边的人多懂你一点？', 'What do you wish the people close to you understood better?'],
    ['heart', '什么时候，你觉得自己被好好地爱着？', 'When do you feel truly, properly loved?'],
    ['heart', '有没有一个决定，当时很难，现在很庆幸？', "A decision that was hard then and that you're grateful for now."],
    ['heart', '你最近一次觉得孤单，是什么时候？后来是什么让你好一点？', 'When did you last feel lonely? What helped?'],
    ['heart', '你身上有哪一点，是花了很久才学会喜欢的？', 'What part of yourself took you a long time to like?'],
    ['heart', '这几年，你失去过什么，又因此得到了什么？', 'What have you lost in recent years, and what did it give you?'],
    ['heart', '你对「成功」的想法，和五年前有什么不一样？', 'How has your idea of success changed in five years?'],
    ['heart', '有没有一个人，你很想再和{ta}吃一顿饭？', "Is there someone you'd love to share one more dinner with?"],
    ['heart', '一个人生活，教会你最重要的一件事是什么？', 'The most important thing living on your own has taught you.'],
    ['heart', '你最想被问到、却很少有人问的问题是什么？然后回答它。', 'What question do you wish people asked you, and almost no one does? Now answer it.'],
    ['heart', '如果能回到十八岁，你最想对那时的自己说什么？', 'If you could go back to eighteen, what would you tell yourself?'],
    ['heart', '最近有什么事，你一直放在心里，还没跟人说？说多少都可以。', "What have you been carrying lately that you haven't told anyone? Say as much or as little as you like."],
    ['heart', '在哪一刻，你觉得自己真的长大了？', "The moment you knew you'd really grown up."],
    ['heart', '说一段你和妈妈（或者一位长辈）之间，想一直记住的时刻。', 'A moment with your mother, or an elder, you want to keep forever.'],
    ['heart*', '你想成为哪一种老太太？', 'What kind of old lady do you intend to be?'],
    ['heart', '现在的你，最想保护的是什么？', 'What are you most protective of these days?'],
    ['heart', '有一件你相信、身边很多人却不信的事吗？', "Something you believe that many around you don't."],
    ['heart', '你做的事，最初是为了谁？现在呢？', 'Who did you first do it for? And now?'],
    ['heart', '如果不是钱，你最希望别人投资你的是什么？', 'If not money, what do you most wish someone would invest in you?'],
    ['heart^', '你上一次真正休息，是什么时候？', 'When did you last truly rest?'],
    ['me', '十年后的一个普通早晨，你希望自己在哪里醒来？', 'An ordinary morning ten years from now: where do you hope to wake up?'],
    ['me^', '你觉得自己最温柔的时候，是在做什么？', 'When are you at your gentlest?'],
    ['me', '如果可以把一句话挂在床头，会是哪句？', 'One sentence to hang above your bed.'],
    ['me', '如果明年你只能把一件事做成，你选哪件？', 'If only one thing could succeed next year, which would you choose?'],
    ['guess-', '猜猜{b}最不愿意将就的一件事是什么？', 'Guess the one thing {b} refuses to compromise on.'],
    ['guess-', '猜猜是什么，让{b}成了今天这样的人？', 'Guess what made {b} the person at this table tonight.'],
    ['guess-', '猜猜{b}难过的时候，希望别人怎么做：陪着、出主意，还是先别管？', 'Guess what {b} wants when sad: company, advice, or space?'],
    ['gift-', '对{b}说：你给我的第一印象是……，今晚之后我觉得你……', 'To {b}: "My first impression of you was... After tonight, I think you..."'],
    ['gift-', '告诉{b}，{ta}身上哪一点让你觉得很安心。', 'Tell {b} what it is about {ta} that puts you at ease.'],
    ['gift-', '对{b}说一句，你希望十八岁的{ta}能听到的话。', 'Tell {b} what you wish someone had said to {ta} at eighteen.'],
    ['gift-', '想一想{b}今晚的样子，送{ta}一个词，再说为什么。', 'Picture {b} tonight. Give {ta} one word, and the reason.'],
    ['gift$', '说一句今晚你听到、会记很久的话。是谁说的？', "A line you heard tonight that you'll keep. Who said it?"],
    ['gift-', '告诉{b}：你希望{ta}永远不要改掉的一点。', 'Tell {b} the one thing you hope never changes.'],
    ['all', '每人说一件今晚以后，想和这里某个人一起做的事。', "Each name one thing you'd like to do with someone here, after tonight."],
    ['all^', '一起安静三十秒，听听这个房间。然后每人说一个此刻的感受。', 'Thirty seconds of quiet. Listen to the room. Then each say one feeling.'],
    ['all$', '一起举杯：每人对左手边的人说一声谢谢，再说为什么。', 'Raise a glass: thank the person on your left, and say why.'],
    ['all$', '大家轮流说完这句话：「今晚我没想到的是……」', 'Finish the sentence, one by one: "What I didn\'t expect tonight was..."'],
    ['dare-', '看着{b}的眼睛十秒钟，不说话。然后各说一个词。', "Hold {b}'s gaze for ten seconds, in silence. Then each say one word."],
    ['dare', '现在就给妈妈（或者一个很重要的人）发一句平时不太会说的话。', "Right now, send your mum (or someone who matters) a line you don't usually say."],
    // 大家一起
    ['metoo', '我有时候会觉得，自己还不够好。', "Sometimes I feel I'm not enough."],
    ['metoo', '我曾经很想听到有人对我说：「你已经做得很好了」。', 'I\'ve longed to hear someone say: "You\'re already doing so well."'],
    ['metoo', '我假装过「我没事」。', "I've pretended to be fine."],
    ['metoo', '我有一个很想实现、但还没敢告诉别人的计划。', "I have a plan I haven't dared tell anyone."],
    ['metoo', '我害怕过，自己选的路是错的。', "I've been afraid I chose the wrong path."],
    ['metoo', '在异乡的某个夜晚，我特别想家。', 'There was a night, far away, when I ached for home.'],
    ['metoo', '我很久没有好好休息了。', "I haven't properly rested in a long time."],
    ['metoo^', '今晚，我比来之前放松了一点。', "I'm more at ease now than when I arrived."],
    ['metoo$', '今晚以后，我想再见到这里的某个人。', "There's someone here I'd like to see again."],
    ['metoo', '我为现在的自己，感到一点骄傲。', "I'm a little proud of who I am now."],
    ['write', '你最近在慢慢学着放下的，是什么？', 'What are you slowly learning to let go of?'],
    ['write', '你最近一次对自己说「辛苦了」，是因为什么？', 'The last time you told yourself: well done for getting through that.'],
    ['write', '什么时候，你觉得自己最像自己？', 'When do you feel most like yourself?'],
    ['write', '你心里一直想做、还没开始的那件事是什么？', 'The thing you keep meaning to begin.'],
    ['write', '你希望十年后的朋友们，怎么形容你？', 'How do you hope your friends describe you in ten years?'],
    ['write', '此刻，你最感谢的一个人是谁？不用写名字，写{ta}是你的谁。', 'Who are you most grateful for right now? No name; just who they are to you.'],
    ['line^', '现在的你，更需要哪一个？', 'Right now, which do you need more?', '被理解|被支持', 'To be understood|To be backed'],
    ['line', '面对很想要的东西，你通常？', 'When you want something badly...', '大声说出来|悄悄去做', 'Say it out loud|Go get it quietly'],
    ['line^', '这一年，你过得更像？', 'This year has felt more like...', '在赶路|在生活', 'Running|Living'],
    ['duet-', '各讲一个让你睡不着的念头。对方只听，最后说：「我听到的是……」', 'Share a thought that keeps you up. The other only listens, then says: "What I heard was..."'],
    ['duet-', '互相说一件「我一直希望有人问我」的事。', "Tell each other the thing you've always wanted someone to ask about."],
    ['duet-', '各讲一个你做过、别人不太理解、但你不后悔的决定。', "Each share a decision others didn't understand, and you don't regret."],
    ['duet-', '互相问：「最近，你最想被肯定的是哪一点？」然后认真地说给{ta}听。', 'Ask each other: "What would you most like to be recognised for lately?" Then tell {ta}, and mean it.'],
    ['duet-', '各讲一件你正在悄悄努力、还没告诉几个人的事。', "Each share something you're quietly working toward that few people know about."],
    ['nod$', '今晚谁说的话，最打动你？', 'Whose words moved you most tonight?'],
    ['nod$', '今晚你最想继续聊下去的人是谁？', 'Who would you most like to keep talking to?'],
    ['pact', '写一件接下来三十天里，你想做成的小事。', 'One small thing you want to make happen in the next thirty days.'],
    ['pact', '写一个你想去、还缺个伴的地方或者活动。', "A place or a plan that's still missing a companion."],
    ['word$', '用一个词，带走今晚。', 'One word to take home from tonight.'],
    // ── 0.31 加的：从艺术疗愈里取材（颜色、意象、物件、感官、被看见），还有「问问她」和「调色盘」。轮到谁说的在前 ──
    ['heart', '你身上哪一道「裂缝」，后来成了你最喜欢的地方？', 'Which crack in you became a part you like?'],
    ['heart', '如果你的心是一个房间，现在里面是什么样子？', 'If your heart were a room, what does it look like right now?'],
    ['heart', '你给别人看的那一面，和留给自己的那一面，最大的不同是什么？', "What's the biggest difference between the side you show and the side you keep?"],
    ['heart', '有什么是你一直带着、其实可以放下的？', 'What are you still carrying that you could put down?'],
    ['heart', '小时候的你，要是看到现在的你，最开心的会是什么？', 'What would the child you were be happiest to see in you now?'],
    ['heart', '你最想被人看见的，是哪一面？', 'Which side of you do you most want to be seen?'],
    ['heart', '什么时候，你会觉得「这样就已经很好了」？', 'When do you feel: this, just this, is enough?'],
    ['heart', '你的「根」在哪里？是什么一直在底下撑着你？', 'Where are your roots? What holds you up from underneath?'],
    ['heart', '你想给哪一段过去的自己，一个拥抱？', 'Which past version of you would you like to hug?'],
    ['heart', '最近一次觉得被理解，是因为对方做了什么？', 'The last time you felt understood: what did that person do?'],
    ['me', '如果把你的人生办成一个回顾展，现在这个展厅叫什么？', "If your life were a retrospective, what's the room we're standing in called?"],
    ['me', '你想让十年后的自己，记住现在的什么？', 'What do you want yourself in ten years to remember about now?'],
    ['me', '什么样的夜晚，会让你觉得「活着真好」？', "What kind of evening makes you think: it's good to be alive?"],
    ['guess-', '猜猜{b}最近最需要的是什么：休息、冒险、陪伴，还是一个答案？', 'Guess what {b} needs most lately: rest, adventure, company, or an answer?'],
    ['guess-', '猜猜{b}最想被人看见的，是哪一面。', 'Guess which side of {b} most wants to be seen.'],
    ['guess-', '猜猜{b}对自己最严格的，是哪一点。', 'Guess the thing {b} is hardest on {ta}self about.'],
    ['gift-', '看着{b}，说完这句话：「今晚，我看见你……」', 'Look at {b} and finish: "Tonight, I saw you..."'],
    ['gift-', '告诉{b}：你觉得{ta}比自己以为的，更……', 'Tell {b}: "I think you are more... than you believe."'],
    ['gift-', '听了一晚上，说说你觉得{b}最在乎的是什么。', 'After a whole evening of listening: say what you think {b} cares about most.'],
    ['gift-', '送{b}一个画面，当作给{ta}接下来一年的祝福。', 'Give {b} an image, as a wish for the year ahead.'],
    ['gift-', '告诉{b}：{ta}今晚让你想起了谁，或者想起了什么。', 'Tell {b} who, or what, you were reminded of tonight, listening to {ta}.'],
    ['gift-', '对{b}说一句，你觉得{ta}现在最需要听到的话。', 'Say to {b} the words you think would do {ta} the most good right now.'],
    ['all$', '每人说一句：「今晚我想带走的是……，想留下的是……」', 'One each: "Tonight I take with me... and I leave behind..."'],
    ['all$', '每人说一件今晚才知道的、关于在座某个人的事。', 'Each share one thing you only learned tonight, about someone here.'],
    ['all', '一起闭上眼睛一分钟。睁开以后，每人说一个刚才出现的画面。', 'Close your eyes together for one minute. Then each share an image that came.'],
    ['all$', '每人送今晚的自己一个词。', 'Each give yourself one word for tonight.'],
    ['dare', '给一年后的自己留一条消息：发定时的，或者写进备忘录。只写一句。', 'Leave yourself a message for a year from now: schedule it, or put it in your notes. One line only.'],
    ['dare-', '给大家看一张你最喜欢的、自己的照片，说说那天的你。', 'Show us your favourite photo of yourself, and tell us who you were that day.'],
    ['ask-', '问{b}一个你觉得很少有人问{ta}的问题。', 'Ask {b} a question you think people rarely ask {ta}.'],
    ['ask-', '问{b}：最近，是什么在给你力气？', "Ask {b}: what's been giving you strength lately?"],
    ['ask-', '问{b}：这一年，你最想让人知道的一件事是什么？', "Ask {b}: what's the one thing about this year you most want someone to know?"],
    ['ask-', '请{b}问你一个问题：{ta}今晚一直想问、没好意思问的。', 'Invite {b} to ask you the question that has gone politely unasked all night.'],
    ['ask-', '问{b}：今晚以前和今晚以后，你对我的印象有什么不一样？', 'Ask {b}: how has your picture of me changed, from before tonight to now?'],
    // 大家一起
    ['hue^', '你希望接下来的一年，是什么颜色？', 'What colour do you hope the coming year will be?'],
    ['hue$', '今晚这一桌，在你心里是什么颜色？', "What colour is tonight's table, to you?"],
    ['metoo', '我有一件事，很想重新来一次。', "There's something I'd love another go at."],
    ['metoo', '我有时候，会想念以前的某一个自己。', 'Sometimes I miss an earlier version of me.'],
    ['metoo', '我很难开口请别人帮忙。', 'I find it hard to ask for help.'],
    ['metoo', '今晚有一句别人说的话，说到了我心里。', 'Something someone said tonight landed right in me.'],
    ['metoo', '有一个人，我很久没联系了，却常常想起。', "There's someone I haven't spoken to in ages and often think of."],
    ['metoo^', '我正在学着，对自己温柔一点。', "I'm learning to be gentler with myself."],
    ['write', '一句你很想听到、却还没有人对你说的话。', 'A sentence you long to hear that no one has said yet.'],
    ['write', '一件摔碎过、又被你一点一点补好的事。', 'Something in your life that broke, and that you mended piece by piece.'],
    ['write', '把此刻的心情放进一个容器：它是什么样的？', 'If you put what you feel right now into a container, what kind would it be?'],
    ['write', '给一年后的自己，留一句话。', 'Leave one line for yourself, a year from now.'],
    ['write', '今晚，你想把什么留在这张桌上，不带回家？', 'What would you like to leave on this table tonight, and not take home?'],
    ['line', '难过的时候，你更想要？', "When you're sad, you'd rather...", '有人陪着|自己待一会儿', 'Have company|Be alone a while'],
    ['line', '现在的你，更像在？', "Right now, you're more...", '播种|收获', 'Sowing|Harvesting'],
    ['line', '别人看到的你，和你自己知道的你，离得有多远？', 'The you that others see and the you that you know are...', '几乎一样|隔着一层', 'Nearly the same|A layer apart'],
    ['duet-', '各说一句：「我希望别人看见我的……」对方回答：「我看见了。」', 'Each finish: "I wish people saw my..." The other answers: "I see it."'],
    ['duet-', '各讲一件你正在慢慢放下的事。对方只听，不安慰。', "Each share something you're slowly letting go of. The other only listens."],
    ['duet-', '互相问：「你最近需要什么？」只听，然后说一声谢谢。', 'Ask each other: "What do you need lately?" Listen, then say thank you.'],
    ['duet-', '各讲一个你至今感谢的人，和{ta}做过的一件小事。', "Each tell of someone you're still grateful to, and one small thing they did."],
    ['nod', '今晚谁让你想到：「我想多认识{ta}一点」？', 'Who made you think tonight: I would like to know {ta} better?'],
    ['nod', '你觉得今晚，谁最该听到一句「你已经做得很好了」？', 'Who here most deserves to hear: you are already doing so well?'],
    ['nod', '如果明天要去做一件有点怕的事，你想带上在座的谁？', 'If you had to do something scary tomorrow, who here would you bring?'],
    ['pact', '写一件小事：你想教给在座的人。', "One small thing you'd love to teach someone at this table."],
    ['pact', '写一个展、一部电影或者一个地方：你想和这一桌人一起去。', "A show, a film or a place you'd like to see with people from this table."],
    ['pact', '写一件你一个人不太敢、有人陪就会去做的事。', "Something you wouldn't quite dare alone, and would with company."],
    ['word$', '给今晚起一个标题，像给一幅画起名字。', "Title tonight, the way you'd title a painting."],
    ['word^', '用一个词，说说你现在最需要的东西。', 'One word for what you need most right now.'],
    ['word$', '用一个词，形容今晚这一桌人。', 'One word for the people at this table tonight.'],
    ['word', '送一年后的自己一个词。', 'One word for yourself, a year from now.'],
    ['atlas', '一个你想老了以后住的地方。', "A place where you'd like to grow old."],
    ['atlas', '一个你想带妈妈（或者一个很重要的人）去的地方。', "A place you'd like to take your mother, or someone who matters."],
    // 0.35：Mei 办完一场活动后重写。全桌都能接，不点名另一个人，更深一点
    ["guess", "大家猜猜：此刻的{a}，最需要听到哪一句话？猜完，说出来。", "Everyone guess: right now, which words would mean most to {a}? Then say them."],
    ["guess", "大家猜猜：{a}最难说出口的是哪一句：「我需要你」「我做不到」，还是「我很棒」？", "Everyone guess which is hardest for {a} to say: I need you, I can't, or I'm great."],
    ["heart", "有什么是你曾经羞于承认、现在愿意说出来的？", "What were you once ashamed to admit that you can say now?"],
    ["heart", "你还在等谁的认可吗？", "Are you still waiting for someone's approval?"],
    ["heart", "有一句话，你一直想对某个人说。先对这一桌说一次。", "There's something you've long wanted to say to someone. Say it to this table first."],
    ["heart", "你最怕自己变成什么样的人？", "Who are you most afraid of becoming?"],
    ["heart", "如果没有人会失望，你会做什么不一样的选择？", "If no one would be disappointed, what would you choose differently?"],
    ["heart", "小时候缺的什么，你现在正在自己补给自己？", "What did you lack as a child that you're now giving yourself?"],
    ["heart", "你最近一次放过自己，是什么时候？", "When did you last let yourself off the hook?"],
    ["gift", "大家轮流对{a}说完这句话：「今晚我看见你……」", "Everyone takes a turn telling {a}: Tonight I saw you…"],
    ["gift", "大家各告诉{a}：「你比自己以为的更……」", "Everyone tells {a}: you are more … than you think."],
    ["gift", "大家各说一个{a}今晚让你想起的人或者画面。", "Everyone: a person or an image {a} brought to mind tonight."],
    ["gift", "大家各送{a}一句话，留到一年后再看。", "Everyone gives {a} a line to keep for a year from now."],
    ["gift$", "大家对{a}说一句：「希望你永远不要改掉的一点是……」", "Everyone tells {a} one thing never to change."],
    ["ask", "问大家：你现在最想被谁理解？不用说名字。", "Ask the table: who do you most want to be understood by? No names needed."],
    ["ask", "向全桌说一个此刻的困惑。大家只回一句「我听到的是……」，不给建议。", "Share a current confusion with the table. Everyone replies only: what I heard is… No advice."],
    ["ask", "问大家：这一年，你最想谢谢自己的是什么？", "Ask the table: what do you most want to thank yourself for this year?"],
    ["all", "每人说一件「我还在学着接受」的事。", "Everyone: something you're still learning to accept."],
    ["all", "每人说完这句话：「如果没有人评判我，我会……」", "Everyone finish the sentence: If no one judged me, I would…"],
    ["all$", "每人对这一桌说一句祝福。", "Everyone offers this table one blessing."],
    ["metoo", "我有时候害怕，一停下来就会被落下。", "Sometimes I fear that if I stop, I'll be left behind."],
    ["metoo", "我曾经为了合群，弄丢过一部分自己。", "I've lost part of myself trying to fit in."],
    ["metoo", "今晚，我羡慕过在座的某一个人。", "Tonight I've envied someone at this table."],
    ["metoo", "我一直在努力，让自己不需要任何人。", "I've worked hard to need no one."],
    ["write", "写一个你从来没大声说出口的愿望。", "Write a wish you've never said out loud."],
    ["write", "写一件你正在学着原谅自己的事。", "Write something you're learning to forgive yourself for."],
    ["line", "你更难开口说哪一句？", "Which is harder for you to say?", "我需要帮忙|我做得很好", "I need help|I did well"],
    ["line$", "现在的你，比来的时候？", "Compared with when you arrived, you feel?", "更轻了|更满了", "Lighter|Fuller"],
    ["nod", "今晚谁让你觉得：「原来我不是一个人」？", "Who made you feel tonight: I'm not the only one?"],
    ["dare", "闭上眼，手放在心口十秒钟，说出第一个冒出来的词。", "Close your eyes, hand on your heart for ten seconds, then say the first word that comes."],
  ],
}

// 每张卡有固定的编号：幕的字母 + 种类的两个字母 + 这一类里的第几张，比如 nme03、fwr02。只往后加，不改前面的顺序
// 种类后面的记号：* = 只在全女生的局里出；^ = 适合做这一幕的第一张；$ = 留到这一幕的最后一张（不在中间出）
// - = 收起来了（0.35，Mei 办完一场活动后说「大部分问题太无聊、太浅」「围坐一桌，单独谁和谁的问题要换位子」）：
//     不再抽到，编号还留着（旧的记录、别的版本发来的卡还认得）。点名某一个人的（{b}）和两两的卡都收起来了
export const DECK = {}
export const BY_ID = {}
Object.keys(D).forEach((rk) => {
  const count = {}
  DECK[rk] = D[rk].map(([kk, q, e, x, xe]) => {
    const k = kk.replace(/[*^$-]/g, '')
    count[k] = (count[k] || 0) + 1
    const c = { id: rk + KINDS[k].code + String(count[k]).padStart(2, '0'), k, q, e, mode: KINDS[k].mode }
    if (kk.includes('-')) c.off = 1
    if (kk.includes('*')) c.she = 1
    if (kk.includes('^')) c.open = 1
    if (kk.includes('$')) c.close = 1
    // 调色盘在云上是一张光谱卡：两头写「暖｜冷」（旧版本的手机看到的就是一条从暖到冷的线）
    if (k === 'hue') { x = '暖|冷'; xe = 'Warm|Cool' }
    if (x) { c.x = x; c.xe = xe || '' }
    BY_ID[c.id] = c
    return c
  }).filter((c) => !c.off)
})
export const isSay = (c) => !!c && (!KINDS[c.k] || KINDS[c.k].mode === 'say')
export const isGroup = (c) => !!c && !isSay(c)
// 一台手机传着玩：只有轮到谁谁来说的那几类
export const CARDS = {}
Object.keys(DECK).forEach((rk) => { CARDS[rk] = DECK[rk].filter(isSay) })
export const roomDeck = (rk) => DECK[rk] || []
// 按编号找卡。别的版本发来、这里没有的卡：照云上记的字显示
export const cardOf = (c) => (c && BY_ID[c.id]) || c || null
// 这张卡是哪一种。云上记的是发过去的那个名字（问问她记成 me，调色盘记成 line），所以先按编号在这副牌里找
export const kOf = (c) => (c && BY_ID[c.id] ? BY_ID[c.id].k : (c && c.k) || 'me')
// 发到云上用的种类名
export const wireKind = (k) => (KINDS[k] && KINDS[k].wire) || k
// 调色盘的五种颜色，从暖到冷：i 就是云上光谱的五个位置（颜色本身在 App.vue 的 .sw1 … .sw5）
export const PALETTE = [
  { i: 1, zh: '赤陶', en: 'Terracotta' }, { i: 2, zh: '蜜金', en: 'Honey' }, { i: 3, zh: '苔绿', en: 'Moss' },
  { i: 4, zh: '雾蓝', en: 'Mist' }, { i: 5, zh: '暮紫', en: 'Dusk' },
]

export const BIG_TABLE = 7
// 人少的时候不合适的玩法：两两要四个人以上，选一位、猜是谁要三个人以上
const NEED = { duet: 4, vote: 3, nod: 3, write: 3, truths: 3 }

// ───────────── 抽卡（0.31）：一幕十张，每一局的次序都不一样 ─────────────
// 一幕抽十张就到头（可以「再来十张」）。这十张怎么排：
//   第 1 张：大家一起动一下（带 ^ 的卡里挑一种玩法）；第 10 张：收场的卡（带 $ 的）；
//   中间八张：六个人以内，四张轮到谁说 + 四张大家一起（不会连着三张都是说的）；
//             七个人以上，三张轮到谁说（不连着）+ 五张大家一起。（0.35 起不出两两：围坐一桌不用换位子）
//   大家一起的那几张出哪几种玩法：按这一幕的份量抽（MIX），同一种一轮里不超过上限，不连着出。
// 这个排法是用房间的编号算出来的（不是手机上的随机数）：同一局里谁来抽，排法都一样；换一局就换一种排法。
// 具体哪一张卡，才是抽卡的那台手机随机定的：先出这台手机上没见过的。
export const ACT_LEN = 10
// [种类, 份量（整数，越大越常出）, 一轮十张里最多几张]
const MIX = {
  n: [['hue', 5, 1], ['word', 6, 1], ['metoo', 6, 2], ['vote', 6, 1], ['line', 5, 1], ['write', 5, 1], ['truths', 3, 1], ['only', 3, 1]],
  h: [['line', 6, 1], ['atlas', 6, 1], ['write', 6, 1], ['metoo', 5, 2], ['nod', 4, 1], ['truths', 3, 1], ['only', 3, 1], ['hue', 4, 1]],
  f: [['metoo', 6, 2], ['write', 6, 1], ['line', 4, 1], ['nod', 4, 1], ['pact', 4, 1], ['word', 5, 1], ['hue', 4, 1], ['atlas', 2, 1]],
}
// 放在一幕后半段更合适的玩法（要先聊过一阵才选得出人、才约得起来）
const LATE = { n: [], h: ['nod'], f: ['nod', 'pact'] }
// 轮到谁说的那几类，每一幕各占多大的份量
const SAY_MIX = {
  n: { guess: 5, me: 6, all: 5, dare: 2, gift: 3, ask: 4 },
  h: { me: 6, guess: 4, heart: 4, gift: 4, ask: 5, all: 4, dare: 2 },
  f: { heart: 8, gift: 6, ask: 5, me: 3, guess: 3, all: 4, dare: 1 },
}
// 一小段字 → 一个 32 位的数（只用整数运算，在哪台手机上算都一样）
function h32(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16
  return h >>> 0
}
// 份量 w 的一类抽 w 个数、取大的：份量越大，排在前面的机会越大（取第 j 大的，是这一类的第 j+1 张票）
function ticket(key, w, j) {
  const a = []
  for (let i = 0; i < w; i++) a.push(h32(key + '|' + i))
  a.sort((x, y) => y - x)
  return j < a.length ? a[j] : 0
}
// 中间八格哪几格是轮到谁说的：都列出来，按房间挑一种
const SKELETONS = { small: [], big: [] }
for (let m = 0; m < 256; m++) {
  const b = []
  for (let i = 0; i < 8; i++) b.push((m >> i) & 1) // 1 = 轮到谁说
  const says = b.reduce((x, y) => x + y, 0), str = 'g' + b.map((x) => (x ? 's' : 'g')).join('')
  if (says === 4 && !str.includes('sss') && !str.includes('gggg')) SKELETONS.small.push(b)
  if (says === 3 && !str.includes('ss') && !b[7]) SKELETONS.big.push(b)
}
// 这一幕的第 block 轮十张怎么排：返回十格，每格是 'say'、'close'（收场的卡）或者一种大家一起的玩法
// seed = 房间的编号；people = 在场几个人
export function recipeOf(rk, block, people, seed) {
  const mix = MIX[rk] || MIX.n
  const n = Number(people) || 99, big = n >= BIG_TABLE
  const base = String(seed || '') + '|' + rk + '|' + block
  const allow = (k) => !(NEED[k] > n)
  // 开场出哪一种玩法：有 ^ 卡的那几种里挑，^ 卡多的机会大
  let open = ''
  if (block === 0) {
    let best = -1
    mix.forEach(([k]) => {
      const cnt = (DECK[rk] || []).filter((c) => c.k === k && c.open).length
      if (!cnt || !allow(k)) return
      const v = ticket(base + '|open|' + k, cnt, 0)
      if (v > best) { best = v; open = k }
    })
  }
  // 中间的票：每种玩法最多 cap 张（开场用掉的算一张）；人多的一桌两两多一张、而且一定有一张
  const tickets = []
  mix.forEach(([k, w, cap]) => {
    if (!allow(k)) return
    const duet = k === 'duet' && big
    const top = duet ? 2 : cap, ww = duet ? 8 : w
    for (let j = k === open ? 1 : 0; j < top; j++) tickets.push({ k, v: duet && j === 0 ? 4294967296 : ticket(base + '|' + k, Math.max(ww, top), j) })
  })
  tickets.sort((a, b) => b.v - a.v)
  const sk = SKELETONS[big ? 'big' : 'small']
  const shape = sk[h32(base + '|shape|' + (big ? 'b' : 's')) % sk.length]
  const need = shape.filter((x) => !x).length + (open ? 0 : 1)
  const chosen = tickets.slice(0, need).map((t) => t.k)
  // 排个次序：先按房间打乱，后半段的玩法放到后面，同一种不挨着
  const ord = chosen.map((k, i) => ({ k, v: h32(base + '|ord|' + k + '|' + i) + (LATE[rk].includes(k) ? 4294967296 : 0) })).sort((a, b) => a.v - b.v).map((x) => x.k)
  const out = []
  let last = open
  const take = () => {
    if (!ord.length) return 'say'
    let i = ord.findIndex((k) => k !== last)
    if (i < 0) i = 0
    last = ord[i]
    return ord.splice(i, 1)[0]
  }
  out.push(open || take())
  shape.forEach((s) => { if (s) { out.push('say') } else out.push(take()) })
  // 同一种玩法挨在一起了（最后只剩两张「我也是」的时候会）：和别的格子换一下，换完两边都不挨着才算
  const clash = (i) => i > 0 && i < 9 && out[i] !== 'say' && (out[i] === out[i - 1] || (i < 8 && out[i] === out[i + 1]))
  const early = (k, i) => LATE[rk].includes(k) && i < 3
  for (let i = 1; i < 9; i++) {
    if (!clash(i)) continue
    for (let j = 1; j < 9; j++) {
      const a = out[i], b = out[j]
      if (j === i || b === 'say' || b === a || early(a, j) || early(b, i)) continue
      out[i] = b; out[j] = a
      if (!clash(i) && !clash(j) && !clash(i - 1) && !clash(i + 1) && !clash(j - 1) && !clash(j + 1)) break
      out[i] = a; out[j] = b
    }
  }
  out.push('close')
  return out
}
// 按份量挑一张轮到谁说的：先定哪一类，再定哪一张，一个随机数走完（测试里把随机数固定住，就能定住抽到哪张）
function sayPick(rk, list0, rnd, last, fresh) {
  // 0.35：先挑这台手机没见过的（不只在同一类里挑）：有的类卡少，几局下来就都见过了
  const list = fresh(list0)
  const diff = list.filter((c) => c.k !== last)
  const L = diff.length ? diff : list
  const by = {}
  L.forEach((c) => { (by[c.k] = by[c.k] || []).push(c) })
  const ks = Object.keys(by), W = ks.map((k) => (SAY_MIX[rk] && SAY_MIX[rk][k]) || 1)
  let x = Math.max(0, Math.min(0.999999, rnd())) * W.reduce((a, b) => a + b, 0)
  for (let i = 0; i < ks.length; i++) {
    if (x < W[i] || i === ks.length - 1) { const cs = fresh(by[ks[i]]); return cs[Math.min(cs.length - 1, Math.floor((x / W[i]) * cs.length))] }
    x -= W[i]
  }
  return L[0]
}
// 抽下一张（抽卡的那台手机来定，云上记下来，大家看到的是同一张）。
// used = 这一幕抽过的编号；o.p = 这一幕走到第几格（云上记着，见 room.js 的 pp；没有就按抽过几张算）；
// o.say = 「不想答，换一张」：还是她来说，给她换一张轮到谁说的，不往前走；
// o.people = 在场几个人；o.last = 上一张的种类（同一种尽量不连着来）；o.she === false = 不是全女生的局；
// o.seed = 房间的编号（十张怎么排由它定）；o.seen = 这台手机上见过的卡（一个 Set，先出没见过的）；
// o.classic = 0.30 的老排法（一张固定的节奏表，一幕不限十张；只有测试在用）。
// 返回 { card, p }：p 是抽完以后该记到第几格。都抽完了返回 null。一幕十张到没到，是 room.js 里看 p 定的，这里只管抽
export function planDraw(rk, used, rnd = Math.random, o = {}) {
  if (o.classic) return planClassic(rk, used, rnd, o)
  const gone = new Set(Array.isArray(used) ? used : [])
  const people = Number(o.people) || 99
  const ok = (c) => !gone.has(c.id) && !(NEED[c.k] > people) && !(c.she && o.she === false)
  const all = (DECK[rk] || []).filter(ok)
  if (!all.length) return null
  const fresh = (list) => { if (!o.seen || !o.seen.size) return list; const f = list.filter((c) => !o.seen.has(c.id)); return f.length ? f : list }
  const one = (list) => { const L = fresh(list); return L[Math.min(L.length - 1, Math.floor(rnd() * L.length))] }
  const p0 = Number.isInteger(o.p) && o.p >= 0 ? o.p : gone.size
  const slot = p0 % ACT_LEN, block = Math.floor(p0 / ACT_LEN)
  // 收场的卡留给最后一格；别的格子实在没卡了才动它
  const mid = all.filter((c) => !c.close)
  const says = mid.filter(isSay)
  const saysAny = says.length ? says : all.filter(isSay)
  if (o.say && saysAny.length) return { card: sayPick(rk, saysAny, rnd, o.last, fresh), p: p0 }
  const done = (card) => ({ card, p: p0 + 1 })
  const recipe = recipeOf(rk, block, o.people, o.seed)
  const want = recipe[slot]
  if (want === 'close') {
    const cl = all.filter((c) => c.close)
    const diff = cl.filter((c) => c.k !== o.last)
    if (cl.length) return done(one(diff.length ? diff : cl))
  }
  if (slot === 0 && block === 0 && want !== 'say') {
    const op = all.filter((c) => c.open && isGroup(c))
    const mine = op.filter((c) => c.k === want)
    if (mine.length) return done(one(mine))
    if (op.length) return done(one(op))
  }
  const ofKind = (k) => mid.filter((c) => c.k === k)
  if (want !== 'say' && want !== 'close' && ofKind(want).length) return done(one(ofKind(want)))
  if (want === 'say' && says.length) return done(sayPick(rk, says, rnd, o.last, fresh))
  // 这一格的玩法抽完了（或者人不够）：收场那一格、人少的一桌先换成轮到谁说的；别的换一种还有卡的玩法
  if ((want === 'close' || !(Number(o.people) >= BIG_TABLE)) && o.last && !SAY_KINDS.includes(o.last) && says.length) return done(sayPick(rk, says, rnd, o.last, fresh))
  const order = (MIX[rk] || []).map(([k, w]) => ({ k, v: ticket(String(o.seed || '') + '|' + rk + '|' + block + '|sub|' + slot + '|' + k, w, 0) })).sort((a, b) => b.v - a.v).map((x) => x.k)
  const sub = order.find((k) => k !== o.last && ofKind(k).length) || order.find((k) => ofKind(k).length)
  if (sub && !(want === 'say' && saysAny.length && !says.length)) return done(one(ofKind(sub)))
  if (saysAny.length) return done(sayPick(rk, saysAny, rnd, o.last, fresh))
  return done(one(all))
}
// 一台手机传着玩（只有轮到谁说的卡）：n = 这一幕翻过几张。第一张挑开场的，第十张挑收场的，别的按份量
export function planSolo(rk, used, rnd = Math.random, o = {}) {
  const gone = new Set(Array.isArray(used) ? used : [])
  const all = (CARDS[rk] || []).filter((c) => !gone.has(c.id) && !(c.she && o.she === false))
  if (!all.length) return null
  const fresh = (list) => { if (!o.seen || !o.seen.size) return list; const f = list.filter((c) => !o.seen.has(c.id)); return f.length ? f : list }
  const one = (list) => { const L = fresh(list); return L[Math.min(L.length - 1, Math.floor(rnd() * L.length))] }
  const n = Number.isInteger(o.n) && o.n >= 0 ? o.n : gone.size
  const slot = n % ACT_LEN
  const mid = all.filter((c) => !c.close)
  if (o.swap) return sayPick(rk, mid.length ? mid : all, rnd, o.last, fresh)
  if (slot === ACT_LEN - 1) { const cl = all.filter((c) => c.close); if (cl.length) return one(cl) }
  if (n === 0) { const op = all.filter((c) => c.open); if (op.length) return one(op) }
  return sayPick(rk, mid.length ? mid : all, rnd, o.last, fresh)
}

// ───────────── 0.30 的老排法：一张固定的节奏表。只有测试在用（它们要按固定的次序一张一张对） ─────────────
// 一幕里先后的节奏：say = 轮到谁谁来说（哪一类随机，尽量不和上一张同类），别的是指定的玩法。走完一遍从 again 那一格接着转。
const RHYTHM = {
  n: { seq: ['word', 'metoo', 'say', 'say', 'vote', 'say', 'metoo', 'say', 'truths', 'say', 'line', 'say', 'write', 'say', 'metoo', 'say', 'truths', 'say', 'only', 'say', 'vote', 'say', 'line', 'say'], again: 1 },
  h: { seq: ['line', 'say', 'say', 'atlas', 'say', 'say', 'write', 'say', 'truths', 'say', 'metoo', 'say', 'nod', 'say', 'say', 'only', 'say', 'line', 'say', 'atlas', 'say', 'write', 'say', 'metoo', 'say'], again: 0 },
  f: { seq: ['metoo', 'say', 'say', 'write', 'say', 'say', 'say', 'line', 'say', 'metoo', 'say', 'write', 'say', 'nod', 'say', 'pact', 'say', 'say', 'word'], again: 0 },
}
// 七个人以上的一桌：大家同时动手的、两个人一组的多，轮到谁说的少一些、不连着来
const RHYTHM_BIG = {
  n: { seq: ['word', 'metoo', 'say', 'vote', 'metoo', 'say', 'line', 'truths', 'say', 'write', 'say', 'only', 'vote', 'say', 'metoo', 'line', 'say', 'write', 'say'], again: 1 },
  h: { seq: ['line', 'say', 'atlas', 'say', 'write', 'metoo', 'say', 'nod', 'say', 'only', 'line', 'say', 'truths', 'atlas', 'say', 'write', 'say', 'metoo', 'nod', 'say'], again: 0 },
  f: { seq: ['metoo', 'say', 'write', 'say', 'line', 'say', 'metoo', 'write', 'say', 'nod', 'say', 'pact', 'say', 'word'], again: 0 },
}
// 老排法里第 n 格出哪种玩法。big = 是不是七个人以上的一桌
export const slotOf = (rk, n, big) => {
  const r = (big ? RHYTHM_BIG : RHYTHM)[rk]
  if (!r) return 'say'
  if (n < r.seq.length) return r.seq[n]
  const loop = r.seq.length - r.again
  return r.seq[r.again + ((n - r.seq.length) % loop)]
}
function planClassic(rk, used, rnd = Math.random, o = {}) {
  const seen = new Set(Array.isArray(used) ? used : [])
  const people = Number(o.people) || 99
  const big = Number(o.people) >= BIG_TABLE
  const ok = (c) => !seen.has(c.id) && !(NEED[c.k] > people) && !(c.she && o.she === false)
  const all = (DECK[rk] || []).filter(ok)
  if (!all.length) return null
  const one = (list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))]
  const says = all.filter(isSay)
  const saySoft = () => { const diff = says.filter((c) => c.k !== o.last); return one(diff.length ? diff : says) }
  const p0 = Number.isInteger(o.p) && o.p >= 0 ? o.p : seen.size
  if (o.say && says.length) return { card: saySoft(), p: p0 }
  // 从这一格往后找第一格抽得出来的（这一类抽完了、人不够，就跳过这一格）
  const rhythm = (big ? RHYTHM_BIG : RHYTHM)[rk]
  const span = rhythm ? rhythm.seq.length : 1
  for (let q = p0; q < p0 + span; q++) {
    const slot = slotOf(rk, q, big)
    if (slot === 'say') { if (says.length) return { card: saySoft(), p: q + 1 }; continue }
    const pool = all.filter((c) => c.k === slot)
    if (pool.length) return { card: one(pool), p: q + 1 }
  }
  return { card: says.length ? saySoft() : one(all), p: p0 + 1 }
}
export function pickRoomCard(rk, used, rnd = Math.random, o = {}) {
  const x = planDraw(rk, used, rnd, o)
  return x ? x.card : null
}

// 卡上的字：{b} 换成被点到的人，{ta} 换成「她」或「TA」，{a} 换成轮到的人
export function cardText(s, o = {}) {
  const ta = o.she === false ? 'TA' : '她'
  const b = o.b || ('右手边的' + (o.she === false ? '人' : '她'))
  return String(s == null ? '' : s).replace(/\{b\}/g, b).replace(/\{ta\}/g, ta).replace(/\{a\}/g, o.a || '轮到的人')
}
// 英文里没有写名字时：the person on your right
export function cardTextEn(s, o = {}) {
  return String(s == null ? '' : s).replace(/\{b\}/g, o.b || 'the person on your right').replace(/\{ta\}/g, o.she === false ? 'them' : 'her').replace(/\{a\}/g, o.a === '你' ? 'you' : o.a || 'the one whose turn it is')
}
export const kindOf = (c) => KINDS[kOf(c)] || KINDS.me
// 英文的种类名：不是全女生的局，「For Her」写成「A Gift」
export const kindEn = (k, she) => (k === 'gift' && she === false ? 'A Gift' : (KINDS[k] || KINDS.me).en)
// 光谱的两头
export const poles = (c) => {
  const d = cardOf(c) || {}
  const zh = String(d.x || (c && c.x) || '').split('|'), en = String(d.xe || '').split('|')
  return { a: zh[0] || '', b: zh[1] || '', ae: en[0] || '', be: en[1] || '' }
}

// 收尾送她的词（编号发到云上，字在这里）
export const WORDS = [
  ['w01', '松弛'], ['w02', '有光'], ['w03', '笃定'], ['w04', '好奇'], ['w05', '温柔'], ['w06', '有趣'],
  ['w07', '清醒'], ['w08', '自在'], ['w09', '真诚'], ['w10', '敏锐'], ['w11', '勇敢'], ['w12', '辽阔'],
  ['w13', '柔软'], ['w14', '明亮'], ['w15', '热烈'], ['w16', '通透'], ['w17', '可靠'], ['w18', '灵动'],
  ['w19', '坦荡'], ['w20', '浪漫'], ['w21', '沉静'], ['w22', '有梗'], ['w23', '飒'], ['w24', '有生命力'],
].map(([id, t]) => ({ id, t }))
export const wordOf = (id) => { const w = WORDS.find((x) => x.id === id); return w ? w.t : '' }
export const WORDS_MAX = 2

// 每个人的颜色：一粒一粒的光（底色、深一点的边）
export const HUES = [
  ['#f3c9b0', '#e2a585'], ['#f1d6a6', '#dfb878'], ['#d4dfc6', '#afc19b'], ['#c2e0d8', '#93c2b6'],
  ['#c9dbea', '#9dbad2'], ['#d9d0ea', '#b5a6d2'], ['#f0c8ce', '#dc9ea8'], ['#e8dcc6', '#cdbb9a'],
]
