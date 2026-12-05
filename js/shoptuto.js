// Critical — tutoriel imposé de la Boutique (déc. 2026) : un cadeau de ZN, l'achat guidé de la Lune organique, son équipement,
// puis où la changer (Codex). Les étapes suivent le vrai écran : un voile sombre couvre tout sauf la cible (seule zone touchable).
// État : critical.shoptuto.v1 = { gift: bool, done: bool } (sauvegarde cloud) : le cadeau n'est jamais donné deux fois,
// et un tutoriel interrompu reprend où il en était.
// api : { zn, shop() → interface de la boutique (items, ready, body), tab(i), codexOn(), toast, vib, sfx, tierName }
const KEY = 'critical.shoptuto.v1', TARGET = /lune\s+organique/i;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } };
export const done = () => !!load().done;
export function reset() { store({}); }
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = (f, ms = 20000) => new Promise((res) => { const t0 = performance.now(); const loop = () => { const v = f(); if (v) return res(v); if (performance.now() - t0 > ms) return res(null); setTimeout(loop, 120); }; loop(); });

const CSS = `
.stu{position:fixed;inset:0;z-index:120;pointer-events:none;font-family:var(--font);color:#fff}
.stu .v{position:fixed;background:rgba(2,3,10,.74);pointer-events:auto;transition:all .28s cubic-bezier(.3,1,.4,1)}
.stu .ring{position:fixed;border-radius:24px;box-shadow:0 0 0 2px rgba(190,255,140,.95),0 0 26px 4px rgba(120,255,70,.55);pointer-events:none;transition:all .28s cubic-bezier(.3,1,.4,1);animation:stu-p 1.4s ease-in-out infinite}
@keyframes stu-p{50%{box-shadow:0 0 0 3px rgba(220,255,180,1),0 0 40px 10px rgba(120,255,70,.7)}}
.stu .bub{position:fixed;left:16px;right:16px;max-width:420px;margin:0 auto;padding:14px 16px;border-radius:22px;pointer-events:auto;
  background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.07));border:1px solid rgba(255,255,255,.35);box-shadow:inset 0 1px 1px rgba(255,255,255,.5),0 18px 40px -16px #000;
  -webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);transition:top .28s,bottom .28s;animation:stu-in .35s ease-out}
.stu .bub>b{display:block;font:900 15px var(--disp);margin-bottom:4px}.stu .bub p{margin:0;font-size:13px;line-height:1.45;color:rgba(255,255,255,.88)}
.stu .bub .st{font:800 10px var(--disp);letter-spacing:.18em;color:#b8ff7a;margin-bottom:6px}
.stu .bub button{margin-top:10px;width:100%;height:44px;border-radius:22px;border:1px solid rgba(225,255,205,.78);color:#fff;font:900 14px var(--disp);text-shadow:0 1px 2px rgba(0,50,10,.5);background:linear-gradient(180deg,rgba(200,255,140,.66),rgba(36,176,70,.58));box-shadow:inset 0 1px 1px rgba(255,255,255,.9),0 10px 26px -10px rgba(110,255,60,.85)}
@keyframes stu-in{from{opacity:0;transform:translateY(10px)}}
.stu-gift{position:fixed;inset:0;z-index:121;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;color:#fff;
  background:radial-gradient(70% 50% at 50% 40%,#1d5a14,#020603 78%);animation:stu-in .4s ease-out}
.stu-gift .k{font:900 11px var(--disp);letter-spacing:.3em;color:#c8ff8a}
.stu-gift .ic{position:relative;width:180px;height:180px;display:grid;place-items:center;animation:stu-pop 1s cubic-bezier(.2,1.3,.3,1) both}
.stu-gift .ic::before{content:'';position:absolute;inset:-30%;border-radius:50%;background:repeating-conic-gradient(rgba(150,255,90,.28) 0 6deg,transparent 6deg 18deg);-webkit-mask:radial-gradient(closest-side,#000 30%,transparent);mask:radial-gradient(closest-side,#000 30%,transparent);animation:stu-rot 20s linear infinite}
@keyframes stu-rot{to{transform:rotate(1turn)}}@keyframes stu-pop{from{transform:scale(.2);opacity:0}}
.stu-gift .n{font:900 46px var(--disp);background:linear-gradient(180deg,#f4ffb8,#9dff3a 50%,#2bc43a);-webkit-background-clip:text;background-clip:text;color:transparent;font-variant-numeric:tabular-nums}
.stu-gift p{margin:0;max-width:340px;font-size:14px;line-height:1.5;color:rgba(255,255,255,.85)}
.stu-gift button{margin-top:8px;width:min(86vw,340px);height:52px;border-radius:26px;border:1px solid rgba(225,255,205,.8);color:#fff;font:900 15px var(--disp);text-shadow:0 1px 2px rgba(0,50,10,.5);background:linear-gradient(180deg,rgba(200,255,140,.7),rgba(36,176,70,.6));box-shadow:inset 0 1px 1px #fff,0 12px 30px -10px rgba(110,255,60,.9)}
`;
let running = false;

