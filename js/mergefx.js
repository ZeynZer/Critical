// Les positions restent en unités de cuve jusque dans le dessin (rotation, redimensionnement).
// L'horloge du rendu est indépendante des pas de physique et de la vitesse de rejeu.
const TAU = Math.PI * 2;
const unit = x => Math.max(0, Math.min(1, x));
const ease = t => 1 - (1 - t) ** 3;
const smooth = t => t * t * (3 - 2 * t);
const white = '#fff9ee';
const accents = ['#99eaff', '#94faff', '#ff92fc', '#ffb369', '#ffda72'];

export function createMergeFX() {
  const active = new Map();
  let tally = null;

  function start(e, now, color, radius, { light, reduced, fast }) {
    const level = Math.min(e.chain, 5);
    const accent = accents[level - 1];
    const lightMode = light || fast;
    const pull = reduced || fast || !e.parents ? 0 : light ? 0.1 : 0.126;
    const duration = reduced ? 0.2 : fast ? 0.32 : 0.5 + 0.044 * level;
    const n = reduced ? 0 : lightMode ? 5 + level : 8 + level * 2;
    const sparks = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + e.id * 0.71;
      sparks.push({ x: Math.cos(a), y: Math.sin(a), length: 0.56 + 0.44 * Math.sin(i * 43 + e.id) ** 2 });
    }

    // Décaler les contacts qui dépendent les uns des autres, jamais deux
    // fusions indépendantes. Le dernier éclat arrive au plus tard à 334 ms.
    let join = pull;
    const links = [];
    for (const parent of e.parents || []) {
      const prev = active.get(parent.id);
      if (!prev) continue;
      const contact = prev.now + prev.join - now;
      if (contact < -0.12) continue;
      prev.secondary = true;
      if (!prev.released) {
        prev.x = parent.x;
        prev.y = parent.y;
      }
      if (pull) {
        join = Math.max(join, contact + (light ? 0.038 : 0.052));
        if (!light) links.push({ x: prev.x, y: prev.y, from: Math.max(0, contact) });
      }
    }
    join = Math.min(join, light ? 0.214 : 0.334);
    const limit = lightMode ? 5 : 8;
    while (active.size >= limit) active.delete(active.keys().next().value);
    const axis = e.parents ? Math.atan2(e.parents[1].y - e.parents[0].y, e.parents[1].x - e.parents[0].x) : 0;
    const fx = { e, now, color: 'rgb(' + color.join(',') + ')', radius, level, accent,
      x: e.x, y: e.y, axis, spin: e.id % 2 ? 1 : -1, pull, join, duration, sparks, links,
      reduced, light: lightMode, age: 0 };
    active.set(e.id, fx);
    // Le moteur peut produire plusieurs fusions au même pas. Seule la dernière
    // affiche le total, même si les ondes des contacts précédents restent visibles.
    const total = e.pts + (e.chain > 1 && tally ? tally.total : 0);
    tally = { fx, total, text: '+' + total.toLocaleString('fr-FR') };
  }

  function tick(now, bodies) {
    for (const [id, fx] of active) {
      fx.age = now - fx.now;
      if (fx.age >= fx.join + fx.duration) active.delete(id);
    }
    // Le corps peut être repoussé par la pile pendant le rapprochement.
    // À la naissance, l'onde se détache et reste à son point de départ.
    if (active.size && bodies) for (const b of bodies) {
      const fx = active.get(b.id);
      if (fx && !fx.released) {
        fx.x = b.x;
        fx.y = b.y;
        fx.released = fx.age >= fx.join;
      }
    }
    // Garder le total même quand le texte a disparu : les cartes Écho allongent la chaîne.
    if (tally) tally.fx.age = now - tally.fx.now;
  }

  function scale(id) {
    const fx = active.get(id);
    if (!fx || fx.reduced) return 1;
    const t = fx.age - fx.join;
    if (t < 0) return 0;
    // Expansion rapide puis un seul retour amorti à la taille physique.
    const rise = fx.light ? 0.1 : 0.132;
    const u = unit(t / rise);
    if (u < 1) return 0.32 + 0.68 * ease(u) + 0.165 * Math.sin(Math.PI * u);
    return 1 - 0.045 * Math.sin(Math.PI * unit((t - rise) / 0.135));
  }

  function converge(ctx, fx, box, drawItem) {
    // Les deux trajectoires se courbent en sens opposés. Les positions et
    // les rotations de départ sont celles du dernier pas de simulation.
    const t = unit(1 + (fx.age - fx.join) / fx.pull);
    const k = 1 - smooth(t), bend = fx.spin * Math.sin(Math.PI * t) * 0.42;
    const cx = box.x + fx.x * box.u, cy = box.y + fx.y * box.u;
    ctx.save();
    for (const a of fx.e.parents) {
      const size = scale(a.id);
      if (!size) continue; // Le rang précédent est encore en cours de formation.
      const dx = (a.x - fx.x) * box.u, dy = (a.y - fx.y) * box.u;
      const x = cx + dx * k - dy * bend, y = cy + dy * k + dx * bend;
      if (t > 0 && !fx.light) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6 * Math.sin(Math.PI * t);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = Math.max(1, a.r * box.u * 0.38 * k);
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy + dy);
        ctx.quadraticCurveTo(cx + dx - dy * bend, cy + dy + dx * bend, x, y);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1 - t ** 5;
      drawItem(a, x, y, size * (1 - 0.78 * t ** 2), a.ang + 0.52 * bend);
    }
    ctx.restore();
  }

  function draw(ctx, box, drawItem) {
    if (!active.size) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y - 30, box.w, box.h + 30);
    ctx.clip();
    // Dessiner aussi les parents des corps déjà consommés par la cascade.
    for (const fx of active.values()) {
      if (fx.age < fx.join) converge(ctx, fx, box, drawItem);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const fx of active.values()) {
      const dt = fx.age - fx.join;
      if (dt < -fx.pull || (fx.secondary && dt > 0.18)) continue;
      ctx.save();
      ctx.translate(box.x + fx.x * box.u, box.y + fx.y * box.u);
      const r = fx.radius * box.u;
      for (const link of fx.links) stream(ctx, fx, link, box.u);
      if (fx.secondary) {
        if (!fx.reduced && dt >= 0) bloom(ctx, Math.min(20, r) * 0.76, fx.color, 0.85 * (1 - dt / 0.18));
      } else if (fx.reduced) {
        ctx.globalAlpha = 0.5 * (1 - fx.age / fx.duration);
        ctx.strokeStyle = fx.accent;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, TAU); ctx.stroke();
      } else {
        const t = (fx.age - fx.join) / fx.duration;
        if (t < 0) {
          const k = unit(1 + dt / fx.pull);
          if (!fx.light) inhale(ctx, fx, r, k);
          bloom(ctx, Math.min(32, r * 0.7 + 4) * (0.52 + 0.48 * k), fx.color, k * k);
        } else {
          shock(ctx, fx, r, t);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Un reflet sur la paroi la plus proche, derrière les astres. La lumière
  // reste dans le verre et n'atteint jamais la jauge ou les commandes.
  function reflect(ctx, box) {
    for (const fx of active.values()) {
      if (fx.secondary || fx.light || fx.reduced) continue;
      const t = (fx.age - fx.join) / 0.36;
      if (t <= 0 || t >= 1) continue;
      const x = fx.x * box.u, y = fx.y * box.u;
      const distance = Math.min(x, box.w - x, box.h - y);
      const reach = 58 + fx.radius * box.u * 1.7;
      if (distance >= reach) continue;
      const bottom = distance === box.h - y;
      const px = box.x + (bottom ? x : x < box.w / 2 ? -2 : box.w + 2);
      const py = box.y + (bottom ? box.h + 2 : y);
      ctx.save();
      ctx.beginPath(); ctx.rect(box.x - 4, box.y, box.w + 8, box.h + 4); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(px, py);
      if (bottom) ctx.rotate(Math.PI / 2);
      ctx.scale(0.28, 1);
      const pulse = 0.8 * (1 - distance / reach) * unit(t * 7) * (1 - t) ** 2;
      bloom(ctx, 48 + 48 * t + 6 * fx.level, fx.color, pulse);
      ctx.restore();
    }
  }

  function drawScore(ctx, box, line) {
    if (!tally) return;
    const { fx, text } = tally;
    const { age, e, reduced, join, accent, level } = fx;
    const t = (age - join) / 0.88;
    if (t < 0 || t >= 1) return;
    const size = 14 + Math.min(4, e.tier) + level;
    ctx.save();
    ctx.font = '900 ' + size + 'px Orbitron, sans-serif';
    const half = ctx.measureText(text).width * 0.56 + 5;
    const x = box.x + Math.max(half, Math.min(box.w - half, fx.x * box.u));
    const rise = reduced ? 0 : 28 * ease(t);
    const y = Math.max(line + (level > 1 ? 53 : 30), box.y + (fx.y - fx.radius) * box.u - 19 - rise);
    ctx.translate(x, y);
    if (!reduced) {
      const pop = 1 + 0.11 * Math.sin(Math.PI * unit(t * 5));
      ctx.scale(pop, pop);
    }
    ctx.globalAlpha = unit((1 - t) * 4);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(7,8,26,.88)';
    ctx.fillStyle = level >= 5 ? accent : white;
    ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0);
    if (level > 1) {
      const combo = '×' + Math.min(8, e.chain);
      ctx.font = '900 ' + (size - 1) + 'px Orbitron, sans-serif';
      ctx.fillStyle = accent;
      ctx.strokeText(combo, 0, -size - 3); ctx.fillText(combo, 0, -size - 3);
    }
    ctx.restore();
  }
  return { start, tick, scale, draw, reflect, drawScore, clear() { active.clear(); tally = null; } };
}

