// Critical — le classement : podium, liste, « ma place », badges dessinés. Pur affichage : les données viennent de js/rank.js (api).
// Le même bloc vit dans la page Social de l'accueil et se déplace dans une fenêtre quand on l'ouvre depuis une fin de partie.
// Règle de fluidité : les animations continues ne touchent que transform / opacity, et seulement pour des éléments uniques du podium.
import { avatar, accentRgb, titleName } from './style.js';

const make = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0'); // espace pleine : avec Orbitron, l'espace fine disparaît après un 1
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let uid = 0; // identifiants de dégradés uniques : deux SVG identiques peuvent coexister, même si l'un est masqué

/* ---------- dessins : lauriers, couronne, médailles ---------- */
const METAL = { 1: ['#fff8dc', '#ffd75e', '#c07c12', '#5e3503'], 2: ['#ffffff', '#cfdaf0', '#7f8dab', '#343e57'], 3: ['#ffeadb', '#eca06c', '#97512a', '#45200d'] };
const grad = (id, m, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${m[0]}"/><stop offset=".42" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></linearGradient>`;
export function laurel(n) { // deux branches qui entourent l'avatar, feuilles extérieures et intérieures
  const id = 'lr' + (++uid), m = METAL[n]; let g = '';
  for (let i = 0; i < 9; i++) {
    const a = (112 + i * 15.5) * Math.PI / 180, x = Math.cos(a) * 51, y = Math.sin(a) * 51, r = 112 + i * 15.5, k = 1.06 - i * 0.055;
    g += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${k.toFixed(2)})"><path d="M0 0C-1 5 5 14 1 19C-7 16-9 6 0 0Z" transform="rotate(-62)"/><path d="M0 0C-1 4 4 10 1 14C-5 12-7 5 0 0Z" transform="rotate(38)" opacity=".82"/></g>`;
  }
  return `<svg class="bd-laur" viewBox="-76 -76 152 152" aria-hidden="true"><defs>${grad(id, m, 1, 1)}</defs><g fill="url(#${id})" stroke="${m[3]}" stroke-width=".7"><g>${g}</g><g transform="scale(-1 1)">${g}</g></g></svg>`;
}
export function crown() {
  const g = 'cg' + (++uid), h = 'ch' + uid, r = 'cr' + uid, s = 'cs' + uid, m = METAL[1];
  const orb = (x, y, q) => `<circle cx="${x}" cy="${y}" r="${q}" fill="url(#${g})" stroke="${m[3]}" stroke-width="1"/><circle cx="${x - q * 0.3}" cy="${y - q * 0.35}" r="${q * 0.32}" fill="#fff"/>`;
  const gem = (x, y, w, f, c) => `<g transform="translate(${x} ${y})"><path d="M0 ${-w * 1.25}L${w} 0L0 ${w * 1.25}L${-w} 0Z" fill="url(#${f})" stroke="${m[3]}"/><path d="M0 ${-w * 1.25}L${w} 0L0 0Z" fill="${c}" opacity=".55"/><path d="M0 ${-w * 1.25}L${-w * 0.45} ${-w * 0.2}L0 0Z" fill="#fff" opacity=".7"/></g>`;
  return `<svg class="bd-crown" viewBox="0 0 120 92" aria-hidden="true"><defs>${grad(g, m)}<linearGradient id="${h}"><stop offset="0" stop-color="#a5650b"/><stop offset=".28" stop-color="#ffe891"/><stop offset=".5" stop-color="#e4a126"/><stop offset=".74" stop-color="#fff0b0"/><stop offset="1" stop-color="#96580a"/></linearGradient><radialGradient id="${r}"><stop offset="0" stop-color="#ff9db4"/><stop offset=".5" stop-color="#f0204f"/><stop offset="1" stop-color="#7d0022"/></radialGradient><radialGradient id="${s}"><stop offset="0" stop-color="#c0f3ff"/><stop offset=".5" stop-color="#28a5ff"/><stop offset="1" stop-color="#083c9b"/></radialGradient></defs>
<path d="M17 62Q60 44 103 62L102 70Q60 56 18 70Z" fill="#5b2a04"/>
<path d="M16 68L8 26Q17 42 28 45Q35 32 34 15Q40 34 48 39Q57 28 60 8Q63 28 72 39Q80 34 86 15Q85 32 92 45Q103 42 112 26L104 68Q60 84 16 68Z" fill="url(#${g})" stroke="${m[3]}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M19 64L13 37Q21 47 29 48Q37 38 37 26Q42 40 49 44Q40 56 38 70Q27 68 19 64Z" fill="#fff" opacity=".3"/><path d="M84 71Q88 56 93 49Q101 47 107 37L101 66Q93 70 84 71Z" fill="#6d3b00" opacity=".25"/>
<path d="M16 67Q60 83 104 67L103 77Q60 93 17 77Z" fill="url(#${h})" stroke="${m[3]}" stroke-width="1.2"/><path d="M18 69.500Q60 85 102 69.500" fill="none" stroke="#fffbe0" stroke-width="1" opacity=".8"/>
${gem(60, 62, 8, r, '#ff6b8c')}${gem(36, 60, 4.6, s, '#7fd6ff')}${gem(84, 60, 4.6, s, '#7fd6ff')}
${orb(8, 24, 5)}${orb(34, 13, 5)}${orb(60, 7, 6.500)}${orb(86, 13, 5)}${orb(112, 24, 5)}
${[27, 43.5, 60, 76.5, 93].map((x, i) => `<circle cx="${x}" cy="${[77.2, 81.4, 82.8, 81.4, 77.2][i]}" r="2" fill="#fffdf0" stroke="${m[3]}" stroke-width=".5"/>`).join('')}</svg>`;
}
export function medal(n) { // médaille d'argent ou de bronze : ruban, disque frappé, chiffre en relief
  const g = 'md' + (++uid), k = 'mk' + uid, m = METAL[n], rb = n === 2 ? ['#5b8cff', '#2743b8'] : ['#ff7a59', '#a32b2b'];
  const teeth = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return `<circle cx="${(32 + Math.cos(a) * 21).toFixed(1)}" cy="${(41 + Math.sin(a) * 21).toFixed(1)}" r="2.6"/>`; }).join('');
  return `<svg class="bd-medal" viewBox="0 0 64 66" aria-hidden="true"><defs>${grad(g, m, 1, 1)}${grad(k, [m[2], m[1], m[0]], 1, 1)}</defs>
<path d="M14 0H28L38 24L27 30Z" fill="${rb[0]}"/><path d="M50 0H36L26 24L37 30Z" fill="${rb[1]}"/><path d="M18.500 0H22L33 26L30.500 28Z" fill="#fff" opacity=".45"/>
<g fill="url(#${g})" stroke="${m[3]}" stroke-width=".6">${teeth}<circle cx="32" cy="41" r="21"/></g><circle cx="32" cy="41" r="16.500" fill="url(#${k})" stroke="${m[3]}" stroke-width=".8"/>
<text x="32" y="48.500" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="900" font-size="20" fill="${m[3]}">${n}</text><text x="32" y="47.600" text-anchor="middle" font-family="Orbitron,sans-serif" font-weight="900" font-size="20" fill="${m[0]}">${n}</text>
<path d="M17 33A17 17 0 0 1 35 24" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/></svg>`;
}
// Plaque gravée : n = 1 (championne ultime), 2, 3
export const plaque = (n, title, sub) => `<div class="bd-pl m${n}"><span class="bd-pi">${n === 1 ? crown() : medal(n)}</span><span class="bd-pt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><i class="bd-sh"></i></div>`;
export const champ = (honors) => (Array.isArray(honors) ? honors : []).find((h) => h && h.k === 'champion');
export const PLACE = { 1: 'Numéro 1', 2: 'Médaille d\'argent', 3: 'Médaille de bronze' };

