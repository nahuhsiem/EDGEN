# WRMTHS · 破冰

一个微信小程序，只做一件事：把第一次坐到一桌的朋友的朋友，聊成自己人。

三幕（初见、熟络、交心）加一段收尾（余温），406 张中英双语的原创题卡。先为全女生的晚饭局设计。

## 怎么玩

- **一桌**：一个人点「开一局」，别人用六位暗号入席，每人用自己的手机。一桌最多 16 人；在线的人到了 7 位，自动换一套大桌的出卡节奏（大家一起做的和两两聊的变多，不连着轮流说）。
- **一台手机传着玩**：不联网，写下在座的人的名字，手机递到谁手里谁来答。
- **卡有两类**：轮到一个人说的（猜猜她、说说我、问问她、心里话……，卡下面写着「这张不用写」），和大家一起的（一个词、我也是、投票、站队、调色盘、两真一假、排一排、地图、匿名写了再猜、只有我、两两、约定）。
- **每一幕十张**：开场卡在第一张，收场卡在第十张，中间按比重随机，这台手机没见过的卡先出。十张之后组局的人去下一幕，或者「再来十张」。
- **悄悄留意**：开始的时候每人收到一张小纸条，今晚悄悄留意一个人。收尾的时候写给她。
- **收尾**：每人写给两个人，带走一张留念。互相都点了「想加她」的两个人，才看得到对方的微信二维码。
- **接着玩、我的记录**：切出去再回来，回到刚才那张卡，没发出去的字还在。玩过的每一局、抽到的卡、自己写的和选的，留在「我的记录」里（只存在这台手机上）。

不排名、不计分、不显示总数。

## 代码在哪

| 路径 | 是什么 |
| --- | --- |
| `src/pages/ice` | 首页，和一台手机的玩法 |
| `src/pages/room` | 一桌（每人一台手机） |
| `src/pages/past` | 我的记录 |
| `src/App.vue` | 整套样子：五种光线（夜、初见、熟络、交心、余温）、字、按钮、卡、一粒一粒的人。页面自己不写颜色 |
| `src/store/deck.js` | 牌、玩法、每一幕的出卡节奏 |
| `src/store/type.js`、`deck-seg.js` | 自己断行：中文只在词和词之间断（`deck-seg.js` 由 `scripts/seg.mjs` 生成） |
| `src/store/icebreak.js` | 一台手机的那一局（存在本机） |
| `src/store/journal.js`、`seen.js` | 记录（玩过的局、卡、自己的回答）；这台手机见过哪些卡 |
| `src/store/room.js` | 一桌：和云函数说话、轮询 |
| `src/styles/fonts.css` | 内嵌的字体子集（`scripts/fonts.py` 生成，说明见 `src/styles/FONTS.md`） |
| `cloudfunctions/wm` | 云函数。一桌的规则都在 `room.js`：谁能翻卡、什么时候翻开回答、谁留意谁、两两怎么分、留言给谁看 |

幕间的四幅画是 Agnes Pelton 的作品，画下面写着画家和作品名。

## 运行

```bash
npm install
npm run build:mp-weixin   # 产物在 dist/build/mp-weixin，用微信开发者工具导入
npm run build:h5          # 网页预览，产物在 dist/build/h5
```

网页预览里没有云，只能试首页和「一台手机传着玩」。`build:h5` 的最后一步（`scripts/frame-h5.cjs`）把应用另存为 `app.html`：`index.html` 在手机上直接运行应用，在电脑的宽窗口里把它放进一台画出来的手机。

## 改了字以后

卡上和页面上的字是内嵌的字体子集，改了任何一个字都要重新生成，不然会缺字：

```bash
FONT_SRC=<放字体原件的文件夹> python3 scripts/fonts.py   # 重新生成 src/styles/fonts.css
python3 scripts/fonts.py --check                          # 检查有没有缺字
node scripts/seg.mjs --check                              # 检查断词表和牌对得上
node scripts/deck-check.mjs                               # 每张卡最多四行、不留孤字，每一幕按节奏能抽完
```

## 上传和云函数

```bash
MP_APPID=wx... MP_KEY=<上传密钥> VERSION=0.31.0 DESC="..." node scripts/upload-mp.cjs   # 上传开发版；DRY=1 只在本地试编译
MP_APPID=wx... MP_KEY=<上传密钥> WM_ENV=<云开发环境 ID> node scripts/deploy-cloud.cjs    # 部署云函数；CHECK=1 只看状态
```

上传密钥不进仓库（`.gitignore` 里排除了 `*.key` 和 `private.*`）。
