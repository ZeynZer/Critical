// Le ciel et les parois sont composés hors écran, jamais recalculés à chaque image.
const TAU = Math.PI * 2;
const dust = new Image();
// La taille du WebP peut être connue alors que drawImage ne peint encore
// rien. L'accueil et la cuve partagent le même signal pour invalider leurs caches.
let dustReady = false;
const decoded = new Promise(resolve => {
  dust.onload = async () => {
    try { await dust.decode?.(); }
    catch { /* Certains navigateurs refusent decode() malgré un chargement réussi. */ }
    dustReady = dust.complete && dust.naturalWidth > 0;
    resolve(dustReady);
  };
  dust.onerror = () => resolve(false);
  dust.src = 'assets/nebula.webp';
});
export const skyDecoded = () => decoded;
export const skyReady = fn => { decoded.then(ready => { if (ready) fn(); }); };
export const hasDust = () => dustReady;
const tint = (hue, light, opacity = 1) => 'hsla(' + hue + ',92%,' + light + '%,' + opacity + ')';
const rnd = n => { const x = Math.sin(n * 157.11 + 222.4) * 43758; return x - Math.floor(x); };

function ramp(gradient, stops) {
  for (const [pos, color] of stops) gradient.addColorStop(pos, color);
  return gradient;
}
function glow(ctx, x, y, radius, stops) {
  ctx.fillStyle = ramp(ctx.createRadialGradient(x, y, 0, x, y, radius), stops);
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// La planète reste hors de l'axe de tir. Seul un arc de son atmosphère est visible.
function horizon(ctx, w, h, hue, depth, wide) {
  const r = wide ? Math.max(w * 1.14, h * 0.56) : Math.min(w * (0.54 + 0.18 * rnd(depth)), h * 0.38);
  const x = wide ? w * 1.03 : -r * 0.54, y = wide ? h * 0.54 + r : h * (0.14 + 0.06 * rnd(depth + 3));
  const a = wide ? -1.96 : 0.4 + 0.3 * rnd(depth + 9), lx = x + r * Math.cos(a), ly = y + r * Math.sin(a);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, x, y, r * 1.3, [[0, 'transparent'], [0.75, tint(hue, 63, 0.62)], [0.8, tint(hue, 54, 0.32)], [1, 'transparent']]);
  glow(ctx, lx, ly, r * 0.69, [[0, '#fffaeb'], [0.1, tint(hue - 22, 72, 0.94)], [0.42, tint(hue, 56, 0.49)], [1, 'transparent']]);
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.fillStyle = ramp(ctx.createRadialGradient(x, y, 0, x, y, r), [
    [0, '#030417'], [0.72, '#080d28'], [0.93, tint(hue + 9, 15)], [0.987, tint(hue, 40)], [1, tint(hue - 18, 83)]
  ]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (hasDust()) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.55;
    ctx.drawImage(dust, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, lx, ly, r * 0.46, [[0, tint(hue - 24, 83)], [0.19, tint(hue, 55, 0.36)], [1, 'transparent']]);
  ctx.strokeStyle = ramp(ctx.createLinearGradient(0, y - r, 0, y + r), [
    [0, 'transparent'], [0.49, tint(hue, 60, 0.28)], [0.75, '#fff'], [1, 'transparent']
  ]);
  ctx.lineWidth = Math.max(1.3, w * 0.004);
  ctx.stroke();
  ctx.restore();
  // Lueur rasante sur la courbure, plus fine et plus chaude au lever du soleil.
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = ramp(ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 0.62), [
    [0, '#fffce7'], [0.19, tint(hue - 18, 82)], [0.66, tint(hue, 63, 0.54)], [1, 'transparent']
  ]);
  ctx.beginPath(); ctx.arc(x, y, r * 1.002, 0, TAU);
  ctx.lineWidth = Math.max(1.25, 0.006 * r);
  ctx.stroke();
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(a); ctx.scale(0.35, 1);
  glow(ctx, 0, 0, r * 0.17, [[0, '#fffce4'], [0.24, '#ffe7bba3'], [1, 'transparent']]);
  ctx.restore();
  ctx.restore();
  return { x, y, r, a };
}