// Lumière diffuse autour du contact, sans motif par-dessus les astres.
function bloom(ctx, r, color, strength) {
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  halo.addColorStop(0, white);
  halo.addColorStop(0.13, white);
  halo.addColorStop(0.34, color);
  halo.addColorStop(1, 'transparent');
  ctx.globalAlpha = 0.83 * strength;
  ctx.fillStyle = halo;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
}

// Seule une filiation réelle produit un sillage. La tête passe d'un
// contact au suivant, puis la queue se résorbe le long de la même courbe.
function stream(ctx, fx, link, u) {
  const age = fx.age - link.from, span = Math.max(0.03, fx.join - link.from);
  if (age <= 0 || age > span + 0.19) return;
  const dx = (link.x - fx.x) * u, dy = (link.y - fx.y) * u;
  const head = unit(age / span), tail = unit((age - span) / 0.19);
  const alpha = (1 - tail) * unit(age / 0.024);
  const bend = fx.spin * 0.22;
  const posX = t => (1 - t) * (dx - dy * bend * 4 * t);
  const posY = t => (1 - t) * (dy + dx * bend * 4 * t);
  ctx.beginPath();
  ctx.moveTo(posX(tail), posY(tail));
  const mid = (tail + head) / 2;
  ctx.quadraticCurveTo(2 * posX(mid) - (posX(tail) + posX(head)) / 2,
    2 * posY(mid) - (posY(tail) + posY(head)) / 2, posX(head), posY(head));
  ctx.globalAlpha = 0.26 * alpha;
  ctx.strokeStyle = fx.accent;
  ctx.lineWidth = 6 * (1 - tail) + 1;
  ctx.stroke();
  ctx.globalAlpha = 0.85 * alpha;
  ctx.lineWidth = 1.8 * (1 - tail) + 0.3;
  ctx.strokeStyle = white;
  ctx.stroke();
  if (head < 1) {
    ctx.save(); ctx.translate(posX(head), posY(head));
    bloom(ctx, 10, fx.accent, alpha);
    ctx.restore();
  }
}

