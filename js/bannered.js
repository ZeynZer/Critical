// Critical — éditeur de bannières (admin). Importé à l'ouverture, hors CORE. Les réglages et le dessin sont dans js/banner.js.
// api : { call(fn, args), toast, vib, paint, tierName(t), bn (options de montage : snd, vib, paint), done() après un changement en ligne }
import { P, GROUPS, DEF, PRESETS, clean, slim, mount } from './banner.js';
const make = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = txt; return e; };
const PAGES = [['play', 'Jouer'], ['social', 'Social'], ['shop', 'Boutique'], ['codex', 'Codex'], ['goals', 'Défis']];
const HOURS = [['', 'Sans limite'], ['1', '1 heure'], ['6', '6 heures'], ['24', '1 jour'], ['72', '3 jours'], ['168', '1 semaine'], ['720', '1 mois']];
const SW = ['#ffffff', '#000000', '#ffd76a', '#ff8a3c', '#ff4f5f', '#ff4fd8', '#b57bff', '#5b6bff', '#4db8ff', '#4df3ff', '#5dffc0', '#9cff5a'];
const CSS = `
#bne{position:fixed;inset:0;z-index:86;display:flex;flex-direction:column;align-items:center;background:#0a0916;color:#fff;font-family:var(--font);-webkit-user-select:none;user-select:none;padding-top:env(safe-area-inset-top,0px)}
#bne>*{width:100%;max-width:520px;box-sizing:border-box}#bne button{color:#fff;font:700 14px var(--font);-webkit-tap-highlight-color:transparent}#bne [hidden]{display:none!important}
.be-hd{flex:none;display:flex;align-items:center;gap:8px;padding:8px 14px}.be-hd h2{flex:1;min-width:0;margin:0;font:900 20px var(--disp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bne .be-b{height:44px;padding:0 16px;border-radius:15px;border:1px solid #ffffff2e;background:#ffffff14}#bne .be-b.go{border:0;background:#ffc64b;color:#2a1700}#bne .be-b.d{color:#ff93a6;border-color:#ff93a655}#bne .be-b:disabled{opacity:.4}#bne .be-b.sq{width:44px;padding:0;font-size:17px}
.be-pv{flex:none;position:relative;display:grid;place-items:center;height:236px;overflow:hidden;padding-bottom:42px;box-sizing:border-box;background:radial-gradient(80% 90% at 50% 20%,#1d2b66,#0a0c22 75%);border-block:1px solid #ffffff1c}.be-pv.l{background:#e9e6f2}.be-pv.d{background:#000}
.be-pv>.be-tl{position:absolute;right:8px;bottom:8px;display:flex;gap:6px;z-index:7}#bne .be-tl button{height:36px;padding:0 12px;border-radius:12px;border:1px solid #ffffff30;background:#0b0a18d9;font-size:12.5px}
.be-tabs{flex:none;display:flex;gap:6px;padding:10px 14px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x}.be-tabs::-webkit-scrollbar{display:none}#bne .be-tabs button{flex:none;height:38px;padding:0 14px;border-radius:19px;border:1px solid #ffffff22;background:#ffffff0f;color:#d3d0e4;font-size:13px}#bne .be-tabs button.on{background:#ffc64b;border-color:#ffc64b;color:#2a1700}
.be-bd{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:none;padding:4px 14px calc(env(safe-area-inset-bottom,0px) + 28px);display:flex;flex-direction:column;gap:16px}.be-bd::-webkit-scrollbar{display:none}.be-bd>*{flex:none}
.be-f>label,.be-f>.be-l{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:7px;font:600 14px var(--font);color:#e8e6f4}.be-f output{font:800 14px var(--font);font-variant-numeric:tabular-nums;color:#ffd98a}
#bne input[type=range]{width:100%;height:32px;margin:0;accent-color:#ffc64b;touch-action:none}
.be-ch{display:flex;flex-wrap:wrap;gap:7px}#bne .be-ch button{min-height:40px;padding:0 13px;border-radius:13px;border:1px solid #ffffff24;background:#ffffff0d;font-size:13px;font-weight:600}#bne .be-ch button.on{border-color:#ffc64b;background:#ffc64b2e;color:#ffe3a0}
.be-co{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#bne .be-co button{width:32px;height:32px;padding:0;border-radius:16px;border:2px solid #ffffff30}#bne .be-co button.on{border-color:#fff;box-shadow:0 0 0 2px #ffc64b}#bne input[type=color]{width:62px;height:38px;padding:0;border:2px solid #ffffff50;border-radius:12px;background:none;overflow:hidden}#bne input[type=color]::-webkit-color-swatch-wrapper{padding:0}#bne input[type=color]::-webkit-color-swatch{border:0}
#bne textarea,#bne input.t,#bne select{width:100%;box-sizing:border-box;min-height:46px;padding:11px 14px;border-radius:14px;border:1px solid #ffffff30;background:#05050f;color:#fff;font:600 16px var(--font);outline:none;resize:none;-webkit-user-select:text;user-select:text}#bne textarea:focus,#bne input.t:focus{border-color:#ffc64b}
#bne .be-tg{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:48px;padding:0 14px;border-radius:14px;border:1px solid #ffffff24;background:#ffffff0d;text-align:left;font-weight:600}.be-tg i{width:46px;height:28px;border-radius:14px;background:#ffffff2b;position:relative;transition:background .2s}.be-tg i::after{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:11px;background:#fff;transition:transform .2s}.be-tg.on i{background:#ffc64b}.be-tg.on i::after{transform:translateX(18px)}
.be-c{display:flex;flex-direction:column;gap:10px;padding:16px 10px 12px;border-radius:22px;background:#15142a;border:1px solid #ffffff17;overflow:hidden}.be-c p{margin:0;font:500 13px/1.45 var(--font);color:#c3c0d8;text-align:center}.be-r{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.be-n{margin:0;font:500 14px/1.5 var(--font);color:#c3c0d8}
.be-w{display:flex;align-items:center;gap:10px;padding:4px 4px 4px 14px;border-radius:14px;background:#ffffff0d;font:700 15px var(--font)}.be-w span{flex:1}.be-in{display:flex;gap:8px}
@media (max-height:700px){.be-pv{height:170px}}
`;
let styled = false;
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32 % 31]).join('');

