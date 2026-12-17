// Atelier d'astres — moteur de rendu des astres créés par l'administrateur (purement visuel : la physique ne change jamais).
// Sphère calculée point par point (vraie rotation 3D), surfaces procédurales en couches, lumière, verre, formes, effets animés.
// draw(ctx, def, cx, cy, r, t) dessine un astre ; skinMap() donne les apparences équipées pour la partie.

const TAU = Math.PI * 2, KEY = 'critical.atelier.v1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fract = (v) => v - Math.floor(v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t); };

// ---------- bruits (3D, sans raccord sur la sphère) ----------
function h3(i, j, k, s) { let h = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const GR = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]];
function gdot(i, j, k, s, x, y, z) { const g = GR[(h3(i, j, k, s) * 12) | 0]; return g[0] * x + g[1] * y + g[2] * z; }
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function noise(x, y, z, s) { // ≈ [0,1]
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k, u = fade(fx), v = fade(fy), w = fade(fz);
  const a = gdot(i, j, k, s, fx, fy, fz), b = gdot(i + 1, j, k, s, fx - 1, fy, fz), c = gdot(i, j + 1, k, s, fx, fy - 1, fz), d = gdot(i + 1, j + 1, k, s, fx - 1, fy - 1, fz);
  const e = gdot(i, j, k + 1, s, fx, fy, fz - 1), f = gdot(i + 1, j, k + 1, s, fx - 1, fy, fz - 1), g = gdot(i, j + 1, k + 1, s, fx, fy - 1, fz - 1), h = gdot(i + 1, j + 1, k + 1, s, fx - 1, fy - 1, fz - 1);
  const x1 = a + u * (b - a), x2 = c + u * (d - c), x3 = e + u * (f - e), x4 = g + u * (h - g), y1 = x1 + v * (x2 - x1), y2 = x3 + v * (x4 - x3);
  return clamp(0.5 + 0.75 * (y1 + w * (y2 - y1)), 0, 1);
}
function fbm(x, y, z, oct, s) { let a = 0.5, f = 1, sum = 0, n = 0; for (let o = 0; o < oct; o++) { sum += a * noise(x * f, y * f, z * f, s + o * 31); n += a; a *= 0.5; f *= 2.03; } return sum / n; }
function ridged(x, y, z, oct, s) { let a = 0.5, f = 1, sum = 0, n = 0, w = 1; for (let o = 0; o < oct; o++) { let v = 1 - Math.abs(noise(x * f, y * f, z * f, s + o * 31) * 2 - 1); v *= v * w; w = clamp(v * 1.6, 0, 1); sum += a * v; n += a; a *= 0.5; f *= 2.03; } return clamp(sum / n * 1.25, 0, 1); }
const WR = { f1: 0, f2: 0, id: 0 };
function worley(x, y, z, s, jit = 0.9) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let f1 = 9, f2 = 9, id = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const I = i + a, J = j + b, K = k + c, px = I + 0.5 + (h3(I, J, K, s) - 0.5) * jit, py = J + 0.5 + (h3(I, J, K, s + 7) - 0.5) * jit, pz = K + 0.5 + (h3(I, J, K, s + 13) - 0.5) * jit;
    const dx = px - x, dy = py - y, dz = pz - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < f1) { f2 = f1; f1 = d; id = h3(I, J, K, s + 29); } else if (d < f2) f2 = d;
  }
  WR.f1 = f1; WR.f2 = f2; WR.id = id; return WR;
}

// ---------- couleurs ----------
export function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); const n = m ? parseInt(m[1], 16) : 0xffffff; return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
export function toHex(r, g, b) { const f = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }
export function hsl(h, s, l) { h = fract(h / 360); const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t) => { t = fract(t); return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return toHex(f(h + 1 / 3), f(h), f(h - 1 / 3)); }
function lut(stops) { // dégradé → 256 couleurs
  const s = (stops && stops.length ? stops : [[0, '#ffffff']]).map(([p, c]) => [clamp(+p || 0, 0, 1), hex(c)]).sort((a, b) => a[0] - b[0]), o = new Float32Array(768);
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < s.length - 1 && s[k + 1][0] < t) k++; const A = s[k], B = s[Math.min(k + 1, s.length - 1)], w = B[0] > A[0] ? clamp((t - A[0]) / (B[0] - A[0]), 0, 1) : 0; for (let c = 0; c < 3; c++) o[i * 3 + c] = A[1][c] + (B[1][c] - A[1][c]) * w; }
  return o;
}
function hueMat(deg, sat) { // rotation de teinte + saturation (matrice 3×3)
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), lr = 0.213, lg = 0.715, lb = 0.072;
  const m = [lr + c * 0.787 - s * lr, lg - c * lg - s * lg, lb - c * lb + s * 0.928, lr - c * lr + s * 0.143, lg + c * 0.285 + s * 0.14, lb - c * lb - s * 0.283, lr - c * lr - s * 0.787, lg - c * lg + s * lg, lb + c * 0.928 + s * lb];
  for (let r = 0; r < 3; r++) { const L = [lr, lg, lb]; for (let k = 0; k < 3; k++) m[r * 3 + k] = L[k] * (1 - sat) + m[r * 3 + k] * sat; }
  return m;
}

// ---------- modèle ----------
export const KINDS = [['solid', 'Uni'], ['fbm', 'Nuages / continents'], ['ridged', 'Montagnes'], ['bands', 'Bandes gazeuses'], ['swirl', 'Tourbillons'], ['cells', 'Cellules'], ['cracks', 'Fissures'], ['craters', 'Cratères'], ['crystal', 'Cristaux'], ['marble', 'Marbre'], ['spots', 'Taches'], ['stripes', 'Rayures'], ['grid', 'Grille néon'], ['poles', 'Calottes polaires'], ['veins', 'Veines'], ['flesh', 'Chair'], ['storm', 'Grande tache']];
export const FORMS = [['rond', 'Sphère'], ['bosse', 'Bosselée'], ['lobes', 'Lobes'], ['etoile', 'Étoile'], ['poly', 'Polygone'], ['goutte', 'Goutte'], ['coeur', 'Cœur']];
export const MODES = [['normal', 'Normal'], ['add', 'Ajout'], ['mul', 'Multiplier'], ['screen', 'Écran']];
export const RSTYLE = [['plein', 'Plein'], ['poussiere', 'Poussière'], ['disque', 'Disque brûlant'], ['neon', 'Néon']];
let seedN = 17; // graines fixes pour les modèles, aléatoires ensuite
const rs = () => (seedN = (seedN * 48271 + 11) % 2147483647) % 9999;
export function layer(kind = 'fbm', c = ['#1d2b53', '#7ec8ff'], o = {}) { const stops = Array.isArray(c[0]) ? c : c.map((h, i) => [c.length > 1 ? i / (c.length - 1) : 0, h]); return Object.assign({ on: true, kind, c: stops, scale: 2, oct: 5, warp: 0.3, contrast: 1, cover: 1, soft: 0.08, mode: 'normal', op: 1, emit: 0, bump: 0, spec: 0, drift: 0, seed: rs() }, o); }
export function ring(o = {}) { return Object.assign({ on: true, style: 'plein', r0: 1.35, r1: 2.1, open: 22, rot: -14, c: [[0, '#d9c9a3'], [0.5, '#a58a62'], [1, '#efe2c4']], bands: 0.6, op: 0.85, spin: 6, lens: false, seed: rs() }, o); }
export function base() {
  return {
    v: 1, name: 'Mon astre', desc: '', tier: 4, rar: 2,
    shape: { form: 'rond', amp: 0.12, k: 5, seed: 3, rot: 0, squash: 1, size: 1, incl: 18, roll: -16, facets: 0, toon: 0, pixel: 0 },
    layers: [layer('solid', ['#2c4f9e', '#3d6cc8'])],
    light: { az: 140, el: 35, int: 1.15, col: '#fff3e0', amb: 0.16, ambCol: '#5468c8', spec: 0.35, shin: 28, specCol: '#ffffff', rim: 0.35, rimCol: '#8fc7ff', rimPow: 3, term: 0.12, night: 0.6, limb: 0 },
    glass: { on: false, alpha: 0.3, ior: 1.45, refr: 0.75, frost: 0, tint: '#c4ecff', fres: 0.9, streak: 0, caustic: 0.4, core: 0, coreCol: '#ff7ad9' },
    atmo: { glow: 0.35, glowCol: '#79bfff', halo: 0.2, haloCol: '#4f8cff', haloSize: 0.6, corona: 0, coronaCol: '#ffae3d', rays: 0, raysN: 10, rayLen: 1.2, rayCol: '#fff0b0', spikes: 0, spikeCol: '#ffffff' },
    rings: [],
    fx: { sparkle: 0, sparkCol: '#ffffff', aurora: 0, auroraCol: '#4dffb0', flames: 0, flameCol: '#ff6a00', storm: 0, stormCol: '#d4e8ff', waves: 0, waveCol: '#8fd8ff', moons: 0, moonCol: '#cfc8bc', moonSize: 0.18, dust: 0, dustCol: '#ffd9a0', glitch: 0 },
    anim: { spin: 14, pulse: 0, flicker: 0, hue: 0, wobble: 0, twirl: 0, speed: 1 },
    post: { bloom: 0.15, bloomCol: '#9fd0ff', outline: 0, outlineCol: '#000000', sat: 1, bright: 1, contrast: 1, hue: 0 },
  };
}
function merge(d, s) { if (!s || typeof s !== 'object') return d; for (const k of Object.keys(d)) { if (!(k in s)) continue; const a = d[k], b = s[k]; if (Array.isArray(a)) d[k] = Array.isArray(b) ? b : a; else if (a && typeof a === 'object') merge(a, b); else if (typeof a === typeof b) d[k] = b; } return d; }
export function norm(s) { // complète une définition (anciennes versions, import) avec les valeurs par défaut
  const d = merge(base(), s);
  d.layers = (Array.isArray(d.layers) ? d.layers : []).slice(0, 8).map((l) => merge(layer(l && l.kind), l));
  if (!d.layers.length) d.layers.push(layer('solid'));
  d.rings = (Array.isArray(d.rings) ? d.rings : []).slice(0, 3).map((r) => merge(ring(), r));
  d.tier = clamp(d.tier | 0, 0, 12); d.rar = clamp(d.rar | 0, 0, 4); d.name = String(d.name || 'Astre').slice(0, 32); d.desc = String(d.desc || '').slice(0, 200);
  return d;
}
export const clone = (d) => JSON.parse(JSON.stringify(d));

