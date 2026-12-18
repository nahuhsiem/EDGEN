// node zoom.cjs in.svg out.png x y w h   (crop in svg units, rendered at 1600 px for the 1000 box)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const [f, out, x, y, w, h] = process.argv.slice(2);
  const s = fs.readFileSync(f, 'utf8').replace('<svg ', '<svg width="1600" height="1600" ');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 1600 } });
  await p.setContent(`<body style="margin:0;background:#18204a">${s}</body>`);
  await p.screenshot({ path: out, clip: { x: x * 1.6, y: y * 1.6, width: w * 1.6, height: h * 1.6 } });
  await b.close();
})();
