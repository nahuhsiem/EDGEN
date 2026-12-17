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
  guess: { code: 'gu', mode: 'say', name: '猜猜{ta}', en: 'Guess', hint: '猜完，请{b}揭晓。' },
  me: { code: 'me', mode: 'say', name: '说说我', en: 'My Turn', hint: '说完，问问{b}：你呢？' },
  all: { code: 'al', mode: 'say', name: '一起来', en: 'All Together', hint: '' },
  dare: { code: 'da', mode: 'say', name: '小冒险', en: 'Little Dare', hint: '不想做也没关系：喝一口，换一张。' },
  heart: { code: 'he', mode: 'say', name: '心里话', en: 'Heart to Heart', hint: '慢慢说。大家只听，不评价。' },
  gift: { code: 'gi', mode: 'say', name: '送给{ta}', en: 'For Her', hint: '看着{ta}说。' },
  // 大家一起
  word: { code: 'wd', mode: 'wall', name: '一个词', en: 'One Word', how: '每人写一个词，一起翻开。', after: '从最让你好奇的那个词开始，请{ta}说一句。', plus: '想听', max: 8, ph: '一个词' },
  metoo: { code: 'mt', mode: 'metoo', name: '我也是', en: 'Me Too', how: '是的话，点一下。', after: '点了的人里，谁愿意讲一个？' },
  vote: { code: 'vo', mode: 'vote', name: '第一印象', en: 'First Impressions', how: '每人悄悄选一位，一起揭晓。', after: '被选到最多的人说说：是真的吗？' },
  nod: { code: 'no', mode: 'vote', name: '选一位', en: 'One Name', how: '每人悄悄选一位，一起揭晓。', after: '被选到的人，听一听就好。' },
  truths: { code: 'tr', mode: 'truths', name: '两真一愿', en: 'Two Truths, One Wish', how: '大家来猜：哪一件是愿望？', after: '请{a}讲讲那两件真的，还有这个愿望。' },
  line: { code: 'ln', mode: 'line', name: '光谱', en: 'Spectrum', how: '每人选一个位置，一起揭晓。', after: '站在两头的人，各说一句为什么。' },
  atlas: { code: 'at', mode: 'wall', name: '地图', en: 'Atlas', how: '每人写一个地方，一起翻开。', after: '「想听」最多的那个地方，先讲。', plus: '想听', max: 16, ph: '一个地方' },
  write: { code: 'wr', mode: 'write', name: '匿名写', en: 'Anonymous', how: '写一句交上去，不显示名字。都写好了，一起猜是谁写的。', after: '写的人愿意的话，多说两句。' },
  only: { code: 'on', mode: 'wall', name: '只有我', en: 'Only Me', how: '写好一起翻开。别人也做过，就点「我也是」。', after: '没人点「我也是」的，就是真的只有你。讲讲看。', plus: '我也是', max: 30, ph: '我……' },
  duet: { code: 'du', mode: 'duet', name: '两两', en: 'Duet', how: '两个人一组，三分钟。', after: '回到桌上：每人用一句话，介绍刚才的{ta}。', afterDeep: '回到桌上。刚才听到的，留在两个人之间。' },
  pact: { code: 'pa', mode: 'wall', name: '约定', en: 'Pact', how: '写好一起翻开。想一起的，点「算我一个」。', after: '有人「算我一个」的，现在就约个时间。', plus: '算我一个', max: 30, ph: '我想……' },
}
export const SAY_KINDS = Object.keys(KINDS).filter((k) => KINDS[k].mode === 'say')