export function open(api) {
  if (document.getElementById('bne')) return;
  if (!styled) { styled = true; const s = make('style'); s.textContent = CSS; document.head.append(s); }
  const root = make('div'); root.id = 'bne'; document.body.append(root); let kids = [], list = [], cur = null, dirty = false, armed = '';
  const free = () => { kids.forEach((k) => k.destroy()); kids = []; };
  const btn = (t, c, f) => { const b = make('button', 'be-b ' + (c || ''), t); b.type = 'button'; b.addEventListener('click', f); return b; };
  const run = async (fn, args, ok) => { try { const r = await api.call(fn, args); if (ok) api.toast(ok); return r === null || r === undefined ? true : r; } catch (e) { api.toast('Refusé : ' + e.message); return null; } };
  const sure = (k, what) => { if (armed === k) { armed = ''; return true; } armed = k; api.toast(what); setTimeout(() => { if (armed === k) armed = ''; }, 3000); return false; };
  const quit = () => { free(); clearTimeout(tm); root.remove(); };
  let tm = 0;

  /* ---------- bibliothèque ---------- */
  async function library() {
    free(); cur = null; root.textContent = ''; const hd = make('div', 'be-hd'), bd = make('div', 'be-bd'); hd.append(make('h2', '', 'Bannières'), btn('Créer', 'go', () => edit(null)), btn('✕', 'sq', quit)); hd.lastChild.setAttribute('aria-label', 'Fermer'); root.append(hd, bd); bd.append(make('p', 'be-n', 'Chargement…'));
    const r = await run('admin_banners', {}); if (cur || !root.isConnected) return; bd.textContent = ''; list = Array.isArray(r) ? r : [];
    if (!list.length) bd.append(make('p', 'be-n', r ? 'Aucune bannière pour l\'instant. Pars d\'un modèle, change tout ce que tu veux, puis donne-la à un joueur ou affiche-la sur une page.' : 'La liste ne se charge pas. Vérifie ta connexion.'));
    for (const b of list) {
      const c = make('div', 'be-c'), m = mount(b.def, { ...api.bn, width: Math.min(350, innerWidth - 60), maxH: 170, enter: false, go: said }); kids.push(m);
      const over = b.until && Date.parse(b.until) < Date.now(), on = (b.pages || []).map((k) => (PAGES.find((x) => x[0] === k) || [])[1]).filter(Boolean);
      c.append(m.el, make('p', '', [b.who.length ? 'Portée par ' + b.who.join(', ') : '', on.length ? (over ? 'Affichage terminé : ' : 'Affichée sur ') + on.join(', ') : ''].filter(Boolean).join(' · ') || 'Pas encore utilisée'));
      const rw = make('div', 'be-r'); rw.append(btn('Modifier', 'go', () => edit(b)), btn('Dupliquer', '', () => edit({ ...b, id: null, who: [], pages: [] })), btn('Supprimer', 'd', async () => { if (sure('del' + b.id, b.who.length || on.length ? 'Elle disparaîtra partout. Touche encore pour confirmer' : 'Touche encore pour supprimer') && await run('admin_banner_set', { p_id: b.id, p_def: null, p_pages: null, p_hours: null }, 'Bannière supprimée')) { api.done(); library(); } })); c.append(rw); bd.append(c);
    }
  }
  const said = (k, a) => { const o = P.find((p) => p[0] === 'do')[5][k]; api.toast('Action : ' + o + (a ? ' « ' + a + ' »' : '')); };

  /* ---------- éditeur ---------- */
  function edit(b) {
    free(); root.textContent = ''; cur = { id: b && b.id || newId(), saved: !!(b && b.id), def: clean(b ? b.def : PRESETS[0][1]), pages: [...(b && b.pages || [])], who: [...(b && b.who || [])], until: b && b.until, hours: undefined }; dirty = !cur.saved;
    const hist = [], hd = make('div', 'be-hd'), pv = make('div', 'be-pv'), stage = make('div'), tl = make('div', 'be-tl'), tabs = make('div', 'be-tabs'), bd = make('div', 'be-bd'); let tab = b ? 'shape' : 'pre', mt = null, bgi = 0;
    const undo = btn('↶', 'sq', () => { const s = hist.pop(); if (!s) return; cur.def = JSON.parse(s); dirty = true; draw(false); panel(); mark(); }), save = btn('Enregistrer', 'go', () => store()); undo.setAttribute('aria-label', 'Annuler le dernier changement');
    const bk = btn('‹', 'sq', () => { if (dirty && !sure('quit', 'Pas enregistrée. Touche encore pour quitter')) return; library(); }); bk.setAttribute('aria-label', 'Retour');
    hd.append(bk, make('h2', '', b && b.id ? 'Modifier' : 'Créer'), undo, save); pv.append(stage, tl); root.append(hd, pv, tabs, bd);
    const small = (t, f) => { const x = make('button', '', t); x.addEventListener('click', f); tl.append(x); };
    small('Fond', () => { bgi = (bgi + 1) % 3; pv.className = 'be-pv' + ['', ' d', ' l'][bgi]; }); small('Rejouer', () => draw(true)); small('Au hasard', () => { snap(); cur.def = chance(cur.def); touch(true); panel(); });
    const mark = () => { undo.disabled = !hist.length; save.textContent = dirty ? 'Enregistrer' : 'Enregistrée'; save.disabled = !dirty; };
    const snap = () => { const s = JSON.stringify(cur.def); if (hist[hist.length - 1] !== s) hist.push(s); if (hist.length > 60) hist.shift(); };
    const draw = (enter) => { if (mt) mt.destroy(); mt = mount(cur.def, { ...api.bn, width: Math.min(350, innerWidth - 40), maxH: pv.clientHeight - 74, enter: !!enter, go: said, dismiss: () => { api.toast('Bannière masquée (ici, elle revient)'); setTimeout(() => cur && draw(true), 500); } }); kids[0] = mt; stage.replaceChildren(mt.el); };
    let raf = 0; const touch = (enter) => { dirty = true; mark(); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => cur && draw(enter)); };
    const TT = [['pre', 'Modèles'], ...GROUPS, ['out', 'Diffuser']];
    for (const [k, n] of TT) { const t = make('button', '', n); t.dataset.k = k; t.addEventListener('click', () => { tab = k; bd.scrollTop = 0; panel(); t.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }); tabs.append(t); }

    function field(p) {
      const [k, , name, t, def, x] = p, f = make('div', 'be-f'), d = cur.def, set = (v, re, enter) => { d[k] = v; touch(enter); if (re) panel(); }; f.dataset.k = k;
      if (t === 'b') { const g = make('button', 'be-tg' + (d[k] ? ' on' : ''), name); g.append(make('i')); g.setAttribute('aria-pressed', d[k]); g.addEventListener('click', () => { snap(); set(!d[k], true); }); f.append(g); return f; }
      const l = make(t === 'r' ? 'label' : 'div', 'be-l', name); f.append(l);
      if (t === 'r') { const o = make('output', '', String(d[k]).replace('.', ',')), r = make('input'); r.type = 'range'; [r.min, r.max, r.step] = x; r.value = d[k]; r.setAttribute('aria-label', name); let was = JSON.stringify(d), moved = false; r.addEventListener('pointerdown', () => { was = JSON.stringify(d); moved = false; }); r.addEventListener('input', () => { if (!moved) { moved = true; if (hist[hist.length - 1] !== was) hist.push(was); } o.textContent = r.value.replace('.', ','); set(+r.value); }); r.addEventListener('change', () => { was = JSON.stringify(d); moved = false; if (conds(p[1]) !== shown) panel(); if (k === 'inS') draw(true); }); l.append(o); f.append(r); }
      else if (t === 's') { const g = make('div', 'be-ch'); for (const [v, n] of Object.entries(x)) { const c = make('button', d[k] === v ? 'on' : '', k === 'ia' ? api.tierName(parseInt(v, 10)) : n); c.addEventListener('click', () => { snap(); set(v, true, k === 'in' || k === 'tA'); if (['tap', 'hold'].includes(k)) setTimeout(() => mt && mt.effect(v), 120); if (k === 'snd' && v !== 'none') api.bn.snd(v); }); g.append(c); } f.append(g); }
      else if (t === 'c') { const g = make('div', 'be-co'), i = make('input'); i.type = 'color'; i.value = d[k]; i.setAttribute('aria-label', name); let first = true; i.addEventListener('input', () => { if (first) { snap(); first = false; } set(i.value); g.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.c === i.value)); }); i.addEventListener('change', () => { first = true; }); g.append(i); for (const c of SW) { const s = make('button', d[k] === c ? 'on' : ''); s.dataset.c = c; s.style.background = c; s.setAttribute('aria-label', c); s.addEventListener('click', () => { snap(); i.value = c; set(c); g.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === s)); }); g.append(s); } f.append(g); }
      else { const long = ['title', 'back', 'alt', 'sub'].includes(k), i = make(long ? 'textarea' : 'input', 't'); i.value = d[k]; i.maxLength = x; i.spellcheck = false; i.autocomplete = 'off'; if (long) i.rows = k === 'alt' ? 4 : 2; i.setAttribute('aria-label', name); if (k === 'alt') i.placeholder = 'Titre|Sous-titre'; if (/A$/.test(k)) i.placeholder = 'https://… ou pseudo ou message'; let first = true; i.addEventListener('input', () => { if (first) { snap(); first = false; } set(i.value); }); i.addEventListener('blur', () => { first = true; if (conds(p[1]) !== shown) panel(); }); f.append(i); }
      return f;
    }
    let shown = ''; const vis = (g) => P.filter((p) => p[1] === g && (!p[6] || p[6](cur.def))), conds = (g) => vis(g).map((p) => p[0]).join();
    function panel() {
      tabs.querySelectorAll('button').forEach((t) => t.classList.toggle('on', t.dataset.k === tab)); const y = bd.scrollTop; bd.textContent = ''; kids.slice(1).forEach((k) => k.destroy()); kids.length = Math.min(1, kids.length);
      if (tab === 'pre') { bd.append(make('p', 'be-n', 'Touche un modèle pour partir de lui. Le texte et les gestes se changent ensuite.')); for (const [n, o] of PRESETS) { const c = make('div', 'be-c'), m = mount(o, { ...api.bn, width: Math.min(330, innerWidth - 60), maxH: 120, enter: false }); m.el.style.pointerEvents = 'none'; kids.push(m); c.append(m.el, btn('Utiliser « ' + n + ' »', '', () => { snap(); cur.def = clean(o); touch(true); bd.scrollTop = 0; tab = 'text'; panel(); })); bd.append(c); } }
      else if (tab === 'out') spread(); else { shown = conds(tab); for (const p of vis(tab)) bd.append(field(p)); }
      bd.scrollTop = y;
    }
    function spread() {
      const who = make('div', 'be-f'), w = make('input', 't'), row = make('div', 'be-in'), box = make('div', 'be-f'); w.placeholder = 'Pseudo du joueur'; w.autocomplete = 'off'; w.autocapitalize = 'off'; w.spellcheck = false;
      const give = async (name, on) => { name = String(name || '').trim(); if (!name) return api.toast('Écris un pseudo'); if (on && (dirty || !cur.saved) && !await store()) return; const r = await run('admin_banner_give', { p_id: cur.id, p_name: name, p_on: on }); if (r && r.name) { cur.who = cur.who.filter((n) => n !== r.name).concat(on ? [r.name] : []); api.toast(on ? 'Bannière donnée à ' + r.name : 'Bannière retirée à ' + r.name); api.done(); panel(); } };
      row.append(w, btn('Donner', 'go', () => give(w.value, true))); who.append(make('div', 'be-l', 'Donner à un joueur'), row); bd.append(who, make('p', 'be-n', 'Elle s\'affiche en haut de son profil et, si ce joueur est premier, sur le podium. Un joueur porte une seule bannière à la fois.'));
      for (const n of cur.who) { const l = make('div', 'be-w'); l.append(make('span', '', n), btn('Retirer', 'd', () => give(n, false))); bd.append(l); }
      box.append(make('div', 'be-l', 'Afficher à tout le monde sur')); const g = make('div', 'be-ch'); for (const [k, n] of PAGES) { const c = make('button', cur.pages.includes(k) ? 'on' : '', n); c.addEventListener('click', () => { cur.pages = cur.pages.includes(k) ? cur.pages.filter((x) => x !== k) : [...cur.pages, k]; dirty = true; mark(); panel(); }); g.append(c); } box.append(g); bd.append(box);
      if (cur.pages.length) { const f = make('div', 'be-f'), s = make('select'); if (cur.until && cur.hours === undefined) s.append(new Option('Jusqu\'au ' + new Date(cur.until).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), 'keep')); for (const [v, n] of HOURS) s.append(new Option(n, v)); if (cur.hours !== undefined) s.value = cur.hours; s.setAttribute('aria-label', 'Durée d\'affichage'); s.addEventListener('change', () => { cur.hours = s.value === 'keep' ? undefined : s.value; dirty = true; mark(); }); f.append(make('div', 'be-l', 'Pendant'), s); bd.append(f, make('p', 'be-n', 'Publiée dès que tu enregistres. Les joueurs la voient à leur prochaine ouverture du jeu ou dans les 5 minutes.')); }
    }
    async function store() {
      const d = cur.def; for (const [k, a] of [['do', 'doA'], ['ho', 'hoA'], ['dd', 'ddA']]) if (d[k] === 'url' && !/^https:\/\/[^\s]+$/.test(d[a])) { api.toast('Le lien doit commencer par https://'); return false; }
      const h = cur.hours !== undefined ? cur.hours : cur.until ? Math.max(1, Math.round((Date.parse(cur.until) - Date.now()) / 3600000)) : ''; save.disabled = true;
      const me = cur, r = await run('admin_banner_set', { p_id: cur.id, p_def: slim(d), p_pages: cur.pages, p_hours: h === '' ? null : +h }, 'Bannière enregistrée'); if (me !== cur) return !!r; if (r) { dirty = false; cur.saved = true; api.done(); } mark(); return !!r;
    }
    draw(true); panel(); mark();
  }
  // « Au hasard » : couleurs accordées, forme et effets tirés au sort ; le texte, les actions et la diffusion ne bougent pas
  function chance(d) {
    const R = Math.random, pick = (k) => { const o = Object.keys(P.find((p) => p[0] === k)[5]); return o[Math.floor(R() * o.length)]; }, h = R() * 360, hx = (H, S, L) => { const f = (n) => { const q = (n + H / 30) % 12, a = S * Math.min(L, 1 - L); return Math.round(255 * (L - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }, h2 = (h + 40 + R() * 140) % 360;
    const o = { ...d, shape: pick('shape'), cut: Math.round(8 + R() * 22), bg: pick('bg'), c1: hx(h, 0.7, 0.3), c2: hx(h2, 0.7, 0.1), mid: R() < 0.4, c3: hx((h + h2) / 2, 0.75, 0.32), ang: Math.round(R() * 24) * 15, bgA: R() < 0.5 ? 'none' : pick('bgA'), pat: R() < 0.4 ? 'none' : pick('pat'), patC: hx(h2, 0.8, 0.75), patO: Math.round(5 + R() * 14), patS: R() < 0.5 ? 0 : 3, bs: pick('bs'), b1: hx(h, 0.9, 0.7), b2: hx(h2, 0.9, 0.65), bA: R() < 0.5 ? 0 : 4, tc: R() < 0.5 ? 'grad' : 'flat', t1: '#ffffff', t2: hx(h2, 1, 0.8), t3: hx(h2, 0.6, 0.86), tw: R() < 0.6 ? 'flat' : pick('tw'), twK: 35, iC: hx(h2, 0.95, 0.7), s: pick('s'), sT: 4 + R() * 3, gl: R() < 0.6 ? 0 : 25, glC: hx(h2, 1, 0.88), p: R() < 0.5 ? 'none' : pick('p'), pC: hx(h2, 0.9, 0.8), pN: 30, glowC: hx(h, 0.9, 0.6), glow: 16, in: pick('in'), am: R() < 0.6 ? 'none' : pick('am'), amK: 25, tap: pick('tap'), tC: hx(h2, 1, 0.75), tP: pick('tP') };
    return clean(o);
  }
  library();
}
