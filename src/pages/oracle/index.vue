<template>
  <view :class="['pg', 'th-sky', calm && 'calm']" :style="nav.vars">
    <view class="atm" /><view class="stars" /><view class="grain" />
    <view class="veil"><view class="atm" /><view class="stars" /><view class="grain" /></view>

    <!-- ① 门厅：抽一张、一桌人轮流抽、收到过的信 -->
    <block v-if="mode === 'door'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main ctr">
        <view class="sp or-sp" />
        <view class="or-embw">
          <view class="or-well rest" @click="doorTap">
            <view class="or-wr" /><view class="or-wr in" />
            <view class="or-wk"><view v-for="(s, i) in TICKS" :key="i" :class="['or-tk', i % 3 === 0 && 'hi']" :style="s" /></view>
            <view class="or-pw"><view class="or-glow" /><view class="or-pearl" /></view>
          </view>
        </view>
        <view class="lab gm in or-gm"><view class="g" hover-class="lnk-h" @click="home">Icebreaker<text class="z">· 破冰</text></view><view class="g on">Oracle<text class="z">· 来信</text></view></view>
        <view class="hero in d1 or-hero">山海来信</view>
        <view class="in d2 or-en">Letters from the mountains and the seas.</view>
        <view class="p in d2 or-intro"><view>山海经里的神兽，古老神话里的女神，</view><view>今天有一句话带给你。</view></view>
        <view class="sp or-sp" />
      </view>
      <view class="foot in d3">
        <!-- 有一张还没看完（或者一桌人抽到一半）：最上面的按钮是回去接着来 -->
        <block v-if="back">
          <view class="btn" hover-class="btn-h" @click="resume">{{ back.verb }}<block v-if="back.t"><view class="dot" /><text :class="back.u ? 'u' : ''">{{ back.t }}</text></block></view>
          <view class="btn ghost" hover-class="btn-h" @click="startSolo">抽一张</view>
        </block>
        <block v-else>
          <view class="btn" hover-class="btn-h" @click="startSolo">抽一张</view>
          <view class="btn ghost" hover-class="btn-h" @click="toNames('a')">无声之问<view class="dot" /><text>一桌人</text></view>
        </block>
        <view class="acts">
          <text v-if="back" class="lnk" @click="toNames('a')">无声之问</text>
          <text v-else class="lnk" @click="toNames('t')">一桌人轮流抽</text>
          <text class="lnk" @click="toLog">收到过的信</text>
          <text class="lnk" @click="home">回到破冰</text>
        </view>
      </view>
    </block>

    <!-- ② 一桌人：写下今晚在座的人 -->
    <block v-else-if="mode === 'names'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 山海来信</text></view></view>
      <view class="main ctr">
        <view v-if="kind === 'a'" class="lab or-top in">The Silent Question<text class="z">· 无声之问</text></view>
        <view v-else class="lab or-top in">One Table<text class="z">· 一桌人</text></view>
        <view class="h or-t in d1">写下今晚在座的人</view>
        <view v-if="kind === 'a'" class="p in d1"><view>每一轮一个人当问者，问题只放在心里。</view><view>别的人替她抽三张牌，一张一张读给她听。</view></view>
        <view v-else class="p in d1"><view>手机递到谁手里，谁静一静，抽一张。</view><view>都抽过了，一起看今晚这一桌。</view></view>
        <view class="fld in d2"><input class="inp c" :value="namesIn" placeholder="名字之间空一格：小雨 阿May Lena" placeholder-class="ph" confirm-type="done" @input="namesInput" /></view>
        <view v-if="preview.length" class="or-pre">
          <view v-for="x in preview" :key="x.n" class="or-pi"><view :class="['orb', 'c' + x.c]">{{ x.ini }}</view><text class="or-pn">{{ x.n }}</text></view>
        </view>
      </view>
      <view class="foot">
        <view :class="['btn', preview.length < 2 && 'off']" hover-class="btn-h" @click="startNames">开始</view>
        <view class="acts"><text class="lnk" @click="swapKind">{{ kind === 'a' ? '换成轮流抽一张' : '换成无声之问' }}</text><text class="lnk" @click="toDoor">回去</text></view>
      </view>
    </block>

    <!-- ③ 静一静：按住那团光，一圈星一粒一粒亮起来 -->
    <block v-else-if="mode === 'hold' || mode === 'aq'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 山海来信</text></view></view>
      <view class="main ctr">
        <view class="sp a" />
        <view v-if="mode === 'aq'" class="turn or-turn in"><view :class="['orb', 'm', 'c' + whoHue]">{{ ini(asker) }}</view><view class="t">问者</view><view class="n">{{ asker }}</view></view>
        <view v-else-if="who" class="turn or-turn in"><view :class="['orb', 'm', 'c' + whoHue]">{{ ini(who) }}</view><view class="t">轮到</view><view class="n">{{ who }}</view></view>
        <block v-if="mode === 'aq'">
          <view class="h in d1">把问题放在心里</view>
          <view class="p in d1 or-hp"><view>问一件关于你自己的事，不要说出口。</view><view>想好了，就按住这团光。</view></view>
        </block>
        <block v-else>
          <view class="h in d1">静一静</view>
          <view class="p in d1 or-hp"><view>心里想一件事，或者什么也不想。</view><view>准备好了，就按住这团光。</view></view>
        </block>
        <view class="or-embw or-hw in d2">
          <!-- #ifdef H5 -->
          <view :class="['or-well', 'live', holding && 'press', holdDone && 'done']" @touchstart="tStart" @touchend="tEnd" @touchcancel="tEnd" @touchmove.stop.prevent="noop" @mousedown="mStart" @mouseup="mEnd" @mouseleave="mEnd">
          <!-- #endif -->
          <!-- #ifndef H5 -->
          <view :class="['or-well', 'live', holding && 'press', holdDone && 'done']" @touchstart="tStart" @touchend="tEnd" @touchcancel="tEnd" @touchmove.stop.prevent="noop">
          <!-- #endif -->
            <view class="or-wr" /><view class="or-wr in" />
            <view class="or-wk"><view v-for="(s, i) in TICKS" :key="i" :class="['or-tk', i < lit && 'on']" :style="s" /></view>
            <view class="or-pw"><view class="or-glow" :style="glowSt" /><view class="or-pearl" /></view>
          </view>
        </view>
        <view :class="['or-hs', (holding || holdDone) && 'on']"><block v-if="holdDone">下载好了</block><block v-else-if="holding">宇宙讯息下载中<text class="num or-pc">{{ pct }}%</text></block><block v-else>按住，别松手</block></view>
        <view class="sp" />
      </view>
      <view class="foot">
        <view class="acts"><text class="lnk" @click="skipHold">{{ mode === 'aq' ? '不按了，直接切牌' : '不按了，直接翻牌' }}</text><text class="lnk" @click="leave">回去</text></view>
      </view>
    </block>

    <!-- ③a 无声之问：问者切牌（三叠里点一叠） -->
    <block v-else-if="mode === 'acut'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 无声之问</text></view></view>
      <view class="main ctr">
        <view class="sp a" />
        <view class="turn or-turn in"><view :class="['orb', 'm', 'c' + whoHue]">{{ ini(asker) }}</view><view class="t">问者</view><view class="n">{{ asker }}</view></view>
        <view class="h in d1">切牌</view>
        <view class="p in d1 or-hp">凭感觉，点一叠。</view>
        <view class="or-deal or-cut in d2">
          <view v-for="i in 3" :key="i" :class="['or-bkw', 'or-pile', 'b' + (i - 1), cutAt === i - 1 && 'on', cutAt >= 0 && cutAt !== i - 1 && 'off']" @click="cut(i - 1)">
            <view class="or-bk"><view class="or-bkr"><view v-for="(s, j) in RING4" :key="j" class="or-bks" :style="s" /><view class="or-bkd" /></view></view>
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot"><view class="acts"><text class="lnk" @click="leave">回去</text></view></view>
    </block>

    <!-- ③b 无声之问：牌摊开成一排，读牌的人替问者一个位一个位地抽 -->
    <block v-else-if="mode === 'afan'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 无声之问</text></view></view>
      <view class="main ctr">
        <view class="or-slots in">
          <view v-for="(x, i) in slots" :key="i" :class="['or-slot', x.filled && 'full', i === picksN && 'now']">
            <view class="or-sb"><view v-if="x.filled" class="or-bk sm"><view class="or-bkd" /></view></view>
            <view class="or-sl">{{ x.pos }}</view><view class="or-sr nm">{{ x.reader }}</view>
          </view>
        </view>
        <block v-if="picksN < 3">
          <view class="turn or-turn or-ft in d1"><view :class="['orb', 'm', 'c' + readerHue]">{{ ini(slots[picksN].reader) }}</view><view class="t">替{{ asker }}抽</view><view class="n">「{{ slots[picksN].pos }}」</view></view>
          <view class="p or-hp or-fq in d1">{{ slots[picksN].ask }}</view>
        </block>
        <view class="or-fan in d2">
          <view v-for="(id, j) in fan" :key="id" :class="['or-fc', fanAt === j && 'on', fanAt >= 0 && fanAt !== j && 'off']" :style="fanSt[j]" @click="fanPick(j)">
            <view class="or-bk"><view class="or-bkr"><view v-for="(s, q) in RING4" :key="q" class="or-bks" :style="s" /><view class="or-bkd" /></view></view>
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot"><view class="acts"><text class="lnk" @click="leave">回去</text></view></view>
    </block>

    <!-- ③c 无声之问：三张牌一张一张翻开来读 -->
    <block v-else-if="mode === 'aread'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 无声之问</text></view></view>
      <view class="main">
        <view class="lab ctr or-top or-at in">Three Cards<text class="z">· {{ asker }}的三张牌</text></view>
        <view class="or-trio in d1">
          <view v-for="(x, i) in trio" :key="i" :class="['or-tc', x.open && 'open', sel === i && 'sel']" @click="selT(i)">
            <view v-if="x.open" :class="['or-tf', x.r && 'rev']" :style="x.vars"><view class="or-glow" /><image v-if="x.art" class="or-timg" :src="x.art" mode="aspectFit" /><view v-else class="or-orb" /></view>
            <view v-else class="or-bk"><view class="or-bkr"><view v-for="(s, q) in RING4" :key="q" class="or-bks" :style="s" /><view class="or-bkd" /></view></view>
            <view class="or-sl">{{ x.pos }}<text v-if="x.open && x.r" class="or-rv">逆位</text></view>
            <view class="or-sr nm">{{ x.reader }}</view>
          </view>
        </view>
        <view v-if="selCard" :key="'r' + sel" class="or-read flip">
          <view class="lab ctr">{{ selCard.en }}<text class="z">· {{ selCard.pos }}</text></view>
          <view class="or-rq">{{ selCard.ask }}</view>
          <view class="or-rname">{{ selCard.zh }}</view>
          <view class="or-tag">{{ selCard.tag }}</view>
          <block v-if="selCard.r">
            <view class="or-al"><view class="lab">Shadow<text class="z">· 它的影子</text></view></view>
            <view class="q long or-m or-sh"><view v-for="(l, i) in selCard.sh" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
            <view class="qe"><view class="el">{{ selCard.she }}</view></view>
          </block>
          <block v-else>
            <view v-if="selCard.spRow" class="or-sp3"><block v-for="(w, i) in selCard.sp" :key="i"><view v-if="i" class="or-spd" /><text>{{ w }}</text></block></view>
            <view v-else class="or-sp3 st"><view v-for="(w, i) in selCard.sp" :key="i" class="or-spl">{{ w }}</view></view>
            <view class="q long or-m"><view v-for="(l, i) in selCard.lines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
          </block>
          <view class="slip or-hint"><text class="nm">{{ selCard.reader }}</text>，{{ selCard.hint }}</view>
          <view class="acts or-story"><text class="lnk" @click="seeAsk(sel)">看{{ selCard.ta }}的故事</text></view>
        </view>
        <view v-else class="p ctr or-intro2 in d2"><view>三张牌都放好了。</view><view>一张一张翻开，读牌的人看着画说。</view><view>{{ asker }}只听，先不说话。</view></view>
        <view class="sp" />
      </view>
      <view class="foot or-foot">
        <view class="btn" hover-class="btn-h" @click="flip"><block v-if="flipN < 3">翻开<view class="dot" /><text>{{ slots[flipN].pos }}</text></block><block v-else>{{ asker }}，说出你的问题</block></view>
        <view class="acts"><text class="lnk" @click="leave">回去</text></view>
      </view>
    </block>

    <!-- ③d 无声之问：问者说出心里的问题 -->
    <block v-else-if="mode === 'aend'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 无声之问</text></view></view>
      <view class="main ctr">
        <view class="lab or-top in">The Question<text class="z">· 心里的问题</text></view>
        <view class="h or-t in d1">{{ asker }}，现在可以说出来了</view>
        <view class="p in d1"><view>你心里问的是什么？</view><view>说出来，或者只是笑一笑，都可以。</view></view>
        <view class="or-trio sm in d2">
          <view v-for="(x, i) in trio" :key="i" class="or-tc open" @click="seeAsk(i)">
            <view :class="['or-tf', x.r && 'rev']" :style="x.vars"><view class="or-glow" /><image v-if="x.art" class="or-timg" :src="x.art" mode="aspectFit" /><view v-else class="or-orb" /></view>
            <view class="or-sl">{{ x.pos }}<text v-if="x.r" class="or-rv">逆位</text></view>
            <view class="or-tn">{{ x.zh }}</view>
          </view>
        </view>
        <view v-if="wing" class="or-wing in d2">
          <view class="lab">Say it<text class="z">· 说给自己听</text></view>
          <view class="or-a"><view v-for="(l, i) in wing.alines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
          <view class="or-ae">{{ wing.ae }}</view>
        </view>
        <view class="ta or-ta or-aq in d3" @click="askFoc = true"><textarea class="ta-i" :value="askQ" :maxlength="NOTE_MAX" placeholder="想的话，把问题记下来" placeholder-class="ph" :auto-height="true" :focus="askFoc" :cursor-spacing="24" @input="askInput" @blur="askFoc = false" /></view>
        <view class="sm ctr or-saved">{{ askQ ? '记下了，只留在这台手机上' : '不记也可以，只留在这台手机上' }}</view>
        <view class="sp" />
      </view>
      <view class="foot">
        <view class="btn" hover-class="btn-h" @click="askNext">下一位问者<view class="dot" /><text class="u">{{ nextAsker }}</text></view>
        <view class="acts"><text class="lnk" @click="askDone">今晚就到这里</text><text class="lnk" @click="toLog">收到过的信</text></view>
      </view>
    </block>

    <!-- ④ 三张扣着的牌：翻开一张 -->
    <block v-else-if="mode === 'pick'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 山海来信</text></view></view>
      <view class="main ctr">
        <view class="sp a" />
        <view v-if="who" class="turn or-turn in"><view :class="['orb', 'm', 'c' + whoHue]">{{ ini(who) }}</view><view class="t">轮到</view><view class="n">{{ who }}</view></view>
        <view class="h in d1">凭直觉，翻开一张</view>
        <view class="p in d1 or-hp">哪一张让你多看了一眼，就是它。</view>
        <view class="or-deal in d2">
          <view v-for="(id, i) in opts" :key="i" :class="['or-bkw', 'b' + i, chosen === i && 'on', chosen >= 0 && chosen !== i && 'off']" @click="pick(i)">
            <view class="or-bk"><view class="or-bkr"><view v-for="(s, j) in RING4" :key="j" class="or-bks" :style="s" /><view class="or-bkd" /></view></view>
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot">
        <view class="acts"><text class="lnk" @click="unpick">再静一静</text><text class="lnk" @click="leave">回去</text></view>
      </view>
    </block>

    <!-- ⑤ 翻开的牌（card），或者从记录里点开的一张（see）：牌面，下面是它的故事 -->
    <block v-else-if="(mode === 'card' || mode === 'see') && face">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">{{ face.sen }}<text class="z">· {{ face.sname }}</text></view></view>
      <view class="main">
        <view v-if="face.date" class="lab ctr or-date in"><text class="num">{{ face.date }}</text></view>
        <view v-for="f in faces" :key="f.key" :class="['card', 'or-card', 'flip', f.date && 'dated']">
          <view :class="['med', f.art && 'art']"><view :class="['or-em', f.art && 'art', f.rev && 'rev']" :style="f.vars"><view class="or-disc" /><block v-if="f.art"><view class="or-glow" /><image class="or-img" :src="f.art" mode="aspectFit" /></block><block v-else><view class="or-orb" /><view v-for="(s, i) in f.stars" :key="i" class="or-st" :style="s" /></block></view></view>
          <view class="to"><text v-if="f.who" class="n">{{ f.who }}</text><text>{{ f.lead }}</text></view>
          <view class="or-name">{{ f.zh }}</view>
          <view :class="['or-py', f.pyLong && 'st']"><text class="or-pyt">{{ f.py }}</text><text class="or-ene">{{ f.en }}</text></view>
          <view class="or-tag">{{ f.tag }}</view>
          <view class="or-te">{{ f.te }}</view>
          <block v-if="f.rev">
            <view class="or-al"><view class="lab">Shadow<text class="z">· 逆位，它的影子</text></view></view>
            <view class="q long or-m or-sh"><view v-for="(l, i) in f.sh" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
            <view class="qe"><view class="el">{{ f.she }}</view></view>
          </block>
          <view class="or-rule" />
          <view class="q long or-m"><view v-for="(l, i) in f.lines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
          <view class="qe"><view v-for="(l, i) in f.enl" :key="i" class="el">{{ l }}</view></view>
          <view class="or-al"><view class="lab">Say it<text class="z">· 说给自己听</text></view></view>
          <view class="or-a"><view v-for="(l, i) in f.alines" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
          <view class="or-ae">{{ f.ae }}</view>
          <view class="k or-k"><view class="sym two" /><text class="or-src">{{ f.src }}</text></view>
        </view>

        <view v-for="f in faces" :key="'s' + f.key" class="or-more">
          <view class="or-sec">
            <view class="lab ctr">The Story<text class="z">· {{ f.ta }}的故事</text></view>
            <view v-if="f.art" class="or-big" :style="f.vars"><view class="or-glow" /><image class="or-bimg" :src="f.art" mode="aspectFit" /></view>
            <view class="slip or-quo"><view class="or-qt">{{ f.q }}</view><view class="or-qf">{{ f.src }}</view></view>
            <view class="or-tell">{{ f.t }}</view>
          </view>
          <view class="or-sec">
            <view class="lab ctr">The Spirit<text class="z">· {{ f.ta }}代表</text></view>
            <view v-if="f.spRow" class="or-sp3"><block v-for="(w, i) in f.sp" :key="i"><view v-if="i" class="or-spd" /><text>{{ w }}</text></block></view>
            <view v-else class="or-sp3 st"><view v-for="(w, i) in f.sp" :key="i" class="or-spl">{{ w }}</view></view>
          </view>
          <view class="or-sec">
            <view class="lab ctr">{{ f.old ? 'That Day' : 'Today' }}<text class="z">· {{ f.old ? '那天' : '今天' }}的小邀请</text></view>
            <view class="or-inv"><view v-for="(l, i) in f.d" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
          </view>
          <!-- 一桌人：说给大家听的一问。一个人：同一问，留一句给自己（一边写一边存，不用按确定） -->
          <view v-if="f.ask" class="or-sec">
            <view class="lab ctr">{{ f.posEn }}<text class="z">· {{ f.pos }}</text></view>
            <view class="or-ask">{{ f.posAsk }}</view>
            <view v-if="f.note" class="slip or-noted"><text class="or-nt">{{ f.note }}</text></view>
          </view>
          <view v-else-if="f.table" class="or-sec">
            <view class="lab ctr">Share<text class="z">· 说给大家听</text></view>
            <view class="or-ask"><view v-for="(l, i) in f.k" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
          </view>
          <view v-else-if="!f.ro || f.note" class="or-sec">
            <view class="lab ctr">A Note<text class="z">· 留一句给自己</text></view>
            <view class="or-ask"><view v-for="(l, i) in f.k" :key="i" class="ql" :style="l.st"><text v-for="(x, j) in l.s" :key="j">{{ x.t }}</text></view></view>
            <view v-if="f.ro" class="slip or-noted"><text class="or-nt">{{ f.note }}</text></view>
            <block v-else>
              <view class="ta or-ta" @click="noteFoc = true"><textarea class="ta-i" :value="note" :maxlength="NOTE_MAX" placeholder="想到什么，写一句给今天的自己" placeholder-class="ph" :auto-height="true" :focus="noteFoc" :cursor-spacing="24" @input="noteInput" @blur="noteFoc = false" /></view>
              <view class="sm ctr or-saved">{{ noteFull ? '最多 ' + NOTE_MAX + ' 个字' : note ? '已经替你记下了，只留在这台手机上' : '写下的字会自己存好，只留在这台手机上' }}</view>
            </block>
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot or-foot">
        <block v-if="mode === 'see'">
          <view class="btn ghost" hover-class="btn-h" @click="closeSee">{{ seeFrom === 'gal' ? '回到这一桌' : seeFrom === 'log' ? '回到收到过的信' : '回到这三张牌' }}</view>
          <view v-if="seeFrom === 'log'" class="acts"><text class="lnk" @click="dropSee">删掉这一张</text></view>
        </block>
        <block v-else-if="face.table">
          <view class="btn" hover-class="btn-h" @click="next"><block v-if="nextWho">下一位<view class="dot" /><text class="u">{{ nextWho }}</text></block><block v-else>看看今晚这一桌</block></view>
          <view v-if="nextWho" class="acts"><text class="lnk" @click="stopRound">先到这里</text></view>
        </block>
        <block v-else>
          <view class="btn" hover-class="btn-h" @click="keep">收下这封信</view>
          <view class="acts"><text class="lnk" @click="again">再抽一张</text><text class="lnk" @click="toLog">收到过的信</text></view>
        </block>
      </view>
    </block>

    <!-- ⑥ 一桌人都抽过了：今晚这一桌 -->
    <block v-else-if="mode === 'gal'">
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><view class="lab">Oracle<text class="z">· 山海来信</text></view></view>
      <view class="main">
        <view class="lab ctr or-top in">Tonight<text class="z">· 今晚这一桌</text></view>
        <view class="h ctr or-t in d1">每个人收到的信</view>
        <view class="sm ctr in d1">点开一张，可以再看它的故事</view>
        <view class="rows or-rows in d2">
          <view v-for="(r, i) in round" :key="i" class="row" hover-class="lnk-h" @click="seeRound(i)">
            <view :class="['or-mini', r.art && 'art']" :style="r.vars"><image v-if="r.art" class="or-mimg" :src="r.art" mode="aspectFit" /><view v-else class="or-orb" /></view>
            <view class="a"><view class="or-rn nm">{{ r.n }}</view><view class="or-rc">{{ r.zh }}<text class="or-rt">{{ r.tag }}</text></view><view class="or-ra">{{ r.a }}</view></view>
            <view class="or-go" />
          </view>
        </view>
        <view class="sp" />
      </view>
      <view class="foot">
        <view class="btn" hover-class="btn-h" @click="keep">收好了</view>
        <view class="acts"><text class="lnk" @click="again">再来一轮</text><text class="lnk" @click="toLog">收到过的信</text></view>
      </view>
    </block>

    <!-- ⑦ 收到过的信：一个人抽的按天放在一起，一桌人抽的一轮放在一起 -->
    <block v-else>
      <view class="nav" :style="nav.style"><view class="nav-bk" @click="navBack"><view class="ch" /></view><text class="wm">WRMTHS</text></view>
      <view class="main">
        <view class="lab ctr or-top in">Letters<text class="z">· 收到过的信</text></view>
        <block v-if="groups.length">
          <view class="h ctr or-t in d1">山海来信</view>
          <view class="sm ctr in d1">只记在这台手机上</view>
          <view v-for="g in groups" :key="g.k" class="or-grp in d2">
            <view class="or-gh"><text class="num or-gd">{{ g.date }}</text><text v-if="g.names" class="or-gn nm">{{ g.names }}</text></view>
            <view class="rows or-rows2">
              <view v-for="d in g.draws" :key="d.key" class="row" hover-class="lnk-h" @click="seeLog(g.k, d.i)">
                <view :class="['or-mini', d.art && 'art']" :style="d.vars"><image v-if="d.art" class="or-mimg" :src="d.art" mode="aspectFit" /><view v-else class="or-orb" /></view>
                <view class="a"><view v-if="d.n" class="or-rn nm">{{ d.n }}<text v-if="d.pos"> · {{ d.pos }}</text><text v-if="d.r"> · 逆位</text></view><view class="or-rc">{{ d.zh }}<text class="or-rt">{{ d.tag }}</text></view><view class="or-ra">{{ d.a }}</view><view v-if="d.note" class="or-rnote nm">{{ d.pos ? '心里的问题：' : '' }}{{ d.note }}</view></view>
                <view class="or-go" />
              </view>
            </view>
          </view>
        </block>
        <block v-else>
          <view class="sp" />
          <view class="h ctr in d1">还没有收到信</view>
          <view class="p ctr or-ep in d2"><view>抽到的每一张牌、</view><view>你留给自己的话，都会留在这里。</view></view>
          <view class="sp" />
        </block>
        <view class="sp" />
      </view>
      <view class="foot"><view class="btn ghost" hover-class="btn-h" @click="closeLog">{{ fromPast ? '回到我的记录' : '回去' }}</view></view>
    </block>
  </view>
