<template>
  <view :class="['pg', 'th-' + theme]" :style="nav.vars">
    <view v-if="lightA" class="atm" /><view v-else class="atm" />
    <view class="grain" />
    <view class="veil"><view v-if="lightA" class="atm" /><view v-else class="atm" /><view class="grain" /></view>

    <!-- ═════ 还没入席 ═════ -->
    <!-- 网页里没有云：多人的一局要在微信里玩 -->
    <block v-if="!cloud">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="sp" />
        <view class="lab">Table<text class="z">· 一局</text></view>
        <view class="h rm-t"><view>每人用自己的手机，</view><view>要在微信里打开。</view></view>
        <view class="p"><view>在微信里打开 WRMTHS 小程序，</view><view>点「开一局」或者「我有暗号」。</view></view>
        <view class="sp" />
      </view>
      <view class="foot"><view class="btn ghost" hover-class="btn-h" @click="home">回到首页</view></view>
    </block>

    <!-- 这一局不在了 / 被请出去了 -->
    <block v-else-if="R.gone || R.kicked">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="sp" />
        <view class="lab">Table<text class="z">· 一局</text></view>
        <view class="h rm-t">{{ R.kicked ? '你已经不在这一局里了' : '没找到这一局' }}</view>
        <view class="p">{{ R.kicked ? '组局的人请你先离开了。' : '暗号不对，或者这一局已经散了两天以上。' }}</view>
        <view class="sp" />
      </view>
      <view class="foot"><view class="btn ghost" hover-class="btn-h" @click="home">回到首页</view></view>
    </block>

    <!-- 开一局：先放上自己 -->
    <block v-else-if="creating">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="lab rm-top in">New Table<text class="z">· 开一局</text></view>
        <view class="rm-pf in d1">
          <view :class="['orb', 'xl', 'c' + ME.c]"><image v-if="myPic" class="orb-i" :src="myPic" mode="aspectFill" /><text v-else>{{ myIni }}</text></view>
        </view>
        <view class="hues in d1"><view v-for="h in HUE_IDX" :key="h" :class="['hue', 'c' + h, h === ME.c && 'on']" @click="pickHue(h)" /></view>
        <view class="fld in d2"><input class="inp c" type="nickname" :value="nickRaw" :maxlength="NICK_ROOM" placeholder="你的名字" placeholder-class="ph" confirm-type="done" @input="nickType" @blur="nickDone" @change="nickDone" /><view v-if="nickLong" class="sm ctr rm-warn">{{ NICK_WARN }}</view></view>
        <view class="acts rm-ava">
          <button class="raw lnk" open-type="chooseAvatar" @chooseavatar="onAvatar" @click="avatarTap">{{ uploading ? '正在放上去…' : myPic ? '换一张头像' : '也可以用微信头像' }}</button>
          <text v-if="myPic" class="lnk" @click="noAvatar">不用头像</text>
        </view>
        <view class="fld in d3"><input class="inp c" :value="title" :maxlength="TITLE_ROOM" placeholder="这一局叫什么（可以不写）" placeholder-class="ph" confirm-type="done" @input="titleIn" /><view v-if="titleLong" class="sm ctr rm-warn">{{ TITLE_WARN }}</view></view>
        <view class="sm ctr rm-ok in d3">{{ CONSENT }}开局就是同意。</view>
      </view>
      <view class="foot">
        <view :class="['btn', (!nick || nickLong || titleLong || busy) && 'off']" hover-class="btn-h" @click="create">{{ busy ? '正在开' : '开这一局' }}</view>
        <view class="acts"><text class="lnk" @click="home">回到首页</text></view>
      </view>
    </block>

    <!-- 入席：看看是谁组的局，放上自己 -->
    <block v-else-if="!v">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <block v-if="R.peek">
          <view class="lab rm-top in">Invitation<text class="z">· 入席</text></view>
          <view class="h rm-ht in d1">{{ R.peek.t || '今晚的一局' }}</view>
          <view class="rm-host in d1">
            <view :class="['orb', 's', 'c' + R.peek.hostC]"><image v-if="hostPic" class="orb-i" :src="hostPic" mode="aspectFill" /><text v-else>{{ hostIni }}</text></view>
            <view class="p rm-hostt"><text class="nm">{{ R.peek.hostN || '朋友' }}</text> 组的局 · {{ R.peek.on }} 人在</view>
          </view>
          <view v-if="!R.peek.open" class="p rm-msg">这一局锁上了，暂时进不去。请组局的人打开一下。</view>
          <view v-else-if="R.peek.full" class="p rm-msg">这一桌已经坐满了。</view>
          <block v-else>
            <view class="rm-pf in d2">
              <view :class="['orb', 'xl', 'c' + ME.c]"><image v-if="myPic" class="orb-i" :src="myPic" mode="aspectFill" /><text v-else>{{ myIni }}</text></view>
            </view>
            <view class="hues in d2"><view v-for="h in HUE_IDX" :key="h" :class="['hue', 'c' + h, h === ME.c && 'on']" @click="pickHue(h)" /></view>
            <view class="fld in d3"><input class="inp c" type="nickname" :value="nickRaw" :maxlength="NICK_ROOM" placeholder="你的名字" placeholder-class="ph" confirm-type="done" @input="nickType" @blur="nickDone" @change="nickDone" /><view v-if="nickLong" class="sm ctr rm-warn">{{ NICK_WARN }}</view></view>
            <view class="acts rm-ava">
              <button class="raw lnk" open-type="chooseAvatar" @chooseavatar="onAvatar" @click="avatarTap">{{ uploading ? '正在放上去…' : myPic ? '换一张头像' : '也可以用微信头像' }}</button>
              <text v-if="myPic" class="lnk" @click="noAvatar">不用头像</text>
            </view>
            <view class="sm ctr rm-ok in d3">{{ CONSENT }}入席就是同意。</view>
          </block>
        </block>
        <view v-else class="wait rm-find pulse">{{ R.net ? '连不上，等一下再试。' : '正在找这一局…' }}</view>
      </view>
      <view class="foot">
        <view v-if="R.peek && R.peek.open && !R.peek.full" :class="['btn', (!nick || nickLong || busy) && 'off']" hover-class="btn-h" @click="join">{{ busy ? '正在入席' : '入席' }}</view>
        <view class="acts"><text class="lnk" @click="home">回到首页</text></view>
      </view>
    </block>

    <!-- 已经离开了：可以回来（uni 把一串 v-if 的条件放在一起先算，所以这里要先看 v 在不在） -->
    <block v-else-if="v && v.out">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="sp" />
        <view class="lab">Table<text class="z">· 一局</text></view>
        <view class="h rm-t">你离开了这一局</view>
        <view class="p">还想回去，就点下面。</view>
        <view class="sp" />
      </view>
      <view class="foot">
        <view :class="['btn', busy && 'off']" hover-class="btn-h" @click="join">回到这一局</view>
        <view class="acts"><text class="lnk" @click="home">回到首页</text></view>
      </view>
    </block>

    <!-- ═════ 在这一局里 ═════ -->
    <block v-else>
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view>
        <block v-if="v.ph === 'lobby'"><view class="lab">Foyer<text class="z">· 等大家入席</text></view></block>
        <block v-else><text class="num rm-no">{{ v.ph === 'end' ? FINALE.no : act.no }}</text><view class="lab">{{ v.ph === 'end' ? FINALE.en : act.en }}<text class="z">· {{ v.ph === 'end' ? FINALE.name : act.name }}</text></view></block>
      </view>
      <view class="main">
        <view v-if="R.net" class="sm rm-net pulse">网络不太好，正在重连…</view>

        <!-- ───── 门厅：一张圆桌 ───── -->
        <block v-if="v.ph === 'lobby'">
          <view class="h ctr rm-lt in"><text :class="v.t ? '' : 'nm'">{{ v.t || hostName }}</text>{{ v.t ? '' : ' 的局' }}</view>
          <view :class="['table', 'in', 'd1', seatsTight && 'tight']">
            <view class="mid" @click="openSheet('invite')">
              <view class="lab">暗号</view>
              <view class="code rm-code">{{ codeShow }}</view>
              <view class="sm rm-cnt">{{ onCount }} 人在</view>
            </view>
            <view v-for="x in seats" :key="x.m" class="seat" :style="x.pos">
              <view :class="['orb', x.size, 'c' + x.c, !x.on && 'off']"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
              <text class="sn">{{ x.me ? '我' : x.n }}</text>
            </view>
          </view>
          <view class="p ctr rm-lp in d2"><view>朋友打开小程序，点「我有暗号」，</view><view>输入这六个数字就入席。</view></view>
          <!-- 每场审核的主理人：等总主理人点通过（0.32） -->
          <view v-if="v.host && v.pass !== 1" class="slip rm-pass in d3">
            <view class="t">{{ v.pass === -1 ? '这一局没有通过' : '这一局在等审核' }}</view>
            <view class="ft">{{ v.pass === -1 ? '可以私信总主理人问一下。' : '总主理人点了通过，这里就能开始；大家可以先入席。' }}</view>
            <view v-if="v.fee && v.pass === 0" class="ft">{{ v.fee }}</view>
          </view>
        </block>

        <!-- ───── 三幕 ───── -->
        <block v-else-if="v.ph === 'play'">
          <!-- 这一幕的开场：墙上的一幅画 -->
          <block v-if="!card">
            <view v-for="a in plates" :key="a.key" :class="['plate', eye && 'k2']">
              <image class="pic" :src="a.art" mode="aspectFill" :style="picVars(a)" />
              <view class="by"><view class="a">{{ PAINTER }}</view><view class="w">{{ a.work }}</view></view>
              <view class="act-n">{{ a.en }}</view>
              <view class="act-t">{{ a.name }}</view>
              <view class="act-m">
                <view class="p rm-actp">{{ left ? a.note : anyLeft ? '这一幕的十张，翻完了。' : '这一幕的卡，都翻过了。' }}</view>
                <view v-if="eye" :class="['rm-note', !eyeSeen && 'pulse']" hover-class="lnk-h" @click="openSheet('eye')"><view class="rm-seal" /><text>{{ eyeSeen ? '再看一眼给你的小纸条' : '有一张给你的小纸条，点开' }}</text></view>
              </view>
            </view>
          </block>

          <block v-else>
            <!-- 卡（放进只有一项的列表里：换了卡，这一块整个重画，翻卡的动画才会再走一遍）。
                 压在卡沿上的是这张卡给谁：一粒（轮到的人），或者一串珠子（大家：做完的人亮起来） -->
            <view v-if="card.mode === 'say'" class="sp a" />
            <view v-for="c in faces" :key="c.key" :class="['card', 'flip', c.tall && 'tall', c.mini && 'mini']">
              <view class="med">
                <view v-if="c.solo" :class="['orb', 'l', 'on', 'c' + speaker.c]"><image v-if="speaker.src" class="orb-i" :src="speaker.src" mode="aspectFill" /><text v-else>{{ speaker.ini }}</text></view>
                <view v-else class="who str"><view v-for="x in table" :key="x.m" :class="['orb', 'c' + x.c, !x.lit && 'off']" :style="bead.st"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else-if="bead.ini">{{ x.ini }}</text></view></view>
              </view>
              <view v-if="c.solo && speaker.me" class="to me">轮到你了</view>
              <view v-else-if="c.solo" class="to">轮到<text class="n">{{ speaker.n }}</text></view>
              <view v-else class="to">大家一起</view>
              <view class="mid">
                <view :class="['q', c.long && 'long']"><view v-for="(l, i) in c.lines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j" :class="x.n ? 'qn' : ''">{{ x.t }}</text></view></view>
                <view v-if="c.en.length" class="qe"><view v-for="(l, i) in c.en" :key="i" class="el">{{ l }}</view></view>
                <view v-if="c.hint.length" class="hint"><view v-for="(l, i) in c.hint" :key="i">{{ l }}</view></view>

                <!-- 光谱：在线上选一个位置 -->
                <view v-if="card.mode === 'line' && pk && !isHue" class="spec" :style="'height:' + specH + 'rpx'">
                  <view class="ln" />
                  <view v-for="s in stops" :key="s.key" :class="['st', s.on && 'on']" :style="'left:' + s.left + '%'" @click="pickStop(s.i)"><view class="d" /></view>
                  <view v-for="s in stops" :key="'c' + s.key" class="col" :style="'left:' + s.left + '%'">
                    <view v-for="x in s.who" :key="x.m" :class="['orb', 's', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
                    <text v-if="s.more" class="sm">+{{ s.more }}</text>
                  </view>
                  <view class="pl l">{{ pole.a }}</view><view class="pl r">{{ pole.b }}</view>
                </view>
                <!-- 调色盘：五种颜色里选一种（云上就是光谱的五个位置） -->
                <view v-if="isHue && pk" class="pal" :style="'height:' + palH + 'rpx'">
                  <view v-for="s in stops" :key="'c' + s.key" class="col" :style="'left:' + s.left + '%'">
                    <view v-for="x in s.who" :key="x.m" :class="['orb', 's', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
                    <text v-if="s.more" class="sm">+{{ s.more }}</text>
                  </view>
                  <view v-for="s in stops" :key="s.key" :class="['sw', 'sw' + s.i, s.on && 'on']" :style="'left:' + s.left + '%'" @click="pickStop(s.i)"><view class="d" /><text class="nz">{{ s.zh }}</text></view>
                </view>
              </view>
              <view class="k"><view :class="['sym', c.two && 'two']" /><view class="lab">{{ c.ken }}<text class="z">· {{ c.kname }}</text></view></view>
            </view>

            <!-- 轮到谁说：别的人可以点「有同感」 -->
            <view v-if="card.mode === 'say'" class="echo">
              <view v-if="!speaker.me" :class="['ring', iAlso && 'on']" hover-class="ring-h" @click="metoo"><view class="ri" /></view>
              <view v-if="echoShow.length" class="who"><view v-for="x in echoShow" :key="x.m" :class="['orb', 'xs', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view></view>
              <text class="tx">{{ echoText }}</text>
            </view>

            <!-- 我也是 -->
            <block v-if="card.mode === 'metoo'">
              <view class="rm-me2"><view :class="['ring', 'big', iAlso && 'on']" hover-class="ring-h" @click="metoo"><text class="rt">我也是</text></view></view>
              <view class="rm-also">
                <view v-for="x in alsoList" :key="x.m" class="rm-ai in"><view :class="['orb', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view><text class="sn2">{{ x.me ? '我' : x.n }}</text></view>
              </view>
              <view v-if="alsoList.length > 1" class="p ctr rm-after in">{{ after }}</view>
            </block>

            <!-- 匿名写 / 一个词 / 地图 / 只有我 / 约定：先写 -->
            <block v-if="w && w.st === 'write'">
              <block v-if="!w.mine || editing">
                <!-- 输入框外面包一层：点这一块的哪里都算点到了输入框（真机上自动长高的 textarea 只有第一行那一条点得到） -->
                <view v-if="wallShort" class="tapf" @click="focusOn('w')"><input class="inp c rm-one" :value="draft" :maxlength="wallRoom" :placeholder="wallPh" placeholder-class="ph" :focus="foc === 'w'" confirm-type="done" :cursor-spacing="SPACING" @input="draftIn" @blur="blurOf('w')" @confirm="confirmAnswer" /></view>
                <view v-else class="ta short" @click="focusOn('w')"><textarea class="ta-i" :value="draft" :maxlength="wallRoom" :placeholder="wallPh" placeholder-class="ph" :auto-height="true" :focus="foc === 'w'" :cursor-spacing="SPACING" @input="draftIn" @blur="blurOf('w')" /></view>
                <view v-if="draftLong" class="sm ctr rm-warn">{{ draftWarn }}</view>
              </block>
              <view v-else class="slip"><view class="t">{{ w.mine }}</view><view class="ft"><text>{{ card.mode === 'write' ? '你写的，不显示名字。' : '你写的。' }}</text><text class="lnk rm-ed" @click="editAnswer">改一下</text></view></view>
              <view class="sm ctr rm-lit">{{ doneList.length ? '卡上亮起来的，是写好了的人' : '写好的人，会在卡上亮起来' }}</view>
            </block>

            <!-- 署名的那几种：翻开，一条一条 -->
            <block v-if="card.mode === 'wall' && w && w.st === 'show'">
              <view class="rows">
                <view v-for="x in wallRows" :key="x.key" class="row in">
                  <view :class="['orb', 'c' + x.by.c]"><image v-if="x.by.src" class="orb-i" :src="x.by.src" mode="aspectFill" /><text v-else>{{ x.by.ini }}</text></view>
                  <view class="a"><text class="by">{{ x.mine ? '我' : x.by.n }}</text>{{ x.t }}</view>
                  <view v-if="x.mine" class="pill flat">{{ x.n ? plusWord + ' · ' + x.n : '' }}</view>
                  <view v-else :class="['pill', x.on && 'on']" @click="plus(x)">{{ plusWord }}{{ x.n ? ' · ' + x.n : '' }}</view>
                </view>
              </view>
              <view class="p ctr rm-after">{{ after }}</view>
            </block>

            <!-- 匿名写：猜是谁写的（点一句，从底下升上来的纸里选一位）/ 揭晓 -->
            <block v-if="card.mode === 'write' && w && w.st !== 'write'">
              <view v-if="w.st === 'guess'" class="p ctr rm-how">{{ guessHow }}</view>
              <view v-for="x in answers" :key="x.key" :class="['slip', 'in', x.pick && w.st === 'guess' && 'rm-sel']" @click="openGuess(x)">
                <view class="t">{{ x.t }}</view>
                <view v-if="w.st === 'show'" class="ft">
                  <view :class="['orb', 'xs', 'c' + x.by.c]"><image v-if="x.by.src" class="orb-i" :src="x.by.src" mode="aspectFill" /><text v-else>{{ x.by.ini }}</text></view>
                  <text>{{ x.mine ? '你写的' : x.by.n + ' 写的' }}</text>
                  <text v-if="x.right" class="tag">你猜中了</text>
                  <text v-else-if="x.okN" class="rm-okn">{{ x.okN }} 猜中了</text>
                </view>
                <view v-else-if="x.mine" class="ft"><text>这是你写的。</text></view>
                <view v-else-if="x.pick" class="ft">
                  <view :class="['orb', 'xs', 'c' + x.pick.c]"><image v-if="x.pick.src" class="orb-i" :src="x.pick.src" mode="aspectFill" /><text v-else>{{ x.pick.ini }}</text></view>
                  <text>你猜是 {{ x.pick.n }}</text><text class="lnk rm-ed">改一下</text>
                </view>
                <view v-else class="ft"><view class="rm-q">?</view><text>点一下，猜是谁写的</text></view>
              </view>
              <view v-if="w.st === 'show'" class="p ctr rm-after">{{ after }}</view>
            </block>

            <!-- 光谱：说明 -->
            <block v-if="card.mode === 'line' && pk">
              <view class="p ctr rm-how">{{ pk.st === 'show' ? after : pk.mine ? '选好了。揭晓以前还可以改。' : isHue ? '点一种颜色。' : '点线上的一个位置。' }}</view>
            </block>

            <!-- 第一印象 / 选一位 -->
            <block v-if="card.mode === 'vote' && pk">
              <block v-if="pk.st !== 'show'">
                <view class="rm-vote">
                  <view v-for="x in voteOpts" :key="x.m" class="rm-vi" @click="pickOne(x)">
                    <view :class="['orb', 'm', 'c' + x.c, x.sel && 'on', !x.on && 'off']"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
                    <text class="sn2">{{ x.n }}</text>
                  </view>
                </view>
                <view class="sm ctr rm-lit">{{ pk.mine ? '选好了。揭晓以前还可以改。' : '悄悄选一位，别人看不到你选了谁' }}</view>
              </block>
              <block v-else>
                <view class="rows">
                  <view v-for="x in tally" :key="x.key" class="row in">
                    <view :class="['orb', 'm', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
                    <view class="a">{{ x.me ? '我' : x.n }}</view>
                    <view class="who rm-from"><view v-for="f in x.from" :key="f.m" :class="['orb', 'xs', 'c' + f.c]"><image v-if="f.src" class="orb-i" :src="f.src" mode="aspectFill" /><text v-else>{{ f.ini }}</text></view></view>
                  </view>
                </view>
                <view class="p ctr rm-after">{{ after }}</view>
              </block>
            </block>

            <!-- 两真一愿 -->
            <block v-if="card.mode === 'truths' && trv">
              <block v-if="trv.st === 'write'">
                <block v-if="speaker.me">
                  <view class="p ctr rm-how">再点一下，哪一件是愿望。</view>
                  <view v-for="i in THREE" :key="'f' + i" class="rm-tr">
                    <input class="inp" :value="tr.s[i]" :maxlength="TRUTH_ROOM" :placeholder="TR_PH[i]" placeholder-class="ph" confirm-type="done" :cursor-spacing="SPACING" @input="trIn(i, $event)" />
                    <view :class="['pill', tr.w === i && 'on']" @click="tr.w = i">愿望</view>
                  </view>
                  <view v-if="trLong" class="sm ctr rm-warn">{{ TRUTH_WARN }}</view>
                </block>
                <view v-else class="wait pulse rm-trw"><text class="u">{{ speaker.n }}</text> 正在写三件事…</view>
              </block>
              <block v-else>
                <view class="p ctr rm-how">{{ trHow }}</view>
                <view v-for="x in trList" :key="x.key" :class="['slip', 'in', x.sel && 'rm-sel']" @click="pickTruth(x.i)">
                  <view class="t">{{ x.t }}<text v-if="x.wish" class="tag">愿望</text></view>
                  <view v-if="x.who.length" class="ft"><view class="who"><view v-for="f in x.who" :key="f.m" :class="['orb', 'xs', 'c' + f.c]"><image v-if="f.src" class="orb-i" :src="f.src" mode="aspectFill" /><text v-else>{{ f.ini }}</text></view></view></view>
                </view>
                <view v-if="trv.st === 'show'" class="p ctr rm-after">{{ after }}</view>
              </block>
            </block>

            <!-- 两两 -->
            <block v-if="card.mode === 'duet' && duet">
              <block v-if="duet.any">
                <view v-if="duet.mine.length" class="rm-duo in">
                  <view class="who rm-duow"><view :class="['orb', 'l', 'c' + mine.c]"><image v-if="mine.src" class="orb-i" :src="mine.src" mode="aspectFill" /><text v-else>{{ mine.ini }}</text></view><view v-for="x in duet.mine" :key="x.m" :class="['orb', 'l', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view></view>
                  <view class="lab rm-duol">{{ duet.mine.length > 1 ? 'Your Trio' : 'Your Duet' }}<text class="z">· 这一张，你和</text></view>
                  <view class="h nm">{{ duet.names }}</view>
                </view>
                <view v-else class="p ctr rm-how">这一张你先听一听，或者加入旁边的一组。</view>
                <view class="rm-clock"><view class="num">{{ duetClock }}</view><view class="sm rm-ct">{{ duetOver ? '时间到。回到桌上。' : '三分钟，慢慢聊。' }}</view></view>
                <view v-if="duet.others.length" class="rm-pairs">
                  <view v-for="g in duet.others" :key="g.key" class="rm-pair"><view class="who"><view v-for="x in g.list" :key="x.m" :class="['orb', 's', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view></view></view>
                </view>
              </block>
              <view v-else class="p ctr rm-how">人不多，就一桌人一起聊这一张。</view>
              <view class="p ctr rm-after">{{ after }}</view>
            </block>
          </block>
        </block>

        <!-- ───── 余温：写给她，带走今晚 ───── -->
        <block v-else-if="v.ph === 'end' && end">
          <block v-if="end.st === 'write'">
            <block v-if="curTo">
              <view class="turn in">
                <view :class="['orb', 'l', 'c' + curTo.c]"><image v-if="curTo.src" class="orb-i" :src="curTo.src" mode="aspectFill" /><text v-else>{{ curTo.ini }}</text></view>
                <text class="t">写给</text><text class="n">{{ curTo.n }}</text>
              </view>
              <view class="p ctr"><view v-for="(l, i) in giftAsk" :key="i">{{ l }}</view></view>
              <view class="ta" @click="focusOn('g')"><textarea class="ta-i" :value="giftText" :maxlength="GIFT_ROOM" placeholder="比如：你说起……的时候，眼睛是亮的。" placeholder-class="ph" :auto-height="true" :focus="foc === 'g'" :cursor-spacing="SPACING" @input="giftIn" @blur="blurOf('g')" /></view>
              <view v-if="giftLong" class="sm ctr rm-warn">{{ GIFT_WARN }}</view>
              <view class="lab ctr rm-wl">送{{ ta }}两个词</view>
              <view class="words c"><text v-for="x in wordList" :key="x.id" :class="['word', x.on && 'on']" @click="toggleWord(x.id)">{{ x.t }}</text></view>
            </block>
            <block v-else>
              <view class="h ctr rm-gt in">{{ toList.length ? '写好了。' : '等大家写好。' }}</view>
              <view class="p ctr rm-gp"><view v-for="(l, i) in giftDone" :key="i">{{ l }}</view></view>
              <view v-for="x in toList" :key="x.key" class="slip in">
                <view class="t">{{ x.text }}</view>
                <view class="ft"><view :class="['orb', 'xs', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view><text>写给 {{ x.n }}{{ x.wordsT ? ' · ' + x.wordsT : '' }}</text><text class="lnk rm-ed" @click="editGift(x.m)">改一下</text></view>
              </view>
            </block>
            <view class="rm-done">
              <view class="who"><view v-for="x in endDone" :key="x.m" :class="['orb', 'xs', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view></view>
              <text class="sm rm-dt">{{ endDone.length ? '写好了' : '还没有人写好' }}</text>
            </view>
          </block>

          <block v-else>
            <!-- 留念：一张带得走的纸。今晚，她们眼里的你 -->
            <view class="keep">
              <view class="med"><view :class="['orb', 'l', 'c' + mine.c]"><image v-if="mine.src" class="orb-i" :src="mine.src" mode="aspectFill" /><text v-else>{{ mine.ini }}</text></view></view>
              <view class="kme">{{ mine.n }}</view>
              <view class="klab">今晚，{{ ta }}们眼里的你</view>
              <view v-if="keepRows.length" :class="['kw', keepLong && 'sm3']">
                <view v-for="(r, i) in keepRows" :key="i" class="kwl"><block v-for="(x, j) in r" :key="x"><view v-if="j" class="kdot" /><text>{{ x }}</text></block></view>
              </view>
              <view v-for="g in notes" :key="g.key" class="kf">
                <view class="krule" />
                <view class="kn">
                  <view class="kt"><view v-for="(l, i) in g.lines" :key="i" class="kl" :style="l.st">{{ l.t }}</view></view>
                  <view class="ks"><view :class="['orb', 'xs', 'c' + g.c]"><image v-if="g.src" class="orb-i" :src="g.src" mode="aspectFill" /><text v-else>{{ g.ini }}</text></view><text>{{ g.by }}</text></view>
                  <view v-if="g.eye" class="ke">今晚一直在悄悄留意你</view>
                </view>
              </view>
              <view v-if="!notes.length" class="kf"><view class="krule" /><view class="kn kt">写给你的话还在路上。</view></view>
              <view class="kf">
                <view class="krule" />
                <view class="sig">Afterglow</view>
                <view class="kd">{{ keepTitle }}</view>
                <view class="kd"><text class="num">{{ keepWhen }}</text>{{ keepWho }}</view>
                <view class="wm">WRMTHS</view>
              </view>
            </view>
            <!-- 今晚的卡（0.32）：抽到的每一张，我写的、选的跟在下面（记在这台手机上，见 store/journal.js） -->
            <view v-if="keepCards.length" class="sec">
              <view class="lab">Tonight's Cards<text class="z">· 今晚的卡 · {{ keepCards.length }} 张</text></view>
              <view v-for="c in keepCardsShown" :key="c.key" class="slip rm-kc">
                <view class="sm rm-kca">{{ c.act }}</view>
                <view class="t">{{ c.q }}</view>
                <view v-if="c.mine" class="ft">{{ c.mine }}</view>
              </view>
              <view v-if="keepCards.length > KEEP_SHOW" class="acts"><text class="lnk" @click="keepAll = !keepAll">{{ keepAll ? '收起来' : '看全部 ' + keepCards.length + ' 张' }}</text></view>
            </view>
            <view class="acts rm-shot"><text class="lnk" @click="saveImg">{{ saving ? '正在存…' : '把这张留念存成图片' }}</text></view>
            <view class="sm ctr">存进相册，可以发给朋友、发朋友圈</view>
            <canvas type="2d" id="kpc" class="rm-kpc" />

            <!-- 想来下一局（0.32）：主理人同意以后，在「组局」那一页看得到她的二维码 -->
            <view v-if="!v.host" class="sec">
              <view class="lab">Next Time<text class="z">· 想来下一局</text></view>
              <block v-if="wish">
                <view class="p rm-wp">{{ wish.st === 'ok' ? hostName + ' 同意了，去看' + ta + '的二维码，加上以后' + ta + '会拉你进群。' : '已经告诉 ' + hostName + ' 了。' + ta + '同意以后，你会在「组局」那一页看到' + ta + '的二维码。' }}</view>
                <view class="acts"><text class="lnk" @click="toHost">{{ wish.st === 'ok' ? '去看二维码' : '去看看' }}</text></view>
              </block>
              <block v-else>
                <view class="p rm-wp">喜欢今晚？告诉 {{ hostName }}，{{ ta }}下次组局会想到你。不用留微信号：{{ ta }}同意以后，你扫{{ ta }}的二维码加{{ ta }}，{{ ta }}再拉你进群。</view>
                <textarea class="ta short" :value="wishText" maxlength="120" :auto-height="true" placeholder="想对组局的人说一句（可以不写）" placeholder-class="ph" @input="(e) => (wishText = String((e && e.detail && e.detail.value) || ''))" />
                <view :class="['btn', 'sm2', 'rm-wb', (wishBusy || wishLong) && 'off']" hover-class="btn-h" @click="sendWish">想来下一局</view>
                <view v-if="wishLong" class="sm ctr rm-warn">写得有点长了，删短一点</view>
              </block>
            </view>

            <!-- 想加谁：两个人都点了，才互相看得到 -->
            <view class="sec">
              <view class="lab">Stay in Touch<text class="z">· 想加谁的微信</text></view>
              <view class="p rm-wp">点一下{{ ta }}。只有{{ ta }}也点了你，你们才会互相看到；没有互相点的，谁也不会知道。</view>
              <view class="rows">
                <view v-for="x in others" :key="x.m" class="row">
                  <view :class="['orb', 'c' + x.c]"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
                  <view class="a">{{ x.n }}<text v-if="x.both" class="tag">互相想加</text></view>
                  <view :class="['pill', x.want && 'on']" @click="want(x)">{{ x.want ? '想加' + ta + ' ✓' : '想加' + ta }}</view>
                </view>
              </view>
            </view>
            <view v-for="x in both" :key="x.m" class="sec ctr in">
              <view class="lab">Mutual<text class="z">· 你和 {{ x.n }} 都想加对方</text></view>
              <image v-if="x.qrSrc" class="qr" :src="x.qrSrc" mode="aspectFit" :show-menu-by-longpress="true" />
              <view class="p rm-wp">{{ x.qrSrc ? '长按二维码，打开' + ta + '的名片加好友。' : ta + '还没放微信二维码，当面扫一下吧。' }}</view>
            </view>
            <view class="sec">
              <view class="lab">My QR<text class="z">· 我的微信二维码</text></view>
              <view class="p rm-wp">只给互相都想加的人看。在微信「我」那一页点开自己的二维码，存成图片，放在这里。</view>
              <image v-if="myQrPic" class="qr" :src="myQrPic" mode="aspectFit" />
              <view class="acts"><text class="lnk" @click="pickQr">{{ uploading ? '正在放上去…' : myQrPic ? '换一张' : '放上我的二维码' }}</text><text v-if="myQrPic" class="lnk" @click="removeQr">拿掉</text></view>
            </view>
          </block>
        </block>
        <view class="sp" />
      </view>

      <!-- 最下面：一个按钮（现在该我做的那一步），或者一句「等谁」 -->
      <view class="foot">
        <view v-if="mainBtn" :class="['btn', (mainBtn.off || busy) && 'off']" hover-class="btn-h" @click="mainTap">{{ mainBtn.t }}<block v-if="mainBtn.u"><view class="dot" /><text class="u">{{ mainBtn.u }}</text></block><block v-if="mainBtn.z"><view class="dot" /><text>{{ mainBtn.z }}</text></block></view>
        <view v-else-if="waitText" class="wait">{{ waitText }}</view>
        <view class="acts"><text v-for="x in links" :key="x.act" class="lnk" @click="linkTap(x.act)">{{ x.t }}</text></view>
      </view>
    </block>

    <!-- ═════ 从底下升上来的纸 ═════ -->
    <block v-if="sheet && v">
      <view class="mask" @click="sheet = ''" />
      <view class="sheet">
        <view class="grab" />
        <!-- 给你的小纸条：今晚悄悄留意谁 -->
        <block v-if="sheet === 'eye' && eye">
          <view class="lab ctr">Quietly<text class="z">· 悄悄留意</text></view>
          <view class="turn">
            <view :class="['orb', 'l', 'c' + eye.c]"><image v-if="eye.src" class="orb-i" :src="eye.src" mode="aspectFill" /><text v-else>{{ eye.ini }}</text></view>
            <text class="n">{{ eye.n }}</text>
          </view>
          <view class="p ctr"><view>今晚，请你悄悄留意{{ ta }}：</view><view>{{ ta }}说的哪句话、哪个瞬间，让你记住了。</view><view>先别告诉{{ ta }}。收尾的时候，你会写给{{ ta }}。</view></view>
          <view class="btn rm-sb" hover-class="btn-h" @click="sheet = ''">记住了</view>
        </block>
        <!-- 这一句是谁写的 -->
        <block v-else-if="sheet === 'guess' && guessing">
          <view class="lab ctr">Who Wrote This<text class="z">· 这一句是谁写的</text></view>
          <view class="rm-gq">{{ guessing.t }}</view>
          <view class="rm-vote rm-gv">
            <view v-for="p in guessing.opts" :key="p.m" class="rm-vi" @click="guess(guessing, p)">
              <view :class="['orb', 'm', 'c' + p.c, p.sel && 'on']"><image v-if="p.src" class="orb-i" :src="p.src" mode="aspectFill" /><text v-else>{{ p.ini }}</text></view>
              <text class="sn2">{{ p.n }}</text>
            </view>
          </view>
        </block>
        <!-- 暗号 -->
        <block v-else-if="sheet === 'invite'">
          <view class="lab ctr">Password<text class="z">· 暗号</text></view>
          <view class="code ctr rm-icode">{{ codeShow }}</view>
          <image v-if="v.host && codePic" class="qr" :src="codePic" mode="aspectFit" :show-menu-by-longpress="true" />
          <view class="p ctr rm-ip">{{ v.host && codePic ? '让朋友用微信扫一扫，或者打开小程序点「我有暗号」，输入这六个数字。' : '朋友打开小程序，点「我有暗号」，输入这六个数字就入席。' }}</view>
          <view class="sm ctr">{{ v.open ? '朋友要先是这个小程序的体验成员，才打得开。' : '这一局锁上了：新的人进不来。' }}</view>
        </block>
        <!-- 我的名字和颜色 -->
        <block v-else-if="sheet === 'me'">
          <view class="rm-pf rm-pf2">
            <view :class="['orb', 'xl', 'c' + ME.c]"><image v-if="myPic" class="orb-i" :src="myPic" mode="aspectFill" /><text v-else>{{ myIni }}</text></view>
          </view>
          <view class="hues"><view v-for="h in HUE_IDX" :key="h" :class="['hue', 'c' + h, h === ME.c && 'on']" @click="pickHue(h)" /></view>
          <view class="fld"><input class="inp c" type="nickname" :value="nickRaw" :maxlength="NICK_ROOM" placeholder="你的名字" placeholder-class="ph" confirm-type="done" @input="nickType" @blur="nickDone" @change="nickDone" /><view v-if="nickLong" class="sm ctr rm-warn">{{ NICK_WARN }}</view></view>
          <view class="acts rm-ava">
            <button class="raw lnk" open-type="chooseAvatar" @chooseavatar="onAvatar" @click="avatarTap">{{ uploading ? '正在放上去…' : myPic ? '换一张头像' : '也可以用微信头像' }}</button>
            <text v-if="myPic" class="lnk" @click="noAvatar">不用头像</text>
          </view>
          <view :class="['btn', 'rm-sb', (!nick || nickLong) && 'off']" hover-class="btn-h" @click="saveMine">存好了</view>
        </block>
        <!-- 请人离开 -->
        <block v-else-if="sheet === 'kick'">
          <view class="lab">Guests<text class="z">· 在座的人</text></view>
          <view class="rows">
            <view v-for="x in people" :key="x.m" class="row">
              <view :class="['orb', 'c' + x.c, !x.on && 'off']"><image v-if="x.src" class="orb-i" :src="x.src" mode="aspectFill" /><text v-else>{{ x.ini }}</text></view>
              <view class="a">{{ x.n }}<text v-if="x.hk === 1" class="tag">组局</text><text v-else-if="x.hk === 2" class="tag">合办</text></view>
              <view v-if="!x.me && x.hk !== 1" :class="['pill', 'rm-co', x.hk === 2 && 'on']" @click="coHost(x)">{{ x.hk === 2 ? '合办 ✓' : '设为合办' }}</view>
              <view v-if="!x.me && !x.h" class="pill" @click="kick(x)">请出</view>
              <view v-else-if="x.me" class="pill flat">我</view>
            </view>
          </view>
        </block>
        <!-- 更多 -->
        <block v-else>
          <view class="it" @click="openSheet('invite')"><text>暗号</text><text class="r num">{{ codeShow }}</text></view>
          <view v-if="eye && v.ph === 'play'" class="it" @click="openSheet('eye')"><text>给我的小纸条</text><text class="r">今晚悄悄留意谁</text></view>
          <view class="it" @click="openMe"><text>我的名字和颜色</text><text class="r">{{ mine.n }}</text></view>
          <block v-if="v.host">
            <block v-if="v.ph !== 'lobby'">
              <view v-for="(a, i) in ACTS" :key="a.key" class="it" @click="menuAct(i)"><text>{{ a.no }}　{{ a.name }}</text><text class="r">{{ v.ph === 'play' && i === v.rd ? '现在在这一幕' : '换到这一幕' }}</text></view>
              <view v-if="v.ph === 'play'" class="it" @click="menuDo('end')"><text>{{ FINALE.no }}　{{ FINALE.name }}</text><text class="r">去收尾：写给{{ ta }}</text></view>
              <view v-if="v.ph === 'play'" class="it" @click="menuDo('again')"><text>这一幕从头再来</text><text class="r">翻过的卡重新洗进去</text></view>
            </block>
            <view class="it" @click="menuDo('lock')"><text>{{ v.open ? '锁上这一局' : '打开这一局' }}</text><text class="r">{{ v.open ? '新的人进不来' : '让新的人入席' }}</text></view>
            <view class="it" @click="openSheet('kick')"><text>在座的人</text><text class="r">{{ people.length }} 位</text></view>
          </block>
          <view class="it" @click="menuDo('leave')"><text>离开这一局</text><text class="r">用暗号还能回来</text></view>
        </block>
      </view>
    </block>
  </view>