// ---------- texture de surface (carte équirectangulaire) ----------
function layerF(l, px, py, pz, S) {
  const sc = l.scale, x = px * sc + S * 0.37, y = py * sc + S * 0.11, z = pz * sc - S * 0.23; let wx = x, wy = y, wz = z;
  if (l.warp > 0 && l.kind !== 'solid') { const w = l.warp * 1.6; wx += w * (fbm(x + 5.2, y, z, 2, S + 3) - 0.5) * 2; wy += w * (fbm(x, y + 9.1, z, 2, S + 5) - 0.5) * 2; wz += w * (fbm(x, y, z + 3.7, 2, S + 9) - 0.5) * 2; }
  const oc = clamp(l.oct | 0, 1, 7);
  switch (l.kind) {
    case 'solid': return 0.5;
    case 'fbm': return fbm(wx, wy, wz, oc, S);
    case 'ridged': return ridged(wx, wy, wz, oc, S);
    case 'bands': return 0.5 + 0.5 * Math.sin(py * sc * 6 + l.warp * 5 * (fbm(wx, wy * 0.3, wz, 3, S) - 0.5) + S) * (0.75 + 0.25 * fbm(x * 2, y * 8, z * 2, 2, S + 1));
    case 'swirl': { const a = (fbm(x * 0.5, y * 0.5, z * 0.5, 2, S + 2) - 0.5) * 12 * (0.3 + l.warp), c = Math.cos(a), s = Math.sin(a); return fbm(x * c - z * s, y, x * s + z * c, oc, S); }
    case 'cells': return clamp(worley(wx, wy, wz, S).f1 * 1.15, 0, 1);
    case 'cracks': { const w = worley(wx, wy, wz, S); return 1 - sstep(0, 0.09 + 0.1 * (fbm(x * 3, y * 3, z * 3, 2, S) - 0.3), w.f2 - w.f1); }
    case 'craters': { const w = worley(x, y, z, S, 0.8), rad = 0.18 + 0.3 * fract(w.id * 7.3), d = w.f1; if (fract(w.id * 13.1) > 0.75) return 0.5 + (fbm(wx * 2, wy * 2, wz * 2, 3, S) - 0.5) * 0.4; const in_ = d < rad ? 0.22 + 0.3 * (d / rad) ** 3 : 0.5, rim = Math.exp(-(((d - rad) / (rad * 0.28)) ** 2)) * 0.45; return clamp(in_ + rim + (fbm(wx * 2, wy * 2, wz * 2, 3, S) - 0.5) * 0.25, 0, 1); }
    case 'crystal': { const w = worley(wx, wy, wz, S, 1); return fract(w.id * 3.17) * 0.85 + 0.15 * (1 - sstep(0, 0.06, w.f2 - w.f1)); }
    case 'marble': return 0.5 + 0.5 * Math.sin((x + y * 0.6 + z * 0.3) * 2.2 + l.warp * 9 * fbm(x, y, z, oc, S));
    case 'spots': return clamp(1 - worley(wx, wy, wz, S, 1).f1 * 1.5, 0, 1);
    case 'stripes': return 0.5 + 0.5 * Math.sin(Math.atan2(px, pz) * Math.round(sc * 2 + 1) + l.warp * 8 * (fbm(x, y, z, 3, S) - 0.5));
    case 'grid': { const lon = Math.atan2(px, pz) / TAU + 0.5, lat = Math.asin(clamp(py, -1, 1)) / Math.PI + 0.5, n = Math.max(2, Math.round(sc * 4)), w = 0.04 + 0.08 * l.warp, gx = Math.abs(fract(lon * n * 2) - 0.5), gy = Math.abs(fract(lat * n) - 0.5); return Math.max(sstep(0.5 - w, 0.5, gx), sstep(0.5 - w, 0.5, gy)); }
    case 'veins': { // réseau de vaisseaux ramifiés : 1 sur les veines, 0 ailleurs (largeur réglée par « douceur »)
      const a = Math.abs(fbm(wx, wy, wz, oc, S) - 0.5), b = Math.abs(fbm(wx * 2.3, wy * 2.3, wz * 2.3, oc, S + 7) - 0.5), w = 0.012 + 0.05 * clamp(l.soft, 0, 1);
      return Math.max(1 - sstep(0, w, a), 0.75 * (1 - sstep(0, w * 0.6, b))); }
    case 'flesh': { // chair : lobes bombés séparés par des plis sombres et humides
      const w = worley(wx, wy, wz, S), e = sstep(0, 0.42, w.f2 - w.f1); return clamp(0.08 + 0.92 * Math.sqrt(e) * (0.75 + 0.5 * (fbm(x * 2, y * 2, z * 2, 3, S + 4) - 0.5)), 0, 1); }
    case 'storm': { // une seule grande tempête ovale (façon Grande Tache rouge), tourbillon intérieur
      const lon = Math.atan2(px, pz), lat = Math.asin(clamp(py, -1, 1)), sz = 1 / Math.max(0.3, sc), ex = (lon - 0.6) / (0.42 * sz), ey = (lat + 0.38) / (0.19 * sz), d = Math.sqrt(ex * ex + ey * ey);
      if (d >= 1.25) return 0; const sw = Math.cos(d * 9 - Math.atan2(ey, ex) * 2 + 6 * (fbm(wx * 2, wy * 2, wz * 2, 3, S) - 0.5)); return clamp((1 - sstep(0.7, 1.2, d)) * (0.78 + 0.22 * sw), 0, 1); }
    case 'poles': return clamp(Math.abs(py) * 1.15 + (fbm(wx, wy, wz, oc, S) - 0.5) * 0.5 * (0.4 + l.warp), 0, 1);
  }
  return 0.5;
}
const MAPS = new Map();
function buildMap(layers, MW) {
  const MH = MW >> 1, N = MW * MH, key = MW + JSON.stringify(layers); let m = MAPS.get(key); if (m) return m;
  const stat = [], drift = []; for (const l of layers) if (l.on && l.op > 0) (l.drift ? drift : stat).push(l);
  const alb = new Float32Array(N * 3), em = new Float32Array(N * 3), spec = new Float32Array(N), hgt = new Float32Array(N);
  let hasEm = false, hasBump = false, hasSpec = false; const L = stat.map((l) => lut(l.c));
  for (let j = 0; j < MH; j++) {
    const lat = (0.5 - (j + 0.5) / MH) * Math.PI, cl = Math.cos(lat), py = Math.sin(lat);
    for (let i = 0; i < MW; i++) {
      const lon = ((i + 0.5) / MW - 0.5) * TAU, px = Math.sin(lon) * cl, pz = Math.cos(lon) * cl, o = j * MW + i;
      let r = 0, g = 0, b = 0;
      for (let k = 0; k < stat.length; k++) {
        const l = stat[k]; let f = layerF(l, px, py, pz, l.seed | 0); f = clamp((f - 0.5) * l.contrast + 0.5, 0, 1);
        const a = (k === 0 || l.cover >= 1 ? 1 : sstep(1 - l.cover - l.soft, 1 - l.cover + l.soft + 1e-3, f)) * l.op, q = ((f * 255) | 0) * 3, cr = L[k][q], cg = L[k][q + 1], cb = L[k][q + 2];
        if (l.mode === 'add') { r += cr * a; g += cg * a; b += cb * a; } else if (l.mode === 'mul') { r *= 1 - a + cr * a; g *= 1 - a + cg * a; b *= 1 - a + cb * a; } else if (l.mode === 'screen') { r = 1 - (1 - r) * (1 - cr * a); g = 1 - (1 - g) * (1 - cg * a); b = 1 - (1 - b) * (1 - cb * a); } else { r += (cr - r) * a; g += (cg - g) * a; b += (cb - b) * a; }
        if (l.emit) { const e = l.emit * a * (0.25 + 0.75 * f); em[o * 3] += cr * e; em[o * 3 + 1] += cg * e; em[o * 3 + 2] += cb * e; hasEm = true; }
        if (l.bump) { hgt[o] += (f - 0.5) * l.bump * a; hasBump = true; }
        if (l.spec) { spec[o] += (l.spec > 0 ? l.spec * a : l.spec * a); hasSpec = true; }
      }
      alb[o * 3] = r; alb[o * 3 + 1] = g; alb[o * 3 + 2] = b;
    }
  }
  let gu = null, gn = null;
  if (hasBump) {
    gu = new Float32Array(N); gn = new Float32Array(N); const ku = MW / (4 * Math.PI) * 0.05, kv = MH / (2 * Math.PI) * 0.05;
    for (let j = 0; j < MH; j++) { const cl = Math.max(0.15, Math.cos((0.5 - (j + 0.5) / MH) * Math.PI)); for (let i = 0; i < MW; i++) { const o = j * MW + i, e = j * MW + ((i + 1) % MW), w = j * MW + ((i + MW - 1) % MW), n = Math.max(0, j - 1) * MW + i, s = Math.min(MH - 1, j + 1) * MW + i; gu[o] = (hgt[e] - hgt[w]) * ku / cl; gn[o] = (hgt[n] - hgt[s]) * kv; } }
  }
  const dl = drift.map((l) => { const c = new Float32Array(N * 4), lt = lut(l.c); for (let j = 0; j < MH; j++) { const lat = (0.5 - (j + 0.5) / MH) * Math.PI, cl = Math.cos(lat), py = Math.sin(lat); for (let i = 0; i < MW; i++) { const lon = ((i + 0.5) / MW - 0.5) * TAU, o = (j * MW + i) * 4; let f = layerF(l, Math.sin(lon) * cl, py, Math.cos(lon) * cl, l.seed | 0); f = clamp((f - 0.5) * l.contrast + 0.5, 0, 1); const q = ((f * 255) | 0) * 3; c[o] = lt[q]; c[o + 1] = lt[q + 1]; c[o + 2] = lt[q + 2]; c[o + 3] = (l.cover >= 1 ? 1 : sstep(1 - l.cover - l.soft, 1 - l.cover + l.soft + 1e-3, f)) * l.op; } } return { c, drift: l.drift, mode: l.mode, emit: l.emit }; });
  m = { MW, MH, alb, em: hasEm ? em : null, spec: hasSpec ? spec : null, gu, gn, dl };
  MAPS.set(key, m); if (MAPS.size > 24) MAPS.delete(MAPS.keys().next().value);
  return m;
}
// Cartes calculées dans un fil séparé (js/realw.js) : bake() là-bas, adopt() ici (même clé que buildMap)
export function bake(layers, MW) { return buildMap(layers, MW); }
export function adopt(layers, MW, m) { const key = MW + JSON.stringify(layers); if (!MAPS.has(key)) { MAPS.set(key, m); if (MAPS.size > 24) MAPS.delete(MAPS.keys().next().value); } }
export function hasMap(layers, MW) { return MAPS.has(MW + JSON.stringify(layers)); }
let bw = null, bwN = 0, bwT = 0; const bwWait = new Map();
// carte de surface calculée dans un fil à part (js/realw.js), puis cb() : rien ne gèle l'écran
export function baked(layers, MW, cb) {
  if (hasMap(layers, MW)) return cb();
  const key = MW + JSON.stringify(layers); let w = bwWait.get(key); if (w) return w.push(cb); bwWait.set(key, [cb]);
  try {
    if (!bw) { bw = new Worker(new URL('./realw.js', import.meta.url), { type: 'module' });
      bw.onmessage = (e) => { const { id, m } = e.data, l = bwWait.get(id); bwWait.delete(id); try { adopt(JSON.parse(id.slice(String(m.MW).length)), m.MW, m); } catch (er) { /* ignore */ } if (l) for (const f of l) f(); if (--bwN <= 0) { clearTimeout(bwT); bwT = setTimeout(() => { if (bwN <= 0 && bw) { bw.terminate(); bw = null; } }, 15000); } };
      bw.onerror = () => { const all = [...bwWait.values()].flat(); bwWait.clear(); bw = null; bwN = 0; for (const f of all) f(); }; }
    bwN++; bw.postMessage({ id: key, layers, MW });
  } catch (e) { bwWait.delete(key); cb(); }
}