</template>

<script setup>
// 山海来信（ORACLE，0.33）：抽一张神话牌。神兽出自《山海经》，女神出自古老的神话；牌和牌上的话在 store/oracle-deck.js，
// 抽到哪了、收到过哪些，在 store/oracle.js（只存在这台手机上，不用云）。
// 一次的顺序：门厅 → 静一静（按住那团光，一圈星亮起来）→ 三张扣着的牌，翻开一张 → 牌面（讯息、说给自己听的一句），
// 往下是它的故事（原文和出处、白话、它代表什么、今天的小邀请）。一个人可以留一句给自己；一桌人轮流抽，最后一起看「今晚这一桌」。
// 这不是算命：不预测，不说吉凶，只讲故事、说她已经有的力量。
// ?go=1 = 刚才抽到一半（首页在刚打开小程序时带过来的），直接回到那一步；?log=1 = 从「我的记录」来，直接看「收到过的信」。
import { ref, computed } from 'vue'
import { onLoad, onShow, onHide, onUnload, onShareAppMessage } from '@dcloudio/uni-app'
import { SUITS, BY_ID } from '../../store/oracle-deck'
import { artOf } from '../../store/oracle-art'
import { O, NOTE_MAX, ASK_POS, REV_HINT, oCard, oWho, oNextWho, oAlive, oStart, oDeal, oPick, oNote, oNoteNow, oAgain, oNext, oGal, oUnpick, oEnd, drawAt, dropDraw,
  aAsker, aReaders, aNextAsker, oAskStart, aToCut, oCut, oAskPick, oFlip, oAskNote, oAskNoteNow, askAt, oAskNext } from '../../store/oracle'
