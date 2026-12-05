// Atelier d'astres (administrateur, et joueurs à qui l'admin l'a ouvert) : créer ses propres astres — forme, surface en couches, lumière, verre, atmosphère,
// anneaux, effets, animation, finition — et les utiliser dans la partie (purement visuel). Rendu : js/craft.js.
// Importé à la demande (console admin, ou carte du Codex pour les joueurs autorisés) : volontairement absent de CORE (sw.js).
// api.synced() : recopie la bibliothèque sur le serveur (joueurs autorisés) ; api.others() : créations des joueurs (admin).
import * as C from './craft.js';
import { TIERS } from './fusion.js';

const DRAFT = 'critical.atelier.draft', TAU = Math.PI * 2;
let root = null, api = null, def = null, cur = null, hist = [], hi = -1, raf = 0, tab = 'forme', playing = true, bg = 'etoile', real = false, t = 0, lastT = 0, lastDraw = 0, q = 'hi', qTimer = 0, dirty = true, cost = 0, capP = 400, sky = null, unsaved = false;
const $ = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const BTN = (txt, cls, f, title) => { const b = $('button', cls, txt); b.type = 'button'; if (title) b.title = title; b.onclick = f; return b; };
const tn = (i) => (api && api.tierName ? api.tierName(i) : 'Rang ' + i);

const CSS = `
#atl{position:fixed;inset:0;z-index:85;background:radial-gradient(120% 80% at 50% 0%,#1a1440 0%,#090814 55%,#05050b 100%);color:#eef;font-family:var(--font,system-ui);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none}
#atl *{box-sizing:border-box}
#atl button{font:inherit;color:inherit;border:0;cursor:pointer}
#atl .at-top{display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 6px}
#atl .at-top h2{flex:1;margin:0;font-size:16px;font-weight:800;letter-spacing:.02em;background:linear-gradient(90deg,#9fe8ff,#d79bff,#ffb3d9);-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#atl .ib{width:36px;height:36px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)!important;font-size:16px;display:grid;place-items:center;flex:none}
#atl .ib:disabled{opacity:.3}
#atl .ib.dot{box-shadow:inset 0 0 0 2px #ffcf4a}
#atl .at-view{position:relative;flex:none;height:min(42vh,420px);margin:0 10px;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,.08);touch-action:none}
#atl .at-view canvas{position:absolute;inset:0;width:100%;height:100%}
#atl .at-chips{position:absolute;left:8px;right:8px;bottom:8px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}
#atl .at-chips button{pointer-events:auto;padding:5px 9px;border-radius:999px;background:rgba(10,10,25,.6);border:1px solid rgba(255,255,255,.14)!important;font-size:12px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#atl .at-chips button.on{background:rgba(160,120,255,.45)}
#atl .at-info{position:absolute;left:10px;top:8px;font-size:12px;opacity:.85;pointer-events:none;text-shadow:0 1px 3px #000}
#atl .at-hint{position:absolute;right:10px;top:8px;font-size:11px;opacity:.55;pointer-events:none}
#atl .at-tabs{display:flex;gap:4px;overflow-x:auto;padding:8px 10px 4px;scrollbar-width:none;flex:none}
#atl .at-tabs::-webkit-scrollbar{display:none}
#atl .at-tabs button{flex:none;padding:7px 11px;border-radius:12px;background:rgba(255,255,255,.06);font-size:13px;font-weight:600;white-space:nowrap}
#atl .at-tabs button.on{background:linear-gradient(135deg,#7b5cff,#d14fff);box-shadow:0 4px 14px rgba(160,80,255,.35)}
#atl .at-body{flex:1;overflow-y:auto;padding:4px 12px 12px;-webkit-overflow-scrolling:touch}
#atl .at-foot{display:flex;gap:6px;padding:8px 10px calc(env(safe-area-inset-bottom,0px) + 8px);border-top:1px solid rgba(255,255,255,.07);background:rgba(5,5,12,.6)}
#atl .at-foot button{flex:1;padding:11px 6px;border-radius:14px;font-weight:700;font-size:13px;background:rgba(255,255,255,.08)}
#atl .at-foot .go{background:linear-gradient(135deg,#5b8cff,#b04fff)}
#atl .h{margin:14px 0 6px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;opacity:.55}
#atl .f{display:grid;grid-template-columns:96px 1fr 44px;align-items:center;gap:8px;min-height:34px}
#atl .f label{font-size:13px;opacity:.85}
#atl .f .v{font-size:12px;text-align:right;opacity:.7;font-variant-numeric:tabular-nums;cursor:pointer}
#atl input[type=range]{width:100%;accent-color:#a77bff;height:26px}
#atl input[type=color]{width:100%;height:30px;border:0;border-radius:9px;background:none;padding:0}
#atl input[type=color]::-webkit-color-swatch-wrapper{padding:0}
#atl input[type=color]::-webkit-color-swatch{border:1px solid rgba(255,255,255,.2);border-radius:9px}
#atl select,#atl input[type=text],#atl textarea{width:100%;background:rgba(255,255,255,.07);color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:7px 9px;font:inherit;font-size:13px}
#atl select option{background:#151230}
#atl .seg{display:flex;flex-wrap:wrap;gap:4px}
#atl .seg button{padding:6px 9px;border-radius:10px;background:rgba(255,255,255,.07);font-size:12px}
#atl .seg button.on{background:#7b5cff}
#atl .sw{width:46px;height:26px;border-radius:13px;background:rgba(255,255,255,.15);position:relative;transition:background .2s}
#atl .sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}
#atl .sw.on{background:#7b5cff}
#atl .sw.on::after{transform:translateX(20px)}
#atl .card{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:8px 10px;margin:8px 0}
#atl .card-h{display:flex;align-items:center;gap:6px}
#atl .card-h b{flex:1;font-size:13px}
#atl .card-h button{width:30px;height:30px;border-radius:9px;background:rgba(255,255,255,.07);font-size:13px}
#atl .card.off{opacity:.5}
#atl .grad{height:22px;border-radius:8px;border:1px solid rgba(255,255,255,.15);margin:4px 0}
#atl .stop{display:grid;grid-template-columns:44px 1fr 30px;gap:6px;align-items:center;margin:3px 0}
#atl .stop button{height:28px;border-radius:8px;background:rgba(255,255,255,.07)}
#atl .row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
#atl .row button{padding:8px 11px;border-radius:11px;background:rgba(255,255,255,.08);font-size:12px;font-weight:600}
#atl .row .go{background:linear-gradient(135deg,#5b8cff,#b04fff)}
#atl .note{font-size:12px;opacity:.6;line-height:1.45;margin:6px 0}
#atl .sheet{position:absolute;inset:0;z-index:5;background:rgba(5,5,14,.96);display:flex;flex-direction:column;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#atl .sheet .at-body{padding-top:0}
#atl .lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
#atl .lib .it{position:relative;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);padding:4px 4px 6px;text-align:center;font-size:11px}
#atl .lib .it canvas{width:100%;aspect-ratio:1;display:block}
#atl .lib .it .bd{position:absolute;top:4px;left:4px;font-size:10px;background:#7b5cff;border-radius:6px;padding:1px 5px}
#atl .lib .it.sel{border-color:#a77bff;box-shadow:0 0 0 1px #a77bff}
#atl .lib .acts{display:flex;justify-content:center;gap:4px;margin-top:4px}
#atl .lib .acts button{width:26px;height:24px;border-radius:7px;background:rgba(255,255,255,.08);font-size:11px}
`;

