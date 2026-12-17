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

// La poussière à l'arrivée épouse la police et la position réelles du titre.
function letters(title) {
  const style = getComputedStyle(title);
  const c = document.createElement('canvas');
  c.width = title.clientWidth;
  c.height = title.clientHeight;
  const x = c.getContext('2d');
  x.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.letterSpacing = style.letterSpacing;
  x.fillText(title.textContent, c.width / 2, c.height / 2);
  const pixels = x.getImageData(0,0,c.width,c.height).data;
  const points = [];
  for (let i=0;i<c.width*c.height;i++) {
    if (pixels[4*i+3]>120) points.push([i%c.width-c.width/2, Math.floor(i/c.width)-c.height/2]);
  }
  return points;
}

let finish;
export function beginLoading() {
  const sp = document.getElementById('splash');
  if (!sp || reduced.matches) return;
  const g = surface(sp,'infall');
  const w = innerWidth, h = innerHeight, unit = Math.min(w,h*.62,510);
  const start = performance.now(), far = Math.hypot(w,h)*.61;
  const halo = texture(256, [[0,'#ffecdb'],[.12,'#ffab80d9'],[.35,'#f25c9960'],[.69,'#7e42fd22'],[1,'#481cfa00']]);
  const core = texture(256, [[0,'#fffdec'],[.41,'#ffe9b8'],[.68,'#ff965b'],[.87,'#e5377b99'],[1,'#ec32bb00']]);
  const sparks = palette.map(c => texture(24, [[0,'#fff'],[.23,c],[.43,c+'80'],[1,c+'00']]));
  // Chaque grain conserve son orbite et sa vitesse de sortie. Les trois
  // courants s'enroulent dans des plans inclinés avant de se comprimer.
  const grains = Array.from({length:light ? 640 : 1320}, (_,i) => {
    const a = Math.random()*tau, z = 2*Math.random()-1;
    const spread = Math.sqrt(1-z*z);
    return {
      seed:Math.random(), plane:i%3, angle:a, lat:z,
      vx:spread*Math.cos(a), vy:spread*Math.sin(a),
      speed:.37+Math.random()*.95, sprite:sparks[i%5],
      mass:.9+Math.random()**3*1.65, letter:i%3!==0
    };
  });
  let release = Infinity, done, points, titleY = h*.14, endY = h*.46;
  finish = target => new Promise(resolve => {
    done = resolve;
    const title = document.querySelector('.hm-play .logo');
    if (title?.clientWidth && title.clientHeight) {
      points = letters(title);
      const rect = title.getBoundingClientRect();
      titleY = rect.top + rect.height/2;
    }
    const rect = target?.getBoundingClientRect();
    if (rect?.width) endY = rect.top + rect.height/2;
    // Si le réseau tarde, le noyau continue à vivre sans rejouer la séquence.
    release = Math.max(start + 1050, performance.now());
  });
  function paint(now) {
    if (!sp.isConnected || reduced.matches) { finish = null; done?.(); return; }
    const t = Math.max(0,now-start)/1000, p = clamp((now-release)/1040);
    const growth = smooth(t/.98), squeeze = smooth(p/.205);
    const blow = clamp((p-.205)/.795);
    const shock = 1 - (1-blow)**4;
    const cx = w/2, cy = mix(h*.46,endY,squeeze);
    const radius = unit*(.009+.105*growth)*(1-.73*squeeze)*(1+.035*Math.sin(t*7));
    const energy = (.12+.74*growth+.14*squeeze)*(1-smooth(blow*3.4));
    const flash = Math.exp(-(((p-.245)/.079)**2));
    g.clearRect(0,0,w,h);
    g.globalCompositeOperation = 'lighter';
    stamp(g,halo,cx,cy,unit*(.26+.54*growth),energy*.68);
    stamp(g,core,cx,cy,radius*1.12,energy*.85);
    for (let i=0;i<grains.length;i++) {
      const s = grains[i];
      const arrival = smooth((t-.55*s.seed)/.82);
      const distance = (1-arrival)**2 * far * s.speed * (1-squeeze);
      const a = s.angle + t*(.6+s.speed) + 2.7*arrival + 1.18*squeeze;
      const cos = Math.cos(a), sin = Math.sin(a);
      const depth = Math.sqrt(1-s.lat*s.lat);
      const shell = radius * (.86+.2*Math.sin(3*a+5*s.lat+t*3));
      const ring = shell*depth + distance;
      const height = shell*s.lat + distance*(sin*.24+s.lat*.17);
      const inclination = s.plane*.85 - .96;
      const ex = cos*ring, ey = height*(.8+.2*arrival);
      const scale = 1/(1-.2*sin*depth);
      let x = (ex*Math.cos(inclination)-ey*Math.sin(inclination))*scale;
      let y = (ex*Math.sin(inclination)+ey*Math.cos(inclination))*scale;
      let alpha = (.42+.48*s.seed)*smooth((t+.1-s.seed*.21)*3);
      let size = s.mass * scale * (1.13+growth*.4);
      if (blow>0) {
        const d = far*shock*s.speed*(s.letter && points?.length ? .35 : 1);
        x = x*(1-shock)+d*s.vx;
        y = y*(1-shock)+d*s.vy;
        if (s.letter && points?.length) {
          const pt = points[Math.floor(i*points.length/grains.length)];
          const f = smooth((blow-s.seed*.13)/.54);
          x = mix(x,pt[0],f);
          y = mix(y,pt[1]+titleY-cy,f);
          size = mix(size,1.95,f);
          alpha = mix(alpha,1,f);
        }
        alpha *= 1-smooth((blow-.75)*4);
      } else if (distance<radius) {
        // Accumulation sur l'enveloppe, avec occultation du côté opposé.
        alpha *= .18+.72*(sin*depth+1)/2;
      }
      x += cx; y += cy;
      if (s.x != null && i%5===0 && (distance>3 || blow>0)) {
        const dx = x-s.x, dy = y-s.y;
        const k = Math.min(.95, 29/(Math.hypot(dx,dy)+.01));
        g.globalAlpha = alpha*.46;
        g.strokeStyle = palette[i%4];
        g.lineWidth = .85;
        g.beginPath(); g.moveTo(x-dx*k,y-dy*k); g.lineTo(x,y); g.stroke();
      }
      s.x = x; s.y = y;
      stamp(g,s.sprite,x,y,size,alpha);
    }
    stamp(g,halo,cx,cy,unit*(.32+shock*1.28),flash);
    stamp(g,halo,cx,cy,unit*1.05,flash,.012*unit+flash*.038*unit);
    stamp(g,core,cx,cy,unit*(.014+.22*shock),flash);
    // Le ciel réel se révèle sous les débris. Le titre prend leur relais.
    if (p>0) {
      sp.style.setProperty('--veil', 1-smooth((p-.215)/.65));
      sp.style.setProperty('--credit', 1-smooth(p/.28));
    }
    if (p===1) { finish = null; done(); }
    else requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}
export const reveal = target => finish?.(target);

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
