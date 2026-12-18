// Signature de démarrage. Repère de 400 × 400 centré sur l'écran.
const TAU = Math.PI*2;
const clamp = t => Math.max(0, Math.min(1,t));
const smooth = t => { t=clamp(t); return t*t*(3-2*t); };
const colors = ['#fff8ed','#ffce97','#ffc8ed','#c1b5ff','#bceaff'];
const letters = {
  Z:'M0 0H10L0 14H10', E:'M10 0H0V14H10M0 7H8',
  Y:'M0 0L5 7L10 0M5 7V14', N:'M0 14V0L10 14V0',
  S:'M10 2Q9 0 5 0C-1 0-2 6 5 7S11 14 5 14Q1 14 0 12',
  T:'M0 0H10M5 0V14', U:'M0 0V9A5 5 0 0 0 10 9V0',
  D:'M0 0V14H3C12 14 12 0 3 0Z', I:'M5 0V14',
  O:'M10 5A5 5 0 0 0 0 5V9A5 5 0 0 0 10 9Z'
};
const mark = 'M-32 -32H35L24 -21H-43Z M19 -16H5L-35 25H-21Z M-15 20H43L32 31H-26Z';
const arc = t => {
  const x = 81*Math.cos(t), y = 16*Math.sin(t);
  return [x*.92+y*.392, y*.92-x*.392];
};
function layer(size, scale) {
  const c=document.createElement('canvas');
  c.width=c.height=Math.round(size*scale);
  const g=c.getContext('2d');
  g.translate(c.width/2,c.height/2);
  g.scale(scale,scale);
  return g;
}
function emblem(scale) {
  const g=layer(180,scale);
  const silver=g.createLinearGradient(-18,-35,12,35);
  for (const [at,c] of [[0,'#fff'],[.27,'#dde4ff'],[.5,'#ada3ec'],[.54,'#fff'],[.82,'#ffe3bd'],[1,'#ffb78d']]) silver.addColorStop(at,c);
  g.fillStyle=silver;
  g.fill(new Path2D(mark));
  // La branche avant de l'orbite coupe le métal.
  g.beginPath();
  for(let i=0;i<=80;i++) g.lineTo(...arc(Math.PI*i/80));
  g.globalCompositeOperation='destination-out';
  g.lineWidth=6;
  g.stroke();
  return g.canvas;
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
function lightMap() {
  const g=layer(128,1), fill=g.createRadialGradient(0,0,0,0,0,64);
  for (const [at,c] of [[0,'#fff'],[.05,'#fff0c8'],[.16,'#ffbc78a1'],[.45,'#fc7a8438'],[1,'#b067ff00']]) fill.addColorStop(at,c);
  g.fillStyle=fill; g.fillRect(-64,-64,128,128);
  return g.canvas;
}

// Échantillonnage unique des silhouettes, sans police à télécharger.
function particles(z,word,limit) {
  const g=layer(300,1), grains=[];
  g.drawImage(z,-90,-126,180,180);
  g.drawImage(word,-140,-100,280,280);
  const mask=g.getImageData(0,0,300,220).data;
  for(let i=3;i<mask.length;i+=4) if (mask[i]>45) grains.push(i>>2);
  let seed=153;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Même densité sur les bras du Z et sur les traits fins du nom.
  const points=[];
  for(let i=0;i<limit && grains.length;i++) {
    const k=Math.floor(rand()*grains.length), n=grains[k];
    grains[k]=grains[grains.length-1]; grains.pop();
    const x=n%300-150, y=Math.floor(n/300)-150;
    points.push({x,y,delay:(x+140)/280*.30+rand()*.07,depth:rand(),size:.55+rand()**3*1.35,
      dx:(rand()-.35)*185,dy:(rand()-.72)*235,color:colors[i%colors.length]});
  }
  return points;
}

export function studio(sp,light) {
  const scale=Math.min(light?1.5:2, devicePixelRatio||1);
  const z=emblem(scale), name=sp.querySelector('b').textContent;
  const word=wordmark(scale,name), shine=lightMap();
  const points=particles(z,word,light?420:820);
  const holder=document.createElement('div');
  holder.className='word-dust'; holder.setAttribute('aria-hidden','true');
  const g=layer(400,scale);
  holder.append(g.canvas);
  sp.append(holder);
  function glow(x,y,r,h,alpha) {
    g.globalAlpha=clamp(alpha);
    g.drawImage(shine,x-r,y-h,2*r,2*h);
  }
  function orbit(start,end,alpha,width) {
    g.beginPath();
    for(let i=0;i<=64;i++) g.lineTo(...arc(start+(end-start)*i/64));
    g.strokeStyle='#ffe2bd'; g.lineWidth=width; g.globalAlpha=alpha; g.stroke();
  }
  function draw(t,out=0) {
    g.clearRect(-200,-200,400,400);
    const appear=smooth(t/.48), fade=1-smooth(out/.48);
    g.save();
    g.translate(0,-36);
    const angle=-3.9+TAU*1.54*(1-(1-clamp(t/1.26))**2);
    const [x,y]=arc(angle);
    const energy=appear*(1-.82*smooth((t-.72)/.55))*fade;
    glow(0,0,136,88,.19*appear*fade);
    orbit(-3.9,angle,.45*appear*fade,.75);
    // Deux fragments convergent en diagonale puis la comète passe au premier plan.
    const join=1-(1-clamp((t-.08)/.65))**3;
    for(const side of [-1,1]) {
      g.save();
      g.translate(side*34*(1-join),-side*26*(1-join));
      g.beginPath(); g.moveTo(-92,side*96); g.lineTo(92,side*96);
      g.lineTo(92,-39.2+16); g.lineTo(-92,39.2+16); g.closePath(); g.clip();
      g.globalAlpha=appear;
      g.drawImage(z,-90,-90,180,180);
      g.restore();
    }
    orbit(angle-1.6,angle,.72*energy,1.3);
    glow(x,y,44,36,energy);
    glow(x,y,87,2.4,energy);
    glow(x,y,1.6,17,energy);
    g.restore();
    const title=smooth((t-.35)/.48);
    g.save();
    g.globalAlpha=title;
    g.translate(0,40+6*(1-title)); g.scale(1+.12*(1-title),1);
    g.drawImage(word,-140,-140,280,280);
    g.restore();
    // Front de désintégration synchronisé avec le départ de chaque grain.
    if (out>0) {
      const edge=280*(out-.035)/.30-140;
      const cut=g.createLinearGradient(edge-30,0,edge+30,0);
      cut.addColorStop(0,'black'); cut.addColorStop(1,'transparent');
      g.globalCompositeOperation='destination-out'; g.fillStyle=cut;
      g.fillRect(-200,-200,400,400);
      g.globalCompositeOperation='source-over';
    }
    const burst=smooth((t-.23)/.25)*(1-smooth((t-.5)/.37));
    if (burst) glow(0,-36,155,2,burst*.55);
    if (out>0 && out<.40) {
      const sparkX=280*(out-.035)/.30-140;
      const intensity=Math.exp(-((sparkX/38)**2));
      glow(sparkX,40,28,12,.36*Math.sin(Math.PI*out/.40));
      glow(sparkX,-36,65,56,.42*intensity);
      glow(sparkX,-36,140,1.9,.85*intensity);
    }
    if (out>0 || t<.7) {
      for (const p of points) {
        const a=out>0 ? (out-p.delay)/.64 : (.56-t+p.depth*.1)/.58;
        if(a<=0 || a>=1) continue;
        const d=a*(.45+p.depth), r=p.size*(1-.55*a);
        g.fillStyle=p.color;
        g.globalAlpha=(out>0 ? smooth(a*12) : .46*smooth(a*6))*(1-smooth(a));
        g.fillRect(p.x+d*(p.dx+60*a),p.y+d*(p.dy-65*a)+Math.sin(a*5+p.x*.03)*d*21,r,r);
      }
    }
    g.globalAlpha=1;
  }
  return draw;
}
