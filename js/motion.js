const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const light = (navigator.hardwareConcurrency || 4) <= 4;
const tau = 2 * Math.PI;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = t => t * t * (3 - 2 * t);
const palette = ['#97e6ff','#c6b2ff','#ff9ad8','#ffce91','#ffffff'];
function surface(parent, name) {
  const c = document.createElement('canvas');
  c.className = name;
  c.setAttribute('aria-hidden', 'true');
  parent.append(c);
  const x = c.getContext('2d');
  fit(x);
  return x;
}
function fit(x) {
  const c = x.canvas;
  const scale = Math.min(light ? 1 : 1.5, devicePixelRatio, 1100 / Math.max(innerWidth,innerHeight));
  c.width = Math.ceil(innerWidth * scale);
  c.height = Math.ceil(innerHeight * scale);
  x.scale(scale,scale);
}

// Les dégradés sont calculés une seule fois. Les grains utilisent de petits
// disques lumineux plutôt que des flous recalculés pour chaque particule.
function texture(size, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2;
  const fill = g.createRadialGradient(r,r,0,r,r,r);
  for (const [pos, color] of stops) fill.addColorStop(pos, color);
  g.fillStyle = fill;
  g.fillRect(0,0,size,size);
  return c;
}
const smooth = x => ease(clamp(x));
const mix = (a,b,t) => a + (b-a)*t;
function stamp(g, sprite, x, y, radius, alpha, ry = radius) {
  if (alpha <= .002 || radius <= 0) return;
  g.globalAlpha = clamp(alpha);
  g.drawImage(sprite, x-radius, y-ry, radius*2, ry*2);
}

let preparedDust;
export function beginLoading() {
  const sp = document.getElementById('splash');
  if (!sp || reduced.matches) return;
  requestAnimationFrame(() => {
    if (!sp.isConnected || sp.classList.contains('dissolve') || reduced.matches) return;
    try { preparedDust = studioDust(sp); } catch { /* Fondu simple si nécessaire. */ }
  });
}

// Les grains partent des traits du texte affiché, avec sa police et son espacement.
function studioDust(sp) {
  const label = sp.querySelector('b'), style = getComputedStyle(label);
  const w = label.offsetWidth, h = label.offsetHeight;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g || !w || !h) return;
  g.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
  g.textBaseline = 'middle';
  const spacing = parseFloat(style.letterSpacing) || 0;
  let left = parseFloat(style.paddingLeft) || 0;
  for (const letter of label.textContent) {
    g.fillText(letter,left,h/2);
    left += g.measureText(letter).width + spacing;
  }
  const pixels = g.getImageData(0,0,w,h).data, origins = [];
  for (let i=3;i<pixels.length;i+=4) if (pixels[i]>60) origins.push(i>>2);
  if (!origins.length) return;
  const rand = Math.random;
  const points = Array.from({length:light?520:1050},()=>{
    const index = origins[Math.floor(rand()*origins.length)];
    const x = index%w + rand(), y = Math.floor(index/w) + rand();
    const angle = rand()*tau, radius = 18+rand()**1.5*116;
    return {x,y,delay:x/w*.28+rand()*.05,life:.42+rand()*.15,
      size:.65+rand()**2*1.1,dx:Math.cos(angle)*radius*.48,dy:Math.sin(angle)*radius-9};
  });
  const scale = Math.min(light?1.5:2, devicePixelRatio);
  canvas.width = Math.ceil((w+144)*scale);
  canvas.height = Math.ceil((h+304)*scale);
  canvas.style.width = (w+144)+'px';
  canvas.style.height = (h+304)+'px';
  g.scale(scale,scale);
  g.translate(72,152);
  g.fillStyle = '#f6f5ff';
  function draw(t) {
    const edge = (t-.025)/.28*w;
    const mask = 'linear-gradient(90deg,transparent '+(edge-28)+'px,black '+(edge+28)+'px)';
    label.style.webkitMaskImage = label.style.maskImage = mask;
    g.clearRect(-72,-152,w+144,h+304);
    for (const p of points) {
      const a = (t-p.delay)/p.life;
      if (a<=0 || a>=1) continue;
      const travel = a*(2-a);
      g.globalAlpha = .95*smooth(a*12)*(1-smooth((a-.25)/.75));
      g.fillRect(p.x+p.dx*travel,p.y+p.dy*travel,p.size,p.size);
    }
  }
  return { canvas, draw, w, h };
}

