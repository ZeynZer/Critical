// Critical — IA v2 : finir la partie record. Les parties d'examen sont limitées au temps d'une itération (≈ 25 min) : une très bonne
// partie peut donc s'arrêter « à la limite », sans avoir perdu. Ce script reprend la partie de la championne exactement où elle s'est
// arrêtée (on rejoue son journal avec le moteur), puis la championne la continue jusqu'à la défaite (ou la limite de temps donnée).
// Résultat dans lab/ai-record.json (fichier à part : pas de conflit avec l'entraînement qui publie lab/ai.json) ; le Labo montre alors la partie entière.
// Usage : node tools/ai/finish.mjs [--hours 5.5]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import * as F from '../../js/fusion.js';
import * as NN from './nn.mjs';
import * as A from './agent.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const HOURS = arg('hours', 5.5), PROG = 'lab/ai.json', CHAMP = 'lab/ai/champion.json', REC = 'lab/ai-record.json';
const RULES = 2; // version des règles de jeu de l'IA (2 = règle absolue du Big Bang) : une partie déjà finie avec d'anciennes règles est rejouée
const old = existsSync(REC) ? JSON.parse(readFileSync(REC, 'utf8')) : null;
const P = existsSync(PROG) ? JSON.parse(readFileSync(PROG, 'utf8')) : null, ch = P && P.champion, rp = ch && ch.replay;
if (!rp || !rp.log || !existsSync(CHAMP)) { console.log('rien à finir'); process.exit(0); }
if (old && old.iter === ch.iter && (old.rules || 1) >= RULES) { console.log('la partie de cette championne est déjà finie'); process.exit(0); }
const start = F.replay(rp.seed, rp.log, rp.steps);
if (start.score !== rp.score) { console.log('ALERTE : la partie ne se rejoue pas à l\'identique'); process.exit(1); }
if (start.over) { console.log('la partie était déjà perdue : rien à finir'); process.exit(0); }
start.log = rp.log.slice(); // le journal d'origine (avec la version du moteur en tête : le journal reconstruit par replay ne l'a pas)
const net = NN.load(readFileSync(CHAMP, 'utf8')), t0 = Date.now();
console.log(`reprise au lâcher ${start.drops} (${start.score} pts), jusqu'à la défaite…`);
const r = A.play({ start, net, maxDrops: 100000, opt: { depth: 2, think: true }, record: false, timeLimit: HOURS * 3600e3 });
const G = r.G, ok = F.replay(G.seed, G.log, G.n).score === G.score;
const thoughts = (rp.thoughts || []).slice(0, start.drops).concat(r.st.th || []);
const rec = { iter: ch.iter, rules: RULES, at: new Date().toISOString(), score: G.score, drops: G.drops, sector: G.depth + 1, over: G.over, ok, from: start.drops, bigbangs: r.st.bigbangs || 0, min: Math.round((Date.now() - t0) / 60000), seed: G.seed, steps: G.n, log: G.log, thoughts };
const prevBest = old && (old.best || old); if (prevBest && prevBest.score > rec.score) rec.best = { iter: prevBest.iter, score: prevBest.score, drops: prevBest.drops, sector: prevBest.sector, over: prevBest.over, seed: prevBest.seed, steps: prevBest.steps, log: prevBest.log, thoughts: prevBest.thoughts }; // on garde le record absolu
writeFileSync(REC, JSON.stringify(rec));
console.log(`partie finie : ${G.score} pts, ${G.drops} lâchers, secteur ${G.depth + 1}, ${G.over ? 'perdue' : 'encore en vie (limite de temps)'} · rejeu ${ok ? 'identique' : 'ÉCART'} · ${rec.min} min`);