import { S, parseNames } from '../../store/icebreak'
import { cardLines, enLines } from '../../store/type'
import { navBox, setTheme, haptic, ini, dateLine, warm } from '../../store/ui'
import { invited } from '../../store/invite'

const nav = navBox()
const mode = ref('door') // door / names / hold / pick / card / gal / log / see；无声之问：aq / acut / afan / aread / aend
const fromPast = ref(false), logFrom = ref('door')
const namesIn = ref('')
const tick = ref(0)
const noop = () => {}
// 看牌、看记录、写名字的时候，天上的星暗一点（字多，不抢眼）
const calm = computed(() => ['card', 'see', 'gal', 'log', 'names', 'aread', 'aend'].includes(mode.value))
const top = () => uni.pageScrollTo({ scrollTop: 0, duration: 0, fail: () => {} })

onLoad((q) => {
  q = q || {}
  // 这一页不是首页：这一次打开就不算「刚打开」了（见 store/ui.js 的 warm）
  warm()
  // #ifdef MP-WEIXIN
  uni.hideShareMenu({})
  // #endif
  // 邀请制（0.32）：还没被邀请过的手机不进这一页（比如点了别人发来的这一页的卡片），送回首页，那里只有「我有暗号」
  if (!invited()) { uni.reLaunch({ url: '/pages/ice/index' }); return }
  if (q.log === '1') { fromPast.value = true; mode.value = 'log'; return }
  if (q.go === '1' && oAlive()) restore()
})
onShow(() => { setTheme('sky', true); tick.value++ })
onHide(() => hStop())
onUnload(() => { clearInterval(timer); timer = null })