// ---------- silhouette ----------
function rhoFn(sh, t, an) {
  const f = sh.form, A = sh.amp * (1 + (an.wobble || 0) * 0.6 * Math.sin(t * 2.1)), k = Math.max(2, Math.round(sh.k)), ph = (sh.rot + (an.twirl || 0) * t) * Math.PI / 180 + (an.wobble || 0) * 0.3 * Math.sin(t * 1.3), S = sh.seed | 0;
  if (f === 'rond' && !an.wobble) return null;
  if (f === 'rond') return (a) => 1 + 0.06 * an.wobble * Math.sin(3 * a + t * 3) * Math.sin(2 * a - t * 2);
  if (f === 'bosse') { const P = [1, 2, 3, 4, 5, 7].map((h) => [h + 1, h3(h, S, 1, 3) * TAU, 1 / (h + 1)]); return (a) => { let s = 0; for (const [q, p, w] of P) s += Math.sin(q * a + p + ph * q * 0.3) * w; return 1 + A * s * 0.9; }; }
  if (f === 'lobes') return (a) => 1 + A * Math.cos(k * (a - ph));
  if (f === 'etoile') return (a) => 1 - A * 0.55 + A * 1.3 * Math.abs(Math.cos(k * (a - ph) / 2)) ** 5;
  if (f === 'poly') { const st = TAU / k; return (a) => { const q = fract((a - ph) / st) * st - st / 2, p = Math.cos(Math.PI / k) / Math.cos(q); return 1 + (p - 1) * clamp(A * 4, 0, 1); }; }
  if (f === 'goutte') return (a) => { const s = -Math.sin(a - ph); return 1 + A * 2.2 * Math.max(0, s) ** 4 - A * 0.3; };
  if (f === 'coeur') return (a) => { const q = a - ph + Math.PI / 2, s = Math.sin(q), c = Math.cos(q); return clamp(1 - A * 1.4 * Math.max(0, -s) ** 3 * (0.6 + 0.4 * Math.abs(c)) + A * 1.2 * Math.max(0, s) * Math.abs(Math.sin(q * 2)) ** 2 - A * 0.9 * Math.exp(-((q - Math.PI / 2) ** 2) * 14), 0.2, 2); };
  return null;
}
export function extent(d) { // demi-taille du sprite / rayon
  let e = 1.05 * (d.shape.form === 'rond' ? 1 : 1 + Math.abs(d.shape.amp) * 1.3) * Math.max(1, d.shape.squash) * clamp(d.shape.size, 0.5, 1.4) * (1 + d.anim.pulse * 0.06);
  const a = d.atmo, fx = d.fx;
  if (a.halo > 0) e = Math.max(e, 1 + a.haloSize); if (a.corona > 0) e = Math.max(e, 1 + a.corona * 0.75); if (a.rays > 0) e = Math.max(e, 1 + a.rayLen * 0.9); if (a.spikes > 0) e = Math.max(e, 1 + a.spikes * 1.2);
  for (const r of d.rings) if (r.on) e = Math.max(e, r.r1 + 0.05);
  if (fx.moons > 0) e = Math.max(e, 2.25); if (fx.flames > 0) e = Math.max(e, 1.6); if (fx.waves > 0) e = Math.max(e, 1 + fx.waves * 0.9); if (fx.dust > 0) e = Math.max(e, 1.9); if (fx.aurora > 0) e = Math.max(e, 1.35); if (fx.sparkle > 0) e = Math.max(e, 1.5);
  if (d.post.bloom > 0) e = Math.max(e, 1 + d.post.bloom * 0.5);
  return clamp(e, 1.1, 2.6);
}
export function animated(d) {
  const a = d.anim, x = d.fx, t = d.atmo;
  return !!(a.spin || a.pulse || a.flicker || a.hue || a.wobble || (a.twirl && d.shape.form !== 'rond') || d.layers.some((l) => l.on && l.drift) || t.corona || t.rays || x.sparkle || x.aurora || x.flames || x.storm || x.waves || x.moons || x.dust || x.glitch || d.rings.some((r) => r.on && r.spin));
}

