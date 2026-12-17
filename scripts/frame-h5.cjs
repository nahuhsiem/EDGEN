// 网页演示的外壳，在 `uni build` 之后运行（见 package.json 的 build:h5）。
//
// 这个应用是按手机屏幕设计的。直接在电脑或平板的宽窗口里打开，看到的不是手机上的样子。
// 所以这里把构建结果拆成两份：
//   app.html    应用本身，就是 uni 构建出来的 index.html
//   index.html  入口。窄窗口（手机）里照常直接运行应用；
//               宽窗口里不启动应用，而是把 app.html 放进一台画出来的手机里：
//               顶上有状态栏，右上角有微信小程序都会带的胶囊按钮，和真机上看到的布局一致。
//               页面和真机一样铺到状态栏底下（状态栏是透明的，只有时间和图标），所以整屏的光是连着的
const fs = require('fs')
const path = require('path')

const dir = path.join(__dirname, '..', 'dist', 'build', 'h5')
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')

const entryTag = html.match(/[ \t]*<script type="module"[^>]*\ssrc="([^"]+)"[^>]*><\/script>/)
if (!entryTag) throw new Error('frame-h5: 在 index.html 里没找到应用的入口脚本')
if (!html.includes(entryTag[0] + '\n') || !html.includes('  </head>') || !html.includes('  </body>')) throw new Error('frame-h5: index.html 的结构和预期不一样')
const entry = entryTag[1]

// 宽到放得下一台手机、也够高，才用外框；横过来的手机（很宽但很矮）仍然直接运行
const MIN_WIDTH = 600
const MIN_HEIGHT = 600
// 已经用了外框之后，窗口窄到这个宽度以下（就是一台手机的宽度）就撤掉外框、直接运行
const LEAVE_BELOW = 480
// 打开的那一刻窗口还没有大小时，最多等这么久再决定
const WAIT_SIZE_MS = 1500
// 外框里的页面这么久还没动静，就当它打不开，退回直接运行
const GIVE_UP_MS = 6000

// 屏幕宽 390。高度在 700（比例偏方的手机）到 844（现在常见的全面屏）之间：
// 窗口矮的时候先把屏幕变短，实在放不下再整台等比缩小，免得字缩到看不清
const SCREEN_W = 390
const SCREEN_H_MAX = 844
const SCREEN_H_MIN = 700
// 窗口不够高时，尽量让整台手机不小于原大小的这个比例
const KEEP_SCALE = 0.86
const BEZEL = 9
// 状态栏的高度；胶囊按钮的大小和位置按微信在 iPhone 上的数值
const STATUS_H = 44
const CAPSULE_W = 87
const CAPSULE_H = 32
const CAPSULE_RIGHT = 7
const CAPSULE_TOP = STATUS_H + 7
// 外框上下要留给说明文字和边距的高度、左右留的边距
const ROOM_Y = 64
const ROOM_X = 32
// 页面顶部比这个亮度暗，状态栏和胶囊就换成浅色图标
const DARK_BELOW = 140

// app.html：告诉外层「我打开了」，之后随时报告页面最顶上是什么颜色，外层状态栏的图标跟着换深浅。
// 还告诉应用状态栏有多高（window.__wmTop）：页面铺到状态栏底下，顶上那一行自己往下让（见 src/store/ui.js 的 navBox）
const report = `<script>
      (function () {
        if (window.parent === window) return
        window.__wmTop = ${STATUS_H}
        function say(m) { try { window.parent.postMessage(m, '*') } catch (e) {} }
        say({ withMoon: 'ready' })
        var last = ''
        function tone() {
          var r = 255, g = 255, b = 255
          try {
            // 顶部中间那一点上叠着的所有东西，从最底下往上按透明度叠出实际看到的颜色
            var els = document.elementsFromPoint(Math.round(window.innerWidth / 2), 3)
            for (var i = els.length - 1; i >= 0; i--) {
              var m = String(getComputedStyle(els[i]).backgroundColor).match(/[\\d.]+/g)
              if (!m || m.length < 3) continue
              var a = m.length > 3 ? parseFloat(m[3]) : 1
              if (!a) continue
              r += (m[0] - r) * a
              g += (m[1] - g) * a
              b += (m[2] - b) * a
            }
          } catch (e) {}
          var c = [Math.round(r), Math.round(g), Math.round(b)].join(',')
          if (c !== last) { last = c; say({ withMoon: 'tone', rgb: c }) }
        }
        setInterval(tone, 250)
      })()
    </script>`
// 替换内容一律用函数给出，免得里面的 $ 被 replace 当成特殊写法
fs.writeFileSync(path.join(dir, 'app.html'), html.replace('  </head>', () => `    ${report}\n  </head>`))

