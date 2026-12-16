// Les positions restent en unités de cuve jusque dans le dessin (rotation, redimensionnement).
// L'horloge du rendu est indépendante des pas de physique et de la vitesse de rejeu.
const TAU = Math.PI * 2;
const unit = x => Math.max(0, Math.min(1, x));
const ease = t => 1 - (1 - t) ** 3;
const white = '#fff9ee';
const accents = ['#99eaff', '#94faff', '#ff92fc', '#ffb369', '#ffda72'];

export function createMergeFX() {
  const active = new Map();
  let tally = null;

  function start(e, now, color, radius, { light, reduced, fast }) {
    const level = Math.min(e.chain, 5);
    const accent = accents[level - 1];
    const join = reduced || fast || !e.parents ? 0 : 0.085;
    const duration = reduced ? 0.2 : fast ? 0.32 : 0.48 + 0.05 * level;
    const n = reduced ? 0 : (light || fast ? 4 : 7) + (level - 1) * (light ? 1 : 3);
    const sparks = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + e.id * 0.71;
      sparks.push({ x: Math.cos(a), y: Math.sin(a), length: 0.6 + 0.4 * Math.sin(i * 43 + e.id) ** 2 });
    }
    const limit = light || fast ? 4 : 8;
    while (active.size >= limit) active.delete(active.keys().next().value);
    const fx = { e, now, color: 'rgb(' + color.join(',') + ')', radius, level, accent,
      join, duration, sparks, reduced, light: light || fast, age: 0 };
    // Une cascade peut traverser cinq rangs en un seul pas. Seul le dernier
    // impact proche garde sa pleine lumière, les autres deviennent des étincelles.
    for (const prev of active.values()) {
      if (now - prev.now < 0.12 && Math.hypot(e.x - prev.e.x, e.y - prev.e.y) < radius + prev.radius) {
        prev.secondary = true;
      }
    }
    active.set(e.id, fx);
    // Le moteur peut produire plusieurs fusions au même pas. Seule la dernière
    // affiche le total, même si les ondes des contacts précédents restent visibles.
    const total = e.pts + (e.chain > 1 && tally ? tally.total : 0);
    tally = { fx, total, text: '+' + total.toLocaleString('fr-FR') };
  }

  function tick(now) {
    for (const [id, fx] of active) {
      fx.age = now - fx.now;
      if (fx.age >= fx.join + fx.duration) active.delete(id);
    }
    // Garder le total même quand le texte a disparu : les cartes Écho allongent la chaîne.
    if (tally) tally.fx.age = now - tally.fx.now;
  }

  function scale(id) {
    const fx = active.get(id);
    if (!fx || fx.reduced) return 1;
    const t = fx.age - fx.join;
    if (t < 0) return 0;
    // Le nouveau corps reprend sa taille avec un seul rebond amorti.
    const u = unit(t / 0.125);
    if (u < 1) return 0.38 + 0.62 * ease(u) + 0.13 * Math.sin(Math.PI * u);
    return 1 - 0.035 * Math.sin(Math.PI * unit((t - 0.125) / 0.13));
  }

  function converge(ctx, body, x, y, u, drawItem) {
    const fx = active.get(body.id);
    if (!fx || fx.age >= fx.join) return;
    const t = fx.age / fx.join, k = 1 - t * t;
    ctx.save();
    ctx.globalAlpha = 1 - t ** 4;
    for (const a of fx.e.parents) {
      drawItem(a, x + (a.x - body.x) * k * u, y + (a.y - body.y) * k * u, 0.38 + 0.62 * k, a.ang);
    }
    ctx.restore();
  }

  function draw(ctx, box) {
    if (!active.size) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y - 30, box.w, box.h + 30);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const fx of active.values()) {
      ctx.save();
      ctx.translate(box.x + fx.e.x * box.u, box.y + fx.e.y * box.u);
      const r = fx.radius * box.u;
      if (fx.secondary) {
        if (!fx.reduced) glint(ctx, Math.min(19, r) * 0.74, fx.color, 0.6 * (1 - unit(fx.age / 0.26)));
      } else if (fx.reduced) {
        ctx.globalAlpha = 0.5 * (1 - fx.age / fx.duration);
        ctx.strokeStyle = fx.accent;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, TAU); ctx.stroke();
      } else {
        const t = (fx.age - fx.join) / fx.duration;
        if (t < 0) {
          const k = fx.age / fx.join;
          glint(ctx, r * (0.25 + 0.65 * k), fx.color, k);
        } else {
          shock(ctx, fx, r, t);
        }
      }
      ctx.restore();
    }
    ctx.restore();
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
    const half = ctx.measureText(text).width / 2 + 5;
    const x = box.x + Math.max(half, Math.min(box.w - half, e.x * box.u));
    const rise = reduced ? 0 : 28 * ease(t);
    const y = Math.max(line + (level > 1 ? 53 : 30), box.y + (e.y - fx.radius) * box.u - 19 - rise);
    ctx.translate(x, y);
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
  return { start, tick, scale, converge, draw, drawScore, clear() { active.clear(); tally = null; } };
}

