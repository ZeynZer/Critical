// Régénération facultative avec Node et FFmpeg depuis la racine du dépôt.
// Carte de luminosité neutre. Le jeu applique les couleurs du thème dans le canvas.
// node tools/make-nebula.mjs | ffmpeg -y -i pipe:0 -quality 77 assets/nebula.webp

const width = 768, height = width * 2;
const map = Buffer.alloc(width * height);
let seed = 193;
const noise = Float32Array.from({ length: 65536 }, () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
});
const sample = (x, y) => noise[(x & 255) + ((y & 255) << 8)];
const mix = (a, b, t) => a + (b - a) * t;
const fade = t => t * t * (3 - 2 * t);
function field(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = fade(x - i), b = fade(y - j);
  return mix(mix(sample(i,j), sample(i+1,j), a), mix(sample(i,j+1), sample(i+1,j+1), a), b);
}
function clouds(x, y, steps) {
  let total = 0, amp = 0.53;
  for (let i = 0; i < steps; i++) {
    total += field(x, y) * amp;
    [x, y] = [1.71 * x - 1.13 * y + 7, 1.13 * x + 1.71 * y];
    amp *= 0.61;
  }
  return total;
}
// Turbulences imbriquées et veines obscures sur une bande de gaz inclinée.
for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
  const x = i / width, y = j / width;
  const u = x + 0.24 * clouds(3 * x + 20, 2 * y, 7);
  const v = y + 0.28 * clouds(2 * x, 3 * y + 6, 8);
  const a = clouds(5 * u, 6 * v, 9);
  const b = clouds(9 * u + 2 * a, 11 * v - a, 8);
  const c = clouds(21 * x + b, 25 * y + a * 3, 7);
  const lane = v + 0.78 * u + a * 0.11;
  const d = Math.min(Math.abs(lane - 0.91), Math.abs(lane - 2.25));
  const density = Math.exp(-d * d * 10) + 0.18;
  const emission = Math.pow(Math.max(0, 0.68 + a * 0.8 + b * 0.34 + c * 0.25), 2);
  const dust = 0.26 + 0.74 * Math.min(1, Math.abs(b + 0.22 * c + a * 0.41) * 4.1);
  const grain = field(530 * x, 530 * y) * 0.09;
  map[i + width * j] = Math.min(255, 255 * (1 - Math.exp(-1.6 * density * emission * dust * (1 + grain))));
}
process.stdout.write('P5\n' + width + ' ' + height + '\n255\n');
process.stdout.write(map);