// Le reflet tourne en boucle. Seul le fondu de sortie doit se terminer.
export async function reveal() {
  const sp = document.getElementById('splash');
  let dust = preparedDust, frame;
  preparedDust = null;
  if (!sp?.getAnimations || reduced.matches) return;
  const label = sp.querySelector('b');
  if (!dust || dust.w !== label.offsetWidth || dust.h !== label.offsetHeight) {
    try { dust = studioDust(sp); } catch { dust = null; }
  }
  if (dust) sp.append(dust.canvas);
  sp.classList.add('dissolve');
  const fade = sp.getAnimations().find(a => a.animationName === 'studio-reveal');
  if (fade && dust) {
    const render = () => {
      dust.draw(fade.currentTime/1000);
      frame = requestAnimationFrame(render);
    };
    render();
  }
  await fade?.finished.catch(() => {});
  cancelAnimationFrame(frame);
}

// Ne proposer le geste que si le panneau a une sortie sans validation.
const dismissButtons = [
  '.pr-back','#o-close','#rk-close','#rk-later','#pf-close','#ed-cancel','#flame-close',
  '#cl-x','#mn-hok','#mn-cxok','#mn-thok','#dl-x','#qs-close','#gl-x','#ad-x2',
  '.co-cr [data-x]','.ps-x','.ev-x','.im-x','.ob-x','.shx-top > button','.bowl-close'
].join(',');

export function enableDismiss(root) {
  const panel = root.matches('.modal') ? root.firstElementChild : root;
  if (!panel || panel.classList.contains('swipe-panel')) return;
  const close = root.querySelector(dismissButtons) ||
    [...panel.querySelectorAll('.btns > button')].find(b => b.textContent.trim() === 'Fermer');
  if (!close) return;

  panel.classList.add('swipe-panel');
  const grip = document.createElement('div');
  grip.className = 'swipe-grip';
  grip.setAttribute('aria-hidden','true');
  panel.append(grip);
  const title = panel.querySelector(':scope > :is(.settings-head,.ps-top,.shx-top,.hub-hd,.ad-hd,.ev-hd,.ob-top,.ed-prev,.pf-ban,.vd-hero,h2)');
  title?.classList.add('swipe-title');

  let drag, settling = false;
  function start(e) {
    if (settling || drag || root.classList.contains('out') || !e.isPrimary || e.button !== 0 || close.disabled ||
        close.hidden || e.target.closest('button,input,select,textarea,a,[role=button]')) return;
    const rect = panel.getBoundingClientRect();
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,dy:0,rect};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dy = e.clientY-drag.y;
    if (!drag.dy && (Math.abs(dy)<6 || Math.abs(dy)<Math.abs(e.clientX-drag.x))) return;
    drag.dy = dy;
    if (!reduced.matches) panel.style.translate = '0 '+dy+'px';
  }
  async function end(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const {dy,time,rect} = drag;
    drag = null;
    if (!dy) return;
    const distance = Math.abs(dy);
    const flick = distance>34 && distance/(e.timeStamp-time)>.65;
    const dismiss = e.type==='pointerup' && (flick || distance>Math.min(96,rect.height*.22));
    const exit = dy>0 ? innerHeight-rect.top : -rect.bottom;
    settling = true;
    const effects = [];
    if (!reduced.matches && panel.animate) {
      const timing = {duration:dismiss?210:260,easing:'cubic-bezier(.2,.8,.25,1)',fill:'forwards'};
      effects.push(panel.animate([{translate:'0 '+dy+'px'},{translate:'0 '+(dismiss?exit:0)+'px'}],timing));
      if (dismiss) effects.push(root.animate([{opacity:1},{opacity:0}],timing));
      await Promise.allSettled(effects.map(a=>a.finished));
    }
    panel.style.removeProperty('translate');
    if (dismiss && root.isConnected && !close.disabled && close.getClientRects().length) {
      // Un geste délibéré peut finir pendant la protection contre les taps accidentels.
      close.dataset.swipeClose = '';
      try { close.click(); } finally { delete close.dataset.swipeClose; }
      if (root.classList.contains('out')) root.style.visibility = 'hidden';
    }
    effects.forEach(a=>a.cancel());
    settling = false;
  }
  for (const zone of [grip,title]) {
    if (!zone) continue;
    zone.addEventListener('pointerdown',start);
    zone.addEventListener('pointermove',move);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) zone.addEventListener(type,end);
  }
}

