// Critical — console admin › Labo IA : progrès de l'IA joueuse entraînée par évolution (tools/lab/), comparée aux robots et aux joueurs.
// Chargé SEULEMENT quand l'administrateur ouvre l'onglet (import dynamique) : aucun poids pour les autres joueurs.
// Données : lab/progress.json (entraînement), lab/baseline.json (robots à règles), lab/players.json (parties des joueurs, agrégées et anonymes).
// Graphiques en SVG, sans bibliothèque : une seule échelle par graphique, légende + étiquettes directes, survol/toucher = repère + valeurs.
const C = { ia: '#338ced', jo: '#e24d8b', rb: '#d28e05' }; // palette validée (fond sombre, daltonisme) : IA · Joueurs · Robot Expert
const fmt = (n) => (n == null ? '–' : Math.round(n).toLocaleString('fr-FR'));
const kfmt = (n) => (n == null ? '–' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : Math.abs(n) >= 1e4 ? Math.round(n / 1000) + ' k' : fmt(n));
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const ago = (iso) => { if (!iso) return 'jamais'; const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000)); return m < 1 ? 'à l\'instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const NS = 'http://www.w3.org/2000/svg', sv = (tag, at = {}) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const CSS = `
.lb{display:flex;flex-direction:column;gap:10px;color:#fff}
.lb-hero{position:relative;overflow:hidden;padding:18px 16px 16px;border-radius:24px;background:radial-gradient(120% 90% at 0% 0%,rgba(51,140,237,.35),transparent 60%),radial-gradient(90% 80% at 100% 100%,rgba(226,77,139,.22),transparent 60%),rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12)}
.lb-hero::after{content:'';position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent,rgba(77,243,255,.08),transparent 30%);animation:lbspin 9s linear infinite;pointer-events:none}@keyframes lbspin{to{transform:rotate(1turn)}}
.lb-hero small{display:block;font:800 10px var(--disp);letter-spacing:.16em;color:rgba(255,255,255,.6);text-transform:uppercase}
.lb-hero b{display:block;margin:6px 0 2px;font:900 40px var(--disp);letter-spacing:-.01em;background:linear-gradient(90deg,#9fd0ff,#fff 60%);-webkit-background-clip:text;background-clip:text;color:transparent}
.lb-hero p strong{color:#fff}.lb-hero p{position:relative;margin:0;font:600 12px var(--font);color:rgba(255,255,255,.7)}.lb-hero p em{font-style:normal;color:#9fffd6}.lb-hero p i{font-style:normal;color:#ff9bbd}
.lb-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.lb-t{padding:10px 6px 8px;border-radius:16px;text-align:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}.lb-t b{display:block;font:800 17px var(--disp)}.lb-t span{font:600 10px var(--font);color:rgba(255,255,255,.55)}
.lb-c{position:relative;padding:12px 12px 10px;border-radius:20px;background:rgba(11,13,30,.85);border:1px solid rgba(255,255,255,.09)}.lb-c h3{margin:0 0 2px;font:800 11px var(--disp);letter-spacing:.13em;text-transform:uppercase;color:#ffc247}.lb-c>p{margin:0 0 8px;font:500 11px var(--font);color:rgba(255,255,255,.55)}
.lb-lg{display:flex;flex-wrap:wrap;gap:4px 12px;margin:2px 0 6px;font:600 11px var(--font);color:rgba(255,255,255,.8)}.lb-lg span{display:flex;align-items:center;gap:6px}.lb-lg i{width:14px;height:3px;border-radius:2px}.lb-lg i.d{background:none!important;border-top:2px dashed}.lb-lg i.a{height:9px;opacity:.35}
.lb-svg{display:block;width:100%;touch-action:pan-y;stroke:none}.lb-svg text{stroke:none}.lb-svg text{font:600 10px var(--font);fill:rgba(255,255,255,.5)}.lb-svg .lbl{font:800 10.5px var(--font);fill:#fff}
.lb-tip{position:absolute;pointer-events:none;z-index:2;min-width:120px;padding:8px 10px;border-radius:12px;background:rgba(20,22,44,.96);border:1px solid rgba(255,255,255,.18);font:600 11px var(--font);color:#fff;opacity:0;transition:opacity .12s;box-shadow:0 8px 24px rgba(0,0,0,.5)}.lb-tip.on{opacity:1}.lb-tip b{display:block;margin-bottom:3px;font:800 11px var(--disp)}.lb-tip div{display:flex;align-items:center;gap:6px;justify-content:space-between}.lb-tip i{width:8px;height:8px;border-radius:4px;flex:none}.lb-tip span{flex:1;color:rgba(255,255,255,.7)}
.lb-draw{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:lbdraw 1.4s cubic-bezier(.3,.7,.2,1) forwards}@keyframes lbdraw{to{stroke-dashoffset:0}}
.lb-heat{display:grid;grid-template-columns:56px 1fr;gap:6px 8px;align-items:center;font:700 11px var(--font)}.lb-heat .row{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;height:30px}.lb-heat .row div{border-radius:5px;position:relative}.lb-heat .ax{grid-column:2;display:flex;justify-content:space-between;font:600 10px var(--font);color:rgba(255,255,255,.45)}
.lb-hb{display:flex;flex-direction:column;gap:10px}.lb-hb .m{display:flex;flex-direction:column;gap:4px}.lb-hb .m>span{font:700 11.5px var(--font)}.lb-hb .m>span small{font-weight:500;color:rgba(255,255,255,.5)}.lb-hb .bar{display:grid;grid-template-columns:64px 1fr 58px;align-items:center;gap:8px;font:600 11px var(--font);color:rgba(255,255,255,.7)}.lb-hb .bar u{display:block;height:10px;border-radius:0 4px 4px 0;text-decoration:none;transform-origin:left;animation:lbgrow 1s cubic-bezier(.3,.7,.2,1) both}.lb-hb .bar b{text-align:right;color:#fff}@keyframes lbgrow{from{transform:scaleX(0)}}
.lb-ls{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px}.lb-ls li{display:flex;gap:9px;padding:9px 10px;border-radius:14px;background:rgba(255,255,255,.05);font:500 12px/1.45 var(--font)}.lb-ls li b{font-weight:800}.lb-ls li>span:first-child{font-size:16px}
.lb-go{height:48px;border:0;border-radius:18px;font:800 13px var(--disp);color:#fff;background:linear-gradient(135deg,#338ced,#8a6bff 60%,#e24d8b);box-shadow:0 8px 26px rgba(51,140,237,.35)}
.lb-tbl{width:100%;border-collapse:collapse;font:600 11px var(--font)}.lb-tbl th,.lb-tbl td{padding:5px 4px;text-align:right;border-bottom:1px solid rgba(255,255,255,.07)}.lb-tbl th{color:rgba(255,255,255,.5);font-weight:700}.lb-tbl td:first-child,.lb-tbl th:first-child{text-align:left}
.lb-note{font:500 11.5px/1.5 var(--font);color:rgba(255,255,255,.65)}.lb-note code{font-size:10.5px;color:#9fd0ff;user-select:text;-webkit-user-select:text}
.lb-bars{display:flex;flex-direction:column;gap:7px}.lb-bars .bar{display:grid;grid-template-columns:118px 1fr 56px;align-items:center;gap:8px;font:600 11.5px var(--font);color:rgba(255,255,255,.75)}.lb-bars u{display:block;height:12px;border-radius:0 4px 4px 0;text-decoration:none;transform-origin:left;animation:lbgrow 1.1s cubic-bezier(.3,.7,.2,1) both}.lb-bars b{text-align:right;color:#fff;font:800 11.5px var(--font)}
.lb-rank{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(51,140,237,.18),rgba(226,77,139,.12));border:1px solid rgba(255,255,255,.12)}.lb-rank b{font:900 30px var(--disp);color:#fff}.lb-rank span{font:600 12px/1.4 var(--font);color:rgba(255,255,255,.8)}
.lb-bar{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}.lb-bar span{flex:1;font:600 11.5px/1.4 var(--font);color:rgba(255,255,255,.75)}.lb-bar span i{font-style:normal;display:inline-block;width:8px;height:8px;border-radius:4px;margin-right:6px;background:#5dffc0;box-shadow:0 0 8px #5dffc0;animation:lbpulse 1.6s ease-in-out infinite}.lb-bar span i.off{background:#888;box-shadow:none;animation:none}@keyframes lbpulse{50%{opacity:.35}}
.lb-ref{flex:none;height:38px;padding:0 14px;border-radius:13px;border:1px solid rgba(77,243,255,.45);background:rgba(77,243,255,.12);color:#fff;font:800 12px var(--font)}.lb-ref.spin::before{content:'';display:inline-block;width:10px;height:10px;margin-right:7px;border:2px solid #fff;border-right-color:transparent;border-radius:50%;animation:lbspin .7s linear infinite;vertical-align:-1px}
.lb-tg{align-self:flex-start;height:30px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;font:700 11px var(--font)}
`;
// ---------- graphique en lignes ----------
// series : [{ name, color, vals:[…], dash, band:[[lo,hi]…], label }] · refs : [{ name, color, y }] — une seule échelle (y), x = index
function lineChart(box, { xs, series, refs = [], xName, yFmt = kfmt, h = 210 }) {
  const W = Math.max(280, box.clientWidth || 320), H = h, L = 40, R = 12, T = 12, B = 24, svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'lb-svg', role: 'img' });
  const all = [...series.flatMap((s) => [...s.vals, ...(s.band || []).flat()]), ...refs.map((r) => r.y)].filter((v) => v != null && isFinite(v));
  const ymax = niceMax(Math.max(1, ...all)), n = xs.length, X = (i) => L + (n <= 1 ? (W - L - R) / 2 : (i / (n - 1)) * (W - L - R)), Y = (v) => T + (1 - v / ymax) * (H - T - B);
  for (let k = 0; k <= 4; k++) { const v = (ymax * k) / 4, y = Y(v); svg.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: 'rgba(255,255,255,' + (k ? 0.06 : 0.18) + ')', 'stroke-width': 1 })); const t = sv('text', { x: L - 6, y: y + 3, 'text-anchor': 'end' }); t.textContent = yFmt(v); svg.append(t); }
  const tick = Math.max(1, Math.ceil(n / 6)); for (let i = 0; i < n; i += tick) { const t = sv('text', { x: X(i), y: H - 7, 'text-anchor': 'middle' }); t.textContent = xs[i]; svg.append(t); }
  const defs = sv('defs'); svg.append(defs);
  for (const s of series) if (s.band) { const id = 'g' + Math.random().toString(36).slice(2), gr = sv('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }); gr.append(sv('stop', { offset: 0, 'stop-color': s.color, 'stop-opacity': 0.32 }), sv('stop', { offset: 1, 'stop-color': s.color, 'stop-opacity': 0.08 })); defs.append(gr);
    const pts = s.band.map((b, i) => [X(i), Y(b[1])]).concat(s.band.map((b, i) => [X(i), Y(b[0])]).reverse()); svg.append(sv('path', { d: 'M' + pts.map((p) => p.join(',')).join('L') + 'Z', fill: `url(#${id})` })); }
  for (const r of refs) { const y = Y(r.y); svg.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: r.color, 'stroke-width': 2, 'stroke-dasharray': '5 4' })); const t = sv('text', { x: L + 6, y: y - 5, 'text-anchor': 'start', class: 'lbl' }); t.textContent = r.name + ' · ' + yFmt(r.y); svg.append(t); }
  const labels = [];
  for (const s of series) { if (!s.vals.some((v) => v != null)) continue; const pts = s.vals.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
    if (s.glow) { const id = 'f' + Math.random().toString(36).slice(2), f = sv('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%' }); f.append(sv('feGaussianBlur', { stdDeviation: 3.5 })); defs.append(f); svg.append(sv('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: s.color, 'stroke-width': 4, opacity: 0.55, filter: `url(#${id})` })); }
    const pl = sv('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(s.dash ? { 'stroke-dasharray': '5 4' } : {}) }); svg.append(pl);
    if (!s.dash) { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pl.style.setProperty('--len', Math.ceil(len) + 1); pl.classList.add('lb-draw'); }
    const lp = pts[pts.length - 1]; if (s.dot !== false) svg.append(sv('circle', { cx: lp[0], cy: lp[1], r: 4.5, fill: s.color, stroke: '#0b0d1e', 'stroke-width': 2 }));
    if (s.label) labels.push({ x: Math.min(W - R - 2, lp[0] - 8), y: lp[1] - 8, t: s.label }); }
  labels.sort((a, b) => a.y - b.y); for (let k = 1; k < labels.length; k++) if (labels[k].y - labels[k - 1].y < 13) labels[k].y = labels[k - 1].y + 13;
  for (const lb of labels) { const t = sv('text', { x: lb.x, y: lb.y, 'text-anchor': 'end', class: 'lbl' }); t.textContent = lb.t; svg.append(t); }
  // repère au survol / au toucher
  const cross = sv('line', { y1: T, y2: H - B, stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1, opacity: 0 }), dots = series.map((s) => { const c = sv('circle', { r: 4.5, fill: s.color, stroke: '#0b0d1e', 'stroke-width': 2, opacity: 0 }); svg.append(c); return c; });
  svg.append(cross); const hit = sv('rect', { x: L, y: 0, width: W - L - R, height: H, fill: 'transparent' }); svg.append(hit);
  const tip = make('div', 'lb-tip'); box.style.position = 'relative'; box.append(svg, tip);
  const show = (e) => { const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; const i = Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))); cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('opacity', 1);
    series.forEach((s, k) => { const v = s.vals[i]; if (v == null) dots[k].setAttribute('opacity', 0); else { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(v)); dots[k].setAttribute('opacity', 1); } });
    tip.innerHTML = `<b>${xName} ${xs[i]}</b>` + series.filter((s) => s.vals[i] != null).map((s) => `<div><i style="background:${s.color}"></i><span>${s.name}</span>${fmt(s.vals[i])}</div>`).join('') + refs.map((rf) => `<div><i style="background:${rf.color}"></i><span>${rf.name}</span>${fmt(rf.y)}</div>`).join('') + (series[0].band && series[0].band[i] ? `<div><i style="background:${series[0].color};opacity:.35"></i><span>Population</span>${kfmt(series[0].band[i][0])}–${kfmt(series[0].band[i][1])}</div>` : '');
    const bx = box.getBoundingClientRect(), left = (X(i) / W) * r.width + (r.left - bx.left); tip.style.left = Math.max(4, Math.min(bx.width - tip.offsetWidth - 4, left + (left > bx.width / 2 ? -tip.offsetWidth - 12 : 12))) + 'px'; tip.style.top = r.top - bx.top + 8 + 'px'; tip.classList.add('on'); };
  const hide = () => { tip.classList.remove('on'); cross.setAttribute('opacity', 0); dots.forEach((d) => d.setAttribute('opacity', 0)); };
  hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show); hit.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); }); document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) hide(); });
}
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
const legend = (items) => make('div', 'lb-lg', items.map(([n, c, k]) => `<span><i class="${k || ''}" style="background:${c};border-color:${c}"></i>${n}</span>`).join(''));
const card = (title, sub, ...kids) => { const c = make('div', 'lb-c'); c.append(make('h3', '', title)); if (sub) c.append(make('p', '', sub)); c.append(...kids); return c; };
async function load(name) { try { const r = await fetch(`lab/${name}.json?t=${Date.now()}`, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } }

export async function mount(el, api) {
  if (!document.getElementById('lb-css')) { const st = make('style'); st.id = 'lb-css'; st.textContent = CSS; document.head.append(st); }
  const before = el.dataset.gen ? +el.dataset.gen : null;
  if (!el.firstChild) el.append(make('p', 'lb-note', 'Chargement du labo…'));
  const [P, BL, PL, GR] = await Promise.all([load('progress'), load('baseline'), load('players'), load('grand')]);
  el.textContent = ''; const root = make('div', 'lb'); el.append(root);
  // barre d'état : quand la dernière génération a été publiée, quand arrive la suivante, bouton Actualiser
  if (P && P.gens && P.gens.length) {
    const G0 = P.gens, lg = G0[G0.length - 1], pg = G0[G0.length - 2], at = new Date(lg.at).getTime();
    const step = pg && at - new Date(pg.at).getTime() < 3600e3 ? at - new Date(pg.at).getTime() : (lg.sec || 600) * 1000;
    const bar = make('div', 'lb-bar'), txt = make('span'), ref = make('button', 'lb-ref', '↻ Actualiser');
    const paint = () => { const now = Date.now(), m = Math.round((now - at) / 60000), due = at + step, late = now > due + 20 * 60000, hh = new Date(due).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      txt.innerHTML = `<i class="${late ? 'off' : ''}"></i>Génération ${lg.gen} publiée ${m < 1 ? 'à l\'instant' : `il y a ${m} min`}. ${late ? 'Pas d\'entraînement en cours (la prochaine session démarre à 4 h 17 ou 16 h 17).' : now < due ? `La suivante est attendue vers ${hh} (≈ ${Math.max(1, Math.round(step / 60000))} min par génération).` : 'La suivante arrive d\'une minute à l\'autre.'}`; };
    paint(); const tick = setInterval(() => (bar.isConnected ? paint() : clearInterval(tick)), 30000);
    ref.addEventListener('click', async () => { ref.classList.add('spin'); ref.textContent = 'Actualisation'; el.dataset.gen = lg.gen; await mount(el, api); });
    bar.append(txt, ref); root.append(bar);
    if (before != null && lg.gen > before && api.toast) api.toast(`Nouvelle génération : ${lg.gen} !`); else if (before != null && api.toast) api.toast('Déjà à jour');
    delete el.dataset.gen;
  }
  if (!P || !P.gens || !P.gens.length) { root.append(card('Labo IA', 'Aucun entraînement publié pour l\'instant.', make('p', 'lb-note', 'Lance <code>node tools/lab/train.mjs</code> puis publie <code>lab/progress.json</code>.'))); return; }
  const G = P.gens, last = G[G.length - 1], prev = G[G.length - 2], first = G[0], A = P.analysis || {}, ex = BL && BL.bots.expert, cap = (P.config || {}).testcap || 500;
  const plAt = PL && PL.scoreAt ? PL.scoreAt[Math.round(cap / 25) - 1] : null; // joueurs (moyenne) au même nombre de lâchers que l'examen
  // --- en-tête ---
  const delta = prev ? last.test - prev.test : 0, vsEx = ex ? last.test / Math.max(1, ex.score) : null;
  // en-tête : le grand examen (parties complètes) quand il existe, sinon l'examen court
  const GL = GR && GR.length ? GR[GR.length - 1] : null, GP = GR && GR.length > 1 ? GR[GR.length - 2] : null, rk = GL && PL && PL.scores ? PL.scores.filter((x) => x > GL.best).length + 1 : null;
  const heroN = GL ? GL.mean : last.test, gd = GL ? (GP ? GL.mean - GP.mean : null) : delta;
  const hero = make('div', 'lb-hero', GL
    ? `<small>Grand examen · génération ${GL.gen} · mise à jour ${ago(P.updated)}</small><b>0</b><p>points en moyenne sur <strong>${GL.games.length} parties complètes</strong>, jusqu'à la défaite${gd != null ? ` · <${gd >= 0 ? 'em' : 'i'}>${gd >= 0 ? '+' : ''}${fmt(gd)}</${gd >= 0 ? 'em' : 'i'}> vs grand examen précédent` : ''} · meilleure partie ${fmt(GL.best)}${rk ? ` (<em>${rk}ᵉ</em> au classement)` : ''} · génération ${last.gen} en cours d'entraînement</p>`
    : `<small>Championne · génération ${last.gen} · mise à jour ${ago(P.updated)}</small><b>0</b><p>points en moyenne sur des parties <strong>jamais vues</strong> (${cap} lâchers max)${prev ? ` · <${delta >= 0 ? 'em' : 'i'}>${delta >= 0 ? '+' : ''}${fmt(delta)}</${delta >= 0 ? 'em' : 'i'}> vs génération ${prev.gen}` : ''}${vsEx ? ` · <${vsEx >= 1 ? 'em' : 'i'}>×${vsEx.toFixed(2).replace('.', ',')}</${vsEx >= 1 ? 'em' : 'i'}> le robot Expert` : ''}</p>`);
  root.append(hero); { const b = hero.querySelector('b'), to = heroN, t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / 1100), e = 1 - (1 - k) ** 3; b.textContent = fmt(to * e); if (k < 1 && b.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  const ok = P.games ? Math.round((P.verified / P.games) * 1000) / 10 : 0;
  root.append(make('div', 'lb-tiles', [[fmt(last.gen), 'générations'], [kfmt(last.test), `examen court (${cap} lâchers)`], [kfmt(P.games), 'parties simulées'], [kfmt(P.drops), 'lâchers simulés'], [String(Math.round(P.cpuSec / 3600 * 10) / 10).replace('.', ',') + ' h', 'de calcul'], [(P.mismatches ? '⚠ ' : '') + String(ok).replace('.', ',') + ' %', 'rejouées à l\'identique']].map(([v, l]) => `<div class="lb-t"><b>${v}</b><span>${l}</span></div>`).join('')));
  // --- grand examen : parties complètes ---
  if (GR && GR.length) { const g = GR[GR.length - 1], xf = BL && BL.full, top = PL && PL.topCurves && PL.topCurves[0];
    const tiles = make('div', 'lb-tiles', [[kfmt(g.mean), 'points en moyenne'], [kfmt(g.best), 'meilleure partie'], [String(g.sector).replace('.', ','), 'secteur moyen'], [fmt(g.drops), 'lâchers tenus'], [g.games.filter((x) => x.over).length + ' / ' + g.games.length, 'parties perdues'], [g.ok ? '✓' : '⚠', 'rejeu identique']].map(([v, l]) => `<div class="lb-t"><b>${v}</b><span>${l}</span></div>`).join(''));
    const kids = [tiles];
    if (PL && PL.scores) { const rank = (v) => PL.scores.filter((x) => x > v).length + 1, n = PL.scores.length + 1, r = rank(g.best);
      kids.push(make('div', 'lb-rank', `<b>${r}ᵉ</b><span>place au classement sur ${n} avec sa meilleure partie (${fmt(g.best)} pts)<br>${r === 1 ? 'Elle battrait tous les joueurs !' : `Il lui manque ${fmt(PL.scores[r - 2] - g.best)} points pour passer devant le ${r - 1 === 1 ? 'premier' : (r - 1) + 'ᵉ'}.`}</span>`)); }
    { const rows = [['IA · moyenne', g.mean, C.ia], ['IA · meilleure', g.best, C.ia], ...(xf ? [['Robot Expert · moy.', xf.mean, C.rb]] : []), ...(PL ? [['Joueurs · médiane', PL.median, C.jo], ['Meilleur joueur', PL.best, C.jo]] : [])], mx = Math.max(...rows.map((r) => r[1])) || 1;
      kids.push(make('div', 'lb-bars', rows.map(([n, v, c], i) => `<div class="bar"><span>${n}</span><u style="width:${Math.max(1.5, (v / mx) * 100)}%;background:${c};animation-delay:${i * 0.08}s"></u><b>${kfmt(v)}</b></div>`).join(''))); }
    const bestG = g.games.slice().sort((a, b) => b.score - a.score)[0], curves = [{ name: 'IA (meilleure)', color: C.ia, vals: bestG.scoreAt, glow: true, label: 'IA' }];
    if (xf) { const eb = xf.games.slice().sort((a, b) => b.score - a.score)[0]; curves.push({ name: 'Robot Expert (meilleure)', color: C.rb, vals: eb.scoreAt, label: 'Expert' }); }
    if (top) curves.push({ name: 'Meilleur joueur', color: C.jo, vals: top.scoreAt, label: 'Meilleur joueur' });
    const n = Math.max(...curves.map((c) => c.vals.length)), box = make('div'); curves.forEach((c) => { c.vals = Array.from({ length: n }, (_, i) => (c.vals[i] != null ? c.vals[i] : null)); });
    kids.push(make('p', 'lb-note', 'Score au fil de la partie, jusqu\'à la défaite :'), legend(curves.map((c) => [c.name, c.color])), box);
    const c = card('Grand examen · parties complètes', `La championne de la génération ${g.gen} a joué ${g.games.length} parties entières, jusqu'à la défaite (graines réservées, toujours les mêmes). ${ago(g.at).replace(/^il y a/, 'Il y a')}.`, ...kids); root.append(c);
    requestAnimationFrame(() => lineChart(box, { xs: Array.from({ length: n }, (_, i) => (i + 1) * 25), xName: 'Lâcher', h: 220, series: curves }));
    if (GR.length > 1) { const hb = make('div'); root.append(card('Grand examen au fil des sessions', 'Score moyen sur parties complètes, à chaque grand examen.', legend([['IA (moyenne)', C.ia], ...(PL ? [['Meilleur joueur', C.jo, 'd']] : [])]), hb));
      requestAnimationFrame(() => lineChart(hb, { xs: GR.map((x) => x.gen), xName: 'Génération', h: 170, series: [{ name: 'IA', color: C.ia, vals: GR.map((x) => x.mean), glow: true, label: kfmt(g.mean) }], refs: PL ? [{ name: 'Meilleur joueur', color: C.jo, y: PL.best }] : [] })); }
    if (g.replay && g.replay.log && api.replay) { const b = make('button', 'lb-go', `▶ Regarder sa meilleure partie complète · ${fmt(g.replay.score)} pts`); b.addEventListener('click', () => api.replay({ name: 'IA · partie complète', seed: g.replay.seed, log: g.replay.log, steps: g.replay.steps, score: g.replay.score, sector: g.replay.sector })); root.append(b); } }
  // --- courbe d'évolution ---
  { const box = make('div'); const c = card('Évolution', `Note d'examen de la championne à chaque génération (${cap} lâchers max, parties jamais vues).`, legend([['Examen (parties jamais vues)', C.ia], ...(ex ? [['Robot Expert', C.rb, 'd']] : []), ...(plAt ? [[`Joueurs (moyenne au ${cap}ᵉ lâcher)`, C.jo, 'd']] : [])]), box); root.append(c);
    requestAnimationFrame(() => lineChart(box, { xs: G.map((g) => g.gen), xName: 'Génération', series: [{ name: 'Examen', color: C.ia, vals: G.map((g) => g.test), glow: true, label: kfmt(last.test) }], refs: [...(ex ? [{ name: 'Robot Expert', color: C.rb, y: ex.score }] : []), ...(plAt ? [{ name: 'Joueurs', color: C.jo, y: plAt }] : [])] })); }
  // --- population de mutants ---
  { const box = make('div'); root.append(card('Population de mutants', `Score de chaque génération à l'entraînement : la ligne est la moyenne, la bande va du pire au meilleur mutant (${(P.config || {}).cap || '?'} lâchers max, parties différentes à chaque génération).`, legend([['Moyenne', C.ia], ['Du pire au meilleur', C.ia, 'a']]), box));
    requestAnimationFrame(() => lineChart(box, { xs: G.map((g) => g.gen), xName: 'Génération', h: 170, series: [{ name: 'Moyenne', color: C.ia, vals: G.map((g) => g.mean), band: G.map((g) => [g.worst, g.best]), label: kfmt(last.mean) }] })); }
  // --- course aux points ---
  if (A.scoreAt && A.scoreAt.length) { const n = Math.max(A.scoreAt.length, ex ? ex.scoreAt.length : 0), xs = Array.from({ length: n }, (_, i) => (i + 1) * 25), cut = (a) => Array.from({ length: n }, (_, i) => (a && a[i] != null ? a[i] : null));
    const box = make('div'); root.append(card('Course aux points', 'Score moyen au fil des lâchers. Les joueurs ont joué d\'autres parties (autres graines) : comparaison indicative.', legend([['IA championne', C.ia], ...(ex ? [['Robot Expert', C.rb]] : []), ...(PL ? [['Joueurs (moyenne)', C.jo]] : [])]), box));
    requestAnimationFrame(() => lineChart(box, { xs, xName: 'Lâcher', series: [{ name: 'IA', color: C.ia, vals: cut(A.scoreAt), glow: true, label: 'IA' }, ...(ex ? [{ name: 'Robot Expert', color: C.rb, vals: cut(ex.scoreAt), label: 'Expert' }] : []), ...(PL ? [{ name: 'Joueurs', color: C.jo, vals: cut(PL.scoreAt), label: 'Joueurs' }] : [])] })); }
  // --- où lâche-t-elle ---
  if (A.xs) { const hm = make('div', 'lb-heat'), row = (name, arr, col) => { const tot = arr.reduce((a, b) => a + b, 0) || 1, mx = Math.max(...arr) / tot || 1; hm.append(make('span', '', name)); const r = make('div', 'row'); arr.forEach((v, i) => { const p = v / tot, d = make('div'); d.style.background = col; d.style.opacity = (0.12 + 0.88 * (p / mx)).toFixed(2); d.title = `${name} · colonne ${i + 1} : ${(p * 100).toFixed(1)} % des lâchers`; r.append(d); }); hm.append(r); };
    row('IA', A.xs, C.ia); if (PL && PL.xs) row('Joueurs', PL.xs, C.jo); hm.append(make('div', 'ax', '<span>bord gauche</span><span>centre</span><span>bord droit</span>'));
    const side = (a) => { const t = a.reduce((x, y) => x + y, 0) || 1; return Math.round(((a[0] + a[1] + a[8] + a[9]) / t) * 100); };
    root.append(card('Où lâche-t-elle ?', `Part des lâchers dans chaque dixième de la cuve (plus c'est vif, plus c'est fréquent). Près des bords : IA ${side(A.xs)} %${PL && PL.xs ? `, joueurs ${side(PL.xs)} %` : ''}.`, hm)); }
  // --- habitudes (petits multiples : une échelle par mesure) ---
  { const hb = make('div', 'lb-hb'), m = (title, unit, a, b) => { const mx = Math.max(a || 0, b || 0) || 1, el2 = make('div', 'm', `<span>${title} <small>${unit}</small></span>`); [['IA', a, C.ia], ['Joueurs', b, C.jo]].forEach(([n, v, c]) => { if (v == null) return; el2.append(make('div', 'bar', `<span>${n}</span><u style="width:${Math.max(2, (v / mx) * 100)}%;background:${c}"></u><b>${typeof v === 'number' && v < 10 ? v.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : fmt(v)}</b>`)); }); hb.append(el2); };
    m('Échanges de réserve', 'pour 100 lâchers', A.holdRate != null ? +(A.holdRate * 100).toFixed(1) : null, PL ? +(PL.holdRate * 100).toFixed(1) : null);
    m('Fusions', 'par lâcher', A.fusionsPerDrop, PL ? PL.fusionsPerDrop : null);
    m('Plus longue chaîne', 'fusions enchaînées', A.maxChain, PL ? PL.maxChain : null);
    root.append(card('Habitudes de jeu', 'Chaque mesure a sa propre échelle.', hb)); }
  // --- leçons tirées ---
  { const L = []; const pct = (a, b) => Math.round((a / b - 1) * 100);
    if (ex) L.push(['🤖', last.test >= ex.score ? `La championne bat le robot Expert : <b>${fmt(last.test)}</b> contre ${fmt(ex.score)} points sur les mêmes parties (${pct(last.test, ex.score) >= 0 ? '+' : ''}${pct(last.test, ex.score)} %).` : `Le robot Expert reste devant : ${fmt(ex.score)} contre <b>${fmt(last.test)}</b>. Il faut encore des générations.`]);
    if (first && G.length > 1) L.push(['📈', `Depuis la génération ${first.gen}, l'examen est passé de ${fmt(first.test)} à <b>${fmt(last.test)}</b> points (${pct(last.test, Math.max(1, first.test)) >= 0 ? '+' : ''}${pct(last.test, Math.max(1, first.test))} %).`]);
    if (PL && A.holdRate != null) { const a = A.holdRate * 100, b = PL.holdRate * 100; L.push(['🔁', a > b * 1.5 ? `Elle utilise la réserve <b>${(a / Math.max(0.1, b)).toFixed(1).replace('.', ',')}× plus</b> que les joueurs (${a.toFixed(1).replace('.', ',')} contre ${b.toFixed(1).replace('.', ',')} pour 100 lâchers) : piste à explorer pour les joueurs.` : a < b / 1.5 ? `Elle utilise <b>moins</b> la réserve que les joueurs (${a.toFixed(1).replace('.', ',')} contre ${b.toFixed(1).replace('.', ',')} pour 100 lâchers).` : `Elle utilise la réserve à peu près comme les joueurs (${a.toFixed(1).replace('.', ',')} contre ${b.toFixed(1).replace('.', ',')} pour 100 lâchers).`]); }
    if (A.lost != null) L.push(['💥', A.lost ? `Elle perd encore ${A.lost} partie${A.lost > 1 ? 's' : ''} d'examen sur ${A.games} avant ${cap} lâchers.` : `Aucune partie d'examen perdue avant ${cap} lâchers : elle survit.`]);
    if (PL) { const g = GR && GR[GR.length - 1]; L.push(['🏆', g ? `Sur parties complètes, sa meilleure fait <b>${fmt(g.best)}</b> points (secteur ${g.games.slice().sort((a, b) => b.score - a.score)[0].sector}) ; le meilleur joueur : ${fmt(PL.best)} (secteur ${PL.sectors[0]}). ${g.best >= PL.best ? 'Elle a dépassé le meilleur joueur !' : `Elle atteint ${Math.round((g.best / PL.best) * 100)} % du record humain.`}` : `Meilleur joueur : <b>${fmt(PL.best)}</b> points (partie complète, secteur ${PL.sectors[0]}). Le grand examen sur parties complètes n'a pas encore eu lieu.`]); }
    const ul = make('ul', 'lb-ls', L.map(([e, t]) => `<li><span>${e}</span><span>${t}</span></li>`).join('')); root.append(card('Ce qu\'on apprend', '', ul)); }
  // --- regarder la championne ---
  if (P.champion && P.champion.log && api.replay) { const b = make('button', 'lb-go', `▶ Regarder sa meilleure partie · ${fmt(P.champion.score)} pts`); b.addEventListener('click', () => api.replay({ name: 'IA · génération ' + P.champion.gen, seed: P.champion.seed, log: P.champion.log, steps: P.champion.steps, score: P.champion.score, sector: P.champion.sector })); root.append(b); }
  // --- chiffres (tableau) ---
  { const tg = make('button', 'lb-tg', 'Voir les chiffres'), wrap = make('div'); wrap.hidden = true; tg.addEventListener('click', () => { wrap.hidden = !wrap.hidden; tg.textContent = wrap.hidden ? 'Voir les chiffres' : 'Masquer les chiffres'; });
    wrap.innerHTML = `<table class="lb-tbl"><tr><th>Gén.</th><th>Examen</th><th>Population</th><th>Meilleur</th><th>Secteur</th><th>Perdues</th></tr>${G.slice().reverse().map((g) => `<tr><td>${g.gen}</td><td>${fmt(g.test)}</td><td>${fmt(g.mean)}</td><td>${fmt(g.best)}</td><td>${g.testSector}</td><td>${g.lost}</td></tr>`).join('')}</table>`;
    root.append(card('Détail par génération', '', tg, wrap)); }
  // --- fiabilité & méthode ---
  root.append(card('Fiabilité', '', make('p', 'lb-note', `Chaque partie de l'IA est rejouée avec le moteur du jeu : <b>${fmt(P.verified)}</b> sur ${fmt(P.games)} identiques${P.mismatches ? ` — <b style="color:#ff8aa0">${P.mismatches} écart(s) !</b>` : ''}. Population : ${(P.config || {}).pop} mutants × ${(P.config || {}).seeds} parties par génération, ${(P.config || {}).params} réglages dans le cerveau.${PL ? ` Parties des joueurs analysées : ${PL.n} (meilleure partie de chaque joueur) ; ${PL.verified} se rejouent encore à l'identique avec le moteur actuel.` : ''} Mise à jour ${ago(P.updated)}.`)));
}