const stageStyle = `    <style>
      .wm-stage { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 2147483000; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; background: #e9e5e0; }
      .wm-slot { position: relative; flex: none; }
      .wm-phone { position: absolute; top: 0; left: 0; box-sizing: content-box; width: ${SCREEN_W}px; height: ${SCREEN_H_MAX}px; transform-origin: 0 0; border: ${BEZEL}px solid #17141a; border-radius: 38px; overflow: hidden; isolation: isolate; background: #17141a; color: #1b1b1b; box-shadow: 0 28px 64px rgba(48, 30, 36, .22), 0 2px 8px rgba(0, 0, 0, .2); }
      .wm-phone.wm-night { color: #ffffff; }
      .wm-status { position: absolute; z-index: 1; top: 0; left: 0; right: 0; height: ${STATUS_H}px; box-sizing: border-box; padding: 6px 26px 0 32px; display: flex; align-items: center; justify-content: space-between; pointer-events: none; transition: color .3s; font: 600 15px/1 -apple-system, "SF Pro Text", "Helvetica Neue", "PingFang SC", sans-serif; letter-spacing: .01em; }
      .wm-status svg { display: block; fill: currentColor; }
      .wm-sys { display: flex; align-items: center; gap: 6px; }
      .wm-phone iframe { position: absolute; top: 0; left: 0; display: block; width: 100%; height: 100%; border: 0; background: #17121a; }
      .wm-capsule { position: absolute; z-index: 1; top: ${CAPSULE_TOP}px; right: ${CAPSULE_RIGHT}px; box-sizing: border-box; width: ${CAPSULE_W}px; height: ${CAPSULE_H}px; display: flex; align-items: center; border: 1px solid rgba(0, 0, 0, .1); border-radius: ${CAPSULE_H / 2}px; background: rgba(255, 255, 255, .6); pointer-events: none; }
      .wm-capsule span { flex: 1; display: flex; align-items: center; justify-content: center; }
      .wm-capsule i { flex: none; width: 1px; height: 18px; background: rgba(0, 0, 0, .14); }
      .wm-capsule svg { display: block; fill: currentColor; }
      .wm-night .wm-capsule { border-color: rgba(255, 255, 255, .25); background: rgba(0, 0, 0, .15); }
      .wm-night .wm-capsule i { background: rgba(255, 255, 255, .3); }
      .wm-cap { font: 500 11px/1 -apple-system, "PingFang SC", "Helvetica Neue", sans-serif; letter-spacing: .28em; padding-left: .28em; color: #9a918c; }
    </style>
`

// 状态栏右边的信号、无线网、电池，和胶囊里的「更多」「关闭」
const ICONS = {
  signal: '<svg width="17" height="11" viewBox="0 0 17 11"><rect y="7" width="3" height="4" rx=".7"/><rect x="4.7" y="4.8" width="3" height="6.2" rx=".7"/><rect x="9.3" y="2.4" width="3" height="8.6" rx=".7"/><rect x="14" width="3" height="11" rx=".7"/></svg>',
  wifi: '<svg width="16" height="11" viewBox="0 0 16 11"><path d="M1.3 4.1a9.5 9.5 0 0 1 13.4 0M3.8 6.6a6 6 0 0 1 8.4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="9.3" r="1.4"/></svg>',
  battery: '<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="19" height="8" rx="1.9"/><path d="M24 4.1v3.8c.8-.3 1.4-1 1.4-1.9S24.8 4.4 24 4.1z" opacity=".45"/></svg>',
  more: '<svg width="20" height="8" viewBox="0 0 20 8"><circle cx="3" cy="4" r="1.7"/><circle cx="10" cy="4" r="2.7"/><circle cx="17" cy="4" r="1.7"/></svg>',
  close: '<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6.9" fill="none" stroke="currentColor" stroke-width="2.3"/><circle cx="9" cy="9" r="2.6"/></svg>',
}

