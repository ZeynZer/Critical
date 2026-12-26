import { reveal, enableDismiss } from './motion.js';
import { skyDecoded } from './scenery.js';
// Critical — coquille de l'application : écran de démarrage, réglages, messages, et branchement des modules.
import * as A from './audio.js';
import {openProblems} from './problemui.js';
import {levels} from './problems.js';
import * as MINE from './mine.js';
import * as QS from './quests.js';
import * as RANK from './rank.js';
import * as BANNER from './banner.js';
import * as HOME from './home.js';

import * as STUTO from './shoptuto.js';
import * as GOALS from './goals.js';
import * as ADMIN from './admin.js';
import * as INSTALL from './install.js';
import * as TELE from './telemetry.js';
import * as COLL from './collection.js';
import * as CHP from './challenges.js';
import * as VOID from './voidium.js';
import * as EVENT from './event.js';
import { equipable, CAT } from './catalog.js';
import * as VOY from './voyage.js';
import * as OBSA from './obsart.js';
import * as CRAFT from './craft.js';
import * as ZN from './zn.js';
import * as SHOP from './shop.js';
import * as PASS from './pass.js';
import { ACCENTS } from './style.js';
import * as PACKUI from './packui.js';
import * as CLOUD from './cloud.js';
import * as LQ from './liquid.js';

const $ = (s) => document.querySelector(s);
const KEY = 'critical.v1';
const S = { sfx: true, mus: true, vib: true, quick: false, lq: false, lqa: false, lqp: false, lqf: false, fx: '', lq2: true };
try { Object.assign(S, (JSON.parse(localStorage.getItem(KEY) || '{}').set) || {}); } catch (e) { /* stockage indisponible */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ set: S })); } catch (e) { /* ignore */ } };
const vib = (p) => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* ignore */ } };
let toastT = 0;
const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const refresh = () => HOME.update({ dust: MINE.dust(), daily: MINE.daily(), codex: MINE.codexN(), themes: MINE.themeStat(), level: { ...MINE.levelInfo(), pass: PASS.pending() }, goals: GOALS.summary() });

// son : débloqué par le premier geste (l'écran de démarrage en demande un) ; mise en veille et reprise gérées par audio.js
A.setSfx(S.sfx); A.setMusic(S.mus);
['pointerdown', 'pointerup', 'click'].forEach((ev) => document.addEventListener(ev, () => { A.init(); A.resume(); }, { passive: true }));
document.addEventListener('pointerdown', () => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (e) { /* non supporté (iOS, bureau) : la consigne CSS prend le relais */ } }, { once: true });

// réglages
const tap = (id, f) => $(id).addEventListener('click', () => { A.ui(); vib(9); f(); });
tap('#o-prof', () => { $('#m-settings').classList.remove('on'); RANK.openMyProfile(); });
tap('#o-save', () => { $('#m-settings').classList.remove('on'); CLOUD.open(toast); });
tap('#o-install', () => { $('#m-settings').classList.remove('on'); INSTALL.show(); });
tap('#b-set2', () => { $('#o-admin').hidden = !RANK.isAdmin(); $('#o-install').hidden = !INSTALL.canInstall(); $('#o-name').textContent = RANK.name() || 'Choisir un pseudo'; $('#o-tele').checked = TELE.enabled(); $('#o-sfx').checked = S.sfx; $('#o-mus').checked = S.mus; $('#o-vib').checked = S.vib; $('#o-gh').checked = MINE.ghostOn(); $('#o-quick').checked = S.quick; $('#o-lqw').hidden = false; $('#o-lq').checked = S.lq2 !== false; $('#o-lqaw').hidden = !RANK.isAdmin(); $('#o-lqpw').hidden = !RANK.isAdmin(); $('#o-lqp').checked = !!S.lqp; $('#o-lqp').disabled = !LQ.supported(); $('#o-lqa').checked = !!S.lqa; $('#o-lqa').disabled = !LQ.supported(); $('#o-lq').disabled = !LQ.supported(); { const t = MINE.themeList().find((x) => x.on); $('#o-thn').textContent = t ? t.n : ''; } $('#m-settings').classList.add('on'); });
tap('#o-close', () => $('#m-settings').classList.remove('on'));
tap('#o-theme', () => { $('#m-settings').classList.remove('on'); openThemes(); });
$('#o-sfx').onchange = (e) => { S.sfx = e.target.checked; A.setSfx(S.sfx); save(); };
$('#o-mus').onchange = (e) => { S.mus = e.target.checked; A.setMusic(S.mus); save(); };

