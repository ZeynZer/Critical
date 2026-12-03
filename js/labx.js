// Critical — Labo IA v3 (admin) : thème perso, onglets, poste de contrôle, évolution annotée, « Dans la tête de l'IA », IA en direct.
// Importé dynamiquement par js/lab.js (onglet admin) : absent de CORE, aucun téléchargement pour les joueurs.
import * as F from './fusion.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { lineChart, legend, card, fmt, kfmt, make, ago, C } from './lab.js';

const LS = 'critical.labtheme'; // préférence d'affichage de l'admin (locale, pas une progression : hors sauvegarde cloud)
export const THEMES = [['neon', 'Néon', '#4df3ff', '#a26bff'], ['matrice', 'Matrice', '#5dff9c', '#00c2a8'], ['nova', 'Nova', '#ffb347', '#ff4d8d'], ['givre', 'Givre', '#bfe9ff', '#7aa8ff']];
export const PRO0 = { side: 3, grow: 1.4, cover: 3.5, bury: 0.8, hold: 6, feed: 0.5, swap: 0.4 }; // = PRO de tools/ai/agent.mjs
const PRO_TXT = { side: ['Pilier au bord', 'garder le plus gros astre collé à un bord'], grow: ['Faire grossir le pilier', 'bonus par rang du gros astre'], cover: ['Ne pas couvrir le pilier', 'pénalité si on pose un astre dessus'], bury: ['Ne pas enterrer', 'pénalité pour un petit astre sous un plus gros'], hold: ['Exotique en réserve', 'bonus pour garder la matière exotique en réserve'], feed: ['Nourrir les mangeurs', 'bonus pour les petits astres près d\'un trou noir / quasar'], swap: ['Coût d\'un échange', 'petite pénalité à chaque utilisation de la réserve'] };
const V1N = ['biais', 'marge sous la ligne', 'urgence (marge faible)', 'danger', 'points gagnés', 'nombre d\'astres', 'hauteur de la pile', 'plus gros astre', 'paires collées', 'paires proches', 'astres enterrés', 'marches entre rangs', 'gros astre au bord', 'petits nourris', 'petits pas nourris', 'exotique en réserve', 'bombe en réserve', 'rang en réserve', 'réserve vide', 'hauteur colonne 1', 'hauteur colonne 2', 'hauteur colonne 3', 'hauteur colonne 4', 'hauteur colonne 5', 'relief', 'mangeurs', 'astre en main', 'secteur', 'petits astres (0-1)', 'astres 2-3', 'astres 4-5', 'astres 6-7', 'gros astres (8+)', 'chaîne en cours', 'fusions'];
const ITEM = (k) => (k <= 12 ? 'rang ' + k : k === 13 ? 'exotique' : k === 14 ? 'bombe' : 'rien');
function inputName(i, info) { const g = info.GW * info.GH * info.CH; if (i < g) { const cell = Math.floor(i / info.CH), ch = i % info.CH; return `case ${cell % info.GW + 1}×${Math.floor(cell / info.GW) + 1} · ${['présence', 'rang', 'même rang qu\'en main', 'mangeur', 'vitesse'][ch]}`; } let k = i - g; if (k < 16) return 'en main : ' + ITEM(k); k -= 16; if (k < 16) return 'en réserve : ' + ITEM(k); k -= 16; if (k < 4) return ['marge', 'danger', 'secteur', 'nombre d\'astres'][k]; k -= 4; return 'repère : ' + (V1N[k] || '#' + k); }