// ---------- schéma des réglages ----------
const KS = C.KINDS, FS = C.FORMS;
const TABS = [['forme', 'Forme'], ['surface', 'Surface'], ['lumiere', 'Lumière'], ['verre', 'Verre'], ['atmo', 'Atmosphère'], ['anneaux', 'Anneaux'], ['effets', 'Effets'], ['anim', 'Animation'], ['fini', 'Finition'], ['fiche', 'Fiche']];
const SPEC = {
  forme: [['h', 'Silhouette'], ['shape.form', 'Forme', 'seg', FS], ['shape.amp', 'Intensité', 'r', 0, 0.5, 0.01], ['shape.k', 'Branches', 'r', 2, 12, 1], ['shape.rot', 'Orientation', 'r', 0, 360, 1], ['shape.seed', 'Variante', 'r', 0, 99, 1], ['shape.squash', 'Aplatissement', 'r', 0.6, 1.5, 0.01],
    ['h', 'Taille et axe'], ['shape.size', 'Taille visuelle', 'r', 0.6, 1.3, 0.01], ['shape.incl', 'Inclinaison', 'r', -80, 80, 1], ['shape.roll', 'Axe (roulis)', 'r', -90, 90, 1],
    ['h', 'Style'], ['shape.facets', 'Facettes', 'r', 0, 16, 1], ['shape.toon', 'Dessin animé', 'r', 0, 6, 1], ['shape.pixel', 'Pixel', 'r', 0, 64, 2]],
  lumiere: [['h', 'Source'], ['light.az', 'Direction', 'r', 0, 360, 1], ['light.el', 'Hauteur', 'r', -30, 89, 1], ['light.int', 'Intensité', 'r', 0, 3, 0.01], ['light.col', 'Couleur', 'c'], ['light.term', 'Terminateur doux', 'r', 0, 1, 0.01],
    ['h', 'Ambiance'], ['light.amb', 'Ambiante', 'r', 0, 1.5, 0.01], ['light.ambCol', 'Couleur ambiante', 'c'], ['light.night', 'Face nuit (lumières)', 'r', 0, 1, 0.01],
    ['h', 'Reflets'], ['light.spec', 'Brillance', 'r', 0, 2, 0.01], ['light.shin', 'Netteté', 'r', 2, 200, 1], ['light.specCol', 'Couleur reflet', 'c'],
    ['h', 'Contour lumineux'], ['light.rim', 'Intensité', 'r', 0, 2, 0.01], ['light.rimPow', 'Finesse', 'r', 0.5, 8, 0.1], ['light.rimCol', 'Couleur', 'c']],
  verre: [['glass.on', 'Astre en verre', 'b'], ['h', 'Matière'], ['glass.alpha', 'Opacité', 'r', 0, 1, 0.01], ['glass.ior', 'Réfraction (indice)', 'r', 1.02, 2.4, 0.01], ['glass.refr', 'Vue de l\'intérieur', 'r', 0, 1, 0.01], ['glass.frost', 'Givré', 'r', 0, 1, 0.01], ['glass.tint', 'Teinte', 'c'], ['glass.fres', 'Bord (Fresnel)', 'r', 0, 1.5, 0.01],
    ['h', 'Lumière dans le verre'], ['glass.caustic', 'Caustique', 'r', 0, 2, 0.01], ['glass.streak', 'Trait de reflet', 'r', 0, 1.5, 0.01], ['glass.core', 'Cœur lumineux', 'r', 0, 1.5, 0.01], ['glass.coreCol', 'Couleur du cœur', 'c']],
  atmo: [['h', 'Atmosphère'], ['atmo.glow', 'Épaisseur', 'r', 0, 1.2, 0.01], ['atmo.glowCol', 'Couleur', 'c'],
    ['h', 'Halo'], ['atmo.halo', 'Intensité', 'r', 0, 1.2, 0.01], ['atmo.haloSize', 'Étendue', 'r', 0.1, 1.5, 0.01], ['atmo.haloCol', 'Couleur', 'c'],
    ['h', 'Couronne (flammes solaires)'], ['atmo.corona', 'Intensité', 'r', 0, 1.5, 0.01], ['atmo.coronaCol', 'Couleur', 'c'],
    ['h', 'Rayons'], ['atmo.rays', 'Intensité', 'r', 0, 1.5, 0.01], ['atmo.raysN', 'Nombre', 'r', 1, 24, 1], ['atmo.rayLen', 'Longueur', 'r', 0.2, 1.8, 0.01], ['atmo.rayCol', 'Couleur', 'c'],
    ['h', 'Éclat (croix de lumière)'], ['atmo.spikes', 'Intensité', 'r', 0, 1.2, 0.01], ['atmo.spikeCol', 'Couleur', 'c']],
  effets: [['h', 'Étincelles'], ['fx.sparkle', 'Quantité', 'r', 0, 1.5, 0.01], ['fx.sparkCol', 'Couleur', 'c'],
    ['h', 'Aurores polaires'], ['fx.aurora', 'Intensité', 'r', 0, 1.2, 0.01], ['fx.auroraCol', 'Couleur', 'c'],
    ['h', 'Flammes'], ['fx.flames', 'Intensité', 'r', 0, 1.2, 0.01], ['fx.flameCol', 'Couleur', 'c'],
    ['h', 'Orage (éclairs)'], ['fx.storm', 'Fréquence', 'r', 0, 1, 0.01], ['fx.stormCol', 'Couleur', 'c'],
    ['h', 'Ondes de choc'], ['fx.waves', 'Intensité', 'r', 0, 1.2, 0.01], ['fx.waveCol', 'Couleur', 'c'],
    ['h', 'Lunes'], ['fx.moons', 'Nombre', 'r', 0, 4, 1], ['fx.moonSize', 'Taille', 'r', 0.06, 0.35, 0.01], ['fx.moonCol', 'Couleur', 'c'],
    ['h', 'Poussière en orbite'], ['fx.dust', 'Quantité', 'r', 0, 1.5, 0.01], ['fx.dustCol', 'Couleur', 'c'],
    ['h', 'Glitch'], ['fx.glitch', 'Intensité', 'r', 0, 1, 0.01]],
  anim: [['h', 'Mouvement'], ['anim.spin', 'Rotation (°/s)', 'r', -120, 120, 1], ['anim.twirl', 'Tourne la forme', 'r', -120, 120, 1], ['anim.wobble', 'Ondulation', 'r', 0, 1.5, 0.01], ['anim.pulse', 'Pulsation', 'r', 0, 1.5, 0.01],
    ['h', 'Lumière'], ['anim.flicker', 'Scintillement', 'r', 0, 1, 0.01], ['anim.hue', 'Cycle de couleurs', 'r', 0, 2, 0.01], ['anim.speed', 'Vitesse générale', 'r', 0, 3, 0.01],
    ['n', 'Les couches de surface peuvent aussi dériver (nuages qui passent) : onglet Surface, réglage « Dérive ».']],
  fini: [['h', 'Couleurs'], ['post.hue', 'Teinte', 'r', -180, 180, 1], ['post.sat', 'Saturation', 'r', 0, 2, 0.01], ['post.contrast', 'Contraste', 'r', 0.3, 2.5, 0.01], ['post.bright', 'Luminosité', 'r', 0.2, 2.5, 0.01],
    ['h', 'Lueur (bloom)'], ['post.bloom', 'Intensité', 'r', 0, 1.5, 0.01], ['post.bloomCol', 'Couleur', 'c'],
    ['h', 'Contour'], ['post.outline', 'Épaisseur', 'r', 0, 3, 0.05], ['post.outlineCol', 'Couleur', 'c']],
};
const LSPEC = [['kind', 'Motif', 'sel', KS], ['c', 'Couleurs', 'g'], ['scale', 'Échelle', 'r', 0.3, 10, 0.05], ['oct', 'Détails', 'r', 1, 7, 1], ['warp', 'Distorsion', 'r', 0, 2, 0.01], ['contrast', 'Contraste', 'r', 0.2, 4, 0.01],
  ['cover', 'Couverture', 'r', 0, 1, 0.01], ['soft', 'Bord doux', 'r', 0, 0.5, 0.01], ['mode', 'Fusion', 'seg', C.MODES], ['op', 'Opacité', 'r', 0, 1, 0.01],
  ['emit', 'Émission (brille)', 'r', 0, 3, 0.01], ['bump', 'Relief', 'r', 0, 3, 0.01], ['spec', 'Brillance', 'r', -1, 2, 0.01], ['drift', 'Dérive (°/s)', 'r', -60, 60, 1], ['seed', 'Graine', 'r', 0, 9999, 1]];
