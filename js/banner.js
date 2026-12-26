// Critical — bannières personnalisables : réglages (P), nettoyage, dessin et gestes. L'éditeur (admin) est dans js/bannered.js.
// Une bannière est dessinée à sa taille d'origine (base de 350 px de large) puis mise à l'échelle : même rendu partout.
// Fluidité : les boucles n'animent que transform / opacity, sur quelques calques, et s'arrêtent dès que la bannière n'est plus visible.
// Sécurité : rien de ce qui vient du serveur n'est utilisé sans passer par clean() ; les textes sont toujours posés avec textContent.
import { crown, medal } from './board.js';

const make = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const BASE = 350, NS = 'http://www.w3.org/2000/svg';

/* ---------- réglages : [clé, rubrique, nom, type, défaut, options, condition] — r : curseur [min, max, pas] · c : couleur · s : choix · b : oui/non · t : texte (longueur max) ---------- */
const DO = { none: 'Rien', social: 'Ouvrir Social', play: 'Ouvrir Jouer', shop: 'Ouvrir la Boutique', codex: 'Ouvrir le Codex', goals: 'Ouvrir les Défis', pass: 'Ouvrir le Pass astral', bowl: 'Lancer Soupe astrale', blitz: 'Lancer Blitz', daily: 'Lancer le Défi du jour', profile: 'Voir un profil', msg: 'Afficher un message', url: 'Ouvrir un lien', copy: 'Copier un texte' };
const FXT = { none: 'Aucun', pulse: 'Pulsation', press: 'Enfoncer', jelly: 'Gelée', jump: 'Saut', shake: 'Secousse', flip: 'Retourner (verso)', spin: 'Tour complet', wave: 'Onde', flash: 'Éclat de lumière', burst: 'Explosion', fire: 'Feu d\'artifice' };
const SND = { none: 'Aucun', ui: 'Clic', chime: 'Carillon', star: 'Étoile', ping: 'Tintement', fuse: 'Fusion', rare: 'Fanfare', win: 'Victoire', boom: 'Explosion' };
const PART = { star: 'Étoiles', spark: 'Étincelles', dot: 'Poussière', snow: 'Neige', heart: 'Cœurs', confetti: 'Confettis', bubble: 'Bulles', diamond: 'Cristaux' };
const arg = (d) => ['profile', 'msg', 'url', 'copy'].includes(d);
export const GROUPS = [['shape', 'Forme'], ['bg', 'Fond'], ['border', 'Bordure'], ['text', 'Texte'], ['icon', 'Icône'], ['shine', 'Brillance'], ['part', 'Particules'], ['move', 'Mouvement'], ['tap', 'Toucher'], ['drag', 'Glisser']];
export const P = [
  ['shape', 'shape', 'Forme', 's', 'round', { round: 'Arrondie', pill: 'Capsule', bevel: 'Biseautée', plaque: 'Plaque', ticket: 'Ticket', ribbon: 'Ruban', arrow: 'Losange', slant: 'Penchée', flag: 'Fanion', shield: 'Écusson', wave: 'Vagues', stamp: 'Timbre', zigzag: 'Dents' }],
  ['w', 'shape', 'Largeur', 'r', 100, [40, 100, 1]], ['h', 'shape', 'Hauteur', 'r', 84, [36, 240, 1]],
  ['cut', 'shape', 'Arrondi / découpe', 'r', 22, [0, 60, 1]], ['rot', 'shape', 'Inclinaison', 'r', 0, [-12, 12, 0.5]],
  ['glow', 'shape', 'Halo', 'r', 14, [0, 40, 1]], ['glowC', 'shape', 'Couleur du halo', 'c', '#ffb52e', 0, (d) => d.glow > 0], ['glowO', 'shape', 'Force du halo', 'r', 50, [0, 100, 1], (d) => d.glow > 0],
  ['bg', 'bg', 'Type de fond', 's', 'linear', { flat: 'Uni', linear: 'Dégradé', radial: 'Radial', conic: 'Conique', split: 'Bicolore' }],
  ['c1', 'bg', 'Couleur 1', 'c', '#7a1032'], ['c2', 'bg', 'Couleur 2', 'c', '#2b0413', 0, (d) => d.bg !== 'flat'], ['mid', 'bg', 'Troisième couleur', 'b', false, 0, (d) => !['flat', 'split'].includes(d.bg)], ['c3', 'bg', 'Couleur 3', 'c', '#ff8a3c', 0, (d) => d.mid && !['flat', 'split'].includes(d.bg)],
  ['ang', 'bg', 'Angle', 'r', 180, [0, 360, 5], (d) => ['linear', 'conic', 'split'].includes(d.bg)], ['bgA', 'bg', 'Fond animé', 's', 'none', { none: 'Fixe', slide: 'Glisse', spin: 'Tourne', breathe: 'Respire', aurora: 'Aurore' }], ['bgS', 'bg', 'Vitesse du fond', 'r', 5, [1, 10, 1], (d) => d.bgA !== 'none'],
  ['pat', 'bg', 'Motif', 's', 'none', { none: 'Aucun', stripes: 'Rayures', dots: 'Points', grid: 'Grille', stars: 'Étoiles', hex: 'Nid d\'abeille', waves: 'Vagues', chevron: 'Chevrons', diamond: 'Losanges', rays: 'Rayons' }],
  ['patC', 'bg', 'Couleur du motif', 'c', '#ffffff', 0, (d) => d.pat !== 'none'], ['patO', 'bg', 'Force du motif', 'r', 12, [2, 100, 1], (d) => d.pat !== 'none'], ['patZ', 'bg', 'Taille du motif', 'r', 24, [8, 80, 1], (d) => d.pat !== 'none' && d.pat !== 'rays'], ['patS', 'bg', 'Défilement du motif', 'r', 0, [0, 10, 1], (d) => d.pat !== 'none'],
  ['bw', 'border', 'Épaisseur', 'r', 2, [0, 12, 0.5]], ['bs', 'border', 'Style', 's', 'gold', { flat: 'Unie', grad: 'Dégradé', gold: 'Or', silver: 'Argent', bronze: 'Bronze', rainbow: 'Arc-en-ciel' }, (d) => d.bw > 0],
  ['b1', 'border', 'Couleur 1', 'c', '#4df3ff', 0, (d) => d.bw > 0 && ['flat', 'grad'].includes(d.bs)], ['b2', 'border', 'Couleur 2', 'c', '#ff4fd8', 0, (d) => d.bw > 0 && d.bs === 'grad'],
  ['bA', 'border', 'Lumière qui tourne', 'r', 0, [0, 10, 1], (d) => d.bw > 0], ['b3', 'border', 'Filet intérieur', 'r', 0, [0, 4, 0.5]], ['b3C', 'border', 'Couleur du filet', 'c', '#ffe9a6', 0, (d) => d.b3 > 0], ['b3G', 'border', 'Écart du filet', 'r', 5, [2, 16, 1], (d) => d.b3 > 0],
  ['title', 'text', 'Titre (Entrée = nouvelle ligne)', 't', 'Championne Ultime', 80], ['sub', 'text', 'Sous-titre', 't', '', 120],
  ['font', 'text', 'Police', 's', 'orbitron', { orbitron: 'Orbitron', round: 'Ronde', serif: 'Élégante', impact: 'Affiche', mono: 'Machine', script: 'Manuscrite' }],
  ['fs', 'text', 'Taille du titre', 'r', 22, [10, 72, 1]], ['fs2', 'text', 'Taille du sous-titre', 'r', 13, [9, 32, 1], (d) => !!d.sub], ['fw', 'text', 'Gras', 's', '900', { 400: 'Fin', 700: 'Gras', 900: 'Très gras' }], ['ls', 'text', 'Espacement', 'r', 4, [-5, 40, 1]],
  ['up', 'text', 'Majuscules', 'b', true], ['it', 'text', 'Italique', 'b', false], ['al', 'text', 'Alignement', 's', 'center', { left: 'Gauche', center: 'Centre', right: 'Droite' }], ['tx', 'text', 'Position horizontale', 'r', 0, [-100, 100, 1]], ['ty', 'text', 'Position verticale', 'r', 0, [-80, 80, 1]],
  ['tw', 'text', 'Forme du texte', 's', 'flat', { flat: 'Droit', arc: 'Arc', smile: 'Sourire', wave: 'Vague', rise: 'Montée', bulge: 'Bombé', pinch: 'Pincé', zig: 'Zigzag' }], ['twK', 'text', 'Force de la forme', 'r', 50, [5, 100, 1], (d) => d.tw !== 'flat'],
  ['tc', 'text', 'Couleur du titre', 's', 'gold', { flat: 'Unie', grad: 'Dégradé', gold: 'Or', silver: 'Argent', bronze: 'Bronze', rainbow: 'Arc-en-ciel' }], ['t1', 'text', 'Couleur 1', 'c', '#ffffff', 0, (d) => ['flat', 'grad'].includes(d.tc)], ['t2', 'text', 'Couleur 2', 'c', '#4df3ff', 0, (d) => d.tc === 'grad'], ['t3', 'text', 'Couleur du sous-titre', 'c', '#ffe9c0', 0, (d) => !!d.sub],
  ['ow', 'text', 'Contour', 'r', 0, [0, 6, 0.5]], ['oc', 'text', 'Couleur du contour', 'c', '#2a0a00', 0, (d) => d.ow > 0], ['sh', 'text', 'Ombre', 'r', 3, [0, 20, 1]], ['shC', 'text', 'Couleur de l\'ombre', 'c', '#000000', 0, (d) => d.sh > 0],
  ['tA', 'text', 'Animation du titre', 's', 'none', { none: 'Aucune', letters: 'Lettre par lettre', type: 'Machine à écrire', ripple: 'Vague continue', bounce: 'Rebonds', breathe: 'Respiration', blink: 'Clignote', scroll: 'Défilant' }], ['tS', 'text', 'Vitesse', 'r', 5, [1, 10, 1], (d) => d.tA !== 'none'],
  ['alt', 'text', 'Autres textes (un par ligne, 5 max)', 't', '', 300], ['auto', 'text', 'Changer de texte toutes les … s', 'r', 0, [0, 20, 1], (d) => !!d.alt],
  ['ic', 'icon', 'Icône', 's', 'crown', { none: 'Aucune', crown: 'Couronne', silver: 'Médaille d\'argent', bronze: 'Médaille de bronze', astre: 'Astre du jeu', star: 'Étoile', bolt: 'Éclair', flame: 'Flamme', heart: 'Cœur', gem: 'Diamant', trophy: 'Trophée', gift: 'Cadeau', rocket: 'Fusée', bell: 'Cloche' }],
  ['ia', 'icon', 'Astre', 's', '12', { 0: 'Astéroïde', 1: 'Rang 2', 2: 'Rang 3', 3: 'Rang 4', 4: 'Rang 5', 5: 'Rang 6', 6: 'Rang 7', 7: 'Rang 8', 8: 'Rang 9', 9: 'Rang 10', 10: 'Trou noir', 11: 'Quasar', '12:2': 'Galaxie' }, (d) => d.ic === 'astre'],
  ['iz', 'icon', 'Taille', 'r', 44, [14, 180, 1], (d) => d.ic !== 'none'], ['ip', 'icon', 'Place', 's', 'left', { left: 'À gauche', right: 'À droite', both: 'Des deux côtés', top: 'Au-dessus', back: 'Derrière le texte' }, (d) => d.ic !== 'none'], ['ix', 'icon', 'Décalage horizontal', 'r', 0, [-120, 120, 1], (d) => d.ic !== 'none'], ['iy', 'icon', 'Décalage vertical', 'r', 0, [-80, 80, 1], (d) => d.ic !== 'none'],
  ['iC', 'icon', 'Couleur', 'c', '#ffd76a', 0, (d) => !['none', 'crown', 'silver', 'bronze', 'astre'].includes(d.ic)], ['iO', 'icon', 'Opacité', 'r', 100, [5, 100, 1], (d) => d.ic !== 'none'], ['iA', 'icon', 'Animation', 's', 'none', { none: 'Fixe', float: 'Flotte', spin: 'Tourne', pulse: 'Bat', swing: 'Balance' }, (d) => d.ic !== 'none'],
  ['s', 'shine', 'Reflet', 's', 'sweep', { none: 'Aucun', sweep: 'Passage', double: 'Double passage', cross: 'Croisé', up: 'De bas en haut', holo: 'Holographique', glass: 'Verre poli' }], ['sC', 'shine', 'Couleur du reflet', 'c', '#fff8e0', 0, (d) => !['none', 'holo'].includes(d.s)], ['sO', 'shine', 'Force', 'r', 55, [5, 100, 1], (d) => d.s !== 'none'], ['sW', 'shine', 'Largeur', 'r', 30, [5, 90, 1], (d) => ['sweep', 'double', 'cross', 'up'].includes(d.s)], ['sN', 'shine', 'Pente', 'r', 18, [-45, 45, 1], (d) => ['sweep', 'double', 'cross'].includes(d.s)], ['sT', 'shine', 'Toutes les … s', 'r', 5, [1, 15, 0.5], (d) => !['none', 'glass'].includes(d.s)],
  ['gl', 'shine', 'Paillettes', 'r', 0, [0, 100, 1]], ['glC', 'shine', 'Couleur des paillettes', 'c', '#fff3c0', 0, (d) => d.gl > 0],
  ['p', 'part', 'Particules', 's', 'none', { none: 'Aucune', ...PART }], ['pN', 'part', 'Quantité', 'r', 40, [5, 100, 1], (d) => d.p !== 'none'], ['pZ', 'part', 'Taille', 'r', 9, [3, 30, 1], (d) => d.p !== 'none'], ['pS', 'part', 'Vitesse', 'r', 4, [1, 10, 1], (d) => d.p !== 'none'], ['pD', 'part', 'Direction', 's', 'up', { up: 'Monte', down: 'Tombe', left: 'Vers la gauche', right: 'Vers la droite' }, (d) => d.p !== 'none'], ['pC', 'part', 'Couleur', 'c', '#ffe08a', 0, (d) => d.p !== 'none' && d.p !== 'confetti'], ['pO', 'part', 'Opacité', 'r', 80, [5, 100, 1], (d) => d.p !== 'none'],
  ['in', 'move', 'Apparition', 's', 'pop', { none: 'Directe', fade: 'Fondu', pop: 'Rebond', left: 'Depuis la gauche', right: 'Depuis la droite', drop: 'Tombe', unfold: 'Se déplie', flip: 'Pivote', zoom: 'Zoom avant' }], ['inS', 'move', 'Durée (ms)', 'r', 650, [150, 2000, 50], (d) => d.in !== 'none'],
  ['am', 'move', 'Mouvement continu', 's', 'none', { none: 'Aucun', float: 'Flotte', breathe: 'Respire', swing: 'Balance', tilt: 'Penche en 3D', shake: 'Frémit' }], ['amK', 'move', 'Amplitude', 'r', 40, [5, 100, 1], (d) => d.am !== 'none'], ['amS', 'move', 'Vitesse', 'r', 4, [1, 10, 1], (d) => d.am !== 'none'],
  ['tap', 'tap', 'Effet au toucher', 's', 'jelly', FXT], ['back', 'tap', 'Texte au verso', 't', '', 80, (d) => [d.tap, d.hold, d.dragFx].includes('flip')], ['tP', 'tap', 'Éclats', 's', 'star', PART, (d) => [d.tap, d.hold, d.dragFx].some((x) => x === 'burst' || x === 'fire') || d.dragFx === 'trail' || d.dragFx === 'scratch'], ['tC', 'tap', 'Couleur de l\'effet', 'c', '#ffd76a'], ['snd', 'tap', 'Son', 's', 'ui', SND], ['vib', 'tap', 'Vibration', 's', 'light', { none: 'Aucune', light: 'Légère', strong: 'Forte', heart: 'Battement' }],
  ['do', 'tap', 'Action au toucher', 's', 'none', DO], ['doA', 'tap', 'Pseudo, message, lien ou texte', 't', '', 160, (d) => arg(d.do)],
  ['hold', 'tap', 'Effet à l\'appui long', 's', 'none', FXT], ['ho', 'tap', 'Action à l\'appui long', 's', 'none', DO], ['hoA', 'tap', 'Pseudo, message, lien ou texte (appui long)', 't', '', 160, (d) => arg(d.ho)],
  ['close', 'tap', 'Croix pour masquer (pages)', 'b', false],
  ['dragFx', 'drag', 'Quand le doigt glisse', 's', 'tilt', { none: 'Rien', tilt: 'Penche en 3D', light: 'La lumière suit', pull: 'Élastique', trail: 'Traînée d\'éclats', spin: 'Fait tourner', flip: 'Retourner (verso)', next: 'Texte suivant', scratch: 'À gratter', throw: 'Jeter pour masquer' }], ['dK', 'drag', 'Force', 'r', 50, [10, 100, 1], (d) => ['tilt', 'light', 'pull', 'trail'].includes(d.dragFx)],
  ['scT', 'drag', 'Texte sur la couche à gratter', 't', 'Gratte ici', 30, (d) => d.dragFx === 'scratch'], ['scC', 'drag', 'Couleur à gratter', 'c', '#b9bfd0', 0, (d) => d.dragFx === 'scratch'],
  ['dd', 'drag', 'Action après un glissé', 's', 'none', DO], ['ddA', 'drag', 'Pseudo, message, lien ou texte (glissé)', 't', '', 160, (d) => arg(d.dd)],
];
export const DEF = Object.fromEntries(P.map((p) => [p[0], p[4]]));
export function clean(o) { // garde uniquement les réglages connus, bornés
  const d = { ...DEF }; if (!o || typeof o !== 'object') return d;
  for (const [k, , , t, , x] of P) {
    const v = o[k]; if (v === undefined || v === null) continue;
    if (t === 'r') { const n = Number(v); if (Number.isFinite(n)) d[k] = Math.max(x[0], Math.min(x[1], n)); }
    else if (t === 'c') { if (/^#[0-9a-f]{6}$/i.test(v)) d[k] = v; }
    else if (t === 's') { if (Object.hasOwn(x, String(v))) d[k] = String(v); }
    else if (t === 'b') d[k] = !!v;
    else d[k] = String(v).slice(0, x);
  }
  return d;
}
export const slim = (d) => Object.fromEntries(Object.entries(clean(d)).filter(([k, v]) => v !== DEF[k])); // seulement ce qui diffère des réglages par défaut

/* ---------- formes : un polygone calculé pour la taille exacte (sert aussi à la bordure et au filet) ---------- */
function outline(kind, W, H, c) {
  const pts = [], add = (x, y) => pts.push([x, y]), m = Math.min(W, H) / 2, arc = (cx, cy, r, a0, a1, n = 10) => { for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; add(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
  const q = Math.max(0, Math.min(c, m));
  if (kind === 'round' || kind === 'pill') { const r = kind === 'pill' ? m : q; arc(W - r, r, r, -90, 0); arc(W - r, H - r, r, 0, 90); arc(r, H - r, r, 90, 180); arc(r, r, r, 180, 270); }
  else if (kind === 'bevel') { add(q, 0); add(W - q, 0); add(W, q); add(W, H - q); add(W - q, H); add(q, H); add(0, H - q); add(0, q); }
  else if (kind === 'plaque') { arc(0, 0, q, 90, 0); arc(W, 0, q, 180, 90); arc(W, H, q, 270, 180); arc(0, H, q, 360, 270); }
  else if (kind === 'ticket') { const r = Math.min(q, H * 0.32), k = Math.min(10, q); arc(W - k, k, k, -90, 0, 5); arc(W, H / 2, r, 270, 90); arc(W - k, H - k, k, 0, 90, 5); arc(k, H - k, k, 90, 180, 5); arc(0, H / 2, r, 90, -90); arc(k, k, k, 180, 270, 5); }
  else if (kind === 'ribbon') { add(0, 0); add(W, 0); add(W - q, H / 2); add(W, H); add(0, H); add(q, H / 2); }
  else if (kind === 'arrow') { add(q, 0); add(W - q, 0); add(W, H / 2); add(W - q, H); add(q, H); add(0, H / 2); }
  else if (kind === 'slant') { add(q, 0); add(W, 0); add(W - q, H); add(0, H); }
  else if (kind === 'flag') { add(0, 0); add(W, 0); add(W - q, H / 2); add(W, H); add(0, H); }
  else if (kind === 'shield') { const r = Math.min(10, q); arc(W - r, r, r, -90, 0, 5); add(W, H - q * 1.1); add(W / 2, H); add(0, H - q * 1.1); arc(r, r, r, 180, 270, 5); }
  else if (kind === 'wave') { const a = Math.min(q / 4, H / 6), n = 48; for (let i = 0; i <= n; i++) add(W * i / n, a + Math.sin(i / n * Math.PI * 6) * a); for (let i = n; i >= 0; i--) add(W * i / n, H - a + Math.sin(i / n * Math.PI * 6) * a); }
  else { // timbre et dents : bord régulier tout autour
    const s = Math.max(6, q * 0.7), t = kind === 'stamp', side = (x0, y0, x1, y1, nx, ny) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / s)); for (let i = 0; i < n; i++) { const at = (f, o) => add(x0 + (x1 - x0) * (i + f) / n + nx * o, y0 + (y1 - y0) * (i + f) / n + ny * o), e = L / n / 2; at(0, 0); if (t) for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6; at(0.5 - Math.cos(a) * 0.32, Math.sin(a) * e * 0.64); } else at(0.5, e * 0.8); } };
    side(0, 0, W, 0, 0, 1); side(W, 0, W, H, -1, 0); side(W, H, 0, H, 0, -1); side(0, H, 0, 0, 1, 0);
  }
  return pts;
}
const poly = (p, o = 0) => 'polygon(' + p.map(([x, y]) => `${(x + o).toFixed(1)}px ${(y + o).toFixed(1)}px`).join(',') + ')';