</template>

<script setup>
// 一局（0.30 重做）：门厅（一张圆桌）→ 三幕（同一张卡同时出现在每个人手机上）→ 余温（写给她、留念、想加她）。
// ?new=1 开一局；?r=编号、?c=暗号、扫小程序码进来的 scene=c%3D暗号，都是入席。规矩在云上（cloudfunctions/wm/room.js）。
// 最下面永远只有一个实心按钮：现在该「我」做的那一步；没有该我做的，就是一句「等谁」。
import { ref, computed, reactive, watch, getCurrentInstance } from 'vue'
import { onLoad, onShow, onHide, onUnload, onShareAppMessage } from '@dcloudio/uni-app'
import { ACTS, FINALE, PAINTER, KINDS, WORDS, WORDS_MAX, HUES, PALETTE, cardOf, kOf, cardText, cardTextEn, kindEn, poles, wordOf } from '../../store/deck'
import { R, ME, roomOn, pic, cleanNick, setNick, setHue, setAvatar, dropAvatar, setQr, dropQr, follow, stop, enter, openRoom, peekRoom, joinRoom, saveMeInRoom, go, drawNext, roundLeft, cardsLeft, actDone, roomCodeImg, memOf, nameOf, inRoom, nextOf, units, roomy, tooLong, NICK_LEN, TITLE_LEN, ANS_LEN, GIFT_LEN, TRUTH_LEN, GUESS_MIN } from '../../store/room'
import { markSeen } from '../../store/seen'
import { markIn } from '../../store/invite'
import { noteRoom, gameByKey, mineText } from '../../store/journal'
import { wishNew, hostMe } from '../../store/host'
import { saveKeep } from '../../store/keepimg'
import { navBox, picVars, setTheme, haptic, keepAwake, ini, dateLine, codeText, clock, warm, goBack } from '../../store/ui'
import { cardLines, enLines, noteLines, proseLines } from '../../store/type'

