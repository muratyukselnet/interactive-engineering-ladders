// Smoke test: drag -> URL state -> reload restores -> share image, plus overlay and bad input.
// Usage: node tests/smoke.mjs [chromium|webkit]   (BASE_URL=https://... to test a deployed site)
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { serve } from './serve.mjs';

const engineName = process.argv[2] || 'chromium';
const engine = { chromium, webkit }[engineName];
const STEP = 66;
const ang = i => (-90 + 72 * i) * Math.PI / 180;
const chartPt = (i, level) => [Math.cos(ang(i)) * level * STEP, Math.sin(ang(i)) * level * STEP];
const AX = { technology: 0, system: 1, people: 2, process: 3, influence: 4 };

let srv = null, base = process.env.BASE_URL;
if (!base) { srv = await serve(); base = srv.url; }
const browser = await engine.launch();
const problems = [];
let passed = 0;
const step = (name) => { passed++; console.log(`  ok ${passed} ${name}`); };

function watch(page) {
  page.on('console', m => { if (m.type() === 'error' && !(m.location().url || '').includes('/nope')) problems.push(`console: ${m.text()}`); });
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  // WebKit cancels in-flight font fetches when a test navigates away; that is not a site error.
  page.on('requestfailed', r => { const e = r.failure()?.errorText || ''; if (!/cancel|abort/i.test(e)) problems.push(`requestfailed: ${r.url()} ${e}`); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('/nope')) problems.push(`http ${r.status()}: ${r.url()}`); });
}
async function settled(page) {
  for (let i = 0; i < 100; i++) {
    if (await page.evaluate(() => document.documentElement.dataset.settled === '1')) return;
    await page.waitForTimeout(50);
  }
  throw new Error('animation never settled');
}
async function screen(page, x, y) {
  return page.evaluate(([x, y]) => {
    const m = document.getElementById('chart').getScreenCTM();
    const p = new DOMPoint(x, y).matrixTransform(m);
    return [p.x, p.y];
  }, [x, y]);
}
async function dragAxis(page, axis, from, to) {
  const [x0, y0] = await screen(page, ...chartPt(AX[axis], from));
  const [x1, y1] = await screen(page, ...chartPt(AX[axis], to));
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let k = 1; k <= 8; k++) await page.mouse.move(x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8);
  await page.mouse.up();
  await settled(page);
}
const shapeParam = page => new URL(page.url()).searchParams.get('s');
const values = page => page.$$eval('.handle', hs => hs.map(h => h.getAttribute('aria-valuenow')).join(''));

async function newPage(ctxOpts = {}, init) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true, ...ctxOpts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  watch(page);
  return { ctx, page };
}