// Éclat ponctuel, sans éclair de plein écran. Les branches sont effilées aux extrémités.
function glint(ctx, r, color, strength) {
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  halo.addColorStop(0, white); halo.addColorStop(0.35, color); halo.addColorStop(1, 'transparent');
  ctx.globalAlpha = 0.48 * strength;
  ctx.fillStyle = halo;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.globalAlpha = 0.9 * strength;
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.moveTo(-1.3 * r, 0);
  ctx.quadraticCurveTo(0, -0.02 * r, 0, -0.58 * r);
  ctx.quadraticCurveTo(0, -0.02 * r, 1.3 * r, 0);
  ctx.quadraticCurveTo(0, 0.02 * r, 0, 0.58 * r);
  ctx.quadraticCurveTo(0, 0.02 * r, -1.3 * r, 0);
  ctx.fill();
}

function shock(ctx, fx, r, t) {
  const { level, color, accent, sparks, light } = fx;
  const travel = Math.min(88, 16 + r * 0.65 + level * 8);
  const front = r * 0.72 + travel * ease(t);
  const fade = (1 - t) ** 2;
  if (t < 0.33) glint(ctx, Math.min(64, r + 10) * (1.1 - t), color, (1 - t / 0.33) ** 2);
  // Front d'onde à bord lumineux et halo intérieur.
  if (!light) {
    const g = ctx.createRadialGradient(0, 0, front * 0.64, 0, 0, front);
    g.addColorStop(0, 'transparent'); g.addColorStop(1, color);
    ctx.fillStyle = g; ctx.globalAlpha = 0.3 * fade;
    ctx.beginPath(); ctx.arc(0, 0, front, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 0.85 * fade;
  ctx.lineWidth = 0.7 + 1.6 * fade;
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, front, 0, TAU); ctx.stroke();
  if (level >= 2) {
    const a = t * 4 + fx.e.id;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1 + 1.5 * fade;
    for (let i = 0; i < 2; i++) {
      const start = a + i * Math.PI;
      ctx.beginPath(); ctx.arc(0, 0, front * 0.87, start, start + 2.4 * (1 - t)); ctx.stroke();
    }
  }
  // Traînées balistiques. Les éclats tournent davantage quand la chaîne grandit.
  ctx.rotate(t * 0.18 * level);
  for (let i = 0; i < sparks.length; i++) {
    const s = sparks[i], d = r * 0.84 + travel * 1.45 * s.length * ease(t);
    const tail = d - (3 + level * 2.5) * s.length * (1 - t);
    ctx.globalAlpha = (1 - t) * s.length;
    ctx.strokeStyle = i % 3 === 0 ? white : i % 3 === 1 ? accent : color;
    ctx.lineWidth = (light ? 1.6 : 2.2) * s.length;
    ctx.beginPath(); ctx.moveTo(s.x * tail, s.y * tail); ctx.lineTo(s.x * d, s.y * d); ctx.stroke();
  }
  if (level >= 3 && !light) {
    ctx.globalAlpha = 0.85 * fade;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, front * 1.28, front * 0.51, -0.55, 0, TAU); ctx.stroke();
    if (level >= 5) {
      ctx.strokeStyle = white;
      ctx.beginPath(); ctx.ellipse(0, 0, front * 1.28, front * 0.51, 0.55, 0, TAU); ctx.stroke();
    }
  }
}