// ----- 一圈星的位置：n 粒，从正上方起，等分一圈（写成 left / top 的百分比） -----
const ring = (n) => Array.from({ length: n }, (_, i) => { const a = ((-90 + (360 * i) / n) * Math.PI) / 180; return 'left:' + (50 + 50 * Math.cos(a)).toFixed(2) + '%;top:' + (50 + 50 * Math.sin(a)).toFixed(2) + '%' })
const TICKS = ring(12), RING4 = ring(4)
// 牌上的那团光：三种颜色取自原文里写的颜色（#rrggbb → r,g,b，交给样式去叠）
const rgb = (hex) => { const n = parseInt(String(hex || '').slice(1), 16) || 0; return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) }
const orbVars = (c) => '--o1:' + rgb(c.c[0]) + ';--o2:' + rgb(c.c[1]) + ';--o3:' + rgb(c.c[2])

// ----- 门厅 -----
// 有没有没看完的一次（半天以内）：一个人的，牌已经扣好或者翻开了；一桌人的，开始了就算
const back = computed(() => {
  tick.value
  const c = O.cur
  if (!c || !oAlive()) return null
  if (c.m === 'a') return { verb: '接着无声之问', t: aAsker(), u: 1 }
  if (c.m === 't') return c.st === 'gal' ? { verb: '接着看', t: '今晚这一桌' } : { verb: c.st === 'card' ? '接着看' : '接着抽', t: oWho(), u: 1 }
  return c.st === 'card' ? { verb: '接着看', t: (oCard() || {}).zh || '' } : { verb: '接着翻牌', t: '' }
})
function restore() {
  const c = O.cur
  if (!c) { mode.value = 'door'; return }
  resetHold()
  chosen.value = -1
  if (c.st === 'card') note.value = oNoteNow()
  if (c.m === 'a') { cutAt.value = -1; fanAt.value = -1; selPick.value = -1; askQ.value = c.st === 'aend' ? oAskNoteNow() : '' }
  mode.value = c.st
  top()
}
const resume = () => { haptic(); restore() }
// 门厅上点那团光：和最上面的按钮一样（有没看完的就接着来，没有就抽一张）
const doorTap = () => { if (back.value) resume(); else startSolo() }
function toDoor() { mode.value = 'door'; tick.value++; top() }
// 顶上的返回（每一屏都有）：门厅上退出这一页；记录、看一张信回到来的地方；别的回门厅（一桌人的局留着，门厅上可以接着来）
function navBack() { if (mode.value === 'door') home(); else if (mode.value === 'log') closeLog(); else if (mode.value === 'see') closeSee(); else leave() }
// 从首页点进来的：退回去；这一页就是第一页的时候（没有上一页可退）：直接去首页
const home = () => { if (getCurrentPages().length > 1) uni.navigateBack(); else uni.reLaunch({ url: '/pages/ice/index' }) }
function startSolo() { haptic(); oStart({}); resetHold(); mode.value = 'hold'; top() }

// ----- 一桌人 -----
const preview = computed(() => parseNames(namesIn.value).map((n, i) => ({ n, ini: ini(n), c: i % 8 })))
const namesInput = (e) => { namesIn.value = String((e && e.detail && e.detail.value) || '') }
// 名字先替她填上：上一轮这一桌的人；没有的话，破冰那边「一台手机传着玩」写过的人
const kind = ref('a') // 写名字是为了哪一种：a = 无声之问，t = 轮流抽
function toNames(k) {
  const c = O.cur
  kind.value = k === 't' ? 't' : 'a'
  namesIn.value = (c && (c.m === 't' || c.m === 'a') && c.names.length ? c.names : S.names || []).join(' ')
  mode.value = 'names'
  top()
}
function startTable() {
  if (preview.value.length < 2) { uni.showToast({ title: '至少写两位的名字，中间空一格', icon: 'none' }); return }
  haptic()
  oStart({ names: namesIn.value })
  resetHold()
  mode.value = 'hold'
  top()
}
const startNames = () => (kind.value === 'a' ? startAsk() : startTable())
const swapKind = () => { kind.value = kind.value === 'a' ? 't' : 'a' }
function startAsk() {
  if (preview.value.length < 2) { uni.showToast({ title: '至少写两位的名字，中间空一格', icon: 'none' }); return }
  haptic()
  oAskStart({ names: namesIn.value })
  resetHold()
  mode.value = 'aq'
  top()
}
const who = computed(() => { mode.value; return oWho() })
const nextWho = computed(() => { mode.value; return oNextWho() })
const whoHue = computed(() => (O.cur && (O.cur.m === 't' || O.cur.m === 'a') ? O.cur.turn % 8 : 0))

// ----- 静一静：按住那团光，两秒半 -----
const HOLD_MS = 2600
const holdP = ref(0), holding = ref(false), holdDone = ref(false)
let timer = null, t0 = 0, lastTouch = 0
const lit = computed(() => (holdDone.value ? 12 : Math.floor((holdP.value / 100) * 12)))
const pct = computed(() => Math.floor(holdP.value))
const glowSt = computed(() => { const p = holdDone.value ? 1 : holdP.value / 100; return 'opacity:' + (0.3 + 0.7 * p).toFixed(2) + ';transform:scale(' + (1 + 0.42 * p).toFixed(3) + ')' })
function resetHold() { clearInterval(timer); timer = null; holdP.value = 0; holding.value = false; holdDone.value = false }
function hBegin() {
  if ((mode.value !== 'hold' && mode.value !== 'aq') || holdDone.value || holding.value) return
  holding.value = true
  holdP.value = 0
  t0 = Date.now()
  clearInterval(timer)
  timer = setInterval(hTick, 60)
  haptic()
}
function hTick() {
  const p = Math.min(100, ((Date.now() - t0) / HOLD_MS) * 100)
  const a = Math.floor((holdP.value / 100) * 12), b = Math.floor((p / 100) * 12)
  holdP.value = p
  // 每亮三粒，手机轻轻震一下
  if (b > a && b % 3 === 0 && p < 100) haptic()
  if (p >= 100) hFinish()
}
function hFinish() {
  clearInterval(timer); timer = null
  holding.value = false
  holdDone.value = true
  haptic('medium')
  setTimeout(() => { if (holdDone.value) { if (mode.value === 'hold') deal(); else if (mode.value === 'aq') toCut() } }, 700)
}
// 松手了：没按够就从头来
function hStop() {
  if (!holding.value) return
  holding.value = false
  clearInterval(timer); timer = null
  if (!holdDone.value) holdP.value = 0
}
const tStart = () => { lastTouch = Date.now(); hBegin() }
const tEnd = () => { lastTouch = Date.now(); hStop() }
// 网页上用鼠标也可以按住。手指点完以后浏览器会补发一次鼠标事件：刚碰过屏幕的那一小会儿不理它
const mStart = () => { if (Date.now() - lastTouch > 800) hBegin() }
const mEnd = () => { if (Date.now() - lastTouch > 800) hStop() }
function deal() { oDeal(); resetHold(); chosen.value = -1; mode.value = 'pick'; top() }
const skipHold = () => { haptic(); if (mode.value === 'aq') toCut(); else deal() }
// 回去：一个人的，牌还没扣下来就不留着了；别的都留着，门厅上可以接着来
function leave() {
  resetHold()
  const c = O.cur
  if (c && c.m === 's' && c.st === 'hold') oEnd()
  toDoor()
}