const cloud = roomOn()
const nav = navBox()
const HUE_IDX = HUES.map((x, i) => i)
const THREE = [0, 1, 2]
const TR_PH = ['第一件事', '第二件事', '第三件事']
const DUET_SEC = 180
// 输入框自己的上限放得很宽（见 store/room.js）；真正的上限按宽度算，超了在下面提醒一句
const NICK_ROOM = roomy(NICK_LEN), TITLE_ROOM = roomy(TITLE_LEN), TRUTH_ROOM = roomy(TRUTH_LEN), GIFT_ROOM = roomy(GIFT_LEN)
const NICK_WARN = '名字短一点：最多 ' + NICK_LEN + ' 个字（英文 ' + NICK_LEN * 2 + ' 个字母）'
const TITLE_WARN = tooLong(TITLE_LEN), TRUTH_WARN = '每一件' + tooLong(TRUTH_LEN), GIFT_WARN = tooLong(GIFT_LEN)
const SPACING = 24 // 键盘弹起来时，输入框下面留出这么多
const creating = ref(false), busy = ref(false), uploading = ref(false)
// 名字：输入框里是她正在打的原样（打字的时候不去动它：以前每打一个字就去掉空格、截到 12 个字符，名字中间打不了空格，拼音也会被截断）；
// 用的时候才收拾干净
const nickRaw = ref(ME.n), title = ref(''), she = ref(true)
const nick = computed(() => cleanNick(nickRaw.value))
const nickLong = computed(() => units(String(nickRaw.value || '').replace(/\s+/g, ' ').trim()) > NICK_LEN)
const titleLong = computed(() => units(String(title.value || '').replace(/\s+/g, ' ').trim()) > TITLE_LEN)
const foc = ref('') // 点了哪个输入框外面那一层（'w' 写一句、'g' 收尾写给她）：让里面的输入框拿到光标
const sheet = ref('') // '' / menu / eye / invite / me / kick / guess
const guessI = ref('') // 正在猜的是哪一句
const draft = ref(''), editing = ref(false)
const tr = reactive({ s: ['', '', ''], w: -1 })
const giftDraft = reactive({}), giftWords = reactive({}), giftEdit = reactive({})
const codePic = ref(''), eyeSeen = ref(false), lightA = ref(true)
const now = ref(Date.now()), duetAt = ref(0)
const today = dateLine()
let shown = false // 页面正显示着（藏起来以后不再跟着这一局问）
let ticker = null