// Deux filets de lumière se replient vers le point de contact.
function inhale(ctx, fx, r, k) {
  const pulse = Math.sin(k * Math.PI);
  const a = fx.axis + fx.spin * k * k * 1.65;
  const radius = (r * 1.45 + 6) * (1 - 0.85 * k * k);
  ctx.strokeStyle = fx.accent;
  ctx.globalAlpha = 0.74 * pulse;
  ctx.lineWidth = 0.65 + 1.25 * k;
  for (let i = 0; i < 2; i++) {
    const head = a + i * Math.PI;
    ctx.beginPath();
    ctx.arc(0, 0, radius, head - fx.spin * k * 2.2, head, fx.spin < 0);
    ctx.stroke();
  }
}

// Une étoile filante sur une orbite inclinée. Le côté éloigné est éclipsé par l'astre.
function orbit(ctx, fx, r, t) {
  const a = fx.spin * (0.32 + ease(t) * 5.2);
  const pair = fx.level >= 2 || fx.e.tier >= 5;
  const x = r * (1.13 + 0.72 * ease(t)) + 6, y = x * 0.36;
  const alpha = unit(t * 9) * (1 - t) ** 1.2;
  ctx.save();
  ctx.rotate(-0.38 + Math.sin(fx.axis * 2) * 0.23);
  for (let i = 0; i < (pair ? 2 : 1); i++) {
    const head = a + i * Math.PI;
    const c = i ? fx.color : fx.accent;
    ctx.strokeStyle = c;
    let end = head;
    for (let j = 0; j < 9; j++) {
      const start = end - fx.spin * 0.21;
      const far = Math.sin((start + end) / 2) < 0;
      if (!far || Math.abs(Math.cos((start + end) / 2)) * x > r * 0.94) {
        ctx.globalAlpha = alpha * (1 - j / 9) * (far ? 0.55 : 1);
        ctx.lineWidth = 2.4 - j * 0.23;
        ctx.beginPath();
        ctx.ellipse(0, 0, x, y, 0, start, end, fx.spin < 0);
        ctx.stroke();
      }
      end = start;
    }
    const px = x * Math.cos(head), py = y * Math.sin(head);
    if (py >= 0 || Math.abs(px) > r * 0.94) {
      ctx.save();
      ctx.translate(px, py);
      bloom(ctx, 5 + fx.level, c, alpha);
      ctx.restore();
    }
  }
  ctx.restore();
}

