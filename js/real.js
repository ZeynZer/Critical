// Critical — astres réalistes (déc. 2026) : l'apparence de base des 13 rangs.
// Rangs 0 à 9 : définitions du moteur de l'Atelier (js/craft.js : surface calculée point par point, lumière, atmosphère).
// Rangs 10-11 : vrai trou noir / quasar : chaque rayon de lumière est suivi une fois autour de l'astre (déviation gravitationnelle,
// image arrière du disque relevée au-dessus et en dessous, effet Doppler : le côté qui vient vers nous brille plus) ; ensuite, à chaque
// image, on ne fait que relire ces rayons pour faire tourner la matière (rapide près du centre, lente au bord).
// Rang 12 : galaxies spirales dessinées une fois (bulbe, bras, poussières, nébuleuses roses, amas bleus), qui tournent en bloc.
import { draw as craftDraw, norm, layer, extent, animated, adopt, hasMap } from './craft.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const L = (kind, c, o) => layer(kind, c, o);

// ---------- rangs 0 à 9 : définitions Atelier ----------
const DEF = [
  { // 0 Poussière d'étoile : une braise d'étoile qui scintille
    layers: [L('swirl', [[0, '#ff9a3c'], [0.5, '#ffd98a'], [1, '#fffaf0']], { scale: 2.2, warp: 0.9, emit: 1.5, contrast: 1.3, seed: 11 })],
    light: { int: 0.3, amb: 0.7, ambCol: '#ffd27a', night: 0, rim: 0.9, rimCol: '#fff3c4', rimPow: 2, spec: 0, limb: 0.35 },
    atmo: { glow: 0.7, glowCol: '#ffd27a', halo: 0.55, haloCol: '#ffb347', haloSize: 0.75, spikes: 0.3, spikeCol: '#fff4d6' },
    fx: { sparkle: 0.5, sparkCol: '#fff6d8' }, anim: { spin: 10 }, post: { bloom: 0 },
  },
  { // 1 Débris : un éclat de roche encore brûlant, fissures de magma
    shape: { form: 'poly', k: 7, amp: 0.16, seed: 5, incl: 10, roll: 0 },
    layers: [L('fbm', [[0, '#120c0a'], [0.5, '#3a2a22'], [1, '#6b5446']], { scale: 3, oct: 6, bump: 1.3, contrast: 1.3, seed: 21 }),
      L('cracks', [[0, '#000000'], [0.5, '#ff4a0a'], [1, '#ffd36a']], { scale: 1.8, warp: 0.5, cover: 0.22, soft: 0.1, emit: 1.5, seed: 22 })],
    light: { az: 135, el: 40, int: 1.1, amb: 0.06, ambCol: '#4a2a20', night: 0.1, rim: 0.25, rimCol: '#ff7a3a', spec: 0.15, term: 0.05 },
    atmo: { glow: 0.25, glowCol: '#ff7a2a', halo: 0.22, haloCol: '#ff5a10', haloSize: 0.5 }, anim: { spin: 0 }, post: { bloom: 0 },
  },
  { // 2 Astéroïde : roche grise bosselée, cratères en relief
    shape: { form: 'bosse', k: 3, amp: 0.2, seed: 9, incl: 20, roll: -10 },
    layers: [L('fbm', [[0, '#2a2622'], [0.5, '#6e665e'], [1, '#a79d92']], { scale: 2.6, oct: 6, bump: 1.1, contrast: 1.2, seed: 31 }),
      L('craters', [[0, '#3b3632'], [0.5, '#ffffff'], [1, '#ffffff']], { scale: 3.4, bump: 1.6, mode: 'mul', seed: 32 }),
      L('craters', [[0, '#4a443e'], [0.5, '#ffffff'], [1, '#ffffff']], { scale: 7, bump: 0.8, mode: 'mul', op: 0.8, seed: 33 })],
    light: { az: 140, el: 35, int: 1.25, amb: 0.04, ambCol: '#3a3d55', night: 0, rim: 0.12, rimCol: '#c8d4ff', spec: 0.08, term: 0.03 },
    atmo: { glow: 0, halo: 0 }, anim: { spin: 0 }, post: { bloom: 0 },
  },
  { // 3 Lune : mers sombres, cratères, terminateur net
    layers: [L('fbm', [[0, '#7d7c79'], [1, '#c2bfb8']], { scale: 2.4, oct: 6, bump: 0.3, seed: 41 }),
      L('fbm', [[0, '#3f4046'], [1, '#5a5b60']], { scale: 1.3, warp: 0.6, cover: 0.34, soft: 0.12, op: 0.85, seed: 42 }),
      L('craters', [[0, '#55534f'], [0.5, '#ffffff'], [1, '#ffffff']], { scale: 3.2, bump: 1.5, mode: 'mul', seed: 43 }),
      L('craters', [[0, '#6a6864'], [0.5, '#ffffff'], [1, '#ffffff']], { scale: 8, bump: 0.7, mode: 'mul', op: 0.85, seed: 44 })],
    light: { az: 150, el: 25, int: 1.3, amb: 0.03, ambCol: '#40465c', night: 0, rim: 0.06, rimCol: '#dfe6ff', spec: 0.05, term: 0.02 },
    atmo: { glow: 0, halo: 0.06, haloCol: '#b8c4e0', haloSize: 0.35 }, anim: { spin: 4 }, post: { bloom: 0 },
  },
  { // 4 Planète : la Terre (océans, plateaux, déserts, calottes, nuages, atmosphère bleue)
    shape: { incl: 20, roll: -18 },
    layers: [L('fbm', [[0, '#031233'], [0.5, '#0a3270'], [0.58, '#1a6aa0'], [1, '#2a86b8']], { scale: 1.5, warp: 0.55, oct: 6, spec: 0.9, seed: 51 }),
      L('fbm', [[0, '#3c6e2a'], [0.6, '#3c6e2a'], [0.66, '#55803a'], [0.74, '#8a8450'], [0.84, '#c4a774'], [0.93, '#9c8a72'], [1, '#e9e4dc']], { scale: 1.5, warp: 0.55, oct: 6, cover: 0.42, soft: 0.01, bump: 0.6, seed: 51 }),
      L('poles', [[0, '#eef6ff'], [1, '#ffffff']], { cover: 0.13, soft: 0.04, warp: 0.6, seed: 52 }),
      L('fbm', [[0, '#ffffff'], [1, '#ffffff']], { scale: 2.6, warp: 1.1, oct: 6, cover: 0.33, soft: 0.16, op: 0.9, seed: 53 })],
    light: { az: 150, el: 28, int: 1.25, amb: 0.03, ambCol: '#2b3d7a', night: 1, rim: 0.55, rimCol: '#5aa8ff', rimPow: 2.4, spec: 0.55, shin: 40, specCol: '#fff6e6', term: 0.08 },
    atmo: { glow: 0.55, glowCol: '#4a9bff', halo: 0.16, haloCol: '#3a7cff', haloSize: 0.35 }, anim: { spin: 6 }, post: { bloom: 0 },
  },
  { // 5 Géante gazeuse : Jupiter (bandes turbulentes, Grande Tache rouge)
    shape: { incl: 6, roll: -8 },
    layers: [L('bands', [[0, '#8d5a3c'], [0.22, '#b98a62'], [0.45, '#e8dcc8'], [0.6, '#d7b892'], [0.78, '#a86f4c'], [1, '#efe5d6']], { scale: 1.6, warp: 0.42, oct: 5, seed: 61 }),
      L('swirl', [[0, '#f4ecdf'], [1, '#c69a72']], { scale: 3.6, warp: 0.5, cover: 0.1, soft: 0.08, op: 0.4, seed: 62 }),
      L('storm', [[0, '#a8462e'], [0.7, '#c96446'], [1, '#e2956f']], { scale: 1, cover: 0.5, soft: 0.06, seed: 63 })],
    light: { az: 150, el: 25, int: 1.2, amb: 0.04, ambCol: '#4a3a40', night: 0, rim: 0.2, rimCol: '#ffe2b8', rimPow: 3, spec: 0.08, term: 0.06, limb: 0.25 },
    atmo: { glow: 0.22, glowCol: '#ffd8a8', halo: 0.08, haloCol: '#ffb878', haloSize: 0.3 }, anim: { spin: 9 }, post: { bloom: 0 },
  },
  { // 6 Naine orange : granulation, assombrissement au bord, couronne
    layers: [L('cells', [[0, '#ffe7a0'], [0.5, '#ffa040'], [1, '#c8500e']], { scale: 11, warp: 0.35, emit: 1.5, contrast: 0.85, seed: 71 }),
      L('fbm', [[0, '#ffb060'], [1, '#ffffff']], { scale: 2, mode: 'mul', op: 0.5, seed: 72 })],
    light: { int: 0.15, amb: 0.25, ambCol: '#ff9a40', night: 0, rim: 0, spec: 0, limb: 0.6 },
    atmo: { glow: 0.55, glowCol: '#ffa040', halo: 0.5, haloCol: '#ff7a1a', haloSize: 0.7, corona: 0.35, coronaCol: '#ff8a2a' }, anim: { spin: 4 }, post: { bloom: 0 },
  },
  { // 7 Soleil : granulation fine, taches, couronne
    layers: [L('cells', [[0, '#fffbe6'], [0.5, '#ffd866'], [1, '#f09a2a']], { scale: 13, warp: 0.3, emit: 1.6, contrast: 0.8, seed: 81 }),
      L('spots', [[0, '#5a1800'], [1, '#1a0500']], { scale: 2.6, cover: 0.06, soft: 0.03, seed: 82 }),
      L('fbm', [[0, '#ffd080'], [1, '#ffffff']], { scale: 2.2, mode: 'mul', op: 0.4, seed: 83 })],
    light: { int: 0.15, amb: 0.3, ambCol: '#ffd060', night: 0, rim: 0, spec: 0, limb: 0.55 },
    atmo: { glow: 0.6, glowCol: '#ffd25a', halo: 0.55, haloCol: '#ffa21a', haloSize: 0.85, corona: 0.45, coronaCol: '#ffc040' }, anim: { spin: 4 }, post: { bloom: 0 },
  },
  { // 8 Géante rouge : immenses cellules de convection, bord sombre
    layers: [L('cells', [[0, '#ffc488'], [0.4, '#f0582a'], [1, '#4a0804']], { scale: 3.2, warp: 0.7, emit: 1.35, contrast: 1.2, seed: 91 }),
      L('fbm', [[0, '#ff7040'], [1, '#ffffff']], { scale: 1.6, warp: 0.6, mode: 'mul', op: 0.6, seed: 92 })],
    light: { int: 0.1, amb: 0.25, ambCol: '#ff5a30', night: 0, rim: 0, spec: 0, limb: 0.75 },
    atmo: { glow: 0.5, glowCol: '#ff5a30', halo: 0.45, haloCol: '#ff3a1a', haloSize: 0.6, corona: 0.3, coronaCol: '#ff4a20' }, anim: { spin: 3 }, post: { bloom: 0 },
  },
  { // 9 Étoile à neutrons : surface éblouissante, faisceaux du pulsar, ondes magnétiques
    layers: [L('fbm', [[0, '#3a7bff'], [0.5, '#b8dcff'], [1, '#ffffff']], { scale: 4, oct: 5, emit: 1.3, contrast: 1.6, seed: 101 }),
      L('cracks', [[0, '#000000'], [1, '#ffffff']], { scale: 2.6, cover: 0.25, emit: 1, mode: 'add', op: 0.6, seed: 102 })],
    light: { int: 0.2, amb: 0.6, ambCol: '#9cc8ff', night: 0, rim: 0.9, rimCol: '#cfe6ff', rimPow: 2, spec: 0, limb: 0.3 },
    atmo: { glow: 0.6, glowCol: '#8cc4ff', halo: 0.45, haloCol: '#3a7cff', haloSize: 0.55, rays: 0.9, raysN: 2, rayLen: 0.75, rayCol: '#d8ecff', spikes: 0.25, spikeCol: '#ffffff' },
    fx: { waves: 0.3, waveCol: '#8fc8ff' }, anim: { spin: 7 }, post: { bloom: 0 },
  },
].map((p, i) => { const d = norm({ name: 'Base ' + i, tier: i, ...p }); return d; });
const EXT = DEF.map((d) => Math.min(extent(d), 1.75));