const CSS = `
.lx{--lx-a:#4df3ff;--lx-b:#a26bff;--lx-bg:#05070f;--lx-card:rgba(8,12,28,.88);--lx-line:rgba(77,243,255,.18);gap:10px}
.lx[data-th=matrice]{--lx-a:#5dff9c;--lx-b:#00c2a8;--lx-bg:#020805;--lx-card:rgba(4,16,10,.9);--lx-line:rgba(93,255,156,.2)}
.lx[data-th=nova]{--lx-a:#ffb347;--lx-b:#ff4d8d;--lx-bg:#0c0510;--lx-card:rgba(22,8,24,.88);--lx-line:rgba(255,179,71,.2)}
.lx[data-th=givre]{--lx-a:#bfe9ff;--lx-b:#7aa8ff;--lx-bg:#06101c;--lx-card:rgba(12,24,44,.86);--lx-line:rgba(191,233,255,.22)}
.lx-wrap{position:relative;padding:12px;margin:-4px;border-radius:26px;background:radial-gradient(90% 60% at 50% 0%,color-mix(in srgb,var(--lx-b) 22%,transparent),transparent 70%),linear-gradient(var(--lx-bg),var(--lx-bg));border:1px solid var(--lx-line);overflow:hidden}
.lx-wrap::before{content:'';position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(var(--lx-line) 1px,transparent 1px),linear-gradient(90deg,var(--lx-line) 1px,transparent 1px);background-size:26px 26px;opacity:.35;mask-image:linear-gradient(#000,transparent 55%);-webkit-mask-image:linear-gradient(#000,transparent 55%)}
.lx-wrap>*{position:relative}
.lx-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}.lx-head h2{flex:1;margin:0;font:900 20px var(--disp);letter-spacing:.2em;background:linear-gradient(90deg,var(--lx-a),var(--lx-b));-webkit-background-clip:text;background-clip:text;color:transparent}
.lx-head h2 small{display:block;font:700 9.5px ui-monospace,Menlo,monospace;letter-spacing:.12em;color:color-mix(in srgb,var(--lx-a) 70%,#fff);-webkit-text-fill-color:currentColor;opacity:.8}
.lx-th{display:flex;gap:5px}.lx-th button{width:22px;height:22px;border-radius:50%;border:2px solid transparent;padding:0}.lx-th button.on{border-color:#fff;box-shadow:0 0 10px var(--lx-a)}
.lx-tabs{position:sticky;top:0;z-index:3;display:flex;gap:4px;overflow-x:auto;padding:4px;margin-bottom:10px;border-radius:16px;background:color-mix(in srgb,var(--lx-bg) 85%,transparent);border:1px solid var(--lx-line);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);scrollbar-width:none}
.lx-tabs button{flex:none;height:34px;padding:0 12px;border:0;border-radius:12px;background:none;color:rgba(255,255,255,.6);font:800 11.5px var(--font);white-space:nowrap}.lx-tabs button.on{color:#000;background:linear-gradient(135deg,var(--lx-a),var(--lx-b));box-shadow:0 0 16px color-mix(in srgb,var(--lx-a) 45%,transparent)}
.lx-pane{display:flex;flex-direction:column;gap:10px}.lx-pane[hidden]{display:none}
.lx .lb-c{background:var(--lx-card);border-color:var(--lx-line)}.lx .lb-c h3{color:var(--lx-a);font-family:ui-monospace,Menlo,monospace;letter-spacing:.08em}.lx .lb-t{border-color:var(--lx-line);background:color-mix(in srgb,var(--lx-a) 5%,transparent)}.lx .lb-t b{color:#fff;text-shadow:0 0 12px color-mix(in srgb,var(--lx-a) 60%,transparent)}
.lx .lb-go{background:linear-gradient(135deg,var(--lx-a),var(--lx-b));color:#000;box-shadow:0 8px 26px color-mix(in srgb,var(--lx-a) 30%,transparent)}.lx .lb-bar{border-color:var(--lx-line)}.lx .lb-ref{border-color:var(--lx-a);background:color-mix(in srgb,var(--lx-a) 14%,transparent)}
.lx .lb-v2{border-color:var(--lx-line);background:radial-gradient(110% 90% at 100% 0%,color-mix(in srgb,var(--lx-b) 35%,transparent),transparent 60%),radial-gradient(90% 80% at 0% 100%,color-mix(in srgb,var(--lx-a) 22%,transparent),transparent 60%),var(--lx-card)}.lx .lb-v2 small{color:var(--lx-a)}.lx .lb-v2 b{background:linear-gradient(90deg,var(--lx-a),#fff 70%);-webkit-background-clip:text;background-clip:text}
.lx-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.lx-chip{height:32px;padding:0 11px;border-radius:11px;border:1px solid var(--lx-line);background:rgba(255,255,255,.05);color:#fff;font:700 11.5px var(--font)}.lx-chip.on{border-color:var(--lx-a);background:color-mix(in srgb,var(--lx-a) 22%,transparent);box-shadow:0 0 10px color-mix(in srgb,var(--lx-a) 35%,transparent)}
.lx-in{box-sizing:border-box;height:32px;width:110px;padding:0 10px;border-radius:11px;border:1px solid var(--lx-line);background:rgba(0,0,0,.35);color:#fff;font:700 12px ui-monospace,Menlo,monospace}
.lx-mono{font:600 11px/1.5 ui-monospace,Menlo,monospace;color:rgba(255,255,255,.75)}.lx-mono b{color:var(--lx-a)}
.lx-cv{display:block;width:100%;border-radius:14px;background:#03040a;border:1px solid var(--lx-line);touch-action:pan-y}
.lx-two{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.6fr);gap:8px;align-items:start}@media(max-width:520px){.lx-two{grid-template-columns:1fr}}
.lx-big{font:900 26px var(--disp);color:#fff;text-shadow:0 0 14px color-mix(in srgb,var(--lx-a) 60%,transparent)}
.lx-sl{display:grid;grid-template-columns:1fr 54px;gap:2px 10px;align-items:center;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.06)}.lx-sl span{font:700 12px var(--font)}.lx-sl small{grid-column:1/3;font:500 10.5px var(--font);color:rgba(255,255,255,.5)}.lx-sl output{text-align:right;font:800 12px ui-monospace,Menlo,monospace;color:var(--lx-a)}.lx-sl input{grid-column:1/3;width:100%;accent-color:var(--lx-a)}
.lx-pw{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;border:1px solid var(--lx-line);background:rgba(255,255,255,.04)}.lx-pw b{flex:1;font:800 14px var(--font)}.lx-pw b small{display:block;font:500 11px var(--font);color:rgba(255,255,255,.6)}
.lx-sw{position:relative;width:58px;height:32px;border-radius:16px;border:0;background:#444;transition:background .2s}.lx-sw::after{content:'';position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;transition:transform .2s}.lx-sw.on{background:linear-gradient(135deg,var(--lx-a),var(--lx-b))}.lx-sw.on::after{transform:translateX(26px)}
.lx-tl{margin:0;padding:0 0 0 14px;list-style:none;border-left:2px solid var(--lx-line);display:flex;flex-direction:column;gap:8px}.lx-tl li{position:relative;font:500 12px/1.45 var(--font);color:rgba(255,255,255,.8)}.lx-tl li::before{content:'';position:absolute;left:-20px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--lx-a);box-shadow:0 0 8px var(--lx-a)}.lx-tl li b{color:#fff}.lx-tl li small{color:rgba(255,255,255,.5)}
.lx-bars{display:flex;align-items:flex-end;gap:2px;height:90px;padding-top:6px}.lx-bars div{flex:1;min-width:2px;border-radius:3px 3px 0 0;background:linear-gradient(var(--lx-b),var(--lx-a));position:relative}.lx-bars div.z{background:rgba(255,255,255,.08);height:2px!important}
.lx-strip{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;height:20px;margin-bottom:4px}.lx-strip i{border-radius:4px;background:#222}.lx-strip i.pick{outline:2px solid #fff;outline-offset:-2px}
.lx-kv{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.lx-kv div{padding:6px 4px;border-radius:12px;text-align:center;background:rgba(255,255,255,.04);border:1px solid var(--lx-line)}.lx-kv b{display:block;font:800 14px var(--disp);color:#fff}.lx-kv span{font:600 9.5px var(--font);color:rgba(255,255,255,.55)}
.lx-push{display:flex;flex-direction:column;gap:4px}.lx-push div{display:grid;grid-template-columns:1fr 70px;gap:6px;align-items:center;font:600 11px var(--font);color:rgba(255,255,255,.8)}.lx-push u{display:block;height:8px;border-radius:4px;text-decoration:none}
`;
export function css() { if (!document.getElementById('lx-css')) { const st = make('style'); st.id = 'lx-css'; st.textContent = CSS; document.head.append(st); } }
export const theme = () => { try { return localStorage.getItem(LS) || 'neon'; } catch (e) { return 'neon'; } };
export function setTheme(root, id) { root.dataset.th = id; try { localStorage.setItem(LS, id); } catch (e) {} }
export function head(root) {
  const h = make('div', 'lx-head', '<h2>LABO IA<small>// console de l\'administrateur</small></h2>'), th = make('div', 'lx-th');
  for (const [id, name, a, b] of THEMES) { const bt = make('button'); bt.title = 'Thème ' + name; bt.style.background = `linear-gradient(135deg,${a},${b})`; bt.classList.toggle('on', theme() === id); bt.addEventListener('click', () => { setTheme(root, id); th.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === bt)); }); th.append(bt); }
  h.append(th); return h;
}
// onglets : chaque panneau est construit la première fois qu'on l'ouvre (les graphiques mesurent leur largeur)
export function tabs(root, list, start) {
  const bar = make('div', 'lx-tabs'), panes = {}, built = {}; let cur = null; root.append(bar);
  const show = (id) => { cur = id; bar.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.t === id); if (b.dataset.t === id && b.scrollIntoView) b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }); for (const k in panes) panes[k].hidden = k !== id; if (!built[id]) { built[id] = true; const it = list.find((x) => x[0] === id); it[2](panes[id]); } try { sessionStorage.setItem('critical.labtab', id); } catch (e) {} };
  for (const [id, name] of list) { const b = make('button', '', name); b.dataset.t = id; b.addEventListener('click', () => show(id)); bar.append(b); const p = make('div', 'lx-pane'); p.hidden = true; panes[id] = p; root.append(p); }
  let s0 = start; try { s0 = sessionStorage.getItem('critical.labtab') || start; } catch (e) {} if (!list.some((x) => x[0] === s0)) s0 = start;
  show(s0); return { show, panes, cur: () => cur };
}
const kv = (rows) => make('div', 'lx-kv', rows.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join(''));
const mov = (a, k) => a.map((_, i) => { const s = a.slice(Math.max(0, i - k + 1), i + 1).filter((v) => v != null); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : null; });

