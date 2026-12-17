// Les trois séquences utilisent le temps réel et s'arrêtent dès la dernière image.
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

// Trois courants précalculés. Seules leur échelle, leur rotation et leur
// opacité changent pendant que le thread principal construit l'accueil.
export function beginLoading() {
  const sp = document.getElementById('splash');
  if (!sp || reduced.matches || !sp.getAnimations) return;
  const cloud = document.createElement('div');
  cloud.className = 'infall';
  cloud.setAttribute('aria-hidden','true');
  for (let i=0; i<(light ? 2 : 3); i++) {
    const layer = document.createElement('canvas');
    const r = light ? 144 : 200;
    layer.width = layer.height = r*2;
    const g = layer.getContext('2d');
    g.translate(r,r);
    for (let j=0; j<(light ? 70 : 104); j++) {
      const d = Math.sqrt(Math.random())*.96;
      const a = j*Math.PI + d*2.7 + Math.random()*1.7;
      const x = r*d*Math.cos(a), y = r*d*Math.sin(a);
      g.fillStyle = palette[j%palette.length];
      g.globalAlpha = .45 + Math.random()*.55;
      const size = .55 + Math.random()**3*1.25;
      g.beginPath();
      g.arc(x,y,size,0,tau);
      g.fill();
      if (size>1.1) {
        g.globalAlpha = .12;
        g.beginPath();
        g.arc(x,y,size*2.4,0,tau);
        g.fill();
      }
    }
    cloud.append(layer);
  }
  sp.append(cloud);
  sp.classList.add('gather');
}

export async function reveal() {
  const sp = document.getElementById('splash');
  if (!sp?.classList.contains('gather') || reduced.matches) return;
  // Garder le noyau en mouvement si les ressources tardent à arriver.
  const wait = animation => animation?.finished.catch(() => {});
  await wait(sp.querySelector('.infall').getAnimations()[0]);
  if (reduced.matches) return;
  sp.classList.add('burst');
  await wait(sp.getAnimations().find(a => a.animationName==='critical-reveal'));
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
    ['.hm-modes', '.hm-picker[open]']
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
    const content = panel.querySelector(':scope > .card, :scope > .hm-sheet');
    // Remplacer les anciens fondus et rebonds sans toucher aux animations internes.
    for (const node of [panel, content]) {
      for (const a of node?.getAnimations() || []) {
        if (['fade','rise','ps-in','ev-in'].includes(a.animationName)) a.cancel();
      }
    }
    opening?.cancel();
    if (reduced.matches || !CSS.supports('clip-path','circle(1px)')) return;

    const box = button.getBoundingClientRect();
    const x = box.left + box.width/2, y = box.top + box.height/2;
    const radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)) + 2;
    const circle = r => 'circle('+r+'px at '+x+'px '+y+'px)';
    const timing = {duration:420, easing:'cubic-bezier(.27,.06,.17,1)'};
    // Découper directement le panneau, sans capture ni canvas par image.
    const wave = panel.animate([
      {clipPath:circle(Math.min(box.width,box.height)/2)},
      {clipPath:circle(radius)}
    ], timing);
    opening = wave;
    if (content) content.animate([
      {transform:'translateY('+(y-innerHeight/2)*.05+'px) scale(.97)'},
      {transform:'none'}
    ], timing);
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
  if (reduced.matches || mode.id==='duel' || !CSS.supports('clip-path','circle(1px)')) {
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
  // Préserver l'activation utilisateur pour le capteur du Shaker sur iOS.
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
