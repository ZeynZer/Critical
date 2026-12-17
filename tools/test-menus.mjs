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
  const after = await state();
  assert.equal(after.theme, 'base');
  assert.deepEqual(after.themes, {base:1,braise:1,quartz:1});
  assert.equal(after.dust, 1234);
  assert.equal(after.best, 456);
  const tap = selector => page.locator(selector).tap();
  await tap('#b-set2');
  assert.equal(await page.locator('#o-thn').textContent(), 'Nébuleuse');
  await tap('#o-theme');
  await page.locator('.sh-th > div').filter({hasText:'Braise'}).locator('button').tap();
  await page.reload();
  await ready();
  assert.equal((await state()).theme, 'braise');
  assert.equal((await state()).dust, 1234);
  await tap('.hm-deck');
  await tap('#mn-help');
  assert.equal(await page.locator('#mn-lad canvas').count(), 13);
  await tap('#mn-cxb');
  await tap('#mn-cxok');
  await tap('#mn-hok');
  assert.equal(await page.locator('#mn-m-help').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('Menus OK · Nébuleuse, migration, rééquipement, pause et codex');
} finally {
  await browser.close();
}