const RSPEC = [['style', 'Style', 'seg', C.RSTYLE], ['c', 'Couleurs', 'g'], ['r0', 'Bord intérieur', 'r', 1.02, 2.4, 0.01], ['r1', 'Bord extérieur', 'r', 1.05, 2.55, 0.01], ['open', 'Ouverture', 'r', 2, 85, 1], ['rot', 'Inclinaison', 'r', -90, 90, 1],
  ['bands', 'Bandes', 'r', 0, 1, 0.01], ['op', 'Opacité', 'r', 0, 1, 0.01], ['spin', 'Rotation (°/s)', 'r', -180, 180, 1], ['lens', 'Lentille (trou noir)', 'b'], ['seed', 'Graine', 'r', 0, 9999, 1]];

const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; };
const fmt = (v, st) => (st >= 1 ? String(Math.round(v)) : (+v).toFixed(st >= 0.1 ? 1 : 2));

// ---------- état et historique ----------
function touch(surface) { dirty = true; unsaved = true; if (surface) { q = 'lo'; clearTimeout(qTimer); qTimer = setTimeout(() => { q = 'hi'; dirty = true; }, 350); } try { localStorage.setItem(DRAFT, JSON.stringify({ def, cur })); } catch (e) { /* ignore */ } markSave(); }
function commit() { const s = JSON.stringify(def); if (hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 80) hist.shift(); hi = hist.length - 1; undoBtns(); }
function undo(k) { const j = hi + k; if (j < 0 || j >= hist.length) return; hi = j; def = C.norm(JSON.parse(hist[hi])); touch(true); undoBtns(); renderTab(); }
function load(d, id = null) { def = C.norm(C.clone(d)); cur = id; hist = []; hi = -1; commit(); unsaved = false; q = 'hi'; dirty = true; renderTab(); markSave(); info(); }
let ub = null, rb = null, sb = null, infoEl = null;
function undoBtns() { if (ub) { ub.disabled = hi <= 0; rb.disabled = hi >= hist.length - 1; } }
function markSave() { if (sb) sb.classList.toggle('dot', unsaved); }
function info() { if (!infoEl) return; const S = C.state(), eq = Object.entries(S.eq).find(([, id]) => id === cur); infoEl.textContent = def.name + ' · ' + tn(def.tier) + ' · ' + '★'.repeat(def.rar) + '☆'.repeat(4 - def.rar) + (eq ? ' · en jeu' : ''); footer(); }