console.log(`smoke (${engineName}) against ${base}`);
try {
  // 1. Core loop: drag, keyboard, tap; URL state; reload restores.
  {
    const { ctx, page } = await newPage({}, () => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
    await page.goto(base + '/');
    await settled(page);
    assert.equal(await values(page), '33222');
    assert.equal(new URL(page.url()).search, '', 'clean landing URL');
    step('default shape 33222, clean URL');

    await dragAxis(page, 'technology', 3, 5.1);
    assert.equal(shapeParam(page), '53222');
    assert.match(await page.textContent('#chart'), /creates/);
    step('drag technology corner to level 5 -> ?s=53222, label "creates"');

    await page.focus('[data-axis=system]');
    await page.keyboard.press('ArrowDown');
    await settled(page);
    assert.equal(shapeParam(page), '52222');
    assert.equal(await page.getAttribute('[data-axis=system]', 'aria-valuetext'), 'designs, 2 of 5');
    step('keyboard ArrowDown on system slider -> 52222');

    const [tx, ty] = await screen(page, ...chartPt(AX.people, 4));
    await page.mouse.click(tx, ty);
    await settled(page);
    assert.equal(shapeParam(page), '52422');
    step('tap on people axis at level 4 -> 52422');

    // sweep: start at process corner and circle through influence
    const [sx, sy] = await screen(page, ...chartPt(AX.process, 2));
    const [ex, ey] = await screen(page, ...chartPt(AX.influence, 4));
    await page.mouse.move(sx, sy); await page.mouse.down();
    for (let k = 1; k <= 12; k++) await page.mouse.move(sx + (ex - sx) * k / 12, sy + (ey - sy) * k / 12);
    await page.mouse.up(); await settled(page);
    assert.equal(shapeParam(page).slice(4), '4', 'sweep reached influence level 4');
    const afterSweep = shapeParam(page);
    step(`sweep from process into influence -> ${afterSweep}`);

    await page.reload();
    await settled(page);
    assert.equal(shapeParam(page), afterSweep);
    assert.equal(await values(page), afterSweep);
    step('reload restores the shape from the URL');

    const dl = page.waitForEvent('download');
    await page.click('#share');
    const download = await dl;
    const buf = await readFile(await download.path());
    assert.equal(buf.subarray(1, 4).toString(), 'PNG');
    assert.equal(buf.readUInt32BE(16), 1080); assert.equal(buf.readUInt32BE(20), 1350);
    assert.equal(download.suggestedFilename(), `engineering-shape-${afterSweep}.png`);
    assert.ok(buf.length > 30000, 'png has content');
    step(`share image without Web Share -> download ${download.suggestedFilename()} 1080x1350 (${buf.length} B)`);
    await ctx.close();
  }

  // 2. Web Share path gets a PNG file and the link.
  {
    const { ctx, page } = await newPage({}, () => {
      Navigator.prototype.canShare = () => true;
      Navigator.prototype.share = async d => { window.__shared = { name: d.files[0].name, type: d.files[0].type, size: d.files[0].size, text: d.text }; };
    });
    await page.goto(base + '/?s=12345');
    await settled(page);
    await page.click('#share');
    await page.waitForFunction(() => window.__shared, null, { timeout: 5000 }).catch(() => null);
    const shared = await page.evaluate(() => window.__shared);
    assert.ok(shared, 'navigator.share called');
    assert.equal(shared.type, 'image/png');
    assert.equal(shared.name, 'engineering-shape-12345.png');
    assert.ok(shared.text.endsWith('/?s=12345'));
    step('Web Share receives engineering-shape-12345.png + link');
    await ctx.close();
  }

  // 3. Overlay: a shared link opens on top of your own shape.
  {
    const { ctx, page } = await newPage({}, () => { try { localStorage.setItem('ladders.mine', '21212'); } catch {} });
    await page.goto(base + '/?s=55555');
    await settled(page);
    assert.equal(await values(page), '21212');
    assert.equal(await page.isVisible('#chip'), true);
    assert.equal(new URL(page.url()).search, '?s=21212&vs=55555');
    step('shared link 55555 shows as ghost over own shape 21212');
    await page.reload(); await settled(page);
    assert.equal(await page.isVisible('#chip'), true);
    await page.click('#unghost');
    assert.equal(new URL(page.url()).search, '?s=21212');
    assert.equal(await page.isVisible('#chip'), false);
    step('ghost survives reload; × hides it');
    await ctx.close();
  }
  {
    const { ctx, page } = await newPage();
    await page.goto(base + '/?s=44444');
    await settled(page);
    assert.equal(await page.isVisible('#chip'), false);
    await dragAxis(page, 'people', 4, 1);
    assert.equal(new URL(page.url()).search, '?s=44144&vs=44444');
    assert.equal(await page.isVisible('#chip'), true);
    step('first visit to a shared link: drag off it and the ghost appears');
    await ctx.close();
  }

  // 4. Bad and legacy input.
  {
    const { ctx, page } = await newPage();
    await page.goto(base + '/?s=9x&vs=123');
    await settled(page);
    assert.equal(await values(page), '33222');
    assert.equal(new URL(page.url()).search, '?s=33222');
    await page.goto(base + '/?technology=masters&influence=team&system=bogus');
    await settled(page);
    assert.equal(new URL(page.url()).search, '?s=43222');
    step('bad params fall back to default; 2022 links convert (?technology=masters -> 43222)');
    const r = await page.goto(base + '/nope');
    assert.equal(r.status(), 404);
    step('unknown path -> 404 page');
    await page.goto(base + '/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `horizontal overflow ${overflow}px`);
    const box = await page.evaluate(() => { const b = document.getElementById('chart').getBBox(); return [b.x, b.width]; });
    assert.ok(box[0] >= -470 && box[0] + box[1] <= 470, `chart content ${box} inside viewBox`);
    step('no horizontal overflow at 390 px; labels inside the chart');
    await ctx.close();
  }

  assert.deepEqual(problems, [], 'console/page/network problems');
  step('zero console errors, page errors and failed requests');
  console.log(`PASS ${engineName}: ${passed} checks`);
} catch (e) {
  console.error(`FAIL ${engineName} after ${passed} checks:`, e.message);
  if (problems.length) console.error(problems.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  srv?.server.close();
}
