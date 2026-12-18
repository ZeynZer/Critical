import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {levels} from '../js/problems.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const origin='http://127.0.0.1:8000';
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.addInitScript(()=>{
    const initial={'forage.v2':{tut:1,bowlNews:true,problemsDone:16},'intro.v1':1,'hint.v1':1,'shoptuto.v1':{done:1},'install.v1':{never:true}};
    for(const [k,v] of Object.entries(initial)) if (!localStorage.getItem('critical.'+k)) localStorage.setItem('critical.'+k,JSON.stringify(v));
  });
  const tap=s=>page.locator(s).tap();
  const shot=async n=>{
    const b=await page.locator('.pr-field canvas').boundingBox();
    await page.touchscreen.tap(b.x+(14+n*36)*b.width/388,b.y+b.height*.5);
  };
  const at=i=>page.waitForFunction(name=>document.querySelector('.pr-level strong')?.textContent===name,levels[i].name);
  const open=async()=>{
    await page.goto(origin);
    await page.locator('#splash').waitFor({state:'detached'});
    await tap('[data-mode=problem]');
    await page.waitForFunction(()=>document.querySelector('.hm-deck').ariaLabel==='Lancer Problème');
    await snap('home');
    assert.equal(await page.locator('.hm-dn .hm-new').textContent(),'BÊTA');
    await tap('.hm-deck');
    await page.locator('#problem[open]').waitFor();
  };
  const snap=async name=>{if(process.env.PREVIEW) await page.screenshot({path:process.env.PREVIEW+name+'.png'});};
  await open();await at(0);await snap('start');
  await shot(9);await page.locator('.pr-result button').waitFor();
  await tap('[data-action=undo]');await tap('[data-action=hint]');
  assert.match(await page.locator('.pr-note').innerText(),/Astéroïde/);
  await shot(levels[0].hint[0]);await at(1);
  await tap('[data-tab=progress]');
  assert.equal(await page.locator('.pr-progress button:enabled').count(),2);
  await snap('map');
  await tap('.pr-back');
  await page.locator('#problem').waitFor({state:'detached'});
  await open();await at(1);
  console.log('Progression et reprise OK');
  await page.setViewportSize({width:320,height:568});
  await snap('small');
  for(const i of [1,2,3]){
    await shot(levels[i].hint[0]);await at(i+1);
  }
  await tap('[data-action=retry]');
  await tap('.pr-queue button:last-child');
  assert.equal(await page.locator('.pr-queue button:last-child').getAttribute('aria-pressed'),'true');
  await shot(5);
  assert.equal(await page.locator('.pr-queue button').count(),1);
  await tap('[data-action=undo]');
  assert.equal(await page.locator('.pr-queue button').count(),2);
  await tap('.pr-queue button:first-child');
  await shot(levels[4].hint[0]);
  await tap('[data-tab=progress]');
  await tap('[data-tab=play]');
  await page.waitForFunction(()=>!document.querySelector('[data-action=hint]').disabled);
  await shot(levels[4].hint[1]);await at(5);
  await page.setViewportSize({width:390,height:844});await snap('glass');
  await tap('.pr-back');
  await page.locator('#problem').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('critical.genese.run')),null);
  // Charger une sauvegarde à l’avant-dernier palier, puis finir en animation normale.
  await page.evaluate(()=>{
    const key='critical.forage.v2', s=JSON.parse(localStorage.getItem(key));
    s.cascadesDone=15;localStorage.setItem(key,JSON.stringify(s));
  });
  await page.emulateMedia({reducedMotion:'no-preference'});
  await open();await at(15);await snap('final');
  for(const n of levels[15].hint) {
    await shot(Number(n));
    await page.waitForFunction(()=>!document.querySelector('[data-action=hint]').disabled ||
      !document.querySelector('.pr-result').hidden);
  }
  await page.locator('.pr-progress').waitFor();
  assert.equal(await page.locator('.pr-progress button:enabled').count(),16);
  await tap('.pr-progress button:first-of-type');
  await at(0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('critical.forage.v2')).cascadesDone),16);
  assert.deepEqual(errors,[]);
  console.log('Problème OK · tir, annulation, indice, verre, niveaux automatiques, sauvegarde');
} finally { await browser.close(); }
