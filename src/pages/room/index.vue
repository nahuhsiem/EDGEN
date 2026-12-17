<template>
  <view class="rm">
    <!-- 网页演示里没有云：多人房间要在微信里玩 -->
    <view v-if="!cloud" class="wrap">
      <view class="en rm-k">icebreaker<text class="zh"> · 破冰房间</text></view>
      <view class="banner">多人房间要在微信小程序里打开：每人用自己的手机，进同一个房间。</view>
      <view class="rm-acts"><text class="link" @click="home">回到首页</text></view>
    </view>

    <!-- 房间不在了 / 被请出去了 -->
    <view v-else-if="R.gone || R.kicked" class="wrap">
      <view class="en rm-k">icebreaker<text class="zh"> · 破冰房间</text></view>
      <view class="h2 rm-t">{{ R.kicked ? '你已经不在这个房间里了' : '找不到这个房间' }}</view>
      <view class="muted rm-p">{{ R.kicked ? '开房的人请你先离开了。' : '房间号不对，或者这一局已经结束两天以上了。' }}</view>
      <button class="btn rm-go" @click="home">回到首页</button>
    </view>

    <!-- 开一个房间：先放上自己的头像和名字 -->
    <view v-else-if="creating" class="wrap">
      <view class="en rm-k">icebreaker<text class="zh"> · 破冰房间</text></view>
      <view class="h2 rm-t">开一个房间</view>
      <view class="muted rm-p">每人用自己的手机进来。大家看得到谁在、轮到谁，同一张卡一起翻开。</view>
      <view class="rm-meform">
        <button class="rm-avbtn" open-type="chooseAvatar" @chooseavatar="onAvatar" @click="avatarTap">
          <image v-if="myPic" class="rm-avimg" :src="myPic" mode="aspectFill" />
          <view v-else class="rm-avph">{{ uploading ? '…' : '+' }}</view>
        </button>
        <view class="rm-avtip">{{ myPic ? '点一下换头像' : '点一下，用微信头像' }}</view>
      </view>
      <view class="label">你的名字</view>
      <input class="input rm-nick" type="nickname" :value="nick" :maxlength="NICK_LEN" placeholder="点一下，可以用微信名" @input="nickIn" @blur="nickIn" @change="nickIn" />
      <view class="label">房间叫什么（可以不写）</view>
      <input class="input" :value="title" :maxlength="TITLE_LEN" placeholder="比如：周四晚饭" @input="titleIn" />
      <view class="rm-she" @click="she = !she"><text :class="['rm-box', she && 'on']">{{ she ? '✓' : '' }}</text><text>今晚都是女生（卡上写「她」）</text></view>
      <button class="btn rm-go" :disabled="!nick || busy" @click="create">{{ busy ? '正在开…' : '开房间' }}</button>
      <view class="rm-acts"><text class="link" @click="home">回到首页</text></view>
    </view>

    <!-- 进房间：看看是谁开的，放上头像和名字 -->
    <view v-else-if="!v" class="wrap">
      <view class="en rm-k">icebreaker<text class="zh"> · 破冰房间</text></view>
      <block v-if="R.peek">
        <view class="rm-host">
          <view class="rm-av big"><image v-if="hostPic" class="rm-avi" :src="hostPic" mode="aspectFill" /><text v-else class="rm-ini">{{ ini(R.peek.hostN) }}</text></view>
          <view>
            <view class="h2 rm-t">{{ R.peek.t || (R.peek.hostN ? R.peek.hostN + ' 开的房间' : '破冰房间') }}</view>
            <view class="muted">{{ R.peek.t && R.peek.hostN ? R.peek.hostN + ' 开的房间 · ' : '' }}{{ R.peek.on }} 人在</view>
          </view>
        </view>
        <view v-if="!R.peek.open" class="banner">房间锁上了，暂时不能进。请开房的人打开一下。</view>
        <view v-else-if="R.peek.full" class="banner">房间里的人已经满了。</view>
        <block v-else>
          <view class="rm-meform">
            <button class="rm-avbtn" open-type="chooseAvatar" @chooseavatar="onAvatar" @click="avatarTap">
              <image v-if="myPic" class="rm-avimg" :src="myPic" mode="aspectFill" />
              <view v-else class="rm-avph">{{ uploading ? '…' : '+' }}</view>
            </button>
            <view class="rm-avtip">{{ myPic ? '点一下换头像' : '点一下，用微信头像' }}</view>
          </view>
          <view class="label">你的名字</view>
          <input class="input rm-nick" type="nickname" :value="nick" :maxlength="NICK_LEN" placeholder="点一下，可以用微信名" @input="nickIn" @blur="nickIn" @change="nickIn" />
          <button class="btn rm-go" :disabled="!nick || busy" @click="join">{{ busy ? '正在进…' : '进房间' }}</button>
        </block>
      </block>
      <view v-else class="muted rm-p">{{ R.net ? '连不上，等一下再试。' : '正在找房间…' }}</view>
      <view class="rm-acts"><text class="link" @click="home">回到首页</text></view>
    </view>

    <!-- 已经离开了：可以回来（uni 把一串 v-if 的条件放在一起先算，所以这里要先看 v 在不在） -->
    <view v-else-if="v && v.out" class="wrap">
      <view class="en rm-k">icebreaker<text class="zh"> · 破冰房间</text></view>
      <view class="h2 rm-t">你离开了这个房间</view>
      <view class="muted rm-p">还想回去，就点下面。</view>
      <button class="btn rm-go" :disabled="busy" @click="join">回到房间</button>
      <view class="rm-acts"><text class="link" @click="home">回到首页</text></view>
    </view>

    <!-- 在房间里 -->
    <view v-else class="wrap">
      <view class="rm-top">
        <view>
          <view class="en rm-k">{{ phaseName }}</view>
          <view class="h2 rm-t">{{ v.t || hostName + ' 的房间' }}</view>
        </view>
        <view class="rm-code" @click="showCode = !showCode"><text class="rm-cn">{{ v.code }}</text><text class="rm-cl">房间号</text></view>
      </view>
      <!-- 谁在：头像一排，不在线的淡一点 -->
      <view class="rm-who">
        <view v-for="x in people" :key="x.m" :class="['rm-av', !x.on && 'off', x.m === v.me && 'me']">
          <image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text>
        </view>
        <text class="rm-on">{{ onCount }} 人在</text>
      </view>
      <view v-if="R.net" class="rm-net">网络不太好，正在重连…</view>

      <!-- 房间号和小程序码：大厅里一直显示；游戏里点房间号才显示 -->
      <view v-if="v.ph === 'lobby' || showCode" class="rm-invite">
        <view class="rm-qrw" v-if="v.host && codePic"><image class="rm-qr" :src="codePic" mode="aspectFit" :show-menu-by-longpress="true" /></view>
        <view class="rm-inv-t">{{ v.host && codePic ? '让朋友用微信扫一扫，直接进来。' : '朋友打开小程序，点「输入房间号」，输' }}<text class="rm-inv-c">{{ v.host && codePic ? '' : ' ' + v.code }}</text></view>
        <view class="muted rm-inv-n">{{ v.open ? '朋友要先是这个小程序的体验成员，才打得开。' : '房间锁上了：新的人进不来。' }}</view>
      </view>

      <!-- ===== 大厅 ===== -->
      <block v-if="v.ph === 'lobby'">
        <view class="rm-sec">在房间里的人</view>
        <view class="rm-list">
          <view v-for="x in people" :key="x.m" class="rm-li">
            <view :class="['rm-av', !x.on && 'off']"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
            <text class="rm-ln">{{ x.n || '朋友' }}</text>
            <text v-if="x.h" class="rm-tag">开房的人</text>
            <text v-else-if="x.m === v.me" class="rm-tag">我</text>
            <text v-if="!x.on" class="rm-tag dim">不在线</text>
            <text v-if="v.host && !x.h && x.m !== v.me" class="rm-kick" @click="kick(x)">请出</text>
          </view>
        </view>
        <button v-if="v.host" class="btn rm-go" :disabled="busy" @click="start">人到齐了，开始</button>
        <view v-else class="rm-wait">等 {{ hostName }} 开始</view>
      </block>

      <!-- ===== 游戏 ===== -->
      <block v-else-if="v.ph === 'play'">
        <view class="rm-rs">
          <view v-for="(x, i) in ROUNDS" :key="x.key" :class="['rm-r', i === v.rd && 'on', v.host && 'can']" :style="i === v.rd ? 'color:' + x.c + ';border-bottom-color:' + x.c : ''" @click="pickRound(i)">
            <text class="rm-dot" :style="'background:' + x.c"></text><text>{{ x.name }}</text>
          </view>
        </view>
        <view class="rm-rk">{{ round.name }} · {{ round.note }}</view>

        <!-- 轮到谁 -->
        <view v-if="card && card.mode === 'say'" class="rm-turn">
          <view class="rm-av sm"><image v-if="speaker.src" class="rm-avi" :src="speaker.src" mode="aspectFill" /><text v-else class="rm-ini">{{ speaker.ini }}</text></view>
          <text>轮到</text><text class="rm-tn" :style="'color:' + tone.c">{{ speaker.m === v.me ? '你' : speaker.n }}</text>
        </view>
        <view v-else-if="card" class="rm-turn"><text class="rm-tn" :style="'color:' + tone.c">大家一起</text></view>

        <!-- 卡面的 key 要是字符串：v-if / v-else 自己的 key 是 0、1，撞上了网页版会把卡背当成卡面去更新 -->
        <view class="rm-card" :style="'background:' + tone.bg">
          <view v-if="card" :key="'card' + v.n" class="rm-face rm-in">
            <view class="rm-artw"><image class="rm-art" :src="kind.art" mode="aspectFill" /><text v-if="kind.by" class="rm-by">{{ kind.by }}</text></view>
            <view class="rm-kd" :style="'color:' + kind.c"><text class="rm-dot" :style="'background:' + kind.c"></text><text>{{ say(kind.name) }}</text></view>
            <view class="rm-q">{{ say(card.q) }}</view>
            <view v-if="hint" class="rm-hint">{{ hint }}</view>
          </view>
          <view v-else class="rm-back">
            <view class="rm-artw"><image class="rm-bm" :src="round.art" mode="aspectFill" /><text v-if="round.by" class="rm-by">{{ round.by }}</text></view>
            <view class="rm-bt">
              <view class="rm-bn" :style="'color:' + round.c">{{ round.name }}</view>
              <view class="rm-tap">{{ canDraw ? (left ? '点下面，抽第一张' : '这一轮的卡都抽过了') : '等 ' + speaker.n + ' 抽第一张' }}</view>
            </view>
          </view>
        </view>

        <!-- 匿名写 -->
        <block v-if="card && card.mode === 'write' && w">
          <block v-if="w.st === 'write'">
            <view v-if="!w.mine || editing" class="rm-write">
              <textarea class="rm-ta" :value="draft" :maxlength="ANS_LEN" placeholder="写一句，不显示名字" :auto-height="true" @input="draftIn" />
              <button class="btn rm-small" :disabled="!draftOk || busy" @click="sendAnswer">{{ w.mine ? '改好了' : '交上去' }}</button>
            </view>
            <view v-else class="rm-mine"><text class="muted">你写的：</text><text>{{ w.mine }}</text><text class="link rm-edit" @click="editAnswer">改一下</text></view>
            <view class="rm-done">
              <text class="muted">写好了：</text>
              <view v-for="x in doneAvs" :key="x.m" class="rm-av xs"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
              <text v-if="!doneAvs.length" class="muted">还没有人</text>
            </view>
          </block>
          <view v-else class="rm-answers">
            <view v-for="x in answers" :key="x.i" :class="['rm-ans', x.mine && 'mine']">
              <view class="rm-at">{{ x.t }}</view>
              <view v-if="w.st === 'show'" class="rm-by2">
                <view class="rm-av xs"><image v-if="x.bySrc" class="rm-avi" :src="x.bySrc" mode="aspectFill" /><text v-else class="rm-ini">{{ x.byIni }}</text></view>
                <text class="rm-byn">{{ x.mine ? '你写的' : x.byN + ' 写的' }}</text>
                <text v-if="x.right" class="rm-ok">你猜中了</text>
                <text v-else-if="x.okN" class="muted rm-okn">{{ x.okN }} 猜中了</text>
              </view>
              <view v-else-if="x.mine" class="muted rm-mytag">这是你写的</view>
              <view v-else class="rm-pick">
                <text class="muted rm-pt">你猜是谁？</text>
                <view v-for="p in x.opts" :key="p.m" :class="['rm-opt', p.sel && 'sel']" @click="guess(x, p)">
                  <view class="rm-av xs"><image v-if="p.src" class="rm-avi" :src="p.src" mode="aspectFill" /><text v-else class="rm-ini">{{ p.ini }}</text></view>
                  <text>{{ p.n }}</text>
                </view>
              </view>
            </view>
          </view>
        </block>

        <!-- 我也是 -->
        <block v-if="card && card.mode === 'metoo'">
          <button :class="['btn', 'rm-me2', !iAlso && 'ghost']" :style="iAlso ? 'background:' + kind.c + ';border-color:' + kind.c : 'color:' + kind.c + ';border-color:' + kind.c" @click="metoo">{{ iAlso ? '✓ 我也是' : '我也是' }}</button>
          <view class="rm-also">
            <view v-for="x in alsoAvs" :key="x.m" class="rm-also-i">
              <view class="rm-av sm"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
              <text class="rm-also-n">{{ x.m === v.me ? '我' : x.n }}</text>
            </view>
          </view>
        </block>

        <!-- 往下走：开房的人、轮到的人才有按钮 -->
        <block v-if="canDraw">
          <button class="btn rm-go" :style="'background:' + tone.c + ';border-color:' + tone.c" :disabled="busy || (!mainIsFlip && !left)" @click="mainTap">{{ mainLabel }}</button>
          <view v-if="card && card.mode === 'say' && left" class="rm-acts"><text class="link" @click="skip">不想答，换一张</text></view>
          <view v-if="card && card.mode === 'write' && w && w.st !== 'show' && left" class="rm-acts"><text class="link" @click="nextCard">跳过这张</text></view>
          <view v-if="!left" class="rm-acts">
            <text class="muted">这一轮的卡都抽过了。</text>
            <text v-if="v.host && nextRound" class="link rm-gap" @click="pickRound(v.rd + 1)">下一轮 · {{ nextRound.name }}</text>
            <text v-if="v.host" class="link rm-gap" @click="again">从头再抽一遍</text>
          </view>
        </block>
        <view v-else class="rm-wait">{{ waitText }}</view>
        <view class="muted rm-how">{{ how }}</view>
        <view v-if="v.host" class="rm-acts"><text class="link" @click="toEnd">去收尾 · 写给她，想加她</text></view>
      </block>

      <!-- ===== 收尾 ===== -->
      <block v-else-if="v.ph === 'end'">
        <block v-if="end && end.st === 'write'">
          <view class="rm-sec">最后，写给她</view>
          <view class="muted rm-p">每人分到一两位，各写一句具体的好话：她今晚哪句话、哪个瞬间，让你记住了。不署名，一起翻开。</view>
          <view v-for="x in toList" :key="x.m" class="rm-gift">
            <view class="rm-li">
              <view class="rm-av sm"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
              <text class="rm-ln">写给 {{ x.n }}</text>
              <text v-if="x.done && !x.editing" class="rm-tag">写好了</text>
            </view>
            <block v-if="!x.done || x.editing">
              <textarea class="rm-ta" :value="giftDraft[x.m] || ''" :maxlength="GIFT_LEN" placeholder="具体一点，比如：你说起……的时候" :auto-height="true" @input="giftIn(x.m, $event)" />
              <button class="btn rm-small" :disabled="!giftOk(x.m) || busy" @click="sendGift(x.m)">{{ x.done ? '改好了' : '交上去' }}</button>
            </block>
            <view v-else class="rm-mine"><text>{{ x.text }}</text><text class="link rm-edit" @click="editGift(x.m)">改一下</text></view>
          </view>
          <view v-if="!toList.length" class="muted rm-p">这一次没有分到你写。可以等大家写好，一起看。</view>
          <view class="rm-done">
            <text class="muted">写好了：</text>
            <view v-for="x in endDone" :key="x.m" class="rm-av xs"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
            <text v-if="!endDone.length" class="muted">还没有人</text>
          </view>
          <button v-if="v.host" class="btn rm-go" :disabled="busy" @click="flipEnd">一起翻开</button>
          <view v-else class="rm-wait">大家写好了，会一起翻开</view>
        </block>
        <block v-else>
          <view class="rm-sec">她们写给你的</view>
          <view v-for="g in got" :key="g.i" class="rm-note rm-in">{{ g.t }}</view>
          <view v-if="!got.length" class="muted rm-p">这一次没有分到人写给你。下次早点进房间，就会有。</view>
        </block>

        <!-- 想加她：两个人都点了，才互相看得到 -->
        <view class="rm-sec">想加谁的微信？</view>
        <view class="muted rm-p">点「想加她」，只有她也想加你，你们才会互相看到。没有互相点的，谁也不会知道。</view>
        <view class="rm-list">
          <view v-for="x in others" :key="x.m" class="rm-li">
            <view class="rm-av sm"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
            <text class="rm-ln">{{ x.n || '朋友' }}</text>
            <text :class="['rm-want', x.want && 'on']" @click="want(x)">{{ x.want ? '✓ 想加' + ta : '想加' + ta }}</text>
          </view>
        </view>
        <block v-if="both.length">
          <view class="rm-sec">你们都想加对方</view>
          <view v-for="x in both" :key="x.m" class="rm-both">
            <view class="rm-li">
              <view class="rm-av sm"><image v-if="x.src" class="rm-avi" :src="x.src" mode="aspectFill" /><text v-else class="rm-ini">{{ x.ini }}</text></view>
              <text class="rm-ln">{{ x.n }}</text>
            </view>
            <image v-if="x.qrSrc" class="rm-pqr" :src="x.qrSrc" mode="aspectFit" :show-menu-by-longpress="true" />
            <view v-if="x.qrSrc" class="muted">长按二维码，打开{{ ta }}的名片加好友</view>
            <view v-else class="muted">{{ ta }}还没放微信二维码，当面扫一下吧。</view>
          </view>
        </block>
        <view class="rm-myqr">
          <view class="rm-sec">我的微信二维码</view>
          <view class="muted rm-p">只给互相都想加的人看。在微信「我 → 个人资料 → 我的二维码」存一张图，放在这里。</view>
          <image v-if="myQrPic" class="rm-pqr" :src="myQrPic" mode="aspectFit" />
          <view class="rm-acts">
            <text class="link" @click="pickQr">{{ myQrPic ? '换一张' : '放上我的微信二维码' }}</text>
            <text v-if="myQrPic" class="link rm-gap" @click="removeQr">拿掉</text>
          </view>
        </view>
        <view v-if="v.host" class="rm-acts"><text class="link" @click="pickRound(v.rd)">回到游戏</text></view>
      </block>

      <!-- 开房的人：锁房间、卡上写她还是 TA -->
      <view class="rm-foot">
        <text v-if="v.host" class="link" @click="lock">{{ v.open ? '锁上房间' : '打开房间' }}</text>
        <text v-if="v.host" class="link rm-gap" @click="toggleShe">{{ v.she ? '卡上改写「TA」' : '卡上改写「她」' }}</text>
        <text class="link rm-gap" @click="leave">离开房间</text>
      </view>
      <view v-if="solo" class="rm-acts"><text class="link" @click="home">回到首页</text></view>
    </view>
  </view>