// ---------- corps (calcul point par point) ----------
// Géométrie (par pixel, constante pendant la rotation propre : seule la texture glisse) puis ombrage à chaque image.
const GEO = new Map();
function geometry(d, D, t, MW, MH) {
  const sh = d.shape, L = d.light, G = d.glass, an = d.anim, dynShape = an.wobble || (an.twirl && sh.form !== 'rond');
  const key = [D, MW, dynShape ? t.toFixed(3) : '', JSON.stringify(sh), L.az, L.el, L.term, L.shin, L.rim, L.rimPow, G.on ? JSON.stringify(G) : '', an.wobble, an.twirl].join('|'); let g = GEO.get(key); if (g) return g;
  const pix = sh.pixel >= 6, R = pix ? Math.round(sh.pixel / 2) : Math.max(4, D / 2), rho = rhoFn(sh, t, an), E = rho ? 1 + Math.abs(sh.amp) * 1.6 + 0.1 : 1, sq = clamp(sh.squash, 0.5, 1.6);
  const W = Math.ceil(2 * R * E * Math.max(1, sq)) + 2, C = W / 2;
  const inc = -sh.incl * Math.PI / 180, rol = -sh.roll * Math.PI / 180, cz = Math.cos(rol), sz = Math.sin(rol), ci = Math.cos(inc), si = Math.sin(inc);
  const toB = (x, y, z) => { let a = x * cz - y * sz, b = x * sz + y * cz; x = a; y = b; a = y * ci - z * si; b = y * si + z * ci; return [x, a, b]; }; // vue → corps (sans rotation propre)
  const toV = (x, y, z) => { let a = y * ci + z * si, b = -y * si + z * ci; y = a; z = b; a = x * cz + y * sz; b = -x * sz + y * cz; return [a, b, z]; }; // corps → vue
  const az = L.az * Math.PI / 180, el = L.el * Math.PI / 180, lv = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)], hl = Math.sqrt(lv[0] ** 2 + lv[1] ** 2 + (lv[2] + 1) ** 2) || 1, hv = [lv[0] / hl, lv[1] / hl, (lv[2] + 1) / hl];
  const fac = sh.facets | 0, fstep = fac ? Math.PI / fac : 0, eta = 1 / Math.max(1.01, G.ior), term = L.term, shin = Math.max(1, L.shin);
  const cap = W * W, P = new Int32Array(cap), A = new Float32Array(cap), U = new Float32Array(cap), V = new Float32Array(cap), N = new Float32Array(cap * 3), T = new Float32Array(cap * 6), DIF = new Float32Array(cap), SPG = new Float32Array(cap), RIM = new Float32Array(cap), Z = new Float32Array(cap);
  const UG = G.on ? new Float32Array(cap) : null, VG = G.on ? new Float32Array(cap) : null, CAU = G.on ? new Float32Array(cap) : null, STR = G.on ? new Float32Array(cap) : null, GA = G.on ? new Float32Array(cap) : null;
  const uv = (bx, by, bz) => [(Math.atan2(bx, bz) / TAU + 0.5) * MW - 0.5, (0.5 - Math.asin(by < -1 ? -1 : by > 1 ? 1 : by) / Math.PI) * MH - 0.5];
  let n = 0;
  for (let j = 0; j < W; j++) {
    const yy = (j + 0.5 - C) / R / sq;
    for (let i = 0; i < W; i++) {
      const xx = (i + 0.5 - C) / R, d2 = xx * xx + yy * yy; if (d2 > E * E) continue;
      const dd = Math.sqrt(d2), rr = rho ? rho(Math.atan2(yy, xx)) : 1; if (dd > rr + 1.5 / R) continue;
      const edge = clamp((rr - dd) * R * (pix ? 4 : 1) + 0.5, 0, 1); if (edge <= 0) continue;
      let sx = xx / rr, sy = -yy / rr; const s2 = sx * sx + sy * sy, z = s2 < 1 ? Math.sqrt(1 - s2) : 0; if (s2 > 1) { const k = 1 / Math.sqrt(s2); sx *= k; sy *= k; }
      let [bx, by, bz] = toB(sx, sy, z), nx = sx, ny = sy, nz = z;
      if (fac) { const lon = Math.atan2(bx, bz), lat = Math.asin(clamp(by, -1, 1)), la = (Math.floor(lat / fstep) + 0.5) * fstep, w = fstep * 1.6 / Math.max(0.35, Math.cos(la)), lo = (Math.floor(lon / w) + 0.5) * w, cl = Math.cos(la); bx = Math.sin(lo) * cl; by = Math.sin(la); bz = Math.cos(lo) * cl; [nx, ny, nz] = toV(bx, by, bz); }
      const [u, v] = uv(bx, by, bz); P[n] = j * W + i; A[n] = edge; U[n] = u; V[n] = v; N[n * 3] = nx; N[n * 3 + 1] = ny; N[n * 3 + 2] = nz; Z[n] = z;
      const cl = Math.sqrt(bx * bx + bz * bz) || 1e-6, cs = bz / cl, sn = bx / cl, e = toV(cs, 0, -sn), no = toV(-by * sn, cl, -by * cs); T.set(e, n * 6); T.set(no, n * 6 + 3);
      let dif = (nx * lv[0] + ny * lv[1] + nz * lv[2] + term) / (1 + term); DIF[n] = dif < 0 ? 0 : dif > 1 ? 1 : dif;
      SPG[n] = Math.max(0, nx * hv[0] + ny * hv[1] + nz * hv[2]) ** shin; const fres = 1 - Math.max(0, z); RIM[n] = L.rim * fres ** L.rimPow;
      if (G.on) {
        const ix = 0, iy = 0, iz = -1, c = -(nx * ix + ny * iy + nz * iz), k = 1 - eta * eta * (1 - c * c); let tx = ix, ty = iy, tz = iz; if (k > 0) { const f = eta * c - Math.sqrt(k); tx = eta * ix + f * nx; ty = eta * iy + f * ny; tz = eta * iz + f * nz; }
        const tt = -2 * (sx * tx + sy * ty + z * tz), [gx, gy, gz] = toB(sx + tx * tt, sy + ty * tt, z + tz * tt), [ug, vg] = uv(gx, gy, gz); UG[n] = ug; VG[n] = vg;
        CAU[n] = Math.max(0, -(sx * lv[0] + sy * lv[1] + z * lv[2])) ** 5 * G.caustic * 1.4; STR[n] = Math.max(0, 1 - Math.abs(sx * 0.72 + sy * 0.69 - 0.35) * 9) ** 2 * G.streak * (0.4 + 0.6 * z);
        GA[n] = clamp(G.alpha + (1 - G.alpha) * (fres ** 2.5 * G.fres + G.frost * 0.45), 0, 1);
      }
      n++;
    }
  }
  g = { n, W, R, pix, P, A, U, V, N, T, DIF, SPG, RIM, Z, UG, VG, CAU, STR, GA, lv, hv, shin };
  GEO.set(key, g); if (GEO.size > 20) GEO.delete(GEO.keys().next().value);
  return g;
}
const BODY = new Map();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function renderBody(d, D, t, q) {
  const sh = d.shape, L = d.light, G = d.glass, P = d.post, an = d.anim, dyn = an.spin || an.hue || an.wobble || (an.twirl && sh.form !== 'rond') || d.layers.some((l) => l.on && l.drift);
  const key = [D, q, dyn ? t.toFixed(3) : '', JSON.stringify(d.layers), JSON.stringify(sh), JSON.stringify(L), JSON.stringify(G), JSON.stringify(P), an.spin, an.hue, an.wobble, an.twirl].join('|'), hit = BODY.get(key); if (hit) return hit;
  const M = buildMap(d.layers, q === 'lo' ? 128 : q === 'game' ? 256 : 384), MW = M.MW, MH = M.MH, alb = M.alb, em = M.em, sp = M.spec, gu = M.gu, gn = M.gn;
  const g = geometry(d, D, t, MW, MH), W = g.W;
  let cv = null, res = null; const reuse = dyn && BODY.get('dyn:' + D + ':' + W + ':' + q + ':' + JSON.stringify(sh)); // en animation : même toile, réécrite
  if (reuse && reuse.k === key) return reuse;
  if (reuse) { res = reuse; cv = reuse.c; } else { cv = canvas(W, W); res = { c: cv, R: g.R, W, pix: g.pix, img: cv.getContext('2d').createImageData(W, W) }; if (dyn) BODY.set('dyn:' + D + ':' + W + ':' + q + ':' + JSON.stringify(sh), res); }
  const out = res.img.data; out.fill(0);
  const lc = hex(L.col), ac = hex(L.ambCol), scl = hex(L.specCol), rc = hex(L.rimCol), tint = hex(G.tint), Mh = hueMat(P.hue + an.hue * t * 60, P.sat);
  const I = L.int, amb = L.amb, term = L.term, toon = sh.toon | 0, glass = G.on, lv = g.lv, hv = g.hv, shin = g.shin, night = L.night, spec0 = L.spec;
  const off = fract(-(an.spin * t + (sh.seed | 0) * 17) / 360) * MW, dls = M.dl.map((l) => ({ ...l, off: fract(l.drift * t / 360) * MW }));
  const ambR = amb * ac[0], ambG = amb * ac[1], ambB = amb * ac[2], lr = I * lc[0], lg = I * lc[1], lb = I * lc[2], tr = 0.35 + 0.65 * tint[0], tg = 0.35 + 0.65 * tint[1], tb = 0.35 + 0.65 * tint[2], fr = G.frost, con = P.contrast, br = P.bright;
  const o = new Float32Array(9), o2 = new Float32Array(9);
  const sample = (u, v, s) => {
    u += off; u -= Math.floor(u / MW) * MW; if (v < 0) v = 0; else if (v > MH - 1.001) v = MH - 1.001;
    const i0 = u | 0, fu = u - i0, j0 = v | 0, fv = v - j0, a = i0 % MW, b = (a + 1) % MW, r0 = j0 * MW, r1 = r0 + MW, w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv, A_ = r0 + a, B_ = r0 + b, C_ = r1 + a, D_ = r1 + b, A3 = A_ * 3, B3 = B_ * 3, C3 = C_ * 3, D3 = D_ * 3;
    s[0] = alb[A3] * w00 + alb[B3] * w10 + alb[C3] * w01 + alb[D3] * w11; s[1] = alb[A3 + 1] * w00 + alb[B3 + 1] * w10 + alb[C3 + 1] * w01 + alb[D3 + 1] * w11; s[2] = alb[A3 + 2] * w00 + alb[B3 + 2] * w10 + alb[C3 + 2] * w01 + alb[D3 + 2] * w11;
    if (em) { s[3] = em[A3] * w00 + em[B3] * w10 + em[C3] * w01 + em[D3] * w11; s[4] = em[A3 + 1] * w00 + em[B3 + 1] * w10 + em[C3 + 1] * w01 + em[D3 + 1] * w11; s[5] = em[A3 + 2] * w00 + em[B3 + 2] * w10 + em[C3 + 2] * w01 + em[D3 + 2] * w11; } else s[3] = s[4] = s[5] = 0;
    s[6] = sp ? sp[A_] * w00 + sp[B_] * w10 + sp[C_] * w01 + sp[D_] * w11 : 0;
    if (gu) { s[7] = gu[A_] * w00 + gu[B_] * w10 + gu[C_] * w01 + gu[D_] * w11; s[8] = gn[A_] * w00 + gn[B_] * w10 + gn[C_] * w01 + gn[D_] * w11; } else s[7] = s[8] = 0;
    for (let q2 = 0; q2 < dls.length; q2++) { // couches en mouvement (nuages…)
      const l = dls[q2]; let uu = u - l.off; uu -= Math.floor(uu / MW) * MW; const k = (Math.min(MH - 1, (v + 0.5) | 0) * MW + (((uu + 0.5) | 0) % MW)) * 4, c = l.c, al = c[k + 3]; if (!al) continue;
      if (l.mode === 'add') { s[0] += c[k] * al; s[1] += c[k + 1] * al; s[2] += c[k + 2] * al; } else if (l.mode === 'mul') { s[0] *= 1 - al + c[k] * al; s[1] *= 1 - al + c[k + 1] * al; s[2] *= 1 - al + c[k + 2] * al; } else if (l.mode === 'screen') { s[0] = 1 - (1 - s[0]) * (1 - c[k] * al); s[1] = 1 - (1 - s[1]) * (1 - c[k + 1] * al); s[2] = 1 - (1 - s[2]) * (1 - c[k + 2] * al); } else { s[0] += (c[k] - s[0]) * al; s[1] += (c[k + 1] - s[1]) * al; s[2] += (c[k + 2] - s[2]) * al; }
      if (l.emit) { s[3] += c[k] * al * l.emit; s[4] += c[k + 1] * al * l.emit; s[5] += c[k + 2] * al * l.emit; } s[6] *= 1 - al * 0.8; s[7] *= 1 - al; s[8] *= 1 - al;
    }
  };
  const soft = (x) => (x > 0.8 ? 0.8 + 0.2 * (1 - Math.exp((0.8 - x) * 5)) : x);
  const { n, P: PX, A, U, V, N, T, DIF, SPG, RIM, UG, VG, CAU, STR, GA, Z } = g, limb = L.limb || 0;
  for (let k = 0; k < n; k++) {
    sample(U[k], V[k], o);
    let dif = DIF[k], spg = SPG[k];
    if (o[7] || o[8]) { const t6 = k * 6; let nx = N[k * 3] - o[7] * T[t6] - o[8] * T[t6 + 3], ny = N[k * 3 + 1] - o[7] * T[t6 + 1] - o[8] * T[t6 + 4], nz = N[k * 3 + 2] - o[7] * T[t6 + 2] - o[8] * T[t6 + 5]; const nl = Math.sqrt(nx * nx + ny * ny + nz * nz); nx /= nl; ny /= nl; nz /= nl; dif = (nx * lv[0] + ny * lv[1] + nz * lv[2] + term) / (1 + term); dif = dif < 0 ? 0 : dif > 1 ? 1 : dif; spg = Math.max(0, nx * hv[0] + ny * hv[1] + nz * hv[2]) ** shin; }
    if (toon) dif = Math.ceil(dif * toon - 0.15) / toon;
    let spk = spg * (spec0 + o[6]) * (dif > 0 ? 1 : 0); if (toon) spk = spk > 0.35 ? 0.9 : 0;
    let ar = o[0], ag = o[1], ab = o[2], e0 = o[3], e1 = o[4], e2 = o[5], alpha = A[k];
    if (glass) { // le verre montre l'intérieur, réfracté (inversé et grossi)
      sample(UG[k], VG[k], o2); const w = G.refr; ar += (o2[0] - ar) * w; ag += (o2[1] - ag) * w; ab += (o2[2] - ab) * w; e0 += (o2[3] - e0) * w; e1 += (o2[4] - e1) * w; e2 += (o2[5] - e2) * w;
      ar *= tr; ag *= tg; ab *= tb; ar += (0.85 - ar) * fr * 0.5; ag += (0.9 - ag) * fr * 0.5; ab += (0.95 - ab) * fr * 0.5; alpha *= GA[k];
    }
    const lit = glass ? 0.55 + 0.45 * dif : dif, nf = 1 - night * dif;
    spk *= glass ? 2.2 * I : I; const rim = RIM[k];
    let r = ar * (ambR + lr * lit) + e0 * nf + scl[0] * spk + rc[0] * rim, gg = ag * (ambG + lg * lit) + e1 * nf + scl[1] * spk + rc[1] * rim, b = ab * (ambB + lb * lit) + e2 * nf + scl[2] * spk + rc[2] * rim;
    if (glass) { const cs = CAU[k], s = STR[k]; r += lc[0] * cs * tint[0] + s; gg += lc[1] * cs * tint[1] + s; b += lc[2] * cs * tint[2] + s; alpha = Math.min(1, alpha + cs * 0.5 + s * 0.6 + spk * 0.7); }
    if (limb) { const f = 1 - limb * (1 - Math.sqrt(Z[k])); r *= f; gg *= f; b *= f; } // assombrissement centre-bord (étoiles)
    const R2 = soft(((Mh[0] * r + Mh[1] * gg + Mh[2] * b - 0.5) * con + 0.5) * br), G2 = soft(((Mh[3] * r + Mh[4] * gg + Mh[5] * b - 0.5) * con + 0.5) * br), B2 = soft(((Mh[6] * r + Mh[7] * gg + Mh[8] * b - 0.5) * con + 0.5) * br);
    const p = PX[k] * 4; out[p] = R2 * 255; out[p + 1] = G2 * 255; out[p + 2] = B2 * 255; out[p + 3] = alpha * 255;
  }
  cv.getContext('2d').putImageData(res.img, 0, 0); res.k = key;
  if (!dyn) { BODY.set(key, res); if (BODY.size > 40) BODY.delete(BODY.keys().next().value); }
  return res;
}

