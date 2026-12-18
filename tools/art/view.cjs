// node view.cjs out.png a.svg b.svg ...  : each drawing big (520) and small (150, in a medallion)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const [out, ...files] = process.argv.slice(2);
  const cells = files.map(f => {
    const s = fs.readFileSync(f, 'utf8').replace('<svg ', '<svg class="b" ');
    const t = fs.readFileSync(f, 'utf8').replace('<svg ', '<svg class="s" ');
    return `<div class="c">${s}<div class="m">${t}</div><div class="n">${f.split('/').pop()}</div></div>`;
  }).join('');
  const html = `<html><body style="margin:0;background:radial-gradient(circle at 50% 30%,#1f2a52,#0f1530);display:flex;flex-wrap:wrap;width:${files.length*560}px">
  <style>.c{width:560px;padding:20px 20px 10px;box-sizing:border-box;position:relative}.b{width:520px;height:520px}
  .m{width:170px;height:170px;border-radius:50%;background:radial-gradient(circle,#232c55,#151b3a);border:1px solid #6d6447;margin:10px auto;display:flex;align-items:center;justify-content:center}
  .s{width:150px;height:150px}.n{color:#aaa;font:14px sans-serif;text-align:center}</style>${cells}</body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: files.length * 560, height: 760 } });
  await p.setContent(html);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();