// 扫小程序码进来：scene 是没解码的 c=123456
function parseScene(s) {
  let t = String(s || '')
  try { t = decodeURIComponent(t) } catch (e) {}
  const m = /(?:^|&)c=(\d{6})/.exec(t)
  return m ? m[1] : ''
}
onLoad((q) => {
  q = q || {}
  warm()
  // #ifdef MP-WEIXIN
  uni.hideShareMenu({})
  // #endif
  if (!cloud) return
  const code = /^\d{6}$/.test(String(q.c || '')) ? String(q.c) : parseScene(q.scene)
  if (q.new === '1') { enter(''); creating.value = true; return }
  if (/^r[0-9a-z]{8,20}$/.test(String(q.r || ''))) { enter(q.r); peekRoom({ id: q.r }) }
  // 用暗号找到了：接着跟（门口看到的人数、锁没锁会变）
  else if (code) { enter(''); peekRoom({ code }).then(() => { if (shown && R.id && !R.gone && !R.kicked) follow(R.id) }) }
  else { enter(''); R.gone = true }
})
onShow(() => { shown = true; setTheme(theme.value, true); keepAwake(true); if (cloud && R.id && !creating.value) follow(R.id) })
onHide(() => { shown = false; stop(); keepAwake(false) })
onUnload(() => { shown = false; stop(); keepAwake(false); clearInterval(ticker); ticker = null; clearTimeout(draftTimer) })

// ----- 谁在 -----
const v = computed(() => R.v)
const ta = computed(() => (v.value && !v.value.she ? 'TA' : '她'))
const P = (x) => ({ m: x.m, n: x.n || '朋友', ini: ini(x.n), c: x.c || 0, src: pic(x.av), on: !!x.on, h: !!x.h, hk: x.h || 0, me: !!v.value && x.m === v.value.me })
const NOBODY = { m: '', n: '', ini: '·', c: 0, src: '', on: false, h: false, me: false }
const pOf = (m) => { const x = memOf(v.value, m); return x ? P(x) : NOBODY }
const people = computed(() => inRoom(v.value).map(P))
const mine = computed(() => (v.value ? pOf(v.value.me) : NOBODY))
const onCount = computed(() => people.value.filter((x) => x.on).length)
const hostName = computed(() => { const h = v.value ? v.value.mem.find((x) => x.h === 1) || v.value.mem.find((x) => x.h) : null; return (h && h.n) || '组局的人' })
const hostPic = computed(() => (R.peek ? pic(R.peek.hostAv) : ''))
const hostIni = computed(() => ini(R.peek && R.peek.hostN))
const myPic = computed(() => pic(ME.av))
const myIni = computed(() => ini(nick.value))
const myQrPic = computed(() => pic(ME.qr))
const codeShow = computed(() => codeText(v.value && v.value.code))
// 圆桌上的座位：按入席的先后，从正上方顺时针排
const seats = computed(() => {
  const list = people.value, n = list.length
  const size = n > 12 ? 's' : n > 8 ? '' : 'm'
  return list.map((x, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, n)
    return { ...x, size, pos: 'left:' + Math.round(270 + 270 * Math.cos(a)) + 'rpx;top:' + Math.round(270 + 270 * Math.sin(a)) + 'rpx' }
  })
})
const seatsTight = computed(() => people.value.length > 8)