$('#o-quick').onchange = (e) => { S.quick = e.target.checked; save(); };
const lqApply = () => { // verre liquide : réservé à l'administrateur ; Full Glass (console admin) active tout d'un coup
  const ad = RANK.isAdmin() && LQ.supported(), fu = ad && !!S.lqf, v = LQ.supported() && (S.lq2 !== false || fu); // verre liquide (cases Réserve et Suivant) : pour tous, activé par défaut
  MINE.setReal(RANK.isAdmin() && S.real !== false); // astres réalistes (js/real.js) : administrateur seulement, désactivables dans la console
  MINE.setTestFx(S.fx, RANK.isAdmin()); // banc d'effets (console admin › Shaders) : jamais chez les joueurs
  LQ.setOn(v); LQ.tabBar(v && !fu); LQ.setFull(fu); LQ.setOrbs(ad && !!S.lqa); LQ.setPane(ad && (!!S.lqp || !!S.lqf));
}; // verre liquide : réservé à l'administrateur pour l'instant
$('#o-lqp').onchange = (e) => { S.lqp = e.target.checked; save(); lqApply(); toast(S.lqp ? 'Cuve en verre liquide activée' : 'Cuve en verre liquide désactivée'); };
$('#o-lqa').onchange = (e) => { S.lqa = e.target.checked; save(); lqApply(); toast(S.lqa ? 'Astres en verre liquide activés' : 'Astres en verre liquide désactivés'); };
$('#o-lq').onchange = (e) => { S.lq2 = e.target.checked; save(); lqApply(); toast(S.lq2 ? 'Verre liquide activé' : 'Verre liquide désactivé'); };
$('#o-tele').onchange = (e) => TELE.setEnabled(e.target.checked);
$('#o-gh').onchange = (e) => MINE.setGhost(e.target.checked);
$('#o-vib').onchange = (e) => { S.vib = e.target.checked; save(); vib([14, 40, 14]); };

