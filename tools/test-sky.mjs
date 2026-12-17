// Même serveur local que test-nav.mjs. Simule un WebP dont les dimensions
// sont connues avant que ses pixels puissent être dessinés sur un canvas.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const origin = 'http://127.0.0.1:8000';
try {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*',r => r.request().url().startsWith(origin+'/') ? r.continue() : r.abort());
  await page.addInitScript(() => {
    localStorage.setItem('critical.forage.v2',JSON.stringify({bowlNews:true,tut:1,theme:'base'}));
    localStorage.setItem('critical.shoptuto.v1','{"done":true}');
    localStorage.setItem('critical.tele.v1','{"off":true}');
    const isDust = img => img.src?.endsWith('/nebula.webp');
    const decode = HTMLImageElement.prototype.decode;
    const gate = new Promise(resolve => { window.releaseDust = resolve; });
    HTMLImageElement.prototype.decode = async function() {
      await decode.call(this);
      if (isDust(this)) {
        window.waitingForDust = true;
        await gate;
        window.decoded = true;
      }
    };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(img,...args) {
      if (isDust(img) && !window.decoded) return;
      return draw.call(this,img,...args);
    };
  });
  await page.goto(origin);
  await page.waitForFunction(() => window.waitingForDust && document.querySelector('.sky-play')?.width>300);
  const pixels = () => page.evaluate(() => [...document.querySelectorAll('.hm-space')].map(c => {
    const data = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let h=0;
    for (let i=0;i<data.length;i+=124) h=(Math.imul(h,31)+data[i])|0;
    return h;
  }));
  const before = await pixels();
  await page.evaluate(() => window.releaseDust());
  await page.locator('#splash').waitFor({state:'detached'});
  const after = await pixels();
  assert.equal(after.length,3);
  assert.ok(after.every((v,i)=>v!==before[i]),'Les trois ciels doivent récupérer la texture après décodage');
  await page.setViewportSize({width:380,height:844});
  await page.waitForFunction(()=>document.querySelector('.sky-play').width===380);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.querySelector('.sky-play').width===390);
  assert.deepEqual(await pixels(),after,'Le premier rendu complet doit correspondre au rendu recalculé');
  // Si le délai maximal du splash est dépassé, le décor se répare sans interaction.
  await page.reload();
  await page.locator('#splash').waitFor({state:'detached'});
  assert.deepEqual(await pixels(),before);
  await page.evaluate(async () => {
    window.releaseDust();
    await (await import('/js/scenery.js')).skyDecoded();
    await new Promise(requestAnimationFrame);
  });
  assert.deepEqual(await pixels(),after);
  assert.deepEqual(errors,[]);
  console.log('Nébuleuse OK · décodage tardif et rendu identique après redimensionnement');
} finally { await browser.close(); }