// ----- 这一幕、这张卡 -----
const act = computed(() => ACTS[(v.value && v.value.rd) || 0] || ACTS[0])
const nextAct = computed(() => (v.value ? ACTS[(v.value.rd || 0) + 1] || null : null))
const theme = computed(() => {
  const x = v.value
  if (!x || x.out || x.ph === 'lobby') return 'night'
  return x.ph === 'end' ? FINALE.theme : act.value.theme
})
watch(theme, (t) => { lightA.value = !lightA.value; setTheme(t) })
const card = computed(() => (v.value && v.value.ph === 'play' && v.value.card) || null)
// 这张卡是哪一种：按编号在这副牌里找（云上记的是发过去的名字：问问她是 me，调色盘是 line）
const kk = computed(() => (card.value ? kOf(card.value) : 'me'))
const kind = computed(() => KINDS[kk.value] || KINDS.me)
const isHue = computed(() => kk.value === 'hue')
const speaker = computed(() => (v.value ? pOf(card.value ? card.value.a : v.value.a) : NOBODY))
const canDraw = computed(() => !!v.value && (!!v.value.host || v.value.a === v.value.me))
// left = 这一幕还接着抽（还有卡，十张也没到头）；anyLeft = 还有没抽过的卡（十张到头以后可以「再来十张」）；over = 十张到头了
const left = computed(() => roundLeft(v.value))
const anyLeft = computed(() => cardsLeft(v.value))
const over = computed(() => actDone(v.value))
const sayO = computed(() => ({ b: card.value && card.value.b ? nameOf(v.value, card.value.b) : '', a: speaker.value.me ? '你' : speaker.value.n, she: !!(v.value && v.value.she) }))
const say = (s) => cardText(s, sayO.value)
const plates = computed(() => [{ ...act.value, key: 'p' + act.value.key }])
const faces = computed(() => {
  const c = card.value
  if (!c) return []
  const x = v.value, d = cardOf(c) || c, solo = c.mode === 'say' || c.mode === 'truths'
  // 回答翻开以后（两真一愿是写好以后），卡收小一点：下面是大家的回答，卡上只留那句话
  const mini = (c.mode === 'truths' && !!x.tr && x.tr.st !== 'write') || ((c.mode === 'wall' || c.mode === 'write') && !!x.w && x.w.st !== 'write') || (c.mode === 'vote' && !!x.p && x.p.st === 'show')
  const t = cardLines(c.id, d.q || c.q, { ...sayO.value, small: mini })
  // 卡上的小字：轮到谁说的卡是「说完以后」；大家一起的卡是怎么玩（两两的不写：卡下面那一块就是）
  const hint = c.mode === 'say' ? kind.value.hint : c.mode === 'duet' ? '' : kind.value.how
  return [{ key: 'c' + x.n, lines: t.lines, long: t.long, en: mini ? [] : enLines(cardTextEn(d.e || '', sayO.value)), kname: say(kind.value.name), ken: kindEn(kk.value, !!x.she), hint: hint && !mini ? noteLines(say(hint)) : [], two: !solo, solo, tall: c.mode === 'say', mini }]
})
// 揭晓以后卡下面的那句话。两两在交心那一幕：回到桌上不复述
const after = computed(() => say((act.value.key === 'f' && kind.value.afterDeep) || kind.value.after || ''))
// 压在卡沿上的那一排：在座的人。这张卡要大家各做一步的时候，做完的人亮起来
const doneIds = computed(() => {
  const c = card.value, x = v.value
  if (!c || !x) return null
  if (c.mode === 'metoo') return x.me2 || []
  if (x.w && x.w.st === 'write') return x.w.done || []
  if (x.w && x.w.st === 'guess') return x.w.gdone || []
  if (x.p && x.p.st === 'pick') return x.p.done || []
  return null
})
const table = computed(() => { const d = doneIds.value; return people.value.map((x) => ({ ...x, lit: d ? d.includes(x.m) : x.on })) })
// 一串珠子，不叠着：一桌最多十六个人，人越多珠子越小、挨得越近，一排总放得下（580rpx 以内）。太小的珠子上不写字
const bead = computed(() => {
  const n = Math.max(1, table.value.length), gap = n > 10 ? 4 : n > 8 ? 6 : 10
  const d = Math.min(n > 4 ? 72 : 84, Math.floor((580 - (n - 1) * gap) / n))
  return { ini: d >= 42, st: 'width:' + d + 'rpx;height:' + d + 'rpx;font-size:' + Math.round(d * 0.42) + 'rpx;margin:0 ' + gap / 2 + 'rpx' }
})
// 给我的小纸条：今晚悄悄留意谁
const eye = computed(() => (v.value && v.value.eye ? pOf(v.value.eye) : null))

// ----- 有同感 / 我也是 -----
const SAY_CUE = { me: '这张不用写，开口说给大家听。', guess: '这张不用写，先听大家猜，再揭晓。', all: '这张不用写，你来带着大家做。', dare: '这张不用写，做给大家看。', heart: '这张不用写，慢慢说给大家听。', gift: '这张不用写，听大家说就好。', ask: '这张不用写，你先答，再听大家的。' }
const iAlso = computed(() => !!v.value && (v.value.me2 || []).includes(v.value.me))
const alsoList = computed(() => (v.value ? (v.value.me2 || []).map(pOf).filter((x) => x.m) : []))
const echoList = computed(() => alsoList.value.filter((x) => !x.me))
// 一排最多八粒；三个人以内写名字，再多只写人数（一桌十个人，名字排不下）
const echoShow = computed(() => echoList.value.slice(0, 8))
const echoText = computed(() => {
  const L = echoList.value, k = L.length, names = L.map((x) => x.n).join('、')
  // 轮到我说：这一类卡没有输入框，写明白是开口说的
  if (speaker.value.me) return !k ? say(SAY_CUE[kk.value] || SAY_CUE.me) : k > 3 ? k + ' 个人有同感' : names + ' 有同感'
  if (iAlso.value) return !k ? '你有同感' : k > 2 ? '你和另外 ' + k + ' 个人有同感' : '你和 ' + names + ' 有同感'
  return !k ? '听着有同感？点一下' : k > 3 ? k + ' 个人有同感' : names + ' 有同感'
})

// ----- 写一句：匿名写、一个词、地图、只有我、约定 -----
const w = computed(() => (card.value && v.value.w) || null)
const wallShort = computed(() => (kind.value.max || ANS_LEN) <= 16)
const wallMax = computed(() => (card.value && card.value.mode === 'wall' ? kind.value.max || 40 : ANS_LEN))
const wallRoom = computed(() => roomy(wallMax.value))
const wallPh = computed(() => (card.value && card.value.mode === 'wall' ? kind.value.ph || '点这里写一句' : '点这里写一句，不显示名字'))
const draftLong = computed(() => units(draft.value.trim()) > wallMax.value)
const draftWarn = computed(() => tooLong(wallMax.value))
const plusWord = computed(() => kind.value.plus || '想听')
const needWrite = computed(() => !!w.value && w.value.st === 'write' && (!w.value.mine || editing.value))
// 已经有人写好 / 选好 / 在猜了：组局的人（或拿着卡的人）可以不等
const someDone = computed(() => (!!w.value && ((w.value.st === 'write' && w.value.done.length > 0) || w.value.st === 'guess')) || (!!pk.value && pk.value.st === 'pick' && pk.value.done.length > 0) || (!!trv.value && trv.value.st === 'pick'))
const draftOk = computed(() => !!draft.value.trim() && !draftLong.value && (!w.value || draft.value.trim() !== w.value.mine))
const doneList = computed(() => (w.value ? w.value.done.map(pOf).filter((x) => x.m) : []))
const wallRows = computed(() => {
  if (!w.value || !w.value.list || card.value.mode !== 'wall') return []
  return w.value.list.map((a) => ({ key: a.i, i: a.i, t: a.t, by: pOf(a.by), mine: !!a.mine, n: (a.rx || []).length, on: (a.rx || []).includes(v.value.me) }))
})
const answers = computed(() => {
  if (!w.value || !w.value.list || card.value.mode !== 'write') return []
  const my = w.value.my || {}
  const opts = people.value.filter((x) => !x.me)
  return w.value.list.map((a) => ({
    key: a.i, i: a.i, t: a.t, mine: !!a.mine, right: !!a.by && my[a.i] === a.by, by: a.by ? pOf(a.by) : NOBODY,
    okN: (a.ok || []).filter((m) => m !== v.value.me).map((m) => nameOf(v.value, m)).join('、'),
    pick: my[a.i] && !a.mine ? pOf(my[a.i]) : null,
    opts: opts.map((p) => ({ ...p, sel: my[a.i] === p.m })),
  }))
})
// 猜是谁写的：人少每句都猜；人多挑三句最有把握的（云上也是猜够三句就算猜好了）
const guessNeed = computed(() => Math.min(GUESS_MIN, answers.value.filter((a) => !a.mine).length))
const guessGot = computed(() => answers.value.filter((a) => a.pick).length)
const guessHow = computed(() => {
  const all = answers.value.filter((a) => !a.mine).length, need = guessNeed.value, got = guessGot.value
  if (got >= need && need > 0) return all > need ? '猜好了。还想猜的，可以接着猜。' : '猜好了。揭晓以前还可以改。'
  if (all > need) return got ? '再猜 ' + (need - got) + ' 句。挑你最有把握的。' : '挑三句你最有把握的，猜猜是谁写的。'
  return '每一句，你猜是谁写的？'
})
const guessing = computed(() => (sheet.value === 'guess' && w.value && w.value.st === 'guess' ? answers.value.find((a) => a.i === guessI.value && !a.mine) || null : null))

// ----- 选一个位置 / 选一位 -----
const pk = computed(() => (card.value && v.value.p) || null)
const pole = computed(() => poles(card.value))
const stops = computed(() => [1, 2, 3, 4, 5].map((i) => {
  const pos = pk.value && pk.value.pos
  const all = pos ? Object.keys(pos).filter((m) => pos[m] === i).map(pOf).filter((x) => x.m) : []
  return { i, key: 's' + i, left: (i - 1) * 25, on: !!pk.value && pk.value.mine === i, who: all.slice(0, 5), more: Math.max(0, all.length - 5), zh: PALETTE[i - 1].zh }
}))
const palH = computed(() => (pk.value && pk.value.st === 'show' ? 170 + Math.max(1, ...stops.value.map((s) => s.who.length + (s.more ? 1 : 0))) * 60 : 150))
const specH = computed(() => (pk.value && pk.value.st === 'show' ? 130 + Math.max(1, ...stops.value.map((s) => s.who.length + (s.more ? 1 : 0))) * 60 : 170))
const voteOpts = computed(() => people.value.filter((x) => !x.me).map((x) => ({ ...x, sel: !!pk.value && pk.value.mine === x.m })))
const tally = computed(() => {
  const pos = pk.value && pk.value.pos
  if (!pos) return []
  const by = {}
  Object.keys(pos).forEach((m) => { const f = pOf(m); if (f.m) (by[pos[m]] = by[pos[m]] || []).push(f) })
  return Object.keys(by).map((m) => ({ ...pOf(m), key: m, from: by[m] })).filter((x) => x.m).sort((a, b) => b.from.length - a.from.length)
})

// ----- 两真一愿 -----
const trv = computed(() => (card.value && v.value.tr) || null)
const trLong = computed(() => tr.s.some((x) => units(String(x || '').trim()) > TRUTH_LEN))
const trOk = computed(() => { const s = tr.s.map((x) => x.trim()); return s.every(Boolean) && new Set(s).size === 3 && tr.w >= 0 && !trLong.value })
const trWhy = computed(() => { const s = tr.s.map((x) => x.trim()); return trLong.value ? TRUTH_WARN : !s.every(Boolean) ? '三件事都要写' : new Set(s).size < 3 ? '三件事不能一样' : '再点一下：哪一件是愿望' })
const trList = computed(() => {
  const t = trv.value
  if (!t || !t.s) return []
  return t.s.map((s, i) => ({ i, key: 't' + i, t: s, wish: t.w === i, sel: t.mine === i, who: t.pos ? Object.keys(t.pos).filter((m) => t.pos[m] === i).map(pOf).filter((x) => x.m) : [] }))
})
const trHow = computed(() => {
  const t = trv.value
  if (!t) return ''
  if (t.st === 'show') { const ok = trList.value.filter((x) => x.wish)[0]; const names = ok ? ok.who.map((x) => (x.me ? '你' : x.n)).join('、') : ''; return names ? names + ' 猜中了。' : '这一次没有人猜中。' }
  if (speaker.value.me) return '大家在猜哪一件是你的愿望。猜好了 ' + t.done.length + ' 位。'
  return t.mine === undefined ? '点一件：你猜哪件是' + ta.value + '的愿望？' : '猜好了。揭晓以前还可以改。'
})