// 一行一张：[种类, 中文, English, 光谱两头（中文|中文，English|English）]。种类后面带 * = 只在全女生的局里出
const D = {
  // ───────────── I 初见 · First Light ─────────────
  n: [
    ['guess', '猜猜{b}手机里，哪个 App 用得最多？', 'Guess the app {b} opens most.'],
    ['guess', '猜猜{b}小时候是哪种小孩：领头的、捣蛋的，还是角落里看书的？', 'Guess what kind of kid {b} was: the leader, the troublemaker, or the one reading in the corner.'],
    ['guess', '猜猜{b}在机场是哪一种：提前三小时到，还是踩着点狂奔？', 'Guess {b} at an airport: three hours early, or sprinting to the gate?'],
    ['guess', '猜猜{b}的行李箱里，一定会带的一样怪东西。', 'Guess the one odd thing {b} always packs.'],
    ['guess', '猜猜{b}一个人在家，放的是什么音乐？', 'Guess what {b} plays when home alone.'],
    ['guess', '猜猜{b}最拿手的一道菜，或者最常点的外卖。', "Guess {b}'s signature dish, or most-ordered takeout."],
    ['guess', '猜猜{b}做过的第一份工作是什么？越离谱越好。', "Guess {b}'s very first job. The wilder the better."],
    ['guess', '猜猜{b}会说几种语言？哪一种是吵架用的？', 'Guess how many languages {b} speaks, and which one is for arguing.'],
    ['me', '你的名字（或者英文名）是怎么来的？', 'How did you get your name, or the one you go by?'],
    ['me', '最近一次笑到停不下来，是因为什么？', "The last time you laughed until you couldn't stop?"],
    ['me', '你住过的地方里，哪个房间你最想念？', "Of all the places you've lived, which room do you miss most?"],
    ['me', '说一笔你花得最值的小钱。', 'The best small money you ever spent.'],
    ['me', '你包里此刻最能说明「你是谁」的一样东西，拿出来看看。', 'Show us the one thing in your bag that says the most about you.'],
    ['me', '你最近迷上的一件小事是什么？', "A small thing you're obsessed with lately."],
    ['me', '哪个城市的哪一条街，你闭着眼都能走？', 'A street, in any city, you could walk with your eyes closed.'],
    ['me', '你做过最说走就走的一件事？', "The most spontaneous thing you've ever done."],
    ['me', '你在朋友里通常是哪个角色：组局的、订餐厅的、迟到的，还是负责笑的？', 'In your friend group, are you the planner, the one who books, the late one, or the one who laughs?'],
    ['me', '说一个你坚持了很多年、没什么道理的小习惯。', "A small habit you've kept for years for no good reason."],
    ['me', '你今天是怎么坐到这一桌的？说说你和带你来的那个人。', 'How did you end up at this table? Tell us about you and whoever brought you.'],
    ['me', '如果今晚必须为这一桌点一首歌，你点哪首？', 'If you had to put on one song for this table tonight, which one?'],
    ['all', '数到三，一起指向最可能明天就飞去另一个国家的人。被指最多的，说说上一次。', "On three, point at whoever's most likely to fly to another country tomorrow. Most-pointed tells us about the last time."],
    ['all', '从轮到的人开始，每人报出自己住过的所有城市，看谁和谁重叠了。', "Starting with whoever's turn it is, name every city you've lived in. See who overlaps."],
    ['all', '一分钟内，找出这一桌所有人都有的一个共同点，越冷门越好。', 'In one minute, find one thing everyone here has in common. The more obscure the better.'],
    ['all', '每人轮流说一件「我从来没有……」，做过的人举杯喝一口。', 'Take turns: "I have never..." Anyone who has, takes a sip.'],
    ['all', '每人给右手边的人倒一点喝的，然后一起举杯，用各自会的语言说「干杯」。', 'Pour for the person on your right, then toast in every language you know.'],
    ['all', '数到三，一起指向最会挑餐厅的人。下一次的局，{ta}来选。', 'On three, point at whoever picks the best restaurants. Next time, that person chooses.'],
    ['dare', '把相册里最近一张「没发出去」的照片给大家看，说说为什么没发。', "Show the most recent photo you didn't post, and say why."],
    ['dare', '用你会的另一种语言（或者方言），说一句你最喜欢的话，再翻译。', 'Say your favourite line in another language or dialect, then translate.'],
    ['dare', '模仿一下你妈妈（或者老板）给你发语音的样子。', 'Do an impression of your mum (or your boss) leaving you a voice message.'],
    ['dare', '给大家看你的手机屏保，用十秒钟讲它的故事。', 'Show your lock screen and give us its ten-second story.'],
    ['dare', '请{b}随便说一个数字，翻到相册里对应的那张照片，讲讲它。', '{b} names any number. Scroll to that photo and tell its story.'],
    ['dare', '用三个表情，讲你今天的一天。大家来猜。', 'Tell your day in three emoji. The table guesses.'],
    ['gift', '说一说，{b}身上哪个细节让你第一眼就注意到了。', 'Name the detail about {b} you noticed first.'],
    ['gift', '对{b}说：「见到你之前，我听说你……；见到之后，我觉得你……」', 'To {b}: "Before tonight I\'d heard you... Now that we\'ve met, I think you..."'],
    ['gift', '凭直觉，送{b}一个{ta}可能会喜欢的地方：一座城市、一家店都行。', 'On instinct, recommend {b} one place: a city, a shop, anything.'],
    ['gift', '猜一个{b}的隐藏技能，再请{ta}说说对不对。', 'Guess a hidden talent of {b}, then ask if you got it right.'],
    // 大家一起
    ['word', '用一个词，说说此刻的自己。', 'One word for how you arrive tonight.'],
    ['word', '用一个词，形容你的这一周。', 'One word for your week.'],
    ['metoo', '我今天出门前，至少换过一次衣服。', 'I changed outfits at least once before coming tonight.'],
    ['metoo', '我一个人去看过电影。', "I've gone to the movies alone."],
    ['metoo', '我会给家里的植物、车或者行李箱起名字。', 'I name my plants, my car or my suitcase.'],
    ['metoo', '我在不会说当地语言的地方，迷过路。', "I've been lost somewhere I couldn't speak the language."],
    ['metoo', '我手机里存着很多舍不得删的截图。', "My phone is full of screenshots I can't delete."],
    ['metoo', '我搬过五次以上的家。', "I've moved more than five times."],
    ['metoo', '我曾经为了一顿饭，专门去一座城市。', "I've travelled to a city just for a meal."],
    ['metoo', '我有一个家里人不知道的小爱好。', "I have a hobby my family doesn't know about."],
    ['metoo', '我来之前，其实有一点点紧张。', 'I was a little nervous before coming.'],
    ['metoo', '飞机起飞的时候，我会偷偷许愿。', 'I make a secret wish when the plane takes off.'],
    ['metoo', '我在凌晨四点的机场或者车站等过车。', "I've waited at an airport or station at 4 a.m."],
    ['metoo', '我至今留着一张很多年前的票根。', 'I still keep a ticket stub from years ago.'],
    ['vote', '凭第一印象：在座谁最像会突然消失两周，回来说「我去学潜水了」？', 'First impression: who here would vanish for two weeks and come back a certified diver?'],
    ['vote', '凭第一印象：谁的行李箱收得最整齐？', 'First impression: who has the most perfectly packed suitcase?'],
    ['vote', '凭第一印象：谁最可能和路边的陌生人聊上半小时？', "First impression: who'd end up chatting with a stranger for half an hour?"],
    ['vote', '凭第一印象：谁家里的书最多？', 'First impression: who owns the most books?'],
    ['vote', '凭第一印象：谁最可能在某个周一早上，给老板发一句「我想辞职去开店」？', 'First impression: who\'s most likely to text the boss one Monday: "I\'m quitting to open a shop"?'],
    ['vote', '凭第一印象：谁的歌单最让人意外？', 'First impression: whose playlist would surprise us most?'],
    ['truths', '写三件关于你的事：两件真的，一件是你希望是真的。', 'Three things about you: two true, one you wish were true.'],
    ['truths', '旅途版：三件你在路上做过的事。两件真的，一件是你还想做的。', "Travel edition: three things you've done on the road. Two true, one still on your list."],
    ['line', '旅行的时候，你是哪一种？', 'When you travel, which are you?', '做好攻略|落地再说', 'Plan everything|Figure it out there'],
    ['line', '周五晚上，你更想要哪一种？', 'Friday night: which do you want more?', '一桌人的局|一个人的沙发', 'A full table|My own sofa'],
    ['line', '认识新朋友的时候，你通常是？', 'Meeting new people, you usually...', '先开口的|等别人开口的', 'Speak first|Wait'],
    ['line', '点菜的时候，你是？', 'When you order...', '永远点那一道|每次都试新的', 'Always the same dish|Something new every time'],
    ['write', '你小时候最想成为什么？', 'What did you want to be as a kid?'],
    ['write', '你相册里最近的一张照片，拍的是什么？', 'The most recent photo in your camera roll: what is it?'],
    ['write', '你做过最离谱的一份工，或者一件差事，是什么？', "The most ridiculous job or errand you've ever done."],
    ['write', '如果明天突然多出一整天，你第一件事做什么？', "If tomorrow came with a free extra day, what's the first thing you'd do?"],
    ['write', '你最常被别人误会成哪一种人？', 'What do people most often mistake you for?'],
    ['only', '写一件事：你觉得在座只有你做过。', 'Write one thing you think only you, at this table, have done.'],    ['duet', '互相猜：早起还是熬夜，咖啡还是茶，做计划还是说走就走？', 'Guess about each other: early bird or night owl, coffee or tea, planner or just-go?'],
    ['duet', '各挑一张手机里最近拍的、愿意给人看的照片，讲讲它背后的事。', "Each pick a recent photo on your phone you're happy to show, and tell the story behind it."],
    ['duet', '各用一分钟介绍自己，但是不许提工作。', 'One minute each to introduce yourself. No mentioning work.'],
    ['duet', '一起找出：一件你们都受不了的小事，和一样都偷偷喜欢的东西。', 'Find together: one small thing you both can\'t stand, and one thing you both secretly love.'],
  ],
  // ───────────── II 熟络 · Golden Hour ─────────────
  h: [
    ['me', '哪座城市，把你变成了另一个人？', 'Which city turned you into someone else?'],
    ['me', '说一件你这两年彻底改变了看法的事。', "Something you've completely changed your mind about in the last two years."],
    ['me', '你做过最「不划算」、但一点也不后悔的决定是什么？', "The least sensible decision you've never regretted."],
    ['me', '你在做什么的时候，会完全忘了时间？', 'What makes you lose track of time?'],
    ['me', '说一次你一个人在外面，突然觉得「我可以」的时刻。', 'A moment, out there on your own, when you suddenly thought: I can do this.'],
    ['me', '你现在做的事，和十八岁的你想的一样吗？', 'Is what you do now anything like what you imagined at eighteen?'],
    ['me', '你最近在悄悄努力的一件事是什么？', 'What are you quietly working on right now?'],
    ['me', '有没有一句别人随口说的话，你一直记到现在？', 'A throwaway line someone said that you still carry.'],
    ['me', '你离开过的地方里，哪一个你至今还会梦到？', "Of the places you've left, which one do you still dream about?"],
    ['me', '说一件你很想做、但一直在找借口的事。大家帮你把借口拆掉。', 'Something you want to do but keep finding excuses for. Let the table take the excuses apart.'],
    ['me', '你的钱，花在哪里最不心疼？', 'Where does your money go without a flicker of guilt?'],
    ['me', '什么样的人，会让你一见面就想和{ta}做朋友？', 'What kind of person makes you want to be friends on sight?'],
    ['me', '你到现在为止，最大的一次「重新开始」是什么时候？', 'Your biggest fresh start so far.'],
    ['me', '说一样你亲手做出来、很骄傲的东西。', "Something you made with your own hands that you're proud of."],
    ['me', '你正在做的事里，哪一部分别人看不到，你却最在乎？', 'In what you do, which part does no one see, yet you care about most?'],
    ['me', '说一次「差点就放弃了」的时候。是什么让你留了下来？', 'A time you nearly quit. What made you stay?'],
    ['guess', '猜猜{b}最欣赏的一位女性是谁，再请{ta}说说为什么。', 'Guess a woman {b} deeply admires, then ask why.'],
    ['guess', '猜猜{b}如果不做现在的事，会去做什么？', 'Guess what {b} would be doing, if not this.'],
    ['guess', '猜猜十年前的{b}，会怎么看现在的{ta}？', "Guess what {b} of ten years ago would make of today's {b}."],
    ['guess', '猜猜{b}心情不好的时候，会去哪里待着？', 'Guess where {b} goes when the day has gone wrong.'],
    ['guess', '猜猜{b}最想重新过一遍的是哪一年？', 'Guess the year {b} would live all over again.'],
    ['guess', '猜猜{b}上一次哭，是因为感动、生气，还是一部电影？', "Guess {b}'s last cry: moved, furious, or a film?"],
    ['all', '每人说一样最近让自己变好一点的东西：一本书、一个习惯、一个人，都行。', "Each name one thing that's made you a little better lately: a book, a habit, a person."],
    ['all', '数到三，一起指向最可能哪天突然开一家自己的店的人。{ta}想开什么？', "On three, point at whoever's most likely to open a place of their own one day. What would it be?"],
    ['all', '每人说一个自己踩过的坑，免费送给大家当经验。', 'Each share one mistake you paid for, free of charge to the table.'],
    ['all', '一起决定：如果这一桌合开一家店，卖什么，叫什么名字？', "Decide together: if this table opened a shop, what would it sell and what's it called?"],
    ['all', '每人推荐一样「小众但真的好」的东西：一家店、一个播客、一条路线。', 'Each recommend something niche but truly good: a shop, a podcast, a route.'],
    ['dare', '翻出手机里你最喜欢的一张自己拍的照片，讲讲那一天。', 'Find your favourite photo you took yourself, and tell us about that day.'],
    ['dare', '现在就给一个很久没联系的朋友发一句：「突然想到你」。', 'Right now, text a friend you haven\'t spoken to in ages: "Just thought of you."'],
    ['dare', '用三十秒，向大家「推销」一件你正在做的事。大家举手表示买不买账。', "Thirty seconds to pitch something you're working on. Hands up if we're sold."],
    ['dare', '说一个你还不太好意思说出口的梦想。大家只许回答：「去做」。', 'Say a dream you\'re still shy about. The table may only answer: "Do it."'],
    ['heart', '你最近一次为自己骄傲，是什么时候？', 'When were you last proud of yourself?'],
    ['heart', '离家很远的时候，什么会让你觉得「回到家了」？', 'Far from home, what makes you feel at home?'],
    ['heart', '这几年，你学会了对什么说「不」？', 'What have you learned to say no to?'],
    ['heart', '你身上有哪一点，是从妈妈或者外婆那里来的？', 'What in you came from your mother or your grandmother?'],
    ['heart', '你对「野心」这个词，是什么感觉？', 'How do you feel about the word "ambition"?'],
    ['gift', '告诉{b}：{ta}今晚说的哪句话，你记住了。', "Tell {b} which line from tonight you'll remember."],
    ['gift', '说说{b}身上，你想偷学的一点。', "Name something about {b} you'd like to steal."],
    ['gift', '如果{b}开一家店，你觉得会是什么样的？描述给{ta}听。', 'If {b} opened a shop, what would it be? Describe it.'],
    ['gift', '给{b}推荐一样东西，并说说为什么觉得适合{ta}。', 'Recommend {b} one thing, and say why it fits.'],
    // 大家一起
    ['line', '做决定的时候，你更靠近哪一边？', 'When you decide, where do you stand?', '想清楚再动|先动了再说', 'Think it through|Leap first'],
    ['line', '对你来说，「家」更像是？', '"Home", for you, is more...', '一个地方|几个人', 'A place|A few people'],
    ['line', '工作在你生活里的位置？', 'Where does work sit in your life?', '只是工作|就是我', "Just a job|It's who I am"],
    ['line', '遇到很喜欢的城市，你会？', 'When you fall for a city...', '搬去住一阵|记在心里就好', 'Move there for a while|Keep it as a memory'],
    ['line', '钱对你来说，更像是？', 'Money, to you, is more...', '安全感|自由', 'Safety|Freedom'],
    ['atlas', '一个你想再回去住一个月的地方。', "A place you'd go back to for a month."],
    ['atlas', '一个改变过你的地方。', 'A place that changed you.'],
    ['atlas', '你心里的下一个目的地。', 'The next destination on your mind.'],
    ['atlas', '一个不是家乡、却最像家的地方。', "A place that feels like home but isn't your hometown."],
    ['write', '你最近一次被陌生人温暖到，是因为什么？', "The last time a stranger's kindness got to you."],
    ['write', '你做过最勇敢的一个小决定是什么？', "The bravest small decision you've made."],
    ['write', '别人常常误会你的一点是什么？', 'One thing people often get wrong about you.'],
    ['write', '如果可以马上学会一样本事，你选什么？', 'If you could master one skill instantly, what would it be?'],
    ['write', '你理想中，一个普通的星期二是怎么过的？', 'Your ideal ordinary Tuesday.'],
    ['write', '一句你很想对二十岁的自己说的话。', "One line you'd say to yourself at twenty."],
    ['metoo', '我一个人旅行过。', "I've travelled alone."],
    ['metoo', '我辞过一份别人眼里「很好」的工作。', "I've quit a job everyone else thought was great."],
    ['metoo', '我在一个谁也不认识的城市，从头开始过。', "I've started over in a city where I knew no one."],
    ['metoo', '我为自己做过一个家里人不太理解的决定。', "I've made a choice my family didn't quite understand."],
    ['metoo', '我有一位认识十年以上的朋友。', 'I have a friend of more than ten years.'],
    ['metoo', '我自己创过业，或者认真想过。', "I've started something of my own, or seriously thought about it."],
    ['metoo', '我最近开始学一样新东西。', "I've recently started learning something new."],
    ['metoo', '我很容易被小事感动到哭。', 'Small things make me cry easily.'],
    ['metoo', '在朋友里，我常常是听别人说话的那个。', "Among friends, I'm usually the listener."],
    ['metoo', '有过一段时间，我不知道下一步往哪走。', "There was a time I didn't know what came next."],
    ['nod', '现在看：在座谁最可能第一个出书？', "Now that we've talked: who'll be the first to publish a book?"],
    ['nod', '谁最可能把今晚这一桌人，变成一个长期的局？', "Who's most likely to turn this table into a regular thing?"],
    ['nod', '你最想听谁，讲一整晚{ta}的故事？', 'Whose stories would you listen to all night?'],
    ['nod', '遇到麻烦的时候，你觉得在座打给谁最靠谱？', 'In a crisis, who here would you call?'],
    ['truths', '工作版：三件你做过的事。两件真的，一件是你希望自己做过的。', "Work edition: three things you've done. Two true, one you wish you had."],
    ['truths', '童年版：三件你小时候的事。两件真的，一件是你希望发生过的。', 'Childhood edition: three things from when you were little. Two true, one you wish had happened.'],
    ['duet', '找出你们俩三个意外的共同点。星座和年龄不算。', "Find three unexpected things you two have in common. Star signs and age don't count."],
    ['duet', '互相问：「最近让你最兴奋的一件事是什么？」一直追问到细节。', 'Ask each other: "What\'s exciting you most right now?" Keep asking until you reach the details.'],
    ['duet', '各讲一个「差点没成」的故事。', "Each tell a story about something that almost didn't happen."],
    ['duet', '各讲一座住过的城市：它教会了你什么？', "Each name a city you've lived in. What did it teach you?"],
    ['duet', '互相问：「你现在最想学会的一件事是什么？」再问一句：是什么拦着你？', 'Ask each other: "What do you most want to learn right now?" Then ask: what\'s stopping you?'],
    ['only', '写一个你的冷门本事：你觉得在座只有你会。', 'A niche skill you think only you, at this table, have.'],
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
    ['heart', '你上一次真正休息，是什么时候？', 'When did you last truly rest?'],
    ['me', '十年后的一个普通早晨，你希望自己在哪里醒来？', 'An ordinary morning ten years from now: where do you hope to wake up?'],
    ['me', '你觉得自己最温柔的时候，是在做什么？', 'When are you at your gentlest?'],
    ['me', '如果可以把一句话挂在床头，会是哪句？', 'One sentence to hang above your bed.'],
    ['me', '如果明年你只能把一件事做成，你选哪件？', 'If only one thing could succeed next year, which would you choose?'],
    ['guess', '猜猜{b}最不愿意将就的一件事是什么？', 'Guess the one thing {b} refuses to compromise on.'],
    ['guess', '猜猜是什么，让{b}成了今天这样的人？', 'Guess what made {b} the person at this table tonight.'],
    ['guess', '猜猜{b}难过的时候，希望别人怎么做：陪着、出主意，还是先别管？', 'Guess what {b} wants when sad: company, advice, or space?'],
    ['gift', '对{b}说：你给我的第一印象是……，今晚之后我觉得你……', 'To {b}: "My first impression of you was... After tonight, I think you..."'],
    ['gift', '告诉{b}，{ta}身上哪一点让你觉得很安心。', 'Tell {b} what it is about {ta} that puts you at ease.'],
    ['gift', '对{b}说一句，你希望十八岁的{ta}能听到的话。', 'Tell {b} what you wish someone had said to {ta} at eighteen.'],
    ['gift', '想一想{b}今晚的样子，送{ta}一个词，再说为什么。', 'Picture {b} tonight. Give {ta} one word, and the reason.'],
    ['gift', '说一句今晚你听到、会记很久的话。是谁说的？', "A line you heard tonight that you'll keep. Who said it?"],
    ['gift', '告诉{b}：你希望{ta}永远不要改掉的一点。', 'Tell {b} the one thing you hope never changes.'],
    ['all', '每人说一件今晚以后，想和这里某个人一起做的事。', "Each name one thing you'd like to do with someone here, after tonight."],
    ['all', '一起安静三十秒，听听这个房间。然后每人说一个此刻的感受。', 'Thirty seconds of quiet. Listen to the room. Then each say one feeling.'],
    ['all', '一起举杯：每人对左手边的人说一声谢谢，再说为什么。', 'Raise a glass: thank the person on your left, and say why.'],
    ['all', '大家轮流说完这句话：「今晚我没想到的是……」', 'Finish the sentence, one by one: "What I didn\'t expect tonight was..."'],
    ['dare', '看着{b}的眼睛十秒钟，不说话。然后各说一个词。', "Hold {b}'s gaze for ten seconds, in silence. Then each say one word."],
    ['dare', '现在就给妈妈（或者一个很重要的人）发一句平时不太会说的话。', "Right now, send your mum (or someone who matters) a line you don't usually say."],
    // 大家一起
    ['metoo', '我有时候会觉得，自己还不够好。', "Sometimes I feel I'm not enough."],
    ['metoo', '我曾经很想听到有人对我说：「你已经做得很好了」。', 'I\'ve longed to hear someone say: "You\'re already doing so well."'],
    ['metoo', '我假装过「我没事」。', "I've pretended to be fine."],
    ['metoo', '我有一个很想实现、但还没敢告诉别人的计划。', "I have a plan I haven't dared tell anyone."],
    ['metoo', '我害怕过，自己选的路是错的。', "I've been afraid I chose the wrong path."],
    ['metoo', '在异乡的某个夜晚，我特别想家。', 'There was a night, far away, when I ached for home.'],
    ['metoo', '我很久没有好好休息了。', "I haven't properly rested in a long time."],
    ['metoo', '今晚，我比来之前放松了一点。', "I'm more at ease now than when I arrived."],
    ['metoo', '今晚以后，我想再见到这里的某个人。', "There's someone here I'd like to see again."],
    ['metoo', '我为现在的自己，感到一点骄傲。', "I'm a little proud of who I am now."],
    ['write', '你最近在慢慢学着放下的，是什么？', 'What are you slowly learning to let go of?'],
    ['write', '你最近一次对自己说「辛苦了」，是因为什么？', 'The last time you told yourself: well done for getting through that.'],
    ['write', '什么时候，你觉得自己最像自己？', 'When do you feel most like yourself?'],
    ['write', '你心里一直想做、还没开始的那件事是什么？', 'The thing you keep meaning to begin.'],
    ['write', '你希望十年后的朋友们，怎么形容你？', 'How do you hope your friends describe you in ten years?'],
    ['write', '此刻，你最感谢的一个人是谁？不用写名字，写{ta}是你的谁。', 'Who are you most grateful for right now? No name; just who they are to you.'],
    ['line', '现在的你，更需要哪一个？', 'Right now, which do you need more?', '被理解|被支持', 'To be understood|To be backed'],
    ['line', '面对很想要的东西，你通常？', 'When you want something badly...', '大声说出来|悄悄去做', 'Say it out loud|Go get it quietly'],
    ['line', '这一年，你过得更像？', 'This year has felt more like...', '在赶路|在生活', 'Running|Living'],
    ['duet', '各讲一个让你睡不着的念头。对方只听，最后说：「我听到的是……」', 'Share a thought that keeps you up. The other only listens, then says: "What I heard was..."'],
    ['duet', '互相说一件「我一直希望有人问我」的事。', "Tell each other the thing you've always wanted someone to ask about."],
    ['duet', '各讲一个你做过、别人不太理解、但你不后悔的决定。', "Each share a decision others didn't understand, and you don't regret."],
    ['duet', '互相问：「最近，你最想被肯定的是哪一点？」然后认真地说给{ta}听。', 'Ask each other: "What would you most like to be recognised for lately?" Then tell {ta}, and mean it.'],
    ['duet', '各讲一件你正在悄悄努力、还没告诉几个人的事。', "Each share something you're quietly working toward that few people know about."],
    ['nod', '今晚谁说的话，最打动你？', 'Whose words moved you most tonight?'],
    ['nod', '今晚你最想继续聊下去的人是谁？', 'Who would you most like to keep talking to?'],
    ['pact', '写一件接下来三十天里，你想做成的小事。', 'One small thing you want to make happen in the next thirty days.'],
    ['pact', '写一个你想去、还缺个伴的地方或者活动。', "A place or a plan that's still missing a companion."],
    ['word', '用一个词，带走今晚。', 'One word to take home from tonight.'],
  ],
}