/* ---------- styles ---------- */
const metalVars = Object.entries(METAL).map(([n, m]) => `.m${n}{--m1:${m[0]};--m2:${m[1]};--m3:${m[2]};--m4:${m[3]}}`).join('');
const CSS = metalVars + `
.bd{position:relative;display:flex;flex-direction:column;color:#fff;-webkit-user-select:none;user-select:none}
.bd button{-webkit-tap-highlight-color:transparent}
.bd-top{position:relative;z-index:2;text-align:center;margin:0 0 12px}.bd-top h2{margin:0;font:900 25px/1.1 var(--disp);letter-spacing:.05em;text-transform:uppercase;color:#fffaf0}.bd-top p{margin:5px 0 0;font:500 13px/1.3 var(--font);color:#c9c6dc}
.bd-tabs{position:relative;z-index:2;display:grid;grid-template-columns:repeat(5,1fr);padding:4px;border-radius:24px;background:#14142ae6;border:1px solid #ffffff1f}
.bd-tabs button{position:relative;height:40px;padding:0;border:0;background:none;border-radius:20px;color:#b9b7cf;font:700 12.5px var(--font);transition:color .25s}.bd-tabs button.on{color:#2a1700}
.bd-tabs>i{position:absolute;left:4px;top:4px;bottom:4px;width:calc((100% - 8px)/5);border-radius:20px;background:linear-gradient(180deg,#ffe9a6,#ffc64b);transition:transform .42s cubic-bezier(.25,1.25,.4,1)}
.bd-tabs button:focus-visible,.bd-me:focus-visible,.bd-r:focus-visible,.bd-p:focus-visible{outline:2px solid #ffe9a6;outline-offset:2px}

/* podium */
.bd-pod{position:relative;height:532px;margin:2px -20px 0;overflow:hidden;contain:layout paint}
.bd-pod:empty{display:none}
.bd-rays{position:absolute;left:50%;top:-92px;width:480px;height:480px;margin-left:-240px;pointer-events:none;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,110,.3) 0 5deg,transparent 9deg 19deg,rgba(255,214,110,.16) 23deg 25deg,transparent 29deg 40deg);-webkit-mask:radial-gradient(circle,transparent 13%,#000 20%,transparent 56%);mask:radial-gradient(circle,transparent 13%,#000 20%,transparent 56%);animation:bd-spin 90s linear infinite;will-change:transform}
.bd-halo{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none;background:radial-gradient(48% 40% at 50% 28%,rgba(255,190,64,.4),transparent 72%),radial-gradient(60% 24% at 50% 100%,rgba(255,170,60,.28),transparent 75%)}
.bd-dust{position:absolute;left:0;right:0;top:0;height:200%;pointer-events:none;opacity:.8;animation:bd-rise 26s linear infinite;will-change:transform;background-size:181px 241px;background-image:radial-gradient(circle at 12% 18%,#ffe7a0 0 1.2px,transparent 1.8px),radial-gradient(circle at 78% 32%,#fff6d6 0 1px,transparent 1.6px),radial-gradient(circle at 46% 64%,#ffc84f 0 1.6px,transparent 2.2px),radial-gradient(circle at 91% 82%,#ffe7a0 0 .9px,transparent 1.500px),radial-gradient(circle at 24% 88%,#ffd76a 0 1px,transparent 1.6px);-webkit-mask:linear-gradient(#000,#000)}
@keyframes bd-spin{to{transform:rotate(360deg)}}@keyframes bd-rise{to{transform:translate3d(0,-241px,0)}}
.bd-p{position:absolute;bottom:0;padding:0;border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer;touch-action:manipulation}
.bd-p.m1{left:0;right:0;z-index:2;pointer-events:none}.bd-p.m1>*{pointer-events:auto}.bd-p.m2{left:14px;width:calc((100% - 28px)/3);z-index:3}.bd-p.m3{right:14px;width:calc((100% - 28px)/3);z-index:3}
.bd-who{display:flex;flex-direction:column;align-items:center;max-width:100%;transition:transform .2s}.bd-p:active .bd-who{transform:scale(.97)}
.bd-av{position:relative;display:grid;place-items:center;--in:70px;width:var(--in);height:var(--in)}.bd-p.m1 .bd-av{--in:112px;margin-top:4px}
.bd-laur{position:absolute;inset:-17%;width:134%;height:134%;pointer-events:none}.bd-p.m1 .bd-laur{inset:-19%;width:138%;height:138%}
.bd-av .av::before{border-color:var(--m2)!important;box-shadow:0 0 0 3px var(--m4),0 0 26px color-mix(in srgb,var(--m2) 60%,transparent)!important}
.bd-crown{display:block}.bd-p .bd-crown{position:relative;z-index:2;width:76px;height:58px;margin-bottom:-13px}
.bd-n{display:block;max-width:100%;font-family:var(--disp);font-weight:900;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px;box-sizing:border-box;background:linear-gradient(180deg,#fff 15%,var(--m1) 45%,var(--m2) 78%);-webkit-background-clip:text;background-clip:text;color:transparent}
.bd-p.m1 .bd-n{margin-top:15px;letter-spacing:.03em}.bd-p.m2 .bd-n,.bd-p.m3 .bd-n{margin-top:13px}
.bd-s{display:block;font-family:var(--disp);font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap}
.bd-p.m1 .bd-s{margin-top:7px;font-size:36px;color:#fff;text-shadow:0 2px 0 #7a4a06,0 0 26px rgba(255,196,64,.75)}.bd-p.m2 .bd-s,.bd-p.m3 .bd-s{margin:1px 0 7px;font-size:15.5px;color:#fff}
.bd-s small{font:700 .5em var(--font);opacity:.8;margin-left:.3em}
.bd-p.m1 .bd-s.lg{font-size:29px}
/* marche en relief : dessus en perspective, face avant biseautée, chiffre gravé */
.bd-b{position:relative;width:100%;height:calc(var(--h) + 14px);flex:none}.bd-p.m1 .bd-b{width:calc((100% - 28px)/3 + 1px);margin-top:9px}
.bd-b::before{content:'';position:absolute;left:0;right:0;top:0;height:15px;background:linear-gradient(90deg,var(--m2),var(--m1) 45%,var(--m2));clip-path:polygon(9% 0,91% 0,100% 100%,0 100%)}
.bd-b>i{position:absolute;left:0;right:0;top:14px;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-style:normal;background:linear-gradient(90deg,rgba(0,0,0,.2),rgba(255,255,255,.2) 18%,transparent 48%,rgba(0,0,0,.26)),linear-gradient(180deg,var(--m2),var(--m3) 70%,var(--m4));border-top:1.500px solid var(--m1)}
.bd-b b{font:900 calc(var(--h)*.56)/1 var(--disp);color:var(--m4);text-shadow:0 1.500px 0 color-mix(in srgb,var(--m1) 75%,transparent)}
.bd-b small{margin-top:7px;font:700 11px/1.35 var(--font);color:#321b00;text-align:center}
.bd-p.m1 .bd-b{--h:192px}.bd-p.m1 .bd-b b{font-size:74px}.bd-p.m2 .bd-b{--h:58px}.bd-p.m3 .bd-b{--h:38px}
.bd-floor{position:absolute;left:0;right:0;bottom:0;height:1px;z-index:4;background:linear-gradient(90deg,transparent,#ffe3a0 50%,transparent)}
/* entrée : les marches montent, les joueurs se posent, le bronze d'abord et l'or en dernier (une seule fois) */
.bd-pod.go .bd-b{animation:bd-up .6s cubic-bezier(.2,.9,.25,1) backwards}.bd-pod.go .bd-who{animation:bd-dn .55s cubic-bezier(.2,1.25,.35,1) backwards}
.bd-pod.go .m3 .bd-b{animation-delay:.02s}.bd-pod.go .m3 .bd-who{animation-delay:.16s}.bd-pod.go .m2 .bd-b{animation-delay:.1s}.bd-pod.go .m2 .bd-who{animation-delay:.26s}.bd-pod.go .m1 .bd-b{animation-delay:.2s}.bd-pod.go .m1 .bd-who{animation-delay:.38s}
.bd-pod.go .m1 .bd-crown.top{animation:bd-cr .6s cubic-bezier(.3,1.5,.5,1) .72s backwards}
@keyframes bd-up{from{transform:translate3d(0,100%,0)}}@keyframes bd-dn{from{opacity:0;transform:translate3d(0,-26px,0) scale(.9)}}@keyframes bd-cr{from{opacity:0;transform:translate3d(0,-44px,0) rotate(-14deg)}}

/* plaque gravée */
.bd-pl{position:relative;display:inline-flex;align-items:center;gap:9px;max-width:100%;box-sizing:border-box;padding:6px 18px 6px 9px;border-radius:15px;overflow:hidden;text-align:left;border:1.500px solid transparent;background:linear-gradient(180deg,#2c2030,#140d1b) padding-box,linear-gradient(150deg,var(--m1),var(--m3) 35%,var(--m2) 60%,var(--m1) 78%,var(--m3)) border-box}
.bd-pl.m1{background:linear-gradient(180deg,#6b0f2c,#2b0413) padding-box,linear-gradient(150deg,var(--m1),var(--m3) 35%,var(--m2) 60%,var(--m1) 78%,var(--m3)) border-box}
.bd-pi{flex:none;display:grid;place-items:center;width:34px;height:32px}.bd-pi svg{width:34px;height:auto;margin:0!important;position:static}.bd-pi .bd-medal{width:30px}
.bd-pt{min-width:0}.bd-pt b{display:block;font:900 13px/1.25 var(--disp);letter-spacing:.05em;text-transform:uppercase;background:linear-gradient(180deg,#fff,var(--m1) 40%,var(--m2));-webkit-background-clip:text;background-clip:text;color:transparent}
.bd-pt small{display:block;margin-top:1px;font:600 11.500px/1.3 var(--font);color:var(--m1);opacity:.88}
.bd-sh{position:absolute;top:0;bottom:0;left:0;width:34%;pointer-events:none;background:linear-gradient(100deg,transparent,rgba(255,252,235,.55),transparent);transform:translate3d(-130%,0,0);animation:bd-shine 6s ease-in-out 1.300s infinite}
@keyframes bd-shine{0%{transform:translate3d(-130%,0,0)}20%,100%{transform:translate3d(400%,0,0)}}
.bd-p .bd-pl{margin-top:3px;padding:3px 15px 3px 7px;border-radius:13px}.bd-p .bd-pi,.bd-p .bd-pi svg{width:27px;height:auto}.bd-p .bd-pt b{font-size:12px}

/* liste */
.bd-list{position:relative;z-index:1;display:flex;flex-direction:column;margin:14px -8px 0;padding:4px 8px;border-radius:26px;background:rgba(9,9,26,.74)}.bd-list:empty,.bd-list:has(.bd-msg){background:none}
.bd-end{position:absolute;left:0;bottom:0;width:1px;height:1200px;max-height:100%;pointer-events:none}
.bd-r{display:grid;grid-template-columns:34px 48px minmax(0,1fr) auto;align-items:center;gap:0 10px;width:100%;min-height:66px;padding:8px 14px 8px 6px;border:0;border-bottom:1px solid #ffffff14;background:none;color:#fff;text-align:left;cursor:pointer;touch-action:manipulation;content-visibility:auto;contain-intrinsic-size:auto 66px;transition:background .2s}
.bd-r:active{background:#ffffff12}
.bd-r>i{font:900 15px var(--disp);font-style:normal;text-align:center;color:#a9a6c4}.bd-r.t10>i{color:#ffd98a;font-size:17px}
.bd-w{min-width:0}.bd-w b{display:block;font:800 16.500px/1.25 var(--font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-w small{display:block;margin-top:2px;font:500 12.500px/1.25 var(--font);color:#b4b1cb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-w small em{font-style:normal;font-weight:700;color:rgb(var(--a))}
.bd-r>span{font:900 16px var(--disp);text-align:right;font-variant-numeric:tabular-nums;color:#fff}
.bd-r.me{border-radius:18px;border-bottom-color:transparent;background:linear-gradient(90deg,#ffc64b3d,#ffc64b14);box-shadow:inset 0 0 0 1.500px #ffd36b}
.bd-r.flash{animation:bd-fl .9s ease-out}@keyframes bd-fl{0%,60%{transform:scale(1)}20%{transform:scale(1.03)}}
.bd-on{display:inline-block;width:9px;height:9px;margin-left:7px;border-radius:50%;background:#5dffc0;vertical-align:1px}
.bd-msg{padding:46px 16px;text-align:center;font:500 15px/1.5 var(--font);color:#c9c6dc}.bd-msg button{display:block;margin:14px auto 0;height:44px;padding:0 22px;border-radius:22px;border:1px solid #ffffff40;background:#ffffff14;color:#fff;font:700 14px var(--font)}
.bd-feed{margin:12px 8px 0;font:500 13px/1.4 var(--font);color:#bdbad2;text-align:center;min-height:18px}.bd-feed b{color:#fff}

/* ma place : reste sous le pouce, au-dessus de la barre d'onglets */
.bd-me{position:sticky;z-index:4;bottom:var(--bdb,0px);display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;margin-top:14px;min-height:62px;padding:9px 16px;border-radius:22px;border:1.500px solid #ffd36b;background:#241a33;color:#fff;text-align:left;cursor:pointer;box-shadow:0 10px 30px #04030cb0;touch-action:manipulation;transition:transform .3s cubic-bezier(.2,.9,.3,1),opacity .25s}.bd-me.off{opacity:0;transform:translate3d(0,24px,0);pointer-events:none}.bd-me:active{transform:scale(.98)}
.bd-me[hidden]{display:none}.bd-me>b{font:900 22px/1 var(--disp);color:#ffd76a}.bd-me>b small{font-size:.62em}
.bd-me span{min-width:0;font:700 14px/1.3 var(--font);white-space:nowrap}.bd-me span small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 12.500px/1.3 var(--font);color:#c9c4da}
.bd-me em{font:900 16px var(--disp);font-style:normal;font-variant-numeric:tabular-nums}.bd-me.cta{grid-template-columns:1fr;text-align:center}
.bd-ideas{margin-top:14px}.bd [hidden]{display:none!important}
.hm-pg .bd{--bdb:-8px}.hm-pg>.bd{flex:none}
/* attente : silhouette du podium, pour que rien ne saute à l'arrivée des données */
.bd-pod.wait .bd-b{opacity:.28;filter:saturate(.3)}.bd-pod.wait .bd-gh{border-radius:50%;background:#ffffff14;margin-bottom:46px;width:70px;height:70px}.bd-pod.wait .m1 .bd-gh{width:108px;height:108px;margin-bottom:96px}
@media (max-width:359px){.bd-tabs button{font-size:11.500px}.bd-p.m1 .bd-s{font-size:31px}.bd-p.m2 .bd-s,.bd-p.m3 .bd-s{font-size:13.500px}.bd-r{grid-template-columns:28px 42px minmax(0,1fr) auto}.bd-r>span{font-size:14.500px}}
@media (prefers-reduced-motion:reduce){.bd *,.bd-sh{animation:none!important;transition:none!important}.bd-sh{display:none}}

/* fenêtre (ouverte depuis une fin de partie) */
#rk{padding:0;align-items:stretch;justify-content:center;background:#07060f}
.hub-in{position:relative;display:flex;flex-direction:column;width:100%;max-width:460px;height:100%;padding-top:calc(env(safe-area-inset-top,0px) + 12px);box-sizing:border-box}
.hub-hd{position:absolute;right:14px;top:calc(env(safe-area-inset-top,0px) + 14px);z-index:5}
.hub-x{width:44px;height:44px;border-radius:22px;border:1px solid #ffffff38;background:#1c1a30;color:#fff;font-size:18px}
.hub-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:none;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 14px)}.hub-body::-webkit-scrollbar{display:none}

/* profil : distinction selon la place mondiale */
#rk-prof .card:is(.m1,.m2,.m3) .pf-ban{height:132px;background:radial-gradient(70% 120% at 50% 100%,color-mix(in srgb,var(--m2) 70%,transparent),transparent 72%),linear-gradient(160deg,var(--m3),var(--m4) 60%,#0d0a18)}
#rk-prof .card:is(.m1,.m2,.m3) .pf-in{margin-top:-74px}
#rk-prof .card:is(.m1,.m2,.m3) #pf-name{margin-top:14px;font-size:29px;text-shadow:none;background:linear-gradient(180deg,#fff 10%,var(--m1) 45%,var(--m2) 80%);-webkit-background-clip:text;background-clip:text;color:transparent}
#rk-prof .card:is(.m1,.m2,.m3) #pf-av::before{border-color:var(--m2);box-shadow:0 0 0 3px var(--m4),0 0 30px color-mix(in srgb,var(--m2) 60%,transparent)}
#rk-prof .card:is(.m1,.m2,.m3) #pf-score{color:var(--m1)}
#pf-av{z-index:1}#pf-av>.bd-laur{inset:-20%;width:140%;height:140%}#pf-av>.bd-crown{position:absolute;left:50%;top:-44px;width:74px;margin-left:-37px;z-index:2}
#pf-hon .bd-pl{padding:9px 20px 9px 12px;border-radius:18px;gap:12px}#pf-hon .bd-pi,#pf-hon .bd-pi svg{width:46px;height:auto}#pf-hon .bd-pi .bd-medal{width:38px}#pf-hon .bd-pt b{font-size:16px}#pf-hon .bd-pt small{font-size:12.500px}
#rk-prof .card.m1 .pf-in{padding-top:0}#rk-prof .card.m1 #pf-av{margin-top:4px}
`;
let styled = false;
export function style() { if (styled) return; styled = true; const s = make('style'); s.textContent = CSS; document.head.append(s); }

