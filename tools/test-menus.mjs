// Même serveur local et même installation Playwright que test-nav.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const origin = 'http://127.0.0.1:8000';
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(origin + '/') ? r.continue() : r.abort());
  await page.addInitScript(() => {
    localStorage.setItem('critical.install.v1', '{"never":true}');
    localStorage.setItem('critical.intro.v1', '1');
    localStorage.setItem('critical.shoptuto.v1', '{"done":true}');
  });
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('critical.forage.v2')));
  const ready = () => page.locator('#splash').waitFor({state:'detached'});
  await page.goto(origin);
  await ready();
  assert.equal((await state()).theme, 'base');
  await page.locator('#mn-tutx').waitFor();
  assert.equal(await page.locator('#ob,#ins').count(),0);
  assert.equal((await state()).flame.count,1);
  await page.locator('#mn-tutx').tap();
  assert.equal((await state()).tut,1);
  await page.locator('#mn-back').tap();
  const preview = page.locator('#bowl-news canvas');
  await preview.waitFor();
  assert.ok(await preview.evaluate(c => {
    const x = c.getContext('2d');
    return x.getImageData(c.width/2,c.height-24,1,1).data[3]>0 &&
      x.getImageData(34,c.height-34,1,1).data[3]===0;
  }), 'Le fond du bol est arrondi dans la présentation');
  await page.locator('#bowl-news .bowl-play').tap();
  assert.ok(await page.evaluate(()=>window.__mine.G.bowl));
  await page.locator('#mn-back').tap();
  await page.reload();
  await ready();
  assert.equal(await page.locator('#bowl-news').count(),0);
  // Un joueur déjà passé par la v148 doit aussi recevoir le nouveau décor.
  await page.evaluate(() => localStorage.setItem('critical.forage.v2', JSON.stringify({
    tut:1, season:1, eco:1, quartzGranted:true, themes:{base:1,quartz:1}, theme:'quartz'
  })));
  await page.reload();
  await ready();
  assert.equal((await state()).theme, 'base');
  assert.equal((await state()).themes.quartz, 1);
  // Ancienne sauvegarde avec un autre décor acheté et équipé.
  await page.evaluate(() => localStorage.setItem('critical.forage.v2', JSON.stringify({
    tut:1, season:1, eco:1, best:456, dust:1234, themes:{base:1,braise:1}, theme:'braise'
  })));
  await page.reload();
  await ready();
  await page.locator('#bowl-news .bowl-close').tap();
  const after = await state();
  assert.equal(after.theme, 'base');
  assert.deepEqual(after.themes, {base:1,braise:1,quartz:1});
  assert.equal(after.dust, 1234 + 100);
  assert.equal(after.best, 456);
  const tap = selector => page.locator(selector).tap();
  await tap('#b-set2');
  assert.equal(await page.locator('#o-thn').textContent(), 'Nébuleuse');
  await tap('#o-theme');
  await page.locator('.sh-th > div').filter({hasText:'Braise'}).locator('button').tap();
  await page.reload();
  await ready();
  assert.equal((await state()).theme, 'braise');
  assert.equal((await state()).dust, 1234 + 100);
  await tap('.hm-deck');
  await tap('#mn-help');
  assert.equal(await page.locator('#mn-lad canvas').count(), 13);
  await tap('#mn-cxb');
  // Fermer seulement le Codex, même lorsque les animations sont réduites.
  const grip = page.locator('#mn-m-codex .swipe-grip');
  await grip.waitFor();
  const box = await grip.boundingBox();
  await page.mouse.move(box.x+box.width/2, box.y+10);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2, box.y+140, {steps:5});
  await page.mouse.up();
  await page.locator('#mn-m-codex').waitFor({state:'hidden',timeout:2500});
  assert.ok(await page.locator('#mn-m-help').isVisible());
  await tap('#mn-hok');
  assert.equal(await page.locator('#mn-m-help').isVisible(), false);
  await page.evaluate(() => window.__mine.F.drop(window.__mine.G, 5));
  await tap('#mn-back');
  const saved = () => page.evaluate(() => localStorage.getItem('critical.genese.run'));
  const run = await saved();
  assert.ok(run);
  await tap('[data-mode=daily]');
  await tap('.hm-deck');
  await page.locator('.flight').waitFor({state:'detached'});
  const seed = await page.evaluate(() => window.__mine.G.seed);
  const win = async seconds => {
    await page.evaluate(t => {
      const g = window.__mine.G;
      g.t = t;
      g[{tier:'maxTier',chain:'maxChain',score:'score',depth:'depth',fusions:'fusions'}[g.chal[0]]] = g.chal[1];
    }, seconds);
    await page.locator('#mn-m-over.on').waitFor();
    return state();
  };
  const first = await win(10);
  assert.deepEqual(first.ledger.filter(x => x.l === 'Défi du jour').map(x => x.n),[1500]);
  assert.ok(first.dust >= 1334 + 1500); // la mission quotidienne peut aussi payer
  assert.equal(first.xp, 300);
  assert.ok(first.daily.done);
  await tap('#mn-again');
  assert.equal(await page.evaluate(() => window.__mine.G.seed),seed);
  const again = await win(20);
  assert.equal(again.daily.best,first.daily.best);
  assert.equal(again.dust,first.dust);
  assert.equal(again.xp,first.xp);
  await tap('#mn-menu');
  assert.equal(await saved(),run);
  await tap('[data-mode=blitz]');
  await tap('.hm-deck');
  await page.locator('.flight').waitFor({state:'detached'});
  assert.ok(await page.evaluate(() => window.__mine.G.blitz));
  await tap('#mn-back');
  assert.equal(await saved(),run);
  await tap('[data-mode=bowl]');
  await tap('.hm-deck');
  await page.locator('.flight').waitFor({state:'detached'});
  assert.ok(await page.evaluate(() => window.__mine.G.bowl));
  await page.evaluate(() => window.__mine.F.drop(window.__mine.G, 2));
  await tap('#mn-back');
  assert.equal(await saved(),run);
  await page.waitForFunction(() => document.querySelector('.hm-deck').ariaLabel === 'Reprendre Soupe astrale');
  await tap('.hm-deck');
  await page.locator('.flight').waitFor({state:'detached'});
  assert.equal(await page.evaluate(() => window.__mine.G.drops),1);
  await tap('#mn-help');
  await tap('#mn-quit');
  await page.locator('#mn-m-over.on').waitFor();
  assert.equal(await page.locator('#mn-rkb').isVisible(),false);
  await tap('#mn-again');
  assert.ok(await page.evaluate(() => window.__mine.G.bowl && !window.__mine.G.drops));
  await tap('#mn-back');
  assert.equal(await saved(),run);
  await tap('[data-mode=play]');
  await tap('.hm-deck');
  assert.equal(await page.evaluate(() => window.__mine.G.drops),1);
  assert.deepEqual(errors, []);
  console.log('Menus OK · Nébuleuse, migration, rééquipement, pause et codex');
} finally {
  await browser.close();
}