function shock(ctx, fx, r, t) {
  const { level, color, accent, sparks, light, spin } = fx;
  const travel = Math.min(78, 16 + r * 0.56 + level * 6);
  const front = r * 0.62 + travel * ease(unit(t * 1.38));
  const fade = (1 - unit(t * 1.38)) ** 2;
  // Éclair court dans l'axe perpendiculaire au choc, puis centre dégagé.
  if (t < 0.25) {
    ctx.save();
    ctx.rotate(fx.axis + Math.PI / 2);
    ctx.scale(1.24, 0.82);
    bloom(ctx, Math.min(48, r + 10) * (1 + t), color, (1 - t / 0.25) ** 2);
    ctx.restore();
  }
  if (fade > 0) {
    if (!light) {
      const rim = ctx.createRadialGradient(0, 0, front * 0.64, 0, 0, front);
      rim.addColorStop(0, 'transparent');
      rim.addColorStop(0.82, color);
      rim.addColorStop(0.94, white);
      rim.addColorStop(1, 'transparent');
      ctx.fillStyle = rim;
      ctx.globalAlpha = 0.38 * fade;
      ctx.beginPath(); ctx.arc(0, 0, front, 0, TAU); ctx.fill();
    }
    ctx.lineWidth = 0.6 + 1.15 * fade;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.74 * fade;
    ctx.beginPath(); ctx.arc(0, 0, front, 0, TAU); ctx.stroke();
  }
  if (!light && t < 0.86) orbit(ctx, fx, r, t / 0.86);
  // Des traînées brèves s'incurvent en ralentissant puis se brisent en poussière.
  const wind = spin * (0.32 + 0.055 * level);
  for (let i = 0; i < sparks.length; i++) {
    const s = sparks[i], q = unit(t / (0.46 + 0.54 * s.length));
    if (q >= 1) continue;
    const p = ease(q), d = r * 0.64 + travel * 1.52 * s.length * p;
    const bend = wind * travel * p * p * s.length;
    const x = s.x * d - s.y * bend, y = s.y * d + s.x * bend;
    const tail = Math.min(d, (9 + level * 2.6) * s.length ** 2 * (1 - q) ** 2);
    ctx.globalAlpha = (1 - q * q) * s.length;
    ctx.strokeStyle = i % 3 === 0 ? white : i % 3 === 1 ? accent : color;
    ctx.lineWidth = (light ? 1.55 : 2.3) * s.length * (1 - 0.48 * q);
    ctx.beginPath();
    ctx.moveTo(x - (s.x - s.y * wind * p) * tail, y - (s.y + s.x * wind * p) * tail);
    ctx.lineTo(x, y); ctx.stroke();
    if (!light && i % 3 === 0) {
      const twinkle = 1 - Math.abs(q - 0.27 - 0.32 * (1 - s.length)) * 5;
      if (twinkle > 0) {
        ctx.save(); ctx.translate(x, y);
        bloom(ctx, (3 + level * 0.64) * s.length, accent, twinkle);
        ctx.restore();
      }
    }
  }
}