</template>

<script setup>
// 多人破冰房间（0.26 起）：大厅 → 三轮（同一张卡同时出现在每个人手机上）→ 收尾（写给她、想加她）。
// ?new=1 开一个房间；?r=房间编号、?c=房间号、扫小程序码进来的 scene=c%3D房间号，都是进房间。规矩在云上（cloudfunctions/wm/room.js）
import { ref, computed, reactive } from 'vue'
import { onLoad, onShow, onHide, onUnload, onShareAppMessage } from '@dcloudio/uni-app'
import { ROUNDS, KINDS, roomText, SHARE_ON } from '../../store/icebreak'
import { R, ME, roomOn, pic, cleanNick, setNick, setAvatar, setQr, dropQr, follow, stop, enter, openRoom, peekRoom, joinRoom, saveMeInRoom, go, drawNext, roundLeft, roomCodeImg, memOf, nameOf, inRoom, NICK_LEN, TITLE_LEN, ANS_LEN, GIFT_LEN } from '../../store/room'

const cloud = roomOn()
const creating = ref(false), busy = ref(false), uploading = ref(false), solo = ref(false), showCode = ref(false)
const nick = ref(ME.n), title = ref(''), she = ref(true)
const draft = ref(''), editing = ref(false)
const giftDraft = reactive({}), giftEdit = reactive({})
const codePic = ref('')
let shown = false // 页面正显示着（藏起来以后不再跟着房间问）

