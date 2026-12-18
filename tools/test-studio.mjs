// Playwright, avec le serveur local de test-nav.mjs.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const origin='http://127.0.0.1:8000';
try {
  for (const [width,height,cores,reduced] of [[320,568,4,false],[430,932,8,false],[375,812,4,true]]) {
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,
      serviceWorkers:'block',reducedMotion:reduced?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(n=>Object.defineProperty(navigator,'hardwareConcurrency',{value:n}),cores);
    // Retarder l'application pour vérifier l'attente sur le logo complet.
    let release;
    const pending=new Promise(resolve=>{ release=resolve; });
    await page.route('**/*',async r=>{
      const url=r.request().url();
      if (!url.startsWith(origin+'/')) return r.abort();
      if (url.endsWith('/app.js')) await pending;
      await r.continue();
    });
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('#splash b').textContent(),'ZEYN STUDIOS');
    const logo=page.locator('#splash canvas');
    if (reduced) {
      assert.equal(await logo.count(),0);
      assert.equal(await page.locator('#splash').evaluate(s=>s.getAnimations({subtree:true}).length),0);
    } else {
      await logo.waitFor();
      await page.evaluate(()=>document.querySelector('#splash b').getAnimations()[0].finished);
      await page.evaluate(()=>new Promise(requestAnimationFrame));
      assert.equal(await logo.count(),1);
      const box=await logo.boundingBox();
      assert.ok(box.width<=width && Math.abs(box.y+box.height/2-height/2)<1);
      assert.equal(await logo.evaluate(c=>c.width),cores===4?600:800);
      const pixels=()=>logo.evaluate(c=>c.toDataURL());
      const a=await pixels();
      // Les seuls pixels visibles doivent former la ligne centrale du nom.
      const bounds=await logo.evaluate(c=>{
        const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let first=c.height,last=0;
        for(let i=3;i<rgba.length;i+=4) if (rgba[i]>32) {
          const y=Math.floor(i/(4*c.width));
          first=Math.min(first,y); last=Math.max(last,y);
        }
        return [first/c.height,last/c.height];
      });
      assert.ok(bounds[0]>.47 && bounds[0]<.49 && bounds[1]>.51 && bounds[1]<.53);
      await page.waitForTimeout(100);
      assert.equal(await pixels(),a);
    }
    release();
    await page.locator('#splash').waitFor({state:'detached',timeout:8500});
    assert.deepEqual(errors,[]);
    console.log('Signature OK',width,height,reduced?'fixe':'animée');
    await page.close();
  }
} finally { await browser.close(); }