/* ---------- bloc classement ---------- */
const TABS = [['all', 'Mondial'], ['day', 'Du jour'], ['blitz', 'Blitz'], ['bowl', 'Soupe'], ['ideas', 'Idées']];
const SUB = { all: 'Les plus grands univers jamais créés', day: 'Le défi du jour, contre la montre', blitz: 'Le chrono décide de tout', bowl: 'Les maîtres de la cuve ronde', ideas: 'Propose, soutiens, façonne le jeu' };
const PAGE = 50, FRESH = 60000;
const ruler = document.createElement('canvas').getContext('2d');
const fit = (txt, w, max, min) => { ruler.font = `900 ${max}px Orbitron`; const k = ruler.measureText(txt).width * 1.04; return Math.max(min, Math.min(max, Math.floor(max * w / (k || 1) * 10) / 10)); };

// api : { rows(board, off, n), me(board) → { rank, total, score } | null, feed() → texte HTML, name(), online(), paint, tierName(t), open(pseudo), askName(), ideas(el) → { refresh }, vib(n) }
export function mount(api) {
  style();
  const el = make('div', 'bd', `<div class="bd-top"><h2>Classement</h2><p></p></div><div class="bd-tabs" role="tablist"><i></i>${TABS.map(([k, n]) => `<button role="tab" data-b="${k}">${n}</button>`).join('')}</div>
<div class="bd-main"><div class="bd-pod"></div><div class="bd-feed"></div><div class="bd-list"></div></div><div class="bd-ideas" hidden></div><i class="bd-end"></i><button class="bd-me" hidden></button>`);
  const $ = (s) => el.querySelector(s), pod = $('.bd-pod'), list = $('.bd-list'), me = $('.bd-me'), main = $('.bd-main'), feed = $('.bd-feed'), ideasEl = $('.bd-ideas');
  const cache = {}; // par tableau : { rows, end, at, me }
  let podBig = true, podSeen = false, board = 'all', busy = null, seen = false, played = {}, ideas = null, liveT = 0;
  const pts = (v) => (board === 'day' ? (v / 100).toLocaleString('fr-FR') + '<small>s</small>' : fmt(v));
  const face = (box, r, px, still) => avatar(box, { key: r.badge, px, accent: r.accent, frame: still ? r.frame : 0, still: true, paint: api.paint, name: r.name });
  const dot = (r) => (r.online ? '<u class="bd-on" title="En ligne"></u>' : '');

  function ghost() {
    pod.className = 'bd-pod wait'; pod.innerHTML = '<div class="bd-halo"></div>' + [2, 3, 1].map((n) => `<div class="bd-p m${n}"><div class="bd-gh"></div><div class="bd-b"><i><b>${n}</b></i></div></div>`).join('');
    list.textContent = ''; feed.textContent = '';
  }
  function count(node, v) { // le score défile jusqu'à sa valeur, à l'entrée seulement
    if (reduced.matches || board === 'day') return; const t0 = performance.now() + 420, D = 1000; node.textContent = fmt(v * 0.72);
    const f = (t) => { if (!node.isConnected) return; const k = Math.max(0, Math.min(1, (t - t0) / D)), e = 1 - (1 - k) ** 4; node.textContent = fmt(v * (0.72 + 0.28 * e)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  function podium(rows) {
    pod.className = 'bd-pod'; pod.textContent = ''; pod.style.height = ''; if (!rows.length) return;
    pod.insertAdjacentHTML('beforeend', '<div class="bd-halo"></div><div class="bd-rays"></div><div class="bd-dust"></div>');
    const W = Math.min(420, (el.clientWidth || 360) + 40), side = (W - 28) / 3 - 10, go = seen && !played[board];
    for (const i of [1, 2, 0]) {
      const r = rows[i], n = i + 1; if (!r) continue; const p = make('button', `bd-p m${n}`), who = make('div', 'bd-who'), av = make('div', 'bd-av'), a = make('div');
      p.type = 'button'; p.dataset.name = r.name; p.setAttribute('aria-label', `${n}${n === 1 ? 'er' : 'e'} : ${r.name}`);
      face(a, r, n === 1 ? 112 : 70); av.append(a); av.insertAdjacentHTML('beforeend', laurel(n));
      if (n === 1) { who.innerHTML = crown(); who.firstChild.classList.add('top'); }
      const nm = make('b', 'bd-n', esc(r.name)); nm.style.fontSize = (n === 1 ? fit(r.name, W - 70, 34, 17) : fit(r.name, side, 16.5, 10.5)) + 'px';
      who.append(av, nm); const h = champ(r.honors);
      const bn = n === 1 && r.banner && api.banner ? api.banner(r.banner, { width: Math.min(350, W - 60), maxH: 74, nested: true }) : null; // bannière offerte par l'admin : elle remplace la plaque
      if (bn) { bn.el.style.marginTop = '5px'; who.append(bn.el); pod.style.height = Math.round(532 + Math.max(0, bn.h - 24)) + 'px'; }
      else if (n === 1) who.insertAdjacentHTML('beforeend', plaque(1, h && board === 'all' ? h.n : board === 'all' ? 'Numéro 1 mondial' : 'Numéro 1'));
      const sc = make('span', 'bd-s' + (n === 1 && String(r.score).length > 8 ? ' lg' : ''), pts(r.score)); who.append(sc); if (go) count(sc, r.score);
      const info = n === 1 && board !== 'day' ? `<small>Secteur ${r.sector}<br>${esc(api.tierName(r.tier))}</small>` : '';
      p.append(who, make('div', 'bd-b', `<i><b>${n}</b>${info}</i>`)); pod.append(p);
    }
    pod.append(make('i', 'bd-floor')); if (go) { played[board] = true; pod.classList.add('go'); }
    live();
  }
  function rowEl(r) {
    const d = make('button', 'bd-r' + (r.rank <= 10 ? ' t10' : '') + (r.name === api.name() ? ' me' : '')), av = make('div'); d.type = 'button'; d.dataset.name = r.name; d.style.setProperty('--a', accentRgb(r.accent));
    d.innerHTML = `<i>${r.rank}</i>`; face(av, r, 46, true); d.append(av); const t = titleName(r.title);
    d.insertAdjacentHTML('beforeend', `<div class="bd-w"><b>${esc(r.name)}${dot(r)}</b><small>${t ? `<em>${esc(t)}</em>` : board === 'day' ? 'Défi réussi' : `${r.level ? `Niveau ${r.level} · ` : ''}Secteur ${r.sector}`}</small></div><span>${pts(r.score)}</span>`);
    return d;
  }
  // les lignes arrivent par petits paquets : l'ouverture et le défilement ne sont jamais bloqués
  let fillId = 0;
  function append(rows, t = fillId) { let i = 0; const run = () => { if (t !== fillId) return; const t0 = performance.now(), f = document.createDocumentFragment(); while (i < rows.length && performance.now() - t0 < 5) f.append(rowEl(rows[i++])); list.append(f); if (i < rows.length) requestAnimationFrame(run); }; run(); }
  function draw() {
    const c = cache[board]; if (!c) return; fillId++; list.textContent = ''; podium(c.rows.slice(0, 3)); append(c.rows.slice(3));
    if (!c.rows.length) list.append(make('div', 'bd-msg', 'La première place est libre.<br>Lance une partie pour la prendre.'));
    drawMe();
  }
  function drawMe() {
    if (board === 'ideas') { me.hidden = true; return; }
    const c = cache[board]; me.className = 'bd-me' + (podBig ? ' off' : ''); me.hidden = false;
    if (!api.name()) { me.classList.add('cta'); me.innerHTML = '<span>Choisir mon pseudo<small>pour entrer au classement</small></span>'; return; }
    if (!c || c.me === undefined) { me.hidden = true; return; }
    if (!c.me) { me.classList.add('cta'); me.innerHTML = '<span>Pas encore de score ici<small>Termine une partie pour entrer au classement</small></span>'; return; }
    const m = c.me, up = c.rows.find((r) => r.rank === m.rank - 1); // le joueur juste devant
    const goal = m.rank === 1 ? 'Tout le monde te poursuit' : up && board !== 'day' ? `${fmt(up.score - m.score + 1)} pts pour dépasser ${esc(up.name)}` : `sur ${fmt(m.total)} joueurs`;
    me.innerHTML = `<b>${fmt(m.rank)}<small>${m.rank === 1 ? 'er' : 'e'}</small></b><span>${m.rank === 1 ? 'Tu es au sommet' : 'Ma place'}<small>${goal}</small></span><em>${pts(m.score)}</em>`;
  }
  async function load(force) {
    const b = board; if (b === 'ideas') return; const c = cache[b]; if (c && !force && Date.now() - c.at < FRESH) return;
    if (busy === b) return; busy = b; if (!c) ghost();
    try {
      const rows = await api.rows(b, 0, PAGE), sig = JSON.stringify(rows), same = c && c.sig === sig;
      if (same) c.at = Date.now(); else cache[b] = { rows, sig, end: rows.length < PAGE, at: Date.now(), me: c ? c.me : undefined };
      if (b === board && !same) draw();
      if (api.name()) api.me(b).then((m) => { if (cache[b]) { cache[b].me = m || null; if (b === board) drawMe(); } }).catch(() => {});
      if (b === 'all') api.feed().then((h) => { if (board === 'all') feed.innerHTML = h || ''; }).catch(() => {});
    } catch (e) {
      if (b === board && !c) { pod.textContent = ''; pod.className = 'bd-pod'; list.textContent = ''; const m = make('div', 'bd-msg', 'Le classement ne répond pas.<br>Vérifie ta connexion.'), r = make('button', '', 'Réessayer'); r.addEventListener('click', () => load(true)); m.append(r); list.append(m); }
    } finally { if (busy === b) busy = null; }
  }
  async function more() {
    const b = board, c = cache[b]; if (!c || c.end || c.more) return; c.more = true;
    try { const rows = await api.rows(b, c.rows.length, PAGE); c.rows.push(...rows); c.end = rows.length < PAGE; if (b === board && cache[b] === c) append(rows); } catch (e) { /* nouvel essai au prochain défilement */ } c.more = false;
  }
  function show(b, force) {
    const i = Math.max(0, TABS.findIndex(([k]) => k === b)), change = b !== board; board = TABS[i][0];
    $('.bd-tabs>i').style.transform = `translate3d(${i * 100}%,0,0)`; el.querySelectorAll('.bd-tabs button').forEach((x, j) => { x.classList.toggle('on', j === i); x.setAttribute('aria-selected', j === i); });
    $('.bd-top p').textContent = SUB[board]; const idea = board === 'ideas'; main.hidden = idea; ideasEl.hidden = !idea; feed.textContent = '';
    if (idea) { fillId++; if (!ideas) ideas = api.ideas(ideasEl); ideas.refresh(); drawMe(); } else { if (cache[board]) { if (change || !pod.children.length) draw(); if (board === 'all') cache.all.at = 0; } load(force); }
    if (change && seen && !reduced.matches) (idea ? ideasEl : main).animate([{ opacity: 0, transform: 'translate3d(0,10px,0)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
  // l'astre de la première place tourne (≈ 10 images/s, une seule petite toile), seulement quand le podium est à l'écran
  function live() { clearInterval(liveT); const c = pod.querySelector('.m1 .av canvas[data-key]'); if (!c || !podSeen || reduced.matches) return; liveT = setInterval(() => { if (!document.hidden) api.paint(c, c.dataset.key, parseInt(c.style.width, 10) || 96, true); }, 100); }
  new IntersectionObserver((e) => { const x = e[e.length - 1]; podSeen = x.isIntersecting; podBig = x.isIntersecting && x.boundingClientRect.top > -150 && pod.children.length > 0; me.classList.toggle('off', podBig && me.isConnected); live(); }, { threshold: [0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }).observe(pod); // « ma place » s'efface tant que le podium occupe l'écran
  new IntersectionObserver((e) => { // page affichée : premier passage = entrée du podium ; ensuite, données rafraîchies si elles ont plus d'une minute
    const on = e[e.length - 1].intersectionRatio >= 0.5; if (on === seen) return; seen = on; if (!on) return;
    if (cache[board] && !played[board] && board !== 'ideas') podium(cache[board].rows.slice(0, 3)); load();
  }, { threshold: [0, 0.5] }).observe($('.bd-tabs'));
  new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting && board !== 'ideas') more(); }).observe($('.bd-end'));
  $('.bd-tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.b === board) return; api.vib(6); show(b.dataset.b); });
  main.addEventListener('click', (e) => { const r = e.target.closest('.bd-r,.bd-p'); if (r && r.dataset.name) { api.vib(6); api.open(r.dataset.name); } });
  me.addEventListener('click', () => { // toucher « ma place » amène à ma ligne ; déjà visible (ou hors des lignes chargées) : ouvre mon profil
    api.vib(6); if (!api.name()) return api.askName(); const r = list.querySelector('.bd-r.me'), h = innerHeight; if (r) { const b = r.getBoundingClientRect(); if (b.top < 60 || b.bottom > h - 170) { r.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' }); r.classList.remove('flash'); setTimeout(() => r.classList.add('flash'), 350); return; } }
    api.open(api.name());
  });
  show('all'); ghost();
  return { el, show, board: () => board, refresh: () => { for (const k in cache) cache[k].at = 0; drawMe(); if (seen) load(true); }, prefetch: () => load() };
}