// ----- 三张扣着的牌 -----
const opts = computed(() => (O.cur ? O.cur.opts : []))
const chosen = ref(-1)
function pick(i) {
  if (chosen.value >= 0 || mode.value !== 'pick') return
  chosen.value = i
  haptic('medium')
  // 被点的那张先浮起来、亮一下，再翻开
  setTimeout(() => {
    if (mode.value !== 'pick') { chosen.value = -1; return }
    const card = oPick(i)
    chosen.value = -1
    if (!card) return
    note.value = ''
    mode.value = 'card'
    top()
  }, 620)
}
function unpick() { oUnpick(); resetHold(); mode.value = 'hold'; top() }

// ----- 无声之问 -----
const asker = computed(() => { mode.value; tick.value; return aAsker() })
const nextAsker = computed(() => { mode.value; return aNextAsker() })
const cutAt = ref(-1), fanAt = ref(-1), selPick = ref(-1)
const askQ = ref(''), askFoc = ref(false)
function toCut() { aToCut(); resetHold(); cutAt.value = -1; mode.value = 'acut'; top() }
// 切牌：点中的那一叠浮起来，再摊开
function cut(i) {
  if (cutAt.value >= 0 || mode.value !== 'acut') return
  cutAt.value = i
  haptic('medium')
  setTimeout(() => { if (mode.value !== 'acut') return; oCut(i); cutAt.value = -1; fanAt.value = -1; mode.value = 'afan'; top() }, 560)
}
const fan = computed(() => (O.cur && O.cur.m === 'a' ? O.cur.fan : []))
const picksN = computed(() => (O.cur && O.cur.m === 'a' ? O.cur.picks.length : 0))
const flipN = computed(() => (O.cur && O.cur.m === 'a' ? O.cur.flip : 0))
// 一排牌摊成扇形：每张转一点角度，往两边错开
const fanSt = computed(() => {
  const n = fan.value.length, mid = (n - 1) / 2
  return fan.value.map((_, j) => { const d = n > 1 ? (j - mid) / mid : 0; return 'left:' + (50 + d * 31).toFixed(2) + '%;transform:translateX(-50%) translateY(' + (Math.abs(d) * Math.abs(d) * 34).toFixed(1) + 'rpx) rotate(' + (d * 22).toFixed(1) + 'deg);z-index:' + (j + 1) })
})
const readerHue = computed(() => { const c = O.cur; if (!c || c.m !== 'a') return 0; const r = aReaders()[picksN.value]; const i = c.names.indexOf(r); return (i < 0 ? 0 : i) % 8 })
const slots = computed(() => { mode.value; picksN.value; const rd = aReaders(); return ASK_POS.map((p, i) => ({ pos: p.zh, ask: p.ask, reader: rd[i] || '', filled: i < picksN.value })) })
function fanPick(j) {
  if (fanAt.value >= 0 || mode.value !== 'afan' || picksN.value >= ASK_POS.length) return
  fanAt.value = j
  haptic('medium')
  setTimeout(() => {
    if (mode.value !== 'afan') { fanAt.value = -1; return }
    oAskPick(j)
    fanAt.value = -1
    if (O.cur && O.cur.st === 'aread') { selPick.value = -1; setTimeout(() => { if (mode.value === 'afan') { mode.value = 'aread'; top() } }, 420) }
  }, 460)
}
// 三张牌：翻开了的给牌面
const trio = computed(() => {
  const c = O.cur
  if (!c || c.m !== 'a') return []
  const rd = aReaders()
  return ASK_POS.map((p, i) => { const x = c.picks[i]; const card = x && BY_ID[x.id]; return { pos: p.zh, reader: rd[i] || '', open: !!card && (i < c.flip || c.st === 'aend'), r: x ? x.r : 0, vars: card ? orbVars(card) : '', art: card ? artOf(card.id) : '', zh: card ? card.zh : '' } })
})
// 下面读的是哪一张：点过哪张就是哪张，不然是最后翻开的那张
const sel = computed(() => (selPick.value >= 0 && selPick.value < flipN.value ? selPick.value : flipN.value - 1))
function selT(i) { if (i < flipN.value) { selPick.value = i; haptic() } }
const selCard = computed(() => {
  const c = O.cur, i = sel.value
  if (!c || c.m !== 'a' || i < 0) return null
  const x = c.picks[i], card = x && BY_ID[x.id]
  if (!card) return null
  const m = card.ms[x.v] || card.ms[0], p = ASK_POS[i]
  const sp = String(card.sp).split(/\s*·\s*/).filter(Boolean)
  return {
    pos: p.zh, en: p.en, ask: p.ask, hint: x.r ? REV_HINT : p.hint, reader: aReaders()[i] || '', r: x.r, zh: card.zh, tag: card.tag, ta: card.s === 'g' ? '她' : '它',
    sp, spRow: sp.join('').length <= 8, lines: cardLines('or-' + card.id + '-' + x.v, m.m, { small: true }).lines,
    sh: cardLines('or-' + card.id + '-sh', card.sh, { small: true }).lines, she: card.she,
  }
})
// 翅膀那一张的肯定语，读完以后说给问者自己听
const wing = computed(() => {
  const c = O.cur
  const x = c && c.m === 'a' ? c.picks[ASK_POS.length - 1] : null
  const card = x && BY_ID[x.id]
  if (!card) return null
  const m = card.ms[x.v] || card.ms[0]
  return { alines: cardLines('or-' + card.id + '-' + x.v + 'a', m.a, { small: true }).lines, ae: m.ae }
})
function flip() {
  haptic()
  const before = flipN.value
  oFlip()
  selPick.value = -1
  if (O.cur && O.cur.st === 'aend') { askQ.value = oAskNoteNow(); mode.value = 'aend'; top() }
  else if (flipN.value !== before) top()
}
function seeAsk(i) {
  const at = askAt(i)
  if (!at) return
  seeAt.value = at; seeFrom.value = mode.value; mode.value = 'see'; top()
}
const askInput = (e) => { askQ.value = String((e && e.detail && e.detail.value) || ''); oAskNote(askQ.value) }
function askNext() { haptic(); oAskNext(); askQ.value = ''; resetHold(); mode.value = 'aq'; top() }
function askDone() { haptic(); oEnd(); toDoor(); uni.showToast({ title: '收好了，在「收到过的信」里', icon: 'none' }) }

// ----- 牌面 -----
const note = ref(''), noteFoc = ref(false)
const noteFull = computed(() => Array.from(note.value).length >= NOTE_MAX)
const noteInput = (e) => { note.value = String((e && e.detail && e.detail.value) || ''); oNote(note.value) }
const seeAt = ref(null) // 从记录里点开的是哪一张：{ k, i }
const seeFrom = ref('log')
// 现在要画的这一张：刚翻开的（card），或者记录里的（see）
const view = computed(() => {
  if (mode.value === 'card') {
    const c = O.cur, card = oCard()
    return c && card ? { card, v: c.v, who: c.m === 't' ? oWho() : '', table: c.m === 't', ro: false, note: '', at: 0 } : null
  }
  if (mode.value === 'see' && seeAt.value) {
    const x = drawAt(seeAt.value.k, seeAt.value.i)
    // 今晚这一桌里点开的（gal）：就是刚才抽的，不写日期
    // 无声之问里的一张：带着它的位、是不是倒过来；从这三张牌点开的，不写日期
    const ask = x && x.g.m === 'a'
    return x ? { card: x.card, v: x.d.v, who: x.d.n, table: x.g.m === 't', ro: true, note: x.d.note, at: seeFrom.value === 'log' ? x.d.at : 0, ask, p: ask ? x.d.p : -1, r: ask ? x.d.r : 0 } : null
  }
  return null
})
// 放进只有一项的列表里：换了牌，这一块整个重画，翻牌的动画才会再走一遍
const faces = computed(() => {
  const w = view.value
  if (!w) return []
  const c = w.card, v = c.ms[w.v] ? w.v : 0, m = c.ms[v], s = SUITS[c.s] || SUITS.c
  // 记录里的牌，不是今天抽的：「今天」换成「那天」
  const old = w.ro && !!w.at && new Date(w.at).toDateString() !== new Date().toDateString()
  const day = (t) => (old ? t.replace('今天', '那天') : t)
  // 一个人抽的：那一问要是说到了一桌人，用另写的那一句（ks）
  const solo = !w.table && !!c.ks
  // 它代表的三样：短的排成一行，长的一样一行
  const sp = String(c.sp).split(/\s*·\s*/).filter(Boolean)
  return [{
    key: mode.value + c.id + v + (w.at || ''), vars: orbVars(c), art: artOf(c.id),
    // 星一粒一粒亮起来（每粒晚一点）
    stars: ring(c.n).map((st, i) => st + ';animation-delay:' + (0.5 + i * 0.07).toFixed(2) + 's'),
    who: w.who, lead: w.ask ? '的「' + ASK_POS[w.p].zh + '」' : day(w.who ? s.lead2 : s.lead), zh: c.zh, py: c.py, en: c.en, tag: c.tag, te: c.te,
    lines: cardLines('or-' + c.id + '-' + v, m.m, { small: true }).lines, enl: enLines(m.e, 20),
    alines: cardLines('or-' + c.id + '-' + v + 'a', m.a, { small: true }).lines, ae: m.ae,
    src: c.f, q: c.q, t: c.t, ta: c.s === 'g' ? '她' : '它', sp, spRow: sp.join('').length <= 8,
    // 拼音和英文名并排放不下的（名字长），上下放
    pyLong: c.py.length * 16 + c.en.length * 13 > 480,
    // 牌下面的小字：小邀请一行最多 18 个字，那一问 17 个（字比牌面上的小，一行放得下更多）
    d: cardLines('or-' + c.id + '-' + v + 'd', m.d, { small: true, max: 18 }).lines, k: cardLines('or-' + c.id + (solo ? '-ks' : '-k'), solo ? c.ks : c.k, { small: true, max: 17 }).lines,
    sen: s.en, sname: s.name,
    table: w.table, ro: w.ro, old, note: w.note, date: w.ro && w.at ? dateLine(new Date(w.at)) : '',
    ask: !!w.ask, pos: w.ask ? ASK_POS[w.p].zh : '', posEn: w.ask ? ASK_POS[w.p].en : '', posAsk: w.ask ? ASK_POS[w.p].ask : '',
    rev: !!w.r, sh: w.r ? cardLines('or-' + c.id + '-sh', c.sh, { small: true }).lines : [], she: c.she,
  }]
})
const face = computed(() => faces.value[0] || null)
// 一个人：收下这封信（已经记在「收到过的信」里了），回门厅
function keep() {
  haptic()
  const solo = O.cur && O.cur.m === 's'
  oEnd()
  toDoor()
  if (solo) uni.showToast({ title: '收好了，在「收到过的信」里', icon: 'none' })
}
function again() { haptic(); oAgain(); resetHold(); mode.value = 'hold'; top() }
function next() { haptic(); oNext(); restore() }
function stopRound() { if (oGal()) { mode.value = 'gal'; top() } }