// ---------- dessin complet ----------
function rgba(c, a, M) { let [r, g, b] = hex(c); if (M) { const R = M[0] * r + M[1] * g + M[2] * b, G = M[3] * r + M[4] * g + M[5] * b, B = M[6] * r + M[7] * g + M[8] * b; r = R; g = G; b = B; } return `rgba(${Math.round(clamp(r, 0, 1) * 255)},${Math.round(clamp(g, 0, 1) * 255)},${Math.round(clamp(b, 0, 1) * 255)},${clamp(a, 0, 1).toFixed(3)})`; }
function shapePath(x, d, cx, cy, r, t, grow = 0) {
  const sh = d.shape, rho = rhoFn(sh, t, d.anim), sq = clamp(sh.squash, 0.5, 1.6); x.beginPath();
  if (!rho) { x.ellipse(cx, cy, r + grow, r * sq + grow, 0, 0, TAU); return; }
  for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, k = rho(a) * r + grow; i ? x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k * sq) : x.moveTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k * sq); }
  x.closePath();
}
function ringPass(x, d, cx, cy, r, t, front, M) {
  for (const g of d.rings) {
    if (!g.on || g.op <= 0) continue; const sy = Math.max(0.04, Math.sin(g.open * Math.PI / 180)), lt = lut(g.c), n = 36, r0 = g.r0 * r, r1 = g.r1 * r, rot = (g.spin || 0) * t * Math.PI / 180;
    x.save(); x.translate(cx, cy); x.rotate(g.rot * Math.PI / 180); x.beginPath(); front ? x.rect(-r1 - 2, 0, r1 * 2 + 4, r1 + 2) : x.rect(-r1 - 2, -r1 - 2, r1 * 2 + 4, r1 + 2); x.clip(); x.scale(1, sy);
    const S = g.seed | 0, glow = g.style === 'disque' || g.style === 'neon'; if (glow) x.globalCompositeOperation = 'lighter';
    if (g.style === 'poussiere') {
      for (let i = 0; i < 260; i++) { const a = h3(i, S, 1, 2) * TAU + rot * (0.6 + 0.8 * h3(i, S, 2, 2)), f = h3(i, S, 3, 2), rad = r0 + (r1 - r0) * f, q = ((f * 255) | 0) * 3, px = Math.cos(a) * rad, py = Math.sin(a) * rad; if (front ? py < 0 : py > 0) continue; x.fillStyle = rgba(toHex(lt[q], lt[q + 1], lt[q + 2]), g.op * (0.4 + 0.6 * h3(i, S, 4, 2)), M); const s = r * 0.02 * (0.5 + h3(i, S, 5, 2)); x.fillRect(px - s, py - s, s * 2, s * 2); }
    } else {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n, q = ((f * 255) | 0) * 3, band = g.style === 'neon' ? (Math.abs(fract(f * 4) - 0.5) < 0.08 ? 1 : 0.05) : 1 - g.bands * (0.5 + 0.5 * Math.sin(f * 37 + S) * Math.sin(f * 13 + S * 3)) * 0.9, edge = sstep(0, 0.12, f) * sstep(1, 0.85, f);
        x.lineWidth = (r1 - r0) / n + 0.6;
        if (g.style === 'disque') { const gr = x.createLinearGradient(-r1, 0, r1, 0), al = g.op * band * edge * (1.2 - f * 0.7), c = toHex(lt[q], lt[q + 1], lt[q + 2]); gr.addColorStop(0, rgba(c, al * 1.3, M)); gr.addColorStop(0.5, rgba(c, al * 0.7, M)); gr.addColorStop(1, rgba(c, al * 0.35, M)); x.strokeStyle = gr; x.beginPath(); const tw = rot * (1.6 - f); for (let k = 0; k < 6; k++) { x.globalAlpha = 0.45 + 0.55 * h3(i, k, S, 9); x.beginPath(); x.arc(0, 0, r0 + (r1 - r0) * f, tw + k * TAU / 6, tw + (k + 0.9) * TAU / 6); x.stroke(); } x.globalAlpha = 1; continue; }
        x.strokeStyle = rgba(toHex(lt[q], lt[q + 1], lt[q + 2]), g.op * band * edge, M); x.beginPath(); x.arc(0, 0, r0 + (r1 - r0) * f, 0, TAU); x.stroke();
      }
    }
    x.restore();
    if (front && g.lens && g.style === 'disque') { // lentille gravitationnelle : l'arrière du disque apparaît au-dessus de l'astre
      x.save(); x.globalCompositeOperation = 'lighter'; x.translate(cx, cy); x.rotate(g.rot * Math.PI / 180); const rm = (r0 + r1) / 2;
      for (let k = 0; k < 2; k++) { x.strokeStyle = rgba(g.c[Math.min(k + 1, g.c.length - 1)][1], g.op * (0.3 - k * 0.1), M); x.lineWidth = (r1 - r0) * (0.12 - k * 0.04); x.beginPath(); x.ellipse(0, 0, r * (1.08 + k * 0.06), r * (1.08 + k * 0.06) * (0.9 + (1 - sy) * 0.1), 0, Math.PI, TAU); x.stroke(); }
      x.strokeStyle = rgba(g.c[0][1], g.op * 0.55, M); x.lineWidth = Math.max(1, r * 0.015); x.beginPath(); x.arc(0, 0, r * 1.03, 0, TAU); x.stroke();
      x.globalAlpha = g.op * 0.4; x.lineWidth = (r1 - r0) * 0.22; const gr = x.createLinearGradient(-rm, 0, rm, 0); gr.addColorStop(0, rgba(g.c[0][1], 1, M)); gr.addColorStop(1, rgba(g.c[g.c.length - 1][1], 0.4, M)); x.strokeStyle = gr; x.beginPath(); x.ellipse(0, -r * 0.05, rm * 0.75, r * 1.15, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
      x.restore();
    }
  }
}
function moonPass(x, d, cx, cy, r, t, front, M) {
  const fx = d.fx, n = Math.round(fx.moons); if (!n) return; const tilt = (d.rings[0] ? d.rings[0].rot : d.shape.roll) * Math.PI / 180, op = Math.sin(((d.rings[0] ? d.rings[0].open : 18) + 6) * Math.PI / 180), az = d.light.az * Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const R = r * (1.55 + i * 0.22), a = t * (0.9 - i * 0.18) + i * 2.4, z = Math.sin(a); if (front !== z > 0) continue;
    const lx = Math.cos(a) * R, ly = z * R * op, px = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt), py = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt), s = r * fx.moonSize * (1 - i * 0.18) * (0.85 + 0.15 * z);
    const g = x.createRadialGradient(px + Math.cos(az) * s * 0.4, py - Math.sin(az) * s * 0.4, s * 0.1, px, py, s); g.addColorStop(0, rgba(fx.moonCol, 1, M)); g.addColorStop(0.7, rgba(fx.moonCol, 0.85, M)); g.addColorStop(1, 'rgba(0,0,0,0.9)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill();
  }
}
export function draw(x, d, cx, cy, r, t = 0, o = {}) {
  const an = d.anim, A = d.atmo, fx = d.fx, P = d.post, tt = t * (an.speed || 1), M = hueMat(P.hue + an.hue * tt * 60, P.sat);
  const pulse = 1 + an.pulse * 0.06 * Math.sin(tt * 3.2), flick = an.flicker ? 1 - an.flicker * 0.35 * (0.5 + 0.5 * Math.sin(tt * 23) * Math.sin(tt * 7.7 + 1)) : 1;
  const R = r * clamp(d.shape.size, 0.5, 1.4) * pulse, scale = (x.getTransform ? x.getTransform().a : 1) || 1;
  x.save();
  // --- arrière-plan : halo, couronne, rayons, poussière, anneaux et lunes arrière
  x.globalCompositeOperation = 'lighter';
  if (A.halo > 0) { const g = x.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * (1 + A.haloSize)); g.addColorStop(0, rgba(A.haloCol, A.halo * flick, M)); g.addColorStop(0.35, rgba(A.haloCol, A.halo * 0.45 * flick, M)); g.addColorStop(1, rgba(A.haloCol, 0, M)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * (1 + A.haloSize), 0, TAU); x.fill(); }
  if (A.rays > 0) { const n = Math.max(1, Math.round(A.raysN)), len = R * (1 + A.rayLen * 0.9); for (let i = 0; i < n; i++) { const a = i / n * TAU + tt * 0.25 + Math.sin(i * 3.1) * 0.2, w = (0.05 + 0.05 * h3(i, 3, 1, 1)) * (n <= 2 ? 1.6 : 1), l = len * (0.7 + 0.3 * Math.sin(tt * 1.3 + i * 1.7)), g = x.createLinearGradient(cx, cy, cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.addColorStop(0, rgba(A.rayCol, A.rays * 0.7 * flick, M)); g.addColorStop(1, rgba(A.rayCol, 0, M)); x.fillStyle = g; x.beginPath(); x.moveTo(cx + Math.cos(a - w * 3) * R * 0.3, cy + Math.sin(a - w * 3) * R * 0.3); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.lineTo(cx + Math.cos(a + w * 3) * R * 0.3, cy + Math.sin(a + w * 3) * R * 0.3); x.fill(); } }
  if (A.corona > 0) for (let L = 0; L < 2; L++) { const n = 72, g = x.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * (1 + A.corona * 0.75)); g.addColorStop(0, rgba(A.coronaCol, 0.9 * A.corona * flick, M)); g.addColorStop(0.45, rgba(A.coronaCol, 0.35 * A.corona * flick, M)); g.addColorStop(1, rgba(A.coronaCol, 0, M)); x.fillStyle = g; x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, k = R * (1 + A.corona * (0.18 + 0.5 * (noise(Math.cos(a) * 2.2 + L * 9, Math.sin(a) * 2.2, tt * 0.45 + L * 3, 77) - 0.25))); i ? x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k) : x.moveTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } x.fill(); }
  if (fx.dust > 0) { const n = Math.round(fx.dust * 70); for (let i = 0; i < n; i++) { const a = h3(i, 1, 2, 3) * TAU + tt * (0.3 + h3(i, 2, 2, 3) * 0.7), rad = R * (1.15 + h3(i, 3, 2, 3) * 0.7), py = Math.sin(a) * rad * 0.35; if (py < 0) { x.fillStyle = rgba(fx.dustCol, 0.5 * fx.dust, M); const s = R * 0.018 * (0.5 + h3(i, 4, 2, 3)); x.fillRect(cx + Math.cos(a) * rad - s, cy + py - s, s * 2, s * 2); } } }
  if (d.glass.on && d.glass.core > 0) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 0.75); g.addColorStop(0, rgba(d.glass.coreCol, d.glass.core * flick, M)); g.addColorStop(1, rgba(d.glass.coreCol, 0, M)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 0.75, 0, TAU); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  ringPass(x, d, cx, cy, R, tt, false, M); moonPass(x, d, cx, cy, R, tt, false, M);
  if (fx.waves > 0) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const ph = fract(tt * 0.45 + i / 3), rad = R * (1 + ph * fx.waves * 0.9); x.strokeStyle = rgba(fx.waveCol, (1 - ph) ** 1.5 * 0.8 * fx.waves, M); x.lineWidth = R * 0.05 * (1 - ph) + 0.5; x.beginPath(); x.arc(cx, cy, rad, 0, TAU); x.stroke(); } x.globalCompositeOperation = 'source-over'; }
  // --- le corps
  let tb = tt, cap = o.max || 420;
  if (o.q === 'game') { // en partie : corps recalculé au plus 15 fois/s, et seulement quand la texture a glissé d'un pixel
    const dynShape = an.wobble || (an.twirl && d.shape.form !== 'rond'), other = dynShape || an.hue || d.layers.some((l) => l.on && l.drift), step = Math.max(1 / 15, an.spin && !other ? 360 / (Math.abs(an.spin) * 256) : 1 / 15);
    tb = Math.floor(tt / step) * step; if (dynShape) cap = Math.min(cap, 110);
  }
  const D = Math.max(8, Math.min(cap, Math.round(R * 2 * scale))), B = renderBody(d, D, tb, o.q || 'hi'), k = R / B.R, half = B.W / 2 * k;
  if (B.pix) x.imageSmoothingEnabled = false;
  if (P.bloom > 0) { x.save(); x.shadowColor = rgba(P.bloomCol, Math.min(1, P.bloom * 1.1) * flick, M); x.shadowBlur = R * P.bloom * 0.9 * scale; x.drawImage(B.c, cx - half, cy - half, half * 2, half * 2); x.restore(); }
  if (fx.glitch > 0 && fract(tt * 0.7) < 0.12 * fx.glitch + 0.04) { const n = 7, sl = B.W / n, seed = Math.floor(tt * 14); for (let i = 0; i < n; i++) { const off = (h3(i, seed, 3, 5) - 0.5) * R * 0.35 * fx.glitch; x.drawImage(B.c, 0, i * sl, B.W, sl, cx - half + off, cy - half + i * sl * k, half * 2, sl * k + 0.5); } x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35; x.drawImage(B.c, cx - half + R * 0.04, cy - half, half * 2, half * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  else x.drawImage(B.c, cx - half, cy - half, half * 2, half * 2);
  if (P.bloom > 0.3) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = (P.bloom - 0.3) * 0.35 * flick; x.drawImage(B.c, cx - half, cy - half, half * 2, half * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  x.imageSmoothingEnabled = true;
  // --- au premier plan
  x.globalCompositeOperation = 'lighter';
  if (A.glow > 0) { const az = d.light.az * Math.PI / 180, ox = Math.cos(az) * R * 0.12, oy = -Math.sin(az) * R * 0.12, g = x.createRadialGradient(cx + ox, cy + oy, R * (1 - 0.35 * A.glow), cx, cy, R * (1 + 0.22 * A.glow)); g.addColorStop(0, rgba(A.glowCol, 0, M)); g.addColorStop(0.62, rgba(A.glowCol, 0.75 * A.glow, M)); g.addColorStop(1, rgba(A.glowCol, 0, M)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * (1 + 0.22 * A.glow), 0, TAU); x.fill(); }
  if (fx.aurora > 0) { const tl = d.shape.roll * Math.PI / 180; x.save(); x.translate(cx, cy); x.rotate(tl); for (const pole of [-1, 1]) { if (pole > 0 && fx.aurora < 0.5) continue; for (let i = 0; i < 46; i++) { const a = i / 45 * Math.PI, px = Math.cos(a) * R * 0.62, py = pole * (R * 0.8 + Math.sin(a) * R * 0.1), h = R * (0.12 + 0.3 * noise(i * 0.18, tt * 0.6, pole, 5)) * fx.aurora, g = x.createLinearGradient(px, py, px, py + pole * h); g.addColorStop(0, rgba(fx.auroraCol, 0.55 * fx.aurora, M)); g.addColorStop(1, rgba(fx.auroraCol, 0, M)); x.strokeStyle = g; x.lineWidth = R * 0.045; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(tt + i * 0.3) * R * 0.02, py + pole * h); x.stroke(); } } x.restore(); }
  if (fx.flames > 0) { const n = Math.round(14 + fx.flames * 46); for (let i = 0; i < n; i++) { const ph = fract(tt * (0.5 + h3(i, 7, 1, 1) * 0.5) + h3(i, 7, 2, 1)), a = h3(i, 7, 3, 1) * TAU, rad = R * (0.92 + ph * 0.55 * fx.flames), px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad - ph * R * 0.25 * fx.flames, s = R * (0.2 * (1 - ph) + 0.03) * (0.6 + fx.flames * 0.5), g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, rgba('#fff3b0', 0.55 * (1 - ph), M)); g.addColorStop(0.4, rgba(fx.flameCol, 0.4 * (1 - ph), M)); g.addColorStop(1, rgba(fx.flameCol, 0, M)); x.fillStyle = g; x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill(); } }
  if (fx.storm > 0) { const ev = Math.floor(tt * 2.2), ph = fract(tt * 2.2); if (h3(ev, 5, 5, 5) < fx.storm * 0.8 && ph < 0.55) { x.save(); shapePath(x, d, cx, cy, R, tt, -1); x.clip(); let px = cx + (h3(ev, 1, 5, 5) - 0.5) * R * 1.2, py = cy + (h3(ev, 2, 5, 5) - 0.5) * R * 1.2; const g = x.createRadialGradient(px, py, 0, px, py, R * 0.6); g.addColorStop(0, rgba(fx.stormCol, 0.45 * (1 - ph), M)); g.addColorStop(1, rgba(fx.stormCol, 0, M)); x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); x.strokeStyle = rgba(fx.stormCol, 1 - ph, M); x.lineWidth = Math.max(1, R * 0.018); x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 9; s++) { px += (h3(ev, s, 6, 5) - 0.5) * R * 0.22; py += (h3(ev, s, 7, 5) - 0.2) * R * 0.11; x.lineTo(px, py); } x.stroke(); x.restore(); } }
  ringPass(x, d, cx, cy, R, tt, true, M); x.globalCompositeOperation = 'source-over'; moonPass(x, d, cx, cy, R, tt, true, M);
  if (fx.dust > 0) { x.globalCompositeOperation = 'lighter'; const n = Math.round(fx.dust * 70); for (let i = 0; i < n; i++) { const a = h3(i, 1, 2, 3) * TAU + tt * (0.3 + h3(i, 2, 2, 3) * 0.7), rad = R * (1.15 + h3(i, 3, 2, 3) * 0.7), py = Math.sin(a) * rad * 0.35; if (py >= 0) { x.fillStyle = rgba(fx.dustCol, 0.8 * fx.dust, M); const s = R * 0.02 * (0.5 + h3(i, 4, 2, 3)); x.fillRect(cx + Math.cos(a) * rad - s, cy + py - s, s * 2, s * 2); } } }
  x.globalCompositeOperation = 'lighter';
  if (fx.sparkle > 0) { const n = Math.round(3 + fx.sparkle * 14); for (let i = 0; i < n; i++) { const a = h3(i, 9, 1, 4) * TAU, rad = R * (0.3 + h3(i, 9, 2, 4) * 1.15), tw = Math.max(0, Math.sin(tt * (2 + h3(i, 9, 3, 4) * 3) + i * 2.1)) ** 3, s = R * (0.06 + 0.12 * h3(i, 9, 4, 4)) * tw * (0.6 + fx.sparkle * 0.6); if (s < 0.3) continue; const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; x.fillStyle = rgba(fx.sparkCol, 0.95 * tw, M); x.beginPath(); x.moveTo(px - s, py); x.quadraticCurveTo(px, py, px, py - s); x.quadraticCurveTo(px, py, px + s, py); x.quadraticCurveTo(px, py, px, py + s); x.quadraticCurveTo(px, py, px - s, py); x.fill(); } }
  if (A.spikes > 0) { const len = R * (0.4 + A.spikes * 1.2), w = R * 0.035; x.save(); x.translate(cx, cy); x.rotate(Math.sin(tt * 0.3) * 0.05); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, rgba(A.spikeCol, 0.9 * A.spikes * flick, M)); g.addColorStop(1, rgba(A.spikeCol, 0, M)); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.lineTo(len, 0); x.lineTo(0, w); x.fill(); } x.rotate(Math.PI / 4); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); const g = x.createLinearGradient(0, 0, len * 0.45, 0); g.addColorStop(0, rgba(A.spikeCol, 0.5 * A.spikes * flick, M)); g.addColorStop(1, rgba(A.spikeCol, 0, M)); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w * 0.6); x.lineTo(len * 0.45, 0); x.lineTo(0, w * 0.6); x.fill(); } const g = x.createRadialGradient(0, 0, 0, 0, 0, R * 0.5); g.addColorStop(0, rgba(A.spikeCol, 0.5 * A.spikes, M)); g.addColorStop(1, rgba(A.spikeCol, 0, M)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * 0.5, 0, TAU); x.fill(); x.restore(); }
  x.globalCompositeOperation = 'source-over';
  if (P.outline > 0) { shapePath(x, d, cx, cy, R, tt, P.outline * R * 0.02); x.strokeStyle = rgba(P.outlineCol, 1, null); x.lineWidth = Math.max(1, P.outline * R * 0.045); x.lineJoin = 'round'; x.stroke(); }
  x.restore();
}

