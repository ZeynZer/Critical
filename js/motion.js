// Les trois séquences utilisent le temps réel et s'arrêtent dès la dernière image.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const light = (navigator.hardwareConcurrency || 4) <= 4;
const tau = 2 * Math.PI;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = t => t * t * (3 - 2 * t);
const palette = ['#97e6ff','#c6b2ff','#ff9ad8','#ffce91','#fff'];
function surface(parent, name) {
  const c = document.createElement('canvas');
  c.className = name;
  c.setAttribute('aria-hidden', 'true');
  parent.append(c);
  const x = c.getContext('2d');
  const scale = Math.min(light ? 1 : 1.5, devicePixelRatio, 1100 / Math.max(innerWidth,innerHeight));
  c.width = Math.ceil(innerWidth * scale);
  c.height = Math.ceil(innerHeight * scale);
  x.scale(scale,scale);
  return x;
}

// Échantillonnage unique des lettres pour donner une destination à chaque grain.
function letters(width) {
  const c = document.createElement('canvas');
  c.width = Math.min(420, Math.floor(width * .75));
  c.height = 84;
  const x = c.getContext('2d');
  x.font = '900 60px Orbitron, sans-serif';
  x.textAlign = 'center';
  x.letterSpacing = '3px';
  x.font = '900 '+Math.floor(60*(c.width-10)/x.measureText('CRITICAL').width)+'px Orbitron, sans-serif';
  x.textBaseline = 'middle';
  x.fillText('CRITICAL', c.width / 2, 42);
  const pixels = x.getImageData(0,0,c.width,c.height).data;
  const points = [];
  for (let i=0;i<c.width*c.height;i++) {
    if (pixels[4*i+3]>120) points.push([i%c.width-c.width/2, Math.floor(i/c.width)-44]);
  }
  return points;
}

