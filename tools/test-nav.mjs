// Avec un serveur local sur le port 8000 et Playwright dans le chemin de Node.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const origin = 'http://127.0.0.1:8000';
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  await page.addInitScript(() => {
    document.addEventListener('animationstart', e => {
      if (e.animationName !== 'studio-reveal') return;
      const label = e.target.querySelector('b');
      const r = label.getBoundingClientRect();
      window.intro = {
        name: label.textContent,
        black: getComputedStyle(e.target).backgroundColor === 'rgb(0, 0, 0)',
        centered: Math.hypot(r.left+r.width/2-innerWidth/2, r.top+r.height/2-innerHeight/2) < 1,
        shine: getComputedStyle(label.querySelector('span')).animationName === 'studio-shine',
        ready: !!document.querySelector('.hm-deck')
      };
    });
    const initial = { 'rank.v1': { name: 'Orion' }, 'forage.v2': { tut: 1 }, 'intro.v1': 1, 'hint.v1': 1, 'shoptuto.v1': { done: 1 }, 'install.v1': { never: true } };
    for (const [k,v] of Object.entries(initial)) localStorage.setItem('critical.' + k, JSON.stringify(v));
  });
  await page.goto(origin);
  await page.locator('#splash').waitFor({ state: 'detached', timeout: 8000 });
  assert.deepEqual(await page.evaluate(() => window.intro), {
    name: 'ZEYN STUDIO', black: true, centered: true, shine: true, ready: true
  });
  await page.locator('#bowl-news .bowl-close').tap();
  const tabs = page.locator('.hm-tabs .hm-tab');
  const pager = page.locator('.hm-pager');
  await tabs.nth(1).waitFor();
  await pager.evaluate(el => {
    window.positions = [];
    el.addEventListener('scroll', () => window.positions.push(el.scrollLeft / el.clientWidth));
  });
  async function check(n) {
    await page.waitForFunction(i => {
      const el = document.querySelector('.hm-pager');
      return el.scrollLeft === el.clientWidth * i && document.querySelectorAll('.hm-tab')[i].ariaCurrent === 'page';
    }, n, { timeout: 5000 });
    assert.equal(await page.locator('.hm-tab[aria-current]').count(), 1);
  }
  await check(1);
  // Inspecter l'animation dans le même clic, même sur une machine lente.
  async function panel(button, selector, close, reduced = false) {
    const wave = await page.locator(button).evaluate((b, selector) => {
      const r = b.getBoundingClientRect();
      b.click();
      const p = document.querySelector(selector);
      const content = p.querySelector(':scope > .card, :scope > .hm-sheet') || p;
      const a = content.getAnimations().find(a => a.effect.getKeyframes()[0].transform);
      if (!a) return null;
      const frames = a.effect.getKeyframes();
      a.currentTime = 0;
      const box = content.getBoundingClientRect();
      const [x,y] = content === p
        ? getComputedStyle(p).transformOrigin.split(' ').map(parseFloat)
        : [box.left+box.width/2, box.top+box.height/2];
      return { centered: Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)<1,
        expands: box.width < content.offsetWidth && frames.at(-1).transform === 'none' };
    }, selector);
    if (reduced) assert.equal(wave, null);
    else assert.ok(wave?.centered && wave.expands, 'Ouverture de ' + selector);
    await page.locator('#s-title.hm-opening').waitFor({state:'detached'});
    await page.locator(close).tap();
    await page.locator(selector).waitFor({state:'hidden'});
  }
  await panel('.hm-pf', '#rk-edit.on', '#ed-cancel');
  await panel('#b-set2', '#m-settings.on', '#o-close');
  await panel('.hm-lv', '.ps', '.ps-x');
  await panel('.hm-cv', '.modal.on:has(.vd-card)', '.vd-card button');
  await panel('.hm-flame', '#flame-panel', '#flame-close');
  // Vrai flux tactile : la poignée suit le doigt, le contenu conserve son défilement.
  const touch = await page.context().newCDPSession(page);
  async function swipe(selector, dy, cancel=false) {
    const box = await page.locator(selector).boundingBox();
    const x = box.x+box.width/2, y = box.y+box.height/2;
    const send = (type,offset) => touch.send('Input.dispatchTouchEvent',{
      type, touchPoints:offset==null?[]:[{x,y:y+offset}]
    });
    await send('touchStart',0);
    for (let i=1;i<=5;i++) await send('touchMove',dy*i/5);
    await send(cancel?'touchCancel':'touchEnd');
  }
  await page.locator('#b-set2').tap();
  const settings = page.locator('#m-settings.on');
  await settings.locator('.swipe-grip').waitFor();
  await page.waitForTimeout(500);
  await swipe('.settings-head',18);
  await page.waitForTimeout(300);
  assert.ok(await settings.isVisible());
  await swipe('.settings-scroll',-140);
  await page.waitForFunction(()=>document.querySelector('.settings-scroll').scrollTop>0);
  await swipe('#m-settings .swipe-grip',128,true);
  await page.waitForTimeout(300);
  assert.ok(await settings.isVisible());
  await swipe('.settings-head',130);
  await settings.waitFor({state:'hidden',timeout:2500});
  await page.locator('.hm-pf').tap();
  await page.locator('#rk-edit.on .swipe-grip').waitFor();
  await page.waitForTimeout(520);
  await swipe('#rk-edit .swipe-grip',120);
  await page.locator('#rk-edit.on').waitFor({state:'hidden',timeout:2500});
  await page.waitForTimeout(500); // Laisser finir la séquence tactile avant le prochain tap.
  await page.locator('.hm-flame').tap();
  await page.locator('#flame-panel .swipe-grip').waitFor({timeout:3000});
  await page.waitForTimeout(520);
  await swipe('#flame-panel .swipe-grip',-112);
  await page.locator('#flame-panel').waitFor({state:'detached',timeout:2500});
  const deck = page.locator('button.hm-deck');
  assert.equal(await deck.locator('.hm-cta svg').isVisible(), false);
  assert.equal(await deck.locator('.hm-cta span').textContent(), 'Toucher pour jouer');
  const bounds = await deck.boundingBox();
  const x = bounds.x + bounds.width/2, y = bounds.y + bounds.height/2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 100, { steps: 10 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await page.locator('.finger-light').waitFor({ state: 'detached' });
  assert.equal(await page.locator('.flight, #mn.on').count(), 0, 'Un glissement ne lance pas la partie');
  assert.equal(await deck.getAttribute('aria-label'),'Lancer Défi du jour');
  await page.mouse.move(x, y+120);
  await page.mouse.down();
  await page.mouse.move(x, y-150, {steps:12});
  assert.equal(await deck.getAttribute('aria-label'),'Lancer Soupe astrale');
  await page.mouse.up();
  assert.equal(await page.locator('.hm-dn .hm-new').textContent(),'NEW');
  assert.equal(await page.locator('.hm-selector').count(),0);
  await page.locator('.hm-dots [data-mode=play]').tap();
  await page.waitForFunction(()=>document.querySelector('.hm-deck').ariaLabel==='Lancer Univers');
  for (const n of [4, 0]) {
    await page.evaluate(() => { window.positions.length = 0; });
    await tabs.nth(n).tap();
    await check(n);
    const moving = await page.locator('.sky-drift').evaluateAll(layers =>
      layers.filter(el => getComputedStyle(el).animationPlayState === 'running').map(el => el.className));
    assert.equal(moving.length, 1, 'Un seul ciel actif');
    assert.match(moving[0], n === 4 ? /sky-challenges/ : /sky-social/);
    await pager.evaluate(el => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const positions = await page.evaluate(() => window.positions);
    assert.ok(positions.some(x => !Number.isInteger(x)), 'Glissement attendu ' + positions);
    assert.ok(positions.every((x,i) => !i || (x-positions[i-1])*(n===4 ? 1 : -1) >= 0));
    assert.equal(positions.at(-1), n);
  }
  for (const n of [3,0,4,1]) await tabs.nth(n).tap();
  await check(1);
  const a = await tabs.nth(1).boundingBox(), b = await tabs.nth(4).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + 20, { steps: 12 });
  await page.mouse.up();
  await check(4);
  await page.setViewportSize({ width: 320, height: 568 });
  await tabs.nth(1).press('Enter');
  await check(1);
  assert.equal(await page.locator('.hm-dots button').count(),4);
  assert.equal(await page.locator('.hm-new').count(),0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await panel('#b-set2', '#m-settings.on', '#o-close', true);
  assert.equal(await page.locator('.hm-bg').evaluate(el => el.getAnimations({subtree:true}).length), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    const game = document.querySelector('#mn');
    window.entryFrames = [];
    const observer = new MutationObserver(() => {
      if (game.style.clipPath) window.entryFrames.push([game.style.clipPath, window.__mine.G.n]);
      else observer.disconnect();
    });
    observer.observe(game, { attributes: true, attributeFilter: ['style'] });
  });
  await deck.tap();
  await page.locator('#mn-cv').waitFor();
  await page.locator('.flight').waitFor({ state: 'detached' });
  const frames = await page.evaluate(() => window.entryFrames);
  assert.ok(new Set(frames.map(([circle]) => circle)).size > 1, 'Ouverture progressive de la cuve');
  assert.ok(frames.every(([, n]) => n === 0), 'La simulation attend la fin de la transition');
  await page.waitForFunction(() => window.__mine.G.n > 0, null, { timeout: 3000 });
  assert.equal(await page.locator('html.entering, #mn[style*="clip-path"]').count(), 0);
  await page.locator('.hm-bg.hm-paused').waitFor({ state: 'attached' });
  assert.equal(await page.locator('.hm-bg').evaluate(el => el.getAnimations({subtree:true}).length), 0);
  assert.deepEqual(errors, []);
  console.log('Navigation OK · glissements animés, appuis rapides, glissement, clavier, flamme et entrée Univers');
} finally {
  await browser.close();
}