export function paintSky(ctx, w, h, theme, depth, wide = false) {
  const hue = theme.h[depth % theme.h.length], spread = theme.sp;
  const seed = depth * 31.7;
  ctx.save();
  // Le dégradé colore une carte de poussière neutre, commune à tous les thèmes.
  if (depth % 2) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = ramp(ctx.createLinearGradient(w, 0, w * 0.2, h), [
    [0, tint(hue - spread * 0.35, 29)], [0.22, tint(hue - 16, 55)],
    [0.42, tint(hue + spread * 0.68, 51)], [0.68, tint(hue + 18, 24)],
    [0.87, tint(hue + spread * 0.9, 56)], [1, tint(hue, 27)]
  ]);
  ctx.fillRect(0, 0, w, h);
  if (hasDust()) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    if (depth % 4 >= 2) { ctx.translate(0, h); ctx.scale(1, -1); }
    const extra = w * (0.32 + 0.41 * rnd(depth + 72));
    ctx.drawImage(dust, -extra * rnd(seed), -h * 0.35 * rnd(seed + 11), w + extra, h * 1.37);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(2,5,21,' + (hasDust() ? 0.56 - theme.a : 0.8) + ')';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'screen';
  // Trois distances apparentes. Pas de croix ni d'objet de la taille d'un astre jouable.
  const count = Math.min(1520, Math.round(w * h / 275));
  for (let i = 0; i < count; i++) {
    const x = rnd(seed + i * 1.71) * w, y = rnd(seed + i * 2.67) * h;
    const z = rnd(seed + i * 4.93) ** 6, r = (0.42 + 0.96 * z) * Math.max(0.7, w / 480);
    if (z > 0.87) glow(ctx, x, y, r * 4.8, [[0, tint(hue - 20, 84, 0.6)], [1, 'transparent']]);
    ctx.fillStyle = 'rgba(229,240,255,' + (0.37 + z * 0.63) + ')';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (depth % 3 === 1) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  // Pour le menu Social, on dégage le haut où se trouvent les commandes.
  const flipped = (depth % 2 === 1) !== (depth % 3 === 1);
  if (wide && flipped) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  const { x, y, r, a } = horizon(ctx, w, h, hue, depth, wide);
  // Préserver le contraste du score, de la réserve et des prochains astres.
  ctx.fillStyle = ramp(ctx.createLinearGradient(0, 0, 0, h), [
    [0, '#02051bc9'], [0.18, '#03051a16'], [0.6, '#05031b10'], [0.87, '#03051860'], [1, '#030417e3']
  ]);
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  return { x: x/w, y: y/h, rx: r/w, ry: r/h, a, flipped: flipped && !wide, hue };
}

// Deux petites textures transparentes par secteur. Le nuage réutilise le
// relief de la nébuleuse. Aucun calcul de dégradé pendant la partie.
export function makeAtmosphere(sun, light) {
  const halo = document.createElement('canvas');
  halo.width = halo.height = 96;
  glow(halo.getContext('2d'), 48, 48, 48, [
    [0, '#fffdf1'], [0.085, '#ffe7b9df'], [0.26, tint(sun.hue - 26, 80, 0.52)], [1, tint(sun.hue, 68, 0)]
  ]);
  let veil = null;
  if (!light && hasDust()) {
    veil = document.createElement('canvas');
    veil.width = veil.height = 144;
    const g = veil.getContext('2d');
    g.drawImage(dust, 0, 0, 144, 144);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = tint(sun.hue + 12, 72);
    g.fillRect(0,0,144,144);
    g.globalCompositeOperation = 'destination-in';
    glow(g, 72, 72, 72, [[0, '#fff'], [0.5, '#ffffff94'], [1, '#fff0']]);
  }
  return { ...sun, halo, veil };
}

export function drawSky(ctx, tex, sky, w, h, centerY, zoom, alpha, time) {
  // La copie opaque couvre tout l'écran. Seule l'implosion révèle le fond noir.
  if (alpha < 1) {
    ctx.fillStyle = '#02030a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = alpha;
  }
  ctx.drawImage(tex, w * 0.5 * (1 - zoom), centerY * (1 - zoom), w * zoom, h * zoom);
  ctx.globalAlpha = 1;
  if (!sky || zoom >= 1.1) return;

  const fade = Math.min(1, (1.1 - zoom) * 10);
  const a = sky.a + Math.sin(time * 0.43) * 0.091;
  const u = sky.x + sky.rx * Math.cos(a);
  const x = (sky.flipped ? 1 - u : u) * w, y = (sky.y + sky.ry * Math.sin(a)) * h;
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.14);
  const r = Math.min(w, h) * 0.17;
  ctx.globalAlpha = (0.32 + 0.63 * pulse) * fade;
  ctx.drawImage(sky.halo, x - r, y - r, 2 * r, 2 * r);
  if (sky.veil) {
    const d = Math.min(w, h) * 0.58;
    const vx = w * (0.78 + 0.115 * Math.sin(time * 0.24));
    const vy = h * (0.22 + 0.043 * Math.sin(time * 0.35));
    ctx.globalAlpha = fade * (0.31 + 0.13 * Math.sin(time * 0.51));
    ctx.drawImage(sky.veil, (sky.flipped ? w - vx : vx) - d/2, vy - d/2, d, d);
  }
  ctx.globalAlpha = 1;
}

function outline(ctx, w, h, d, radius) {
  const r = radius - d;
  ctx.beginPath();
  ctx.moveTo(radius, d);
  ctx.arcTo(w - d, d, w - d, h - d, r);
  ctx.arcTo(w - d, h - d, d, h - d, r);
  ctx.arcTo(d, h - d, d, d, r);
  ctx.arcTo(d, d, w - d, d, r);
  ctx.closePath();
}

