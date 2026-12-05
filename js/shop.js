// Critical — page Boutique : astres en ZN (créés à l'Atelier, catalogue modifiable par l'admin), packs et décors en Voidium,
// recharges de ZN en argent réel (affichées mais pas encore ouvertes : aucun paiement possible).
// api : { zn (module zn.js), isAdmin(), call(fn, args), toast, vib, sfx, tierName(t), dust(), mountPacks(box), themes:{list,use,preview},
//         atelier() → [{id, def}], skins() (réappliquer les apparences), equipped(tier), sandbox() }
import * as C from './craft.js';

const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
export const RAR = [['Standard', '#9fb0d8'], ['Rare', '#4df3ff'], ['Épique', '#be78ff'], ['Légendaire', '#ffcd50'], ['Mythique', '#ff6fd8']];
const CSS = `
.sh{display:flex;flex-direction:column;min-height:0;flex:1;width:100%}
.sh-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;display:flex;flex-direction:column;gap:14px;padding:2px 2px 10px}.sh-body::-webkit-scrollbar{display:none}.sh-body>*{flex-shrink:0}
.sh-wal{position:relative;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:22px;overflow:hidden;background:radial-gradient(120% 140% at 0 0,rgba(90,255,60,.22),rgba(8,30,12,.5) 55%,rgba(255,255,255,.03));border:1.5px solid rgba(140,255,90,.45);box-shadow:0 0 24px -8px rgba(110,255,60,.6),inset 0 1px 0 rgba(255,255,255,.15)}
.sh-wal .zn-n{font-size:26px;line-height:1}.sh-wal small{display:block;font-size:11px;color:rgba(220,255,210,.7);margin-top:4px}.sh-wal .v{margin-left:auto;text-align:right;font:800 12px var(--disp);color:#d9b8ff}.sh-wal .v small{color:rgba(255,255,255,.5);font:600 10px var(--font)}
.sh-wal::after{content:'';position:absolute;top:0;bottom:0;left:-40%;width:30%;background:linear-gradient(100deg,transparent,rgba(200,255,170,.16),transparent);animation:sh-gl 7s ease-in-out infinite;pointer-events:none}
@keyframes sh-gl{0%,70%{transform:translateX(0)}100%{transform:translateX(560%)}}
.sh-h{display:flex;align-items:baseline;gap:8px;margin:4px 2px -4px}.sh-h b{font:900 13px var(--disp);letter-spacing:.14em;text-transform:uppercase}.sh-h small{font-size:11.5px;color:rgba(255,255,255,.5)}.sh-h i{flex:1;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.25),transparent);align-self:center}
.sh-hero{position:relative;border-radius:26px;overflow:hidden;min-height:250px;display:flex;flex-direction:column;justify-content:flex-end;padding:14px;border:1.5px solid var(--c);background:radial-gradient(90% 70% at 50% 35%,color-mix(in srgb,var(--c) 30%,transparent),rgba(6,6,18,.9));box-shadow:0 0 30px -10px var(--c)}
.sh-hero canvas{position:absolute;left:50%;top:6px;width:230px;height:230px;transform:translateX(-50%);pointer-events:none}
.sh-hero .tg{position:absolute;top:12px;left:12px;font:900 10px var(--disp);letter-spacing:.14em;padding:5px 9px;border-radius:10px;background:linear-gradient(135deg,#6dff3a,#18b04a);color:#031a06}
.sh-hero .nm{position:relative;font:900 22px var(--disp);text-shadow:0 2px 10px #000}.sh-hero .sb{position:relative;font-size:12px;color:rgba(255,255,255,.75);margin:2px 0 10px}
.sh-buy{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border-radius:22px;border:0;color:#031a06;font:900 14px var(--disp);background:linear-gradient(135deg,#c8ff5a,#3fdc4a);box-shadow:0 6px 20px -6px rgba(110,255,60,.8)}
.sh-buy.own{background:rgba(255,255,255,.1);color:#fff;box-shadow:none;border:1.5px solid rgba(255,255,255,.25)}.sh-buy.eq{background:linear-gradient(135deg,#5dffc0,#2ab0ff);color:#021a20}
.sh-buy .zn-n{background:none;color:#031a06;filter:none;-webkit-background-clip:initial;background-clip:initial}
.sh-g{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.sh-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px 10px;border-radius:22px;color:#fff;text-align:center;background:radial-gradient(110% 80% at 50% 20%,color-mix(in srgb,var(--c) 22%,transparent),rgba(255,255,255,.03));border:1.5px solid color-mix(in srgb,var(--c) 65%,transparent);transition:transform .15s}.sh-c:active{transform:scale(.96)}
.sh-c canvas{width:118px;height:118px}.sh-c b{font:800 13px var(--disp)}.sh-c small{font-size:10.5px;color:rgba(255,255,255,.6)}.sh-c .rr{font:800 9px var(--disp);letter-spacing:.12em;color:var(--c)}
.sh-c .pr{margin-top:4px;display:flex;align-items:center;justify-content:center;min-height:26px}.sh-c .pr .zn-n{font-size:14px}.sh-c .ok{font:800 11px var(--disp);color:#5dffc0}
.sh-c .tg{position:absolute;top:8px;right:8px;font:900 8.5px var(--disp);letter-spacing:.1em;padding:3px 6px;border-radius:8px;background:rgba(110,255,60,.2);color:#c8ff8a;border:1px solid rgba(140,255,90,.5)}
.sh-th{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.sh-th>div{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:18px;background:rgba(255,255,255,.05);border:1.5px solid rgba(255,255,255,.12)}.sh-th>div.on{border-color:#5dffc0}.sh-th canvas{width:100%;height:auto;border-radius:12px;display:block}.sh-th b{font-size:13px}.sh-th button{height:34px;border-radius:17px;border:0;font:800 11px var(--disp);color:#fff;background:linear-gradient(135deg,#5b8cff,#b46bff)}
.sh-of{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.sh-o{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 8px 10px;border-radius:22px;color:#fff;background:linear-gradient(160deg,rgba(60,255,90,.12),rgba(10,20,14,.6));border:1.5px solid rgba(140,255,90,.3);overflow:hidden}
.sh-o .st{display:flex;align-items:flex-end;justify-content:center;height:54px}.sh-o .st .zn-i{margin:0 -7px}
.sh-o .zn-n{font-size:18px}.sh-o small{font-size:11px;color:rgba(255,255,255,.6)}.sh-o .bn{font:900 10px var(--disp);color:#ffe36a}.sh-o .eur{width:100%;height:36px;border-radius:18px;border:1px dashed rgba(255,255,255,.3);background:rgba(255,255,255,.06);color:rgba(255,255,255,.75);font:800 13px var(--disp)}
.sh-o .hot{position:absolute;top:8px;right:8px;font:900 8px var(--disp);letter-spacing:.08em;padding:4px 8px;border-radius:9px;background:linear-gradient(135deg,#ff4fd8,#b44bff);color:#fff;box-shadow:0 4px 12px -4px #ff4fd8}
.sh-soon{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:16px;background:rgba(255,200,80,.08);border:1px solid rgba(255,200,80,.3);font-size:12px;line-height:1.4;color:rgba(255,240,210,.85)}
.sh-p{margin:0;font-size:12px;line-height:1.5;color:rgba(255,255,255,.6)}
.sh-adm{display:flex;gap:8px;flex-wrap:wrap}.sh-adm button{height:34px;padding:0 12px;border-radius:17px;border:1px solid rgba(255,207,74,.5);background:rgba(255,207,74,.1);color:#ffcf4a;font:800 11px var(--disp)}
.shx{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:rgba(4,4,12,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;font-family:var(--font);animation:shx-in .25s ease-out}
@keyframes shx-in{from{opacity:0;transform:translateY(16px)}}
.shx-top{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 6px}.shx-top b{flex:1;font:900 16px var(--disp);letter-spacing:.04em}.shx-top button{width:38px;height:38px;border-radius:13px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.07);color:#fff;font-size:16px}
.shx-body{flex:1;overflow-y:auto;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-direction:column;gap:12px}
.shx-pv{position:relative;align-self:center;width:min(86vw,360px);aspect-ratio:1;border-radius:30px;background:radial-gradient(70% 70% at 50% 45%,color-mix(in srgb,var(--c) 26%,transparent),transparent 72%)}.shx-pv canvas{width:100%;height:100%}
.shx-nm{text-align:center;font:900 24px var(--disp)}.shx-rr{text-align:center;font:800 11px var(--disp);letter-spacing:.16em;color:var(--c)}
.shx-f{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.shx-f div{padding:8px;border-radius:14px;background:rgba(255,255,255,.05);text-align:center;font-size:11px;color:rgba(255,255,255,.6)}.shx-f b{display:block;color:#fff;font-size:13px;margin-top:2px}
.shx-row{display:flex;gap:8px}.shx-row>*{flex:1}
.shx-body .sh-buy,.shx-body .shx-ghost{width:100%;flex:none;min-height:48px;padding:0 16px}.shx-row>.sh-buy,.shx-row>.shx-ghost{flex:1;width:auto}
.shx-ghost{height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font:800 13px var(--disp)}
.shx-win{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(60% 50% at 50% 45%,rgba(40,140,30,.9),#020803 75%);animation:shx-in .3s}
.shx-win canvas{width:min(80vw,320px);height:min(80vw,320px)}.shx-win h3{margin:0;font:900 30px var(--disp);letter-spacing:.08em;background:linear-gradient(180deg,#f4ffb8,#5aff3a);-webkit-background-clip:text;background-clip:text;color:transparent}
.shx-win i.p{position:absolute;left:50%;top:45%;width:10px;height:10px;border-radius:50%;background:radial-gradient(#f4ffb8,#3fdc4a 60%,transparent 70%);animation:shx-p 1.4s cubic-bezier(.2,.7,.3,1) forwards;pointer-events:none}
@keyframes shx-p{from{transform:translate(-50%,-50%) scale(1.4);opacity:1}to{transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) scale(.2);opacity:0}}
.shx-ed{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}.shx-ed .l{display:flex;align-items:center;gap:8px}.shx-ed canvas{width:54px;height:54px;flex:none}.shx-ed b{flex:1;font-size:13px}
.shx-ed input[type=number],.shx-ed input[type=text]{width:90px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.3);color:#fff;padding:0 8px;font:600 13px var(--font)}.shx-ed input[type=text]{flex:none;width:100%;box-sizing:border-box}
.shx-ed button{height:32px;min-width:32px;padding:0 8px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font-size:12px}.shx-ed button.on{background:#ffcf4a;color:#1a1000}
.shx-go{height:46px;border-radius:23px;border:0;font:900 14px var(--disp);color:#1a1000;background:linear-gradient(135deg,#ffe36a,#ffb347)}
`;