// 扫小程序码进来：scene 是没解码的 c=123456
function parseScene(s) {
  let t = String(s || '')
  try { t = decodeURIComponent(t) } catch (e) {}
  const m = /(?:^|&)c=(\d{6})/.exec(t)
  return m ? m[1] : ''
}
onLoad((q) => {
  q = q || {}
  // #ifdef MP-WEIXIN
  if (!SHARE_ON) uni.hideShareMenu({})
  // #endif
  if (!cloud) return
  const code = /^\d{6}$/.test(String(q.c || '')) ? String(q.c) : parseScene(q.scene)
  if (q.new === '1') { enter(''); creating.value = true; return }
  if (/^r[0-9a-z]{8,20}$/.test(String(q.r || ''))) { enter(q.r); peekRoom({ id: q.r }) }
  // 用房间号找到了：接着跟（门口看到的人数、锁没锁会变）
  else if (code) { enter(''); peekRoom({ code }).then(() => { if (shown && R.id && !R.gone && !R.kicked) follow(R.id) }) }
  else { enter(''); R.gone = true }
})
onShow(() => { shown = true; solo.value = getCurrentPages().length <= 1; if (cloud && R.id && !creating.value) follow(R.id) })
onHide(() => { shown = false; stop() })
onUnload(() => { shown = false; stop() })