// ================= Évolution =================
export function evolution(pane, AI, { PL, REC, GR }) {
  if (!AI || !AI.iters || !AI.iters.length) { pane.append(card('Évolution', 'Aucune itération publiée.')); return; }
  const its = AI.iters, xs = its.map((r) => r.iter), means = its.map((r) => r.exam.mean), bests = its.map((r) => r.exam.best);
  const champs = its.map((r, i) => (r.note === 'nouvelle championne' ? i : -1)).filter((i) => i >= 0);
  const marks = []; if (AI.strategyFrom != null) { const i = xs.indexOf(AI.strategyFrom); if (i >= 0) marks.push({ i, label: 'Stratégie des pros', color: '#ffc247' }); }
  { const i = its.findIndex((r) => r.exam.bigbangs > 0); if (i >= 0) marks.push({ i, label: '1ᵉʳ Big Bang', color: '#ff8aa0', row: 1 }); }
  let pc = null; its.forEach((r, i) => { const c = JSON.stringify(r.ctrl || {}); if (pc != null && c !== pc) marks.push({ i, label: 'réglages', color: '#9fd0ff', row: 2 }); pc = c; });
  const gl = GR && GR.length ? GR[GR.length - 1] : null, ch = AI.champion;
  const tot = champs.length, firstOwn = its.find((r) => !r.teacher), gain = ch && firstOwn ? Math.round((ch.exam.mean / Math.max(1, firstOwn.exam.mean) - 1) * 100) : null;
  pane.append(kv([[String(its.length), 'itérations'], [String(tot), 'championnes'], [ch ? kfmt(ch.exam.mean) : '–', 'niveau actuel'], [gain != null ? (gain >= 0 ? '+' : '') + gain + ' %' : '–', 'depuis le début']]));
  { const box = make('div'); pane.append(card('Courbe de progression', 'Score moyen à l\'examen (parties jamais vues) à chaque itération. Points dorés : une nouvelle championne. Pointillés : moyenne sur 5 itérations. Lignes verticales : changements de règles ou de réglages.', legend([['Moyenne de l\'examen', C.ia], ['Tendance (5 itérations)', '#ffffff', 'd'], ['Meilleure partie de l\'examen', '#a26bff'], ['Championne', '#ffc247'], ...(PL ? [['Meilleur joueur', C.jo, 'd']] : [])]), box));
    requestAnimationFrame(() => lineChart(box, { xs, xName: 'Itération', h: 250, series: [{ name: 'Moyenne', color: C.ia, vals: means, glow: true, label: kfmt(means[means.length - 1]) }, { name: 'Tendance', color: 'rgba(255,255,255,.8)', vals: mov(means, 5), dash: true, dot: false }, { name: 'Meilleure', color: '#a26bff', vals: bests, label: 'meilleure' }], refs: PL ? [{ name: 'Meilleur joueur', color: C.jo, y: PL.best }] : [], marks, pts: champs.map((i) => ({ i, v: means[i], color: '#ffc247', r: 5, title: `Championne : itération ${xs[i]} · ${fmt(means[i])} pts` })) })); }
  // Big Bang
  { const v = its.map((r) => r.exam.bigbangs || 0), mx = Math.max(1, ...v), bars = make('div', 'lx-bars'); v.forEach((n, i) => { const d = make('div', n ? '' : 'z'); if (n) d.style.height = (n / mx) * 100 + '%'; d.title = `Itération ${xs[i]} : ${n} Big Bang`; bars.append(d); });
    pane.append(card('Big Bang à l\'examen', `Nombre de Big Bang (deux galaxies fusionnées) pendant les parties d'examen de chaque itération. Total : ${v.reduce((a, b) => a + b, 0)}.`, bars)); }
  // survie
  { const box = make('div'); pane.append(card('Survie', 'Nombre moyen de lâchers tenus à l\'examen, et secteur atteint.', legend([['Lâchers', C.ia], ['Secteur ×100', C.rb]]), box));
    requestAnimationFrame(() => lineChart(box, { xs, xName: 'Itération', h: 170, yFmt: fmt, series: [{ name: 'Lâchers', color: C.ia, vals: its.map((r) => r.exam.drops), glow: true, label: 'lâchers' }, { name: 'Secteur ×100', color: C.rb, vals: its.map((r) => r.exam.sector * 100), label: 'secteur' }] })); }
  // intuition
  const own = its.filter((r) => !r.teacher);
  if (own.some((r) => r.maeBefore != null)) { const box = make('div');
    pane.append(card('Intuition', 'Erreur moyenne quand elle prévoit les points à venir, sur des parties qu\'elle n\'a jamais vues (plus c\'est bas, mieux elle « comprend » la cuve), comparée à une prévision naïve (toujours la moyenne).', legend([['IA', C.ia], ['Prévision naïve', C.rb]]), box));
    requestAnimationFrame(() => lineChart(box, { xs: own.map((r) => r.iter), xName: 'Itération', h: 170, yFmt: (v) => kfmt(v * 1000), series: [{ name: 'IA', color: C.ia, vals: own.map((r) => r.maeBefore), glow: true, label: 'IA' }, { name: 'Prévision naïve', color: C.rb, vals: own.map((r) => r.baseMae), label: 'naïve' }] })); }
  // entraînement : parties jouées par itération
  { const box = make('div'); pane.append(card('Entraînement', 'Parties d\'auto-apprentissage jouées par itération (8 machines) et leur score moyen.', legend([['Score moyen (entraînement)', C.ia], ['Parties ×1000', '#5dff9c']]), box));
    requestAnimationFrame(() => lineChart(box, { xs, xName: 'Itération', h: 160, series: [{ name: 'Score moyen', color: C.ia, vals: its.map((r) => r.selfMean), label: 'score' }, { name: 'Parties ×1000', color: '#5dff9c', vals: its.map((r) => r.games * 1000), label: 'parties' }] })); }
  // frise des championnes et records
  { const ev = []; let prev = null;
    for (const i of champs) { const r = its[i]; ev.push([r.at, `<b>Itération ${r.iter}</b> devient championne : ${fmt(r.exam.mean)} pts de moyenne${prev ? ` (${r.exam.mean >= prev ? '+' : ''}${Math.round((r.exam.mean / prev - 1) * 100)} %)` : ''}, meilleure partie ${fmt(r.exam.best)}${r.exam.bigbangs ? `, ${r.exam.bigbangs} Big Bang` : ''}.`]); prev = r.exam.mean; }
    if (AI.strategyFrom != null) { const r = its.find((x) => x.iter === AI.strategyFrom); if (r) ev.push([r.at, `<b>Stratégie des pros</b> : pilier au bord, ne jamais enterrer, exotique en réserve pour le Big Bang. Nouveau tournoi (examen sur 16 parties).`]); }
    if (REC && REC.score) ev.push([REC.at, `<b>Partie record finie</b> : ${fmt(REC.score)} pts, secteur ${REC.sector}, ${fmt(REC.drops)} lâchers${REC.bigbangs ? `, ${REC.bigbangs} Big Bang` : ''}.`]);
    if (REC && REC.best) ev.push([null, `Record absolu gardé : ${fmt(REC.best.score)} pts (itération ${REC.best.iter}).`]);
    ev.sort((a, b) => (b[0] ? new Date(b[0]) : 0) - (a[0] ? new Date(a[0]) : 0));
    pane.append(card('Frise', 'Les grandes étapes, de la plus récente à la plus ancienne.', make('ul', 'lx-tl', ev.map(([at, t]) => `<li>${t}${at ? ` <small>· ${new Date(at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>` : ''}</li>`).join('')))); }
  // tableau complet
  { const tg = make('button', 'lb-tg', 'Voir toutes les itérations'), wrap = make('div'); wrap.hidden = true; tg.addEventListener('click', () => { wrap.hidden = !wrap.hidden; tg.textContent = wrap.hidden ? 'Voir toutes les itérations' : 'Masquer'; });
    wrap.innerHTML = `<table class="lb-tbl"><tr><th>It.</th><th>Examen</th><th>Meilleure</th><th>Lâchers</th><th>Perdues</th><th>💥</th><th>Erreur</th></tr>${its.slice().reverse().map((r) => `<tr><td>${r.iter}${r.note === 'nouvelle championne' ? ' ★' : r.note ? ' ↺' : ''}</td><td>${fmt(r.exam.mean)}</td><td>${kfmt(r.exam.best)}</td><td>${fmt(r.exam.drops)}</td><td>${r.exam.lost}/${r.exam.n}</td><td>${r.exam.bigbangs || 0}</td><td>${r.maeBefore != null ? kfmt(r.maeBefore * 1000) : '–'}</td></tr>`).join('')}</table><p class="lb-note">★ nouvelle championne · ↺ retour à la championne après une régression.</p>`;
    pane.append(card('Détail', '', tg, wrap)); }
}

// ================= Poste de contrôle =================
export async function getCtrl() { const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ai_control_get`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' }, body: '{}' }); if (!r.ok) throw new Error('lecture impossible'); return r.json(); }
export async function control(pane, AI, api) {
  const msg = make('p', 'lb-note', 'Lecture des réglages…'); pane.append(msg);
  let cur; try { cur = await getCtrl(); } catch (e) { msg.textContent = 'Réglages illisibles (réseau ?).'; return; }
  msg.remove(); const v = { ...(cur && cur.value || {}) }, last = AI && AI.iters && AI.iters[AI.iters.length - 1];
  // marche / pause
  const pw = make('div', 'lx-pw'), sw = make('button', 'lx-sw'), lab = make('b'), paint = () => { sw.classList.toggle('on', !v.pause); lab.innerHTML = v.pause ? 'Entraînement en pause<small>Les machines ne lancent plus d\'itération. À la reprise, la chaîne repart au lancement horaire suivant (vers la 41ᵉ minute de l\'heure).</small>' : 'Entraînement en marche<small>8 machines jouent, puis l\'IA apprend, en continu. La pause prend effet à la fin de l\'itération en cours.</small>'; };
  pw.append(lab, sw); paint();
  sw.addEventListener('click', async () => { v.pause = !v.pause; paint(); if (!(await save(v.pause ? 'Pause demandée' : 'Reprise demandée'))) { v.pause = !v.pause; paint(); } });
  pane.append(card('Marche / pause', '', pw));
  // réglages
  const rows = make('div'), slider = (key, name, help, min, max, step, def, show, get = (o) => o[key], set = (o, x) => { o[key] = x; }) => {
    const r = make('div', 'lx-sl'), out = make('output'), inp = make('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; const val = get(v); inp.value = val != null ? val : def;
    const upd = () => { out.textContent = show(+inp.value); r.style.opacity = get(v) == null && +inp.value === def ? 0.75 : 1; }; inp.addEventListener('input', () => { set(v, +inp.value); upd(); }); upd();
    r.append(make('span', '', name), out, inp, make('small', '', help)); rows.append(r); return inp; };
  slider('eps', 'Exploration', 'Part des coups où elle essaie autre chose que son premier choix pendant l\'entraînement (pas à l\'examen). Plus haut : elle découvre plus, mais ses parties sont moins bonnes.', 0, 0.3, 0.01, 0.08, (x) => Math.round(x * 100) + ' %');
  slider('minutes', 'Durée d\'une itération', 'Temps de jeu de chaque machine avant l\'apprentissage. Plus long : plus de parties par itération, mais moins d\'itérations par heure.', 5, 30, 1, 25, (x) => x + ' min');
  slider('depth', 'Profondeur de réflexion', '1 = elle regarde seulement le coup actuel ; 2 = elle anticipe aussi le coup suivant (plus forte, 3 à 4 × plus lente).', 1, 2, 1, 2, (x) => x + ' coup' + (x > 1 ? 's' : ''));
  rows.append(make('p', 'lb-note', '<b>Stratégie des pros</b> : les bonus et pénalités ajoutés à son intuition (valeurs d\'origine entre parenthèses).'));
  for (const k in PRO0) slider(k, PRO_TXT[k][0] + ` (${String(PRO0[k]).replace('.', ',')})`, PRO_TXT[k][1], 0, Math.max(10, PRO0[k] * 3), 0.1, PRO0[k], (x) => x.toFixed(1).replace('.', ','), (o) => (o.pro || {})[k], (o, x) => { o.pro = { ...(o.pro || {}), [k]: x }; });
  const note = make('input', 'lx-in'); note.style.width = '100%'; note.placeholder = 'Note (ex. « essai : plus d\'exploration »)'; note.maxLength = 120; note.value = v.note || ''; note.addEventListener('input', () => { v.note = note.value; });
  const go = make('button', 'lb-go', 'Enregistrer les réglages'), reset = make('button', 'lb-tg', 'Revenir aux valeurs d\'origine');
  async function save(ok) { try { await api.call('admin_ai_set', { p_value: clean(v) }); api.toast(ok || 'Réglages enregistrés : appliqués à la prochaine itération'); return true; } catch (e) { api.toast('Refusé : ' + e.message); return false; } }
  go.addEventListener('click', () => save());
  reset.addEventListener('click', async () => { for (const k of Object.keys(v)) if (k !== 'pause') delete v[k]; if (await save('Valeurs d\'origine rétablies')) { pane.textContent = ''; control(pane, AI, api); } });
  pane.append(card('Réglages de l\'entraînement', `Pris en compte au début de l'itération suivante. Dernière modification : ${ago(cur && cur.at)}.`, rows, make('div', 'lx-row', ''), note, go, reset));
  // ce qu'a utilisé la dernière itération
  if (last) { const u = last.ctrl || {}; pane.append(card('Dernière itération', '', make('p', 'lx-mono', `itération <b>${last.iter}</b> · ${ago(last.at)} · ${last.minutes || 25} min · exploration <b>${Math.round((u.eps != null ? u.eps : 0.08) * 100)} %</b> · profondeur <b>${u.depth || 2}</b>${u.pro ? ' · stratégie modifiée : ' + Object.entries(u.pro).map(([k, x]) => `${k} ${x}`).join(', ') : ' · stratégie d\'origine'}`))); }
  // outils
  const tools = make('div', 'lx-row'), link = (t, href, dl) => { const a = make('a', 'lx-chip', t); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none'; if (dl) a.download = dl; tools.append(a); };
  link('⚙ Machines sur GitHub', 'https://github.com/zeynzer/critical/actions/workflows/lab-ai.yml'); link('🏁 Finisseur de record', 'https://github.com/zeynzer/critical/actions/workflows/lab-finish.yml');
  link('⬇ Données (ai.json)', 'lab/ai.json', 'critical-ai.json'); link('⬇ Championne', 'lab/ai/champion.json', 'critical-championne.json'); link('⬇ Partie record', 'lab/ai-record.json', 'critical-record.json');
  pane.append(card('Outils', 'Suivre les machines, télécharger les données.', tools));
}
function clean(v) { const o = {}; if (v.pause) o.pause = true; if (v.eps != null && Math.abs(v.eps - 0.08) > 1e-9) o.eps = +v.eps.toFixed(2); if (v.minutes != null && v.minutes !== 25) o.minutes = v.minutes; if (v.depth != null && v.depth !== 2) o.depth = v.depth;
  if (v.pro) { const p = {}; for (const k in v.pro) if (Math.abs(v.pro[k] - PRO0[k]) > 1e-9) p[k] = +(+v.pro[k]).toFixed(1); if (Object.keys(p).length) o.pro = p; } if (v.note) o.note = v.note; return o; }

// ================= Dessin d'une cuve (IA en direct, tête de l'IA) =================
function sprites(api) { const S = {}; return (t) => { if (S[t]) return S[t]; const c = document.createElement('canvas'); try { api.paint(c, t >= 12 ? '12:2' : String(t), 96, false, true); } catch (e) { const x = c.getContext('2d'); c.width = c.height = 96; x.fillStyle = `hsl(${t * 30},70%,60%)`; x.beginPath(); x.arc(48, 48, 34, 0, 7); x.fill(); } return (S[t] = c); }; }
function drawCuve(cv, s, spr, over) {
  const ht = s.ht || F.HT, full = cv.parentNode ? cv.parentNode.clientWidth : 300, w = Math.max(160, Math.min(full || 300, Math.round((380 * F.W) / ht))), hpx = Math.round((w * ht) / F.W), d = Math.min(2, window.devicePixelRatio || 1);
  if (cv.style.width !== w + 'px') { cv.style.width = w + 'px'; cv.style.margin = '0 auto'; }
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(hpx * d)) { cv.width = Math.round(w * d); cv.height = Math.round(hpx * d); cv.style.height = hpx + 'px'; }
  const x = cv.getContext('2d'), k = (w / F.W) * d; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  const g = x.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#070a18'); g.addColorStop(1, '#02030a'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
  if (over && over.under) over.under(x, k);
  x.strokeStyle = 'rgba(255,90,110,.55)'; x.setLineDash([6 * d, 5 * d]); x.lineWidth = d; x.beginPath(); x.moveTo(0, F.LINE * k); x.lineTo(cv.width, F.LINE * k); x.stroke(); x.setLineDash([]);
  const b = s.b; for (let i = 0; i < b.length; i += 5) { const bx = b[i] * k, by = b[i + 1] * k, r = b[i + 2] * k, t = b[i + 3], kind = b[i + 4];
    if (kind === 0) { const sz = r * 2.78; x.drawImage(spr(t), bx - sz / 2, by - sz / 2, sz, sz); }
    else { const gr = x.createRadialGradient(bx, by, r * 0.1, bx, by, r); if (kind === 1) { gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, '#c58bff'); gr.addColorStop(1, 'rgba(90,40,200,.2)'); } else { gr.addColorStop(0, '#ffe2a0'); gr.addColorStop(0.5, '#ff6a3d'); gr.addColorStop(1, 'rgba(120,20,0,.3)'); } x.fillStyle = gr; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); } }
  if (over && over.top) over.top(x, k);
}
const qcol = (t) => { t = Math.max(0, Math.min(1, t)); return `hsl(${200 - t * 160},90%,${30 + t * 35}%)`; };
function strip(el, th) { el.textContent = ''; const vals = th.slice(3), ok = vals.filter((v) => v != null), lo = Math.min(...ok), hi = Math.max(...ok), pick = Math.max(0, Math.min(9, Math.floor(th[1] / 100)));
  vals.forEach((v, i) => { const c = make('i', i === pick ? 'pick' : ''); c.style.background = v == null ? '#181a24' : qcol(hi > lo ? (v - lo) / (hi - lo) : 1); c.title = v == null ? 'non essayé' : `valeur prévue ${fmt(v * 100)} pts`; el.append(c); }); }