// ----- 两两 -----
const duet = computed(() => {
  const c = card.value
  if (!c || c.mode !== 'duet') return null
  const groups = (c.pairs || []).map((g, i) => ({ key: 'g' + i, has: g.includes(v.value.me), list: g.map(pOf).filter((x) => x.m) }))
  const my = groups.find((g) => g.has)
  const partners = my ? my.list.filter((x) => !x.me) : []
  return { any: groups.length > 0, mine: partners, names: partners.map((x) => x.n).join('、'), others: groups.filter((g) => !g.has) }
})
const duetLeft = computed(() => Math.max(0, DUET_SEC - (now.value - duetAt.value) / 1000))
const duetClock = computed(() => clock(duetLeft.value))
const duetOver = computed(() => duetLeft.value <= 0)
// 换了一张卡：写了一半的收起来；是「两两」就从现在开始数三分钟；轮到我了轻轻震一下
watch(() => !!(w.value && w.value.st === 'guess'), (on) => { if (!on && sheet.value === 'guess') sheet.value = '' })
watch(() => (v.value && v.value.card ? v.value.card.id : ''), (id) => { if (id) markSeen(id) }, { immediate: true })
// 进过一局 = 被邀请过（首页从此什么都看得到，src/store/invite.js）
watch(() => !!(v.value && !v.value.out), (yes) => { if (yes) markIn() }, { immediate: true })
watch(() => (v.value ? v.value.id + ':' + v.value.n : ''), () => {
  draft.value = ''; editing.value = false; foc.value = ''
  tr.s = ['', '', '']; tr.w = -1
  clearInterval(ticker); ticker = null
  const c = card.value
  if (c && c.mode === 'duet') {
    duetAt.value = Date.now(); now.value = Date.now()
    ticker = setInterval(() => { now.value = Date.now(); if (duetLeft.value <= 0) { clearInterval(ticker); ticker = null; haptic('medium') } }, 1000)
  }
  if (c && v.value && c.a === v.value.me && (c.mode === 'say' || c.mode === 'truths') && restored) haptic('medium')
  // 刚回到这一局（切出去、小程序被收掉了又点回来）：把写到一半的字拿回来
  if (v.value && !restored) { restored = true; restoreDraft() }
})
// 这一局每变一次，记进「我的记录」（只记在这台手机上，见 store/journal.js）
watch(v, (x) => noteRoom(x), { immediate: true })

// ----- 写到一半的字：存在手机上。切出去再回来、小程序被微信收掉了再打开，都还在 -----
const DKEY = 'wrmths-draft'
let restored = false, draftTimer = null
function keepDraft() {
  clearTimeout(draftTimer)
  draftTimer = setTimeout(() => {
    const x = v.value
    if (!x || !x.id || !restored) return
    const g = {}, gw = {}
    Object.keys(giftDraft).forEach((m) => { if (giftDraft[m]) g[m] = String(giftDraft[m]).slice(0, 800) })
    Object.keys(giftWords).forEach((m) => { if ((giftWords[m] || []).length) gw[m] = giftWords[m] })
    const o = { id: x.id, n: x.n, w: String(draft.value || '').slice(0, 800), tr: { s: tr.s.map((t) => String(t || '').slice(0, 400)), w: tr.w }, g, gw, at: Date.now() }
    const empty = !o.w && !o.tr.s.some(Boolean) && !Object.keys(g).length && !Object.keys(gw).length
    try { if (empty) uni.removeStorageSync(DKEY); else uni.setStorageSync(DKEY, JSON.stringify(o)) } catch (e) {}
  }, 300)
}
function restoreDraft() {
  const x = v.value
  let o = null
  try { const raw = uni.getStorageSync(DKEY); o = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null } catch (e) {}
  if (!x || !o || typeof o !== 'object' || o.id !== x.id || Date.now() - (Number(o.at) || 0) > 12 * 3600 * 1000) return
  // 卡上写了一半的：还是同一张卡才拿回来
  if (o.n === x.n) {
    if (o.w && !(x.w && x.w.mine)) draft.value = String(o.w)
    if (o.tr && Array.isArray(o.tr.s) && o.tr.s.some(Boolean)) { tr.s = THREE.map((i) => String(o.tr.s[i] || '')); tr.w = Number.isInteger(o.tr.w) && o.tr.w >= 0 && o.tr.w < 3 ? o.tr.w : -1 }
  }
  // 收尾写给她的：一位一位记着
  if (o.g && typeof o.g === 'object') Object.keys(o.g).forEach((m) => { if (!giftDraft[m]) giftDraft[m] = String(o.g[m] || '') })
  if (o.gw && typeof o.gw === 'object') Object.keys(o.gw).forEach((m) => { if (!giftWords[m] && Array.isArray(o.gw[m])) giftWords[m] = o.gw[m].filter((id) => typeof id === 'string').slice(0, WORDS_MAX) })
}
watch(() => tr.w, keepDraft)
// 一开始就把小纸条递到每个人面前（只自己打开一次）
watch(() => !!(v.value && v.value.ph === 'play' && v.value.eye && !v.value.card && v.value.n === 0), (on) => { if (on && !eyeSeen.value && !sheet.value) sheet.value = 'eye' })
watch(sheet, (s) => { if (s === 'eye') eyeSeen.value = true })

// ----- 余温 -----
const end = computed(() => (v.value && v.value.end) || null)
const toList = computed(() => (end.value ? end.value.to : []).map(pOf).filter((x) => x.m).map((x) => {
  const text = (end.value.mine || {})[x.m] || '', words = (end.value.words || {})[x.m] || []
  return { ...x, key: x.m, text, words, wordsT: words.map(wordOf).filter(Boolean).join('、'), eye: v.value.eye === x.m, done: !!text }
}))
const curTo = computed(() => (end.value && end.value.st === 'write' ? toList.value.find((x) => giftEdit[x.m]) || toList.value.find((x) => !x.done) || null : null))
const giftText = computed(() => (curTo.value ? giftDraft[curTo.value.m] || '' : ''))
const giftLong = computed(() => units(giftText.value.trim()) > GIFT_LEN)
const giftOk = computed(() => !!giftText.value.trim() && !giftLong.value)
const wordList = computed(() => { const on = (curTo.value && giftWords[curTo.value.m]) || []; return WORDS.map((x) => ({ id: x.id, t: x.t, on: on.includes(x.id) })) })
const endDone = computed(() => (end.value ? end.value.done.map(pOf).filter((x) => x.m) : []))
const giftAsk = computed(() => noteLines(curTo.value && curTo.value.eye ? '今晚你一直在悄悄留意' + ta.value + '。' + ta.value + '说的哪句话、哪个瞬间，让你记住了？' : ta.value + '今晚说的哪句话、哪个瞬间，让你记住了？写具体一点。'))
const giftDone = computed(() => (toList.value.length ? ['都写好了，会一起翻开。', '翻开以前还可以改。'] : ['这一次没有分到你写。', '等大家写好，一起翻开。']))
// 留念那张纸：写给我的话（悄悄留意我的那位在最前面），一行一行断好；写的人带着自己那一粒
const notes = computed(() => ((end.value && end.value.got) || []).map((g) => { const f = pOf(g.f); return { key: g.i, lines: proseLines(g.t, 16), by: f.n || '朋友', c: f.c, src: f.src, ini: f.ini, eye: !!g.eye } }))
// 收到的词：送得多的在前（一样多的按收到的先后），一行最多两个；只有三个短的才放一行
const keepList = computed(() => {
  const cnt = new Map()
  ;((end.value && end.value.got) || []).forEach((g) => (g.w || []).forEach((id) => cnt.set(id, (cnt.get(id) || 0) + 1)))
  return [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => wordOf(x[0])).filter(Boolean)
})
const keepRows = computed(() => {
  const L = keepList.value
  if (L.length <= 2 || (L.length === 3 && L.join('').length <= 6)) return L.length ? [L] : []
  return [L.slice(0, 2), L.slice(2)]
})
const keepLong = computed(() => keepRows.value.some((r) => r.join('').length + (r.length - 1) * 1.1 > 8.6))
const keepTitle = computed(() => (v.value ? v.value.t || hostName.value + ' 的局' : ''))
// ----- 留念卡上的「今晚」（0.32）：开局的日子和时间、谁组的局、几个人、抽到的卡和我的回答 -----
const CONSENT = '这一局的问题和大家写的话会匿名留给 WRMTHS，用来设计更好的局。'
const game = computed(() => (v.value ? gameByKey('r' + v.value.id) : null))
const startAt = computed(() => (v.value && v.value.t1) || (game.value && game.value.at) || Date.now())
const keepWhen = computed(() => { const d = new Date(startAt.value); return dateLine(d) + '  ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') })
const keepPeople = computed(() => (v.value ? v.value.mem.filter((x) => !(x.out && !x.n)).length : 0))
const keepWho = computed(() => ' · ' + hostName.value + ' 组局 · ' + keepPeople.value + ' 个人')
const ACT_NAME = { n: ACTS[0] && ACTS[0].name, h: ACTS[1] && ACTS[1].name, f: ACTS[2] && ACTS[2].name }
const KEEP_SHOW = 6
const keepAll = ref(false)
const keepCards = computed(() => {
  const g = game.value
  if (!g) return []
  const she = !!g.she
  return g.cards.map((c, i) => {
    const m = mineText(c, she)
    return { key: c.id + i, rk: c.rk, act: ACT_NAME[c.rk] || '', q: cardText(c.q, { b: c.b || '', a: c.me ? '你' : c.a || '', she }), mine: m ? (m.lab ? m.lab + '：' : '') + m.t : '' }
  })
})
const keepCardsShown = computed(() => (keepAll.value ? keepCards.value : keepCards.value.slice(0, KEEP_SHOW)))
const saving = ref(false)
const inst = getCurrentInstance()
async function saveImg() {
  if (saving.value || !v.value) return
  saving.value = true
  haptic()
  const data = {
    me: mine.value.n, she: !!v.value.she, words: keepList.value,
    notes: ((end.value && end.value.got) || []).map((g) => ({ t: g.t, by: pOf(g.f).n || '朋友', eye: !!g.eye })),
    cards: keepCards.value.map((c) => ({ rk: c.rk, q: c.q, mine: c.mine })),
    title: keepTitle.value, when: keepWhen.value, host: hostName.value, people: keepPeople.value,
  }
  const r = await saveKeep(inst && inst.proxy, 'kpc', data)
  saving.value = false
  if (r.ok) return uni.showToast({ title: '存进相册了', icon: 'none' })
  if (r.code === 'auth') return uni.showModal({ title: '存不进相册', content: '要允许 WRMTHS 保存到相册：点右上角「···」→ 设置，打开「保存到相册」。', showCancel: false })
  uni.showToast({ title: '没存上，截屏也可以', icon: 'none' })
}
// ----- 想来下一局（0.32） -----
const wish = ref(null), wishText = ref(''), wishBusy = ref(false)
const wishLong = computed(() => units(wishText.value.trim()) > 60)
let wishFor = ''
async function loadWish() {
  if (!v.value || v.value.host || wishFor === v.value.id) return
  wishFor = v.value.id
  const r = await hostMe()
  if (r && r.ok) wish.value = (r.mine || []).find((w) => w.rid === v.value.id) || null
}
watch(() => (v.value ? v.value.ph : ''), (ph) => { if (ph === 'end') loadWish() }, { immediate: true })
async function sendWish() {
  if (wishBusy.value || wishLong.value) return
  wishBusy.value = true
  haptic()
  const r = await wishNew(v.value.id, wishText.value.trim())
  wishBusy.value = false
  if (!r || !r.ok) return toast(r)
  wish.value = { id: r.id, st: r.st }
  uni.showToast({ title: '告诉' + hostName.value + '了', icon: 'none' })
}
const toHost = () => uni.navigateTo({ url: '/pages/host/index' })
// 合办：开局的人把在座的一位设成一起主持（再点一下取消）
function coHost(x) {
  if (!v.value || !v.value.host) return
  step(() => go('co', { m: x.m, on: x.hk !== 2 }))
}
const others = computed(() => (v.value ? v.value.mem.filter((x) => x.m !== v.value.me && !(x.out && !x.n)).map((x) => ({ ...P(x), want: (v.value.want || []).includes(x.m), both: (v.value.both || []).some((b) => b.m === x.m) })) : []))
const both = computed(() => (v.value ? (v.value.both || []).map((b) => { const x = pOf(b.m); return x.m ? { ...x, qrSrc: pic(b.qr) } : null }).filter(Boolean) : []))