// ---------- rendus ----------
const thumbs = new Map();
export function thumb(cv, def, px) { // image fixe, dessinée une fois (petits paquets pour ne pas bloquer l'écran)
  const dpr = Math.min(2, window.devicePixelRatio || 1), s = Math.round(px * dpr), k = JSON.stringify(def).length + ':' + def.name + ':' + s; cv.width = cv.height = s;
  const put = (src) => cv.getContext('2d').drawImage(src, 0, 0);
  if (thumbs.has(k)) return put(thumbs.get(k));
  queue.push(() => { const c = document.createElement('canvas'); c.width = c.height = s; const d = C.norm(def); try { C.draw(c.getContext('2d'), d, s / 2, s / 2, s / 2 / (C.extent(d) + 0.08), 1.2, { max: Math.min(220, s), q: d.layers.some((l) => l.kind === 'grid') ? 'game' : 'lo' }); } catch (e) { /* ignore */ } thumbs.set(k, c); put(c); });
  if (!qt) qt = setTimeout(run, 0);
}
const queue = []; let qt = 0;
function run() { qt = 0; const t0 = performance.now(); while (queue.length && performance.now() - t0 < 12) queue.shift()(); if (queue.length) qt = setTimeout(run, 16); }
function live(cv, def, opts = {}) { // aperçu animé : 30 images/s au plus, seulement s'il est visible
  const d = C.norm(def); let raf = 0, vis = true, last = 0, t0 = performance.now(), dead = false;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(step); }) : null; if (io) io.observe(cv);
  function step(now) {
    raf = 0; if (dead || !cv.isConnected) return stop(); if (!vis || document.hidden || (opts.on && !opts.on())) { setTimeout(() => { if (!raf && !dead) raf = requestAnimationFrame(step); }, 300); return; }
    raf = requestAnimationFrame(step); if (now - last < 33) return; last = now;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); C.draw(x, d, w / 2, h / 2, Math.min(w, h) / 2 / (C.extent(d) + 0.08), (now - t0) / 1000, { max: opts.max || 300, q: 'game' });
  }
  function stop() { dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; if (io) io.disconnect(); }
  raf = requestAnimationFrame(step); return stop;
}