const v = computed(() => R.v)
const ta = computed(() => (v.value && !v.value.she ? 'TA' : '她'))
const ini = (n) => (n ? Array.from(String(n))[0] : '·')
const avOf = (x) => ({ m: x.m, n: x.n || '朋友', src: pic(x.av), ini: ini(x.n), on: !!x.on, h: !!x.h, out: !!x.out })
const people = computed(() => inRoom(v.value).map(avOf))
const onCount = computed(() => people.value.filter((x) => x.on).length)
const hostName = computed(() => { const h = v.value ? v.value.mem.find((x) => x.h) : null; return h ? h.n || '开房的人' : '开房的人' })
const hostPic = computed(() => (R.peek ? pic(R.peek.hostAv) : ''))
const myPic = computed(() => pic(ME.av))
const myQrPic = computed(() => pic(ME.qr))
const phaseName = computed(() => (!v.value ? '' : v.value.ph === 'lobby' ? 'icebreaker · 等大家进来' : v.value.ph === 'end' ? 'icebreaker · 收尾' : 'icebreaker · 破冰'))

// ----- 游戏 -----
const round = computed(() => ROUNDS[(v.value && v.value.rd) || 0])
const nextRound = computed(() => (v.value ? ROUNDS[(v.value.rd || 0) + 1] || null : null))
const card = computed(() => (v.value && v.value.card) || null)
const kind = computed(() => (card.value ? KINDS[card.value.k] || KINDS.own : KINDS.own))
const tone = computed(() => (card.value ? kind.value : round.value))
const speaker = computed(() => { const x = v.value ? memOf(v.value, card.value ? card.value.a : v.value.a) : null; return x ? avOf(x) : { m: '', n: '', src: '', ini: '·' } })
const canDraw = computed(() => !!v.value && (!!v.value.host || v.value.a === v.value.me))
const left = computed(() => roundLeft(v.value))
const say = (s) => roomText(s, { b: card.value && card.value.b ? nameOf(v.value, card.value.b) : '', she: !!(v.value && v.value.she) })
const hint = computed(() => (card.value && kind.value.hint ? say(kind.value.hint) : ''))
const w = computed(() => (v.value && v.value.w) || null)
// 下一位（和云上一样：按进房的先后，跳过离开的，先找在线的）
function nextOf(m) {
  const all = v.value ? v.value.mem : [], n = all.length
  const i = all.findIndex((x) => x.m === m)
  let fb = ''
  for (let s = 1; s <= n; s++) { const x = all[(i + s + n) % n]; if (x.out) continue; if (x.on) return x.m; if (!fb) fb = x.m }
  return fb
}
const mainIsFlip = computed(() => !!card.value && card.value.mode === 'write' && !!w.value && w.value.st !== 'show')
const mainLabel = computed(() => {
  const c = card.value
  if (!c) return '抽一张'
  if (c.mode === 'write' && w.value && w.value.st === 'write') return '一起翻开'
  if (c.mode === 'write' && w.value && w.value.st === 'guess') return '揭晓'
  if (c.mode === 'say') { const nx = nextOf(c.a); return nx && nx !== c.a ? '下一位 · ' + (nx === v.value.me ? '我' : nameOf(v.value, nx)) : '下一张' }
  return '下一张'
})
const waitText = computed(() => {
  const c = card.value
  if (!c) return '等 ' + speaker.value.n + ' 抽第一张'
  if (c.mode === 'say') return '听 ' + speaker.value.n + ' 说。说完 ' + speaker.value.n + ' 会按「下一位」'
  if (c.mode === 'write' && w.value && w.value.st !== 'show') return w.value.st === 'write' ? '大家都写好了，就一起翻开' : '大家都猜完了，就揭晓'
  return '等 ' + speaker.value.n + ' 抽下一张'
})
const how = computed(() => {
  const c = card.value
  if (!c) return '三轮，一轮比一轮走心。每张卡会同时出现在每个人手机上。'
  if (c.mode === 'say') return '照着卡上做。不想答也没关系：喝一口，换一张。大家只听，不评价。'
  if (c.mode === 'write') return '答案不显示名字。猜错了也好玩：猜完揭晓，大家一起笑一笑。'
  return '点了「我也是」的人，会一起出现在下面。'
})
// 匿名写：写好了的人、答案和猜的选项
const doneAvs = computed(() => (w.value ? w.value.done.map((m) => memOf(v.value, m)).filter(Boolean).map(avOf) : []))
const draftOk = computed(() => !!draft.value.trim() && (!w.value || draft.value.trim() !== w.value.mine))
const answers = computed(() => {
  if (!w.value || !w.value.list) return []
  const my = w.value.my || {}
  const opts = people.value.filter((x) => x.m !== v.value.me)
  return w.value.list.map((a) => {
    const by = a.by ? memOf(v.value, a.by) : null
    const okN = (a.ok || []).filter((m) => m !== v.value.me).map((m) => nameOf(v.value, m)).join('、')
    return {
      i: a.i, t: a.t, mine: !!a.mine, right: !!a.by && my[a.i] === a.by,
      byN: by ? by.n || '朋友' : '', bySrc: by ? pic(by.av) : '', byIni: ini(by && by.n), okN,
      opts: opts.map((p) => ({ ...p, sel: my[a.i] === p.m })),
    }
  })
})
// 我也是
const iAlso = computed(() => !!v.value && (v.value.me2 || []).includes(v.value.me))
const alsoAvs = computed(() => (v.value ? (v.value.me2 || []).map((m) => memOf(v.value, m)).filter(Boolean).map(avOf) : []))