// ----- 最下面：该我做的那一步 -----
const mainBtn = computed(() => {
  const x = v.value
  if (!x) return null
  if (x.ph === 'lobby') return x.host ? { t: people.value.length > 1 ? '人到齐了，开始' : '开始', act: 'start', off: x.pass === 0 || x.pass === -1, why: x.pass === -1 ? '这一局没有通过' : '等总主理人点了通过才能开始' } : null
  if (x.ph === 'end') {
    if (!end.value || end.value.st !== 'write') return null
    if (curTo.value) return { t: curTo.value.done ? '改好了' : '写好了', act: 'gift', off: !giftOk.value, why: giftLong.value ? GIFT_WARN : '先写一句给' + ta.value }
    return x.host ? { t: '一起翻开', act: 'flip' } : null
  }
  const c = card.value
  const onward = () => (x.host ? (nextAct.value ? { t: '下一幕', z: nextAct.value.name, act: 'next' } : { t: '去收尾', act: 'end' }) : null)
  if (!c) return canDraw.value ? (left.value ? { t: '翻开第一张', act: 'draw' } : onward()) : null
  if (needWrite.value) return { t: w.value.mine ? '改好了' : '交上去', act: 'answer', off: !draftOk.value, why: draftLong.value ? draftWarn.value : !draft.value.trim() ? '先在上面写一句' : '和刚才写的一样' }
  const t = trv.value
  if (c.mode === 'truths' && t && t.st === 'write') return speaker.value.me ? { t: '写好了，开始猜', act: 'truths', off: !trOk.value, why: trWhy.value } : null
  if (!canDraw.value) return null
  // 0.35：大家还在写、在选、在猜的时候，最下面不放「一起翻开 / 揭晓」的大按钮。
  // Mei 真机上看到：先写好的人一点大按钮，别人就都写不了了。在线的人都好了，云上会自己翻开；
  // 真要不等，点下面的小字「不等了，翻开」，还要再确认一次
  if (w.value && (w.value.st === 'write' || (c.mode === 'write' && w.value.st === 'guess'))) return null
  if (pk.value && pk.value.st === 'pick') return null
  if (c.mode === 'truths' && t && t.st === 'pick') return null
  if (!left.value) return onward()
  if (c.mode === 'say' || c.mode === 'truths') {
    const nx = nextOf(x, c.a)
    if (nx && nx !== c.a) return nx === x.me ? { t: '下一位', z: '我', act: 'draw' } : { t: '下一位', u: nameOf(x, nx), act: 'draw' }
  }
  return { t: '下一张', act: 'draw' }
})
// 没有该我做的：等谁
const waitText = computed(() => {
  const x = v.value
  if (!x) return ''
  if (x.ph === 'lobby') return '等 ' + hostName.value + ' 开始'
  if (x.ph === 'end') return end.value && end.value.st === 'write' ? '都写好了，就一起翻开' : ''
  const c = card.value, turn = nameOf(x, x.a) || hostName.value
  const onward = '等 ' + hostName.value + (nextAct.value ? ' 换下一幕' : ' 带大家收尾')
  if (!c) return left.value ? '等 ' + turn + ' 翻开第一张' : (over.value ? '这一幕的十张翻完了，' : '这一幕的卡都翻过了，') + onward
  const t = trv.value
  if (c.mode === 'say') return speaker.value.me ? (left.value ? '说完了，点「下一位」' : '说完了，' + onward) : '听 ' + speaker.value.n + ' 说'
  if (c.mode === 'truths' && t && t.st === 'write') return ''
  if (c.mode === 'truths' && t && t.st === 'pick') return '都猜好了，就揭晓'
  if (w.value && w.value.st === 'write') return '都写好了，就一起翻开'
  if (w.value && w.value.st === 'guess') return '都猜完了，就揭晓'
  if (pk.value && pk.value.st === 'pick') return '都选好了，就揭晓'
  return left.value ? '等 ' + turn + ' 翻下一张' : '这一幕到这里，' + onward
})
// 按钮下面的小字：最多三个
const links = computed(() => {
  const x = v.value, L = []
  if (!x) return L
  const c = card.value, main = mainBtn.value
  if (x.ph === 'play' && canDraw.value && c) {
    const open = (w.value && w.value.st !== 'show') || (pk.value && pk.value.st === 'pick') || (trv.value && trv.value.st !== 'show')
    if (c.mode === 'say' && anyLeft.value) L.push({ t: '不想答，换一张', act: 'skip' })
    else if (open && someDone.value) L.push({ t: w.value && w.value.st === 'write' ? '不等了，翻开' : '不等了，揭晓', act: 'flipask' })
    else if (open && left.value) L.push({ t: '跳过这张', act: 'draw' })
  }
  // 十张翻完了：组局的人可以带大家去下一幕（最下面的按钮），也可以这一幕再来十张
  if (x.ph === 'play' && x.host && over.value && anyLeft.value && (!c || (main && (main.act === 'next' || main.act === 'end')))) L.push({ t: '再来十张', act: 'more' })
  if (x.ph === 'play' && x.host && c && !(main && (main.act === 'next' || main.act === 'end'))) L.push(nextAct.value ? { t: '下一幕 · ' + nextAct.value.name, act: 'asknext' } : { t: '去收尾', act: 'askend' })
  L.push({ t: '更多', act: 'menu' })
  return L
})

// ----- 我是谁 -----
// 打字的时候原样记下来，不动她正在打的字
const nickType = (e) => { nickRaw.value = String((e && e.detail && e.detail.value) || '') }
// 离开输入框：只把多余的空格收一收，不截短（超了有提醒、按钮先不让按；要是在这里截短，点按钮时输入框先失去光标，
// 名字就被悄悄截掉、照样入席了）。选微信昵称的时候字是从这里进来的，不走 input
const nickDone = (e) => { nickRaw.value = String(e && e.detail && e.detail.value != null ? e.detail.value : nickRaw.value).replace(/\s+/g, ' ').trim() }
const say1 = (t) => uni.showToast({ title: t, icon: 'none' })
const titleIn = (e) => { title.value = e && e.detail ? String(e.detail.value || '') : '' }
function pickHue(h) { setHue(h); haptic() }
async function onAvatar(e) {
  const p = e && e.detail && e.detail.avatarUrl
  if (!p || uploading.value) return
  uploading.value = true
  const r = await setAvatar(p)
  uploading.value = false
  if (!r.ok) return uni.showToast({ title: '头像没放上去。不用头像也可以', icon: 'none' })
  if (v.value && !v.value.out && sheet.value !== 'me') saveMeInRoom({ av: ME.av })
}
// 网页里没有「用微信头像」：从相册选一张
function avatarTap() {
  // #ifdef H5
  uni.chooseImage({ count: 1, success: (r) => onAvatar({ detail: { avatarUrl: r.tempFilePaths[0] } }) })
  // #endif
}
function noAvatar() { dropAvatar(); if (v.value && !v.value.out && sheet.value !== 'me') saveMeInRoom({ av: '' }) }
function errText(r) {
  const c = r && r.code
  if (c === 'text') return '这句话发不出去，换个说法吧'
  if (c === 'locked') return '这一局锁上了'
  if (c === 'full') return '这一桌坐满了'
  if (c === 'none') return '没找到这一局'
  if (c === 'kicked') return '进不了这一局'
  if (c === 'empty') return '还没有人写好'
  if (c === 'pass') return '等总主理人点了通过才能开始'
  if (c === 'net' || c === 'off') return '连不上，等一下再试'
  return '没成功，再试一次'
}
const toast = (r) => uni.showToast({ title: errText(r), icon: 'none' })
async function create() {
  if (busy.value) return
  if (!nick.value) return say1('先写上你的名字')
  if (nickLong.value) return say1(NICK_WARN)
  if (titleLong.value) return say1('这一局的名字' + TITLE_WARN)
  setNick(nick.value)
  busy.value = true
  const r = await openRoom({ t: title.value, she: she.value })
  busy.value = false
  // 0.32：只有主理人能开局
  if (r && r.code === 'nohost') return uni.showModal({ title: '开局要先成为主理人', content: '写几句你想组什么样的局，WRMTHS 看过以后就能开局。', confirmText: '去申请', cancelText: '先不', success: (res) => { if (res.confirm) uni.redirectTo({ url: '/pages/host/index' }) } })
  if (!r || !r.ok) return toast(r)
  creating.value = false
  follow(r.id)
  loadCode()
}
async function join() {
  if (busy.value) return
  if (nickLong.value) return say1(NICK_WARN)
  if (nick.value) setNick(nick.value)
  if (!ME.n) return uni.showToast({ title: '先写上你的名字', icon: 'none' })
  busy.value = true
  const r = await joinRoom({ id: R.id || undefined, code: !R.id && R.peek ? R.peek.code : undefined })
  busy.value = false
  if (!r || !r.ok) return toast(r)
  follow(r.id)
}
async function loadCode() { codePic.value = pic(await roomCodeImg()) }
function openSheet(s) { sheet.value = s; if (s === 'invite' && v.value && v.value.host && !codePic.value) loadCode() }
function openMe() { nickRaw.value = mine.value.n || ME.n; sheet.value = 'me' }
async function saveMine() {
  if (!nick.value) return say1('先写上你的名字')
  if (nickLong.value) return say1(NICK_WARN)
  setNick(nick.value)
  sheet.value = ''
  const r = await saveMeInRoom({ n: ME.n, c: ME.c, av: ME.av })
  if (r && r.ok === false) toast(r)
}