// ----- 今晚这一桌 -----
const round = computed(() => (O.cur ? O.cur.round : []).map((r) => { const c = BY_ID[r.id]; const m = c.ms[r.v] || c.ms[0]; return { n: r.n, id: r.id, vars: orbVars(c), art: artOf(c.id), zh: c.zh, tag: c.tag, a: m.a } }))
function seeRound(i) {
  const c = O.cur, r = c && c.round[i]
  const g = r ? O.log.find((x) => x.k === c.k) : null
  if (!g) return
  let at = -1
  g.draws.forEach((d, j) => { if (d.id === r.id && d.n === r.n) at = j })
  if (at < 0) return
  seeAt.value = { k: g.k, i: at }; seeFrom.value = 'gal'; mode.value = 'see'; top()
}

// ----- 收到过的信 -----
const groups = computed(() => O.log.map((g) => {
  const draws = g.draws.map((d, i) => { const c = BY_ID[d.id]; const m = c.ms[d.v] || c.ms[0]; return { key: g.k + '-' + i + d.id, i, vars: orbVars(c), art: artOf(c.id), zh: c.zh, tag: c.tag, a: m.a, n: g.m === 't' || g.m === 'a' ? d.n : '', note: d.note, pos: g.m === 'a' ? ASK_POS[d.p].zh : '', r: g.m === 'a' && d.r ? 1 : 0 } })
  // 一个人抽的：新的在上面；一桌人的：照抽的顺序
  return { k: g.k, date: dateLine(new Date(g.at || 0)), names: g.m === 't' ? g.who.join('、') : g.m === 'a' ? '无声之问 · ' + g.who.join('、') : '', draws: g.m === 's' ? draws.reverse() : draws }
}))
function toLog() { logFrom.value = ['card', 'gal', 'aend'].includes(mode.value) ? mode.value : 'door'; mode.value = 'log'; top() }
function closeLog() {
  if (fromPast.value) { if (getCurrentPages().length > 1) uni.navigateBack(); else { fromPast.value = false; toDoor() } return }
  // 回到来的地方；那一次要是已经不在了（比如记录里那张被删了），回门厅
  if ((logFrom.value === 'card' && oCard() && O.cur.st === 'card') || (logFrom.value === 'gal' && O.cur && O.cur.st === 'gal')) { mode.value = logFrom.value; top() }
  else if (logFrom.value === 'aend' && O.cur && O.cur.m === 'a' && O.cur.st === 'aend') { askQ.value = oAskNoteNow(); mode.value = 'aend'; top() } else toDoor()
}
function seeLog(k, i) { seeAt.value = { k, i }; seeFrom.value = 'log'; mode.value = 'see'; top() }
function closeSee() {
  const f = seeFrom.value
  if ((f === 'aread' || f === 'aend') && O.cur && O.cur.m === 'a' && O.cur.st === f) { if (f === 'aend') askQ.value = oAskNoteNow(); mode.value = f; top(); return }
  mode.value = f === 'gal' && O.cur && O.cur.st === 'gal' ? 'gal' : 'log'; top()
}
function dropSee() {
  const at = seeAt.value
  if (!at) return
  uni.showModal({ title: '删掉这一张？', content: '只是从这台手机上删掉，删了就找不回来了。', confirmText: '删掉', cancelText: '留着', success: (res) => { if (res.confirm) { dropDraw(at.k, at.i); seeAt.value = null; mode.value = 'log'; top() } } })
}
onShareAppMessage(() => ({ title: 'WRMTHS · 山海来信', path: '/pages/oracle/index' }))
</script>

<style>
/* 山海来信这一页自己的摆放。底色、字、按钮、卡、纸条都在 App.vue（星空那种光线叫 th-sky） */

/* ───── 那团光：一圈十二粒星，中间一粒珠 ─────
   门厅上它是静的（星慢慢转，珠慢慢呼吸）；静一静那一步按住它，星从正上方起一粒一粒亮起来 */