// 每张卡有固定的编号：幕的字母 + 种类的两个字母 + 这一类里的第几张，比如 nme03、fwr02。只往后加，不改前面的顺序
export const DECK = {}
export const BY_ID = {}
Object.keys(D).forEach((rk) => {
  const count = {}
  DECK[rk] = D[rk].map(([kk, q, e, x, xe]) => {
    const k = kk.replace('*', '')
    count[k] = (count[k] || 0) + 1
    const c = { id: rk + KINDS[k].code + String(count[k]).padStart(2, '0'), k, q, e, mode: KINDS[k].mode }
    if (kk !== k) c.she = 1
    if (x) { c.x = x; c.xe = xe || '' }
    BY_ID[c.id] = c
    return c
  })
})
export const isSay = (c) => !!c && (!KINDS[c.k] || KINDS[c.k].mode === 'say')
export const isGroup = (c) => !!c && !isSay(c)
// 一台手机传着玩：只有轮到谁谁来说的那几类
export const CARDS = {}
Object.keys(DECK).forEach((rk) => { CARDS[rk] = DECK[rk].filter(isSay) })
export const roomDeck = (rk) => DECK[rk] || []
// 按编号找卡。别的版本发来、这里没有的卡：照云上记的字显示
export const cardOf = (c) => (c && BY_ID[c.id]) || c || null