// Un seul calque pour le verre fumé, ses chanfreins et les deux rails de lumière.
export function makeVessel(w, h, dpr, bowl = false) {
  const pad = 8, c = document.createElement('canvas'), ctx = c.getContext('2d');
  c.width = Math.ceil((w + 2 * pad) * dpr);
  c.height = Math.ceil((h + 2 * pad) * dpr);
  ctx.scale(dpr, dpr); ctx.translate(pad, pad);
  const vertical = stops => ramp(ctx.createLinearGradient(0, 0, 0, h), stops);
  const horizontal = stops => ramp(ctx.createLinearGradient(0, 0, w, 0), stops);
  const path = d => {
    if (!bowl) return outline(ctx,w,h,d,22);
    ctx.beginPath(); ctx.moveTo(22,d);
    ctx.arcTo(w-d,d,w-d,h,22-d);
    ctx.arc(w/2,h-w/2,w/2-d,0,Math.PI);
    ctx.arcTo(d,d,w-d,d,22-d); ctx.closePath();
  };
  const edge = (d, width, style) => {
    path(d);
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.stroke();
  };
  edge(0, 5, '#06091dad');
  path(0);
  ctx.fillStyle = vertical([[0,'#1b32605c'],[0.19,'#09133054'],[0.51,'#04082092'],[1,'#0d092e91']]);
  ctx.fill();
  ctx.fillStyle = horizontal([[0,'#8dcfff46'],[0.027,'#8dcfff0d'],[0.12,'#8dcfff00'],[0.88,'#847fff00'],[0.98,'#aa8dff10'],[1,'#aa8dff52']]);
  ctx.fill();
  edge(1.7, 3.8, vertical([[0,'#516b97'],[0.1,'#19274d'],[0.55,'#1d2142'],[0.92,'#37315b'],[1,'#8879b6']]));
  edge(0, 1.15, vertical([[0,'#e3faff'],[0.055,'#84e5ffbd'],[0.35,'#93bafe54'],[0.7,'#af9fff73'],[0.96,'#cca5ffdc'],[1,'#fff0ff']]));
  edge(3.6, 1.3, '#04051fbb');
  edge(4.5, 0.75, vertical([[0,'#9bdeff7a'],[0.42,'#77caff26'],[0.84,'#c7aeff34'],[1,'#f1d3ff8f']]));
  // Reflets localisés. Les segments de bord sont nets même sur un petit écran.
  for (let side = 0; side < 2; side++) {
    ctx.save();
    if (side) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    for (let bottom = 0; bottom < (bowl ? 1 : 2); bottom++) {
      ctx.save();
      if (bottom) { ctx.translate(0, h); ctx.scale(1, -1); }
      const col = bottom ? '#c29aff' : '#62edff';
      const size = bottom ? 30 : 40;
      ctx.beginPath(); ctx.moveTo(1.6, size); ctx.arcTo(1.6, 1.6, size, 1.6, 20.4); ctx.lineTo(size + 6, 1.6);
      ctx.lineCap = 'round';
      ctx.shadowColor = col; ctx.shadowBlur = 7 * dpr;
      ctx.strokeStyle = ramp(ctx.createLinearGradient(0, size, size, 0), [
        [0, col + '00'], [0.32, col], [0.66, col], [1, col + '00']
      ]);
      ctx.lineWidth = 2.4; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = ramp(ctx.createLinearGradient(0, size, size, 0), [
        [0, '#fff0'], [0.5, '#fff'], [1, '#fff0']
      ]); ctx.lineWidth = 0.85; ctx.stroke();
      ctx.restore();
    }
    const rail = vertical([[0.08,'#47ceff00'],[0.24,'#65eaff'],[0.42,'#65eaff00'],[0.63,'#9478ff00'],[0.86,'#c099ff'],[0.94,'#c099ff00']]);
    ctx.fillStyle = rail; ctx.fillRect(1.15, 0, 1.15, bowl ? h-w/2 : h);
    ctx.restore();
  }
  if (bowl) {
    ctx.shadowColor = '#5bf9e4'; ctx.shadowBlur = 6*dpr;
    edge(1.7,2.3,vertical([[0,'#52fbdf00'],[.54,'#52fbdf00'],[.76,'#70fff4'],[1,'#e1fff6']]));
  }
  return (target, x, y) => target.drawImage(c, x - pad, y - pad, c.width / dpr, c.height / dpr);
}

export function drawLimit(ctx, box, y, danger, near, time) {
  const color = danger ? '#ff506e' : near ? '#ffc266' : '#86e9ff';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = danger ? 0.82 + 0.18 * Math.sin(time * 14) : near ? 0.87 : 0.59;
  ctx.lineWidth = danger ? 2.6 : near ? 2 : 1.25;
  ctx.setLineDash([6, 5]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(box.x + 10, y); ctx.lineTo(box.x + box.w - 10, y); ctx.stroke();
  ctx.globalAlpha = 1;
  for (const sign of [-1, 1]) {
    const x = box.x + (sign === 1 ? 0 : box.w);
    glow(ctx, x, y, danger ? 23 : 15, [[0, color + 'af'], [1, 'transparent']]);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x - sign * 4, y - 5);
    ctx.lineTo(x + sign * 5, y); ctx.lineTo(x - sign * 4, y + 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