// ----- 收尾 -----
const end = computed(() => (v.value && v.value.end) || null)
const toList = computed(() => (end.value ? end.value.to : []).map((m) => memOf(v.value, m)).filter(Boolean).map((x) => {
  const text = (end.value.mine || {})[x.m] || ''
  return { ...avOf(x), done: !!text, text, editing: !!giftEdit[x.m] }
}))
const endDone = computed(() => (end.value ? end.value.done.map((m) => memOf(v.value, m)).filter(Boolean).map(avOf) : []))
const got = computed(() => (end.value && end.value.got) || [])
const others = computed(() => (v.value ? v.value.mem.filter((x) => x.m !== v.value.me && !(x.out && !x.n)).map((x) => ({ ...avOf(x), want: (v.value.want || []).includes(x.m) })) : []))
const both = computed(() => (v.value ? (v.value.both || []).map((b) => { const x = memOf(v.value, b.m); return x ? { ...avOf(x), qrSrc: pic(b.qr) } : null }).filter(Boolean) : []))

// ----- 我是谁 -----
const nickIn = (e) => { nick.value = cleanNick(e && e.detail ? e.detail.value : '') }
const titleIn = (e) => { title.value = e && e.detail ? String(e.detail.value || '') : '' }
async function onAvatar(e) {
  const p = e && e.detail && e.detail.avatarUrl
  if (!p) return
  uploading.value = true
  const r = await setAvatar(p)
  uploading.value = false
  if (!r.ok) return uni.showToast({ title: '头像没传上，再点一次', icon: 'none' })
  if (v.value && !v.value.out) saveMeInRoom({ av: ME.av })
}
// 网页里没有「用微信头像」：从相册选一张
function avatarTap() {
  // #ifdef H5
  uni.chooseImage({ count: 1, success: (r) => onAvatar({ detail: { avatarUrl: r.tempFilePaths[0] } }) })
  // #endif
}
function errText(r) {
  const c = r && r.code
  if (c === 'text') return '这句话发不出去，换个说法吧'
  if (c === 'locked') return '房间锁上了'
  if (c === 'full') return '房间满了'
  if (c === 'none') return '找不到这个房间'
  if (c === 'kicked') return '进不了这个房间'
  if (c === 'net' || c === 'off') return '连不上，等一下再试'
  return '没成功，再试一次'
}
const toast = (r) => uni.showToast({ title: errText(r), icon: 'none' })
async function create() {
  if (!nick.value || busy.value) return
  setNick(nick.value)
  busy.value = true
  const r = await openRoom({ t: title.value, she: she.value })
  busy.value = false
  if (!r || !r.ok) return toast(r)
  creating.value = false
  follow(r.id)
  loadCode()
}
async function join() {
  if (busy.value) return
  if (nick.value) setNick(nick.value)
  if (!ME.n) return uni.showToast({ title: '先写上你的名字', icon: 'none' })
  busy.value = true
  const r = await joinRoom({ id: R.id || undefined, code: !R.id && R.peek ? R.peek.code : undefined })
  busy.value = false
  if (!r || !r.ok) return toast(r)
  follow(r.id)
}
async function loadCode() { codePic.value = pic(await roomCodeImg()) }