const stage = `    <script>
      (function () {
        // 直接运行应用：就是 uni 构建出来的那一行入口脚本
        function startApp() {
          var s = document.createElement('script')
          s.type = 'module'
          s.crossOrigin = 'anonymous'
          s.src = '${entry}'
          document.head.appendChild(s)
        }

        // 这一层不运行应用，把 app.html 放进画出来的手机里
        function startFrame() {
          function el(tag, cls, inner) {
            var e = document.createElement(tag)
            if (cls) e.className = cls
            if (inner) e.innerHTML = inner
            return e
          }
          var stage = el('div', 'wm-stage')
          var slot = el('div', 'wm-slot')
          var phone = el('div', 'wm-phone')
          var status = el('div', 'wm-status', '<span class="wm-time"></span><span class="wm-sys">${ICONS.signal}${ICONS.wifi}${ICONS.battery}</span>')
          status.setAttribute('aria-hidden', 'true')
          var frame = el('iframe')
          frame.title = 'WRMTHS'
          frame.src = './app.html' + (location.hash || '')
          var capsule = el('div', 'wm-capsule', '<span>${ICONS.more}</span><i></i><span>${ICONS.close}</span>')
          capsule.setAttribute('aria-hidden', 'true')
          var cap = el('div', 'wm-cap')
          cap.textContent = 'WRMTHS · 手机预览'
          phone.appendChild(status)
          phone.appendChild(frame)
          phone.appendChild(capsule)
          slot.appendChild(phone)
          stage.appendChild(slot)
          stage.appendChild(cap)
          document.body.appendChild(stage)

          // 状态栏上的时间用现在的时间
          var time = status.firstChild
          function tick() {
            var d = new Date(), m = d.getMinutes()
            time.textContent = d.getHours() + ':' + (m < 10 ? '0' : '') + m
          }
          tick()
          var clock = setInterval(tick, 15000)

          // 手机连边框的大小：先定屏幕多高，放不下再等比缩小
          var W = ${SCREEN_W + BEZEL * 2}
          function fit() {
            // 窗口其实只有手机那么宽（一开始量到的大小不对，或者被拖窄了）：外框没有意义，撤掉
            if (window.innerWidth > 0 && window.innerWidth < ${LEAVE_BELOW}) return leave()
            var room = window.innerHeight - ${ROOM_Y}
            var screenH = Math.max(${SCREEN_H_MIN}, Math.min(${SCREEN_H_MAX}, Math.round(room / ${KEEP_SCALE}) - ${BEZEL * 2}))
            var H = screenH + ${BEZEL * 2}
            var s = Math.min(1, room / H, (window.innerWidth - ${ROOM_X}) / W)
            phone.style.height = screenH + 'px'
            slot.style.width = W * s + 'px'
            slot.style.height = H * s + 'px'
            phone.style.transform = 'scale(' + s + ')'
          }

          var opened = false
          function hear(e) {
            if (e.source !== frame.contentWindow || !e.data) return
            if (e.data.withMoon === 'ready') opened = true
            if (e.data.withMoon === 'tone' && /^\\d+,\\d+,\\d+$/.test(e.data.rgb)) {
              // 页面是深色的时候，状态栏和胶囊的图标换成浅色
              var c = e.data.rgb.split(',')
              // 页面背后的底色也跟着换，缩放后页面边上那一线才不会露出别的颜色
              frame.style.backgroundColor = 'rgb(' + e.data.rgb + ')'
              var night = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 < ${DARK_BELOW}
              phone.className = night ? 'wm-phone wm-night' : 'wm-phone'
            }
          }

          // 撤掉外框，改成直接运行
          function leave() {
            window.removeEventListener('resize', fit)
            window.removeEventListener('message', hear)
            clearInterval(clock)
            clearTimeout(giveUp)
            stage.parentNode.removeChild(stage)
            startApp()
          }

          window.addEventListener('resize', fit)
          window.addEventListener('message', hear)
          // 外框里的页面一直没动静，就当它打不开
          var giveUp = setTimeout(function () { if (!opened) leave() }, ${GIVE_UP_MS})
          fit()
        }

        function sized() { return window.innerWidth > 0 && window.innerHeight > 0 }
        var begun = false
        function begin() {
          if (begun) return
          begun = true
          window.removeEventListener('resize', whenSized)
          if (window.innerWidth >= ${MIN_WIDTH} && window.innerHeight >= ${MIN_HEIGHT}) startFrame()
          else startApp()
        }
        function whenSized() { if (sized()) begin() }
        if (sized()) return begin()
        // 窗口还没有大小（页面还没显示出来）：等它有了大小再决定，最多等一会儿
        window.addEventListener('resize', whenSized)
        setTimeout(begin, ${WAIT_SIZE_MS})
      })()
    </script>`

// 入口脚本从 <head> 里拿掉（由下面的脚本决定要不要运行它），外框的脚本放在 <body> 的最后
const shell = html
  .replace(entryTag[0] + '\n', '')
  .replace('  </head>', () => stageStyle + '  </head>')
  .replace('  </body>', () => stage + '\n  </body>')
fs.writeFileSync(path.join(dir, 'index.html'), shell)
console.log('frame-h5: index.html 加了手机外框，应用本身在 app.html')
