// node sheet.cjs out.png c|g : every drawing of one suit in a grid with its name (from the deck)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [out, suit] = process.argv.slice(2);
  const { ORACLE } = await import(path.resolve(__dirname, '../../src/store/oracle-deck.js'));
  const cards = ORACLE.filter((c) => c.s === suit);
  const cols = suit === 'c' ? 6 : 4;
  const cells = cards.map((c, i) => `<div class="c"><div class="d">${fs.readFileSync(path.join(__dirname, 'out', c.id + '.svg'), 'utf8')}</div><div class="n"><b>${i + 1}</b>${c.zh}</div><div class="e">${c.en}</div></div>`).join('');
  const W = cols * 420 + 80;
  const title = suit === 'c' ? '山海来信 · 神兽 32 张 · 原创金色线描' : '山海来信 · 女神 16 张 · 原创金色线描';
  const html = `<html><head><meta charset="utf-8"><style>
  body{margin:0;background:radial-gradient(circle at 50% 20%,#1f2a52,#0d1230);width:${W}px;font-family:"Noto Serif CJK SC","Songti SC",serif;color:#ead29b}
  h1{font-weight:300;letter-spacing:.3em;text-align:center;font-size:40px;margin:56px 0 8px}.sub{text-align:center;color:#9aa3c8;font-size:20px;margin-bottom:30px}
  .g{display:flex;flex-wrap:wrap;padding:0 40px 50px}.c{width:420px;padding:10px 20px 26px;box-sizing:border-box;text-align:center}
  .d svg{width:380px;height:380px}.n{font-size:30px;letter-spacing:.2em}.n b{font-weight:300;color:#7d86ad;font-size:18px;margin-right:12px;letter-spacing:0}.e{color:#9aa3c8;font-size:17px;font-style:italic;margin-top:4px}
  </style></head><body><h1>${title}</h1><div class="sub">按古书原文画；画里星星的数目和牌上一样（羲和是十个太阳，常羲是十二个月亮）</div><div class="g">${cells}</div></body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: 800 } });
  await p.setContent(html);
  await p.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 88 });
  await b.close();
})();
