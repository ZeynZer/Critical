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
    assert.equal(await page.locator('#splash b').textContent(),'ZEYN STUDIO');
    assert.equal(await page.locator('#splash canvas').count(),0);
    const label=page.locator('#splash b');
    const box=await label.boundingBox();
    assert.ok(box.width<=width && Math.abs(box.y+box.height/2-height/2)<1);
    const shine=await label.evaluate(el=>{
      const a=el.getAnimations()[0];
      if (!a) return null;
      const duration=a.effect.getTiming().duration;
      const positions=[0,.42,.84,1.42].map(t=>{
        a.currentTime=t*duration;
        return parseFloat(getComputedStyle(el).backgroundPositionX);
      });
      return {name:a.animationName,positions};
    });
    if (reduced) assert.equal(shine,null);
    else {
      assert.equal(shine.name,'studio-shine');
      const [start,mid,end,repeat]=shine.positions;
      assert.ok(start>mid && mid>end && Math.abs(repeat-mid)<1);
    }
    // Immobiliser le fondu pour contrôler la dispersion même sur un appareil lent.
    await page.evaluate(()=>{
      document.addEventListener('animationstart',e=>{
        if (e.animationName!=='studio-reveal') return;
        const fade=e.target.getAnimations()[0];
        fade.pause();
        fade.currentTime=360;
      });
    });
    release();
    if (!reduced) {
      const dust=page.locator('#splash canvas');
      await dust.waitFor({timeout:8500});
      const spread=await dust.evaluate(async c=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        const band=Math.floor(c.height*.4)*c.width*4;
        const visible=data=>data.some((v,i)=>i%4===3 && v>80);
        return visible(pixels.subarray(0,band)) && visible(pixels.subarray(-band));
      });
      assert.ok(spread);
      await page.evaluate(()=>document.querySelector('#splash').getAnimations()[0].play());
    }
    await page.locator('#splash').waitFor({state:'detached',timeout:8500});
    assert.deepEqual(errors,[]);
    console.log('Signature OK',width,height,reduced?'fixe':'animée');
    await page.close();
  }
} finally { await browser.close(); }
