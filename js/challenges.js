import { printArt } from './atlas.js';
// Critical — page Défis : tout ce qui se gagne en un seul endroit. En haut, ce qui attend d'être récupéré (un seul bouton « Tout récupérer ») ;
// puis aujourd'hui (défi du jour, trois missions), les récompenses de connexion et de temps de jeu, et les objectifs permanents filtrables.
// api : { goals: { list, claimGoal, claimAll }, quests: { data, claimReward, claimAll }, daily: { info(), play() }, toast, vib, sfx, icon }
const KEY = 'critical.chp.v1', make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const CSS = `
.chp{width:100%;text-align:left}
.chp .at-hero{height:clamp(322px,42vh,392px);min-height:max-content}
.chp-day{margin-top:24px;width:62%;max-width:244px}
.chp-day b{font:800 12px var(--disp);letter-spacing:.07em;color:#ffb986;text-transform:uppercase}
.chp-day small{display:block;font:650 clamp(14px,4vw,18px)/1.32 var(--font);margin:7px 0 15px;color:#f7f5ee;text-shadow:0 1px 5px #080f20}
.chp-go,.chp-all,.chp-ok{display:inline-flex;justify-content:center;align-items:center;min-height:44px;background:#ffb27b;color:#261629;font:800 14px var(--font);border-radius:11px;padding:0 16px}
.chp-go::after{content:'→';padding-left:12px;font-size:19px}
.chp-body{padding:0 var(--edge);text-align:left}
.chp-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:53px;margin-bottom:12px}
.chp-top b{font:700 14px/1.3 var(--font);color:#a7e4dc}
.chp-top.none b{color:#acbace;font-weight:500}
.chp-ok,.chp-all{background:#a5e3d8;white-space:nowrap;font-size:13px;padding:0 12px}
.chp-ok:disabled{opacity:.55}
.chp-nav{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff36;gap:5px}
.chp-nav button{position:relative;font:700 clamp(12px,3.55vw,16px) var(--font);min-height:44px;color:#acbace}
.chp-nav .on{color:#ffb27b}
.chp-nav .on::after{content:'';position:absolute;inset:auto 0 -1px;height:3px;background:currentColor}
.chp-it{display:flex;gap:10px;align-items:center;padding:17px 0;border-bottom:1px solid var(--rule)}
.chp-it .tx{flex:1;min-width:0;display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px 10px}
.chp-it b,.chp-it .tx small{grid-column:1/-1}
.chp-it b{font:650 clamp(14px,3.8vw,16px)/1.3 var(--font);color:#f5f3ee}
.chp-it small,.chp-note,.chp-empty,.chp-it em{font:500 12px/1.45 var(--font);color:#acbace}
.chp-note,.chp-empty{margin:18px 0 6px}
.chp-bar{height:4px;background:#26344c;border-radius:4px;overflow:hidden}
.chp-bar i{display:block;height:100%;background:#ffb27b}
.chp-rw{display:grid;justify-items:end;gap:3px;text-align:right;max-width:40%;font:800 12px var(--disp)}
.chp-rw .v{display:flex;align-items:center;gap:5px}
.chp-rw svg{width:17px;height:19px}
.chp-it.done .v{color:#99dbce}
.chp-it.done b{color:#adb8cf}
.chp-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:12px}
.chp-chips button{font:650 12px var(--font);padding:0 9px;min-height:38px;border-radius:8px;color:#aabed8}
.chp-chips .on{background:#26344c;color:#fff4d8}
@media(max-height:700px){.chp .at-hero{height:298px}.chp-day{margin-top:16px;width:66%}.chp-day small{margin:5px 0 10px}.chp-it{padding:13px 0}.chp-top{margin-bottom:3px}}
`;
export function mount(page, api) {
  const st = make('style'); st.textContent = CSS; document.head.appendChild(st);
  let S = { f: 'todo', diff: -1 }; try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ } const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const root = make('div', 'chp'), body = make('div', 'chp-body'); const hero = make('header','at-hero','<h2>Défis</h2>');
  const day = make('div','chp-day');
  hero.prepend(printArt('missions')); hero.append(day);
  root.append(hero, body); page.append(root);
  let armed = 0, section = 0;
  const claimBtn = (txt, f) => { const b = make('button', 'chp-ok', txt); b.disabled = Date.now() < armed; if (b.disabled) setTimeout(() => { b.disabled = false; }, armed - Date.now()); b.addEventListener('click', () => { f(); api.sfx && api.sfx(); render(); }); return b; }; // inerte un instant après l'affichage : pas d'appui involontaire
  function render() {
    body.textContent = ''; const gs = api.goals.list(), qd = api.quests.data(), dy = api.daily.info(), gReady = gs.filter((g) => g.done && !g.claimed).length, qReady = qd.claimable, ready = gReady + qReady;
    day.innerHTML = `<b>${dy.done ? 'Défi réussi' : 'Défi du jour'}</b><small>${esc(dy.txt)}</small>`;
    const go = make('button', 'chp-go', dy.done ? 'Rejouer' : 'Relever le défi');
    go.onclick = () => { api.sfx?.(); api.daily.play(); }; day.append(go);
    const top = make('div', 'chp-top' + (ready ? '' : ' none'));
    top.append(make('b', '', ready ? ready + (ready === 1 ? ' récompense prête' : ' récompenses prêtes') : 'Toutes les récompenses ont été récupérées.'));
    if (ready) {
      const all = make('button', 'chp-all', 'Tout récupérer');
      all.onclick = () => { api.goals.claimAll(); api.quests.claimAll(); render(); };
      top.append(all);
    }
    const nav = make('div','chp-nav');
    ['Missions', 'Fidélité', 'Objectifs'].forEach((label, index) => {
      const b = make('button', section === index ? 'on' : '', label);
      b.setAttribute('aria-pressed',String(section === index));
      b.onclick = () => {
        section = index;
        render();
        body.querySelector('.chp-nav .on').focus({ preventScroll: true });
      };
      nav.append(b);
    });
    body.append(top,nav);
    if (section === 0) {
      qd.quests.forEach((q) => { const it = make('div', 'chp-it' + (q.done ? ' done' : '')); it.style.setProperty('--c', '#ffc247'); it.innerHTML = `<div class="tx"><b>${esc(q.lbl)}</b>${q.done ? '' : `<div class="chp-bar"><i style="width:${Math.round(q.p / q.goal * 100)}%"></i></div><em>${fmt(q.p)} / ${fmt(q.goal)}</em>`}</div><div class="chp-rw"><span class="v">${q.done ? 'Terminé' : '+' + fmt(q.e) + ' ' + api.icon}</span></div>`; body.append(it); });
      body.append(make('p', 'chp-note', qd.bonus ? 'Les trois missions sont terminées. Tu as gagné 1 000 Voidium de bonus.' : 'Termine les trois missions pour gagner 1 000 Voidium de bonus.'));
    } else if (section === 1) {
      // — récompenses de connexion et de temps de jeu
      const rows = [...qd.dayRows.map((r) => ({ t: `Jour ${r.k} joué`, text: r.text, run: () => api.quests.claimReward('d', r.k) })), ...qd.timeRows.filter((r) => r.can).map((r) => ({ t: r.label, text: r.text, run: () => api.quests.claimReward('t', r.s) }))];
      const nxt = qd.timeRows.find((r) => !r.can && !r.done);
      for (const r of rows) { const it = make('div', 'chp-it ready'); it.style.setProperty('--c', '#5dffc0'); it.innerHTML = `<div class="tx"><b>${esc(r.t)}</b><small>${esc(r.text)}</small></div>`; const rw = make('div', 'chp-rw'); rw.append(claimBtn('Récupérer', r.run)); it.append(rw); body.append(it); }
      if (nxt) { const it = make('div', 'chp-it'); it.style.setProperty('--c', '#4df3ff'); it.innerHTML = `<div class="tx"><b>${esc(nxt.label)}</b><small>${esc(nxt.text)}</small><div class="chp-bar"><i style="width:${nxt.pct}%"></i></div><em>${nxt.pct} %</em></div>`; body.append(it); }
      body.append(make('p', 'chp-note', `Tu recevras ${esc(qd.nextDay.text)} au prochain jour de jeu. Aucun jour consécutif requis.`));
    } else {
      // — objectifs
      const fc = make('div', 'chp-chips'); [['ready', `À valider${gReady ? ' (' + gReady + ')' : ''}`], ['todo', 'En cours'], ['done', 'Terminés']].forEach(([k, n]) => { const b = make('button', S.f === k ? 'on' : '', n); b.addEventListener('click', () => { S.f = k; save(); render(); }); fc.append(b); });
      const dc = make('div', 'chp-chips'); ['Tous niveaux', 'Facile', 'Moyen', 'Difficile', 'Légendaire'].forEach((n, i) => { const b = make('button', S.diff === i - 1 ? 'on' : '', n); b.addEventListener('click', () => { S.diff = i - 1; save(); render(); }); dc.append(b); }); body.append(fc, dc);
      let L = gs.filter((g) => (S.f === 'ready' ? g.done && !g.claimed : S.f === 'todo' ? !g.done : g.claimed) && (S.diff < 0 || g.l === S.diff));
      L = L.sort((a, b) => (S.f === 'todo' ? b.prog / b.n - a.prog / a.n : a.l - b.l));
      if (!L.length) body.append(make('div', 'chp-empty', S.f === 'ready' ? 'Rien à valider pour l\'instant.' : S.f === 'todo' ? 'Tout est accompli à ce niveau !' : 'Aucun objectif terminé ici pour l\'instant.'));
      for (const g of L) {
        const it = make('div', 'chp-it' + (g.done && !g.claimed ? ' ready' : '') + (g.claimed ? ' done' : '')); it.style.setProperty('--c', g.col);
        it.innerHTML = `<div class="tx"><b>${esc(g.t)}</b><small>${esc(g.d)}</small>${g.k !== 'e' && !g.done ? `<div class="chp-bar"><i style="width:${Math.round(g.prog / g.n * 100)}%"></i></div><em>${fmt(g.prog)} / ${fmt(g.n)}</em>` : `<em style="color:${g.col}">${esc(g.diff).toUpperCase()}</em>`}</div>`;
        const rw = make('div', 'chp-rw', `<span class="v">+${fmt(g.v)} ${api.icon}</span><small>+${fmt(g.xp)} XP${g.pack ? ' · +1 ' + esc(g.pack) : ''}</small>`); if (g.done && !g.claimed) rw.append(claimBtn('Valider', () => api.goals.claimGoal(g.id))); else if (g.claimed) rw.append(make('small', '', 'Validé'));
        it.append(rw); body.append(it);
      }
    }
  }
  armed = Date.now() + 700; render(); return { refresh() { render(); }, count() { const c = api.quests.data().claimable + api.goals.list().filter((g) => g.done && !g.claimed).length; return c; }, shown() { armed = Date.now() + 700; render(); } };
}
