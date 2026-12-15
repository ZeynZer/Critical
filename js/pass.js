// Critical — Pass astral (saison 1, déc. 2026) : 100 niveaux, une récompense par niveau, à récupérer d'une touche.
// Les ZN (monnaie de la Boutique) tombent tous les 5 niveaux (1 300 ZN fixes) ; au niveau 75, la Singularité en tire
// au hasard entre 100 et 1 200 : jusqu'à 2 500 ZN sur tout le pass. Les autres niveaux donnent du Voidium.
// Le niveau vient de l'XP (mine.js › levelInfo) ; ici on ne garde que ce qui a été récupéré : critical.pass.v1 (sauvegarde cloud).
// Tous les 10 niveaux, en plus des ZN : un astre exclusif du pass (js/passastres.js), qui rejoint la collection de la Boutique.
// api : { level() → levelInfo, zn, grant(n, label), vd() → svg Voidium, toast, vib, sfx(k), changed(), thumb(cv, def, px), live(cv, def, opts) → stop, equip(id), tierName(t) }
import { ASTRES } from './passastres.js';
const KEY = 'critical.pass.v1', MAX = 100, ROLL_AT = 75, ROLL_MIN = 100, ROLL_MAX = 1200;
const ZN_AT = { 5: 25, 10: 40, 15: 25, 20: 50, 25: 30, 30: 60, 35: 35, 40: 70, 45: 40, 50: 100, 55: 45, 60: 80, 65: 50, 70: 90, 80: 110, 85: 60, 90: 120, 95: 70, 100: 200 };
// Singularité : valeurs possibles et poids (les grosses sommes sont rares ; moyenne ≈ 270 ZN)
const WHEEL = [[100, 22], [150, 18], [200, 15], [250, 12], [300, 10], [400, 8], [500, 6], [600, 4], [800, 3], [1000, 1.5], [1200, 0.5]];
export const REWARDS = Array.from({ length: MAX }, (_, i) => {
  const l = i + 1;
  if (l === ROLL_AT) return { l, k: 'roll', n: ROLL_MAX };
  if (ZN_AT[l]) return { l, k: 'zn', n: ZN_AT[l] };
  return { l, k: 'vd', n: Math.round((120 + 8 * l) / 10) * 10 };
}).map((r) => (ASTRES[r.l] ? { ...r, astre: ASTRES[r.l] } : r));
export const ZN_TOTAL = REWARDS.reduce((a, r) => a + (r.k === 'zn' || r.k === 'roll' ? r.n : 0), 0); // 2 500 au maximum