let finish;
export function beginLoading() {
  const sp = document.getElementById('splash');
  if (!sp || reduced.matches) return;
  const logo = sp.querySelector('img');
  const g = surface(sp,'infall');
  const w = innerWidth, h = innerHeight, start = performance.now();
  const grains = Array.from({length:light ? 560 : 1040}, (_,i) => ({
    phase:Math.random(), angle:tau*Math.random(), depth:.65+.35*Math.random(),
    color:palette[i%5], mass:1+Math.random()*1.25
  }));
  let release = Infinity, points, done, endX = w/2, endY = h*.41, size = 1, titleY = h*.15;
  finish = target => new Promise(resolve => {
    done = resolve;
    points = letters(w);
    const rect = target?.getBoundingClientRect();
    const title = document.querySelector('.hm-play .logo')?.getBoundingClientRect();
    if (title?.height) titleY = title.top + title.height/2;
    if (rect?.width && rect.left >= -w*.25 && rect.left < w) {
      endX = rect.left + rect.width/2;
      endY = rect.top + rect.height/2;
      size = rect.width / logo.offsetWidth;
    }
    release = Math.max(start + 740, performance.now());
  });
  function paint(now) {
    if (!sp.isConnected || reduced.matches) { finish = null; done?.(); return; }
    const t = (now-start)/1000, p = clamp((now-release)/950);
    const settle = ease(clamp(p*1.35));
    const cx = w/2 + (endX-w/2)*settle, cy = h/2 + (endY-h/2)*settle;
    const growth = ease(clamp(t/.94));
    const z = .08 + .78*growth + (size-.86)*settle;
    logo.style.transform = 'translate('+(cx-w/2)+'px,'+(cy-h/2)+'px) scale('+z+') rotate('+(-75+75*growth)+'deg)';
    logo.style.opacity = clamp(t*5);
    sp.style.opacity = 1-ease(clamp((p-.67)/.33));
    g.clearRect(0,0,w,h);
    for (let i=0;i<grains.length;i++) {
      const s = grains[i], orbit = (s.phase + t*.58) % 1;
      if (orbit < s.orbit) s.lastX = null;
      s.orbit = orbit;
      const r = (1-orbit)**1.5 * Math.hypot(w,h)*.69 + w*.14*z;
      const a = s.angle + 6*orbit**3 + t*.36;
      let x = cx + Math.cos(a)*r, y = cy + Math.sin(a)*r*s.depth;
      let alpha = Math.min(1,orbit*9,(1-orbit)*8);
      if (p && points?.length) {
        const to = points[Math.floor(i*points.length/grains.length)];
        const f = ease(clamp((p-.18*s.phase)*2));
        x += (w/2 + to[0] - x)*f;
        y += (titleY + to[1] - y)*f;
        alpha += (1-alpha)*f;
      }
      if (s.lastX != null && i%4===0) {
        g.globalAlpha = alpha*.46;
        g.strokeStyle = s.color;
        g.beginPath(); g.moveTo(s.lastX,s.lastY); g.lineTo(x,y); g.stroke();
      }
      s.lastX = x; s.lastY = y;
      g.globalAlpha = alpha;
      g.fillStyle = s.color;
      g.fillRect(x,y,s.mass,s.mass);
    }
    if (p===1) { finish = null; done(); }
    else requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}
export const reveal = target => finish?.(target);

// L'astre s'enfonce puis le champ d'étoiles s'ouvre sur le jeu.
let entering = false;
export function dive(slot, mode) {
  if (entering) return;
  if (reduced.matches || !slot.animate) { mode.btn.click(); return; }
  entering = true;
  const box = slot.getBoundingClientRect(), w = innerWidth, h = innerHeight;
  const x = box.left + box.width/2, y = box.top + box.height/2;
  const g = surface(document.body,'flight');
  const stars = Array.from({length:light?62:136}, () => {
    const a = Math.random()*tau;
    return [Math.cos(a),Math.sin(a),Math.random()];
  });
  // Un seul anneau texturé, projeté à plusieurs profondeurs.
  const gate = document.createElement('canvas');
  gate.width = gate.height = 384;
  const ink = gate.getContext('2d');
  const edge = ink.createRadialGradient(192,192,50,192,192,192);
  const accent = mode.id === 'play' ? '162,86,255' : mode.col.join(',');
  edge.addColorStop(0,'rgba('+accent+',0)');
  edge.addColorStop(.55,'rgba('+accent+',.24)');
  edge.addColorStop(.70,'rgba('+accent+',.74)');
  edge.addColorStop(.73,'#ffeaff');
  edge.addColorStop(.755,'#ff93cd9c');
  edge.addColorStop(1,'#573dff00');
  ink.fillStyle = edge;
  ink.fillRect(0,0,384,384);
  for (let i=0;i<36;i++) {
    ink.strokeStyle = palette[i%5];
    ink.globalAlpha = .2 + Math.random()*.7;
    const a = Math.random()*tau;
    ink.beginPath(); ink.arc(192,192,135+Math.random()*34,a,a+.045+Math.random()*.63); ink.stroke();
  }
  const zoom = slot.animate([{transform:'scale(.93)'},{transform:'scale(1.09)',offset:.38},{transform:'scale(3.2)'}],
    {duration:410,easing:'ease-in',fill:'forwards'});
  const start = performance.now();
  let opened = false;
  function open() {
    opened = true;
    mode.btn.click();
  }
  function clean() { zoom.cancel(); g.canvas.remove(); entering = false; }
  function frame(now) {
    const t = clamp((now-start)/760);
    if (t===1) { if (!opened) open(); clean(); return; }
    const opacity = ease(clamp((t-.12)*3.25)) * (1-ease(clamp((t-.48)/.52)));
    g.clearRect(0,0,w,h);
    g.globalAlpha = opacity;
    g.fillStyle = '#07041b'; g.fillRect(0,0,w,h);
    g.save();
    g.translate(x,y);
    g.globalCompositeOperation = 'lighter';
    for (let i=0;i<4;i++) {
      const k = clamp(t*1.72 - i*.17);
      const r = Math.min(w,h)*(.05+1.6*k*k);
      g.globalAlpha = Math.sin(k*Math.PI) * (1-t*.58);
      g.rotate(.8+t*1.32);
      g.drawImage(gate,-r,-r,2*r,2*r);
    }
    g.restore();
    for (const [dx,dy,z] of stars) {
      const d = 8 + (z+.04)**2 * w * (.12 + 6*t**3);
      g.globalAlpha = Math.sin(t*Math.PI)*(.37+.62*z);
      g.strokeStyle = z>.7 ? '#bceaff' : '#f6bcff';
      g.lineWidth = .6+z*1.6;
      g.beginPath(); g.moveTo(x+dx*d*.62,y+dy*d*.62); g.lineTo(x+dx*d,y+dy*d); g.stroke();
    }
    if (!opened && t>=.43) open();
    requestAnimationFrame(frame);
  }
  // La permission de mouvement iOS exige le geste d'origine.
  if (mode.id==='shaker') open();
  requestAnimationFrame(frame);
}

// Un ruban par doigt. Le calque est retiré après extinction de la dernière trace.
export function installTrace() {
  const paths = new Map();
  let g, raf = 0;
  function draw(now) {
    raf = 0;
    g.clearRect(0,0,innerWidth,innerHeight);
    g.lineCap = 'round';
    for (const [id,path] of paths) {
      const pts = path.points;
      while (pts.length && now-pts[0].t>255) pts.shift();
      if (!pts.length) { if (!path.down) paths.delete(id); continue; }
      for (let i=0;i<pts.length;i++) {
        const a = pts[i-1] || pts[i], b = pts[i], f = clamp(1-(now-b.t)/255);
        g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x+.01,b.y);
        g.globalAlpha = f*.24; g.lineWidth = 10*f; g.strokeStyle = '#9578ff'; g.stroke();
        g.globalAlpha = f*.86; g.lineWidth = 2.6*f; g.strokeStyle = '#b7f4ff'; g.stroke();
        if (b.first) {
          g.beginPath(); g.arc(b.x,b.y,6+22*(1-f),0,tau);
          g.lineWidth = 1.6*f; g.stroke();
        }
      }
    }
    if ([...paths.values()].some(p=>p.points.length)) raf = requestAnimationFrame(draw);
    else { g.canvas.remove(); g = null; }
  }
  function sample(e) {
    const id = e.pointerId, first = e.type==='pointerdown';
    if (first && e.button===0 && !reduced.matches) paths.set(id,{down:true,points:[]});
    const path = paths.get(id);
    if (!path?.down) return;
    if (e.type==='pointerup' || e.type==='pointercancel') {
      path.down = false;
      if (!path.points.length) paths.delete(id);
      return;
    }
    if (first || !g) {
      const parent = document.querySelector('dialog[open]') || document.body;
      if (!g) g = surface(parent,'finger-light');
      else if (g.canvas.parentNode !== parent) parent.append(g.canvas);
    }
    path.points.push({x:e.clientX,y:e.clientY,t:performance.now(),first});
    if (path.points.length>30) path.points.shift();
    if (!raf) raf = requestAnimationFrame(draw);
  }
  for (const type of ['pointerdown','pointermove','pointerup','pointercancel']) {
    window.addEventListener(type,sample,{capture:true,passive:true});
  }
  window.addEventListener('blur',()=>paths.clear());
}