// 一幕里先后的节奏：say = 轮到谁谁来说（哪一类随机，尽量不和上一张同类），别的是指定的玩法。走完一遍从 again 那一格接着转。
// 第一幕开场先让每个人都动一下（一个词、我也是），再开始点名。
const RHYTHM = {
  n: { seq: ['word', 'metoo', 'say', 'say', 'vote', 'say', 'metoo', 'say', 'truths', 'say', 'line', 'say', 'write', 'say', 'metoo', 'say', 'truths', 'say', 'only', 'say', 'vote', 'say', 'line', 'say'], again: 1 },
  h: { seq: ['line', 'say', 'say', 'atlas', 'say', 'duet', 'say', 'write', 'say', 'truths', 'say', 'metoo', 'say', 'nod', 'say', 'duet', 'say', 'only', 'say', 'line', 'say', 'atlas', 'say', 'write', 'say', 'metoo', 'say'], again: 0 },
  f: { seq: ['metoo', 'say', 'say', 'write', 'say', 'say', 'duet', 'say', 'line', 'say', 'metoo', 'say', 'write', 'say', 'nod', 'say', 'pact', 'say', 'say', 'word'], again: 0 },
}
// 七个人以上的一桌（十个人坐一桌的晚饭）：一个一个轮着说，每个人要等很久，一桌人也很难只听一个人。
// 所以换一套节奏：大家同时动手的、两个人一组的多出来（两两那三分钟里每个人都在说话），轮到谁说的少一些、不连着来；
// 两真一愿（一个人写、别人等）一幕只来一次。
const RHYTHM_BIG = {
  n: { seq: ['word', 'metoo', 'duet', 'say', 'vote', 'metoo', 'say', 'line', 'truths', 'say', 'write', 'duet', 'say', 'only', 'vote', 'say', 'metoo', 'line', 'say', 'duet', 'write', 'say'], again: 1 },
  h: { seq: ['line', 'say', 'atlas', 'duet', 'say', 'write', 'metoo', 'say', 'nod', 'duet', 'say', 'only', 'line', 'say', 'truths', 'atlas', 'say', 'duet', 'write', 'say', 'metoo', 'nod', 'say'], again: 0 },
  f: { seq: ['metoo', 'say', 'duet', 'write', 'say', 'line', 'duet', 'say', 'metoo', 'write', 'say', 'nod', 'duet', 'say', 'pact', 'say', 'word'], again: 0 },
}
export const BIG_TABLE = 7
// 人少的时候不合适的玩法：两两要四个人以上，选一位、猜是谁要三个人以上
const NEED = { duet: 4, vote: 3, nod: 3, write: 3, truths: 3 }
// 第 n 格出哪种玩法。big = 是不是七个人以上的一桌
export const slotOf = (rk, n, big) => {
  const r = (big ? RHYTHM_BIG : RHYTHM)[rk]
  if (!r) return 'say'
  if (n < r.seq.length) return r.seq[n]
  const loop = r.seq.length - r.again
  return r.seq[r.again + ((n - r.seq.length) % loop)]
}
// 抽下一张（抽卡的那台手机来定，云上记下来，大家看到的是同一张）。
// used = 这一幕抽过的编号；o.p = 节奏走到第几格（云上记着，见 room.js 的 pp；没有就按抽过几张算）；
// o.say = 「不想答，换一张」：还是她来说，给她换一张轮到谁说的，节奏不往前走；
// o.people = 在场几个人（七个人以上换成人多的那套节奏）；o.last = 上一张的种类（轮到谁说的那几类尽量不连着来）；o.she === false = 不是全女生的局。
// 返回 { card, p }：p 是抽完以后节奏该记到第几格。都抽完了返回 null
export function planDraw(rk, used, rnd = Math.random, o = {}) {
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
  return String(s == null ? '' : s).replace(/\{b\}/g, o.b || 'the person on your right').replace(/\{ta\}/g, o.she === false ? 'them' : 'her').replace(/\{a\}/g, o.a || '')
}
export const kindOf = (c) => KINDS[(c && c.k) || 'me'] || KINDS.me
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