/* ---------- couleurs, motifs, particules, icônes ---------- */
const METAL = { gold: ['#fffbe6', '#ffd75e', '#a8650a', '#ffe48c', '#c9860f'], silver: ['#ffffff', '#cbd6ec', '#6f7c99', '#f1f5ff', '#8e9ab6'], bronze: ['#ffeadb', '#eca06c', '#874721', '#ffc79c', '#a35a30'] };
const RAIN = '#ff5f6d,#ffc371,#f9ff8b,#5dffc0,#4db8ff,#b57bff,#ff5fd2';
const metal = (k, a) => { const m = METAL[k]; return `linear-gradient(${a}deg,${m[0]},${m[1]} 26%,${m[2]} 50%,${m[3]} 72%,${m[4]})`; };
const paint = (k, a, b, ang) => (METAL[k] ? metal(k, ang) : k === 'rainbow' ? `linear-gradient(90deg,${RAIN})` : k === 'grad' ? `linear-gradient(${ang}deg,${a},${b})` : `linear-gradient(${a},${a})`);
const rgba = (h, o) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${o})`;
const svgUrl = (w, h, s) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`)}")`;
const STAR = 'M0-10 2.6-3.200 9.800-3 4.200 1.500 6.100 8.400 0 4.400-6.100 8.400-4.200 1.500-9.800-3-2.600-3.200Z', SPARK = 'M0-10Q1.200-1.200 10 0 1.200 1.200 0 10-1.200 1.200-10 0-1.200-1.200 0-10Z', HEART = 'M0 9C-14-1-8-10 0-4 8-10 14-1 0 9Z';
const CONF = ['#ff5f8f', '#ffd15f', '#5dffc0', '#5fb4ff', '#b57bff'];
const glyph = (k, c, i = 0) => (k === 'star' ? `<path d="${STAR}" fill="${c}"/>` : k === 'spark' ? `<path d="${SPARK}" fill="${c}"/>` : k === 'heart' ? `<path d="${HEART}" fill="${c}"/>` : k === 'confetti' ? `<rect x="-5" y="-8" width="10" height="16" rx="2" fill="${CONF[i % 5]}"/>` : k === 'bubble' ? `<circle r="8.500" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="1.500"/><circle cx="-3" cy="-3.500" r="2" fill="#fff"/>` : k === 'diamond' ? `<path d="M0-10 7 0 0 10-7 0Z" fill="${c}"/><path d="M0-10 7 0H0Z" fill="#fff" opacity=".5"/>` : k === 'snow' ? `<g stroke="${c}" stroke-width="1.800" stroke-linecap="round"><path d="M0-9V9M-7.800-4.500 7.800 4.500M-7.800 4.500 7.800-4.500"/></g>` : `<circle r="7" fill="${c}"/>`);
function pattern(d) {
  const z = d.patZ, c = d.patC, S = (w, h, s) => [svgUrl(w, h, s), w, h];
  switch (d.pat) {
    case 'stripes': return S(z, z, `<path d="M${-z / 4} ${z / 4}L${z / 4} ${-z / 4}M0 ${z}L${z} 0M${z * 0.75} ${z * 1.25}L${z * 1.25} ${z * 0.75}" stroke="${c}" stroke-width="${z * 0.35}"/>`);
    case 'dots': return S(z, z, `<circle cx="${z / 2}" cy="${z / 2}" r="${z * 0.18}" fill="${c}"/>`);
    case 'grid': return S(z, z, `<path d="M${z} 0H0V${z}" fill="none" stroke="${c}" stroke-width="1.500"/>`);
    case 'stars': return S(z, z, `<path transform="translate(${z / 2} ${z / 2}) scale(${z / 40})" d="${STAR}" fill="${c}"/>`);
    case 'hex': { const w = z, h = z * 1.732; return S(w, h, `<path d="M${w / 2} 0V${h / 6}L0 ${h / 3}V${h * 2 / 3}L${w / 2} ${h * 5 / 6}V${h}M${w / 2} ${h / 6}L${w} ${h / 3}V${h * 2 / 3}L${w / 2} ${h * 5 / 6}" fill="none" stroke="${c}" stroke-width="1.500"/>`); }
    case 'waves': return S(z, z / 2, `<path d="M${-z / 4} ${z / 4}Q0 0 ${z / 4} ${z / 4}T${z * 0.75} ${z / 4}T${z * 1.25} ${z / 4}" fill="none" stroke="${c}" stroke-width="2"/>`);
    case 'chevron': return S(z, z, `<path d="M0 ${z * 0.75}L${z / 2} ${z / 4}L${z} ${z * 0.75}" fill="none" stroke="${c}" stroke-width="${z * 0.18}"/>`);
    case 'diamond': return S(z, z, `<path d="M${z / 2} 2L${z - 2} ${z / 2}L${z / 2} ${z - 2}L2 ${z / 2}Z" fill="${c}"/>`);
    default: return null;
  }
}
const ICON = {
  star: `<path d="${STAR}" transform="translate(12 12.500) scale(1.150)" fill="C"/>`, bolt: '<path d="M14 1 4 14h6l-2 9L20 9h-7Z" fill="C"/>', flame: '<path d="M12 1c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 0-6 1-9Z" fill="C"/><path d="M12 21a3.500 3.500 0 0 1-3.500-3.500c0-2 2-3 3.500-5 1.500 2 3.500 3 3.500 5A3.500 3.500 0 0 1 12 21Z" fill="#fff" opacity=".55"/>',
  heart: `<path d="${HEART}" transform="translate(12 12.500) scale(1.200)" fill="C"/>`, gem: '<path d="M6 3h12l5 6-11 13L1 9Z" fill="C"/><path d="M6 3 8 9 12 22M18 3l-2 6-4 13M1 9h22M6 3l6 6 6-6" fill="none" stroke="#fff" stroke-opacity=".6"/>', trophy: '<path d="M6 2h12v2h4c0 5-2 7-5 7.500A6 6 0 0 1 13 15v3h4v4H7v-4h4v-3a6 6 0 0 1-4-3.500C4 11 2 9 2 4h4Zm0 4H4c.3 2 1 3 2.300 3.400ZM18 6v3.400C19.700 9 19.700 8 20 6Z" fill="C"/>',
  gift: '<path d="M2 8h20v5H2ZM3.500 14h7.500v8H3.500ZM13 14h7.500v8H13Z" fill="C"/><path d="M12 8C8 8 5 6 6 3.500S11 3 12 8c1-5 5-7 6-4.500S16 8 12 8Z" fill="none" stroke="C" stroke-width="2"/>', rocket: '<path d="M12 1c5 4 6 9 5 14H7C6 10 7 5 12 1Z" fill="C"/><circle cx="12" cy="8.500" r="2.200" fill="#fff" opacity=".8"/><path d="m7 11-4 6 4-1ZM17 11l4 6-4-1ZM9.500 16h5L12 23Z" fill="C" opacity=".75"/>', bell: '<path d="M12 2a7 7 0 0 1 7 7c0 5 2 6 2 8H3c0-2 2-3 2-8a7 7 0 0 1 7-7ZM9 19h6a3 3 0 0 1-6 0Z" fill="C"/>',
};
const FONT = { orbitron: 'Orbitron,var(--font)', round: 'var(--font)', serif: 'Georgia,"Times New Roman",serif', impact: 'Impact,"Arial Narrow Bold",sans-serif', mono: 'ui-monospace,Menlo,Consolas,monospace', script: '"Snell Roundhand","Segoe Script","Dancing Script",cursive' };
const ruler = document.createElement('canvas').getContext('2d');