export function mount(page, api) {
  const st = make('style'); st.textContent = CSS; document.head.append(st);
  const ZN = api.zn, root = make('div', 'sh'), body = make('div', 'sh-body'); root.append(body); page.append(root);
  let items = ZN.cached(), packsBox = null, heroStop = null, loaded = false;
  const visible = () => !page.classList.contains('hm-off');
  const rar = (d) => RAR[Math.max(0, Math.min(4, d.rar | 0))];

  function state(it) { return ZN.owns(it.id) ? (ZN.equippedOn(ZN.tierOf(it.id)) === it.id ? 'eq' : 'own') : 'buy'; }
  function buyBtn(it, after) {
    const s = state(it), b = make('button', 'sh-buy' + (s === 'own' ? ' own' : s === 'eq' ? ' eq' : ''));
    if (s === 'buy') b.append(document.createTextNode('Acheter · '), ZN.amount(it.price, 18)); else b.textContent = s === 'eq' ? '✓ Équipé (retirer)' : 'Équiper';
    b.addEventListener('click', (e) => { e.stopPropagation(); act(it, after); }); return b;
  }
  function act(it, after) {
    const s = state(it);
    if (s === 'buy') return confirmBuy(it, after);
    if (s === 'own') { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); api.toast(`« ${it.def.name} » remplace ${api.tierName(it.def.tier)} en partie`); api.vib && api.vib(12); }
    else { ZN.equip(it.id, false); api.skins(); api.toast('Apparence d\'origine rétablie'); }
    render(); if (after) after();
  }
  function confirmBuy(it, after) {
    if (ZN.balance() < it.price) { const m = sheet('Pas assez de ZN'); m.body.append(make('p', 'sh-p', `Il te faut ${fmt(it.price)} ZN, tu en as ${fmt(ZN.balance())}. Les ZN sont rares : ils se gagnent en jeu (bientôt) ou s'achèteront ici.`)); const g = make('button', 'shx-ghost', 'Voir les recharges'); g.addEventListener('click', () => { m.close(); offersBox && offersBox.scrollIntoView({ behavior: 'smooth' }); }); m.body.append(g); return; }
    const m = sheet('Confirmer l\'achat'); const pv = make('div', 'shx-pv'); pv.style.setProperty('--c', rar(it.def)[1]); const cv = make('canvas'); pv.append(cv); m.body.append(pv, make('div', 'shx-nm', esc(it.def.name)));
    const stop = live(cv, it.def); m.onClose(stop);
    m.body.append(make('p', 'sh-p', `Remplace ${esc(api.tierName(it.def.tier))} dans tes parties. Purement visuel : la taille, le poids et les points ne changent pas.`));
    const row = make('div', 'shx-row'), no = make('button', 'shx-ghost', 'Annuler'), ok = make('button', 'sh-buy'); ok.append(document.createTextNode('Payer '), ZN.amount(it.price, 18));
    no.addEventListener('click', () => m.close()); ok.addEventListener('click', () => { const r = ZN.buy(it); m.close(); if (r === 'ok') { win(it); render(); if (after) after(); } else api.toast(r === 'poor' ? 'Pas assez de ZN' : 'Déjà à toi'); });
    row.append(no, ok); m.body.append(row);
  }
  function win(it) { // célébration
    api.vib && api.vib([20, 50, 30, 60, 40]); api.sfx && api.sfx('rare');
    const w = make('div', 'shx-win'), cv = make('canvas'); w.append(cv, make('h3', '', 'ACQUIS !'), make('div', 'shx-nm', esc(it.def.name)));
    for (let i = 0; i < 26; i++) { const p = make('i', 'p'), a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 160; p.style.setProperty('--x', Math.cos(a) * r + 'px'); p.style.setProperty('--y', Math.sin(a) * r + 'px'); p.style.animationDelay = (Math.random() * 0.25) + 's'; w.append(p); }
    const row = make('div', 'shx-row'); row.style.width = 'min(86vw,360px)'; const later = make('button', 'shx-ghost', 'Plus tard'), eq = make('button', 'sh-buy', 'Équiper maintenant');
    const stop = live(cv, it.def, { max: 320 }); const close = () => { stop(); w.remove(); };
    later.addEventListener('click', close); eq.addEventListener('click', () => { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); close(); render(); api.toast('Équipé !'); }); row.append(later, eq); w.append(row); document.body.append(w);
  }
  function sheet(title) {
    const m = make('div', 'shx'), top = make('div', 'shx-top'), x = make('button', '', '✕'), b = make('div', 'shx-body'); top.append(make('b', '', esc(title)), x); m.append(top, b); document.body.append(m);
    const offs = []; const close = () => { offs.forEach((f) => f()); m.remove(); }; x.addEventListener('click', close);
    return { el: m, body: b, close, onClose: (f) => offs.push(f) };
  }
  function detail(it) {
    const m = sheet('Astre ZN'), [rn, rc] = rar(it.def), pv = make('div', 'shx-pv'), cv = make('canvas'); pv.style.setProperty('--c', rc); pv.append(cv);
    m.body.append(pv, make('div', 'shx-nm', esc(it.def.name)), make('div', 'shx-rr', rn.toUpperCase() + ' · ' + '★'.repeat(it.def.rar)));
    m.onClose(live(cv, it.def, { max: 360 }));
    if (it.def.desc) m.body.append(make('p', 'sh-p', esc(it.def.desc)));
    const f = make('div', 'shx-f'); f.innerHTML = `<div>Remplace<b>${esc(api.tierName(it.def.tier))}</b></div><div>Rang<b>${(it.def.tier | 0) + 1}</b></div><div>Prix<b>${fmt(it.price)} ZN</b></div>`; m.body.append(f);
    const holder = make('div'); const draw = () => { holder.textContent = ''; holder.append(buyBtn(it, draw)); }; draw(); m.body.append(holder);
    if (ZN.owns(it.id) && api.sandbox) { const t = make('button', 'shx-ghost', '🧪 Essayer dans le bac à sable'); t.addEventListener('click', () => { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); m.close(); api.sandbox(); }); m.body.append(t); }
    m.body.append(make('p', 'sh-p', 'Purement visuel : l\'astre garde la taille, le poids et les points de son rang. Équiper une autre apparence sur ce rang (Codex, Observatoire…) remplace celle-ci.'));
  }
  // ---------- admin : modifier la boutique ----------
  function editor() {
    const m = sheet('Modifier la boutique'); let L = items.map((x) => ({ id: x.id, def: x.def, price: x.price, tag: x.tag || '', featured: !!x.featured, enabled: true }));
    const list = make('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    const draw = () => {
      list.textContent = '';
      L.forEach((it, i) => {
        const e = make('div', 'shx-ed'), l1 = make('div', 'l'), cv = make('canvas'); thumb(cv, it.def, 54); l1.append(cv, make('b', '', esc(it.def.name) + `<br><small style="opacity:.6">${esc(api.tierName(it.def.tier))}</small>`));
        const up = make('button', '', '↑'), dn = make('button', '', '↓'), del = make('button', '', '🗑'); up.onclick = () => { if (i) { L.splice(i - 1, 0, L.splice(i, 1)[0]); draw(); } }; dn.onclick = () => { if (i < L.length - 1) { L.splice(i + 1, 0, L.splice(i, 1)[0]); draw(); } }; del.onclick = () => { L.splice(i, 1); draw(); }; l1.append(up, dn, del);
        const l2 = make('div', 'l'), pr = make('input'), tg = make('input'), ft = make('button', it.featured ? 'on' : '', '★ À la une'); pr.type = 'number'; pr.min = 1; pr.value = it.price; pr.oninput = () => { it.price = Math.max(1, Math.min(1000000, Math.round(+pr.value) || 1)); }; tg.type = 'text'; tg.maxLength = 24; tg.placeholder = 'Étiquette (Nouveau, Limité…)'; tg.value = it.tag; tg.oninput = () => { it.tag = tg.value; };
        ft.onclick = () => { const v = !it.featured; L.forEach((x) => (x.featured = false)); it.featured = v; draw(); }; l2.append(make('span', '', 'ZN'), pr, ft); e.append(l1, l2, tg); list.append(e);
      });
      if (!L.length) list.append(make('p', 'sh-p', 'Boutique vide.'));
    };
    const add = make('button', 'shx-ghost', '+ Ajouter un astre de mon Atelier');
    add.addEventListener('click', () => {
      const A = api.atelier().filter((a) => !L.some((x) => x.id === a.id.toLowerCase().replace(/[^a-z0-9_-]/g, ''))); if (!A.length) return api.toast('Tous tes astres sont déjà en boutique (crée-en à l\'Atelier)');
      const p = sheet('Choisir un astre'); const g = make('div', 'sh-g'); p.body.append(g);
      for (const a of A) { const c = make('button', 'sh-c'), cv = make('canvas'); c.style.setProperty('--c', rar(a.def)[1]); thumb(cv, a.def, 118); c.append(cv, make('b', '', esc(a.def.name))); c.addEventListener('click', () => { L.push({ id: a.id.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'a' + Date.now(), def: C.norm(a.def), price: (a.def.rar | 0) >= 4 ? 1200 : (a.def.rar | 0) >= 3 ? 600 : 300, tag: 'Nouveau', featured: false, enabled: true }); p.close(); draw(); }); g.append(c); }
    });
    const pub = make('button', 'shx-go', 'Publier pour tous les joueurs');
    pub.addEventListener('click', async () => { pub.disabled = true; try { await api.call('admin_shop_set', { p_items: L }); items = await ZN.catalog(); api.toast('Boutique publiée'); m.close(); render(); } catch (e) { api.toast('Échec : ' + e.message); pub.disabled = false; } });
    m.body.append(make('p', 'sh-p', 'Ordre, prix, étiquette et astre « À la une ». Les modifications ne sont visibles qu\'après « Publier ». Un joueur garde pour toujours un astre déjà acheté.'), list, add, pub); draw();
  }

  // ---------- page ----------
  let offersBox = null;
  function render() {
    if (heroStop) { heroStop(); heroStop = null; } const sc = body.scrollTop; for (const ch of [...body.children]) if (ch !== packsBox) ch.remove();
    // portefeuille
    const w = make('div', 'sh-wal'), mid = make('div'), n = make('b', 'zn-n', fmt(ZN.balance())); mid.append(n, make('small', '', 'ZN · matière toxique cristallisée, très rare')); w.append(ZN.icon(46), mid);
    w.append(make('div', 'v', `${fmt(api.dust())}<small><br>Voidium</small>`)); body.append(w);
    if (api.isAdmin()) { const a = make('div', 'sh-adm'), e = make('button', '', '✏️ Modifier la boutique'), g = make('button', '', '+1 000 ZN (admin)'); e.onclick = editor; g.onclick = () => { ZN.add(1000, 'Admin'); render(); }; a.append(e, g); body.append(a); }
    // à la une
    const feat = items.find((x) => x.featured) || items[0];
    if (feat) {
      const [rn, rc] = rar(feat.def), h = make('div', 'sh-hero'), cv = make('canvas'); h.style.setProperty('--c', rc); h.append(cv, make('span', 'tg', 'À LA UNE'), make('div', 'nm', esc(feat.def.name)), make('div', 'sb', `${rn} · ${'★'.repeat(feat.def.rar)} · remplace ${esc(api.tierName(feat.def.tier))}`), buyBtn(feat));
      h.addEventListener('click', () => detail(feat)); body.append(h); heroStop = live(cv, feat.def, { max: 280, on: visible });
    }
    // astres ZN
    body.append(make('div', 'sh-h', `<b>Astres ZN</b><small>${items.length} astre${items.length > 1 ? 's' : ''} uniques</small><i></i>`));
    if (!items.length) body.append(make('p', 'sh-p', loaded ? 'La boutique est vide pour le moment.' : 'Chargement de la boutique…'));
    const g = make('div', 'sh-g'); body.append(g);
    for (const it of items) {
      const [rn, rc] = rar(it.def), c = make('button', 'sh-c'), cv = make('canvas'); c.style.setProperty('--c', rc); thumb(cv, it.def, 118);
      c.append(cv, make('b', '', esc(it.def.name)), make('span', 'rr', rn.toUpperCase()), make('small', '', 'Remplace ' + esc(api.tierName(it.def.tier))));
      const pr = make('div', 'pr'), s = state(it); if (s === 'buy') pr.append(ZN.amount(it.price, 16)); else pr.append(make('span', 'ok', s === 'eq' ? '✓ ÉQUIPÉ' : '✓ À TOI')); c.append(pr);
      if (it.tag && s === 'buy') c.append(make('span', 'tg', esc(it.tag).toUpperCase()));
      c.addEventListener('click', () => { api.sfx && api.sfx(); detail(it); }); g.append(c);
    }
    // packs (Voidium)
    body.append(make('div', 'sh-h', '<b>Packs</b><small>en Voidium</small><i></i>'));
    if (!packsBox) { packsBox = make('div'); body.append(packsBox); api.mountPacks(packsBox); } else body.append(packsBox);
    // décors (Voidium)
    body.append(make('div', 'sh-h', '<b>Décors</b><small>l\'ambiance de ta cuve</small><i></i>'));
    const th = make('div', 'sh-th'); body.append(th);
    for (const t of api.themes.list()) { const c = make('div', t.on ? 'on' : ''); c.append(api.themes.preview(t.th, 160, 84), make('b', '', esc(t.n))); const b = make('button', '', t.on ? 'Équipé' : t.own ? 'Équiper' : `Acheter · ${fmt(t.cost)} Voidium`); b.addEventListener('click', () => { if (t.on) return; const r = api.themes.use(t.id); api.toast(r === 'ok' ? (t.own ? 'Décor équipé' : 'Décor acheté et équipé') : r === 'poor' ? 'Pas assez de Voidium' : ''); render(); }); c.append(b); th.append(c); }
    // recharges ZN (argent réel, pas encore ouvert)
    offersBox = make('div', 'sh-h', '<b>Recharger des ZN</b><small>bientôt</small><i></i>'); body.append(offersBox);
    body.append(make('div', 'sh-soon', '🔒 <span>Le paiement n\'est <b>pas encore ouvert</b>. Les prix sont indicatifs ; aucun achat ne peut être effectué pour l\'instant.</span>'));
    const of = make('div', 'sh-of'); body.append(of);
    ZN.OFFERS.forEach((o, i) => {
      const c = make('div', 'sh-o'), stk = make('div', 'st'); for (let k = 0; k <= Math.min(4, i); k++) stk.append(ZN.icon(26 + (k === Math.floor(Math.min(4, i) / 2) ? 12 : 4)));
      c.append(stk, ZN.amount(o.zn, 0), make('small', '', o.n)); if (o.bonus) c.append(make('span', 'bn', o.bonus + ' offerts')); if (o.hot) c.append(make('span', 'hot', o.hot.toUpperCase()));
      const b = make('button', 'eur', o.eur); b.addEventListener('click', () => { const m = sheet('Bientôt disponible'); m.body.append(make('div', 'shx-nm', `${fmt(o.zn)} ZN`), make('p', 'sh-p', `Le paiement n'est pas encore ouvert : aucun débit n'a été effectué. Quand il le sera, cette offre (${esc(o.n)}, ${o.eur}) créditera ${fmt(o.zn)} ZN sur ton compte.`)); const k = make('button', 'shx-ghost', 'Compris'); k.onclick = m.close; m.body.append(k); }); c.append(b); of.append(c);
    });
    body.append(make('p', 'sh-p', 'Les ZN se gagneront aussi en jeu, très rarement (records, classement, évènements).'));
    body.scrollTop = sc;
  }
  render();
  ZN.catalog().then((L) => { loaded = true; items = L; render(); }).catch(() => { loaded = true; });
  ZN.onChange(() => { if (visible()) render(); });
  window.addEventListener('critical:admin', () => render()); // le statut admin arrive du serveur après l'ouverture
  let lastZ = -1, lastD = -1;
  return {
    refresh() { // appelé souvent par l'accueil : on ne redessine que si un solde a changé
      const z = ZN.balance(), d = api.dust(); if (z === lastZ && d === lastD) return; lastZ = z; lastD = d;
      const w = body.querySelector('.sh-wal'); if (!w) return; w.querySelector('.zn-n').textContent = fmt(z); w.querySelector('.v').innerHTML = `${fmt(d)}<small><br>Voidium</small>`;
    },
    open(id) { const it = items.find((x) => x.id === id); if (it) detail(it); },
  };
}
