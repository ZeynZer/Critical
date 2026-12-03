// Critical — IA v2 : petit réseau de neurones en JavaScript pur (aucune bibliothèque).
// Perceptron multicouche : entrées → couches cachées (ReLU) → 1 sortie (la « valeur » d'une situation).
// Apprentissage par descente de gradient (Adam) sur des lots, perte de Huber (robuste aux parties exceptionnelles).
// Sauvegarde compacte : poids en Float32 encodés en base64.

export function create(sizes, seed = 1) {
  let s = seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * rnd()); };
  const L = [];
  for (let i = 0; i + 1 < sizes.length; i++) {
    const nin = sizes[i], nout = sizes[i + 1], W = new Float32Array(nin * nout), b = new Float32Array(nout), k = Math.sqrt(2 / nin) * (i + 2 === sizes.length ? 0.1 : 1);
    for (let j = 0; j < W.length; j++) W[j] = gauss() * k;
    L.push({ nin, nout, W, b });
  }
  return { sizes: sizes.slice(), L, steps: 0 };
}
// Évaluation d'une entrée (Float32Array) : tampons réutilisés, très rapide
export function forward(net, x) {
  let a = x;
  for (let li = 0; li < net.L.length; li++) {
    const { nin, nout, W, b } = net.L[li], last = li === net.L.length - 1;
    const out = net.L[li].buf || (net.L[li].buf = new Float32Array(nout));
    for (let o = 0; o < nout; o++) { let z = b[o]; const off = o * nin; for (let i = 0; i < nin; i++) z += W[off + i] * a[i]; out[o] = last || z > 0 ? z : 0; }
    a = out;
  }
  return a[0];
}
// Apprentissage : X (Float32Array n×nin), Y (Float32Array n), quelques passes en lots mélangés. Renvoie la perte moyenne.
export function train(net, X, Y, { epochs = 2, batch = 256, lr = 1e-3, huber = 5, seed = 7, wd = 1e-5 } = {}) {
  const n = Y.length, nin = net.sizes[0], L = net.L;
  if (!net.adam) net.adam = L.map((l) => ({ mW: new Float32Array(l.W.length), vW: new Float32Array(l.W.length), mb: new Float32Array(l.b.length), vb: new Float32Array(l.b.length) }));
  const gW = L.map((l) => new Float32Array(l.W.length)), gb = L.map((l) => new Float32Array(l.b.length));
  const acts = L.map((l) => new Float32Array(l.nout)), deltas = L.map((l) => new Float32Array(l.nout));
  let s = seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i;
  let tot = 0, cnt = 0;
  for (let ep = 0; ep < epochs; ep++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    for (let b0 = 0; b0 < n; b0 += batch) {
      const b1 = Math.min(n, b0 + batch), m = b1 - b0;
      for (const g of gW) g.fill(0); for (const g of gb) g.fill(0);
      for (let q = b0; q < b1; q++) {
        const r = idx[q], x = X.subarray(r * nin, r * nin + nin);
        // avant
        let a = x;
        for (let li = 0; li < L.length; li++) { const { nin: ni, nout, W, b } = L[li], out = acts[li], last = li === L.length - 1;
          for (let o = 0; o < nout; o++) { let z = b[o]; const off = o * ni; for (let i = 0; i < ni; i++) z += W[off + i] * a[i]; out[o] = last || z > 0 ? z : 0; } a = out; }
        const err = a[0] - Y[r], ae = Math.abs(err); tot += ae <= huber ? 0.5 * err * err : huber * (ae - 0.5 * huber); cnt++;
        // arrière
        deltas[L.length - 1][0] = ae <= huber ? err : huber * Math.sign(err);
        for (let li = L.length - 1; li >= 0; li--) {
          const { nin: ni, nout, W } = L[li], d = deltas[li], inp = li ? acts[li - 1] : x, GW = gW[li], GB = gb[li];
          for (let o = 0; o < nout; o++) { const dv = d[o]; if (dv === 0) continue; GB[o] += dv; const off = o * ni; for (let i = 0; i < ni; i++) GW[off + i] += dv * inp[i]; }
          if (li) { const pd = deltas[li - 1], pa = acts[li - 1]; pd.fill(0); for (let o = 0; o < nout; o++) { const dv = d[o]; if (dv === 0) continue; const off = o * ni; for (let i = 0; i < ni; i++) pd[i] += W[off + i] * dv; } for (let i = 0; i < ni; i++) if (pa[i] <= 0) pd[i] = 0; }
        }
      }
      // Adam
      net.steps++; const t = net.steps, b1c = 1 - 0.9 ** t, b2c = 1 - 0.999 ** t;
      for (let li = 0; li < L.length; li++) {
        const l = L[li], A = net.adam[li];
        for (const [P, G2, M, V, decay] of [[l.W, gW[li], A.mW, A.vW, wd], [l.b, gb[li], A.mb, A.vb, 0]]) {
          for (let j = 0; j < P.length; j++) { const g = G2[j] / m + decay * P[j]; M[j] = 0.9 * M[j] + 0.1 * g; V[j] = 0.999 * V[j] + 0.001 * g * g; P[j] -= (lr * (M[j] / b1c)) / (Math.sqrt(V[j] / b2c) + 1e-8); }
        }
      }
    }
  }
  return tot / Math.max(1, cnt);
}
// Erreur moyenne absolue sur un jeu de validation
export function mae(net, X, Y) { const nin = net.sizes[0]; let s = 0; for (let r = 0; r < Y.length; r++) s += Math.abs(forward(net, X.subarray(r * nin, r * nin + nin)) - Y[r]); return s / Math.max(1, Y.length); }
const NODE = typeof Buffer !== 'undefined'; // dans le navigateur (Labo : « Dans la tête de l'IA », IA en direct) : atob/btoa
const b64 = (f) => { if (NODE) return Buffer.from(f.buffer, f.byteOffset, f.byteLength).toString('base64'); const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { if (NODE) { const u = Buffer.from(s, 'base64'); return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)); } const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new Float32Array(u.buffer); };
// Activations de chaque couche (pour dessiner le réseau) : [entrées, couche 1, couche 2, sortie]
export function trace(net, x) { const out = [x]; let a = x; for (let li = 0; li < net.L.length; li++) { const { nin, nout, W, b } = net.L[li], last = li === net.L.length - 1, o2 = new Float32Array(nout); for (let o = 0; o < nout; o++) { let z = b[o]; const off = o * nin; for (let i = 0; i < nin; i++) z += W[off + i] * a[i]; o2[o] = last || z > 0 ? z : 0; } out.push(o2); a = o2; } return out; }
export const save = (net, extra = {}) => JSON.stringify({ ...extra, sizes: net.sizes, steps: net.steps, L: net.L.map((l) => ({ W: b64(l.W), b: b64(l.b) })) });
export function load(json) { const o = typeof json === 'string' ? JSON.parse(json) : json; const net = create(o.sizes); net.steps = o.steps || 0; o.L.forEach((l, i) => { net.L[i].W = unb64(l.W); net.L[i].b = unb64(l.b); }); net.meta = o; return net; }
