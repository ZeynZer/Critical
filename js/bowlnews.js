import {newGame, drop, step, W} from './fusion.js';
import {makeVessel} from './scenery.js';

// Partie isolée, sans score enregistré ni modification de la sauvegarde.
function preview(canvas, paint) {
  const g = newGame(153,{bowl:true});
  const ctx = canvas.getContext('2d');
  const unit = 18, pad = 12;
  const w = W*unit, h = g.ht*unit;
  canvas.width = (w+2*pad)*2;
  canvas.height = (h+2*pad)*2;
  ctx.scale(2,2);
  const vessel = makeVessel(w+8,h+8,2,true);
  const sprites = new Map();
  const draw = () => {
    ctx.clearRect(0,0,w+2*pad,h+2*pad);
    vessel(ctx,pad-4,pad-4);
    for (const b of g.bodies) {
      if (!sprites.has(b.tier)) {
        const c = document.createElement('canvas');
        paint(c,String(b.tier),92,false,true);
        sprites.set(b.tier,c);
      }
      const size = b.r*unit/.36;
      ctx.save();
      ctx.translate(pad+b.x*unit,pad+b.y*unit);
      ctx.rotate(b.ang);
      ctx.drawImage(sprites.get(b.tier),-size/2,-size/2,size,size);
      ctx.restore();
    }
  };
  const drops = [[5,5],[3,1],[4,9],[7,2],[5,8],[3,1],[3,9],[5,1],[4,9],[4,1],[3,9],[3,2]];
  let tick = 0;
  const advance = () => {
    if (tick%76===0 && tick/76<drops.length) {
      const [tier,x] = drops[tick/76];
      g.cur = {k:'c',tier};
      drop(g,x);
    }
    step(g); g.ev.length=0; tick++;
  };
  while (tick<385) advance();
  draw();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let id, last=performance.now(), elapsed=0;
  const animate = now => {
    elapsed += Math.max(0,Math.min(50,now-last)); last=now;
    while (elapsed>=1000/120) { advance(); elapsed-=1000/120; }
    draw();
    if (tick<1080) id=requestAnimationFrame(animate);
  };
  id=requestAnimationFrame(animate);
  return () => cancelAnimationFrame(id);
}

export function showBowlNews(opts, play) {
  const dialog = document.createElement('dialog');
  dialog.id='bowl-news';
  dialog.autofocus = true;
  dialog.setAttribute('aria-labelledby','bowl-title');
  dialog.innerHTML = `<small>Nouveau mode</small>
    <h2 id="bowl-title">Soupe astrale</h2>
    <canvas aria-hidden="true"></canvas>
    <p>Vise les bords du bol. Les astres roulent vers le centre et fusionnent au creux de la cuve.</p>
    <button class="bowl-play">${opts.bowl().resume?'Reprendre':'Essayer maintenant'}</button>
    <button class="bowl-close">Retour à l’accueil</button>`;
  document.body.append(dialog);
  dialog.showModal();
  const stop = preview(dialog.querySelector('canvas'),opts.paint);
  opts.track('bowl_news',1);
  const finish = launch => {
    stop();
    dialog.close();
    dialog.remove();
    if (launch) { opts.track('bowl_news_play',1); play(); }
  };
  dialog.querySelector('.bowl-play').onclick=()=>finish(true);
  dialog.querySelector('.bowl-close').onclick=()=>finish(false);
  dialog.oncancel=e=>{ e.preventDefault(); finish(false); };
}