const CSS = `
.bn-w{position:relative;flex:none;margin-inline:auto;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.bn{position:absolute;left:0;top:0;transform-origin:0 0}.bn *{box-sizing:border-box}.bn-m,.bn-l,.bn-sh,.bn-x{position:absolute;inset:0}.bn-m{transform-origin:50% 50%}.bn-l,.bn-sh{pointer-events:none}
.bn-c{overflow:hidden}.bn-big{position:absolute}.bn-tap{cursor:pointer}.bn-tap:focus-visible{outline:2px solid #fff;outline-offset:3px;border-radius:12px}
.bn-t{position:absolute;display:flex;flex-direction:column;justify-content:center;pointer-events:none}.bn-t b,.bn-t small{display:block;white-space:pre;line-height:1.24;font-weight:inherit}.bn-t small{white-space:normal;font-weight:600;letter-spacing:0;text-transform:none;font-style:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.bn-t i{font-style:inherit;display:inline-block;white-space:pre}.bn-ink{-webkit-background-clip:text!important;background-clip:text!important;color:transparent}
.bn-i{position:absolute;display:grid;place-items:center;pointer-events:none}.bn-i>*{display:block;width:100%;height:auto;max-height:100%;margin:0!important;position:static!important}.bn-i canvas{width:100%!important;height:100%!important}
.bn-off *{animation-play-state:paused!important}
.bn-close{position:absolute;right:-2px;top:-2px;width:44px;height:44px;padding:0;border:0;background:none;z-index:6;display:grid;place-items:center}.bn-close::before{content:'✕';width:24px;height:24px;border-radius:12px;background:#0b0a18e0;border:1px solid #ffffff50;color:#fff;font:700 12px/23px var(--font);text-align:center}
.bn-pt{position:absolute;left:0;top:0;pointer-events:none;z-index:5}
@keyframes bn-x{to{transform:translate3d(var(--x,0),var(--y,0),0)}}@keyframes bn-r{to{transform:rotate(360deg)}}@keyframes bn-br{50%{transform:scale(1.25)}}@keyframes bn-au{0%{transform:translate3d(-12%,-6%,0) rotate(0) scale(1.1)}50%{transform:translate3d(12%,8%,0) rotate(14deg) scale(1.35)}100%{transform:translate3d(-12%,-6%,0) rotate(0) scale(1.1)}}
@keyframes bn-sw{0%{transform:translate3d(var(--a),0,0) skewX(var(--k))}30%,100%{transform:translate3d(var(--b),0,0) skewX(var(--k))}}@keyframes bn-su{0%{transform:translate3d(0,var(--a),0)}35%,100%{transform:translate3d(0,var(--b),0)}}
@keyframes bn-ho{0%,100%{transform:translate3d(-28%,0,0)}50%{transform:translate3d(0,0,0)}}@keyframes bn-tw{0%,100%{opacity:.1}50%{opacity:1}}
@keyframes bn-fl{50%{transform:translate3d(0,calc(var(--q)*-14px),0)}}@keyframes bn-be{50%{transform:scale(calc(1 + var(--q)*.09))}}@keyframes bn-sg{0%,100%{transform:rotate(calc(var(--q)*-5deg))}50%{transform:rotate(calc(var(--q)*5deg))}}@keyframes bn-ti{0%,100%{transform:rotateY(calc(var(--q)*-26deg)) rotateX(calc(var(--q)*8deg))}50%{transform:rotateY(calc(var(--q)*26deg)) rotateX(calc(var(--q)*-8deg))}}@keyframes bn-sk{0%,86%,100%{transform:none}88%,92%,96%{transform:translate3d(calc(var(--q)*-7px),0,0) rotate(-1deg)}90%,94%,98%{transform:translate3d(calc(var(--q)*7px),0,0) rotate(1deg)}}
@keyframes bn-lr{50%{transform:translate3d(0,-.22em,0)}}@keyframes bn-lb{0%,55%,100%{transform:none}20%{transform:translate3d(0,-.42em,0) scale(1,1.08)}38%{transform:translate3d(0,0,0) scale(1.1,.88)}}@keyframes bn-bk{0%,55%{opacity:1}65%,90%{opacity:.15}}@keyframes bn-li{from{opacity:0;transform:translate3d(0,.6em,0) scale(.4)}}@keyframes bn-ty{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.bn,.bn *{animation:none!important}}
`;
let styled = false; const style = () => { if (styled) return; styled = true; const s = make('style'); s.textContent = CSS; document.head.append(s); };