// ================= IA en direct =================
export function liveView(pane, api) {
  const spr = sprites(api), info = make('p', 'lb-note', 'La championne joue une nouvelle partie devant toi, avec sa vraie réflexion (deux coups d\'avance). Rien n\'est enregistré dans le classement.');
  const seed = make('input', 'lx-in'); seed.inputMode = 'numeric'; seed.value = String((Math.random() * 1e6) | 0);
  const dice = make('button', 'lx-chip', '🎲'), go = make('button', 'lb-go', '▶ Lancer la partie'), sp = make('div', 'lx-row'), dp = make('div', 'lx-row');
  let speed = 1, depth = 2, w = null, run = false, last = null, hist = [], end = null;
  for (const v of [1, 2, 4, 8]) { const b = make('button', 'lx-chip' + (v === 1 ? ' on' : ''), '×' + v); b.addEventListener('click', () => { speed = v; sp.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (w) w.postMessage({ cmd: 'speed', v }); }); sp.append(b); }
  for (const v of [1, 2]) { const b = make('button', 'lx-chip' + (v === 2 ? ' on' : ''), v === 1 ? 'Réflexe (1 coup)' : 'Réfléchie (2 coups)'); b.addEventListener('click', () => { depth = v; dp.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (w) w.postMessage({ cmd: 'depth', v }); }); dp.append(b); }
  dice.addEventListener('click', () => { seed.value = String((Math.random() * 1e6) | 0); });
  const cv = make('canvas', 'lx-cv'), st = make('div', 'lx-strip'), stats = kv([['0', 'points'], ['0', 'lâchers'], ['1', 'secteur'], ['0', 'Big Bang']]), think = make('p', 'lx-mono', '—'), val = make('canvas', 'lx-cv'); val.style.height = '90px';
  const left = make('div'); left.append(st, cv); const right = make('div'); right.style.cssText = 'display:flex;flex-direction:column;gap:8px'; right.append(stats, think, make('p', 'lb-note', 'Ce qu\'elle prévoit de gagner encore (violet) et son score réel (bleu) :'), val);
  const two = make('div', 'lx-two'); two.append(left, right);
  const ctl = make('div'); ctl.style.cssText = 'display:flex;flex-direction:column;gap:8px'; const r1 = make('div', 'lx-row'); r1.append(make('span', 'lx-mono', 'graine'), seed, dice); ctl.append(r1, sp, dp, go);
  pane.append(card('IA en direct', '', info, ctl), card('Partie', '', two));
  const setKV = (vals) => stats.querySelectorAll('b').forEach((b, i) => { b.textContent = vals[i]; });
  const drawVal = () => { const d = Math.min(2, window.devicePixelRatio || 1), W = val.clientWidth || 300, H = 90; val.width = W * d; val.height = H * d; const x = val.getContext('2d'); x.scale(d, d); x.clearRect(0, 0, W, H); if (hist.length < 2) return;
    const mx = Math.max(1, ...hist.map((h) => Math.max(h.s, h.v || 0))), X = (i) => (i / (hist.length - 1)) * (W - 4) + 2, Y = (v) => H - 4 - (v / mx) * (H - 10);
    for (const [key, col] of [['s', '#338ced'], ['v', '#a26bff']]) { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); hist.forEach((h, i) => { const v = h[key]; if (v == null) return; if (i) x.lineTo(X(i), Y(v)); else x.moveTo(X(i), Y(v)); }); x.stroke(); } };
  const stop = () => { run = false; go.textContent = '▶ Lancer la partie'; if (w) { w.terminate(); w = null; } };
  go.addEventListener('click', () => {
    if (run) { stop(); return; }
    run = true; hist = []; end = null; go.textContent = '■ Arrêter'; think.textContent = 'Chargement de la championne…';
    w = new Worker(new URL('./labw.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { const m = e.data;
      if (m.type === 'ready') { think.textContent = 'Championne prête : elle réfléchit…'; w.postMessage({ cmd: 'live', seed: +seed.value >>> 0, depth, speed }); }
      else if (m.type === 'frame') { last = m; if (!pending) { pending = true; requestAnimationFrame(paintF); } }
      else if (m.type === 'think') { strip(st, m.th); think.innerHTML = `${m.bigbang ? '💥 <b>BIG BANG</b> : exotique sur la galaxie ! ' : ''}choix : colonne <b>${Math.min(10, Math.floor(m.x) + 1)}</b>${m.hold ? ' <b>avec la réserve</b>' : ''} · réflexion <b>${m.ms} ms</b>${m.v != null ? ` · elle prévoit encore <b>${kfmt(m.v)}</b> pts` : ''}`; if (last) hist.push({ s: last.score, v: m.v != null ? last.score + m.v : null }); if (hist.length % 5 === 0) drawVal(); }
      else if (m.type === 'over') { end = m; run = false; go.textContent = '▶ Nouvelle partie'; drawVal(); think.innerHTML = `Partie finie : <b>${fmt(m.score)}</b> pts, secteur ${m.sector}, ${m.drops} lâchers.`;
        if (api.replay) { const b = make('button', 'lb-tg', '↺ Revoir cette partie'); b.addEventListener('click', () => api.replay({ name: 'IA · en direct', seed: m.seed, log: m.log, steps: m.steps, score: m.score, sector: m.sector })); think.append(' ', b); } w.terminate(); w = null; }
      else if (m.type === 'error') { think.textContent = 'Erreur : ' + m.msg; stop(); } };
    w.postMessage({ cmd: 'init', url: new URL('../lab/ai/champion.json', import.meta.url).href });
  });
  let pending = false; const paintF = () => { pending = false; if (!last || !cv.isConnected) return; drawCuve(cv, last, spr, { top: (x, k) => { if (last.hold) { x.globalAlpha = 0.9; x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `700 ${11 * (k / ((cv.clientWidth || 300) / F.W))}px system-ui`; x.fillText('réserve : ' + (last.hold.k === 'c' ? 'rang ' + last.hold.tier : last.hold.k === 'j' ? 'exotique' : last.hold.k), 6, cv.height - 8); x.globalAlpha = 1; } } }); setKV([kfmt(last.score), fmt(last.drops), String(last.sector), String(last.bb)]); };
  const obs = new MutationObserver(() => { if (!pane.isConnected) { stop(); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true });
  return { stop };
}

// ================= Dans la tête de l'IA =================
export function brainView(pane, api, { REC, AI }) {
  const games = []; if (REC && REC.log) games.push(['record', `Partie record · ${kfmt(REC.score)}`, REC]); if (REC && REC.best && REC.best.log) games.push(['best', `Record absolu · ${kfmt(REC.best.score)}`, REC.best]);
  const ch = AI && AI.champion && AI.champion.replay; if (ch && ch.log) games.push(['champ', `Meilleure de l'examen · ${kfmt(ch.score)}`, ch]);
  if (!games.length) { pane.append(card('Dans la tête de l\'IA', 'Aucune partie de la championne publiée pour l\'instant.')); return; }
  const spr = sprites(api), intro = make('p', 'lb-note', 'Son « cerveau » est un réseau de neurones : <b>1 032 entrées</b> (la cuve découpée en 12 × 16 cases, ce qu\'elle a en main et en réserve, quelques repères) → <b>128</b> puis <b>64</b> neurones → <b>1 sortie</b> : les points qu\'elle pense encore gagner. Fais défiler sa partie : les neurones allumés brillent, les liaisons les plus fortes s\'éclairent (bleu = pousse vers le haut, rose = vers le bas).');
  const pick = make('div', 'lx-row'); let src = games[0];
  games.forEach(([id, name, g], i) => { const b = make('button', 'lx-chip' + (i ? '' : ' on'), name); b.addEventListener('click', () => { pick.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); src = games[i]; analyse(); }); pick.append(b); });
  const prog = make('p', 'lx-mono', ''), net = make('canvas', 'lx-cv'), cuve = make('canvas', 'lx-cv'), mode = make('div', 'lx-row'), out = make('div'), push = make('div', 'lx-push');
  const slider = make('input'); slider.type = 'range'; slider.min = 0; slider.max = 0; slider.value = 0; slider.style.cssText = 'width:100%;accent-color:var(--lx-a)';
  const play = make('button', 'lx-chip', '▶ Lecture'), rowS = make('div', 'lx-row'); rowS.append(play, make('span', 'lx-mono', ''));
  let ov = 'sal'; for (const [id, name] of [['sal', 'Ce qui fait monter / baisser sa note'], ['see', 'Ce qu\'elle voit'], ['imp', 'Ses cases préférées (en général)']]) { const b = make('button', 'lx-chip' + (id === ov ? ' on' : ''), name); b.addEventListener('click', () => { ov = id; mode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); draw(); }); mode.append(b); }
  const two = make('div', 'lx-two'), L = make('div'), R = make('div'); L.append(cuve); R.style.cssText = 'display:flex;flex-direction:column;gap:8px'; R.append(out, make('p', 'lb-note', 'Ce qui pèse le plus dans sa note, à cet instant :'), push); two.append(L, R);
  pane.append(card('Dans la tête de l\'IA', '', intro, pick, prog), card('Réseau de neurones', '', net, slider, rowS), card('La cuve vue par l\'IA', '', mode, two));
  let info = null, snaps = [], w = null, timer = 0;
  const cur = () => snaps[Math.min(snaps.length - 1, +slider.value)];
  function analyse() {
    if (w) w.terminate(); snaps = []; slider.max = 0; prog.textContent = 'Chargement de la championne…';
    w = new Worker(new URL('./labw.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { const m = e.data;
      if (m.type === 'ready') { info = m; prog.innerHTML = `Championne : <b>${m.sizes.join(' → ')}</b> · <b>${fmt(m.params)}</b> réglages · entraînée sur ${fmt(m.steps)} lots. Analyse de la partie…`; const g = src[2]; w.postMessage({ cmd: 'brain', seed: g.seed, log: g.log, steps: g.steps, every: g.log.length > 3000 ? 25 : 10 }); }
      else if (m.type === 'snap') { snaps.push(m); const at = +slider.value === +slider.max; slider.max = snaps.length - 1; if (snaps.length === 1 || at && !timer) { slider.value = slider.max; draw(); } prog.innerHTML = `Analyse : lâcher <b>${m.drop}</b> · ${snaps.length} instants.`; }
      else if (m.type === 'brainDone') { prog.innerHTML = `<b>${m.n}</b> instants de la partie (${fmt(m.score)} pts) : fais glisser pour voyager dans la partie.`; slider.value = 0; draw(); w.terminate(); w = null; }
      else if (m.type === 'error') prog.textContent = 'Erreur : ' + m.msg; };
    w.postMessage({ cmd: 'init', url: new URL('../lab/ai/champion.json', import.meta.url).href });
  }
  slider.addEventListener('input', () => draw());
  play.addEventListener('click', () => { if (timer) { clearInterval(timer); timer = 0; play.textContent = '▶ Lecture'; return; } play.textContent = '❚❚ Pause'; timer = setInterval(() => { if (!pane.isConnected || +slider.value >= +slider.max) { clearInterval(timer); timer = 0; play.textContent = '▶ Lecture'; return; } slider.value = +slider.value + 1; draw(); }, 450); });
  function draw() { const s = cur(); if (!s || !info) return; rowS.lastChild.innerHTML = `lâcher <b>${s.drop}</b> · ${fmt(s.score)} pts · secteur ${s.sector}`; drawNet(net, info, s); drawSeen(s); readout(s); }
  function drawSeen(s) { const { GW, GH, CH } = info, ht = s.ht || F.HT, cell = new Float32Array(GW * GH);
    for (let c = 0; c < GW * GH; c++) { let a = 0; for (let ch = 0; ch < CH; ch++) { const i = c * CH + ch; a += ov === 'sal' ? s.sal[i] : ov === 'imp' ? info.imp[i] : (ch === 1 ? s.x[i] : 0); } cell[c] = a; }
    const mx = Math.max(1e-9, ...Array.from(cell, Math.abs));
    const paintCells = (x, k) => { const cw = (F.W / GW) * k, chh = (ht / GH) * k; for (let c = 0; c < GW * GH; c++) { const v = cell[c] / mx; if (Math.abs(v) < 0.03) continue; x.fillStyle = v > 0 ? `rgba(77,200,255,${(Math.abs(v) * 0.75).toFixed(3)})` : `rgba(255,77,141,${(Math.abs(v) * 0.75).toFixed(3)})`; if (ov === 'see') x.fillStyle = `rgba(255,255,255,${(v * 0.5).toFixed(3)})`; if (ov === 'imp') x.fillStyle = `rgba(255,194,71,${(v * 0.7).toFixed(3)})`; x.fillRect((c % GW) * cw + 0.5, Math.floor(c / GW) * chh + 0.5, cw - 1, chh - 1); } };
    drawCuve(cuve, s, spr, ov === 'see' ? { top: paintCells } : { top: (x, k) => { x.globalAlpha = 0.85; paintCells(x, k); x.globalAlpha = 1; } }); }
  function readout(s) { out.innerHTML = `<div class="lx-big">${s.out >= 0 ? '+' : ''}${kfmt(s.out)}</div><p class="lb-note">points qu'elle pense encore gagner (avec une partie finie, c'est ${fmt(snaps[snaps.length - 1].score - s.score)} en réalité). ${s.h1.filter((v) => v > 0).length}/128 et ${s.h2.filter((v) => v > 0).length}/64 neurones allumés. En main : ${s.cur ? (s.cur.k === 'c' ? 'rang ' + s.cur.tier : s.cur.k === 'j' ? 'exotique' : s.cur.k) : '–'} · réserve : ${s.hold ? (s.hold.k === 'c' ? 'rang ' + s.hold.tier : s.hold.k === 'j' ? 'exotique' : s.hold.k) : 'vide'}.</p>`;
    const g0 = info.GW * info.GH * info.CH, parts = []; let grid = [0, 0]; for (let i = 0; i < g0; i++) { if (s.sal[i] > 0) grid[0] += s.sal[i]; else grid[1] += s.sal[i]; }
    parts.push(['image de la cuve (cases qui aident)', grid[0]], ['image de la cuve (cases qui gênent)', grid[1]]); for (let i = g0; i < info.NIN; i++) if (Math.abs(s.sal[i]) > 1e-6) parts.push([inputName(i, info), s.sal[i]]);
    parts.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); const top = parts.slice(0, 7), mx = Math.max(1e-9, ...top.map((p) => Math.abs(p[1])));
    push.innerHTML = top.map(([n, v]) => `<div><span>${n}</span><span style="display:flex;align-items:center;gap:4px"><u style="width:${Math.max(4, (Math.abs(v) / mx) * 44)}px;background:${v > 0 ? '#4dc8ff' : '#ff4d8d'}"></u>${v > 0 ? '+' : '−'}${kfmt(Math.abs(v) * 20000)}</span></div>`).join(''); }
  analyse();
  const obs = new MutationObserver(() => { if (!pane.isConnected) { if (w) w.terminate(); clearInterval(timer); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true });
}
function drawNet(cv, info, s) {
  const d = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 340, H = Math.round(Math.min(440, Math.max(300, W * 0.72))); cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px';
  const x = cv.getContext('2d'); x.scale(d, d); x.fillStyle = '#03040a'; x.fillRect(0, 0, W, H);
  const css = getComputedStyle(cv), A = css.getPropertyValue('--lx-a').trim() || '#4df3ff', B2 = css.getPropertyValue('--lx-b').trim() || '#a26bff';
  const { GW, GH, CH, NIN } = info, g0 = GW * GH * CH, gw = Math.min(W * 0.24, 110), cs = gw / GW, gx = 8, gy = 22, gh = cs * GH, nG = NIN - g0, gc = 12, gs = gw / gc, sy = gy + gh + 8;
  const pin = (i) => (i < g0 ? [gx + ((Math.floor(i / CH) % GW) + 0.5) * cs, gy + (Math.floor(Math.floor(i / CH) / GW) + 0.5) * cs] : [gx + (((i - g0) % gc) + 0.5) * gs, sy + (Math.floor((i - g0) / gc) + 0.5) * gs]);
  const c1 = W * 0.46, c2 = W * 0.72, c3 = W - 34, top = 22, bot = H - 14;
  const p1 = (j) => [c1 + (j % 2 ? 9 : -9), top + ((Math.floor(j / 2) + 0.5) / 64) * (bot - top)], p2 = (j) => [c2, top + ((j + 0.5) / 64) * (bot - top)], p3 = [c3, (top + bot) / 2];
  const n1 = Math.max(1e-6, ...s.h1), n2 = Math.max(1e-6, ...s.h2), xin = s.x;
  x.font = '700 9px ui-monospace,Menlo,monospace'; x.fillStyle = 'rgba(255,255,255,.55)'; x.textAlign = 'center';
  x.fillText('ENTRÉES (1 032)', gx + gw / 2, 12); x.fillText('128', c1, 12); x.fillText('64', c2, 12); x.fillText('SORTIE', c3, 12);
  // liaisons (la force × l'activité de l'entrée : ce qui circule vraiment)
  x.globalCompositeOperation = 'lighter';
  const edges = (E, from, to, act, an, mw) => { for (const [i, j, w] of E) { const a = Math.min(1, act(i) / an), al = (Math.abs(w) / mw) * (0.06 + 0.9 * a); if (al < 0.02) continue; const [ax, ay] = from(i), [bx, by] = to(j); x.strokeStyle = w > 0 ? `rgba(77,200,255,${al.toFixed(3)})` : `rgba(255,77,141,${al.toFixed(3)})`; x.lineWidth = 0.6 + a * 1.2; x.beginPath(); x.moveTo(ax, ay); x.bezierCurveTo((ax + bx) / 2, ay, (ax + bx) / 2, by, bx, by); x.stroke(); } };
  const mw = (E) => Math.max(1e-9, ...E.map((e) => Math.abs(e[2])));
  edges(info.e01, pin, p1, (i) => xin[i], 1, mw(info.e01)); edges(info.e12, p1, p2, (i) => s.h1[i], n1, mw(info.e12)); edges(info.e23, p2, () => p3, (i) => s.h2[i], n2, mw(info.e23));
  x.globalCompositeOperation = 'source-over';
  // entrées : la cuve (rang le plus haut par case) + les repères
  for (let c = 0; c < GW * GH; c++) { const v = xin[c * CH + 1], p = xin[c * CH]; x.fillStyle = p ? `rgba(255,255,255,${(0.15 + v * 0.85).toFixed(3)})` : 'rgba(255,255,255,.04)'; x.fillRect(gx + (c % GW) * cs + 0.4, gy + Math.floor(c / GW) * cs + 0.4, cs - 0.8, cs - 0.8); }
  for (let i = 0; i < nG; i++) { const v = xin[g0 + i]; x.fillStyle = `rgba(255,255,255,${(0.05 + v * 0.9).toFixed(3)})`; x.fillRect(gx + (i % gc) * gs + 0.4, sy + Math.floor(i / gc) * gs + 0.4, gs - 0.8, gs - 0.8); }
  x.strokeStyle = 'rgba(255,255,255,.2)'; x.strokeRect(gx, gy, gw, gh);
  // neurones
  const dot = (p, a, r) => { x.fillStyle = a > 0.02 ? A : 'rgba(255,255,255,.12)'; x.globalAlpha = a > 0.02 ? 0.25 + 0.75 * a : 1; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); if (a > 0.5) { x.globalAlpha = a * 0.35; x.beginPath(); x.arc(p[0], p[1], r * 2.4, 0, 7); x.fill(); } x.globalAlpha = 1; };
  for (let j = 0; j < 128; j++) dot(p1(j), s.h1[j] / n1, 2.3); for (let j = 0; j < 64; j++) { x.fillStyle = B2; dot(p2(j), s.h2[j] / n2, 2.6); }
  const g = x.createRadialGradient(p3[0], p3[1], 2, p3[0], p3[1], 26); g.addColorStop(0, '#fff'); g.addColorStop(0.35, A); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.beginPath(); x.arc(p3[0], p3[1], 26, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.font = '800 11px ui-monospace,Menlo,monospace'; x.fillText((s.out >= 0 ? '+' : '') + kfmt(s.out), p3[0], p3[1] + 42);
  x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '600 8.5px ui-monospace,Menlo,monospace'; x.fillText('repères', gx + gw / 2, sy + Math.ceil(nG / gc) * gs + 10);
}