// modules (chacun ajoute ses boutons au menu, home.js les met en page)
TELE.init(); TELE.ev('boot_ms', performance.now());
CLOUD.init({ secret: RANK.secretKey, busy: () => !MINE.canNotify() }); // sauvegarde cloud silencieuse (progression retrouvable avec un code)
MINE.init({ tele: TELE.run, eloReport: RANK.eloReport, goal: (n, d) => { GOALS.event(n, d); TELE.goal(n, d); }, back: () => { if (!MINE.isNew()) setTimeout(() => {
  if (tutoReady() && MINE.stats().firstFinish) INSTALL.maybe(HOME.hint);
  else if (tutoReady()) HOME.hint();
}, 700); }, vib, toast, today, time: (sec) => { QS.time(); RANK.reportTime(sec); }, track: QS.track, quests: QS.html, refresh, submit: RANK.submit, rank: RANK.open, challenge: RANK.challenge, challengeCancel: RANK.challengeCancel, name: RANK.name, rival: RANK.rival, runOf: RANK.runOf, askName: RANK.askName, named: () => !!RANK.name(), online: RANK.ready });
RANK.init({ banner: (def, o) => BANNER.mount(def, { ...bnOpts, ...o }), view: MINE.viewCard, level: () => MINE.levelInfo().level, unlockLv: () => { const L = MINE.levelInfo(); return Math.max(L.level, L.oldLv); }, oldLv: () => MINE.levelInfo().oldLv, replay: MINE.openReplay, invite: MINE.inviteDuel, joinDuel: MINE.joinDuel, canNotify: MINE.canNotify, track: (...a) => { QS.track(...a); if (a[0] === 'likes') GOALS.event('like'); }, receive: (d, x, note, pack, n) => { if (d) MINE.grant(d, note || 'Cadeau'); if (x) MINE.giveXp(x); if (pack && n) MINE.packAdd(pack, n); toast('Cadeau reçu : ' + [d && d.toLocaleString('fr-FR') + ' Voidium', x && x + ' XP', pack && n && `${n} pack${n > 1 ? 's' : ''}`].filter(Boolean).join(' + ') + (note ? ' · ' + note : '')); }, toast, vib, today, astres: MINE.astres, astreInfo: MINE.astreInfo, paint: MINE.paintAstre, codexN: MINE.codexN, tierName: MINE.tierName, local: MINE.localStats }); RANK.whenNamed(MINE.rankLine);
const problem = () => openProblems({
  paint:MINE.paintAstre, name:MINE.tierName, color:t=>MINE.BODIES[t][1], track:TELE.ev, refresh,
  done:MINE.problemsDone, save:MINE.completeProblem
});
const menu = $('#s-title .menu');
for (const [id, label, sub, f] of [['b-goals', 'Défis', ' ', GOALS.open], ['b-sandbox', 'Bac à sable', 'Tous tes astres, sans limite', MINE.openSandbox], ['b-daily', 'Défi du jour', ' ', MINE.openDaily], ['b-problem', 'Problème', 'Bêta', problem], ['b-bowl', 'Soupe astrale', 'Cuve arrondie', MINE.openBowl], ['b-blitz', 'Blitz', 'Chrono · tempo', MINE.openBlitz], ['b-themes', 'Thèmes', 'Change le décor', MINE.openThemes], ['b-codex', 'Codex', '', MINE.openCodex], ['b-profile', 'Profil', '', RANK.openMyProfile]]) {
  const b = document.createElement('button'); b.id = id; b.className = 'big glass'; b.innerHTML = `<span>${label}</span>` + (sub ? `<small>${sub}</small>` : ''); menu.appendChild(b); b.addEventListener('click', () => { A.ui(); vib(9); f(); });
}
QS.init({ today, grant: MINE.grant, toast, vib, playtime: MINE.playtime, giveTheme: MINE.giveTheme, themeName: MINE.themeName });
GOALS.init({ pack: MINE.packAdd, grant: MINE.grant, xp: MINE.giveXp, level: () => { const L = MINE.levelInfo(); return Math.max(L.level, L.oldLv); }, toast, vib, sfx: A.ui, changed: refresh });
let packs = null;
// Observatoire : apparences découvertes au télescope, utilisées dans la partie (un skin de collection équipé sur le même rang les remplace)
// Apparences hors collection : Observatoire (obsart.js), Atelier d'astres (craft.js), astres ZN de la Boutique (zn.js) ; un seul par rang : le dernier équipé gagne
let obsKeys = Object.keys(OBSA.skinMap());
const applySkins = () => MINE.setObsSkins({ ...OBSA.skinMap(), ...CRAFT.skinMap(), ...ZN.skinMap() });
applySkins();
const clearTier = (t, keep) => { // retire les autres apparences hors collection de ce rang
  if (keep !== 'obs') { const S = OBSA.state(); if (S.eq[t]) { delete S.eq[t]; OBSA.save(); obsKeys = Object.keys(OBSA.skinMap()); } }
  if (keep !== 'craft') { const K = CRAFT.state(); if (K.eq[t]) { delete K.eq[t]; CRAFT.save(K); } }
  if (keep !== 'zn') ZN.unequipTier(t);
};
window.addEventListener('critical:skin', (e) => { const t = e.detail && e.detail.tier; if (t == null) return; clearTier(t, ''); applySkins(); });
const obsSet = (m) => { const now = Object.keys(m || {}); for (const t of now) if (!obsKeys.includes(t)) clearTier(t, 'obs'); obsKeys = now; applySkins(); };
// Atelier partagé : les joueurs choisis par l'admin (RANK.canCraft) recopient leur bibliothèque sur le serveur ; l'admin y voit « Créés par … ».
let craftT = 0; const craftSync = (now) => { clearTimeout(craftT); craftT = setTimeout(() => { if (!RANK.canCraft() || RANK.isAdmin()) return; RANK.admin('craft_sync', { p_items: CRAFT.state().items.map(({ id, def }) => ({ id, def })) }).catch(() => {}); }, now ? 0 : 2500); };
const openAtelier = () => import('./atelier.js').then((W) => W.open({ toast, vib, tierName: MINE.tierName, sandbox: MINE.openSandbox, applied: applySkins, equipped: (t) => { clearTier(t, 'craft'); applySkins(); }, synced: craftSync, others: RANK.isAdmin() ? () => RANK.admin('admin_crafted') : null })).catch(() => toast('Atelier indisponible'));
const openObs = () => import('./obs.js').then((O) => O.open({ toast, vib, today, sfx: { select: A.select, fuse: () => A.fuse(2, 3), boom: () => A.boom(3), chime: () => A.chime(6), rare: A.rare }, dust: () => MINE.packInfo().dust, spend: MINE.spend, grant: MINE.grant, xp: MINE.giveXp, pack: MINE.packAdd, setSkins: obsSet })).catch(() => toast('Observatoire indisponible'));
// Bannières (js/banner.js) : actions communes, puis affichage sur les pages (liste gardée pour l'ouverture hors connexion)
const goTab = (i) => { RANK.leave(); const b = document.querySelectorAll('.hm-tab')[i]; if (b) b.click(); };
const bnGo = (k, a) => { const tab = { social: 0, play: 1, shop: 2, codex: 3, goals: 4 }[k]; a = String(a || '').trim();
  if (tab !== undefined) goTab(tab); else if (k === 'pass') { RANK.leave(); PASS.open(); } else if (k === 'bowl') { RANK.leave(); MINE.openBowl(); } else if (k === 'blitz') { RANK.leave(); MINE.openBlitz(); } else if (k === 'daily') { RANK.leave(); MINE.openDaily(); }
  else if (k === 'profile') { if (a) RANK.visit(a); } else if (k === 'msg') { if (a) toast(a); } else if (k === 'url') { if (/^https:\/\//i.test(a)) window.open(a, '_blank', 'noopener,noreferrer'); } else if (k === 'copy' && a) { (navigator.clipboard ? navigator.clipboard.writeText(a) : Promise.reject()).then(() => toast('Copié : ' + a), () => toast(a)); } };
const bnSnd = (n) => ({ ui: A.ui, chime: () => A.chime(6), star: () => A.star(1), ping: A.ping, fuse: () => A.fuse(2, 3), rare: () => A.rare(3), win: A.win, boom: () => A.boom(3) }[n] || (() => {}))();
const bnOpts = { paint: MINE.paintAstre, snd: bnSnd, vib, go: bnGo };
const bnDraw = (l) => { const pg = document.querySelectorAll('.hm-pg'); if (pg.length) BANNER.mountPages(l, { social: pg[0], play: pg[1], shop: pg[2], codex: pg[3], goals: pg[4] }, bnOpts); };
let bnSig = ''; const bnLoad = () => { if (RANK.ready()) RANK.banners().then((l) => { const s = JSON.stringify(l || []); if (s === bnSig) return; bnSig = s; try { localStorage.setItem('critical.banners.v1', s); } catch (e) { /* ignore */ } bnDraw(l || []); }).catch(() => {}); };
const openBanners = () => import('./bannered.js').then((B) => B.open({ call: RANK.admin, toast, vib, tierName: MINE.tierName, bn: bnOpts, done: () => { bnLoad(); RANK.refreshBoard(); } })).catch(() => toast('Atelier de bannières indisponible'));
const adm = ADMIN.mount({ banners: openBanners,  real: { get: () => S.real !== false, set: (v) => { S.real = !!v; save(); lqApply(); } }, obs: openObs, atelier: openAtelier, replay: MINE.openReplay, voyage: () => VOY.open({ toast, vib, snd: { boom: A.boom, fuse: A.fuse, select: A.select } }), fx: { list: () => [...MINE.FX_LIST, ...Object.entries(LQ.POST).map(([k, v]) => [k, v[0], v[1], 'shader'])], get: () => S.fx || '', set: (n) => { S.fx = n; save(); lqApply(); }, sandbox: () => { MINE.openSandbox(); } }, glass: { supported: LQ.supported, full: () => !!S.lqf, setFull: (v) => { S.lqf = !!v; save(); lqApply(); } }, bot: { watch: MINE.botWatch }, call: RANK.admin, toast, vib, tierName: MINE.tierName, paint: MINE.paintAstre, local: { p: () => MINE.adminLocal.packs(3), test: (r) => packs && packs.preview(r), e: () => MINE.adminLocal.eclats(10000), x: () => MINE.adminLocal.xp(1000), u: () => MINE.adminLocal.unlock() } });
tap('#o-admin', () => { $('#m-settings').classList.remove('on'); adm.open(); });
const evColors = Array.from({ length: 13 }, (_, i) => (MINE.BODIES[i] || [0, [200, 200, 255]])[1]);
const ev = EVENT.mount({ call: RANK.call, name: RANK.name, askName: RANK.askName, claim: RANK.eventClaim, colors: evColors, sprite: (t) => { const c = document.createElement('canvas'); MINE.paintAstre(c, t >= 12 ? '12:2' : String(t), 96, false, true); return c; }, accent: (i) => ACCENTS[Math.max(0, Math.min(11, i | 0))].c.join(','), toast, vib, sfx: A.ui });
const packMount = (box) => (packs = PACKUI.mount(box, { info: MINE.packInfo, open: (id) => MINE.packOpen(id), preview: (r, id) => MINE.packOpen(id, true, r), free: MINE.packFree, paintCard: MINE.paintCard, view: MINE.viewCard, buildCard: MINE.buildCard, sfx: { charge: A.packCharge, place: A.packPlace, rise: A.packRise, link: A.packLink, swallow: A.packSwallow, boom: A.packBoom, hit: A.packHit }, vib, toast, quick: () => S.quick, refresh }));
const vdIcon = VOID.icon('vd-ic');
let shopUi = null;
// tutoriel imposé de la Boutique : après la présentation et la partie guidée (nouveaux joueurs), ou au lancement (joueurs déjà là)
const tutoApi = { zn: ZN, shop: () => shopUi, tab: (i) => { const b = document.querySelectorAll('.hm-tab')[i]; if (b) b.click(); }, codexOn: () => COLL.openTab('familles'), toast, vib, sfx: (k) => (k === 'rare' ? A.rare(3) : A.ui()), equipped: (t) => { clearTier(t, 'zn'); applySkins(); } };
const tutoReady = () => !document.getElementById('splash') && !document.documentElement.classList.contains('mn-open') && !MINE.isNew() && !document.querySelector('#bowl-news[open], .modal.on, #ob, .shx, .stu-gift');
const maybeShopTuto = () => { if (STUTO.done() || !tutoReady()) return false; STUTO.maybeStart(tutoApi).catch(() => {}); return true; };
new MutationObserver(() => { if (!STUTO.done() && !document.documentElement.classList.contains('mn-open')) setTimeout(maybeShopTuto, 1200); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
const openThemes = () => SHOP.themesSheet({ list: MINE.themeList, use: MINE.themeUse, preview: MINE.themePreview, toast, sfx: A.ui, dust: () => MINE.packInfo().dust, after: () => { const n = $('#o-thn'); const t = MINE.themeList().find((x) => x.on); if (n) n.textContent = t ? t.n : ''; } });
const goShop = (id) => { const tb = document.querySelectorAll('.hm-tab')[2]; if (tb) tb.click(); if (id && shopUi) setTimeout(() => shopUi.open(id), 80); };
PASS.init({ level: MINE.levelInfo, zn: ZN, grant: MINE.grant, thumb: SHOP.thumb, live: SHOP.live, tierName: MINE.tierName, equip: (id) => { ZN.equip(id, true); clearTier(ZN.tierOf(id), 'zn'); applySkins(); }, vd: () => VOID.icon('ps-vd'), toast, vib, sfx: (k) => (k === 'rare' ? A.rare(3) : k === 'tick' ? A.select() : A.ui()),
  changed: () => { refresh(); if (shopUi && !document.querySelector('.ps')) shopUi.render(); } }); // Pass astral : récompenses par niveau (js/pass.js)
HOME.init({
  skyTheme: MINE.theme,
  problem: () => MINE.problemsDone()+' / '+levels.length+' niveaux résolus',
  daily: MINE.daily, bowl: MINE.bowlInfo, flame: MINE.flame, track: TELE.ev, paint: MINE.paintAstre, sfx: A.ui, levelInfo: MINE.levelInfo, pass: () => PASS.open(), openProfile: RANK.openEditorNow, event: ev, economy: () => VOID.modal(MINE.dust(), MINE.ledger()), goShop: () => goShop(), social: (el) => RANK.mount(el),
  shop: (el) => (shopUi = SHOP.mount(el, { passCard: PASS.card, passSig: PASS.sig, zn: ZN, isAdmin: RANK.isAdmin, call: RANK.admin, toast, vib, sfx: (k) => (k === 'rare' ? A.rare(3) : A.ui()), tierName: MINE.tierName, dust: () => MINE.packInfo().dust, mountPacks: packMount, themes: { list: MINE.themeList, use: MINE.themeUse, preview: MINE.themePreview }, atelier: () => CRAFT.state().items, skins: applySkins, equipped: (t) => { clearTier(t, 'zn'); applySkins(); }, sandbox: MINE.openSandbox, paint: MINE.paintAstre, tuto: () => { const it = shopUi && shopUi.items().find((x) => /lune\s+organique/i.test(x.def.name)); if (it) ZN.revoke(it.id); STUTO.reset(); STUTO.maybeStart(tutoApi, true).catch(() => {}); }, themesOpen: () => openThemes() })),
  collection: (el) => COLL.mount(el, { atelier: { can: RANK.canCraft, open: openAtelier }, tierName: MINE.tierName, shop: (t) => [...ZN.cached(), ...ZN.owned().filter((o) => !ZN.cached().some((c) => c.id === o.id)).map((o) => ({ id: o.id, def: o.def, price: 0 }))].filter((z) => (z.def.tier | 0) === t).map((z) => ({ ...z, own: ZN.owns(z.id), eq: ZN.equippedOn(t) === z.id })), shopThumb: SHOP.thumb, openShop: goShop, fx: { info: MINE.fxInfo, equip: MINE.fxEquip }, frag: { have: MINE.fragments, info: MINE.craftInfo, craft: MINE.craft }, entries: MINE.collectionEntries, paint: MINE.paintAstre, live: MINE.liveAstre, view: MINE.viewCard, skin: { equipable, equip: MINE.equip, of: MINE.skinOf, zn: (t) => ZN.equippedOn(t), znEquip: (id, on) => { ZN.equip(id, on); const t = ZN.tierOf(id); if (on) clearTier(t, 'zn'); applySkins(); } }, themes: { list: MINE.themeList, use: MINE.themeUse, preview: MINE.themePreview }, mountPacks: packMount, toast, vib, sfx: A.ui, icon: vdIcon }),
  challenges: (el) => CHP.mount(el, { goals: { list: GOALS.list, claimGoal: GOALS.claimGoal, claimAll: GOALS.claimAll }, quests: { data: QS.data, claimReward: QS.claimReward, claimAll: QS.claimAll }, daily: { info: MINE.daily, play: MINE.openDaily }, toast, vib, sfx: A.ui, icon: vdIcon }) });
try { bnSig = localStorage.getItem('critical.banners.v1') || ''; if (bnSig) bnDraw(JSON.parse(bnSig)); } catch (e) { bnSig = ''; }
setTimeout(bnLoad, 1500); setInterval(() => { if (!document.hidden && !document.documentElement.classList.contains('mn-open')) bnLoad(); }, 300000);
// l'icône du bouton Profil devient l'astre de profil choisi
const avatar = () => { const d = $('#b-profile'), k = RANK.avatarKey(); if (!d) return; const box = d.querySelector('.hm-sbi') || d; let c = d.querySelector('canvas.hm-av'); if (!MINE.astreInfo(k)) { if (c) c.remove(); const ic = d.querySelector('.hm-ic'); if (ic) ic.style.display = ''; return; } if (!c) { c = document.createElement('canvas'); c.className = 'hm-av'; box.prepend(c); } d.querySelector('.hm-ic').style.display = 'none'; MINE.paintAstre(c, k, 44); };
const pastille = () => HOME.profile(RANK.name(), RANK.avatarKey());
RANK.whenProfile(() => { avatar(); pastille(); }); RANK.whenNamed(() => { MINE.rankLine(); pastille(); }); avatar(); pastille();
refresh();
setTimeout(lqApply, 0); // une fois l'accueil monté
window.addEventListener('critical:admin', () => lqApply()); // le statut admin arrive du serveur après le démarrage

// Le rendu est autonome. Son et plein écran attendent un vrai geste.
A.init();
MINE.warmUp();
const sp = $('#splash');
const inApp = (() => { try { if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('critical.twa', '1'); return sessionStorage.getItem('critical.twa') === '1' || (/Android/i.test(navigator.userAgent) && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches); } catch (e) { return false; } })();
const goFull = () => { const d = document.documentElement; if (!inApp || document.fullscreenElement || !d.requestFullscreen) return; d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* refusé : on réessaiera au prochain appui */ }); };
document.addEventListener('pointerup', goFull, true);
async function enterHome() {
  const logo = document.querySelector('.hm-deck .bh img');
  const ready = [logo?.decode?.(), skyDecoded(), document.fonts?.ready];
  // Une police indisponible ne doit jamais bloquer le démarrage.
  await Promise.race([Promise.allSettled(ready), new Promise(resolve => setTimeout(resolve, 2200))]);
  await new Promise(requestAnimationFrame);
  await reveal();
  sp.remove();
  const visit = () => {
    if (document.hidden) return;
    const change = MINE.ignite();
    if (change?.reward && change.state.count > 1) toast('Jour ' + change.state.count + ' · ' + change.reward[2]);
    if (change?.protectedDay) toast('Série préservée grâce à ta protection');
  };
  visit();
  document.addEventListener('visibilitychange', visit);
  setInterval(visit, 30000);
  TELE.ev('home_ready_ms', performance.now());
  // Un nouveau joueur découvre le bol au retour de la partie guidée.
  const profile = MINE.stats();
  if (MINE.isNew() && !profile.guideStarted) MINE.open();
  if (!profile.bowlNews) {
    const announce = () => {
      if (document.hidden || MINE.busy() || document.querySelector('.modal.on')) return;
      watch.disconnect();
      document.removeEventListener('visibilitychange',announce);
      HOME.announceBowl();
      MINE.markBowlNews();
    };
    const watch = new MutationObserver(announce);
    watch.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    for (const modal of document.querySelectorAll('.modal.on')) watch.observe(modal,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',announce);
    announce();
  } else setTimeout(() => { if (!maybeShopTuto()) HOME.hint(); }, 1400);
}
enterHome();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { /* hors-ligne indisponible */ });

// anti appui involontaire : tout bouton d'une fenêtre ou d'une bannière qui vient d'apparaître reste inerte 0,75 s
// (on martèle l'écran, la fenêtre « Partie terminée » surgit sous le doigt : le tap ne doit rien déclencher)
{
  const ARM = 750, isPanel = (el) => el.nodeType === 1 && (el.classList.contains('modal') || el.id === 'rk-inv');
  const arm = (el) => {
    if (el.matches('.modal')) enableDismiss(el);
    el.classList.add('arming');
    clearTimeout(el._ar);
    el._ar = setTimeout(() => el.classList.remove('arming'), ARM);
  };
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (isPanel(n) && n.classList.contains('on')) arm(n);
          else if (n.parentNode === document.body && n.matches('.ps,.shx,#ev,#im,#obs,#bowl-news')) enableDismiss(n);
          else if (n.parentNode?.id === 'obs' && n.matches('.ob-sheet')) enableDismiss(n);
        }
        continue;
      }
      const el = m.target; if (!isPanel(el)) continue;
      if (m.attributeName === 'class' && el.classList.contains('on') && !(m.oldValue || '').split(' ').includes('on')) arm(el);
      else if (m.attributeName === 'data-s' && el.dataset.s === 'end') arm(el); // résultat d'un duel
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-s'], attributeOldValue: true });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.arming') && e.target.closest('button:not([data-swipe-close])')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