// opts : { width (largeur disponible), maxH, enter (jouer l'apparition), paint(canvas, clé, px, live, free), go(action, argument), snd(nom), vib(motif), dismiss() | null (croix, « jeter ») }
export function mount(raw, opts = {}) {
  style(); const d = clean(raw), W = Math.round(BASE * d.w / 100), H = Math.round(d.h), calm = reduced.matches;
  const k = Math.min(1.3, (opts.width || BASE) / BASE, (opts.maxH || 1e4) / H), wrap = make('div', 'bn-w'), root = make('div', 'bn');
  wrap.style.cssText = `width:${(W * k).toFixed(1)}px;height:${(H * k).toFixed(1)}px`; root.style.cssText = `width:${W}px;height:${H}px;transform:scale(${k.toFixed(4)})`; wrap.append(root);
  const layer = (cls, p, css) => { const e = make('div', cls); if (css) e.style.cssText = css; p.append(e); return e; };
  const dur = (v, a, b) => (b + (a - b) * (v - 1) / 9).toFixed(2) + 's'; // vitesse 1 → b secondes, 10 → a secondes
  // emboîtement : apparition › mouvement continu › doigt › contenu (chacun son transform)
  const enter = layer('bn-m', root), amb = layer('bn-m', enter), hand = layer('bn-m', amb), box = layer('bn-m', hand); if (d.rot) box.style.transform = `rotate(${d.rot}deg)`;
  const shape = outline(d.shape, W, H, d.cut), clip = poly(shape), bw = Math.min(d.bw, H / 3), inner = outline(d.shape, W - 2 * bw, H - 2 * bw, Math.max(0, d.cut - bw)), innerClip = poly(inner, bw);
  if (d.glow && d.glowO) { const s = layer('bn-sh', box, `filter:blur(${d.glow}px);opacity:${d.glowO / 100}`); layer('bn-l', s, `clip-path:${clip};background:${d.glowC}`); }
  if (bw) { // bordure : toute la forme en dessous, l'intérieur par-dessus
    const b = layer('bn-l bn-c', box, `clip-path:${clip};background:${paint(d.bs, d.b1, d.b2, 135)}`);
    if (d.bA) { const z = Math.hypot(W, H) + 10; layer('bn-big', b, `left:${(W - z) / 2}px;top:${(H - z) / 2}px;width:${z}px;height:${z}px;background:conic-gradient(transparent 0 62%,rgba(255,255,255,.95) 80%,transparent 84%);animation:bn-r ${dur(d.bA, 0.9, 8)} linear infinite`); }
  }
  /* fond */
  const face = layer('bn-l bn-c', box, `clip-path:${innerClip}`), D = Math.ceil(Math.hypot(W, H)), stops = d.mid && !['flat', 'split'].includes(d.bg) ? `${d.c1},${d.c3},${d.c2}` : `${d.c1},${d.c2}`;
  const loop = d.bgA === 'slide' ? `linear-gradient(${d.ang}deg,${stops},${d.c1})` : '';
  const bg = d.bg === 'flat' ? d.c1 : d.bg === 'radial' ? `radial-gradient(circle at 50% 40%,${stops})` : d.bg === 'conic' ? `conic-gradient(from ${d.ang}deg,${stops},${d.c1})` : d.bg === 'split' ? `linear-gradient(${d.ang}deg,${d.c1} 50%,${d.c2} 50%)` : `linear-gradient(${d.ang}deg,${stops})`;
  if (d.bgA === 'none') layer('bn-l', face, `background:${bg}`);
  else if (d.bgA === 'slide') layer('bn-big', face, `left:0;top:0;height:100%;width:${W * 3}px;background:${loop.replace(/\(\d+(\.\d+)?deg/, '(90deg')} 0 0/${W * 2}px 100%;--x:${-W * 2}px;animation:bn-x ${dur(d.bgS, 2, 24)} linear infinite;width:${W * 3.1}px`);
  else if (d.bgA === 'aurora') { layer('bn-l', face, `background:${d.c2}`); const s = dur(d.bgS, 3, 26); layer('bn-big', face, `inset:-60% -30%;background:radial-gradient(40% 46% at 30% 45%,${d.c1},transparent 72%),radial-gradient(36% 44% at 72% 58%,${d.mid ? d.c3 : d.c1},transparent 72%);animation:bn-au ${s} ease-in-out infinite`); }
  else layer('bn-big', face, `left:${(W - D) / 2 - 10}px;top:${(H - D) / 2 - 10}px;width:${D + 20}px;height:${D + 20}px;background:${bg};animation:${d.bgA === 'spin' ? 'bn-r' : 'bn-br'} ${dur(d.bgS, 2, 30)} ${d.bgA === 'spin' ? 'linear' : 'ease-in-out'} infinite`);
  if (d.pat === 'rays') { const z = D + 20; layer('bn-big', face, `left:${(W - z) / 2}px;top:${(H - z) / 2}px;width:${z}px;height:${z}px;opacity:${d.patO / 100};background:repeating-conic-gradient(${d.patC} 0 9deg,transparent 9.500deg 21.500deg,${d.patC} 22.500deg);${d.patS ? `animation:bn-r ${dur(d.patS, 5, 60)} linear infinite` : ''}`); }
  else { const t = pattern(d); if (t) layer('bn-big', face, `left:${-t[1]}px;top:${-t[2]}px;right:0;bottom:0;opacity:${d.patO / 100};background:${t[0]} 0 0/${t[1]}px ${t[2]}px;--x:${t[1]}px;--y:${d.pat === 'waves' ? 0 : t[2]}px;${d.patS ? `animation:bn-x ${(t[1] / (d.patS * 6)).toFixed(2)}s linear infinite` : ''}`); }
  /* particules : deux nappes (loin, près) qui défilent d'une tuile, sans couture */
  if (d.p !== 'none') for (const far of [1, 0]) {
    const T = 170, n = Math.max(1, Math.round(d.pN / 100 * (far ? 26 : 16))); let s = '', r = far ? 7 : 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; rnd();
    for (let i = 0; i < n; i++) { const z = d.pZ / 20 * (far ? 0.55 : 1) * (0.6 + rnd() * 0.7), m = d.pZ * 1.1, x = m / 2 + rnd() * (T - m), y = m / 2 + rnd() * (T - m); s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${d.p === 'heart' || d.p === 'bubble' ? 0 : (rnd() * 360) | 0}) scale(${z.toFixed(2)})" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}">${glyph(d.p, d.pC, i)}</g>`; }
    const dx = d.pD === 'left' ? -T : d.pD === 'right' ? T : 0, dy = d.pD === 'up' ? -T : d.pD === 'down' ? T : 0;
    layer('bn-big', face, `inset:${-T}px;opacity:${d.pO / 100 * (far ? 0.6 : 1)};background:${svgUrl(T, T, s)} 0 0/${T}px ${T}px;--x:${dx}px;--y:${dy}px;animation:bn-x ${(T / (d.pS * (far ? 7 : 12))).toFixed(2)}s linear infinite`);
  }
  if (d.s === 'holo') layer('bn-big', face, `left:0;top:0;bottom:0;width:${W * 1.4}px;opacity:${d.sO / 100 * 0.6};mix-blend-mode:screen;background:repeating-linear-gradient(115deg,${RAIN},#ff5f6d ${Math.round(W * 0.7)}px);animation:bn-ho ${(d.sT * 1.6).toFixed(1)}s ease-in-out infinite`);
  if (d.b3) { const g = Math.min(H / 2 - 4, bw + d.b3G), a = outline(d.shape, W - 2 * g, H - 2 * g, Math.max(0, d.cut - g)), s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'bn-l'); s.setAttribute('width', W); s.setAttribute('height', H); const o = document.createElementNS(NS, 'polygon'); o.setAttribute('points', a.map(([x, y]) => `${(x + g).toFixed(1)},${(y + g).toFixed(1)}`).join(' ')); o.setAttribute('fill', 'none'); o.setAttribute('stroke', d.b3C); o.setAttribute('stroke-width', d.b3); o.setAttribute('stroke-linejoin', 'round'); s.append(o); box.append(s); }
  /* icône */
  const both = d.ip === 'both', icons = [], pad = 12 + bw + (['ribbon', 'arrow', 'slant', 'flag', 'ticket'].includes(d.shape) ? Math.min(d.cut, H / 2) * 0.7 : 0); let live = null;
  if (d.ic !== 'none') for (const side of both ? ['left', 'right'] : [d.ip]) {
    const z = d.iz, x = side === 'left' ? pad + d.ix : side === 'right' ? W - pad - z - d.ix : (W - z) / 2 + d.ix, y = (side === 'top' ? Math.max(4, H * 0.08) : (H - z) / 2) + d.iy, e = layer('bn-i', box, `left:${x}px;top:${y}px;width:${z}px;height:${z}px;opacity:${d.iO / 100}`), v = make('span');
    if (d.ic === 'crown') v.innerHTML = crown(); else if (d.ic === 'silver') v.innerHTML = medal(2); else if (d.ic === 'bronze') v.innerHTML = medal(3);
    else if (d.ic === 'astre') { const c = make('canvas'); v.style.height = '100%'; v.append(c); if (opts.paint) { const px = Math.min(128, Math.round(z * 1.1)); opts.paint(c, d.ia, px); if (!live && !calm) live = () => opts.paint(c, d.ia, px, true); } }
    else v.innerHTML = `<svg viewBox="0 0 24 24">${ICON[d.ic].replaceAll('"C"', `"${d.iC}"`)}</svg>`;
    if (v.firstChild && v.firstChild.style && d.ic !== 'astre') v.firstChild.style.cssText = 'display:block;position:static;margin:0;width:100%;height:auto';
    if (d.iA !== 'none') { v.style.setProperty('--q', 0.7); v.style.animation = { float: 'bn-fl 3s ease-in-out', spin: 'bn-r 9s linear', pulse: 'bn-be 1.300s ease-in-out', swing: 'bn-sg 2.400s ease-in-out' }[d.iA] + ' infinite'; if (d.iA === 'pulse') v.style.setProperty('--q', 1.6); if (d.iA === 'swing') v.style.setProperty('--q', 2.2); }
    e.append(v); icons.push(e);
  }
  /* texte */
  const gap = d.ic !== 'none' && ['left', 'right', 'both'].includes(d.ip) ? d.iz + 8 : 0, L = pad + (gap && d.ip !== 'right' ? Math.max(0, gap + d.ix) : 0), R = pad + (gap && d.ip !== 'left' ? Math.max(0, gap + d.ix) : 0), room = Math.max(40, W - L - R), top = d.ip === 'top' && d.ic !== 'none' ? d.iz * 0.8 : 0;
  const txt = layer('bn-t', box, `left:${L}px;right:${R}px;top:${top}px;bottom:0;text-align:${d.al};transform:translate(${d.tx}px,${d.ty}px);font-family:${FONT[d.font].replace(/"/g, '\'')};font-weight:${d.fw};letter-spacing:${d.ls / 100}em;${d.it ? 'font-style:italic;' : ''}`);
  const texts = [[d.title, d.sub], ...d.alt.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 5).map((s) => { const [a, ...b] = s.split('|'); return [a.trim(), b.join('|').trim()]; })]; let ti = 0, backOn = false;
  function letters(line, size, host, n0, total) { // chaque lettre est placée à la main : forme (arc, vague…) et animations
    const cs = [...line], n = cs.length, K = d.twK / 100, ink = paint(d.tc, d.t1, d.t2, 180), flat = d.tc === 'flat', one = d.tw === 'flat' && !['letters', 'type', 'ripple', 'bounce'].includes(d.tA) || n > 60;
    const deco = (e, i) => { if (flat) e.style.color = d.t1; else { e.classList.add('bn-ink'); e.style.background = d.tc === 'rainbow' && !one ? `linear-gradient(${RAIN.split(',')[i % 7]},${RAIN.split(',')[(i + 1) % 7]})` : ink; } if (d.ow) { e.style.webkitTextStroke = `${d.ow}px ${d.oc}`; e.style.paintOrder = 'stroke fill'; } };
    if (one) { const e = make('span', 'bn-g'); e.style.display = 'inline-block'; e.textContent = line; deco(e, 0); host.append(e); return; }
    cs.forEach((ch, i) => {
      const t = n > 1 ? i / (n - 1) * 2 - 1 : 0, e = make('i'), o = make('i'); let tr = '';
      if (d.tw === 'arc') tr = `translateY(${(t * t * K * size * 0.9).toFixed(1)}px) rotate(${(t * K * 26).toFixed(1)}deg)`; else if (d.tw === 'smile') tr = `translateY(${(-t * t * K * size * 0.9 + K * size * 0.4).toFixed(1)}px) rotate(${(-t * K * 26).toFixed(1)}deg)`;
      else if (d.tw === 'wave') tr = `translateY(${(Math.sin(i * 0.8) * K * size * 0.38).toFixed(1)}px) rotate(${(Math.cos(i * 0.8) * K * 12).toFixed(1)}deg)`; else if (d.tw === 'rise') tr = `translateY(${(-t * K * size * 0.8).toFixed(1)}px)`;
      else if (d.tw === 'bulge') tr = `scaleY(${(1 + (1 - t * t) * K * 0.9).toFixed(2)})`; else if (d.tw === 'pinch') tr = `scaleY(${(1 + t * t * K * 0.9).toFixed(2)})`; else if (d.tw === 'zig') tr = `translateY(${((i % 2 ? 1 : -1) * K * size * 0.2).toFixed(1)}px) rotate(${(i % 2 ? 1 : -1) * K * 10}deg)`;
      if (tr) o.style.transform = tr; e.textContent = ch; deco(e, i); const v = d.tS, at = n0 + i;
      if (!calm) { if (d.tA === 'letters') e.style.animation = `bn-li .5s cubic-bezier(.2,1.5,.4,1) ${(at * (0.13 - v * 0.011)).toFixed(3)}s backwards`; else if (d.tA === 'type') e.style.animation = `bn-ty .01s linear ${(at * (0.2 - v * 0.017)).toFixed(3)}s backwards`; else if (d.tA === 'ripple') e.style.animation = `bn-lr ${dur(v, 0.6, 3)} ease-in-out ${(at * -0.12).toFixed(2)}s infinite`; else if (d.tA === 'bounce') e.style.animation = `bn-lb ${dur(v, 0.8, 3.6)} ease-in-out ${(at * 0.07).toFixed(2)}s infinite`; }
      o.append(e); host.append(o);
    });
  }
  function setText(a, b) {
    txt.textContent = ''; const up = (s) => (d.up ? s.toLocaleUpperCase('fr-FR') : s), lines = up(a || '').split('\n').slice(0, 4); let size = d.fs;
    ruler.font = `${d.it ? 'italic ' : ''}${d.fw} 100px ${FONT[d.font].replace('var(--font)', 'system-ui,sans-serif')}`; // le titre rétrécit pour tenir sur sa ligne
    const wide = Math.max(1, ...lines.map((l) => ruler.measureText(l).width / 100 + [...l].length * d.ls / 100)); if (d.tA !== 'scroll') size = Math.max(7, Math.min(size, room / wide * 0.98));
    const t = make('b'); t.style.fontSize = size.toFixed(1) + 'px'; if (d.sh) t.style.filter = `drop-shadow(0 ${(d.sh / 3).toFixed(1)}px ${(d.sh / 2).toFixed(1)}px ${rgba(d.shC, 0.8)})`;
    let n = 0; const total = lines.join('').length; for (const l of lines) { const r = make('div'); letters(l || ' ', size, r, n, total); n += l.length; t.append(r); }
    if (d.tA === 'scroll' && !calm) { const w = wide * size, s = make('div', ''); s.style.cssText = `width:${w}px;text-align:left;--x:${-(w + room)}px;margin-left:${room}px;animation:bn-x ${((w + room) / (d.tS * 14)).toFixed(1)}s linear infinite`; s.append(...t.childNodes); t.append(s); txt.style.clipPath = 'inset(-20px 0)'; }
    else if (!calm && d.tA === 'breathe') { t.style.setProperty('--q', 0.9); t.style.animation = `bn-be ${dur(d.tS, 0.7, 5)} ease-in-out infinite`; } else if (!calm && d.tA === 'blink') t.style.animation = `bn-bk ${dur(d.tS, 0.5, 3)} linear infinite`;
    if (a) txt.append(t); if (b) { const s = make('small'); s.textContent = b; s.style.cssText = `font-size:${d.fs2}px;color:${d.t3};margin-top:2px`; txt.append(s); }
  }
  setText(...texts[0]); wrap.setAttribute('aria-label', [d.title, d.sub].filter(Boolean).join(' — ').replace(/\n/g, ' '));
  /* brillance, au-dessus de tout */
  const over = layer('bn-l bn-c', box, `clip-path:${clip}`), bar = (o) => { const w = W * d.sW / 100, sk = Math.abs(Math.tan(d.sN * Math.PI / 180) * H); layer('bn-big', over, `left:0;top:0;bottom:0;width:${w}px;background:linear-gradient(90deg,transparent,${rgba(d.sC, d.sO / 100 * (o.o || 1))},transparent);--k:${o.r ? d.sN : -d.sN}deg;--a:${o.r ? W + sk + 4 : -w - sk - 4}px;--b:${o.r ? -w - sk - 4 : W + sk + 4}px;transform:translate3d(-9999px,0,0);animation:bn-sw ${d.sT}s ease-in-out ${o.d || 0.4}s infinite`); };
  if (d.s === 'sweep' || d.s === 'double' || d.s === 'cross') bar({}); if (d.s === 'double') bar({ d: 0.4 + d.sT * 0.09, o: 0.6 }); if (d.s === 'cross') bar({ r: 1, d: 0.4 + d.sT * 0.15 });
  if (d.s === 'up') { const h = Math.max(10, H * d.sW / 100); layer('bn-big', over, `left:0;right:0;top:0;height:${h}px;background:linear-gradient(transparent,${rgba(d.sC, d.sO / 100)},transparent);--a:${H + 2}px;--b:${-h - 2}px;transform:translate3d(0,-9999px,0);animation:bn-su ${d.sT}s ease-in-out .4s infinite`); }
  if (d.s === 'glass') layer('bn-l', over, `background:linear-gradient(180deg,${rgba(d.sC, d.sO / 100)},${rgba(d.sC, d.sO / 500)} 48%,transparent 50%,transparent 82%,${rgba(d.sC, d.sO / 300)})`);
  if (d.gl) for (const j of [0, 1, 2]) { const T = 150, n = Math.max(1, Math.round(d.gl / 9)); let s = '', r = 11 + j * 97; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; rnd(); for (let i = 0; i < n; i++) s += `<path transform="translate(${(8 + rnd() * 134).toFixed(1)} ${(8 + rnd() * 134).toFixed(1)}) scale(${(0.18 + rnd() * 0.45).toFixed(2)})" d="${SPARK}" fill="${d.glC}"/>`; layer('bn-l', over, `background:${svgUrl(T, T, s)} ${j * 37}px ${j * 53}px/${T}px;opacity:0;animation:bn-tw ${1.7 + j * 0.45}s ease-in-out ${j * 0.6}s infinite`); }
  const lamp = d.dragFx === 'light' ? layer('bn-big', over, `left:${-W}px;top:${-W}px;width:${W * 2}px;height:${W * 2}px;opacity:0;transition:opacity .3s;background:radial-gradient(circle,${rgba(d.tC, 0.3 + d.dK / 150)},transparent ${20 + d.dK * 0.3}%)`) : null;

  if (d.am !== 'none') { amb.style.setProperty('--q', (d.amK / 50).toFixed(2)); if (d.am === 'tilt') enter.style.perspective = '600px'; amb.style.animation = `${{ float: 'bn-fl', breathe: 'bn-be', swing: 'bn-sg', tilt: 'bn-ti', shake: 'bn-sk' }[d.am]} ${dur(d.amS, 0.9, 7)} ease-in-out infinite`; }
  amb.style.perspective = '700px';
  /* ---------- effets ponctuels ---------- */
  const anim = (e, kf, o) => (calm || !e.animate ? { finished: Promise.resolve() } : e.animate(kf, { duration: 500, easing: 'cubic-bezier(.2,.9,.3,1)', ...o }));
  function intro() {
    const o = { duration: d.inS, fill: 'backwards' }, sp = 'cubic-bezier(.2,1.5,.4,1)';
    if (d.in === 'fade') anim(enter, [{ opacity: 0 }, { opacity: 1 }], o); else if (d.in === 'pop') anim(enter, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { ...o, easing: sp });
    else if (d.in === 'left' || d.in === 'right') anim(enter, [{ opacity: 0, transform: `translate3d(${d.in === 'left' ? -W : W}px,0,0)` }, { opacity: 1, transform: 'none' }], o); else if (d.in === 'drop') anim(enter, [{ opacity: 0, transform: 'translate3d(0,-90px,0) rotate(-5deg)' }, { opacity: 1, transform: 'none' }], { ...o, easing: sp });
    else if (d.in === 'unfold') anim(enter, [{ transform: 'scale(0,1)' }, { transform: 'none' }], o); else if (d.in === 'flip') anim(enter, [{ opacity: 0, transform: 'perspective(600px) rotateX(-95deg)' }, { opacity: 1, transform: 'perspective(600px) rotateX(0)' }], { ...o, easing: sp }); else if (d.in === 'zoom') anim(enter, [{ opacity: 0, transform: 'scale(2.200)' }, { opacity: 1, transform: 'none' }], o);
  }
  let bits = 0;
  function bit(x, y, vx, vy, ms, z) { // un éclat : créé, lancé, retiré (jamais plus de 60 à la fois)
    if (calm || bits > 60) return; bits++; const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'bn-pt'); s.setAttribute('viewBox', '-11 -11 22 22'); s.setAttribute('width', z); s.setAttribute('height', z); s.innerHTML = glyph(d.tP, d.tC, bits); root.append(s);
    const a = Math.random() * 360, end = () => { s.remove(); bits--; }; x -= z / 2; y -= z / 2;
    s.animate([{ transform: `translate3d(${x}px,${y}px,0) scale(.3) rotate(${a}deg)`, opacity: 1 }, { transform: `translate3d(${x + vx * 0.7}px,${y + vy * 0.7 + 4}px,0) scale(1) rotate(${a + 120}deg)`, opacity: 1, offset: 0.5 }, { transform: `translate3d(${x + vx}px,${y + vy + 40}px,0) scale(.2) rotate(${a + 260}deg)`, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.1,.7,.4,1)' }).finished.then(end, end);
  }
  const burst = (x, y, n = 18, R0 = 100) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.4, r = R0 * (0.5 + Math.random() * 0.6); bit(x, y, Math.cos(a) * r, Math.sin(a) * r, 650 + Math.random() * 450, 10 + Math.random() * 12); } };
  let flipping = false;
  function flip(dir = 1) { if (flipping) return; flipping = true; anim(hand, [{ transform: 'rotateY(0)' }, { transform: `rotateY(${90 * dir}deg)` }], { duration: 190, easing: 'ease-in' }).finished.then(() => { backOn = !backOn; if (backOn) setText(d.back || d.title, d.back ? '' : d.sub); else setText(...texts[ti]); return anim(hand, [{ transform: `rotateY(${-90 * dir}deg)` }, { transform: 'rotateY(0)' }], { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' }).finished; }).catch(() => {}).then(() => { flipping = false; }); }
  function next(dir = 1) { if (texts.length < 2) return; ti = (ti + dir + texts.length) % texts.length; backOn = false; const base = txt.style.transform; anim(txt, [{ transform: base, opacity: 1 }, { transform: `${base} translateX(${-50 * dir}px)`, opacity: 0 }], { duration: 140, easing: 'ease-in' }).finished.then(() => { setText(...texts[ti]); anim(txt, [{ transform: `${base} translateX(${60 * dir}px)`, opacity: 0 }, { transform: base, opacity: 1 }], { duration: 320 }); }).catch(() => {}); }
  function effect(fx, x = W / 2, y = H / 2) {
    if (fx === 'pulse') anim(hand, [{ transform: 'none' }, { transform: 'scale(1.09)' }, { transform: 'none' }], { duration: 380 }); else if (fx === 'press') anim(hand, [{ transform: 'none' }, { transform: 'scale(.92)' }, { transform: 'none' }], { duration: 300 });
    else if (fx === 'jelly') anim(hand, [{ transform: 'none' }, { transform: 'scale(1.1,.88)' }, { transform: 'scale(.94,1.09)' }, { transform: 'scale(1.04,.97)' }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' }); else if (fx === 'jump') anim(hand, [{ transform: 'none' }, { transform: 'scale(1.05,.9)', offset: 0.15 }, { transform: 'translate3d(0,-26px,0) scale(.97,1.05)', offset: 0.45 }, { transform: 'scale(1.06,.9)', offset: 0.75 }, { transform: 'none' }], { duration: 640, easing: 'ease-in-out' });
    else if (fx === 'shake') anim(hand, [0, -9, 8, -6, 5, -2, 0].map((v) => ({ transform: `translate3d(${v}px,0,0) rotate(${v / 5}deg)` })), { duration: 460, easing: 'linear' }); else if (fx === 'flip') flip(); else if (fx === 'spin') anim(hand, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(360deg)' }], { duration: 900, easing: 'cubic-bezier(.3,.1,.2,1)' });
    else if (fx === 'wave') { for (const w of [0, 140]) { const z = W * 2.2, e = layer('bn-big', over, `left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px;border-radius:50%;background:radial-gradient(closest-side,transparent 62%,${rgba(d.tC, 0.75)} 78%,transparent 96%);opacity:0`); anim(e, [{ transform: 'scale(.02)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 800, delay: w }).finished.then(() => e.remove(), () => e.remove()); } }
    else if (fx === 'flash') { const e = layer('bn-l', over, `background:radial-gradient(circle at ${x}px ${y}px,#fff,${d.tC})`); anim(e, [{ opacity: 0.95 }, { opacity: 0 }], { duration: 560, fill: 'forwards' }).finished.then(() => e.remove(), () => e.remove()); }
    else if (fx === 'burst') { burst(x, y); effect('press'); } else if (fx === 'fire') { [0, 1, 2].forEach((i) => setTimeout(() => root.isConnected && burst(W * (0.2 + 0.3 * i), H * (0.2 + Math.random() * 0.5), 14, 90), i * 190)); }
  }
  const feel = () => { if (d.snd !== 'none' && opts.snd) opts.snd(d.snd); if (d.vib !== 'none' && opts.vib) opts.vib({ light: 9, strong: [18, 30, 24], heart: [14, 90, 22] }[d.vib]); };
  const act = (k, a) => { if (k !== 'none' && opts.go) setTimeout(() => opts.go(k, a), calm ? 0 : 260); }; // l'effet se voit avant de changer d'écran
  const hide = (dx = 0, dy = -40) => { const e = anim(enter, [{ transform: 'none', opacity: 1 }, { transform: `translate3d(${dx}px,${dy}px,0) rotate(${dx / 30}deg)`, opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }); e.finished.then(() => opts.dismiss && opts.dismiss(), () => {}); };

  /* ---------- gestes ---------- */
  const tapOn = d.tap !== 'none' || d.do !== 'none', holdOn = d.hold !== 'none' || d.ho !== 'none', dragOn = d.dragFx !== 'none' && !(d.dragFx === 'throw' && !opts.dismiss) || d.dd !== 'none';
  if (tapOn || holdOn || dragOn) { hand.classList.add('bn-tap'); hand.style.touchAction = d.dragFx === 'scratch' ? 'none' : dragOn ? 'pan-y' : 'manipulation'; if (!opts.nested) { hand.tabIndex = 0; hand.setAttribute('role', 'button'); hand.setAttribute('aria-label', wrap.getAttribute('aria-label') || 'Bannière'); } }
  let g = null, spin = 0; const at = (e) => { const r = wrap.getBoundingClientRect(), z = r.width / W || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
  const back = (from) => anim(hand, [{ transform: from }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,1.6,.35,1)' });
  let sc = null, scDone = false;
  if (d.dragFx === 'scratch') { // couche à gratter : effacée au doigt, tombe quand la moitié est partie
    const c = make('canvas', 'bn-l'); c.width = W * 2; c.height = H * 2; c.style.cssText = `width:${W}px;height:${H}px;clip-path:${innerClip};pointer-events:none`; const x = c.getContext('2d'); x.scale(2, 2); const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, d.scC); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, d.scC); x.fillStyle = d.scC; x.fillRect(0, 0, W, H); x.globalAlpha = 0.45; x.fillStyle = gr; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.fillStyle = 'rgba(20,20,40,.75)'; x.font = '800 17px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.scT, W / 2, H / 2); x.globalCompositeOperation = 'destination-out'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = Math.max(26, H * 0.34); box.append(c); sc = { c, x, cells: new Set() };
  }
  const rub = (x, y) => { if (!sc || scDone) return; const l = g.last || [x, y]; sc.x.beginPath(); sc.x.moveTo(l[0], l[1]); sc.x.lineTo(x + 0.1, y); sc.x.stroke(); const n = Math.ceil(Math.hypot(x - l[0], y - l[1]) / 12) || 1; for (let i = 0; i <= n; i++) { const cx = Math.floor((l[0] + (x - l[0]) * i / n) / W * 12), cy = Math.floor((l[1] + (y - l[1]) * i / n) / H * 4); if (cx >= 0 && cx < 12 && cy >= 0 && cy < 4) sc.cells.add(cx + cy * 12); }
    if (sc.cells.size >= 24) { scDone = true; anim(sc.c, [{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).finished.then(() => sc.c.remove(), () => {}); effect('fire'); feel(); act(d.dd, d.ddA); } };
  hand.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button || e.target.closest('.bn-close')) return; const [x, y] = at(e); g = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: x, ly: y, t: e.timeStamp, on: false, held: false, tr: '' }; if (d.dragFx === 'scratch' && !scDone) { g.on = true; hand.setPointerCapture(e.pointerId); rub(x, y); g.last = [x, y]; } if (holdOn) g.hold = setTimeout(() => { if (!g || g.on) return; g.held = true; effect(d.hold, x, y); feel(); act(d.ho, d.hoA); }, 480); });
  hand.addEventListener('pointermove', (e) => {
    if (!g || g.id !== e.pointerId) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, [x, y] = at(e);
    if (!g.on) { if (!dragOn || g.held || Math.hypot(dx, dy) < 7) return; g.on = true; clearTimeout(g.hold); try { hand.setPointerCapture(e.pointerId); } catch (_) { /* pointeur déjà levé */ } }
    const f = d.dragFx, K = d.dK / 50; g.dx = dx; g.dy = dy;
    if (f === 'scratch') { if (g.last) { rub(x, y); g.last = [x, y]; } return; } if (calm) return;
    if (f === 'tilt') g.tr = `rotateY(${((x / W - 0.5) * 34 * K).toFixed(1)}deg) rotateX(${((0.5 - y / H) * 22 * K).toFixed(1)}deg)`; else if (f === 'pull') { const r = (v) => Math.sign(v) * 60 * K * (1 - 1 / (Math.abs(v) / 90 + 1)); g.tr = `translate3d(${r(dx).toFixed(1)}px,${r(dy).toFixed(1)}px,0) scale(${(1 + Math.min(0.12, Math.abs(dx) / 1400)).toFixed(3)},${(1 - Math.min(0.1, Math.abs(dx) / 1600)).toFixed(3)})`; }
    else if (f === 'spin') { spin = dx * 1.1; g.tr = `rotateY(${spin.toFixed(1)}deg)`; } else if (f === 'throw') g.tr = `translate3d(${dx}px,${dy * 0.3}px,0) rotate(${(dx / 22).toFixed(1)}deg)`; else if (f === 'next' || f === 'flip') g.tr = `translate3d(${(dx * 0.18).toFixed(1)}px,0,0)`;
    else if (f === 'light') { lamp.style.opacity = 1; lamp.style.transform = `translate3d(${x}px,${y}px,0)`; } else if (f === 'trail' && e.timeStamp - (g.tb || 0) > 60 / K) { g.tb = e.timeStamp; bit(x, y, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 50, 800, 9 + Math.random() * 11); }
    if (g.tr) hand.style.transform = g.tr;
  });
  const up = (e) => {
    if (!g || g.id !== e.pointerId) return; const s = g; g = null; clearTimeout(s.hold); if (lamp) lamp.style.opacity = 0; if (s.tr) hand.style.transform = '';
    const ok = e.type === 'pointerup', far = s.on && Math.abs(s.dx || 0) > 46, v = Math.abs(s.dx || 0) / Math.max(1, e.timeStamp - s.t), dir = (s.dx || 0) < 0 ? 1 : -1;
    if (s.on) { hand.dataset.eat = '1'; setTimeout(() => delete hand.dataset.eat, 80); if (d.dragFx === 'scratch') return;
      if (d.dragFx === 'throw' && ok && opts.dismiss && (far && v > 0.4 || Math.abs(s.dx) > W * 0.45)) { feel(); return hide(Math.sign(s.dx) * W * 1.2, 0); }
      if (d.dragFx === 'spin' && !calm) { const to = Math.round((spin + Math.sign(spin) * Math.min(540, v * 420)) / 360) * 360; anim(hand, [{ transform: `rotateY(${spin}deg)` }, { transform: `rotateY(${to}deg)` }], { duration: 900 }); } else if (d.dragFx === 'flip' && far && ok) flip(-dir); else { if (d.dragFx === 'next' && far && ok) next(dir); if (s.tr) back(s.tr); }
      if (far && ok) { if (d.dd !== 'none' || ['next', 'flip'].includes(d.dragFx)) feel(); act(d.dd, d.ddA); } return; }
    if (ok && !s.held && tapOn) { effect(d.tap, s.lx, s.ly); feel(); act(d.do, d.doA); } if (s.held) { hand.dataset.eat = '1'; setTimeout(() => delete hand.dataset.eat, 80); }
  };
  hand.addEventListener('pointerup', up); hand.addEventListener('pointercancel', up);
  hand.addEventListener('click', (e) => { if (hand.dataset.eat || d.do !== 'none' || holdOn && d.ho !== 'none') e.stopPropagation(); }); // une bannière sans action laisse passer le toucher (podium › profil)
  hand.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); effect(d.tap); feel(); act(d.do, d.doA); if (d.dragFx === 'next') next(); } });
  hand.addEventListener('contextmenu', (e) => e.preventDefault());
  if (d.close && opts.dismiss) { const x = make('button', 'bn-close'); x.setAttribute('aria-label', 'Masquer'); x.addEventListener('click', (e) => { e.stopPropagation(); hide(); }); root.append(x); }

  /* ---------- vie : en pause hors écran, arrêt quand la bannière est retirée ---------- */
  let seen = false, first = opts.enter !== false, lt = 0, at0 = 0; root.classList.add('bn-off');
  const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; root.classList.toggle('bn-off', !seen); if (seen && first) { first = false; intro(); } clearInterval(lt); if (seen && (live || d.auto && texts.length > 1)) lt = setInterval(() => { if (!wrap.isConnected) return destroy(); if (document.hidden) return; if (live) live(); if (d.auto && texts.length > 1 && !g && !backOn && (at0 += 0.1) >= d.auto) { at0 = 0; next(); } }, 100); });
  io.observe(wrap); const destroy = () => { io.disconnect(); clearInterval(lt); };
  return { el: wrap, destroy, intro, effect, next, scale: k, h: H * k };
}

/* ---------- bannières de pages : [{ id, def, pages, v }] ; hosts : { page: élément } ---------- */
const OFF = 'critical.banners.off'; let shown = [];
const readOff = () => { try { return JSON.parse(localStorage.getItem(OFF) || '{}') || {}; } catch (e) { return {}; } };
export function mountPages(list, hosts, opts) {
  shown.forEach((b) => { b.destroy(); b.el.remove(); }); shown = []; const off = readOff();
  for (const [page, host] of Object.entries(hosts)) {
    if (!host) continue; let slot = host.querySelector(':scope > .bn-slot');
    const mine = (Array.isArray(list) ? list : []).filter((b) => b && b.def && (b.pages || []).includes(page) && off[b.id] !== b.v).slice(0, page === 'play' ? 1 : 3); // page Jouer : une seule, elle doit rester sans défilement
    if (!mine.length) { if (slot) slot.remove(); continue; }
    if (!slot) { slot = make('div', 'bn-slot'); slot.style.cssText = 'display:flex;flex-direction:column;gap:12px;flex:none;position:relative;z-index:3;overflow:visible'; const hd = host.querySelector(':scope > .hm-hd'); hd ? hd.after(slot) : host.prepend(slot); }
    if (page === 'play') slot.style.margin = '10px 0 8px';
    for (const b of mine) { const m = mount(b.def, { ...opts, width: Math.min(400, innerWidth - 40), maxH: page === 'play' ? Math.max(44, Math.min(84, innerHeight * 0.1)) : 260, dismiss: () => { const o = readOff(); o[b.id] = b.v; try { localStorage.setItem(OFF, JSON.stringify(o)); } catch (e) { /* ignore */ } m.destroy(); m.el.remove(); if (!slot.children.length) slot.remove(); } }); shown.push(m); slot.append(m.el); }
  }
}

/* ---------- modèles de départ (éditeur) ---------- */
export const PRESETS = [
  ['Championne', { title: 'Championne\nUltime', sub: 'Record mondial', h: 96, cut: 24, fs: 24, bA: 3, b3: 1, tap: 'burst', snd: 'rare', gl: 20 }],
  ['Argent royal', { title: 'Médaille d\'argent', c1: '#3d4763', c2: '#141824', bs: 'silver', tc: 'silver', ic: 'silver', glowC: '#aebfe6', shape: 'bevel', cut: 16, tC: '#e6eeff', tap: 'flash' }],
  ['Bronze', { title: 'Médaille de bronze', c1: '#5c2f17', c2: '#1d0d06', bs: 'bronze', tc: 'bronze', ic: 'bronze', glowC: '#e08a50', shape: 'plaque', cut: 14, tC: '#ffb98a' }],
  ['Holographique', { title: 'Édition rare', sub: 'Fais-la briller du doigt', bg: 'conic', c1: '#1b1140', c2: '#0a2a4a', mid: true, c3: '#4a1260', bs: 'rainbow', bw: 3, tc: 'silver', ic: 'gem', iC: '#a9f0ff', s: 'holo', sO: 80, glowC: '#8a6bff', dragFx: 'light', tC: '#ffffff', gl: 40, tap: 'spin' }],
  ['Néon', { title: 'Nouveau mode', sub: 'Touche pour jouer', c1: '#0a0820', c2: '#160a34', pat: 'grid', patC: '#4df3ff', patO: 22, patS: 3, bs: 'grad', bA: 6, tc: 'grad', t1: '#ffffff', t2: '#4df3ff', ic: 'bolt', iC: '#ff4fd8', glowC: '#ff4fd8', glow: 20, s: 'cross', sC: '#4df3ff', shape: 'slant', cut: 18, do: 'bowl', tap: 'flash', tC: '#4df3ff' }],
  ['Galaxie', { title: 'Univers', sub: 'Jusqu\'où iras-tu ?', h: 120, c1: '#5a2bb8', c2: '#060418', mid: true, c3: '#0e5aa8', bgA: 'aurora', ic: 'astre', iz: 96, ip: 'right', al: 'left', p: 'dot', pZ: 4, pC: '#ffffff', pS: 2, pD: 'left', bs: 'grad', b1: '#b57bff', b2: '#4db8ff', bw: 1.5, tc: 'grad', t1: '#ffffff', t2: '#c9b4ff', t3: '#d9d4ff', fs: 30, glowC: '#7a4bff', dragFx: 'tilt', am: 'float', amK: 20 }],
  ['Fête', { title: 'Bon anniversaire', c1: '#ff5f8f', c2: '#7b3bff', ang: 90, bgA: 'slide', p: 'confetti', pD: 'down', pN: 60, bw: 0, tc: 'flat', t1: '#ffffff', font: 'round', tA: 'bounce', ic: 'gift', iC: '#ffffff', ip: 'both', iz: 36, iA: 'swing', shape: 'wave', h: 100, cut: 30, s: 'none', tap: 'fire', tP: 'confetti', snd: 'win', glowC: '#ff5f8f' }],
  ['Flammes', { title: 'En feu', sub: 'Série en cours', bg: 'radial', c1: '#ff7a1f', c2: '#3a0600', p: 'spark', pC: '#ffd070', pS: 8, pN: 60, bs: 'grad', b1: '#ffd15f', b2: '#ff3d1f', tc: 'grad', t1: '#ffffff', t2: '#ffc04a', ic: 'flame', iC: '#ffcf4a', iA: 'pulse', glowC: '#ff5a1f', glow: 24, tw: 'arc', twK: 35, fs: 30, h: 100, tap: 'shake', am: 'breathe', amK: 18 }],
  ['Ticket à gratter', { title: 'Merci de jouer !', sub: 'Tu as trouvé le message', shape: 'ticket', cut: 14, h: 104, ic: 'heart', iC: '#ff5f8f', c1: '#fff1c9', c2: '#ffc65a', tc: 'flat', t1: '#5a2300', t3: '#7a3a08', sh: 0, dragFx: 'scratch', tap: 'none', tP: 'heart', tC: '#ff5f8f', s: 'none', snd: 'win' }],
  ['Annonces', { title: 'Mise à jour', sub: 'Glisse pour lire la suite', alt: 'Nouveau classement|Le podium est dans Social\nNouveaux badges|Pour les trois premiers', auto: 6, dragFx: 'next', c1: '#123a5c', c2: '#0a1530', bs: 'flat', b1: '#4db8ff', bw: 1, tc: 'flat', t1: '#ffffff', t3: '#bfe2ff', font: 'round', up: false, al: 'left', ic: 'bell', iC: '#ffd76a', iA: 'swing', iz: 34, glowC: '#2a8cff', close: true, tap: 'press' }],
  ['Carte secrète', { title: 'Touche-moi', back: 'Tu es une étoile', tap: 'flip', dragFx: 'flip', c1: '#2a1a5c', c2: '#0b0720', pat: 'diamond', patO: 8, bs: 'grad', b1: '#ffd76a', b2: '#b57bff', tc: 'grad', t1: '#ffffff', t2: '#ffd76a', ic: 'star', ip: 'both', iz: 28, shape: 'stamp', cut: 14, h: 96, glowC: '#8a5bff', snd: 'chime' }],
  ['Élégante', { title: 'Avec toute mon admiration', font: 'script', up: false, it: false, fw: '700', fs: 24, ls: 0, c1: '#fdf6ea', c2: '#ead9c0', tc: 'flat', t1: '#5b3a1e', sh: 0, ic: 'none', bs: 'gold', bw: 1.5, b3: 1, b3C: '#c99a45', shape: 'plaque', cut: 12, s: 'sweep', sC: '#ffffff', sT: 7, glowC: '#d9b26a', glowO: 35, tap: 'pulse', tC: '#d9a441' }],
];