// Les actions de l'accueil montent leur panneau pendant le clic. À la
// remontée de l'événement, il est prêt mais n'a pas encore été peint.
export function installPanelMotion(home) {
  const targets = [
    ['.hm-pf', '#rk-edit.on, #rk-ask.on'],
    ['#b-set2', '#m-settings.on'],
    ['.hm-lv', '.ps:not(.out)'],
    ['.hm-cv', '.vd-card'],
    ['.hm-ev', '#ev'],
    ['.hm-flame', '#flame-panel']
  ];
  let opening;
  home.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !button.animate) return;
    const target = targets.find(([selector]) => button.matches(selector));
    if (!target) return;
    const el = document.querySelector(target[1]);
    if (!el) return;
    const panel = el.closest('.modal') || el;
    const content = panel.querySelector(':scope > .card');
    // Remplacer les anciens fondus et rebonds sans toucher aux animations internes.
    for (const node of [panel, content]) {
      for (const a of node?.getAnimations() || []) {
        if (['fade','rise','ps-in','ev-in'].includes(a.animationName)) a.cancel();
      }
    }
    opening?.cancel();
    if (reduced.matches) return;

    // Déploiement depuis le bouton, uniquement en transform/opacity (carte graphique) : l'ancienne découpe en cercle (clip-path)
    // faisait redessiner tout le panneau et son fond flouté à chaque image — saccade marquée à la première ouverture.
    const box = button.getBoundingClientRect();
    const x = box.left + box.width/2, y = box.top + box.height/2;
    const timing = {duration:440, easing:'cubic-bezier(.2,.9,.22,1)'};
    let wave;
    if (content && content !== panel) {
      const r = content.getBoundingClientRect(), dx = x - (r.left + r.width/2), dy = y - (r.top + r.height/2);
      const k = Math.max(.12, Math.min(.4, box.width / (r.width || 1)));
      wave = panel.animate([{opacity:0},{opacity:1}], {duration:260, easing:'ease-out'});
      content.animate([
        {transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+k+')', opacity:0},
        {opacity:1, offset:.35},
        {transform:'none', opacity:1}
      ], timing);
    } else {
      // panneau plein écran (pass, événement…) : il grandit depuis le bouton
      panel.style.transformOrigin = x+'px '+y+'px';
      wave = panel.animate([
        {transform:'scale(.18)', opacity:0},
        {opacity:1, offset:.4},
        {transform:'none', opacity:1}
      ], timing);
    }
    opening = wave;
    // Les zones pas encore recouvertes ne doivent pas ouvrir un second panneau.
    home.classList.add('hm-opening');
    const clear = () => {
      if (opening !== wave) return;
      home.classList.remove('hm-opening');
      opening = null;
    };
    wave.finished.then(clear, clear);
  });
}