export async function maybeStart(api, force = false) {
  if (running || (!force && done())) return false;
  const ui = api.shop(); if (!ui) return false;
  await ui.ready();
  const it = ui.items().find((x) => TARGET.test(x.def && x.def.name)); if (!it) return false; // pas (encore) de Lune organique en boutique
  running = true;
  const st = make('style'); st.textContent = CSS; document.head.append(st);
  const S = load(), ZN = api.zn, gift = Math.max(1200, it.price);
  const lay = make('div', 'stu'), V = [0, 1, 2, 3].map(() => make('div', 'v')), ring = make('div', 'ring'), bub = make('div', 'bub'); lay.append(...V, ring, bub);
  let target = null, raf = 0;
  const place = () => { // le voile entoure la cible : elle seule reste touchable
    raf = requestAnimationFrame(place); const W = innerWidth, H = innerHeight; let r = { left: W / 2, top: H / 2, right: W / 2, bottom: H / 2 };
    const el = typeof target === 'function' ? target() : target; if (el && el.isConnected) { const b = el.getBoundingClientRect(), p = 6; r = { left: b.left - p, top: b.top - p, right: b.right + p, bottom: b.bottom + p }; }
    const set = (e, l, t, w, h) => { e.style.left = l + 'px'; e.style.top = t + 'px'; e.style.width = Math.max(0, w) + 'px'; e.style.height = Math.max(0, h) + 'px'; };
    set(V[0], 0, 0, W, r.top); set(V[1], 0, r.bottom, W, H - r.bottom); set(V[2], 0, r.top, r.left, r.bottom - r.top); set(V[3], r.right, r.top, W - r.right, r.bottom - r.top);
    set(ring, r.left, r.top, r.right - r.left, r.bottom - r.top); ring.style.display = el ? '' : 'none';
    const mid = (r.top + r.bottom) / 2; if (mid > H * 0.5) { bub.style.top = 'auto'; bub.style.bottom = (H - r.top + 14) + 'px'; } else { bub.style.bottom = 'auto'; bub.style.top = Math.min(H - 170, r.bottom + 14) + 'px'; }
  };
  const say = (step, title, text, btn) => new Promise((res) => { bub.innerHTML = `<div class="st">${step}</div><b>${title}</b><p>${text}</p>`; if (btn) { const b = make('button', '', btn); b.addEventListener('click', () => res(true)); bub.append(b); } else res(true); });
  const focus = async (find, step, title, text, next, btn) => { target = find; await say(step, title, text, btn); if (btn) return; return until(next, 600000); };
  try {
    api.tab(2); await wait(500);
    // 1. le cadeau (une seule fois)
    if (!S.gift && !ZN.owns(it.id)) {
      await new Promise((res) => {
        const g = make('div', 'stu-gift'), ic = make('div', 'ic'), n = make('div', 'n', '0 ZN'); ic.append(ZN.icon(150));
        g.append(make('div', 'k', 'CADEAU DE BIENVENUE'), ic, n, make('p', '', `Voici des <b>ZN</b>, la matière la plus rare de Critical. Avec, tu vas t'offrir ton premier astre unique : <b>${esc(it.def.name)}</b>.`));
        const b = make('button', '', 'Récupérer et ouvrir la boutique'); b.style.opacity = '0'; b.disabled = true; g.append(b); document.body.append(g);
        api.vib && api.vib([20, 60, 30]); api.sfx && api.sfx('rare');
        const t0 = performance.now(); const count = (t) => { const k = Math.min(1, (t - t0) / 1600); n.textContent = Math.round(gift * (1 - (1 - k) ** 3)).toLocaleString('fr-FR') + ' ZN'; if (k < 1) requestAnimationFrame(count); else { b.disabled = false; b.style.transition = 'opacity .3s'; b.style.opacity = '1'; } }; requestAnimationFrame(count);
        b.addEventListener('click', () => { ZN.add(gift, 'Cadeau de bienvenue'); store({ ...load(), gift: true }); g.remove(); res(); });
      });
    }
    document.body.append(lay); place();
    if (!ZN.owns(it.id)) {
      if (ZN.balance() < it.price) ZN.add(it.price - ZN.balance(), 'Cadeau de bienvenue'); // un tutoriel repris après avoir dépensé le cadeau
      // 2. trouver la carte
      const card = () => ui.body.querySelector(`.sh-c[data-id="${window.CSS && window.CSS.escape ? window.CSS.escape(it.id) : it.id}"]`);
      const c = await until(card, 8000); if (c) c.scrollIntoView({ block: 'center' }); await wait(450);
      await focus(card, 'ÉTAPE 1 SUR 4', esc(it.def.name), 'Touche sa carte pour la découvrir.', () => document.querySelector('.shx [data-tuto="cta"] .sh-buy'));
      // 3. l'acheter
      await wait(700);
      await focus(() => document.querySelector('.shx [data-tuto="cta"] .sh-buy'), 'ÉTAPE 2 SUR 4', 'Achète-la', `Tes ${gift.toLocaleString('fr-FR')} ZN offerts suffisent. Tu peux aussi regarder l'onglet « Dans la cuve » plus tard.`, () => document.querySelector('[data-tuto="pay"]'));
      await wait(400);
      await focus(() => document.querySelector('[data-tuto="pay"]'), 'ÉTAPE 3 SUR 4', 'Confirme', 'Un achat se confirme toujours : rien ne part par erreur.', () => document.querySelector('.shx-win'));
    }
    // 4. admirer, puis équiper
    if (document.querySelector('.shx-win')) {
      target = null; bub.style.display = 'none'; V.forEach((v) => (v.style.background = 'transparent')); await wait(2600); V.forEach((v) => (v.style.background = '')); bub.style.display = '';
      await focus(() => document.querySelector('.shx-win [data-tuto="equip"]'), 'ÉTAPE 4 SUR 4', 'Équipe-la', 'Chaque Lune de tes parties aura cette apparence. Purement visuel : taille, poids et points ne changent pas.', () => !document.querySelector('.shx-win'));
    }
    if (!ZN.equippedOn(ZN.tierOf(it.id))) { ZN.equip(it.id, true); api.equipped && api.equipped(ZN.tierOf(it.id)); }
    document.querySelectorAll('.shx').forEach((x) => x.remove());
    // 5. où la changer : le Codex
    api.tab(3); await wait(700); api.codexOn && api.codexOn();
    const tile = () => document.querySelector('.cx-t.zn.on'); const t = await until(tile, 4000); if (t) t.scrollIntoView({ block: 'center' }); await wait(450);
    await focus(tile, 'C\'EST À TOI', 'Équipée ✓', 'Dans le <b>Codex</b>, un simple toucher change l\'apparence d\'un astre. Lance une partie pour voir ta Lune !', null, 'Terminer');
    store({ ...load(), gift: true, done: true }); api.toast && api.toast('Ta ' + it.def.name + ' t\'attend en partie !'); api.tab(1);
  } finally { cancelAnimationFrame(raf); lay.remove(); st.remove(); running = false; }
  return true;
}
