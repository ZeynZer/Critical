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

// Un masque de la taille du nom, dessiné une seule fois. Chaque point
// appartient à un seul groupe de poussière et conserve sa position de départ.
function splitName(label) {
  const style = getComputedStyle(label);
  const bands = light ? 5 : 7, count = light ? 4 : 6;
  const mask = document.createElement('canvas');
  const ctx = mask.getContext('2d', {willReadFrequently:true});
  if (!ctx) return;
  if (!('letterSpacing' in ctx)) label.style.letterSpacing = 'normal';
  const width = Math.ceil(label.offsetWidth / bands), height = label.offsetHeight;
  if (!width || !height) return;
  mask.width = bands * width;
  mask.height = height;
  ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
  ctx.letterSpacing = style.letterSpacing;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = style.color;
  ctx.fillText(label.textContent, (mask.width + parseFloat(style.paddingLeft))/2, height/2);
  const pixels = new Uint32Array(ctx.getImageData(0,0,mask.width,height).data.buffer);
  const dust = document.createElement('div');
  dust.className = 'word-dust';
  dust.setAttribute('aria-hidden','true');
  dust.style.width = mask.width+'px';
  dust.style.height = height+'px';
  for (let b=0; b<bands; b++) {
    const layers = Array.from({length:count}, () => new ImageData(width,height));
    const bits = layers.map(layer => new Uint32Array(layer.data.buffer));
    for (let y=0; y<height; y++) {
      for (let x=0; x<width; x++) {
        const pixel = pixels[y*mask.width + b*width + x];
        if (pixel) bits[Math.floor(Math.random()*count)][y*width+x] = pixel;
      }
    }
    for (const layer of layers) {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      c.style.left = b*width+'px';
      c.getContext('2d').putImageData(layer,0,0);
      // Le souffle emporte les lettres de gauche à droite, par filets décalés.
      const speed = .45 + Math.random()*.75;
      c.style.setProperty('--delay', (b*280/bands + Math.random()*65)+'ms');
      c.style.setProperty('--dx', (Math.random()*106-25)*speed+'px');
      c.style.setProperty('--dy', (Math.random()*144-113)*speed+'px');
      c.style.setProperty('--turn', (Math.random()*100-50)+'deg');
      dust.append(c);
    }
  }
  return dust;
}

export function beginLoading() {
  const label = document.querySelector('#splash b');
  if (!label || reduced.matches) return;
  // Le texte HTML et le fondu restent disponibles si le canvas est indisponible.
  try {
    const dust = splitName(label);
    if (dust) label.after(dust);
  } catch { /* Accès aux pixels restreint. */ }
}

export async function reveal() {
  const sp = document.getElementById('splash');
  if (!sp?.getAnimations || reduced.matches) return;
  const wait = animation => animation?.finished.catch(() => {});
  await wait(sp.querySelector('b').getAnimations()[0]);
  if (reduced.matches) return;
  sp.classList.add('dissolve');
  await wait(sp.getAnimations()[0]);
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