// ----- 每一步 -----
async function step(p) {
  if (busy.value) return null
  busy.value = true
  const r = await p()
  busy.value = false
  if (r && r.ok === false && !['stale', 'phase', 'turn'].includes(r.code)) toast(r)
  return r
}
const start = () => step(() => go('start'))
function mainTap() {
  const c = card.value
  if (c && c.mode === 'write' && w.value && w.value.st !== 'show') return step(() => go('flip', { n: v.value.n }))
  return nextCard()
}
async function nextCard() {
  const r = await step(() => drawNext(false))
  if (r && r.code === 'empty') uni.showToast({ title: '这一轮的卡都抽过了', icon: 'none' })
  draft.value = ''; editing.value = false
}
const skip = () => step(() => drawNext(true))
function pickRound(i) {
  if (!v.value || !v.value.host || i < 0 || i >= ROUNDS.length) return
  if (v.value.ph === 'play' && i === v.value.rd && card.value === null) return
  step(() => go('round', { rd: i }))
}
const again = () => step(() => go('again'))
const draftIn = (e) => { draft.value = e && e.detail ? String(e.detail.value || '') : '' }
async function sendAnswer() {
  const t = draft.value.trim()
  if (!t) return
  const r = await step(() => go('answer', { n: v.value.n, t }))
  if (r && r.ok) { editing.value = false }
}
function editAnswer() { draft.value = (w.value && w.value.mine) || ''; editing.value = true }
const guess = (a, p) => step(() => go('guess', { n: v.value.n, i: a.i, m: p.m }))
const metoo = () => step(() => go('metoo', { n: v.value.n, on: !iAlso.value }))
function toEnd() {
  uni.showModal({ title: '去收尾？', content: '大家各写一句话给分到的人，然后选想加谁的微信。还可以回到游戏。', confirmText: '去收尾', cancelText: '再玩会', success: (res) => { if (res.confirm) step(() => go('end')) } })
}
const giftIn = (m, e) => { giftDraft[m] = e && e.detail ? String(e.detail.value || '') : '' }
const giftOk = (m) => !!String(giftDraft[m] || '').trim()
async function sendGift(m) {
  const t = String(giftDraft[m] || '').trim()
  if (!t) return
  const r = await step(() => go('gift', { to: m, t }))
  if (r && r.ok) giftEdit[m] = false
}
function editGift(m) { const x = toList.value.find((y) => y.m === m); giftDraft[m] = x ? x.text : ''; giftEdit[m] = true }
const flipEnd = () => step(() => go('flip', { n: v.value.n }))
const want = (x) => step(() => go('want', { m: x.m, on: !x.want }))
async function pickQr() {
  uni.chooseImage({
    count: 1, sizeType: ['original'], sourceType: ['album'],
    success: async (res) => {
      const p = res && res.tempFilePaths && res.tempFilePaths[0]
      if (!p) return
      uploading.value = true
      const r = await setQr(p)
      uploading.value = false
      if (!r.ok) return uni.showToast({ title: '没传上，再试一次', icon: 'none' })
      saveMeInRoom({ qr: ME.qr })
    },
  })
}
function removeQr() { dropQr(); saveMeInRoom({ qr: '' }) }
function kick(x) {
  uni.showModal({ title: '请 ' + x.n + ' 离开？', content: '请出以后，这个微信号进不了这个房间。', confirmText: '请出', cancelText: '算了', success: (res) => { if (res.confirm) step(() => go('kick', { m: x.m })) } })
}
const lock = () => step(() => go('lock', { lock: !!v.value.open }))
const toggleShe = () => step(() => go('she', { she: !v.value.she }))
function leave() {
  uni.showModal({ title: '离开房间？', content: '离开以后，用房间号还能回来。', confirmText: '离开', cancelText: '留下', success: (res) => { if (res.confirm) step(() => go('leave')) } })
}
const home = () => { stop(); uni.reLaunch({ url: '/pages/ice/index' }) }
onShareAppMessage(() => {
  const x = v.value
  if (!x) return { title: '来玩破冰游戏', path: '/pages/ice/index' }
  return { title: (x.t || '破冰房间') + '：进来一起玩', path: '/pages/room/index?r=' + x.id }
})
</script>