// ---------- contrôles ----------
function field(box, obj, sp, dflt, onCh) {
  const [k, label, type, a, b, st] = sp;
  if (k === 'h') { box.append($('div', 'h', label)); return; }
  if (k === 'n') { box.append($('div', 'note', label)); return; }
  const row = $('div', 'f'), lab = $('label', '', label); row.append(lab);
  const surface = !!onCh.surface, ch = (v, fin) => { set(obj, k, v); touch(surface); if (onCh.f) onCh.f(); if (fin) commit(); };
  if (type === 'r') {
    const inp = $('input'); inp.type = 'range'; inp.min = a; inp.max = b; inp.step = st; inp.value = get(obj, k); const v = $('span', 'v', fmt(get(obj, k), st));
    inp.oninput = () => { const x = +inp.value; v.textContent = fmt(x, st); ch(x, false); }; inp.onchange = () => { ch(+inp.value, true); };
    v.title = 'Valeur par défaut'; v.onclick = () => { const d = get(dflt, k); if (d == null) return; inp.value = d; v.textContent = fmt(d, st); ch(+d, true); };
    row.append(inp, v);
  } else if (type === 'c') {
    const inp = $('input'); inp.type = 'color'; inp.value = get(obj, k); inp.oninput = () => ch(inp.value, false); inp.onchange = () => ch(inp.value, true); row.append(inp, $('span'));
  } else if (type === 'b') {
    const s = $('button', 'sw' + (get(obj, k) ? ' on' : '')); s.type = 'button'; s.onclick = () => { const v = !get(obj, k); s.classList.toggle('on', v); ch(v, true); if (onCh.re) onCh.re(); }; row.append(s, $('span'));
  } else if (type === 'sel') {
    const s = $('select'); for (const [v, l] of a) { const o = $('option', '', l); o.value = v; s.append(o); } s.value = get(obj, k); s.onchange = () => { ch(s.value, true); if (onCh.re) onCh.re(); }; row.append(s, $('span'));
  } else if (type === 'seg') {
    row.style.gridTemplateColumns = '96px 1fr'; const g = $('div', 'seg');
    for (const [v, l] of a) { const bt = BTN(l, get(obj, k) === v ? 'on' : '', () => { g.querySelectorAll('button').forEach((x) => x.classList.remove('on')); bt.classList.add('on'); ch(v, true); if (onCh.re) onCh.re(); }); g.append(bt); }
    row.append(g);
  } else if (type === 'g') { row.style.display = 'block'; row.append(gradEditor(obj, k, onCh)); }
  box.append(row);
}
function gradEditor(obj, k, onCh) {
  const w = $('div'), bar = $('div', 'grad'), list = $('div');
  const css = () => { const s = obj[k].slice().sort((a, b) => a[0] - b[0]); bar.style.background = 'linear-gradient(90deg,' + s.map(([p, c]) => c + ' ' + Math.round(p * 100) + '%').join(',') + ')'; };
  const fire = (fin) => { css(); touch(!!onCh.surface); if (fin) commit(); };
  const draw = () => {
    list.innerHTML = '';
    obj[k].forEach((st, i) => {
      const r = $('div', 'stop'), c = $('input'), p = $('input'); c.type = 'color'; c.value = st[1]; p.type = 'range'; p.min = 0; p.max = 1; p.step = 0.01; p.value = st[0];
      c.oninput = () => { st[1] = c.value; fire(false); }; c.onchange = () => fire(true); p.oninput = () => { st[0] = +p.value; fire(false); }; p.onchange = () => fire(true);
      const x = BTN('✕', '', () => { if (obj[k].length <= 1) return; obj[k].splice(i, 1); draw(); fire(true); }); r.append(c, p, x); list.append(r);
    });
    css();
  };
  const acts = $('div', 'row');
  acts.append(BTN('+ couleur', '', () => { if (obj[k].length >= 6) return; const s = obj[k].slice().sort((a, b) => a[0] - b[0]), l = s[s.length - 1]; obj[k].push([l[0] < 1 ? Math.min(1, l[0] + 0.25) : 0.5, l[1]]); draw(); fire(true); }),
    BTN('⇄ inverser', '', () => { obj[k] = obj[k].map(([p, c]) => [1 - p, c]); draw(); fire(true); }),
    BTN('🎨 au hasard', '', () => { const h = Math.random() * 360, n = obj[k].length, sp = 20 + Math.random() * 140; obj[k] = obj[k].map((_, i) => [n > 1 ? i / (n - 1) : 0, C.hsl(h + sp * i / Math.max(1, n - 1), 0.5 + Math.random() * 0.45, 0.15 + 0.7 * (n > 1 ? i / (n - 1) : 0.5))]); draw(); fire(true); }));
  w.append(bar, list, acts); draw(); return w;
}