const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
let api = null, S = load(), el = null;
function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return { s: 1, got: o.got && typeof o.got === 'object' ? o.got : {}, roll: o.roll | 0 }; } catch (e) { return { s: 1, got: {}, roll: 0 }; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
export function init(a) { api = a; css(); }
const lvl = () => Math.min(MAX, api ? api.level().level : 0);
const isGot = (l) => !!S.got[l];
export const pending = () => { const L = lvl(); let n = 0; for (let l = 1; l <= L; l++) if (!isGot(l)) n++; return n; };
export const znEarned = () => REWARDS.reduce((a, r) => a + (isGot(r.l) ? (r.k === 'zn' ? r.n : r.k === 'roll' ? S.roll : 0) : 0), 0);
export const sig = () => lvl() + ':' + pending() + ':' + znEarned();
export const state = () => ({ level: lvl(), pending: pending(), zn: znEarned(), roll: S.roll, got: { ...S.got } });

function drawRoll() { const tot = WHEEL.reduce((a, w) => a + w[1], 0); let r = Math.random() * tot; for (const [v, w] of WHEEL) { r -= w; if (r <= 0) return v; } return ROLL_MIN; }
// récupère un niveau ; renvoie ce qui a été donné (la Singularité est tirée et enregistrée AVANT l'animation : fermer l'appli ne relance pas le tirage)
function claim(l, quiet) {
  const r = REWARDS[l - 1]; if (!r || l > lvl() || isGot(l)) return null;
  S.got[l] = 1;
  if (r.k === 'roll') { S.roll = Math.max(ROLL_MIN, Math.min(ROLL_MAX, drawRoll())); save(); api.zn.add(S.roll, 'Pass astral · Singularité'); return { k: 'roll', n: S.roll }; }
  save();
  if (r.astre) api.zn.gift(r.astre, 'Pass astral');
  if (r.k === 'zn') api.zn.add(r.n, 'Pass astral · niveau ' + l); else api.grant(r.n, quiet ? '' : 'Pass astral · niveau ' + l);
  return { k: r.k, n: r.n, astre: r.astre || null };
}

// ---------- interface ----------
const SVG = {
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};
function reward(r, big) { // visuel d'une récompense
  const w = make('div', 'ps-rw ' + r.k);
  if (r.k === 'vd') w.innerHTML = `<span class="ic">${api.vd()}</span><b>${fmt(r.n)}</b><small>Voidium</small>`;
  else if (r.k === 'zn') { const ic = make('span', 'ic'); ic.append(api.zn.icon(big ? 40 : 30)); w.append(ic, make('b', '', fmt(r.n)), make('small', '', 'ZN')); }
  else { const ic = make('span', 'ic sg'); ic.append(make('i'), api.zn.icon(30)); w.append(ic, make('b', '', S.roll ? fmt(S.roll) : `${ROLL_MIN}–${fmt(ROLL_MAX)}`), make('small', '', S.roll ? 'ZN · Singularité' : 'ZN · Singularité')); }
  return w;
}
function astreBox(a) { // astre exclusif : vignette + nom
  const w = make('div', 'ps-as'), cv = make('canvas'); api.thumb(cv, a.def, 60); w.append(cv);
  const t = make('div', 'at'); t.append(make('b', '', a.def.name), make('small', '', 'Astre exclusif · ' + (api.tierName ? api.tierName(a.def.tier | 0) : 'rang ' + ((a.def.tier | 0) + 1)))); w.append(t); return w;
}
function row(r) {
  const L = lvl(), got = isGot(r.l), open = r.l <= L, mile = r.k !== 'vd';
  const b = make('button', 'ps-row' + (mile ? ' mile ' + r.k : '') + (r.astre ? ' astre' : '') + (got ? ' got' : open ? ' open' : ' lock') + (r.l === MAX ? ' last' : ''));
  b.dataset.l = r.l;
  const node = make('span', 'nd', `<b>${r.l}</b>`), card = make('span', 'cd');
  if (r.astre) { card.append(astreBox(r.astre)); const z = make('div', 'ps-zc'); z.append(api.zn.icon(18), make('b', '', '+' + fmt(r.n))); card.append(z); } else card.append(reward(r, mile));
  if (r.k === 'roll') card.append(make('em', 'tg', S.roll ? 'TIRÉE' : 'TIRAGE AU SORT'));
  else if (r.l === MAX) card.append(make('em', 'tg', 'RÉCOMPENSE FINALE'));
  const st = make('span', 'st', got ? SVG.ok : open ? 'Récupérer' : SVG.lock); card.append(st);
  b.append(node, card);
  b.addEventListener('click', () => {
    if (got) return; if (!open) { api.toast(`Atteins le niveau ${r.l} pour la débloquer`); return; }
    const z0 = znEarned(), src = (b.querySelector('.ic') || b.querySelector('.ps-as canvas') || b).getBoundingClientRect(), res = claim(r.l); if (!res) return; api.vib && api.vib(res.k === 'vd' ? 12 : [15, 40, 25]);
    refresh(); stamp([r.l]);
    if (res.k === 'roll') { singularity(res.n); return; }
    collect({ zn: res.k === 'zn' ? res.n : 0, vd: res.k === 'vd' ? res.n : 0, src, z0, then: res.astre ? () => reveal([res.astre]) : null });
  });
  return b;
}
let list = null, head = null;
function header() {
  const I = api.level(), L = lvl(), done = L >= MAX, pct = done ? 1 : I.pct, n = pending(), z = znEarned();
  head.innerHTML = '';
  const ring = make('div', 'ps-ring', `<i style="--p:${Math.round(pct * 100)}"></i><b>${L}</b><small>NIVEAU</small>`);
  const tx = make('div', 'ps-ht');
  tx.append(make('div', 'k', 'SAISON 1'), make('h2', '', 'PASS ASTRAL'));
  tx.append(make('p', '', done ? 'Pass terminé : bravo !' : `${fmt(I.cur)} / ${fmt(I.need)} XP pour le niveau ${L + 1}`));
  const zb = make('div', 'ps-zn'); const zi = make('span', 'zi'); zi.append(api.zn.icon(20)); zb.append(zi, make('b', '', `<span class="zv">${fmt(z)}</span> <small>/ ${fmt(ZN_TOTAL)} ZN</small>`), make('div', 'zb', `<i style="width:${Math.round((z / ZN_TOTAL) * 100)}%"></i>`)); tx.append(zb);
  head.append(ring, tx);
  const all = el.querySelector('.ps-all'); all.hidden = !n; all.textContent = n > 1 ? `Tout récupérer (${n})` : 'Récupérer';
}
function refresh() {
  if (!el) { api && api.changed && api.changed(); return; }
  header();
  for (const b of list.children) { const r = REWARDS[+b.dataset.l - 1]; if (!r) continue; const nb = row(r); if (nb.className !== b.className || r.k === 'roll') b.replaceWith(nb); }
  api.changed && api.changed();
}
export function open(focus) {
  if (!api || el) return; css();
  el = make('div', 'ps'); const top = make('div', 'ps-top'), x = make('button', 'ps-x', SVG.x); x.setAttribute('aria-label', 'Fermer');
  head = make('div', 'ps-head'); top.append(head, x);
  const how = make('p', 'ps-how', 'Gagne de l\'XP en jouant : chaque fusion, chaque partie terminée, le défi du jour. Chaque niveau débloque une récompense.');
  list = make('div', 'ps-list'); for (const r of REWARDS) list.append(row(r));
  const all = make('button', 'ps-all'); all.hidden = true;
  all.addEventListener('click', () => {
    const L = lvl(), z0 = znEarned(), src = all.getBoundingClientRect(); let vd = 0, zn = 0, roll = 0; const won = [], ls = []; for (let l = 1; l <= L; l++) { if (isGot(l)) continue; if (REWARDS[l - 1].k === 'roll') { roll = l; continue; } const r = claim(l, true); if (!r) continue; ls.push(l); if (r.k === 'zn') zn += r.n; else vd += r.n; if (r.astre) won.push(r.astre); }
    api.vib && api.vib([15, 40, 25]);
    const rr = roll ? claim(roll) : null; if (rr) ls.push(roll); // la Singularité puis les astres gagnés, l'un après l'autre
    const next = () => { if (rr) singularity(rr.n, () => won.length && reveal(won)); else if (won.length) reveal(won); };
    refresh(); stamp(ls);
    if (vd || zn) collect({ zn, vd, src, z0, n: ls.length, then: next }); else next();
    const nx = list.querySelector(`[data-l="${Math.min(MAX, lvl() + 1)}"]`); if (nx) sc.scrollTo({ top: Math.max(0, nx.offsetTop - sc.clientHeight * 0.35), behavior: 'smooth' }); // on file vers le prochain palier
  });
  const sc = make('div', 'ps-sc'); sc.append(how, list);
  el.append(top, sc, all); document.body.append(el);
  x.addEventListener('click', close); header();
  // on se place sur le prochain palier à récupérer (ou le niveau en cours)
  const L = lvl(); let t = focus || 0; if (!t) { for (let l = 1; l <= L; l++) if (!isGot(l)) { t = l; break; } if (!t) t = Math.min(MAX, L + 1); }
  requestAnimationFrame(() => { const b = list.querySelector(`[data-l="${t}"]`); if (b) sc.scrollTop = Math.max(0, b.offsetTop - sc.clientHeight * 0.35); });
}
export function close() { if (!el) return; el.classList.add('out'); const e = el; el = null; setTimeout(() => { e.remove(); api.changed && api.changed(); }, 220); }

// ---------- animation de récupération ----------
// 1) la récompense jaillit de sa case jusqu'au centre (rayons, onde de choc, montant qui défile) ; 2) elle éclate en pièces qui volent
// jusqu'au compteur ZN de l'en-tête (Voidium : vers l'anneau de niveau), chaque arrivée fait battre le compteur qui monte ;
// 3) la case reçoit un tampon ✓. Uniquement transform/opacity (Web Animations) ; on peut continuer à toucher pendant ce temps.
const RM = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(node, from, to, ms) { if (!node) return; const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function stamp(ls) { // tampon ✓ sur les cases récupérées (en cascade si plusieurs)
  if (!list) return; let i = 0;
  for (const l of ls) { const b = list.querySelector(`[data-l="${l}"]`); if (!b) continue; const r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; b.style.setProperty('--d', (i++ * 45) + 'ms'); b.classList.add('just'); setTimeout(() => b.classList.remove('just'), 1600 + i * 45); }
}
function collect({ zn = 0, vd = 0, src, z0 = 0, n = 1, then }) {
  const fin = () => { if (then) setTimeout(then, 120); };
  if (RM()) { if (zn) api.toast(`+${fmt(zn)} ZN`); if (vd) api.toast(`+${fmt(vd)} Voidium`); fin(); return; }
  api.sfx && api.sfx(zn ? 'rare' : '');
  const ov = make('div', 'ps-cl'), hero = make('div', 'hero'), glow = make('i', 'gl'), rays = make('i', 'ry'), ring = make('i', 'rg'), items = make('div', 'it');
  hero.style.setProperty('--c', zn ? '157,255,122' : '190,140,255');
  const item = (k, v) => { const w = make('div', 'x ' + k), ic = make('span', 'ic'), nb = make('b', '', '+0'); if (k === 'zn') ic.append(api.zn.icon(64)); else ic.innerHTML = api.vd(); w.append(ic, nb, make('small', '', k === 'zn' ? 'ZN' : 'Voidium')); items.append(w); return nb; };
  const nz = zn ? item('zn', zn) : null, nv = vd ? item('vd', vd) : null;
  const dim = make('i', 'dm'), tt = n > 1 ? make('em', 'tt', `${n} RÉCOMPENSES`) : null; hero.append(glow, rays, ring, items); if (tt) hero.append(tt); ov.append(dim, hero); document.body.append(ov);
  dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'both' });
  // 1) jaillissement depuis la case
  const hr = hero.getBoundingClientRect(), cx = hr.left + hr.width / 2, cy = hr.top + hr.height / 2, sx = src ? src.left + src.width / 2 - cx : 0, sy = src ? src.top + src.height / 2 - cy : 120;
  items.animate([{ transform: `translate3d(${sx}px,${sy}px,0) scale(.35)`, opacity: 0.2 }, { transform: 'translate3d(0,-10px,0) scale(1.14)', opacity: 1, offset: 0.62 }, { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
  glow.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, delay: 160, easing: 'ease-out', fill: 'both' });
  rays.animate([{ opacity: 0, transform: 'rotate(0deg) scale(.5)' }, { opacity: 0.9, transform: 'rotate(40deg) scale(1)', offset: 0.3 }, { opacity: 0.9, transform: 'rotate(110deg) scale(1.05)' }], { duration: 1500, delay: 200, fill: 'both' });
  ring.animate([{ opacity: 0.9, transform: 'scale(.2)' }, { opacity: 0, transform: 'scale(2.6)' }], { duration: 700, delay: 380, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' });
  const plus = (nb, v) => { if (!nb) return; const t0 = performance.now() + 380; const f = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / 520)), e = 1 - Math.pow(1 - k, 3); nb.textContent = '+' + fmt(v * e); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  plus(nz, zn); plus(nv, vd);
  // 2) éclatement en pièces vers les compteurs
  setTimeout(() => {
    dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 150, fill: 'forwards' });
    for (const a of [items, glow, rays, tt].filter(Boolean)) a.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.6)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    const zt = el && el.querySelector('.ps-zn .zi'), vt = el && el.querySelector('.ps-ring'), zv = el && el.querySelector('.ps-zn .zv'), bar = el && el.querySelector('.ps-zn .zb i');
    if (zv && zn) zv.textContent = fmt(z0); if (bar && zn) { const w = bar.style.width; bar.style.transition = 'none'; bar.style.width = Math.round((z0 / ZN_TOTAL) * 100) + '%'; void bar.offsetWidth; bar.style.transition = 'width .9s cubic-bezier(.2,.8,.2,1) .25s'; bar.style.width = w; }
    let last = 0;
    const shoot = (k, target, count) => {
      const tr = target ? target.getBoundingClientRect() : { left: innerWidth / 2, top: -40, width: 0, height: 0 }, tx = tr.left + tr.width / 2 - cx, ty = tr.top + tr.height / 2 - cy;
      for (let i = 0; i < count; i++) {
        const c = make('span', 'cn ' + k); if (k === 'zn') c.append(api.zn.icon(26)); else c.innerHTML = api.vd(); ov.append(c);
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.5, d = 60 + Math.random() * 70, mx = Math.cos(a) * d, my = Math.sin(a) * d * 0.8, dl = i * 38, du = 620 + Math.random() * 160;
        c.animate([{ transform: 'translate3d(0,0,0) scale(.4)', opacity: 0 }, { transform: `translate3d(${mx}px,${my}px,0) scale(1.15)`, opacity: 1, offset: 0.32 }, { transform: `translate3d(${(mx + tx) * 0.5}px,${Math.min(my, ty) - 40}px,0) scale(.9)`, opacity: 1, offset: 0.66 }, { transform: `translate3d(${tx}px,${ty}px,0) scale(.45)`, opacity: 0.4 }],
          { duration: du, delay: dl, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' });
        const at = dl + du; last = Math.max(last, at);
        setTimeout(() => { c.remove(); if (target) target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' }); if (i % 2 === 0) api.sfx && api.sfx('tick'); if (i === count - 1) api.vib && api.vib(8); }, at);
      }
    };
    if (zn) { shoot('zn', zt, Math.min(16, 6 + Math.round(zn / 25))); if (zv) { const t0 = 380; setTimeout(() => countUp(zv, z0, z0 + zn, 900), t0); } }
    if (vd) shoot('vd', vt, Math.min(14, 5 + Math.round(vd / 300)));
    setTimeout(() => { ov.remove(); fin(); }, last + 80);
  }, 1250);
}

// Singularité : une bande de valeurs défile puis ralentit sur le tirage (déjà enregistré), puis révélation plein écran
function singularity(v, after) {
  const w = make('div', 'ps-sg'), win = make('div', 'win'), strip = make('div', 'strip'), N = 46, at = 40;
  const vals = []; for (let i = 0; i < N; i++) vals.push(i === at ? v : WHEEL[Math.floor(Math.random() * WHEEL.length)][0]);
  for (const n of vals) { const c = make('div', 'c' + (n >= 800 ? ' hi' : n >= 400 ? ' md' : '')); c.append(api.zn.icon(26), make('b', '', fmt(n))); strip.append(c); }
  win.append(strip, make('i', 'mk'));
  w.append(make('div', 'kick', 'SINGULARITÉ'), make('p', 'sub', 'Entre 100 et 1 200 ZN'), win); document.body.append(w);
  const CW = 96; // largeur d'une case + écart (doit suivre le CSS)
  requestAnimationFrame(() => { const off = win.clientWidth / 2 - (at * CW + CW / 2) + (Math.random() * 40 - 20); strip.style.transform = `translate3d(${off}px,0,0)`; });
  let ticks = 0; const tk = setInterval(() => { if (++ticks > 26) return clearInterval(tk); api.sfx && api.sfx('tick'); }, 140);
  setTimeout(() => {
    clearInterval(tk); api.vib && api.vib([30, 60, 40, 80, 60]); api.sfx && api.sfx('rare');
    const rv = make('div', 'rv'); rv.style.setProperty('--c', v >= 800 ? '#ffd24a' : v >= 400 ? '#ff6fe0' : '#7dff6a');
    const ic = make('div', 'big'); ic.append(make('i', 'rays'), api.zn.icon(120)); rv.append(ic, make('div', 'n', `+${fmt(v)} ZN`), make('p', '', v >= 800 ? 'Tirage exceptionnel !' : v >= 400 ? 'Beau tirage !' : 'Ajoutés à ton solde.'));
    const ok = make('button', 'ps-ok', 'Super'); ok.addEventListener('click', () => { w.classList.add('out'); setTimeout(() => { w.remove(); if (after) after(); }, 220); }); rv.append(ok); w.append(rv); w.classList.add('done');
  }, 5000);
}

// révélation plein écran d'un ou plusieurs astres gagnés (un par un) : on le voit vraiment, et on peut l'équiper tout de suite
function reveal(list, i = 0) {
  const a = list[i]; if (!a) return;
  const w = make('div', 'ps-sg ps-ar done'), rv = make('div', 'rv'), st = make('div', 'big'), cv = make('canvas');
  st.append(make('i', 'rays'), cv); rv.style.setProperty('--c', '#b06bff');
  rv.append(make('div', 'kick', 'ASTRE EXCLUSIF'), st, make('div', 'nm', a.def.name), make('p', '', 'Remplace ' + (api.tierName ? api.tierName(a.def.tier | 0) : 'son rang') + ' dans tes parties. Tu le retrouves dans le Codex.'));
  const row = make('div', 'ps-rr'), later = make('button', 'ps-ok gh', list.length > i + 1 ? 'Suivant' : 'Plus tard'), eq = make('button', 'ps-ok', 'Équiper');
  const stop = api.live(cv, a.def, { max: 380 }), close = (next) => { stop && stop(); w.classList.add('out'); setTimeout(() => { w.remove(); if (next) reveal(list, i + 1); }, 220); };
  later.addEventListener('click', () => close(true)); eq.addEventListener('click', () => { api.equip(a.id); api.toast(`« ${a.def.name} » équipé`); close(true); });
  row.append(later, eq); rv.append(row); w.append(rv); document.body.append(w);
  api.vib && api.vib([20, 50, 30, 60, 40]); api.sfx && api.sfx('rare');
}

// carte de la Boutique (même style que la vitrine) : ouvre le pass
export function card() {
  css(); const I = api.level(), L = lvl(), n = pending(), z = znEarned(), b = make('button', 'ps-card' + (n ? ' has' : ''));
  const ring = make('div', 'ps-ring sm', `<i style="--p:${Math.round((L >= MAX ? 1 : I.pct) * 100)}"></i><b>${L}</b>`);
  const tx = make('div', 'tx'); tx.append(make('span', 'k', 'SAISON 1 · 100 NIVEAUX'), make('b', 'n', 'Pass astral'));
  const zb = make('span', 's'); zb.append(document.createTextNode(n ? `${n} récompense${n > 1 ? 's' : ''} à récupérer` : `${fmt(ZN_TOTAL)} ZN et 10 astres exclusifs à gagner en jouant`)); tx.append(zb);
  const zr = make('div', 'zr'); zr.append(api.zn.icon(22), make('b', '', `${fmt(z)} / ${fmt(ZN_TOTAL)}`)); tx.append(zr);
  b.append(ring, tx); if (n) b.append(make('span', 'dot', String(n)));
  b.addEventListener('click', () => { api.sfx && api.sfx(); open(); });
  return b;
}

let cssOn = false;
function css() {
  if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = `
.ps{position:fixed;inset:0;z-index:92;display:flex;flex-direction:column;color:#fff;font-family:var(--font);background:radial-gradient(120% 60% at 50% 0%,#2a1a5e 0%,#120c2e 45%,#05050d 100%);animation:ps-in .25s ease-out}
.ps.out{animation:ps-out .2s ease-in forwards}
@keyframes ps-in{from{opacity:0;transform:translateY(18px)}}@keyframes ps-out{to{opacity:0;transform:translateY(18px)}}
.ps-top{position:relative;padding:calc(env(safe-area-inset-top,0px) + 14px) 18px 12px;flex:none}
.ps-x{position:absolute;right:14px;top:calc(env(safe-area-inset-top,0px) + 12px);width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);display:grid;place-items:center;padding:0}
.ps-x svg{width:18px;height:18px;stroke:#fff;stroke-width:2.4;fill:none;stroke-linecap:round}
.ps-head{display:flex;align-items:center;gap:16px;padding-right:44px}
.ps-ring{position:relative;flex:none;width:92px;height:92px;border-radius:50%;display:grid;place-items:center;align-content:center;background:radial-gradient(circle,#2b1d63 0%,#140d33 70%);box-shadow:0 0 40px -8px rgba(160,110,255,.7),inset 0 0 0 1px rgba(255,255,255,.12)}
.ps-ring>i{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from -90deg,#7cf3ff,#b06bff calc(var(--p) * .5%),#ff6fd8 calc(var(--p) * 1%),rgba(255,255,255,.1) 0);-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%);mask:radial-gradient(circle,transparent 62%,#000 64%)}
.ps-ring b{font:900 30px/1 var(--disp);text-shadow:0 0 18px rgba(176,107,255,.8)}.ps-ring small{font:800 8.5px var(--disp);letter-spacing:.18em;opacity:.65;margin-top:3px}
.ps-ring.sm{width:62px;height:62px}.ps-ring.sm b{font-size:21px}
.ps-ht{min-width:0;flex:1}.ps-ht .k{font:800 10px var(--disp);letter-spacing:.22em;color:#7cf3ff}
.ps-ht h2{margin:2px 0 2px;font:900 26px/1.05 var(--disp);letter-spacing:.04em;background:linear-gradient(100deg,#fff 0%,#e4c9ff 45%,#9ee9ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.ps-ht p{margin:0 0 8px;font-size:12.5px;opacity:.75}
.ps-zn{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:7px;row-gap:5px}.ps-zn .zi{display:flex}.ps-zn b{font:800 14px var(--disp);color:#9dff7a}.ps-zn b small{font-size:10px;opacity:.6;color:#fff}
.ps-zn .zb{grid-column:1/3;height:6px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.ps-zn .zb i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#3fdc4a,#d6ff6a)}
.ps-sc{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 100px);overscroll-behavior:contain}
.ps-how{margin:4px 2px 14px;font-size:12.5px;line-height:1.45;opacity:.6}
.ps-list{position:relative;display:flex;flex-direction:column;gap:10px}
.ps-list::before{content:'';position:absolute;left:25px;top:8px;bottom:8px;width:4px;border-radius:2px;background:rgba(255,255,255,.08)}
.ps-row{position:relative;display:flex;align-items:center;gap:12px;padding:0;border:0;background:none;color:inherit;text-align:left;font:inherit;-webkit-tap-highlight-color:transparent;content-visibility:auto;contain-intrinsic-size:auto 66px}
.ps-row .nd{position:relative;z-index:1;flex:none;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:#15112c;border:2px solid rgba(255,255,255,.14)}
.ps-row .nd b{font:900 15px var(--disp);opacity:.55}
.ps-row.open .nd,.ps-row.got .nd{border-color:transparent;background:linear-gradient(140deg,#7cf3ff,#b06bff 55%,#ff6fd8)}.ps-row.open .nd b,.ps-row.got .nd b{opacity:1;color:#0b0820}
.ps-row:not(.lock)::before{content:'';position:absolute;left:25px;top:-10px;height:calc(100% + 10px);width:4px;background:linear-gradient(#b06bff,#7cf3ff)}
.ps-row:first-child::before{top:27px;height:calc(100% - 17px)}
.ps-row .cd{position:relative;flex:1;min-width:0;display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 12px 8px 14px;border-radius:18px;background:linear-gradient(100deg,rgba(255,255,255,.07),rgba(255,255,255,.025));border:1px solid rgba(255,255,255,.1);overflow:hidden}
.ps-row.mile .cd{min-height:72px;background:linear-gradient(100deg,rgba(80,255,60,.17),rgba(10,30,14,.5) 70%);border-color:rgba(140,255,90,.45)}
.ps-row.mile.roll .cd{background:linear-gradient(100deg,rgba(255,111,216,.25),rgba(124,243,255,.14) 60%,rgba(20,10,40,.6));border-color:rgba(255,170,240,.6)}
.ps-row.last .cd{min-height:90px;background:linear-gradient(100deg,rgba(255,210,74,.28),rgba(80,255,60,.12) 60%,rgba(20,14,4,.55));border-color:rgba(255,220,120,.7)}
.ps-row.lock .cd{opacity:.55}.ps-row.got .cd{opacity:.5}
.ps-row.open .cd{border-color:rgba(255,255,255,.55);box-shadow:0 0 0 1px rgba(255,255,255,.15),0 8px 26px -10px rgba(176,107,255,.9)}
.ps-row.open .cd::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.16) 50%,transparent 70%);transform:translateX(-100%);animation:ps-sh 2.6s ease-in-out infinite}
@keyframes ps-sh{60%,100%{transform:translateX(100%)}}
.ps-row:active .cd{transform:scale(.98)}
.ps-rw{display:flex;align-items:center;gap:9px;min-width:0;flex:1}.ps-rw .ic{display:flex;flex:none}.ps-rw .vd-ic,.ps-rw .ps-vd{width:28px;height:28px}
.ps-rw b{font:900 17px var(--disp)}.ps-rw small{font:700 11px var(--disp);letter-spacing:.06em;opacity:.7}
.ps-rw.zn b{font-size:21px;color:#b7ff8e}.ps-row.last .ps-rw.zn b{font-size:26px;color:#ffe27a}
.ps-rw.roll b{font-size:18px;background:linear-gradient(90deg,#ff9be9,#9ee9ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.ps-rw .ic.sg{position:relative;width:34px;height:34px;display:grid;place-items:center}.ps-rw .ic.sg i{position:absolute;inset:-6px;border-radius:50%;background:conic-gradient(#ff6fd8,#7cf3ff,#b06bff,#ff6fd8);-webkit-mask:radial-gradient(circle,transparent 52%,#000 56%);mask:radial-gradient(circle,transparent 52%,#000 56%);animation:ps-spin 6s linear infinite}
@keyframes ps-spin{to{transform:rotate(1turn)}}
.ps-row .tg{position:absolute;left:14px;top:6px;font:800 8.5px var(--disp);letter-spacing:.18em;font-style:normal;color:#ffe9a8;opacity:.9}
.ps-row.mile.roll .tg{color:#ffc4f1}.ps-row .tg~.st{align-self:center}.ps-row .cd:has(.tg) .ps-rw{padding-top:10px}
.ps-row .st{flex:none;display:grid;place-items:center;font:800 11px var(--disp);letter-spacing:.04em}
.ps-row .st svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:.75}
.ps-row.got .st svg{stroke:#8dff8a;opacity:1}
.ps-row.open .st{padding:9px 13px;border-radius:14px;color:#0b0820;background:linear-gradient(135deg,#ffffff,#d9c6ff)}
.ps-all{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);transform:translateX(-50%);z-index:2;height:56px;padding:0 30px;border-radius:28px;border:0;font:900 15px var(--disp);letter-spacing:.04em;color:#0b0820;background:linear-gradient(135deg,#d6ff6a,#3fdc4a);box-shadow:0 10px 34px -8px rgba(110,255,60,.75);white-space:nowrap}
.ps-all:active{transform:translateX(-50%) scale(.96)}.ps-all[hidden]{display:none}
.ps-fx{position:fixed;z-index:95;width:0;height:0;pointer-events:none}
.ps-cl{position:fixed;inset:0;z-index:95;pointer-events:none}
.ps-cl .dm{position:absolute;inset:0;background:radial-gradient(circle at 50% 44%,rgba(10,4,30,.82),rgba(4,2,14,.6) 60%,rgba(4,2,14,.35))}
.ps-cl .hero{position:absolute;left:50%;top:44%;width:0;height:0}
.ps-cl .gl{position:absolute;left:-130px;top:-130px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(var(--c),.55),rgba(var(--c),.16) 45%,transparent 70%)}
.ps-cl .ry{position:absolute;left:-170px;top:-170px;width:340px;height:340px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(var(--c),.34) 0 7deg,transparent 7deg 22deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 68%);mask:radial-gradient(circle,#000 18%,transparent 68%)}
.ps-cl .rg{position:absolute;left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;border:3px solid rgba(var(--c),.9);box-shadow:0 0 24px rgba(var(--c),.8),inset 0 0 18px rgba(var(--c),.6)}
.ps-cl .it{position:absolute;left:0;top:0;display:flex;gap:26px;transform-origin:0 0;translate:-50% -50%}
.ps-cl .x{display:flex;flex-direction:column;align-items:center;gap:4px;filter:drop-shadow(0 6px 20px rgba(0,0,0,.6))}
.ps-cl .x .ic{width:84px;height:84px;display:grid;place-items:center}.ps-cl .x .ic svg{width:78px;height:78px}.ps-cl .x .ic>*{max-width:84px;max-height:84px}
.ps-cl .x b{font:900 30px var(--disp);letter-spacing:.01em;font-variant-numeric:tabular-nums;text-shadow:0 0 18px rgba(var(--c),.9),0 2px 0 rgba(0,0,0,.4)}
.ps-cl .x.zn b{color:#c8ff8a}.ps-cl .x.vd b{color:#e2d0ff}
.ps-cl .x small{font:800 11px var(--disp);letter-spacing:.14em;opacity:.8}
.ps-cl .tt{position:absolute;left:0;top:96px;translate:-50% 0;white-space:nowrap;font:800 12px var(--disp);letter-spacing:.2em;color:rgba(255,255,255,.75);font-style:normal;animation:ps-in .4s .4s both}
.ps-cl .cn{position:absolute;left:50%;top:44%;width:26px;height:26px;margin:-13px 0 0 -13px;display:grid;place-items:center;filter:drop-shadow(0 0 8px rgba(160,255,110,.8))}
.ps-cl .cn.vd{filter:drop-shadow(0 0 8px rgba(190,140,255,.9))}.ps-cl .cn svg{width:24px;height:24px}
.ps-row.just .cd{opacity:1!important;animation:ps-jc .9s var(--d,0ms) cubic-bezier(.2,.9,.3,1) both}
.ps-row.just .st svg{animation:ps-js .55s calc(var(--d,0ms) + 120ms) cubic-bezier(.2,1.7,.4,1) both}
.ps-row.just .nd{animation:ps-jn .6s var(--d,0ms) ease-out both}
@keyframes ps-jc{0%{transform:scale(1)}25%{transform:scale(.95)}60%{transform:scale(1.03)}100%{transform:scale(1)}}
@keyframes ps-js{0%{transform:scale(2.6) rotate(-25deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes ps-jn{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(1)}}
.ps-fx i{position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#d9c6ff;box-shadow:0 0 10px #b06bff;animation:ps-p .7s ease-out forwards}
.ps-fx.zn i{background:#d6ff6a;box-shadow:0 0 10px #3fdc4a}
@keyframes ps-p{to{transform:translate(var(--x),var(--y)) scale(.2);opacity:0}}
.ps-card{position:relative;display:flex;align-items:center;gap:14px;width:100%;padding:16px 16px 16px 14px;margin:0 0 14px;border-radius:26px;text-align:left;color:#fff;font:inherit;border:1.5px solid rgba(190,150,255,.55);background:radial-gradient(120% 140% at 0% 0%,rgba(176,107,255,.42),transparent 55%),radial-gradient(90% 120% at 100% 100%,rgba(124,243,255,.22),transparent 60%),linear-gradient(135deg,#1c1240,#0b0920);box-shadow:0 14px 40px -18px rgba(176,107,255,.9);-webkit-tap-highlight-color:transparent;overflow:hidden}
.ps-card:active{transform:scale(.98)}
.ps-card .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.ps-card .k{font:800 9.5px var(--disp);letter-spacing:.2em;color:#9ee9ff}
.ps-card .n{font:900 22px/1.1 var(--disp)}.ps-card .s{font-size:12.5px;opacity:.78}
.ps-card .zr{display:flex;align-items:center;gap:6px;margin-top:3px}.ps-card .zr b{font:800 13px var(--disp);color:#b7ff8e}
.ps-card .dot{position:absolute;right:14px;top:14px;min-width:24px;height:24px;padding:0 7px;border-radius:12px;display:grid;place-items:center;font:900 12px var(--disp);color:#0b0820;background:#d6ff6a;box-shadow:0 0 16px rgba(160,255,90,.8)}
.ps-sg{position:fixed;inset:0;z-index:96;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:radial-gradient(circle at 50% 45%,rgba(90,30,140,.85),rgba(3,2,10,.97) 70%);color:#fff;animation:ps-in .25s ease-out}
.ps-sg.out{animation:ps-out .2s ease-in forwards}
.ps-sg .kick{font:900 26px var(--disp);letter-spacing:.14em;background:linear-gradient(90deg,#ff9be9,#9ee9ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.ps-sg .sub{margin:0 0 14px;font-size:13px;opacity:.7}
.ps-sg .win{position:relative;width:min(92vw,420px);height:118px;overflow:hidden;border-radius:22px;border:1px solid rgba(255,255,255,.2);background:rgba(10,6,24,.7);-webkit-mask:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}
.ps-sg .strip{position:absolute;left:0;top:13px;display:flex;gap:8px;will-change:transform;transition:transform 4.8s cubic-bezier(.12,.72,.08,1)}
.ps-sg .strip .c{flex:none;width:88px;height:92px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:linear-gradient(160deg,rgba(80,255,60,.2),rgba(10,30,14,.7));border:1px solid rgba(140,255,90,.4)}
.ps-sg .strip .c.md{background:linear-gradient(160deg,rgba(255,111,216,.3),rgba(40,10,40,.7));border-color:rgba(255,150,230,.6)}
.ps-sg .strip .c.hi{background:linear-gradient(160deg,rgba(255,210,74,.4),rgba(40,30,4,.7));border-color:rgba(255,220,120,.8)}
.ps-sg .strip .c b{font:900 16px var(--disp)}
.ps-sg .mk{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 14px #fff,0 0 30px #ff6fd8}
.ps-sg.done .win,.ps-sg.done .sub{display:none}
.ps-sg .rv{display:flex;flex-direction:column;align-items:center;gap:8px;animation:ps-rv .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes ps-rv{from{transform:scale(.4);opacity:0}}
.ps-sg .rv .big{position:relative;display:grid;place-items:center;width:200px;height:200px}
.ps-sg .rv .rays{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,var(--c) 0 6deg,transparent 6deg 22deg);opacity:.45;-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:ps-spin 14s linear infinite}
.ps-sg .rv .n{font:900 44px var(--disp);color:var(--c);text-shadow:0 0 30px var(--c)}
.ps-sg .rv p{margin:0;font-size:14px;opacity:.8}
.ps-row.astre .cd{min-height:84px;padding-right:10px;background:radial-gradient(120% 160% at 0% 50%,rgba(176,107,255,.35),transparent 60%),linear-gradient(100deg,rgba(124,243,255,.14),rgba(20,10,40,.6));border-color:rgba(190,150,255,.65)}
.ps-row.astre.last .cd{min-height:96px;background:radial-gradient(120% 160% at 0% 50%,rgba(255,111,216,.4),transparent 60%),linear-gradient(100deg,rgba(255,210,74,.25),rgba(20,10,40,.6));border-color:rgba(255,220,120,.75)}
.ps-as{display:flex;align-items:center;gap:10px;min-width:0;flex:1}.ps-as canvas{flex:none;width:60px;height:60px}
.ps-as .at{min-width:0;display:flex;flex-direction:column;gap:2px}.ps-as b{font:900 15px/1.15 var(--disp)}.ps-as small{font-size:11px;opacity:.7}
.ps-row .cd:has(.tg) .ps-as{padding-top:12px}
.ps-zc{flex:none;display:flex;align-items:center;gap:4px;padding:5px 9px 5px 6px;border-radius:12px;background:rgba(80,255,60,.14);border:1px solid rgba(140,255,90,.4)}.ps-zc b{font:900 13px var(--disp);color:#b7ff8e}
.ps-ar .kick{font:900 20px var(--disp);letter-spacing:.16em;background:linear-gradient(90deg,#ff9be9,#9ee9ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.ps-ar .big{width:min(78vw,320px);height:min(78vw,320px)}.ps-ar .big canvas{position:relative;width:100%;height:100%}
.ps-ar .nm{font:900 30px/1.1 var(--disp);text-align:center;padding:0 20px}.ps-ar .rv p{max-width:320px;text-align:center;padding:0 16px;line-height:1.4}
.ps-rr{display:flex;gap:10px}.ps-ok.gh{color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3)}
.ps-ok{margin-top:14px;height:52px;padding:0 44px;border-radius:26px;border:0;font:900 15px var(--disp);color:#0b0820;background:linear-gradient(135deg,#ffffff,#d9c6ff)}
`; document.head.append(s);
}
