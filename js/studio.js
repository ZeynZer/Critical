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

// Le contour conserve les mêmes points de contrôle de la lame jusqu'au
// trait du Z final. Les courbes s'aplatissent à mesure qu'il rétrécit.
function silhouette(k) {
  const p=new Path2D(), v=(a,b)=>a+(b-a)*k;
  p.moveTo(v(-64,-50),v(-68,-76.4));
  p.bezierCurveTo(v(-46,-20),v(-44,-76.4),v(16,20),v(-54,-76.4),v(61,50),v(-62,-76.4));
  p.quadraticCurveTo(v(61,59),v(-62,-76.4),v(61,55.2),v(-62,-66.3));
  p.quadraticCurveTo(v(8,9),v(-5,-1),v(-36,-37.6),v(49,63.6));
  p.bezierCurveTo(v(-2,-8),v(43,63.6),v(55,20),v(60,63.6),v(66,50),v(31,63.6));
  p.lineTo(v(66,50),v(31,76.4));
  p.bezierCurveTo(v(50,15),v(74,76.4),v(-7,-15),v(47,76.4),v(-62,-50),v(68,76.4));
  p.quadraticCurveTo(v(-62,-59),v(68,76.4),v(-62,-55.2),v(68,66.3));
  p.quadraticCurveTo(v(-24,-9),v(12,1),v(28,37.6),v(-48,-63.6));
  p.bezierCurveTo(v(-20,8),v(-43,-63.6),v(-53,-20),v(-42,-63.6),v(-64,-50),v(-68,-63.6));
  p.closePath();
  return p;
}

function silverZ(g,t,x) {
  const approach=(1-clamp(t/.63))**3;
  const white=smooth((t-.67)/.29), shrink=smooth((t-.9)/.54);
  const size=(1.03+.65*approach)*(1-shrink)+.116*shrink;
  const path=silhouette(shrink);
  g.save();
  g.globalAlpha=smooth(t/.21);
  g.translate(x,-58*approach);
  g.rotate(-.16*approach);
  g.scale(size*(1-.45*approach),size);
  if (white<1) {
    // Tranche sombre, chanfrein clair et bande de lumière mobile.
    const sweep=-105+smooth((t-.07)/.81)*209;
    const steel=g.createLinearGradient(-35,sweep-95,35,sweep+95);
    for(const [a,c] of [[0,'#677184'],[.16,'#e1e8f1'],[.32,'#808a98'],[.46,'#f8fcff'],
      [.5,'#fff'],[.57,'#acb8c5'],[.62,'#626b77'],[.84,'#e7edf5'],[1,'#858f9e']])
      steel.addColorStop(a,c);
    const rim=g.createLinearGradient(0,-65,0,65);
    rim.addColorStop(0,'#ffffff'); rim.addColorStop(.4,'#626876');
    rim.addColorStop(.68,'#f1f8ff'); rim.addColorStop(1,'#89939f');
    g.save();
    g.translate((1+approach*5)*(1-white),2.4*(1-white));
    g.fillStyle='#414958'; g.fill(path);
    g.restore();
    g.fillStyle=steel; g.fill(path);
    g.save();
    g.clip(path);
    g.lineWidth=3.4; g.strokeStyle=rim; g.stroke(path);
    g.translate(0,1.3);
    g.lineWidth=1.2; g.strokeStyle='#ffffffad'; g.stroke(path);
    g.restore();
  }
  g.globalAlpha=white;
  g.fillStyle='#f6f5ff'; g.fill(path);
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
  const points=particles(word,light?200:360);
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
      const a=(out-p.delay)/.46;
      if(a<=0 || a>=1) continue;
      g.globalAlpha=.78*smooth(a*10)*(1-smooth(a));
      g.fillRect(p.x+p.dx*a*a,p.y+p.dy*a,p.size,p.size);
    }
    g.globalAlpha=1;
  };
}