// ---------- modèles prêts à l'emploi ----------
const P = (name, f) => { const d = base(); d.name = name; f(d); return d; };
export const PRESETS = [
  P('Terre bleue', (d) => { d.layers = [layer('solid', ['#123d8c', '#1f5fbf'], { spec: 0.8 }), layer('fbm', [[0, '#2f6b2a'], [0.45, '#5c8f3a'], [0.7, '#a08f5c'], [1, '#e6dcc8']], { cover: 0.46, scale: 1.6, warp: 0.5, bump: 0.8, contrast: 1.4 }), layer('poles', ['#e8f4ff', '#ffffff'], { cover: 0.1, soft: 0.04 }), layer('fbm', ['#ffffff', '#ffffff'], { cover: 0.3, soft: 0.12, scale: 2.4, warp: 0.8, drift: 10, op: 0.85, oct: 6 })]; d.atmo.glow = 0.55; d.light.night = 1; d.rar = 3; }),
  P('Monde de lave', (d) => { d.layers = [layer('fbm', ['#120806', '#3a1a10', '#5a2c18'], { scale: 2.5, bump: 1.2, contrast: 1.3 }), layer('cracks', [[0, '#000000'], [0.6, '#ff4d00'], [1, '#ffe08a']], { cover: 0.5, soft: 0.2, emit: 1.6, scale: 2.2, warp: 0.6, mode: 'normal' })]; d.light.int = 0.8; d.light.night = 0.2; d.light.rimCol = '#ff6a2a'; d.atmo.glowCol = '#ff5a1f'; d.atmo.halo = 0.35; d.atmo.haloCol = '#ff4800'; d.fx.flames = 0.35; d.post.bloom = 0.4; d.post.bloomCol = '#ff6a00'; d.rar = 3; }),
  P('Géante gazeuse', (d) => { d.layers = [layer('bands', [[0, '#7a4a2a'], [0.3, '#c98d5b'], [0.55, '#f1d9b5'], [0.8, '#b0703f'], [1, '#e8c9a0']], { scale: 1.6, warp: 0.6 }), layer('swirl', ['#9a3c22', '#e07a4a'], { cover: 0.12, soft: 0.05, scale: 2.5, warp: 0.6 })]; d.rings = [ring()]; d.fx.moons = 2; d.atmo.glowCol = '#ffcf9a'; d.atmo.glow = 0.25; d.anim.spin = 22; d.rar = 3; }),
  P('Planète de glace', (d) => { d.layers = [layer('crystal', ['#9fd8ff', '#e8f8ff', '#bfe4ff'], { scale: 3, spec: 1, bump: 0.4 }), layer('cracks', ['#ffffff', '#5fb8ff'], { cover: 0.3, scale: 2.5, emit: 0.4 })]; d.light.shin = 60; d.light.spec = 0.9; d.atmo.glowCol = '#cdeeff'; d.fx.sparkle = 0.6; d.fx.aurora = 0.6; d.rar = 3; }),
  P('Soleil', (d) => { d.layers = [layer('fbm', [[0, '#ff7a00'], [0.5, '#ffb52e'], [1, '#fff1a8']], { scale: 5, oct: 4, emit: 1.6, contrast: 1.5, drift: 4 }), layer('spots', ['#3a1000', '#9a3a00'], { cover: 0.06, scale: 2.4, soft: 0.03 })]; d.light.amb = 0.9; d.light.ambCol = '#ffb040'; d.light.night = 0; d.light.rim = 0.8; d.light.rimCol = '#fff0a0'; d.atmo.glow = 0.6; d.atmo.glowCol = '#ffd060'; d.atmo.halo = 0.5; d.atmo.haloCol = '#ff9a20'; d.atmo.haloSize = 0.9; d.atmo.corona = 0.7; d.atmo.rays = 0.4; d.post.bloom = 0.8; d.post.bloomCol = '#ffb000'; d.anim.flicker = 0.25; d.anim.pulse = 0.3; d.rar = 4; }),
  P('Trou noir', (d) => { d.layers = [layer('solid', ['#000000', '#000000'])]; d.light.int = 0; d.light.amb = 0; d.light.spec = 0; d.light.rim = 0.25; d.light.rimCol = '#ff9a40'; d.atmo.glow = 0; d.atmo.halo = 0.3; d.atmo.haloCol = '#5a20a0'; d.atmo.haloSize = 1.1; d.rings = [ring({ style: 'disque', r0: 1.15, r1: 2.3, open: 14, rot: -10, c: [[0, '#ffffff'], [0.25, '#ffd27a'], [0.6, '#ff6a1a'], [1, '#6a1080']], op: 1, spin: 60, lens: true, bands: 0.3 })]; d.fx.waves = 0.25; d.fx.waveCol = '#a070ff'; d.post.bloom = 0.3; d.post.bloomCol = '#ff8a30'; d.rar = 4; }),
  P('Bille de cristal', (d) => { d.layers = [layer('marble', [[0, '#ff5fd2'], [0.5, '#7a5cff'], [1, '#4fe3ff']], { scale: 1.4, warp: 0.9, emit: 0.5 })]; d.glass = { ...d.glass, on: true, alpha: 0.15, refr: 0.9, caustic: 0.8, core: 0.5, coreCol: '#ff7ad9', streak: 0.5 }; d.light.spec = 1; d.light.shin = 80; d.atmo.glow = 0.2; d.atmo.glowCol = '#c9b5ff'; d.atmo.spikes = 0.35; d.fx.sparkle = 0.5; d.rar = 4; }),
  P('Néon', (d) => { d.layers = [layer('solid', ['#07040f', '#0b0618']), layer('grid', [[0, '#000000'], [1, '#22f0ff']], { scale: 2, warp: 0.2, emit: 2, mode: 'add' })]; d.light.int = 0.4; d.light.rim = 1; d.light.rimCol = '#ff2fd6'; d.light.rimPow = 2.2; d.atmo.glow = 0.5; d.atmo.glowCol = '#ff2fd6'; d.atmo.halo = 0.35; d.atmo.haloCol = '#7a2cff'; d.fx.waves = 0.4; d.fx.waveCol = '#22f0ff'; d.post.bloom = 0.6; d.post.bloomCol = '#22f0ff'; d.anim.hue = 0.15; d.rar = 3; }),
  P('Pixel', (d) => { d.shape.pixel = 22; d.shape.toon = 3; d.layers = [layer('solid', ['#2a6fd6', '#2a6fd6']), layer('fbm', ['#3fae4a', '#7bd35a'], { cover: 0.45, scale: 1.4, soft: 0.01 })]; d.light.spec = 0.5; d.light.rim = 0; d.atmo.glow = 0; d.atmo.halo = 0; d.post.outline = 1; d.post.outlineCol = '#0b0b1e'; d.post.bloom = 0; d.rar = 2; }),
  P('Plasma', (d) => { d.shape.form = 'lobes'; d.shape.k = 4; d.shape.amp = 0.06; d.anim.wobble = 0.6; d.layers = [layer('swirl', [[0, '#2a004f'], [0.5, '#c13cff'], [1, '#ffb3ff']], { scale: 2, warp: 0.8, emit: 1.2, drift: 20 })]; d.light.int = 0.6; d.atmo.glowCol = '#e070ff'; d.atmo.halo = 0.4; d.atmo.haloCol = '#a030ff'; d.fx.storm = 0.8; d.fx.stormCol = '#ffd6ff'; d.post.bloom = 0.5; d.post.bloomCol = '#d050ff'; d.rar = 3; }),
  P('Toxique', (d) => { d.shape.form = 'bosse'; d.shape.amp = 0.1; d.anim.wobble = 0.3; d.layers = [layer('fbm', [[0, '#0b2a06'], [0.5, '#3fbf1a'], [1, '#d6ff4a']], { scale: 3, warp: 0.9, emit: 0.7, bump: 0.6, drift: 8 }), layer('spots', ['#c8ff3a', '#f6ffb0'], { cover: 0.15, scale: 4, emit: 1.2 })]; d.atmo.glowCol = '#8aff3a'; d.atmo.halo = 0.3; d.atmo.haloCol = '#5aff20'; d.fx.dust = 0.5; d.fx.dustCol = '#b6ff5a'; d.fx.aurora = 0.4; d.fx.auroraCol = '#d0ff40'; d.rar = 2; }),
  P('Diamant', (d) => { d.shape.facets = 7; d.layers = [layer('crystal', ['#ffffff', '#b8f0ff', '#e0d0ff'], { scale: 2, spec: 1 })]; d.glass = { ...d.glass, on: true, alpha: 0.35, refr: 0.6, caustic: 1, streak: 0.3, tint: '#e6fbff' }; d.light.spec = 1.4; d.light.shin = 120; d.atmo.spikes = 0.7; d.atmo.glow = 0.15; d.fx.sparkle = 1; d.post.bloom = 0.35; d.post.bloomCol = '#ffffff'; d.rar = 4; }),
  P('Pulsar', (d) => { d.layers = [layer('fbm', ['#1f5fff', '#9fd4ff', '#ffffff'], { emit: 0.9, scale: 4, contrast: 1.6, drift: 30 })]; d.light.amb = 0.8; d.light.ambCol = '#a0d0ff'; d.atmo.halo = 0.45; d.atmo.haloCol = '#3a8aff'; d.atmo.rays = 1; d.atmo.raysN = 2; d.atmo.rayLen = 1.6; d.atmo.rayCol = '#c8e6ff'; d.atmo.spikes = 0.4; d.fx.waves = 0.6; d.post.bloom = 0.7; d.post.bloomCol = '#6ab0ff'; d.anim.pulse = 0.5; d.rar = 4; }),
  P('Bonbon', (d) => { d.shape.toon = 4; d.layers = [layer('stripes', [[0, '#ff6fb5'], [0.5, '#ffffff'], [1, '#ff6fb5']], { scale: 2.5, warp: 0.3 })]; d.light.spec = 0.8; d.light.rim = 0; d.atmo.glow = 0; d.atmo.halo = 0.2; d.atmo.haloCol = '#ff9ad0'; d.post.outline = 1.2; d.post.outlineCol = '#5a1840'; d.fx.sparkle = 0.5; d.rar = 2; }),
  P('Étoile d\'or', (d) => { d.shape.form = 'etoile'; d.shape.k = 5; d.shape.amp = 0.28; d.anim.twirl = 20; d.layers = [layer('marble', ['#a86a00', '#ffd34a', '#fff2b0'], { scale: 1.5, spec: 1, emit: 0.3 })]; d.light.spec = 1; d.light.shin = 40; d.atmo.glowCol = '#ffe08a'; d.atmo.halo = 0.3; d.atmo.haloCol = '#ffbf3a'; d.fx.sparkle = 0.8; d.fx.sparkCol = '#fff6c0'; d.post.bloom = 0.4; d.post.bloomCol = '#ffcf40'; d.rar = 3; }),
  P('Lune grise', (d) => { d.layers = [layer('craters', ['#3a3a40', '#8a8a90', '#c8c8cc'], { scale: 3.2, bump: 1.6, contrast: 1.2 })]; d.atmo.glow = 0; d.atmo.halo = 0; d.light.rim = 0.1; d.light.amb = 0.08; d.post.bloom = 0; d.anim.spin = 8; d.rar = 1; }),
];

