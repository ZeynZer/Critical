// Signature de démarrage. Repère de 400 × 400 centré sur l'écran.
const clamp = t => Math.max(0, Math.min(1,t));
const smooth = t => { t=clamp(t); return t*t*(3-2*t); };
const letters = {
  Z:'M0 0H10L0 14H10', E:'M10 0H0V14H10M0 7H8',
  Y:'M0 0L5 7L10 0M5 7V14', N:'M0 14V0L10 14V0',
  S:'M10 2Q9 0 5 0C-1 0-2 6 5 7S11 14 5 14Q1 14 0 12',
  T:'M0 0H10M5 0V14', U:'M0 0V9A5 5 0 0 0 10 9V0',
  D:'M0 0V14H3C12 14 12 0 3 0Z', I:'M5 0V14',
  O:'M10 5A5 5 0 0 0 0 5V9A5 5 0 0 0 10 9Z'
};
function layer(size, scale) {
  const c=document.createElement('canvas');
  c.width=c.height=Math.round(size*scale);
  const g=c.getContext('2d');
  g.translate(c.width/2,c.height/2);
  g.scale(scale,scale);
  return g;
}
function wordmark(scale,name) {
  const g=layer(280,scale);
  g.scale(1.16,1.16);
  g.translate(-115,-7);
  g.strokeStyle='#f6f5ff';
  g.lineWidth=1.28;
  g.lineJoin='round';
  for (const c of name) {
    if (letters[c]) g.stroke(new Path2D(letters[c]));
    g.translate(20,0);
  }
  return g.canvas;
}

// Les grains sont prélevés uniquement sur les traits des lettres.
function particles(word,limit) {
  const g=layer(280,1), points=[];
  g.drawImage(word,-140,-140,280,280);
  const mask=g.getImageData(0,128,280,24).data;
  let seed=156;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=3;i<mask.length;i+=4) {
    if(mask[i]<60) continue;
    const n=i>>2, x=n%280-140, y=Math.floor(n/280)-12;
    points.push({x,y,delay:(x+140)/280*.28+rand()*.05,
      size:.55+rand()*.85,dx:rand()*34-8,dy:-8-rand()*45});
  }
  for(let i=0;i<limit && i<points.length;i++) {
    const j=i+Math.floor(rand()*(points.length-i));
    [points[i],points[j]]=[points[j],points[i]];
  }
  return points.slice(0,limit);
}

export function studio(sp,light) {
  const scale=Math.min(light?1.5:2,devicePixelRatio||1);
  const word=wordmark(scale,sp.querySelector('b').textContent);
  const points=particles(word,light?200:360);
  const holder=document.createElement('div');
  holder.className='word-dust';
  holder.setAttribute('aria-hidden','true');
  const g=layer(400,scale);
  holder.append(g.canvas);
  sp.append(holder);

  return (t,out=0) => {
    g.clearRect(-200,-200,400,400);
    g.save();
    g.globalAlpha=smooth(t/.55);
    g.scale(1+.045*(1-smooth(t/.92)),1);
    g.drawImage(word,-140,-140,280,280);
    g.restore();
    if (!out) return;

    const edge=1000*(out-.025)-140;
    const cut=g.createLinearGradient(edge-36,0,edge+36,0);
    cut.addColorStop(0,'black'); cut.addColorStop(1,'transparent');
    g.save();
    g.globalCompositeOperation='destination-out';
    g.fillStyle=cut;
    g.fillRect(-140,-16,280,32);
    g.restore();

    g.fillStyle='#f6f5ff';
    for (const p of points) {
      const a=(out-p.delay)/.46;
      if(a<=0 || a>=1) continue;
      g.globalAlpha=.78*smooth(a*10)*(1-smooth(a));
      g.fillRect(p.x+p.dx*a*a,p.y+p.dy*a,p.size,p.size);
    }
    g.globalAlpha=1;
  };
}