// La cuve est déjà en place derrière l'ouverture. Le bord de l'astre
// et la découpe de la cuve suivent exactement la même courbe.
export function dive(slot, mode) {
  const root = document.documentElement;
  if (root.classList.contains('entering') || root.classList.contains('mn-open')) return;
  // Duel ouvre d'abord un choix de salon, pas une partie.
  if (reduced.matches || mode.id==='duel' || mode.id==='problem' || !CSS.supports('clip-path','circle(1px)')) {
    mode.btn.click();
    return;
  }
  const game = document.getElementById('mn');
  const g = surface(document.body,'flight');
  const box = slot.getBoundingClientRect();
  const face = (slot.querySelector('.hm-it.on .hm-ib') || slot).getBoundingClientRect();
  const pressed = box.width/slot.offsetWidth;
  // Conserver le centre de l'astre même au sommet de son flottement.
  const shift = (face.top + face.height/2 - box.top - box.height/2)/box.height;
  let w, h, x, y, limit, size;
  function measure() {
    w = innerWidth; h = innerHeight;
    const rect = slot.getBoundingClientRect();
    size = slot.offsetWidth;
    x = rect.left + rect.width/2;
    y = rect.top + rect.height/2 + shift*size*pressed;
    limit = Math.hypot(Math.max(x,w-x),Math.max(y,h-y));
  }
  measure();
  const tint = mode.id==='play' ? '193,105,255' : mode.col.join(',');
  const fringe = texture(512,[
    [0,'#0000'],[.56,'#0000'],[.765,'rgba('+tint+',.28)'],
    [.796,'#ffd9a8b8'],[.803,'#fff9efdb'],[.825,'rgba('+tint+',.48)'],[1,'#0000']
  ]);
  const sparks = Array.from({length:light ? 36 : 86}, (_,i) => ({
    angle:i*2.39996, speed:.55+Math.random()*.65, size:.45+Math.random()*1.25
  }));
  function clean() {
    slot.style.removeProperty('transform');
    game.style.removeProperty('clip-path');
    game.style.removeProperty('opacity');
    game.style.removeProperty('--approach');
    root.classList.remove('entering');
    if (!game.classList.contains('on')) game.classList.remove('from-menu');
    g.canvas.remove();
  }
  root.classList.add('entering');
  game.classList.add('from-menu');
  try { mode.btn.click(); } catch (error) { clean(); throw error; }
  if (!game.classList.contains('on')) { clean(); return; }
  let start;
  function frame(now) {
    start ??= now;
    const t = clamp((now-start)/730);
    if (t===1 || reduced.matches || !game.classList.contains('on')) {
      clean();
      return;
    }
    // Le premier appui peut aussi déclencher le plein écran sur Android.
    if (w!==innerWidth || h!==innerHeight) {
      slot.style.removeProperty('transform');
      fit(g);
      measure();
    }
    const focus = smooth(t/.26);
    const open = smooth((t-.12)/.85);
    const radius = limit * open**1.52;
    const zoom = mix(pressed,1.08,focus) + radius/(size*.21);
    slot.style.transform = 'translateY('+shift*size*(pressed-zoom)+'px) scale('+zoom+')';
    game.style.clipPath = 'circle('+radius+'px at '+x+'px '+y+'px)';
    game.style.opacity = smooth((t-.13)/.24);
    game.style.setProperty('--approach', 1+.28*(1-smooth((t-.16)/.84)));
    g.clearRect(0,0,w,h);
    const energy = smooth(t/.3)*(1-smooth((t-.56)/.38));
    stamp(g,fringe,x,y,radius*1.25,energy*.88);
    // Éclats tangentiels portés par le front lumineux, à l'extérieur de la zone de visée.
    for (const s of sparks) {
      const r = (radius+size*.12)*s.speed;
      const a = s.angle+open*.75;
      g.globalAlpha = energy*.88;
      g.fillStyle = palette[Math.floor(s.size*3)%5];
      g.fillRect(x+Math.cos(a)*r, y+Math.sin(a)*r,s.size,s.size);
    }
    requestAnimationFrame(frame);
  }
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