seedN = (Date.now() % 9973) | 0 || 5;

// ---------- aléatoire ----------
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
function palette() { const h = rnd(0, 360), sch = pick([[0, 30, 60], [0, 180, 200], [0, 120, 240], [0, 20, 340], [0, 150, 30]]); return sch.map((o, i) => hsl(h + o, rnd(0.45, 0.95), [0.18, 0.5, 0.78][i])); }
export function random() {
  const d = base(), p = palette(), q = palette(), sd = () => Math.floor(Math.random() * 9999);
  d.name = pick(['Astre', 'Monde', 'Orbe', 'Gemme', 'Noyau', 'Nova']) + ' ' + pick(['ardent', 'bleu', 'secret', 'perdu', 'royal', 'fou', 'pâle', 'vivant', 'cosmique', 'oublié']);
  d.shape.form = Math.random() < 0.7 ? 'rond' : pick(['bosse', 'lobes', 'etoile', 'poly', 'goutte']); d.shape.amp = rnd(0.05, 0.25); d.shape.k = Math.floor(rnd(3, 8)); d.shape.seed = sd(); d.shape.incl = rnd(-30, 40); d.shape.roll = rnd(-35, 35);
  d.layers = [layer(pick(['fbm', 'bands', 'marble', 'cells', 'ridged', 'swirl', 'crystal', 'craters']), p, { scale: rnd(1.2, 4), warp: rnd(0, 1), bump: Math.random() < 0.5 ? rnd(0, 1.2) : 0, seed: sd() })];
  if (Math.random() < 0.7) d.layers.push(layer(pick(['fbm', 'spots', 'cracks', 'poles', 'swirl', 'grid', 'stripes']), q, { cover: rnd(0.15, 0.5), scale: rnd(1.5, 4), emit: Math.random() < 0.4 ? rnd(0.5, 1.8) : 0, drift: Math.random() < 0.3 ? rnd(-20, 20) : 0, seed: sd() }));
  if (Math.random() < 0.2) d.glass.on = true;
  d.light.az = rnd(90, 200); d.light.rimCol = q[2]; d.atmo.glowCol = q[2]; d.atmo.glow = rnd(0, 0.7); d.atmo.halo = rnd(0, 0.5); d.atmo.haloCol = p[1];
  if (Math.random() < 0.35) d.rings = [ring({ c: [[0, q[0]], [0.5, q[1]], [1, q[2]]], style: pick(['plein', 'plein', 'poussiere', 'disque', 'neon']), open: rnd(8, 40), rot: rnd(-30, 30) })];
  if (Math.random() < 0.2) d.atmo.corona = rnd(0.2, 0.8);
  for (const k of ['sparkle', 'aurora', 'flames', 'storm', 'waves', 'dust']) if (Math.random() < 0.15) d.fx[k] = rnd(0.2, 0.8);
  if (Math.random() < 0.2) d.fx.moons = Math.floor(rnd(1, 4));
  d.post.bloom = rnd(0, 0.6); d.post.bloomCol = p[2]; d.anim.spin = rnd(-30, 30); d.rar = Math.floor(rnd(1, 5));
  return d;
}
export function mutate(src) { // petites variations
  const d = clone(src), j = (v, s) => v + (Math.random() - 0.5) * s, jc = (c) => { const [r, g, b] = hex(c); return toHex(j(r, 0.12), j(g, 0.12), j(b, 0.12)); };
  for (const l of d.layers) { l.scale = Math.max(0.3, j(l.scale, 0.6)); l.warp = clamp(j(l.warp, 0.3), 0, 2); l.c = l.c.map(([p, c]) => [p, jc(c)]); if (Math.random() < 0.3) l.seed = Math.floor(Math.random() * 9999); }
  d.light.az = j(d.light.az, 40); d.atmo.glowCol = jc(d.atmo.glowCol); d.atmo.haloCol = jc(d.atmo.haloCol); d.shape.seed = Math.random() < 0.3 ? Math.floor(Math.random() * 999) : d.shape.seed; d.post.hue = j(d.post.hue, 20);
  for (const r of d.rings) { r.open = clamp(j(r.open, 10), 2, 80); r.c = r.c.map(([p, c]) => [p, jc(c)]); }
  return d;
}

// ---------- stockage et lien avec la partie ----------
export function state() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.items)) { s.eq = s.eq && typeof s.eq === 'object' ? s.eq : {}; return s; } } catch (e) { /* ignore */ } return { items: [], eq: {} }; }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } }
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export function skinMap() {
  const S = state(), out = {};
  for (const [t, id] of Object.entries(S.eq)) {
    const it = S.items.find((i) => i.id === id); if (!it) continue; const d = norm(it.def), an = animated(d);
    out[t] = { id: 'at:' + id + ':' + strHash(JSON.stringify(d)), rar: 0, anim: an, ext: extent(d), paint: (x, cx, cy, r, tm) => draw(x, d, cx, cy, r, an ? tm || 0 : 0, { max: 150, q: 'game' }) };
  }
  return out;
}