.or-embw { display: flex; justify-content: center; flex-shrink: 0; }
.or-well { position: relative; width: 420rpx; height: 420rpx; flex-shrink: 0; }
.or-well.rest { width: 28vh; height: 28vh; max-width: 420rpx; max-height: 420rpx; min-width: 200rpx; min-height: 200rpx; }
.or-wr { position: absolute; left: 0; top: 0; width: 100%; height: 100%; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--line); }
.or-wr.in { left: 15%; top: 15%; width: 70%; height: 70%; opacity: .55; }
.or-wk { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.or-well.rest .or-wk { animation: or-spin 120s linear infinite; }
.or-tk { position: absolute; width: 8rpx; height: 8rpx; margin: -4rpx 0 0 -4rpx; border-radius: 50%; background: var(--faint); transition: background-color .35s ease, box-shadow .35s ease, transform .35s ease; }
.or-tk.hi { background: var(--acc); box-shadow: 0 0 12rpx 1rpx rgba(220,192,138,.55); }
.or-tk.on { background: #f6e3b4; box-shadow: 0 0 16rpx 3rpx rgba(220,192,138,.85); transform: scale(1.5); }
.or-pw { position: absolute; left: 31%; top: 31%; width: 38%; height: 38%; animation: or-breathe 5s ease-in-out infinite alternate; }
.or-glow { position: absolute; left: -70%; top: -70%; width: 240%; height: 240%; border-radius: 50%; background: radial-gradient(circle at 50% 50%, rgba(220,192,138,.62) 0%, rgba(220,192,138,.2) 36%, rgba(220,192,138,0) 66%); opacity: .3; transition: opacity .14s linear, transform .14s linear; }
.or-pearl { position: absolute; left: 0; top: 0; width: 100%; height: 100%; border-radius: 50%; background: radial-gradient(circle at 34% 28%, #fffaf0 0%, #eedcb4 32%, #bb9d6c 72%, #7c6850 100%); box-shadow: inset 0 0 0 1px rgba(255,255,255,.22), 0 10rpx 40rpx rgba(0,0,0,.3); transition: transform .3s ease; }
.or-well.live { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.or-well.press .or-pearl { transform: scale(.94); }
.or-well.done .or-pearl { transform: scale(1.06); }
@keyframes or-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes or-breathe { from { transform: scale(1); } to { transform: scale(1.05); } }

/* ───── 门厅 ───── */
.or-sp { min-height: 8rpx; }
.or-gm { margin-top: 46rpx; }
.or-hero { margin-top: 34rpx; letter-spacing: .26em; padding-left: .26em; line-height: 1.3; white-space: nowrap; }
.or-en { margin-top: 20rpx; font-family: var(--f-en); font-style: italic; font-size: 25rpx; line-height: 1.5; letter-spacing: .03em; color: var(--soft); white-space: nowrap; }
.or-intro { margin-top: 30rpx; font-size: 24rpx; line-height: 1.8; letter-spacing: .06em; }
/* 矮屏（16:9 的手机）：那团光按剩下的高度收小、上下收紧，门厅一屏放得下。
   880rpx = 这一页除了顶上一行和那团光以外的东西加起来的高度（量出来的，留了一点余量） */
@media (max-height: 740px) {
  .or-well.rest { width: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - 880rpx); height: calc(100vh - var(--nav, 64px) - env(safe-area-inset-bottom) - 880rpx); max-width: 28vh; max-height: 28vh; }
  .or-gm { margin-top: 2rpx; }
  /* 静一静那一屏（一桌人的时候上面还有「轮到谁」）：那团光小一圈，上下收紧 */
  .or-well.live { width: 348rpx; height: 348rpx; }
  .or-hw { margin-top: 36rpx; }
  .or-hs { margin-top: 28rpx; }
  .or-turn { margin-bottom: 20rpx; }
}

/* ───── 一桌人 ───── */
.or-top { margin-top: 72rpx; }
.or-t { margin: 20rpx 0 16rpx; }
.or-pre { display: flex; flex-wrap: wrap; justify-content: center; margin: 36rpx -10rpx 0; }
.or-pi { display: flex; flex-direction: column; align-items: center; width: 108rpx; margin: 0 4rpx 20rpx; }
.or-pn { font-size: 20rpx; color: var(--soft); margin-top: 8rpx; max-width: 108rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ───── 静一静、翻牌 ───── */
.or-turn { margin: 0 0 30rpx; }
.or-hp { margin-top: 14rpx; }
.or-hw { margin-top: 60rpx; }
.or-hs { margin-top: 48rpx; min-height: 48rpx; font-family: var(--f-zh); font-size: 27rpx; line-height: 48rpx; letter-spacing: .2em; padding-left: .2em; color: var(--soft); white-space: nowrap; transition: color .3s ease; }
.or-hs.on { color: var(--acc); }
.or-pc { display: inline-block; min-width: 3.1em; margin-left: .5em; text-align: left; font-size: 29rpx; letter-spacing: .04em; }
.or-deal { display: flex; justify-content: center; margin-top: 76rpx; }
/* 一张扣着的牌：外面那层慢慢浮，里面那层管点中以后浮起来、亮一下 */
.or-bkw { width: 194rpx; height: 318rpx; margin: 0 9rpx; flex-shrink: 0; animation: or-float 4.8s ease-in-out infinite alternate; transition: opacity .45s ease; }
.or-bkw.b1 { animation-delay: -1.6s; }
.or-bkw.b2 { animation-delay: -3.2s; }
.or-bkw.off { opacity: .2; }
.or-bk { position: relative; width: 100%; height: 100%; border-radius: 18rpx; background: linear-gradient(158deg, #232b44 0%, #151b2d 62%, #1a1d2b 100%); box-shadow: inset 0 0 0 1px rgba(220,192,138,.42), 0 26rpx 54rpx rgba(0,0,0,.38); transition: transform .5s cubic-bezier(.2,.7,.2,1), box-shadow .5s ease; }
.or-bk::before { content: ""; position: absolute; left: 12rpx; top: 12rpx; right: 12rpx; bottom: 12rpx; border-radius: 10rpx; border: 1px solid rgba(220,192,138,.2); }
.or-bkr { position: absolute; left: 50%; top: 50%; width: 84rpx; height: 84rpx; margin: -42rpx 0 0 -42rpx; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(220,192,138,.55); }
.or-bks { position: absolute; width: 6rpx; height: 6rpx; margin: -3rpx 0 0 -3rpx; border-radius: 50%; background: #dcc08a; box-shadow: 0 0 8rpx 1rpx rgba(220,192,138,.6); }
.or-bkd { position: absolute; left: 50%; top: 50%; width: 14rpx; height: 14rpx; margin: -7rpx 0 0 -7rpx; border-radius: 50%; background: radial-gradient(circle at 36% 30%, #fffaf0 0%, #dcc08a 60%, #a88a5c 100%); box-shadow: 0 0 18rpx 2rpx rgba(220,192,138,.45); }
.or-bkw.on .or-bk { transform: translateY(-30rpx) scale(1.06); box-shadow: inset 0 0 0 1px #dcc08a, 0 0 70rpx rgba(220,192,138,.42), 0 34rpx 60rpx rgba(0,0,0,.4); }
@keyframes or-float { from { transform: translateY(6rpx); } to { transform: translateY(-10rpx); } }

/* ───── 牌面 ─────
   压在牌沿上的是这张牌的星图：一团光（三种颜色取自原文），外面一圈星（几粒取自原文里的数） */
.or-date { margin-top: 40rpx; }
/* 这张牌是一块实的夜色（别的卡是半透明的）：字多，后面的星不透上来 */
.or-card { margin-top: 148rpx; padding-bottom: 36rpx; background: linear-gradient(180deg, #1a2033 0%, #151a2a 100%); }
.calm .stars { opacity: .5; }
.or-card.dated { margin-top: 136rpx; }
.or-card .med { height: 208rpx; margin-top: -104rpx; }
.or-em { position: relative; width: 208rpx; height: 208rpx; flex-shrink: 0; }
.or-disc { position: absolute; left: 0; top: 0; width: 100%; height: 100%; border-radius: 50%; background: var(--bg); box-shadow: inset 0 0 0 1px var(--line); }
.or-orb { border-radius: 50%; background: radial-gradient(circle at 33% 27%, rgba(255,252,244,.9) 0%, rgba(255,252,244,0) 30%), radial-gradient(circle at 28% 30%, rgba(var(--o1),1) 0%, rgba(var(--o1),0) 70%), radial-gradient(circle at 76% 76%, rgba(var(--o3),1) 0%, rgba(var(--o3),0) 72%), rgb(var(--o2)); box-shadow: inset 0 0 0 1px rgba(255,255,255,.16), 0 0 44rpx rgba(var(--o1),.28); }
.or-em .or-orb { position: absolute; left: 15%; top: 15%; width: 70%; height: 70%; }
.or-card .med.art { height: 300rpx; margin-top: -150rpx; }
.or-em.art { width: 300rpx; height: 300rpx; }
.or-glow { position: absolute; left: 6%; top: 6%; width: 88%; height: 88%; border-radius: 50%; background: radial-gradient(circle at 50% 46%, rgba(var(--o1),.26) 0%, rgba(var(--o2),.12) 42%, rgba(var(--o2),0) 70%); }
.or-img { position: absolute; left: 8%; top: 8%; width: 84%; height: 84%; animation: or-art 1.2s ease both; }
.or-big { position: relative; width: 600rpx; height: 600rpx; margin: 20rpx auto 12rpx; }
.or-bimg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.or-mini.art { border-radius: 50%; background: var(--bg); box-shadow: inset 0 0 0 1px var(--line); }
.or-mimg { position: absolute; left: 8%; top: 8%; width: 84%; height: 84%; }
@keyframes or-art { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: none; } }
.or-st { position: absolute; width: 8rpx; height: 8rpx; margin: -4rpx 0 0 -4rpx; border-radius: 50%; background: #f1dcab; box-shadow: 0 0 12rpx 2rpx rgba(220,192,138,.75); animation: or-star .7s ease both; }
@keyframes or-star { from { opacity: 0; transform: scale(.2); } to { opacity: 1; transform: none; } }
.or-card .to .n { margin-left: 0; }
.or-name { margin-top: 10rpx; font-family: var(--f-big); font-size: 92rpx; line-height: 1.24; letter-spacing: .16em; padding-left: .16em; white-space: nowrap; }
.or-py { margin-top: 10rpx; display: flex; align-items: baseline; justify-content: center; color: var(--soft); white-space: nowrap; }
.or-pyt { font-family: var(--f-ui); font-size: 23rpx; letter-spacing: .14em; }
.or-ene { font-family: var(--f-en); font-style: italic; font-size: 25rpx; letter-spacing: .04em; margin-left: 1.1em; padding-left: 1.1em; border-left: 1px solid var(--line); line-height: 1.2; }
.or-py.st { flex-direction: column; align-items: center; }
.or-py.st .or-ene { margin: 10rpx 0 0; padding-left: 0; border-left: 0; }
.or-tag { margin-top: 34rpx; font-family: var(--f-zh); font-size: 28rpx; line-height: 1.5; letter-spacing: .2em; padding-left: .2em; color: var(--acc); }
.or-te { margin-top: 4rpx; font-family: var(--f-en); font-style: italic; font-size: 24rpx; line-height: 1.5; color: var(--soft); }
.or-rule { width: 44rpx; height: 1px; background: var(--faint); margin-top: 42rpx; flex-shrink: 0; }
.or-m { margin-top: 40rpx; }
.or-card .qe { margin-top: 24rpx; }
.or-al { margin-top: 50rpx; padding-top: 44rpx; position: relative; }
.or-al::before { content: ""; position: absolute; left: 50%; top: 0; width: 44rpx; height: 1px; margin-left: -22rpx; background: var(--faint); }
.or-al .lab { color: var(--faint); }
.or-a { margin-top: 16rpx; font-family: var(--f-zh); font-size: 36rpx; line-height: 1.6; letter-spacing: .06em; color: var(--acc); }
.or-ae { margin-top: 6rpx; font-family: var(--f-en); font-style: italic; font-size: 26rpx; line-height: 1.5; color: var(--soft); }
.or-k { margin-top: 52rpx; }
.or-src { font-family: var(--f-zh); font-size: 21rpx; letter-spacing: .2em; color: var(--faint); line-height: 1.6; }

/* ───── 牌下面：它的故事 ───── */
.or-sec { margin-top: 84rpx; }
.or-quo { margin-top: 30rpx; padding: 34rpx 36rpx 28rpx; }
.or-qt { font-family: var(--f-zh); font-size: 30rpx; line-height: 1.85; letter-spacing: .06em; text-align: justify; }
.or-qf { margin-top: 16rpx; text-align: right; font-family: var(--f-zh); font-size: 21rpx; letter-spacing: .14em; color: var(--faint); line-height: 1.6; }
.or-tell { margin: 30rpx 6rpx 0; font-family: var(--f-zh); font-size: 28rpx; line-height: 1.95; letter-spacing: .03em; color: var(--soft); text-align: justify; }
.or-sp3 { display: flex; align-items: center; justify-content: center; margin-top: 30rpx; font-family: var(--f-zh); font-size: 40rpx; line-height: 1.5; letter-spacing: .2em; white-space: nowrap; }
.or-sp3 text { padding-left: .2em; flex-shrink: 0; }
.or-spd { width: 7rpx; height: 7rpx; border-radius: 50%; background: var(--acc); margin: 0 26rpx; flex-shrink: 0; }
.or-sp3.st { display: block; text-align: center; font-size: 36rpx; line-height: 1.75; letter-spacing: .16em; }
.or-spl { padding-left: .16em; }
.or-inv, .or-ask { margin-top: 26rpx; text-align: center; font-family: var(--f-zh); font-size: 32rpx; line-height: 1.7; letter-spacing: .04em; }
.or-ask { font-size: 34rpx; }
.or-ta { margin-top: 30rpx; }
.or-saved { margin-top: 16rpx; }
.or-noted { margin-top: 30rpx; text-align: center; }
.or-nt { font-size: 30rpx; line-height: 1.6; color: var(--acc); word-break: break-word; overflow-wrap: anywhere; }
.or-foot { padding-top: 76rpx; }

/* ───── 今晚这一桌、收到过的信 ───── */
.or-rows { margin-top: 48rpx; }
.or-mini { position: relative; width: 76rpx; height: 76rpx; flex-shrink: 0; }
.or-mini .or-orb { position: absolute; left: 0; top: 0; width: 100%; height: 100%; box-shadow: inset 0 0 0 1px rgba(255,255,255,.16), 0 0 24rpx rgba(var(--o1),.22); }
.or-rn { font-size: 22rpx; line-height: 1.5; color: var(--soft); letter-spacing: .06em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.or-rc { font-family: var(--f-zh); font-size: 34rpx; line-height: 1.45; letter-spacing: .1em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.or-rt { font-size: 21rpx; color: var(--faint); letter-spacing: .1em; margin-left: 1em; }
.or-ra { margin-top: 2rpx; font-family: var(--f-zh); font-size: 25rpx; line-height: 1.55; letter-spacing: .04em; color: var(--acc); }
.or-rnote { margin-top: 6rpx; font-size: 23rpx; line-height: 1.5; color: var(--soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.or-go { width: 14rpx; height: 14rpx; border-top: 1px solid var(--soft); border-right: 1px solid var(--soft); transform: rotate(45deg); flex-shrink: 0; margin-right: 8rpx; opacity: .7; }
.or-grp { margin-top: 64rpx; }
.or-gh { display: flex; align-items: baseline; }
.or-gd { font-size: 24rpx; letter-spacing: .18em; color: var(--soft); white-space: nowrap; flex-shrink: 0; }
.or-gn { margin-left: 24rpx; font-size: 21rpx; color: var(--faint); letter-spacing: .04em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.or-rows2 { margin-top: 20rpx; }
.or-ep { margin-top: 20rpx; }
/* ───── 无声之问 ───── */
/* 切牌：三叠牌，每叠下面错开两层 */
.or-cut { margin-top: 90rpx; }
.or-pile { width: 176rpx; height: 288rpx; margin: 0 18rpx; }
.or-pile .or-bk { box-shadow: inset 0 0 0 1px rgba(220,192,138,.42), 8rpx 8rpx 0 -2rpx #151b2d, 8rpx 8rpx 0 -1rpx rgba(220,192,138,.3), 16rpx 16rpx 0 -2rpx #151b2d, 16rpx 16rpx 0 -1rpx rgba(220,192,138,.2), 0 30rpx 54rpx rgba(0,0,0,.38); }
/* 三个位：空着是虚线，轮到的那个亮着，放好了是一张扣着的牌 */
.or-slots { display: flex; justify-content: center; margin-top: 44rpx; }
.or-slot { width: 150rpx; margin: 0 12rpx; display: flex; flex-direction: column; align-items: center; }
.or-sb { position: relative; width: 96rpx; height: 156rpx; border-radius: 12rpx; border: 1px dashed rgba(220,192,138,.35); transition: border-color .3s ease, box-shadow .3s ease; }
.or-slot.now .or-sb { border-style: solid; border-color: #dcc08a; box-shadow: 0 0 30rpx rgba(220,192,138,.35); }
.or-slot.full .or-sb { border-color: transparent; }
.or-bk.sm { position: absolute; left: -1px; top: -1px; width: 96rpx; height: 156rpx; border-radius: 12rpx; animation: or-art .5s ease both; }
.or-bk.sm::before { left: 6rpx; top: 6rpx; right: 6rpx; bottom: 6rpx; border-radius: 7rpx; }
.or-sl { margin-top: 12rpx; font-family: var(--f-zh); font-size: 24rpx; line-height: 1.5; letter-spacing: .2em; padding-left: .2em; color: var(--acc); white-space: nowrap; }
.or-sr { font-size: 20rpx; line-height: 1.5; color: var(--soft); max-width: 150rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.or-ft { margin: 40rpx 0 0; }
.or-fq { margin-top: 12rpx; }
/* 摊开的一排牌：扇形 */
.or-fan { position: relative; width: 100%; height: 330rpx; margin-top: 44rpx; flex-shrink: 0; }
.or-fc { position: absolute; top: 24rpx; width: 132rpx; height: 216rpx; transform-origin: 50% 130%; transition: opacity .4s ease; }
.or-fc .or-bkr { width: 60rpx; height: 60rpx; margin: -30rpx 0 0 -30rpx; }
.or-fc.on .or-bk { transform: translateY(-44rpx) scale(1.08); box-shadow: inset 0 0 0 1px #dcc08a, 0 0 60rpx rgba(220,192,138,.42), 0 30rpx 56rpx rgba(0,0,0,.4); }
.or-fc.off { opacity: .4; }
/* 三张牌：扣着的、翻开的（倒过来的那张，画也倒过来） */
.or-at { margin-top: 48rpx; }
.or-trio { display: flex; justify-content: center; align-items: flex-start; margin-top: 36rpx; }
.or-tc { width: 196rpx; margin: 0 6rpx; display: flex; flex-direction: column; align-items: center; }
.or-tc .or-bk { width: 150rpx; height: 246rpx; }
.or-tf { position: relative; width: 170rpx; height: 246rpx; border-radius: 18rpx; background: linear-gradient(180deg, #1a2033 0%, #151a2a 100%); box-shadow: inset 0 0 0 1px rgba(220,192,138,.42), 0 20rpx 44rpx rgba(0,0,0,.34); animation: or-art .8s ease both; }
.or-tf .or-glow { left: 0; top: 18%; width: 100%; height: 64%; }
.or-tf .or-orb { position: absolute; left: 20%; top: 29%; width: 60%; height: 41.5%; }
.or-timg { position: absolute; left: 5%; top: 18%; width: 90%; height: 64%; }
.or-tf.rev .or-timg { transform: rotate(180deg); }
.or-tc.sel .or-tf { box-shadow: inset 0 0 0 1px #dcc08a, 0 0 44rpx rgba(220,192,138,.38); }
.or-rv { margin-left: .4em; font-size: 20rpx; color: var(--soft); letter-spacing: .1em; }
.or-tn { font-family: var(--f-zh); font-size: 24rpx; line-height: 1.5; color: var(--soft); white-space: nowrap; }
.or-trio.sm { margin-top: 44rpx; }
.or-trio.sm .or-tc { width: 168rpx; }
.or-trio.sm .or-tf { width: 128rpx; height: 186rpx; }
.or-read { margin-top: 56rpx; text-align: center; }
.or-rq { margin-top: 18rpx; font-family: var(--f-zh); font-size: 30rpx; line-height: 1.7; letter-spacing: .04em; color: var(--soft); }
.or-rname { margin-top: 30rpx; font-family: var(--f-big); font-size: 72rpx; line-height: 1.3; letter-spacing: .16em; padding-left: .16em; white-space: nowrap; }
.or-read .or-tag { margin-top: 12rpx; }
.or-hint { margin-top: 48rpx; padding: 26rpx 30rpx; font-family: var(--f-zh); font-size: 27rpx; line-height: 1.8; letter-spacing: .03em; text-align: left; }
.or-story { margin-top: 24rpx; justify-content: center; }
.or-intro2 { margin-top: 70rpx; line-height: 1.9; }
.or-wing { margin-top: 46rpx; }
.or-aq { margin-top: 40rpx; width: 100%; }
.or-em.rev .or-img { animation-name: or-artr; transform: rotate(180deg); }
@keyframes or-artr { from { opacity: 0; transform: rotate(180deg) scale(.96); } to { opacity: 1; transform: rotate(180deg); } }
@media (prefers-reduced-motion: reduce) { .or-wk, .or-pw, .or-bkw, .or-st, .or-img, .or-tf, .or-bk.sm { animation: none !important; } }
</style>
