// Screenshots at 390/728/1240 px in Chromium and WebKit -> docs/screens/
// Also saves the share PNG and builds public/og.png (1200x630).
import { chromium, webkit } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { serve } from './serve.mjs';

const OUT = new URL('../docs/screens/', import.meta.url);
await mkdir(OUT, { recursive: true });
const { server, url } = await serve();
const STEP = 66, ang = i => (-90 + 72 * i) * Math.PI / 180;
const settle = page => page.waitForFunction(() => document.documentElement.dataset.settled === '1', null, { polling: 50, timeout: 8000 }).catch(() => {});
const toScreen = (page, i, lv) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.getElementById('chart').getScreenCTM()); return [p.x, p.y]; }, [Math.cos(ang(i)) * lv * STEP, Math.sin(ang(i)) * lv * STEP]);

for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await engine.launch();
  for (const w of [390, 728, 1240]) {
    const h = w === 390 ? 844 : w === 728 ? 1024 : 800;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, acceptDownloads: true });
    const page = await ctx.newPage();
    await page.goto(url + '/'); await settle(page);
    await page.screenshot({ path: new URL(`${name}-${w}-landing.png`, OUT).pathname });
    const [x0, y0] = await toScreen(page, 0, 3); const [x1, y1] = await toScreen(page, 0, 4.2);
    await page.mouse.move(x0, y0); await page.mouse.down();
    for (let k = 1; k <= 6; k++) await page.mouse.move(x0 + (x1 - x0) * k / 6, y0 + (y1 - y0) * k / 6);
    await page.waitForTimeout(400);
    await page.screenshot({ path: new URL(`${name}-${w}-drag.png`, OUT).pathname });
    await page.mouse.up(); await page.waitForTimeout(900);
    await page.goto(url + '/?s=24353'); await settle(page); await page.waitForTimeout(300);
    await page.screenshot({ path: new URL(`${name}-${w}-ghost.png`, OUT).pathname, fullPage: true });
    if (name === 'chromium' && w === 390) {
      const dl = page.waitForEvent('download');
      await page.click('#share');
      await writeFile(new URL('share-image.png', OUT), await readFile(await (await dl).path()));
    }
    await ctx.close();
  }
  await browser.close();
}

// og.png: the landing at 1200x630
{
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, bypassCSP: true });
  const page = await ctx.newPage();
  await page.goto(url + '/?s=43232'); await settle(page);
  await page.addStyleTag({ content: '.hint,.top,footer,.side{display:none!important}.stage{align-content:center;min-height:630px;margin-inline:72px;padding:0;grid-template-areas:"head chart"}h1{font-size:118px}.chart{max-width:540px}' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: new URL('../public/og.png', import.meta.url).pathname });
  await browser.close();
}
server.close();
console.log('screens written');