// ---------- bruit (déterministe) ----------
function hash(i, j, s) { let h = (i * 374761393 + j * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s, wx = 0) { // bruit de valeur, périodique en x si wx > 0
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = (k) => (wx ? ((k % wx) + wx) % wx : k);
  const a = hash(w(i), j, s), b = hash(w(i + 1), j, s), c = hash(w(i), j + 1, s), d = hash(w(i + 1), j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm2(x, y, s, oct = 4, wx = 0) { let a = 0.5, f = 1, t = 0, n = 0; for (let o = 0; o < oct; o++) { t += a * vnoise(x * f, y * f, s + o * 17, wx ? wx * f : 0); n += a; a *= 0.5; f *= 2; } return t / n; }
function lutOf(stops) { const out = new Float32Array(256 * 3), P = stops.map(([p, h]) => [p, parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]);
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < P.length - 2 && t > P[k + 1][0]) k++; const a = P[k], b = P[k + 1], f = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1); for (let c = 0; c < 3; c++) out[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f; } return out; }

// ---------- trous noirs : lancer de rayons (unités : rayon de Schwarzschild = 1) ----------
const BH = {
  10: { N: 320, incl: 7, rin: 3, rout: 8.2, half: 10.4, exp: 4.2, tsh: 1, lut: [[0, '#2a0300'], [0.22, '#8a1c02'], [0.42, '#e8590c'], [0.62, '#ffaa4a'], [0.8, '#ffe2b0'], [0.92, '#fff8ee'], [1, '#e8eeff']], ext: 1.65, jets: 0 },
  11: { N: 320, incl: 22, rin: 3, rout: 9, half: 12.5, exp: 5.5, tsh: 1.35, lut: [[0, '#1a0a30'], [0.2, '#6a2a9a'], [0.4, '#e0508a'], [0.58, '#ffb070'], [0.75, '#fff0d0'], [0.88, '#ffffff'], [1, '#bcd8ff']], ext: 2, jets: 1 },
};
const NA = 512, NR = 72; let TEX = null;
function diskTex() { // matière du disque : filaments étirés le long de l'orbite
  if (TEX) return TEX; TEX = new Float32Array(NR * NA);
  for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const x = a / NA * 16, y = r / NR * 9; const n = fbm2(x, y, 7, 4, 16), m = fbm2(x * 0.25, y * 2.5, 9, 2, 4); TEX[r * NA + a] = clamp(0.35 + 1.1 * (n - 0.5) + 0.8 * m, 0.12, 1.5); }
  return TEX;
}
const GEOB = {};
const STB = {};
function traceBH(tier, ms = Infinity) { // une fois : où chaque rayon touche le disque (jusqu'à 2 fois : image directe + image arrière déviée) ; ms : par tranches (tâche de fond)
  if (GEOB[tier]) return GEOB[tier]; const P = BH[tier], N = P.N, e = P.incl * Math.PI / 180, se = Math.sin(e), ce = Math.cos(e), t0 = performance.now();
  const st = STB[tier] || (STB[tier] = { j: 0, hits: [], shadow: new Uint8Array(N * N), glow: new Float32Array(N * N) });
  const fw = [0, -se, ce], up = [0, ce, se], { hits, shadow, glow } = st;
  for (; st.j < N; st.j++) { if (performance.now() - t0 > ms) return null; const j = st.j; for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N * 2 - 1) * P.half, b = -((j + 0.5) / N * 2 - 1) * P.half;
    let px = a - fw[0] * 22, py = up[1] * b - fw[1] * 22, pz = up[2] * b - fw[2] * 22, vx = fw[0], vy = fw[1], vz = fw[2];
    const hx = py * vz - pz * vy, hy = pz * vx - px * vz, hz = px * vy - py * vx, h2 = hx * hx + hy * hy + hz * hz; let nh = 0, rmin = 99, cap = false;
    for (let s = 0; s < 700; s++) {
      const r2 = px * px + py * py + pz * pz, r = Math.sqrt(r2); if (r < rmin) rmin = r;
      if (r < 1.005) { cap = true; break; } if (r > 26 && px * vx + py * vy + pz * vz > 0) break;
      const dt = clamp(0.06 * r, 0.02, 1.2), k = -1.5 * h2 / (r2 * r2 * r), ox = px, oy = py, oz = pz;
      vx += k * px * dt; vy += k * py * dt; vz += k * pz * dt; px += vx * dt; py += vy * dt; pz += vz * dt;
      if (oy * py < 0 && nh < 2) { // traversée du plan du disque
        const f = oy / (oy - py), qx = ox + (px - ox) * f, qz = oz + (pz - oz) * f, rho = Math.sqrt(qx * qx + qz * qz);
        if (rho >= P.rin && rho <= P.rout) {
          const vl = Math.sqrt(vx * vx + vy * vy + vz * vz), phi = Math.atan2(qz, qx), beta = Math.min(0.75, Math.sqrt(0.5 / (rho - 1))), gam = 1 / Math.sqrt(1 - beta * beta);
          const cosT = (-Math.sin(phi) * -vx + Math.cos(phi) * -vz) / vl, g = Math.sqrt(1 - 1 / rho) / (gam * (1 - beta * cosT));
          const tp = (rho / P.rin) ** -0.75 * (1 - Math.sqrt(P.rin / rho)) ** 0.25 / 0.49, em = (rho / P.rin) ** -1.6 * Math.sqrt(1 - Math.sqrt(P.rin / rho) + 0.02) * 2.2;
          hits.push(j * N + i, ((rho - P.rin) / (P.rout - P.rin) * (NR - 1)) | 0, (phi / TAU + 1) * NA, 0.9 * rho ** -1.5, em * g ** 3 * (nh ? 0.85 : 1) * sstepE(P.rin, P.rin + 0.5, rho) * (1 - sstepE(P.rout - 1.8, P.rout, rho)), clamp(tp * g * 0.62 * P.tsh, 0, 1));
          nh++;
        }
      }
    }
    if (cap) shadow[j * N + i] = 1; glow[j * N + i] = cap ? 0 : Math.exp(-(((rmin - 1.55) / 0.25) ** 2)) * 0.28; // anneau de photons
  } }
  const n = hits.length / 6, H = { n, pix: new Int32Array(n), ri: new Int16Array(n), a0: new Float32Array(n), om: new Float32Array(n), w: new Float32Array(n), li: new Uint8Array(n) };
  for (let k = 0; k < n; k++) { H.pix[k] = hits[k * 6]; H.ri[k] = hits[k * 6 + 1]; H.a0[k] = hits[k * 6 + 2]; H.om[k] = hits[k * 6 + 3]; H.w[k] = hits[k * 6 + 4]; H.li[k] = Math.round(hits[k * 6 + 5] * 255); }
  const use = []; for (let i = 0; i < N * N; i++) if (shadow[i] || glow[i] > 0.003) use.push(i); for (let k = 0; k < n; k++) use.push(H.pix[k]);
  const c = document.createElement('canvas'); c.width = c.height = N;
  GEOB[tier] = { N, H, shadow, glow, c, use: Int32Array.from(new Set(use)), x: c.getContext('2d'), img: new ImageData(N, N), acc: new Float32Array(N * N * 3), lut: lutOf(P.lut), t: -1 };
  return GEOB[tier];
}
function sstepE(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function shadeBH(tier, t) { // à chaque image : la matière tourne (relecture des rayons), puis tonalité douce
  const G = traceBH(tier), P = BH[tier], T = diskTex(), { H, acc, lut, N } = G, rot = t * NA / TAU * 1.0; if (G.t === t) return G.c; G.t = t; acc.fill(0);
  for (let k = 0; k < H.n; k++) { let a = (H.a0[k] - rot * H.om[k] * 6) % NA; if (a < 0) a += NA; const v = T[H.ri[k] * NA + (a | 0)] * H.w[k], l = H.li[k] * 3, p = H.pix[k] * 3; acc[p] += lut[l] * v; acc[p + 1] += lut[l + 1] * v; acc[p + 2] += lut[l + 2] * v; }
  const d = G.img.data, ex = P.exp, sh = G.shadow, gl = G.glow;
  const U = G.use; for (let q = 0; q < U.length; q++) {
    const i = U[q], g = gl[i], r = 1 - Math.exp(-(acc[i * 3] + g * 1.0) * ex), gg = 1 - Math.exp(-(acc[i * 3 + 1] + g * 0.85) * ex), b = 1 - Math.exp(-(acc[i * 3 + 2] + g * 0.7) * ex), m = Math.max(r, gg, b), o = i * 4;
    if (sh[i]) { const nb = (sh[i - 1] | 0) + (sh[i + 1] | 0) + (sh[i - N] | 0) + (sh[i + N] | 0), al = Math.max(m, nb === 4 ? 1 : 0.35 + 0.15 * nb); d[o] = r / al * 255; d[o + 1] = gg / al * 255; d[o + 2] = b / al * 255; d[o + 3] = al * 255; } else if (m > 0.004) { d[o] = r / m * 255; d[o + 1] = gg / m * 255; d[o + 2] = b / m * 255; d[o + 3] = m * 255; } else d[o + 3] = 0;
  }
  G.x.putImageData(G.img, 0, 0); return G.c;
}
function paintBH(tier, x, cx, cy, r, t) {
  const P = BH[tier], h = r * P.ext;
  x.save(); x.globalCompositeOperation = 'lighter';
  const halo = x.createRadialGradient(cx, cy, r * 0.4, cx, cy, h); halo.addColorStop(0, tier === 11 ? 'rgba(255,200,240,.35)' : 'rgba(255,140,60,.16)'); halo.addColorStop(0.5, tier === 11 ? 'rgba(160,90,255,.14)' : 'rgba(140,60,200,.08)'); halo.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = halo; x.fillRect(cx - h, cy - h, h * 2, h * 2);
  if (P.jets) { // jets relativistes, perpendiculaires au disque
    const fl = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3 + 1), w = r * 0.09;
    for (const sgn of [-1, 1]) { const g = x.createLinearGradient(cx, cy, cx, cy + sgn * h); g.addColorStop(0, `rgba(255,255,255,${0.95 * fl})`); g.addColorStop(0.25, `rgba(170,210,255,${0.6 * fl})`); g.addColorStop(1, 'rgba(90,120,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(cx - w * 0.3, cy); x.lineTo(cx - w * 1.6, cy + sgn * h); x.lineTo(cx + w * 1.6, cy + sgn * h); x.lineTo(cx + w * 0.3, cy); x.fill(); }
  }
  x.restore();
  const H2 = r * (P.half / 2.6) * 0.5; // demi-taille de l'image : l'ombre (≈ 2,6 unités) fait la moitié du rayon de collision
  x.drawImage(shadeBH(tier, Math.round(t * 30) / 30), cx - H2, cy - H2, H2 * 2, H2 * 2);
}

// ---------- galaxies ----------
const GALP = [ // les 7 galaxies du jeu (mêmes noms, mêmes raretés)
  { arms: 2, a: [150, 190, 255], b: [255, 236, 200] },
  { arms: 2, bar: 1, a: [255, 196, 110], b: [255, 240, 205] },
  { arms: 3, a: [80, 235, 170], b: [235, 255, 230] },
  { arms: 4, ring: 1, a: [255, 100, 200], b: [255, 225, 240] },
  { arms: 5, rainbow: 1, a: [255, 255, 255], b: [255, 250, 240] },
  { arms: 6, rainbow: 1, ring: 1, a: [255, 240, 200], b: [255, 255, 255] },
  { arms: 2, bar: 1, ring: 1, a: [190, 150, 255], b: [255, 240, 255] },
];
const GALC = new Map();
function galaxyImg(v) {
  v = clamp(v | 0, 0, GALP.length - 1); if (GALC.has(v)) return GALC.get(v); const P = GALP[v], N = 300, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), d = im.data;
  const m = P.arms, k = 1 / Math.tan(15 * Math.PI / 180), S = 300 + v * 13, hue = (h) => { const f = (n) => { const q = (n + h / 60) % 6; return 1 - 0.7 * Math.max(0, Math.min(q, 4 - q, 1)); }; return [f(5), f(3), f(1)]; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = (i + 0.5) / N * 2 - 1, Y = (j + 0.5) / N * 2 - 1, r = Math.sqrt(X * X + Y * Y); if (r > 1) continue; const th = Math.atan2(Y, X);
    const nz = fbm2(X * 5 + 9, Y * 5 + 9, S, 5), fine = fbm2(X * 22, Y * 22, S + 5, 3);
    let bx = X, by = Y; if (P.bar) { const ca = Math.cos(0.5), sa = Math.sin(0.5); bx = X * ca + Y * sa; by = -X * sa + Y * ca; }
    const bulge = Math.exp(-((r / 0.085) ** 0.9)) * 2.4 + Math.exp(-r / 0.18) * 0.5, bar = P.bar ? Math.exp(-((bx / 0.3) ** 2 + (by / 0.065) ** 2)) * 0.9 : 0;
    const rr = Math.max(r, P.bar ? 0.28 : 0.05), ph = m * (th - k * Math.log(rr + 0.02)) + (nz - 0.5) * 2.6, arm = (0.5 + 0.5 * Math.cos(ph)) ** 3.2 * sstepE(P.bar ? 0.2 : 0.06, P.bar ? 0.34 : 0.22, r);
    const dust = (0.5 + 0.5 * Math.cos(ph + 0.75)) ** 7 * sstepE(0.08, 0.25, r) * (1 - r), disk = Math.exp(-r / 0.3) * 0.55, ring = P.ring ? Math.exp(-(((r - 0.62) / 0.05) ** 2)) * 0.8 * (0.6 + 0.8 * nz) : 0;
    const fade = 1 - sstepE(0.72, 1, r), knots = Math.max(0, fine - 0.58) * 6 * (arm + ring) * fade;
    const ac = P.rainbow ? hue(((th / TAU) * 360 + r * 200 + 720) % 360).map((q) => q * 255) : P.a;
    let R = 0, Gc = 0, B = 0; const add = (c, w) => { R += c[0] / 255 * w; Gc += c[1] / 255 * w; B += c[2] / 255 * w; };
    add(P.b, bulge + bar); add([255, 226, 190], disk); add(ac, (arm * 0.95 + ring) * fade * (0.55 + 0.7 * nz)); add([255, 110, 170], knots * 0.55); add([170, 205, 255], knots * 0.8);
    const dk = 1 - 0.75 * dust; R *= dk; Gc *= dk * 0.96; B *= dk * 0.92;
    const tm = (q) => 1 - Math.exp(-q * 1.5), rr2 = tm(R), gg2 = tm(Gc), bb2 = tm(B), mx = Math.max(rr2, gg2, bb2), o = (j * N + i) * 4;
    if (mx > 0.003) { d[o] = rr2 / mx * 255; d[o + 1] = gg2 / mx * 255; d[o + 2] = bb2 / mx * 255; d[o + 3] = Math.min(1, mx * 1.08) * 255; }
  }
  x.putImageData(im, 0, 0);
  x.globalCompositeOperation = 'lighter'; // étoiles au premier plan et amas brillants
  for (let i = 0; i < 260; i++) { const a = hash(i, 1, S) * TAU, rad = Math.sqrt(hash(i, 2, S)) * 0.95, px = (0.5 + Math.cos(a) * rad * 0.5) * N, py = (0.5 + Math.sin(a) * rad * 0.5) * N, s = 0.5 + hash(i, 3, S) * (i % 23 ? 1.1 : 3.2), g = x.createRadialGradient(px, py, 0, px, py, s * 2.2), w = i % 3 ? [215, 230, 255] : [255, 225, 190];
    g.addColorStop(0, `rgba(${w},${0.55 + 0.45 * hash(i, 4, S)})`); g.addColorStop(1, `rgba(${w},0)`); x.fillStyle = g; x.fillRect(px - s * 2.2, py - s * 2.2, s * 4.4, s * 4.4); }
  GALC.set(v, c); return c;
}
function paintGalaxy(v, x, cx, cy, r, t) {
  const h = r * 1.45, img = galaxyImg(v);
  x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(cx, cy, 0, cx, cy, h * 1.1); g.addColorStop(0, 'rgba(255,240,220,.22)'); g.addColorStop(0.4, 'rgba(160,180,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - h * 1.1, cy - h * 1.1, h * 2.2, h * 2.2); x.restore();
  x.save(); x.translate(cx, cy); x.rotate(-t * 0.12); x.scale(1, 0.92); x.drawImage(img, -h, -h, h * 2, h * 2); x.restore();
}

// ---------- accès ----------
// skin(rang, variante) → { id, anim, ext, rot, paint(ctx, cx, cy, r, t) } ; même forme que les apparences de l'Observatoire / de l'Atelier.
const CACHE = new Map();
const hueOf = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return [0, 0]; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d / (1 - Math.abs(mx + mn - 1) || 1)]; };
// variante (rang 0-9) : même astre réaliste, teinté vers la couleur de la variante (col) ; col = 'prism' : les couleurs tournent
const TH = [40, 25, 30, 40, 215, 30, 32, 45, 12, 215]; // teinte dominante de chaque astre réaliste (pour viser la couleur d'une variante)
function variant(tier, col) {
  const d = JSON.parse(JSON.stringify(DEF[tier]));
  if (col === 'prism') { d.anim.hue = 0.25; d.post.sat = 1.3; } else if (Array.isArray(col)) { const [h1, s1] = hueOf(col), h0 = TH[tier]; d.post.hue = ((h1 - h0 + 540) % 360) - 180; d.post.sat = s1 < 0.15 ? 0.35 : tier === 2 || tier === 3 ? 3 : 1.25; }
  return norm(d);
}
export function skin(tier, v = 0, col = null) {
  const vv = tier < 12 && v && col ? v : 0, key = tier === 12 ? 12 * 100 + (v | 0) : tier * 100 + vv; let s = CACHE.get(key); if (s) return s;
  if (tier <= 9) { const d = vv ? variant(tier, col) : DEF[tier]; s = { id: 'real:' + tier + ':' + vv, rar: 0, anim: animated(d), div: 6, ext: EXT[tier], rot: tier === 1 || tier === 2, paint: (x, cx, cy, r, t) => craftDraw(x, d, cx, cy, r, s.anim ? t || 0 : 0, { max: 240, q: 'game' }) }; }
  else if (tier <= 11) s = { id: 'real:' + tier, rar: 0, anim: true, ext: BH[tier].ext, paint: (x, cx, cy, r, t) => paintBH(tier, x, cx, cy, r, t || 0) };
  else s = { id: 'real:12:' + (v | 0), rar: 0, anim: true, ext: 1.6, paint: (x, cx, cy, r, t) => paintGalaxy(v, x, cx, cy, r, t || 0) };
  CACHE.set(key, s); return s;
}
// Préparation en tâche de fond (après le démarrage) : rayons des trous noirs, disque, galaxie de base.
// prêt(rang) : rien de lourd à calculer pour le dessiner ; quand(rang, f) : f() dès qu'il l'est (vignettes de l'accueil dessinées avant la fin du calcul)
const WAIT = [];
export function ready(tier, v = 0) { return tier <= 9 ? hasMap(DEF[tier].layers, 256) : tier <= 11 ? !!GEOB[tier] && !!TEX : GALC.has(clamp(v | 0, 0, GALP.length - 1)); }
export function when(tier, v, f) { WAIT.push([tier, v, f]); warm(); }
function flush() { for (let i = WAIT.length - 1; i >= 0; i--) { const [t, v, f] = WAIT[i]; if (ready(t, v)) { WAIT.splice(i, 1); try { f(); } catch (e) { /* ignore */ } } } }
let warmed = false;
export function warm() {
  if (warmed) return; warmed = true; const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60)), cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const jobs = [() => { galaxyImg(0); }, () => diskTex(), ...[10, 11].map((t) => () => (traceBH(t, 12) ? 0 : 1))];
  const run = () => { const j = jobs[0]; if (!j) { flush(); return; } let again = 0; try { again = j(); } catch (e) { /* ignore */ } if (!again) { jobs.shift(); flush(); } idle(run); };
  const local = () => { jobs.unshift(...DEF.map((d, t) => () => { skin(t).paint(x, 32, 32, 20, 0); })); }; // repli : sur le fil principal, un astre par tranche
  try { // cartes de surface calculées dans un fil séparé (js/realw.js) : l'écran ne se fige pas au démarrage
    const w = new Worker(new URL('./realw.js', import.meta.url), { type: 'module' }); let left = 0;
    w.onmessage = (e) => { adopt(DEF[e.data.id].layers, 256, e.data.m); flush(); if (--left <= 0) w.terminate(); };
    w.onerror = () => { w.terminate(); local(); };
    DEF.forEach((d, t) => { if (!hasMap(d.layers, 256)) { left++; w.postMessage({ id: t, layers: d.layers, MW: 256 }); } });
  } catch (e) { local(); }
  idle(run);
}
export const _dbg = { DEF, BH, traceBH, shadeBH, galaxyImg };
