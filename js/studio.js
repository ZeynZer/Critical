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
    points.push({x,y});
  }
  if (!points.length) return [];
  // Plusieurs grains peuvent se détacher du même trait, chacun avec son élan.
  return Array.from({length:limit},()=>{
    const {x,y}=points[Math.floor(rand()*points.length)];
    const angle=rand()*Math.PI*2, radius=18+rand()**1.5*116;
    return {x:x+rand(),y:y+rand(),delay:(x+140)/1000+rand()*.05,
      size:.65+rand()**2*1.1,dx:Math.cos(angle)*radius*.48,
      dy:Math.sin(angle)*radius-9,life:.42+rand()*.15};
  });
}

// Le même tracé sert à l’emblème et à la première lettre du nom.
let initial;
function silverZ(g,t,x) {
  initial ??= new Path2D(letters.Z);
  const approach=(1-clamp(t/.63))**3;
  const white=smooth((t-.67)/.29), shrink=smooth((t-.9)/.54);
  const height=(9+3*approach)*(1-shrink)+1.16*shrink;
  g.save();
  g.globalAlpha=smooth(t/.21);
  g.translate(x,-32*approach);
  g.scale(height*(1.32-.32*shrink),height);
  g.translate(-5,-7);
  g.lineJoin=shrink>.5?'round':'bevel';
  g.lineWidth=.72+.56*shrink;
  if (white<1) {
    const sweep=-5+smooth((t-.07)/.81)*24;
    const steel=g.createLinearGradient(0,sweep-8,10,sweep+8);
    for(const [a,c] of [[0,'#677184'],[.16,'#e1e8f1'],[.32,'#808a98'],[.46,'#f8fcff'],
      [.5,'#fff'],[.57,'#acb8c5'],[.62,'#626b77'],[.84,'#e7edf5'],[1,'#858f9e']])
      steel.addColorStop(a,c);
    g.strokeStyle=steel;
    g.stroke(initial);
  }
  g.globalAlpha=white;
  g.strokeStyle='#f6f5ff';
  g.stroke(initial);
  g.restore();
}

function unfold(g,t,word) {
  const progress=smooth((t-1.08)/.72);
  const x=-127.6*progress;
  silverZ(g,t,x);
  // Les lettres se révèlent depuis le Z. Chacune
  // emprunte au nom définitif sa position exacte et sa forme.
  const unit=word.width/280;
  for(let i=11;i>0;i--) {
    if (i===4) continue;
    const travel=smooth((t-1.08-(11-i)*.012)/(.72-(11-i)*.012));
    const gap=23.2*i*travel;
    const opacity=smooth((t-1.38-i*.009)/.18);
    if(!opacity) continue;
    const width=18, left=140-127.6+23.2*i-width/2;
    g.globalAlpha=opacity;
    g.drawImage(word,left*unit,128*unit,width*unit,24*unit,
      x+gap-width/2,-12,width,24);
  }
  g.globalAlpha=1;
}

export function studio(sp,light) {
  const scale=Math.min(light?1.5:2,devicePixelRatio||1);
  const word=wordmark(scale,sp.querySelector('b').textContent);
  const points=particles(word,light?520:1050);
  const holder=document.createElement('div');
  holder.className='word-dust';
  holder.setAttribute('aria-hidden','true');
  const g=layer(400,scale);
  holder.append(g.canvas);
  sp.append(holder);

  return (t,out=0) => {
    g.clearRect(-200,-200,400,400);
    if (t<1.85) return unfold(g,t,word);
    g.drawImage(word,-140,-140,280,280);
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
      const a=(out-p.delay)/p.life;
      if(a<=0 || a>=1) continue;
      const travel=a*(2-a);
      g.globalAlpha=.95*smooth(a*12)*(1-smooth((a-.25)/.75));
      g.fillRect(p.x+p.dx*travel,p.y+p.dy*travel,p.size,p.size);
    }
    g.globalAlpha=1;
  };
}