// ----- 每一步 -----
async function step(p) {
  if (busy.value) return null
  busy.value = true
  let r = null
  // 出了意外也要把 busy 放开：不然这一页所有的按钮都按不动了
  try { r = await p() } catch (e) { r = { ok: false, code: 'net' } }
  busy.value = false
  if (r && r.ok === false && !['stale', 'phase', 'turn', 'own'].includes(r.code)) toast(r)
  return r
}
const n = () => (v.value ? v.value.n : 0)
async function mainTap() {
  const b = mainBtn.value
  if (!b || busy.value) return
  // 按钮还按不了：告诉她差什么（以前点了没反应，像是坏了）
  if (b.off) { if (b.why) say1(b.why); return }
  haptic()
  if (b.act === 'start') return step(() => go('start'))
  if (b.act === 'draw') return nextCard()
  if (b.act === 'flip') return step(() => go('flip', { n: n() }))
  if (b.act === 'answer') return sendAnswer()
  if (b.act === 'truths') return step(() => go('truths', { n: n(), s: tr.s.map((x) => x.trim()), w: tr.w }))
  if (b.act === 'gift') return sendGift()
  if (b.act === 'next') return step(() => go('round', { rd: (v.value.rd || 0) + 1 }))
  if (b.act === 'end') return step(() => go('end'))
}
async function nextCard() {
  const r = await step(() => drawNext(false))
  if (r && r.code === 'empty') uni.showToast({ title: '这一幕的卡都翻过了', icon: 'none' })
}
const ask = (title, content, yes, fn) => uni.showModal({ title, content, confirmText: yes, cancelText: '再等等', success: (res) => { if (res.confirm) fn() } })
function linkTap(a) {
  if (a === 'menu') return openSheet('menu')
  if (a === 'skip') return step(() => drawNext(true))
  if (a === 'draw' || a === 'more') return nextCard()
  if (a === 'flip') return step(() => go('flip', { n: n() }))
  if (a === 'flipask') {
    const writing = !!w.value && w.value.st === 'write'
    return ask(writing ? '现在就翻开？' : '现在就揭晓？', writing ? '还有人没写好。现在翻开，没写的人就不能再写了。' : '还有人没选好或没猜完。现在揭晓，就不能再改了。', writing ? '现在翻开' : '现在揭晓', () => step(() => go('flip', { n: n() })))
  }
  if (a === 'asknext') return ask('去下一幕「' + nextAct.value.name + '」？', '每个人的手机都会换到下一幕。还可以再换回来。', '去下一幕', () => step(() => go('round', { rd: (v.value.rd || 0) + 1 })))
  if (a === 'askend') return askEnd()
}
const askEnd = () => ask('去收尾？', '每人写一句话给分到的人，再选想加谁的微信。还可以回到游戏。', '去收尾', () => step(() => go('end')))
const draftIn = (e) => { draft.value = e && e.detail ? String(e.detail.value || '') : ''; keepDraft() }
// 点输入框外面那一层：让里面的输入框拿到光标。离开输入框时清掉，下次再点才会又生效
function focusOn(k) { if (foc.value !== k) foc.value = k }
function blurOf(k) { if (foc.value === k) foc.value = '' }
// 键盘上的「完成」：写好了就直接交上去
function confirmAnswer() { if (needWrite.value && draftOk.value) sendAnswer() }
async function sendAnswer() {
  const t = draft.value.trim()
  if (!t || draftLong.value) return
  const r = await step(() => go('answer', { n: n(), t }))
  if (r && r.ok) editing.value = false
}
function editAnswer() { draft.value = (w.value && w.value.mine) || ''; editing.value = true }
function openGuess(a) { if (!w.value || w.value.st !== 'guess' || a.mine) return; guessI.value = a.i; sheet.value = 'guess' }
function guess(a, p) { haptic(); sheet.value = ''; return step(() => go('guess', { n: n(), i: a.i, m: p.m })) }
function metoo() { haptic(); step(() => go('metoo', { n: n(), on: !iAlso.value })) }
function plus(x) { haptic(); step(() => go('plus', { n: n(), i: x.i, on: !x.on })) }
function pickStop(i) { if (!pk.value || pk.value.st !== 'pick') return; haptic(); step(() => go('pick', { n: n(), v: i })) }
function pickOne(x) { if (!pk.value || pk.value.st !== 'pick') return; haptic(); step(() => go('pick', { n: n(), v: x.m })) }
function pickTruth(i) { const t = trv.value; if (!t || t.st !== 'pick' || speaker.value.me) return; haptic(); step(() => go('pick', { n: n(), v: i })) }
const trIn = (i, e) => { tr.s[i] = e && e.detail ? String(e.detail.value || '') : ''; keepDraft() }
// 收尾：一次写给一位
const giftIn = (e) => { if (curTo.value) { giftDraft[curTo.value.m] = e && e.detail ? String(e.detail.value || '') : ''; keepDraft() } }
function toggleWord(id) {
  if (!curTo.value) return
  const m = curTo.value.m, cur = giftWords[m] || []
  if (cur.includes(id)) giftWords[m] = cur.filter((x) => x !== id)
  else if (cur.length < WORDS_MAX) giftWords[m] = [...cur, id]
  else return
  haptic()
  keepDraft()
}
async function sendGift() {
  const to = curTo.value
  if (!to) return
  const t = String(giftDraft[to.m] || '').trim()
  if (!t || giftLong.value) return
  const r = await step(() => go('gift', { to: to.m, t, w: giftWords[to.m] || [] }))
  if (r && r.ok) giftEdit[to.m] = false
}
function editGift(m) { const x = toList.value.find((y) => y.m === m); if (!x) return; giftDraft[m] = x.text; giftWords[m] = [...x.words]; giftEdit[m] = true }
const want = (x) => { haptic(); step(() => go('want', { m: x.m, on: !x.want })) }
function pickQr() {
  if (uploading.value) return
  uni.chooseImage({
    count: 1, sizeType: ['original'], sourceType: ['album'],
    success: async (res) => {
      const p = res && res.tempFilePaths && res.tempFilePaths[0]
      if (!p) return
      uploading.value = true
      const r = await setQr(p)
      uploading.value = false
      if (!r.ok) return uni.showToast({ title: '没放上去，再试一次', icon: 'none' })
      saveMeInRoom({ qr: ME.qr })
    },
  })
}
function removeQr() { dropQr(); saveMeInRoom({ qr: '' }) }
function kick(x) {
  uni.showModal({ title: '请 ' + x.n + ' 离开？', content: '请出以后，这个微信号进不了这一局。', confirmText: '请出', cancelText: '算了', success: (res) => { if (res.confirm) step(() => go('kick', { m: x.m })) } })
}
function menuAct(i) {
  sheet.value = ''
  if (!v.value || !v.value.host || (v.value.ph === 'play' && i === v.value.rd)) return
  step(() => go('round', { rd: i }))
}
function menuDo(a) {
  sheet.value = ''
  if (a === 'end') return askEnd()
  if (a === 'again') return step(() => go('again'))
  if (a === 'lock') return step(() => go('lock', { lock: !!v.value.open }))
  if (a === 'she') return step(() => go('she', { she: !v.value.she }))
  if (a === 'leave') return uni.showModal({ title: '离开这一局？', content: '离开以后，用暗号还能回来。', confirmText: '离开', cancelText: '留下', success: (res) => { if (res.confirm) step(() => go('leave')) } })
}
const home = () => { stop(); uni.reLaunch({ url: '/pages/ice/index' }) }
// 顶上的返回：退回上一页（多半是首页）；人还在这一局里，首页上有「接着玩」
const navBack = () => { stop(); goBack() }
onShareAppMessage(() => {
  const x = v.value
  if (!x) return { title: 'WRMTHS · Find your people, not your followers.', path: '/pages/ice/index' }
  return { title: (x.t || '今晚的一局') + '：入席', path: '/pages/room/index?r=' + x.id }
})
</script>

<style>
/* 一局这一页自己的摆放（颜色、字、按钮都在 App.vue） */
.rm-top { margin-top: 72rpx; }
.rm-t { margin: 20rpx 0 16rpx; }
.rm-no { font-style: italic; font-size: 34rpx; margin-right: 20rpx; }
.rm-net { margin-top: 12rpx; }
.rm-pf { display: flex; justify-content: center; margin-top: 56rpx; }
.rm-pf2 { margin-top: 8rpx; }
.rm-ava { margin-top: 28rpx; }
.rm-ht { margin-top: 20rpx; }
.rm-host { display: flex; align-items: center; justify-content: center; margin-top: 20rpx; }
.rm-hostt { margin-left: 18rpx; min-width: 0; }
.rm-msg { margin-top: 48rpx; }
.rm-find { margin-top: 240rpx; }
/* 门厅 */
.rm-lt { margin-top: 44rpx; }
.rm-code { margin: 20rpx 0 22rpx; }
.rm-cnt { letter-spacing: .16em; }
.rm-lp { margin-top: 84rpx; }
.rm-pass { margin-top: 40rpx; text-align: center; }
/* 幕间 */
.rm-actp { margin-top: 36rpx; }
.rm-note { display: flex; align-items: center; justify-content: center; margin: 24rpx 0 -20rpx; padding: 20rpx 24rpx; font-family: var(--f-zh); font-size: 26rpx; letter-spacing: .14em; color: var(--acc); }
.rm-seal { width: 44rpx; height: 32rpx; border-radius: 4rpx; box-shadow: inset 0 0 0 1px var(--acc); margin-right: 20rpx; position: relative; overflow: hidden; }
.rm-seal::after { content: ""; position: absolute; left: 6rpx; top: -22rpx; width: 30rpx; height: 30rpx; transform: rotate(45deg); box-shadow: inset 0 0 0 1px var(--acc); }
/* 卡下面 */
.rm-how { margin-top: 30rpx; }
.rm-after { margin-top: 26rpx; }
.tapf { padding: 20rpx 0 28rpx; }
.rm-one { height: 120rpx; line-height: 120rpx; font-size: 44rpx; }
.rm-warn { margin-top: 16rpx; color: var(--acc); }
.rm-ed { margin-left: auto; font-size: 23rpx; }
.rm-done { display: flex; align-items: center; justify-content: center; margin-top: 24rpx; min-height: 44rpx; }
.rm-dt { margin-left: 26rpx; }
.rm-done .who:empty + .rm-dt { margin-left: 0; }
.rm-lit { margin-top: 30rpx; }
.rm-okn { margin-left: 14rpx; }
.rm-q { width: 40rpx; height: 40rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--faint); display: flex; align-items: center; justify-content: center; font-family: var(--f-en); font-style: italic; font-size: 22rpx; color: var(--soft); margin-right: 14rpx; }
.rm-gq { font-size: 34rpx; line-height: 1.6; text-align: center; margin: 36rpx 12rpx 8rpx; word-break: break-word; overflow-wrap: anywhere; }
.rm-gv { margin-bottom: 12rpx; }
.rm-me2 { display: flex; justify-content: center; margin-top: 34rpx; }
.rm-also { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 28rpx; min-height: 110rpx; }
.rm-ai, .rm-vi { display: flex; flex-direction: column; align-items: center; width: 124rpx; margin-bottom: 10rpx; }
.sn2 { font-size: 21rpx; color: var(--soft); margin-top: 10rpx; max-width: 120rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.4; }
.rm-vote { display: flex; flex-wrap: wrap; justify-content: center; margin: 36rpx -12rpx 0; }
.rm-vi { width: 20%; margin-bottom: 30rpx; }
.rm-from { margin-right: 12rpx; }
.rm-tr { display: flex; align-items: center; margin-top: 8rpx; }
.rm-tr .inp { flex: 1; margin-right: 24rpx; }
.rm-trw { margin-top: 72rpx; }
.rm-sel { box-shadow: inset 0 0 0 1px var(--acc); }
.rm-duo { display: flex; flex-direction: column; align-items: center; text-align: center; margin-top: 28rpx; }
.rm-duo .h { line-height: 1.3; }
.rm-duow { padding-right: 12rpx; }
.rm-duol { margin-top: 16rpx; }
.rm-clock { text-align: center; margin-top: 10rpx; }
.rm-clock .num { font-size: 76rpx; line-height: 1.1; letter-spacing: .04em; }
.rm-ct { margin-top: 4rpx; }
.rm-pairs { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 18rpx; }
.rm-pair { margin: 0 12rpx 8rpx; opacity: .7; padding-right: 12rpx; }
/* 余温 */
.rm-wl { margin-top: 32rpx; }
.rm-gt { margin-top: 72rpx; }
.rm-gp { margin: 12rpx 0 20rpx; }
.rm-shot { margin-top: 32rpx; }
.rm-ok { margin-top: 36rpx; padding: 0 24rpx; }
.rm-kc .t { font-size: 28rpx; }
.rm-kca { margin-bottom: 4rpx; }
.rm-wb { margin-top: 24rpx; }
.rm-co { margin-right: 14rpx; }
/* 存图用的画布：放在屏幕外面，看不见 */
.rm-kpc { position: fixed; left: -9999px; top: 0; width: 750px; height: 100px; }
.rm-wp { margin-top: 14rpx; }
/* 纸 */
.rm-sb { margin-top: 48rpx; }
.rm-icode { margin: 30rpx 0 8rpx; }
.rm-ip { margin: 34rpx 0 16rpx; }
</style>