// ---------- onglets ----------
let body = null;
function renderTab() {
  if (!body || !def) return; const keep = body.scrollTop; body.innerHTML = ''; const D = C.base();
  if (SPEC[tab]) { for (const sp of SPEC[tab]) field(body, def, sp, D, { surface: tab === 'forme' && sp[0] !== 'shape.size', re: () => renderTab() }); if (tab === 'forme') body.append($('div', 'note', 'La taille visuelle ne change que le dessin : la taille réelle dans la partie (collisions, score) ne bouge jamais.')); }
  else if (tab === 'surface') surfaceTab(); else if (tab === 'anneaux') ringsTab(); else if (tab === 'fiche') ficheTab();
  body.scrollTop = keep;
}
function listTab(arr, max, mk, spec, title, dfl, kindLabel) {
  arr.forEach((it, i) => {
    const card = $('div', 'card' + (it.on ? '' : ' off')), h = $('div', 'card-h'), open = it._o !== false; let inner = null;
    h.append($('b', '', (i + 1) + '. ' + kindLabel(it)),
      BTN(it.on ? '👁' : '◌', '', () => { it.on = !it.on; touch(true); commit(); renderTab(); }, 'Afficher / masquer'),
      BTN('↑', '', () => { if (!i) return; arr.splice(i - 1, 0, arr.splice(i, 1)[0]); touch(true); commit(); renderTab(); }, 'Monter'),
      BTN('⧉', '', () => { if (arr.length >= max) return api.toast('Maximum ' + max); const c = C.clone(it); c.seed = Math.floor(Math.random() * 9999); arr.splice(i + 1, 0, c); touch(true); commit(); renderTab(); }, 'Dupliquer'),
      BTN('✕', '', () => { arr.splice(i, 1); touch(true); commit(); renderTab(); }, 'Supprimer'),
      BTN(open ? '▾' : '▸', '', () => { Object.defineProperty(it, '_o', { value: !open, enumerable: false, configurable: true, writable: true }); renderTab(); }));
    card.append(h);
    if (open) { inner = $('div'); for (const sp of spec) field(inner, it, sp, dfl(it), { surface: true, re: () => renderTab() }); if (title === 'couche') inner.append((() => { const r = $('div', 'row'); r.append(BTN('🎲 nouvelle graine', '', () => { it.seed = Math.floor(Math.random() * 9999); touch(true); commit(); renderTab(); })); return r; })()); card.append(inner); }
    body.append(card);
  });
  const add = $('div', 'row'); for (const [lab, f] of mk) add.append(BTN(lab, 'go', () => { if (arr.length >= max) return api.toast('Maximum ' + max); arr.push(f()); touch(true); commit(); renderTab(); })); body.append(add);
}
function surfaceTab() {
  body.append($('div', 'note', 'La surface est un empilement de couches (la première est le fond). Chaque couche a un motif, un dégradé de couleurs, et peut briller, faire du relief ou dériver comme des nuages.'));
  listTab(def.layers, 8, [['+ Couche', () => C.layer('fbm', ['#203060', '#90c0ff'], { cover: 0.4 })], ['+ Nuages', () => C.layer('fbm', ['#ffffff', '#ffffff'], { cover: 0.32, scale: 2.4, warp: 0.8, drift: 12, op: 0.85, oct: 6 })], ['+ Lave', () => C.layer('cracks', [[0, '#000000'], [0.6, '#ff4d00'], [1, '#ffe08a']], { cover: 0.5, soft: 0.2, emit: 1.6 })], ['+ Lumières de ville', () => C.layer('spots', ['#ffcf6a', '#fff2c0'], { cover: 0.08, scale: 9, emit: 1.6, op: 0 })]],
    LSPEC, 'couche', (l) => C.layer(l.kind), (l) => (KS.find((k) => k[0] === l.kind) || ['', l.kind])[1]);
}
function ringsTab() {
  body.append($('div', 'note', 'Jusqu\'à 3 anneaux. Ils passent derrière puis devant l\'astre. Style « Disque brûlant » + lentille = disque d\'accrétion de trou noir.'));
  listTab(def.rings, 3, [['+ Anneau', () => C.ring()], ['+ Disque brûlant', () => C.ring({ style: 'disque', r0: 1.15, r1: 2.3, open: 14, c: [[0, '#ffffff'], [0.3, '#ffd27a'], [0.7, '#ff6a1a'], [1, '#6a1080']], spin: 60, lens: true })], ['+ Poussière', () => C.ring({ style: 'poussiere', c: [[0, '#cfe6ff'], [1, '#8a9cff']] })]],
    RSPEC, 'anneau', () => C.ring(), (r) => (C.RSTYLE.find((k) => k[0] === r.style) || ['', r.style])[1]);
}
function ficheTab() {
  const nm = $('input'); nm.type = 'text'; nm.maxLength = 32; nm.value = def.name; nm.oninput = () => { def.name = nm.value; touch(false); info(); }; nm.onchange = commit;
  const ds = $('textarea'); ds.rows = 2; ds.maxLength = 200; ds.value = def.desc; ds.placeholder = 'Description, histoire, origine…'; ds.oninput = () => { def.desc = ds.value; touch(false); }; ds.onchange = commit;
  body.append($('div', 'h', 'Identité'), nm, $('div', 'h', 'Description'), ds, $('div', 'h', 'Rang qu\'il remplace dans la partie'));
  const sel = $('select'); for (let i = 0; i < 13; i++) { const o = $('option', '', (i + 1) + ' · ' + tn(i)); o.value = i; sel.append(o); } sel.value = def.tier; sel.onchange = () => { def.tier = +sel.value; touch(false); commit(); info(); dirty = true; }; body.append(sel);
  body.append($('div', 'h', 'Rareté (étiquette)')); const rs = $('div', 'seg'); for (let i = 0; i <= 4; i++) { const b = BTN(i ? '★'.repeat(i) : 'aucune', def.rar === i ? 'on' : '', () => { def.rar = i; touch(false); commit(); info(); renderTab(); }); rs.append(b); } body.append(rs);
  body.append($('div', 'note', 'Tout est visuel : l\'astre garde la taille, le poids et les points de son rang. Changer la physique casserait les scores et les rediffusions.'));
  body.append($('div', 'h', 'Partager / sauvegarder'));
  const r = $('div', 'row'), ta = $('textarea'); ta.rows = 3; ta.placeholder = 'Colle ici le code d\'un astre puis « Importer »';
  r.append(BTN('📋 Copier le code', '', () => { const s = JSON.stringify(def); ta.value = s; try { navigator.clipboard.writeText(s); api.toast('Code copié'); } catch (e) { ta.select(); } }),
    BTN('📥 Importer', '', () => { try { load(JSON.parse(ta.value)); api.toast('Astre importé'); } catch (e) { api.toast('Code invalide'); } }),
    BTN('🖼 Image PNG', '', png));
  body.append(r, ta);
}
function png() {
  const c = document.createElement('canvas'), S = 1024; c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#05050c'; x.fillRect(0, 0, S, S);
  C.draw(x, def, S / 2, S / 2, S / 2 / (C.extent(def) + 0.15), t, { max: 900, q: 'hi' });
  c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (def.name || 'astre').replace(/[^\w\- ]+/g, '') + '.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}

// ---------- bibliothèque ----------
function saveItem(silent) {
  const S = C.state(), d = C.clone(def); let it = cur && S.items.find((i) => i.id === cur);
  if (it) { it.def = d; it.at = Date.now(); } else { if (S.items.length >= 60) { api.toast('Bibliothèque pleine (60)'); return null; } cur = Date.now().toString(36) + Math.floor(Math.random() * 99); it = { id: cur, def: d, at: Date.now() }; S.items.unshift(it); }
  C.save(S); unsaved = false; markSave(); try { localStorage.setItem(DRAFT, JSON.stringify({ def, cur })); } catch (e) { /* ignore */ }
  if (Object.values(S.eq).includes(cur)) api.applied && api.applied(); if (!silent) api.toast('Enregistré dans ta bibliothèque'); info(); sync(); return cur;
}
const sync = () => { if (api && api.synced) api.synced(); };
function thumbs(list) { let i = 0; const step = () => { if (!root || i >= list.length) return; const [cv, d] = list[i++]; const x = cv.getContext('2d'), s = cv.width; x.clearRect(0, 0, s, s); try { C.draw(x, C.norm(d), s / 2, s / 2, s / 2 / (C.extent(C.norm(d)) + 0.1), 1.2, { max: 160, q: 'game' }); } catch (e) { /* ignore */ } setTimeout(step, 0); }; step(); }
function library() {
  const sh = $('div', 'sheet'), top = $('div', 'at-top'), b = $('div', 'at-body'); top.append(BTN('←', 'ib', () => sh.remove()), $('h2', '', 'Bibliothèque')); sh.append(top, b); root.append(sh);
  const fill = () => {
    b.innerHTML = ''; const S = C.state(), jobs = [];
    const nr = $('div', 'row'); nr.append(BTN('✚ Nouvel astre', 'go', () => { load(C.base()); sh.remove(); }), BTN('🎲 Au hasard', '', () => { load(C.random()); sh.remove(); })); b.append(nr);
    b.append($('div', 'h', 'Mes astres (' + S.items.length + ')'));
    if (!S.items.length) b.append($('div', 'note', 'Rien encore : crée un astre puis « Enregistrer ».'));
    const g1 = $('div', 'lib');
    for (const it of S.items) {
      const el = $('div', 'it' + (it.id === cur ? ' sel' : '')), cv = $('canvas'); cv.width = cv.height = 180; el.append(cv, $('div', '', it.def.name || 'Astre'));
      const eq = Object.entries(S.eq).find(([, id]) => id === it.id); if (eq) el.append($('span', 'bd', 'rang ' + (+eq[0] + 1)));
      const acts = $('div', 'acts');
      acts.append(BTN('⧉', '', (e) => { e.stopPropagation(); const S2 = C.state(); S2.items.unshift({ id: Date.now().toString(36) + 'c', def: C.clone(it.def), at: Date.now() }); S2.items[0].def.name = (it.def.name + ' (copie)').slice(0, 32); C.save(S2); sync(); fill(); }, 'Dupliquer'),
        BTN('🗑', '', (e) => { e.stopPropagation(); if (!confirm('Supprimer « ' + it.def.name + ' » ?')) return; const S2 = C.state(); S2.items = S2.items.filter((x) => x.id !== it.id); for (const [k, v] of Object.entries(S2.eq)) if (v === it.id) delete S2.eq[k]; C.save(S2); if (cur === it.id) cur = null; api.applied && api.applied(); sync(); fill(); }, 'Supprimer'));
      el.append(acts); el.onclick = () => { load(it.def, it.id); sh.remove(); }; g1.append(el); jobs.push([cv, it.def]);
    }
    b.append(g1); const box = api.others ? $('div') : null; if (box) b.append(box); b.append($('div', 'h', 'Modèles'));
    const g2 = $('div', 'lib');
    for (const p of C.PRESETS) { const el = $('div', 'it'), cv = $('canvas'); cv.width = cv.height = 180; el.append(cv, $('div', '', p.name)); el.onclick = () => { load(p); sh.remove(); }; g2.append(el); jobs.push([cv, p]); }
    b.append(g2);
    if (box) { box.append($('div', 'note', 'Créations des joueurs…'));
      api.others().then((rows) => { if (!root || !box.isConnected) return; box.innerHTML = ''; const by = new Map(); for (const r of Array.isArray(rows) ? rows : []) { if (!r || !r.def) continue; if (!by.has(r.name)) by.set(r.name, []); by.get(r.name).push(r); }
        if (!by.size) { box.append($('div', 'h', 'Créés par les joueurs'), $('div', 'note', 'Aucune création pour l\'instant. Donne l\'accès dans Console › Outils › Accès à l\'Atelier.')); return; }
        const more = [];
        for (const [name, list] of by) { box.append($('div', 'h', 'Créés par ' + name + ' (' + list.length + ')')); const g = $('div', 'lib');
          for (const r of list) { const el = $('div', 'it'), cv = $('canvas'); cv.width = cv.height = 180; el.append(cv, $('div', '', r.def.name || 'Astre')); el.onclick = () => { const d = C.clone(r.def); d.name = String(d.name || 'Astre').slice(0, 32); load(d); unsaved = true; markSave(); sh.remove(); api.toast('Création de ' + name + ' ouverte : « Enregistrer » pour la garder'); }; g.append(el); more.push([cv, r.def]); }
          box.append(g); }
        thumbs(more);
      }).catch(() => { if (box.isConnected) box.innerHTML = ''; }); }
    thumbs(jobs);
  };
  fill();
}

// ---------- utiliser en jeu ----------
function equip() {
  const id = saveItem(true); if (!id) return; const S = C.state(), t = def.tier;
  if (S.eq[t] === id) { delete S.eq[t]; C.save(S); api.applied && api.applied(); api.toast('Retiré du jeu (rang ' + (t + 1) + ')'); }
  else { S.eq[t] = id; C.save(S); api.equipped && api.equipped(t); api.toast('« ' + def.name + ' » remplace ' + tn(t) + ' en jeu'); }
  footer(); info();
}
let foot = null;
function footer() {
  if (!foot) return; foot.innerHTML = ''; const S = C.state(), on = cur && S.eq[def.tier] === cur;
  sb = BTN('💾 Enregistrer', '', () => saveItem()); sb.classList.toggle('dot', unsaved);
  foot.append(sb, BTN(on ? '✓ En jeu (retirer)' : '🎮 Utiliser en jeu', 'go', equip), BTN('🧪 Bac à sable', '', () => { const S2 = C.state(); const id = saveItem(true); if (!id) return; if (S2.eq[def.tier] !== id) { const S3 = C.state(); S3.eq[def.tier] = id; C.save(S3); api.equipped && api.equipped(def.tier); } close(); api.sandbox && api.sandbox(); }));
}

// ---------- aperçu ----------
let cv = null, cx = null, view = null;
function starfield(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createRadialGradient(w * 0.3, h * 0.2, 0, w / 2, h / 2, Math.max(w, h)); g.addColorStop(0, '#1b1640'); g.addColorStop(1, '#04040a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 900; i++) { const a = Math.random(); x.fillStyle = `rgba(255,255,255,${0.2 + a * 0.7})`; const s = a > 0.97 ? 2.2 : a > 0.8 ? 1.4 : 0.9; x.fillRect(Math.random() * w, Math.random() * h, s, s); }
  const n = x.createRadialGradient(w * 0.75, h * 0.7, 0, w * 0.75, h * 0.7, w * 0.5); n.addColorStop(0, 'rgba(120,60,200,.18)'); n.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = n; x.fillRect(0, 0, w, h); return c;
}
function paintBg(w, h) {
  if (bg === 'etoile') { if (!sky || sky.width !== w || sky.height !== h) sky = starfield(w, h); cx.drawImage(sky, 0, 0); }
  else if (bg === 'cuve') { const g = cx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#221a48'); g.addColorStop(1, '#0c0a1c'); cx.fillStyle = g; cx.fillRect(0, 0, w, h); }
  else if (bg === 'damier') { const s = 16; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { cx.fillStyle = ((x + y) / s) % 2 ? '#3a3a46' : '#262630'; cx.fillRect(x, y, s, s); } }
  else if (bg === 'clair') { cx.fillStyle = '#d9dbe6'; cx.fillRect(0, 0, w, h); }
  else { cx.fillStyle = '#000'; cx.fillRect(0, 0, w, h); }
}
function frame(now) {
  raf = requestAnimationFrame(frame); if (!cv || !def) return;
  const dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now; if (playing) t += dt;
  if (!playing && !dirty) return; if (now - lastDraw < 30 && !dirty) return; lastDraw = now; dirty = false;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = view.clientWidth, H = view.clientHeight; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); paintBg(W, H);
  const t0 = performance.now();
  if (real) { // taille réelle approximative dans la cuve de jeu, avec les rangs voisins en silhouette
    const u = Math.min(W, 460) * 0.92 / 10, r = TIERS[def.tier].r * u; cx.strokeStyle = 'rgba(255,255,255,.18)'; cx.setLineDash([4, 4]);
    for (const k of [-1, 1]) { const tt = def.tier + k; if (tt < 0 || tt > 12) continue; const rr = TIERS[tt].r * u, px = W / 2 + k * (r + rr + 14); cx.beginPath(); cx.arc(px, H / 2, rr, 0, TAU); cx.stroke(); }
    cx.setLineDash([]); C.draw(cx, def, W / 2, H / 2, r, t, { max: 240, q }); cx.fillStyle = 'rgba(255,255,255,.5)'; cx.font = '11px system-ui'; cx.textAlign = 'center'; cx.fillText('≈ taille en jeu (pointillés : rangs voisins)', W / 2, H - 40);
  } else { const r = Math.min(W, H) / 2 / (C.extent(def) + 0.12); C.draw(cx, def, W / 2, H / 2, r, t, { max: capP, q }); }
  cost = cost * 0.8 + (performance.now() - t0) * 0.2; if (playing && q === 'hi') capP = cost > 34 ? Math.max(240, capP - 20) : cost < 16 ? Math.min(560, capP + 10) : capP; // résolution adaptée à la vitesse de l'appareil
}
function lightDrag(e) {
  const b = view.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = -(e.clientY - b.top - b.height / 2), R = Math.min(b.width, b.height) / 2, d = Math.min(1, Math.sqrt(x * x + y * y) / R);
  def.light.az = Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360); def.light.el = Math.round(85 - d * 85); touch(false); if (tab === 'lumiere') renderTab();
}

// ---------- ouverture ----------
export function open(a) {
  api = a || {}; if (root) close();
  if (!document.getElementById('atl-css')) { const s = $('style'); s.id = 'atl-css'; s.textContent = CSS; document.head.append(s); }
  root = $('div'); root.id = 'atl';
  const top = $('div', 'at-top'); ub = BTN('↶', 'ib', () => undo(-1), 'Annuler'); rb = BTN('↷', 'ib', () => undo(1), 'Rétablir');
  top.append(BTN('←', 'ib', close, 'Fermer'), $('h2', '', 'Atelier d\'astres'), ub, rb, BTN('🎲', 'ib', () => { load(C.random()); }, 'Astre au hasard'), BTN('✨', 'ib', () => { def = C.mutate(def); touch(true); commit(); renderTab(); }, 'Variante'), BTN('📚', 'ib', library, 'Bibliothèque'));
  view = $('div', 'at-view'); cv = $('canvas'); cx = cv.getContext('2d'); infoEl = $('div', 'at-info'); view.append(cv, infoEl, $('div', 'at-hint', 'glisse : lumière'));
  const chips = $('div', 'at-chips'), BGS = [['etoile', 'Étoiles'], ['cuve', 'Cuve'], ['noir', 'Noir'], ['clair', 'Clair'], ['damier', 'Damier']];
  const bgB = BTN('Fond : Étoiles', '', () => { const i = BGS.findIndex((b) => b[0] === bg); bg = BGS[(i + 1) % BGS.length][0]; bgB.textContent = 'Fond : ' + BGS[(i + 1) % BGS.length][1]; dirty = true; });
  const rlB = BTN('Taille en jeu', '', () => { real = !real; rlB.classList.toggle('on', real); dirty = true; });
  const plB = BTN('⏸ Pause', '', () => { playing = !playing; plB.textContent = playing ? '⏸ Pause' : '▶ Lecture'; dirty = true; });
  chips.append(bgB, rlB, plB); view.append(chips);
  let dragging = false; view.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; dragging = true; view.setPointerCapture(e.pointerId); lightDrag(e); });
  view.addEventListener('pointermove', (e) => { if (dragging) lightDrag(e); }); const up = () => { if (dragging) { dragging = false; commit(); } }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  const tabs = $('div', 'at-tabs'); for (const [k, l] of TABS) { const b = BTN(l, k === tab ? 'on' : '', () => { tab = k; tabs.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); body.scrollTop = 0; renderTab(); }); tabs.append(b); }
  body = $('div', 'at-body'); foot = $('div', 'at-foot');
  root.append(top, view, tabs, body, foot); document.body.append(root);
  let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT)); } catch (e) { /* ignore */ }
  if (d && d.def) { load(d.def, d.cur || null); } else load(C.PRESETS[0]);
  footer(); lastT = 0; raf = requestAnimationFrame(frame);
}
export function close() { if (root) sync(); cancelAnimationFrame(raf); raf = 0; if (root) root.remove(); root = null; cv = cx = view = body = foot = infoEl = null; }
export function _dbg() { return { def, cur, cost, tab, set: (p, v) => { set(def, p, v); touch(true); commit(); renderTab(); }, tabTo: (k) => { tab = k; renderTab(); } }; }