<style>
/* 多人破冰房间：和破冰卡一样暖、软（奶油底、圆角、每类卡一种颜色） */
.rm { min-height: 100vh; background: #fbf6f1; color: #4a3b3d; }
.rm .wrap { padding-bottom: 120rpx; }
.rm-k { font-size: 22rpx; letter-spacing: 4rpx; color: #b07a7f; padding-top: 24rpx; }
.rm-t { margin-top: 8rpx; color: #4a3b3d; }
.rm-p { margin: 12rpx 0 8rpx; line-height: 1.7; }
.rm .input { background: #fff; border-radius: 20rpx; border: 1px solid #eadfd8; padding: 18rpx 24rpx; }
.rm .btn { border-radius: 999rpx; background: #c4707a; border-color: #c4707a; color: #fff; }
.rm .btn.ghost { background: transparent; }
.rm .link { color: #9a5f68; border-bottom-color: #9a5f68; }
.rm-go { margin-top: 40rpx; }
.rm-small { margin-top: 16rpx; line-height: 72rpx; font-size: 24rpx; letter-spacing: 4rpx; }
.rm-acts { text-align: center; margin: 28rpx 0 8rpx; }
.rm-gap { margin-left: 32rpx; }
.rm-she { display: flex; align-items: center; gap: 16rpx; margin: 28rpx 0 8rpx; font-size: 26rpx; color: #6e5c5e; }
.rm-box { width: 36rpx; height: 36rpx; line-height: 36rpx; text-align: center; border: 1px solid #c9a9ac; border-radius: 10rpx; font-size: 24rpx; color: #fff; background: #fff; }
.rm-box.on { background: #c4707a; border-color: #c4707a; }
/* 头像 */
.rm-meform { display: flex; flex-direction: column; align-items: center; margin: 40rpx 0 8rpx; }
.rm-avbtn { width: 168rpx; height: 168rpx; padding: 0; margin: 0; border-radius: 50%; overflow: hidden; background: #f4ebe4; border: 0; line-height: 168rpx; }
.rm-avbtn::after { border: none; }
.rm-avimg { width: 168rpx; height: 168rpx; display: block; }
.rm-avph { font-size: 60rpx; color: #c9a9ac; line-height: 168rpx; text-align: center; }
.rm-avtip { margin-top: 14rpx; font-size: 24rpx; color: #9a8a86; }
.rm-av { width: 64rpx; height: 64rpx; border-radius: 50%; overflow: hidden; background: #f1dcd6; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border: 3rpx solid #fbf6f1; box-sizing: border-box; }
.rm-av.big { width: 112rpx; height: 112rpx; }
.rm-av.sm { width: 56rpx; height: 56rpx; }
.rm-av.xs { width: 44rpx; height: 44rpx; border-width: 2rpx; }
.rm-av.off { opacity: .35; }
.rm-av.me { border-color: #c4707a; }
.rm-avi { width: 100%; height: 100%; display: block; }
.rm-ini { font-family: var(--f-title); font-size: 26rpx; color: #8e4f58; }
.rm-host { display: flex; gap: 24rpx; align-items: center; margin: 32rpx 0 8rpx; }
/* 顶上：房间名、房间号、谁在 */
.rm-top { display: flex; justify-content: space-between; align-items: flex-end; }
.rm-code { text-align: right; padding-bottom: 8rpx; }
.rm-cn { display: block; font-family: var(--f-num); font-size: 40rpx; letter-spacing: 4rpx; color: #4a3b3d; }
.rm-cl { font-size: 20rpx; color: #9a8a86; letter-spacing: 4rpx; }
.rm-who { display: flex; align-items: center; flex-wrap: wrap; gap: 8rpx; margin: 24rpx 0 8rpx; }
.rm-who .rm-av { margin-right: -14rpx; }
.rm-on { margin-left: 28rpx; font-size: 24rpx; color: #6e5c5e; }
.rm-net { font-size: 22rpx; color: #b0605f; margin: 8rpx 0; }
.rm-invite { background: #fff; border-radius: 28rpx; padding: 28rpx 32rpx; margin: 24rpx 0 8rpx; text-align: center; }
.rm-qrw { display: flex; justify-content: center; }
.rm-qr { width: 300rpx; height: 300rpx; }
.rm-inv-t { font-size: 26rpx; margin-top: 8rpx; }
.rm-inv-c { font-family: var(--f-num); font-size: 34rpx; letter-spacing: 4rpx; color: #8e4f58; }
.rm-inv-n { margin-top: 8rpx; }
/* 名单 */
.rm-sec { font-family: var(--f-title); font-size: 32rpx; margin: 48rpx 0 12rpx; color: #4a3b3d; }
.rm-list { margin: 8rpx 0; }
.rm-li { display: flex; align-items: center; gap: 20rpx; padding: 14rpx 0; }
.rm-ln { flex: 1; font-size: 28rpx; }
.rm-tag { font-size: 22rpx; color: #a85a64; letter-spacing: 2rpx; }
.rm-tag.dim { color: #b0a5a3; }
.rm-kick { font-size: 22rpx; color: #9a8a86; margin-left: 12rpx; }
.rm-wait { text-align: center; margin: 40rpx 0 8rpx; color: #8f7f80; font-size: 26rpx; letter-spacing: 2rpx; }
/* 三轮 */
.rm-rs { display: flex; gap: 44rpx; margin: 32rpx 0 8rpx; }
.rm-r { display: flex; align-items: center; gap: 12rpx; color: #a8999a; font-size: 26rpx; letter-spacing: 4rpx; padding-bottom: 8rpx; border-bottom: 2px solid transparent; }
.rm-r.on { color: #4a3b3d; }
.rm-dot { display: inline-block; width: 16rpx; height: 16rpx; border-radius: 50%; }
.rm-rk { font-size: 22rpx; letter-spacing: 4rpx; color: #a8999a; margin: 14rpx 0 18rpx; }
.rm-turn { display: flex; align-items: center; gap: 14rpx; font-size: 28rpx; color: #6e5c5e; margin: 0 0 18rpx; }
.rm-tn { font-family: var(--f-title); font-size: 40rpx; }
/* 卡 */
.rm-card { border-radius: 36rpx; overflow: hidden; min-height: 560rpx; display: flex; flex-direction: column; box-sizing: border-box; box-shadow: 0 16rpx 40rpx rgba(150, 100, 100, 0.12); }
.rm-face { display: flex; flex-direction: column; flex: 1; }
.rm-artw { position: relative; }
.rm-art { width: 100%; height: 260rpx; display: block; }
.rm-by { position: absolute; right: 22rpx; bottom: 14rpx; font-size: 18rpx; letter-spacing: 2rpx; color: rgba(255, 255, 255, 0.88); text-shadow: 0 1rpx 6rpx rgba(0, 0, 0, 0.5); }
.rm-kd { display: flex; align-items: center; gap: 12rpx; font-size: 24rpx; letter-spacing: 6rpx; margin: 32rpx 44rpx 0; }
.rm-q { font-family: var(--f-title); font-size: 40rpx; line-height: 1.65; color: #4a3b3d; margin: 20rpx 44rpx 0; }
.rm-hint { font-size: 24rpx; color: #8f7f80; margin: 22rpx 44rpx 40rpx; line-height: 1.6; }
.rm-back { flex: 1; display: flex; flex-direction: column; }
.rm-bm { width: 100%; height: 420rpx; display: block; }
.rm-bt { padding: 28rpx 44rpx 40rpx; text-align: center; }
.rm-bn { font-family: var(--f-title); font-size: 44rpx; letter-spacing: 12rpx; }
.rm-tap { margin-top: 10rpx; font-size: 24rpx; color: #8f7f80; letter-spacing: 4rpx; }
/* 匿名写 */
.rm-write { margin-top: 28rpx; }
.rm-ta { width: 100%; min-height: 120rpx; background: #fff; border-radius: 20rpx; border: 1px solid #eadfd8; padding: 20rpx 24rpx; box-sizing: border-box; font-size: 28rpx; line-height: 1.6; }
.rm-mine { margin-top: 28rpx; background: #fff; border-radius: 20rpx; padding: 20rpx 24rpx; line-height: 1.7; }
.rm-edit { margin-left: 16rpx; }
.rm-done { display: flex; align-items: center; flex-wrap: wrap; gap: 10rpx; margin-top: 24rpx; }
.rm-answers { margin-top: 28rpx; }
.rm-ans { background: #fff; border-radius: 24rpx; padding: 24rpx 28rpx; margin-bottom: 20rpx; }
.rm-ans.mine { background: #fdf8f4; }
.rm-at { font-family: var(--f-title); font-size: 32rpx; line-height: 1.6; }
.rm-mytag { margin-top: 8rpx; }
.rm-pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; margin-top: 14rpx; }
.rm-pt { width: 100%; }
.rm-opt { display: flex; align-items: center; gap: 8rpx; padding: 6rpx 16rpx 6rpx 6rpx; border-radius: 999rpx; border: 1px solid #eadfd8; font-size: 24rpx; }
.rm-opt.sel { border-color: #5d8b8c; background: #e9f2f1; color: #3f6c6d; }
.rm-by2 { display: flex; align-items: center; gap: 12rpx; margin-top: 12rpx; flex-wrap: wrap; }
.rm-byn { font-size: 24rpx; color: #6e5c5e; }
.rm-ok { font-size: 22rpx; color: #3f6c6d; background: #e9f2f1; border-radius: 999rpx; padding: 2rpx 14rpx; }
.rm-okn { font-size: 22rpx; }
/* 我也是 */
.rm-me2 { margin-top: 32rpx; }
.rm-also { display: flex; flex-wrap: wrap; gap: 20rpx; margin-top: 24rpx; }
.rm-also-i { display: flex; flex-direction: column; align-items: center; width: 96rpx; }
.rm-also-n { font-size: 20rpx; color: #6e5c5e; margin-top: 6rpx; max-width: 96rpx; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.rm-how { margin: 32rpx 0 8rpx; line-height: 1.8; }
/* 收尾 */
.rm-gift { background: #fff; border-radius: 24rpx; padding: 16rpx 28rpx 24rpx; margin: 20rpx 0; }
.rm-note { background: #fff; border-radius: 24rpx; padding: 28rpx 32rpx; margin: 20rpx 0; font-family: var(--f-title); font-size: 32rpx; line-height: 1.7; box-shadow: 0 10rpx 30rpx rgba(150, 100, 100, 0.08); }
.rm-want { font-size: 24rpx; color: #a85a64; border: 1px solid #e3c3c6; border-radius: 999rpx; padding: 6rpx 22rpx; }
.rm-want.on { background: #c4707a; color: #fff; border-color: #c4707a; }
.rm-both { background: #fff; border-radius: 24rpx; padding: 16rpx 28rpx 28rpx; margin: 20rpx 0; text-align: center; }
.rm-both .rm-li { text-align: left; }
.rm-pqr { width: 360rpx; height: 360rpx; margin: 12rpx auto; display: block; }
.rm-myqr { margin-top: 24rpx; }
.rm-foot { text-align: center; margin: 64rpx 0 8rpx; }
.rm-in { animation: rm-in 0.6s ease-out both; }
@keyframes rm-in { from { opacity: 0; transform: translateY(12rpx); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .rm-in { animation: none; } }
</style>
