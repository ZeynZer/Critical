// Critical — page Boutique : astres en ZN (créés à l'Atelier, catalogue et textes modifiables par l'admin), packs en Voidium,
// recharges de ZN en argent réel (affichées mais pas encore ouvertes : aucun paiement possible).
// Codes d'une boutique qui donne envie (sources : guides de monétisation mobile, économie comportementale) :
//  · une vitrine « À la une » grande et vivante ; une sélection du jour qui tourne vraiment (compte à rebours honnête) ;
//  · cartes teintées de la couleur de l'astre, cadre de rareté, reflet qui passe ; prix barré + pourcentage (ancrage) ;
//  · recharges : chaque palier rapporte plus de ZN par euro (valeur vérifiable), « Populaire » et « Meilleure valeur » ;
//  · une offre de bienvenue unique ; aperçu de l'astre dans la cuve avant d'acheter ; achat confirmé, puis célébration.
// api : { zn, isAdmin(), call(fn, args), toast, vib, sfx(k), tierName(t), dust(), mountPacks(box), atelier() → [{id, def}],
//         skins(), equipped(tier), sandbox(), paint(canvas, clé, px, live, free) }
import * as C from './craft.js';
import * as F from './fusion.js';

const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
export const RAR = [['Standard', '#9fb0d8'], ['Rare', '#4df3ff'], ['Épique', '#be78ff'], ['Légendaire', '#ffcd50'], ['Mythique', '#ff6fd8']];
const DEF_CONF = { hero: 'À la une', daily: 'Sélection du jour', dailyN: 4, cat: 'Tous les astres', packs: 'Packs', topup: 'Recharger des ZN', note: 'Le paiement n\'est pas encore ouvert : les prix sont indicatifs, aucun achat n\'est possible pour l\'instant.', starter: null, offers: null };

const CSS = `
.sh{display:flex;flex-direction:column;min-height:0;flex:1;width:100%}
.sh-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;display:flex;flex-direction:column;gap:14px;padding:2px 2px 14px}.sh-body::-webkit-scrollbar{display:none}.sh-body>*{flex-shrink:0}
.sh-wal{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;border-radius:20px;background:linear-gradient(100deg,rgba(80,255,60,.16),rgba(8,24,12,.55) 60%);border:1.5px solid rgba(140,255,90,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.sh-wal .zn-n{font-size:22px;line-height:1}.sh-wal .vd{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;font:800 13px var(--disp);color:#e3ccff}.sh-wal .vd small{font:600 9.5px var(--font);color:rgba(255,255,255,.5)}
.sh-plus{width:34px;height:34px;border-radius:12px;border:0;flex:none;font:900 20px/1 var(--disp);color:#031a06;background:linear-gradient(135deg,#d6ff6a,#3fdc4a);box-shadow:0 4px 14px -4px rgba(110,255,60,.9)}
.sh-h{display:flex;align-items:center;gap:8px;margin:6px 2px -4px}.sh-h b{font:900 13px var(--disp);letter-spacing:.14em;text-transform:uppercase}.sh-h small{font-size:11.5px;color:rgba(255,255,255,.55)}.sh-h i{flex:1;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.25),transparent)}
.sh-h .cd{font:800 11px var(--disp);color:#ffd36a;padding:4px 8px;border-radius:10px;background:rgba(255,200,80,.12);border:1px solid rgba(255,200,80,.35);font-variant-numeric:tabular-nums}
/* vitrine */
.sh-hero{position:relative;border-radius:28px;overflow:hidden;min-height:300px;display:flex;flex-direction:column;justify-content:flex-end;padding:16px;border:1.5px solid color-mix(in srgb,var(--c) 70%,transparent);background:radial-gradient(80% 60% at 50% 32%,color-mix(in srgb,var(--a) 55%,transparent),transparent 70%),linear-gradient(180deg,color-mix(in srgb,var(--a) 22%,#060612),#05050d 85%);box-shadow:0 18px 40px -18px var(--a),inset 0 1px 0 rgba(255,255,255,.15);isolation:isolate}
.sh-hero::before{content:'';position:absolute;inset:-60%;background:conic-gradient(from 0deg,transparent 0 20%,color-mix(in srgb,var(--a) 30%,transparent) 25%,transparent 32% 70%,color-mix(in srgb,var(--c) 22%,transparent) 76%,transparent 83%);animation:sh-rot 14s linear infinite;z-index:-1;opacity:.8}
@keyframes sh-rot{to{transform:rotate(1turn)}}
.sh-hero canvas{position:absolute;left:50%;top:4px;width:250px;height:250px;transform:translateX(-50%);pointer-events:none}
.sh-hero .bdg{position:absolute;top:14px;left:14px;display:flex;gap:6px}
.sh-bd{font:900 9.5px var(--disp);letter-spacing:.12em;padding:5px 9px;border-radius:10px;background:linear-gradient(135deg,#6dff3a,#18b04a);color:#031a06}.sh-bd.r{background:rgba(0,0,0,.45);color:var(--c);border:1px solid color-mix(in srgb,var(--c) 60%,transparent)}.sh-bd.off{background:linear-gradient(135deg,#ff5a7a,#ff2f6d);color:#fff}
.sh-hero .nm{position:relative;font:900 26px/1.05 var(--disp);text-shadow:0 2px 14px #000}.sh-hero .sb{position:relative;font-size:12px;color:rgba(255,255,255,.78);margin:4px 0 12px}
.sh-hero .row{display:flex;gap:8px}.sh-hero .row .sh-buy{flex:1}
.sh-buy{position:relative;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 16px;border-radius:23px;border:0;color:#031a06;font:900 14px var(--disp);background:linear-gradient(135deg,#d6ff6a,#3fdc4a);box-shadow:0 8px 22px -8px rgba(110,255,60,.9),inset 0 1px 0 rgba(255,255,255,.6);overflow:hidden;transition:transform .12s}
.sh-buy:active{transform:scale(.96)}.sh-buy::after{content:'';position:absolute;top:0;bottom:0;left:-30%;width:22%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-18deg);animation:sh-sw 4.5s ease-in-out infinite}
@keyframes sh-sw{0%,72%{transform:translateX(0) skewX(-18deg)}100%{transform:translateX(620%) skewX(-18deg)}}
.sh-buy.own{background:rgba(255,255,255,.1);color:#fff;box-shadow:none;border:1.5px solid rgba(255,255,255,.3)}.sh-buy.own::after,.sh-buy.eq::after,.sh-buy.poor::after{display:none}.sh-buy.eq{background:linear-gradient(135deg,#5dffc0,#2ab0ff);color:#021a20}
.sh-buy.poor{background:rgba(255,255,255,.08);color:rgba(255,255,255,.85);box-shadow:none;border:1.5px dashed rgba(140,255,90,.45)}
.sh-buy .zn-n{background:none;color:inherit;filter:none;-webkit-background-clip:initial;background-clip:initial}
.sh-buy s,.sh-c s{font:700 11px var(--disp);opacity:.55}
.sh-ghost{flex:none;white-space:nowrap;height:46px;padding:0 14px;border-radius:23px;border:1.5px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font:800 12.5px var(--disp)}
/* offre de bienvenue */
.sh-st{position:relative;display:flex;align-items:center;gap:12px;padding:14px;border-radius:24px;overflow:hidden;color:#fff;text-align:left;border:1.5px solid rgba(255,210,90,.7);background:linear-gradient(120deg,#3a1a6b,#7a2a8a 45%,#c0602a);box-shadow:0 12px 30px -14px #ff9a3a}
.sh-st .ic{position:relative;width:64px;height:64px;flex:none;display:grid;place-items:center}.sh-st .ic .zn-i{position:absolute}
.sh-st b{display:block;font:900 15px var(--disp)}.sh-st small{display:block;font-size:11px;opacity:.85;margin-top:2px}.sh-st .x{font:900 10px var(--disp);color:#ffe36a;letter-spacing:.08em}
.sh-st .p{white-space:nowrap;flex:none;margin-left:auto;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 12px;border-radius:16px;background:#fff;color:#4a1a5a;font:900 14px var(--disp)}.sh-st .p s{font:700 10px var(--disp);opacity:.5}
/* cartes */
.sh-g{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.sh-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:12px 8px 10px;border-radius:24px;color:#fff;text-align:center;overflow:hidden;isolation:isolate;
  background:radial-gradient(85% 55% at 50% 30%,color-mix(in srgb,var(--a) 55%,transparent),transparent 72%),linear-gradient(180deg,color-mix(in srgb,var(--a) 20%,#0b0b18),#07070f);
  border:1.5px solid color-mix(in srgb,var(--c) 70%,transparent);box-shadow:0 10px 24px -14px var(--a),inset 0 1px 0 rgba(255,255,255,.14);transition:transform .14s}
.sh-c:active{transform:scale(.96)}
.sh-c.r4::before,.sh-c.r3::before{content:'';position:absolute;top:0;bottom:0;left:-40%;width:30%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.18),transparent);transform:skewX(-16deg);z-index:2;pointer-events:none}
.sh-c.vis.r4::before,.sh-c.vis.r3::before{animation:sh-cs 6s ease-in-out infinite;animation-delay:var(--d,0s)} /* reflet seulement sur les cartes à l'écran (sinon un calque graphique par carte, en permanence) */
@keyframes sh-cs{0%,78%{transform:translateX(0) skewX(-16deg)}100%{transform:translateX(560%) skewX(-16deg)}}
.sh-c .fl{position:absolute;left:22%;right:22%;top:118px;height:14px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),transparent);z-index:-1}
.sh-c canvas{width:120px;height:120px;transition:transform .3s}.sh-c b{font:800 13.5px var(--disp);margin-top:2px}.sh-c .rr{font:800 9px var(--disp);letter-spacing:.14em;color:var(--c)}.sh-c small{font-size:10.5px;color:rgba(255,255,255,.62)}
.sh-c .pr{margin-top:6px;width:100%;height:34px;border-radius:17px;display:flex;align-items:center;justify-content:center;gap:6px;background:rgba(0,0,0,.35);border:1px solid rgba(140,255,90,.35)}.sh-c .pr .zn-n{font-size:14px}
.sh-c .pr.ok{border-color:rgba(255,255,255,.25);font:800 11px var(--disp);color:#fff}.sh-c .pr.eq{border-color:#5dffc0;color:#5dffc0;font:800 11px var(--disp)}
.sh-c .tg{position:absolute;top:9px;right:9px;font:900 8.5px var(--disp);letter-spacing:.1em;padding:4px 7px;border-radius:9px;background:linear-gradient(135deg,#6dff3a,#18b04a);color:#031a06;z-index:3}
.sh-c .off{position:absolute;top:9px;left:9px;font:900 9px var(--disp);padding:4px 7px;border-radius:9px;background:linear-gradient(135deg,#ff5a7a,#ff2f6d);color:#fff;z-index:3}
.sh-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:0 2px}.sh-chips::-webkit-scrollbar{display:none}.sh-chips button{flex:none;height:32px;padding:0 12px;border-radius:16px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:rgba(255,255,255,.75);font:800 11px var(--disp)}.sh-chips button.on{background:#fff;color:#0a0a18;border-color:#fff}
/* recharges */
.sh-of{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.sh-o{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:16px 10px 10px;border-radius:22px;color:#fff;background:radial-gradient(90% 60% at 50% 25%,rgba(90,255,60,.18),transparent 70%),linear-gradient(170deg,rgba(20,50,24,.9),rgba(6,14,9,.95));border:1.5px solid rgba(140,255,90,.3);overflow:hidden}
.sh-o.big{grid-column:1/-1;flex-direction:row;gap:14px;padding:16px;border-color:#ffd36a;box-shadow:0 0 0 1px rgba(255,211,106,.4),0 14px 34px -16px #ffd36a;background:radial-gradient(70% 90% at 20% 50%,rgba(255,211,106,.2),transparent 70%),linear-gradient(170deg,rgba(40,40,18,.92),rgba(10,10,6,.96))}
.sh-o .st{display:flex;align-items:flex-end;justify-content:center;height:56px}.sh-o .st .zn-i{margin:0 -8px}.sh-o.big .st{width:120px}
.sh-o .zn-n{font-size:19px}.sh-o small{font-size:11px;color:rgba(255,255,255,.6)}.sh-o .bn{font:900 10px var(--disp);color:#ffe36a}.sh-o .tx{display:flex;flex-direction:column;align-items:center;gap:3px;flex:1}.sh-o.big .tx{align-items:flex-start}
.sh-o .eur{width:100%;height:38px;border-radius:19px;border:0;color:#031a06;background:linear-gradient(135deg,#d6ff6a,#3fdc4a);font:900 14px var(--disp);opacity:.92}.sh-o.big .eur{flex:none;white-space:nowrap;width:auto;padding:0 18px;background:linear-gradient(135deg,#ffe36a,#ffb347);color:#2a1a00}
.sh-o .hot{position:absolute;top:0;right:14px;font:900 8.5px var(--disp);letter-spacing:.08em;padding:4px 9px;border-radius:0 0 9px 9px;background:linear-gradient(135deg,#ff4fd8,#b44bff);color:#fff}.sh-o.big .hot{background:linear-gradient(135deg,#ffe36a,#ff9a3a);color:#2a1a00}
.sh-soon{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:16px;background:rgba(255,200,80,.08);border:1px solid rgba(255,200,80,.3);font-size:12px;line-height:1.4;color:rgba(255,240,210,.85)}
.sh-p{margin:0;font-size:12px;line-height:1.5;color:rgba(255,255,255,.62)}
.sh-adm{display:flex;gap:8px;flex-wrap:wrap}.sh-adm button{height:34px;padding:0 12px;border-radius:17px;border:1px solid rgba(255,207,74,.5);background:rgba(255,207,74,.1);color:#ffcf4a;font:800 11px var(--disp)}
/* fenêtres */
.shx{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:rgba(4,4,12,.96);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;font-family:var(--font);animation:shx-in .25s ease-out}
@keyframes shx-in{from{opacity:0;transform:translateY(16px)}}
.shx-top{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 6px}.shx-top b{flex:1;font:900 16px var(--disp);letter-spacing:.04em}.shx-top button{width:38px;height:38px;border-radius:13px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.07);color:#fff;font-size:16px}
.shx-body{flex:1;overflow-y:auto;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-direction:column;gap:12px}
.shx-cta{padding:10px 16px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(180deg,transparent,rgba(4,4,12,.98) 30%);display:flex;flex-direction:column;gap:8px}.shx-cta .sh-buy{width:100%;height:52px;font-size:15px}
.shx-pv{position:relative;align-self:center;width:min(86vw,340px);aspect-ratio:1;border-radius:30px;overflow:hidden;background:radial-gradient(60% 60% at 50% 45%,color-mix(in srgb,var(--a) 45%,transparent),transparent 72%)}.shx-pv canvas{width:100%;height:100%;display:block}
.shx-pv.cuve{aspect-ratio:10/8.5;background:none;border-radius:26px}
.shx-tabs{align-self:center;display:flex;gap:4px;padding:4px;border-radius:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}.shx-tabs button{height:32px;padding:0 14px;border-radius:14px;border:0;background:transparent;color:rgba(255,255,255,.7);font:800 12px var(--disp)}.shx-tabs button.on{background:#fff;color:#0a0a18}
.shx-nm{text-align:center;font:900 26px var(--disp)}.shx-rr{text-align:center;font:800 11px var(--disp);letter-spacing:.16em;color:var(--c)}
.shx-f{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.shx-f div{padding:8px;border-radius:14px;background:rgba(255,255,255,.05);text-align:center;font-size:11px;color:rgba(255,255,255,.6)}.shx-f b{display:block;color:#fff;font-size:13px;margin-top:2px}
.shx-row{display:flex;gap:8px}.shx-row>*{flex:1}
.shx-ghost{height:46px;border-radius:23px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font:800 13px var(--disp)}
.shx-body>.sh-buy,.shx-body>.shx-ghost{width:100%;flex:none;min-height:48px}
.shx-win{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(60% 50% at 50% 45%,color-mix(in srgb,var(--a) 70%,#0a2a08),#020803 75%);animation:shx-in .3s}
.shx-win canvas{width:min(80vw,320px);height:min(80vw,320px)}.shx-win h3{margin:0;font:900 32px var(--disp);letter-spacing:.08em;background:linear-gradient(180deg,#f4ffb8,#5aff3a);-webkit-background-clip:text;background-clip:text;color:transparent}
.shx-win i.p{position:absolute;left:50%;top:45%;width:10px;height:10px;border-radius:50%;background:radial-gradient(#fff,var(--a) 60%,transparent 70%);animation:shx-p 1.4s cubic-bezier(.2,.7,.3,1) forwards;pointer-events:none}
@keyframes shx-p{from{transform:translate(-50%,-50%) scale(1.4);opacity:1}to{transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) scale(.2);opacity:0}}
.shx-ed{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}.shx-ed .l{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.shx-ed canvas{width:54px;height:54px;flex:none}.shx-ed .nmw{flex:1;min-width:0}
.shx-ed label{display:flex;flex-direction:column;gap:3px;font-size:10px;color:rgba(255,255,255,.55);flex:1;min-width:80px}
.shx-ed input,.shx-ed select,.shx-ed textarea{width:100%;box-sizing:border-box;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;padding:0 8px;font:600 13px var(--font)}.shx-ed textarea{height:56px;padding:6px 8px;resize:vertical}
.shx-ed button{height:34px;min-width:34px;padding:0 8px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font-size:12px}.shx-ed button.on{background:#ffcf4a;color:#1a1000}
.shx-go{height:48px;border-radius:24px;border:0;font:900 14px var(--disp);color:#1a1000;background:linear-gradient(135deg,#ffe36a,#ffb347)}
.sh-th{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.sh-th>div{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:18px;background:rgba(255,255,255,.05);border:1.5px solid rgba(255,255,255,.12)}.sh-th>div.on{border-color:#5dffc0;box-shadow:0 0 16px -6px #5dffc0}.sh-th canvas{width:100%;height:auto;border-radius:12px;display:block}.sh-th b{font-size:13px}.sh-th button{height:34px;border-radius:17px;border:0;font:800 10px var(--disp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;color:#fff;background:linear-gradient(135deg,#5b8cff,#b46bff)}.sh-th>div.on button{background:rgba(93,255,192,.15);color:#5dffc0}
/* ===== verre façon iOS (déc. 2026) =====
   Optimisé : dans les listes qui défilent, le verre est « simulé » (dégradés + reflets, aucun flou à recalculer à chaque image) ;
   le vrai flou (backdrop-filter) n'est utilisé que sur ce qui est fixe à l'écran (barre d'achat, boutons des fenêtres). */
.sh-buy,.sh-ghost,.shx-ghost,.sh-plus,.sh-o .eur,.shx-go,.sh-adm button,.sh-th button{position:relative;isolation:isolate;overflow:hidden;-webkit-tap-highlight-color:transparent;transition:transform .14s cubic-bezier(.3,1.4,.5,1),opacity .14s}
.sh-buy:active,.sh-ghost:active,.shx-ghost:active,.sh-plus:active,.sh-o .eur:active,.shx-go:active,.sh-adm button:active,.sh-th button:active{transform:scale(.95);opacity:.88}
.sh-buy::before,.sh-ghost::before,.shx-ghost::before,.sh-plus::before,.sh-o .eur::before,.shx-go::before,.sh-adm button::before,.sh-th button::before{content:'';position:absolute;left:7%;right:7%;top:1px;height:46%;border-radius:999px 999px 50% 50%/999px 999px 30% 30%;background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,0));pointer-events:none;z-index:-1}
.sh-buy{color:#fff;text-shadow:0 1px 2px rgba(0,50,10,.5);border:1px solid rgba(225,255,205,.78);background:linear-gradient(180deg,rgba(200,255,140,.66) 0%,rgba(96,232,96,.46) 50%,rgba(36,176,70,.58) 100%);box-shadow:inset 0 1px 1px rgba(255,255,255,.9),inset 0 -10px 18px -8px rgba(8,80,20,.6),0 10px 26px -10px rgba(110,255,60,.85)}
.sh-buy .zn-n{color:#fff}
.sh-buy.own,.sh-buy.poor,.sh-ghost,.shx-ghost{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.36);background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.07) 55%,rgba(255,255,255,.12));box-shadow:inset 0 1px 1px rgba(255,255,255,.55),inset 0 -8px 16px -10px rgba(0,0,0,.45),0 8px 22px -12px rgba(0,0,0,.7)}
.sh-buy.poor{border-style:solid;border-color:rgba(160,255,110,.5)}
.sh-buy.eq{color:#fff;text-shadow:0 1px 2px rgba(0,40,60,.5);border:1px solid rgba(200,250,255,.75);background:linear-gradient(180deg,rgba(140,240,255,.6),rgba(60,170,255,.45) 55%,rgba(40,120,230,.55));box-shadow:inset 0 1px 1px rgba(255,255,255,.85),inset 0 -10px 18px -8px rgba(0,40,110,.55),0 10px 26px -10px rgba(60,190,255,.8)}
.sh-plus{display:grid;place-items:center;color:#fff;text-shadow:0 1px 2px rgba(0,50,10,.5);border:1px solid rgba(225,255,205,.8);border-radius:50%;background:linear-gradient(180deg,rgba(200,255,140,.7),rgba(40,180,70,.55));box-shadow:inset 0 1px 1px rgba(255,255,255,.9),0 6px 16px -6px rgba(110,255,60,.9)}
.sh-o .eur{color:#fff;text-shadow:0 1px 2px rgba(0,50,10,.5);opacity:1;border:1px solid rgba(225,255,205,.7);background:linear-gradient(180deg,rgba(190,255,130,.55),rgba(40,180,70,.45));box-shadow:inset 0 1px 1px rgba(255,255,255,.85),inset 0 -8px 14px -8px rgba(8,80,20,.6),0 8px 20px -10px rgba(110,255,60,.7)}
.sh-o.big .eur,.shx-go{color:#3a2400;text-shadow:0 1px 0 rgba(255,255,255,.4);border:1px solid rgba(255,240,200,.85);background:linear-gradient(180deg,rgba(255,236,150,.85),rgba(255,190,80,.7) 55%,rgba(240,150,40,.75));box-shadow:inset 0 1px 1px #fff,inset 0 -10px 16px -8px rgba(140,70,0,.5),0 10px 24px -10px rgba(255,190,60,.85)}
.sh-adm button{color:#ffe08a;border:1px solid rgba(255,220,130,.5);background:linear-gradient(180deg,rgba(255,220,120,.22),rgba(255,200,80,.06));box-shadow:inset 0 1px 1px rgba(255,255,255,.35)}
.sh-th button{border:1px solid rgba(220,200,255,.6);background:linear-gradient(180deg,rgba(170,150,255,.6),rgba(120,90,240,.45));box-shadow:inset 0 1px 1px rgba(255,255,255,.75),0 8px 18px -10px rgba(140,110,255,.8)}
.sh-chips button{border:1px solid rgba(255,255,255,.26);background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.05));box-shadow:inset 0 1px 1px rgba(255,255,255,.35);color:rgba(255,255,255,.85)}
.sh-chips button.on{background:linear-gradient(180deg,#fff,rgba(235,240,255,.92));color:#0a0a18;border-color:#fff;box-shadow:0 4px 14px -6px rgba(255,255,255,.6)}
.shx-tabs{padding:3px;border-radius:12px;background:rgba(118,118,128,.24);border:0}.shx-tabs button{border-radius:9px;color:rgba(255,255,255,.8)}.shx-tabs button.on{background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(230,235,245,.9));color:#0a0a18;box-shadow:0 3px 8px rgba(0,0,0,.3),0 0 0 .5px rgba(0,0,0,.04)}
.shx-top button{border-radius:50%;border:1px solid rgba(255,255,255,.3);background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.06));box-shadow:inset 0 1px 1px rgba(255,255,255,.5);-webkit-backdrop-filter:blur(16px) saturate(180%);backdrop-filter:blur(16px) saturate(180%)}
.shx-cta{background:rgba(8,8,18,.42);-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);border-top:.5px solid rgba(255,255,255,.14)}
.shx-win .sh-buy,.shx-win .shx-ghost,.shx-cta .sh-buy{-webkit-backdrop-filter:blur(14px) saturate(170%);backdrop-filter:blur(14px) saturate(170%)}
.sh-c .pr{background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 1px rgba(255,255,255,.3)}
/* ===== révélation après achat ===== */
.shx-win{gap:4px;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px calc(env(safe-area-inset-bottom,0px) + 18px);overflow:hidden;background:radial-gradient(75% 55% at 50% 40%,color-mix(in srgb,var(--a) 55%,#05050f),#020205 82%);animation:shx-in .35s ease-out}
.shx-win .kick{font:900 11px var(--disp);letter-spacing:.32em;color:rgba(255,255,255,.8);animation:wn-up .6s .15s both}
.shx-win .stage{position:relative;width:min(100vw,62vh);aspect-ratio:1;display:grid;place-items:center;animation:wn-pop 1.1s cubic-bezier(.2,1.25,.3,1) both}
.shx-win .stage canvas{position:relative;width:100%;height:100%}
.shx-win .rays{position:absolute;inset:-18%;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--a) 34%,transparent) 0 5deg,transparent 5deg 16deg);-webkit-mask:radial-gradient(closest-side,#000 25%,transparent 100%);mask:radial-gradient(closest-side,#000 25%,transparent 100%);animation:sh-rot 26s linear infinite}
.shx-win .halo{position:absolute;inset:10%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--a) 55%,transparent),transparent);animation:wn-br 3.2s ease-in-out infinite}
.shx-win .big{font:900 34px/1.05 var(--disp);text-align:center;text-shadow:0 2px 20px color-mix(in srgb,var(--a) 70%,transparent);animation:wn-up .6s .35s both}
.shx-win .rr{font:800 12px var(--disp);letter-spacing:.2em;color:var(--c);animation:wn-up .6s .45s both}
.shx-win .sb{font-size:12.5px;color:rgba(255,255,255,.72);margin:2px 0 14px;animation:wn-up .6s .5s both}
.shx-win .shx-row{animation:wn-up .6s .7s both}
.shx-win i.p{top:40%;background:radial-gradient(#fff,var(--a) 55%,transparent 70%)}
@keyframes wn-pop{from{transform:scale(.3);opacity:0}}
@keyframes wn-up{from{transform:translateY(16px);opacity:0}}
@keyframes wn-br{50%{opacity:.5}}
/* packs d'astres (collections) : une carte large, une mosaïque des astres, un prix d'ensemble */
.sh-pk{position:relative;display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:26px;overflow:hidden;color:#fff;text-align:left;border:1.5px solid color-mix(in srgb,var(--a) 70%,#fff);background:radial-gradient(90% 80% at 85% 10%,color-mix(in srgb,var(--a) 55%,transparent),transparent 70%),linear-gradient(150deg,#1a0618,#3a0a2a 55%,#12040f);box-shadow:0 14px 34px -16px var(--a),inset 0 1px 0 rgba(255,255,255,.25)}
.sh-pk .k{font:900 10.5px var(--disp);letter-spacing:.22em;color:color-mix(in srgb,var(--a) 50%,#fff)}
.sh-pk .n{font:900 24px/1.05 var(--disp)}.sh-pk .s{font-size:12.5px;line-height:1.35;color:rgba(255,255,255,.78)}
.sh-pk .mo{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin:6px -4px 2px}.sh-pk .mo canvas{width:100%;aspect-ratio:1}.sh-pk .mo canvas.ok{opacity:.35}
.sh-pk .ft{display:flex;align-items:center;gap:8px;white-space:nowrap}.sh-pk .ft s{font:700 11px var(--disp);opacity:.55}.sh-pk .ft .off{padding:4px 7px;border-radius:10px;background:#ff3d6e;font:900 11px var(--disp)}
.sh-pk .ft .go{margin-left:auto;padding:10px 14px;border-radius:20px;font:900 12px var(--disp);white-space:nowrap;border:1px solid rgba(255,255,255,.5);background:linear-gradient(180deg,rgba(255,255,255,.32),rgba(255,255,255,.08));box-shadow:inset 0 1px 1px rgba(255,255,255,.7)}
.sh-pkg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sh-pkg button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px 10px;border-radius:18px;color:#fff;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:radial-gradient(80% 70% at 50% 30%,color-mix(in srgb,var(--a) 30%,transparent),rgba(255,255,255,.03))}
.sh-pkg canvas{width:76px;height:76px}.sh-pkg b{font:800 11px var(--disp);text-align:center}.sh-pkg small{font-size:10px;color:rgba(255,255,255,.6)}.sh-pkg em{font:800 10px var(--disp);font-style:normal;color:#7dff9a}
.shx-win.pk .gr{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;width:min(92vw,400px,52vh);margin:10px 0 16px}
.shx-win.pk .gr canvas{width:100%;height:auto;aspect-ratio:1;animation:wn-pop .7s cubic-bezier(.2,1.3,.3,1) both}
.shx-win.pk .big{margin-top:4px}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const st = make('style'); st.textContent = CSS; document.head.append(st); };

// ---------- rendus ----------
const thumbs = new Map(), tints = new Map();
export function thumb(cv, def, px) { // image fixe, dessinée une fois (petits paquets pour ne pas bloquer l'écran)
  const dpr = Math.min(2, window.devicePixelRatio || 1), s = Math.round(px * dpr), k = JSON.stringify(def).length + ':' + def.name + ':' + s; cv.width = cv.height = s;
  const put = (src) => cv.getContext('2d').drawImage(src, 0, 0);
  if (thumbs.has(k)) return put(thumbs.get(k));
  const d = C.norm(def), q = d.layers.some((l) => l.kind === 'grid') ? 'game' : 'lo';
  const job = () => { if (thumbs.has(k)) return put(thumbs.get(k)); const c = document.createElement('canvas'); c.width = c.height = s; try { C.draw(c.getContext('2d'), d, s / 2, s / 2, s / 2 / (C.extent(d) + 0.08), 1.2, { max: Math.min(220, s), q }); } catch (e) { /* ignore */ } thumbs.set(k, c); put(c); };
  // la carte de surface (bruit, ≈ 0,1 à 0,3 s) est calculée dans un fil à part : l'écran ne gèle pas à l'ouverture du Pass ou de la Boutique
  C.baked(d.layers, q === 'lo' ? 128 : 256, () => { queue.push(job); if (!qt) qt = setTimeout(run, 0); });
}
const queue = []; let qt = 0;
function run() { qt = 0; const t0 = performance.now(); while (queue.length && performance.now() - t0 < 12) queue.shift()(); if (queue.length) qt = setTimeout(run, 16); }
export function tint(def) { // couleur dominante de l'astre (moyenne des pixels vifs d'un petit rendu) : la carte prend sa couleur
  const k = JSON.stringify(def); if (tints.has(k)) return tints.get(k);
  let out = '#5a6aa8';
  try {
    const c = document.createElement('canvas'); c.width = c.height = 28; const x = c.getContext('2d'), d = C.norm(def); C.draw(x, d, 14, 14, 14 / (C.extent(d) + 0.08), 1.2, { max: 28, q: 'lo' });
    const p = x.getImageData(0, 0, 28, 28).data; let r = 0, g = 0, b = 0, w = 0;
    for (let i = 0; i < p.length; i += 4) { const R = p[i], G = p[i + 1], B = p[i + 2], A = p[i + 3] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), s = mx ? (mx - mn) / mx : 0, q = A * (0.15 + s * s) * (mx / 255); r += R * q; g += G * q; b += B * q; w += q; }
    if (w > 0) { let R = r / w, G = g / w, B = b / w; const mx = Math.max(R, G, B, 1), k2 = Math.min(2.2, 235 / mx); R *= k2; G *= k2; B *= k2; out = `rgb(${R | 0},${G | 0},${B | 0})`; }
  } catch (e) { /* ignore */ }
  tints.set(k, out); return out;
}
export function live(cv, def, opts = {}) { // aperçu animé : 30 images/s au plus, seulement s'il est visible
  const d = C.norm(def); let raf = 0, vis = true, last = 0, dead = false; const t0 = performance.now();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis && !raf && !dead) raf = requestAnimationFrame(step); }) : null; if (io) io.observe(cv);
  function step(now) {
    raf = 0; if (dead || !cv.isConnected) return stop(); if (!vis || document.hidden || (opts.on && !opts.on())) { setTimeout(() => { if (!raf && !dead) raf = requestAnimationFrame(step); }, 300); return; }
    raf = requestAnimationFrame(step); if (now - last < 33) return; last = now;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); C.draw(x, d, w / 2, h / 2, Math.min(w, h) / 2 / (C.extent(d) + 0.08), (now - t0) / 1000, { max: opts.max || 300, q: 'game' });
  }
  function stop() { dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; if (io) io.disconnect(); }
  raf = requestAnimationFrame(step); return stop;
}
// Aperçu dans la cuve : le vrai moteur (bac à sable) ; deux astres du rang inférieur fusionnent et donnent l'astre de la boutique.
// cartes rares : la classe .vis (reflet animé) n'est posée que tant que la carte est à l'écran
let seenIO = null; const seen = (el) => { if (!('IntersectionObserver' in window)) { el.classList.add('vis'); return; } if (!seenIO) seenIO = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('vis', e.isIntersecting); }, { rootMargin: '40px' }); seenIO.observe(el); };
const CSTEP = 1 / 120;
// Mise en scène vérifiée d'avance : la cuve est calculée pas à pas (moteur déterministe) et on ne garde qu'une graine
// où les deux lâchers fusionnent vraiment ; le 2e astre tombe pile sur le 1er. Le direct rejoue exactement ces pas.
function cuvePile(T, sd) {
  const g = F.newGame(1234, {}); g.sandbox = true; if (sd < 0) return g; // graine -1 : cuve vide (secours)
  const r = F.mulberry32(T * 977 + 5 + sd * 7919), pool = []; for (let t = 0; t <= Math.min(F.MAX_TIER - 1, T + 2); t++) if (t !== T && t !== T - 1) pool.push(t, t);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let area = 0; for (const t of pool) { const rad = F.TIERS[t].r; if (area + Math.PI * rad * rad > 34) continue; g.cur = { k: 'c', tier: t }; F.drop(g, 0.5 + r() * 9); for (let k = 0; k < 42; k++) F.tick(g, CSTEP * 1.0001); area += Math.PI * rad * rad; }
  for (let k = 0; k < 240; k++) F.tick(g, CSTEP * 1.0001); g.bodies = g.bodies.filter((b) => !b.dead && !(b.k === 'c' && (b.tier === T || b.tier === T - 1))); for (let k = 0; k < 120; k++) F.tick(g, CSTEP * 1.0001); g.ev.length = 0; g.cool = 0;
  return g;
}
export function cuveScene(T, sd) {
  const g = cuvePile(T, sd), sn = new Set(); for (const b of g.bodies) if (b.k === 'c' && b.tier === T) sn.add(b.id);
  const plan = T >= 1 ? [{ at: g.n + 72, t: T - 1, x: 4.3 }, { at: g.n + 174, t: T - 1, x: 'on' }] : [{ at: g.n + 72, t: 0, x: 5 }];
  return { G: g, plan, first: null, seen: sn };
}
export function cuveStep(T, s) {
  const g = s.G, p = s.plan[0];
  if (p && g.n >= p.at && g.cool <= 0) { s.plan.shift(); g.cur = { k: 'c', tier: p.t }; const x = p.x === 'on' ? (s.first && !s.first.dead ? s.first.x : 5) : p.x; if (F.drop(g, x) && !s.first) s.first = g.bodies[g.bodies.length - 1]; }
  F.tick(g, CSTEP * 1.0001);
  for (const b of g.bodies) if (!b.dead && b.k === 'c' && b.tier === T && !s.seen.has(b.id)) return b;
  return null;
}
const SEEDS = new Map();
export function cuveSeed(T) { // 1re graine où la fusion a bien lieu (sinon cuve vide : -1), calculée une fois par rang
  if (SEEDS.has(T)) return SEEDS.get(T); const sd = findSeed(T); SEEDS.set(T, sd); return sd;
}
function findSeed(T) {
  for (let sd = 0; sd < 10; sd++) { const s = cuveScene(T, sd); for (let i = 0; i < 120 * 3; i++) if (cuveStep(T, s)) return sd; } // fusion visible dans les 1,5 s après le 2e lâcher
  return -1;
}

export function cuve(cv, def, paint) {
  const d = C.norm(def), T = Math.max(0, Math.min(F.MAX_TIER, d.tier | 0)); let G = null, raf = 0, dead = false, last = 0, flash = [], seen = new Set(), end = 0; const t0 = performance.now();
  const spr = new Map();
  const sprite = (t, r) => { const k = t + ':' + Math.round(r); let c = spr.get(k); if (!c) { c = document.createElement('canvas'); try { paint(c, t + ':0', Math.max(8, Math.round(r / 0.36)), false, true); } catch (e) { /* ignore */ } spr.set(k, c); } return c; };
  let S = null, acc = 0, seed = -2; const STEP = CSTEP;
  function reset() {
    if (seed === -2) seed = cuveSeed(T);
    S = cuveScene(T, seed); G = S.G; seen = S.seen; flash = []; end = 0; acc = 0;
  }
  reset();
  function step(now) {
    raf = 0; if (dead || !cv.isConnected) return stop(); raf = requestAnimationFrame(step); if (now - last < 30) return; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    if (document.hidden) return;
    acc += dt; while (acc >= STEP) { acc -= STEP; cuveStep(T, S); } G.ev.length = 0;
    for (const b of G.bodies) if (b.k === 'c' && b.tier === T && !seen.has(b.id)) { seen.add(b.id); flash.push({ x: b.x, y: b.y, r: b.r, t: 0 }); if (!end) end = 4.2; }
    if (!S.plan.length && !end) end = 6; if (end) { end -= dt; if (end <= 0) reset(); }
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    const pad = 8, u = (w - pad * 2) / F.W, y0 = G.ht - (h - pad) / u, X = (v) => pad + v * u, Y = (v) => (v - y0) * u;
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d1230'); bg.addColorStop(1, '#05060f'); x.fillStyle = bg; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 22); x.fill();
    x.strokeStyle = 'rgba(160,200,255,.28)'; x.lineWidth = 2; x.stroke();
    const tm = (now - t0) / 1000;
    for (const b of G.bodies) {
      if (b.dead) continue; const px = X(b.x), py = Y(b.y), r = b.r * u; if (py + r < 0) continue;
      if (b.k === 'c' && b.tier === T) { C.draw(x, d, px, py, r, tm, { max: 220, q: 'game' }); continue; }
      const s = sprite(b.tier, r), S = r / 0.36; x.save(); x.translate(px, py); x.rotate(b.ang || 0); x.drawImage(s, -S / 2, -S / 2, S, S); x.restore();
    }
    for (const f of flash) { f.t += dt; if (f.t > 0.9) continue; const k = f.t / 0.9; x.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.8})`; x.lineWidth = 3 * (1 - k) + 1; x.beginPath(); x.arc(X(f.x), Y(f.y), f.r * u * (1 + k * 1.6), 0, Math.PI * 2); x.stroke(); }
  }
  function stop() { dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; }
  raf = requestAnimationFrame(step); return stop;
}
function sheet(title) {
  css(); const m = make('div', 'shx'), top = make('div', 'shx-top'), x = make('button', '', '✕'), b = make('div', 'shx-body'); top.append(make('b', '', esc(title)), x); m.append(top, b); document.body.append(m);
  const offs = []; const close = () => { offs.forEach((f) => f()); m.remove(); }; x.addEventListener('click', close);
  return { el: m, body: b, close, onClose: (f) => offs.push(f) };
}
// Décors de la cuve : déplacés dans Réglages › Thème (app.js › openThemes).
export function themesSheet(api) {
  const m = sheet('Décor de la cuve'), th = make('div', 'sh-th');
  const draw = () => {
    th.textContent = '';
    for (const t of api.list()) { const c = make('div', t.on ? 'on' : ''); c.append(api.preview(t.th, 160, 84), make('b', '', esc(t.n))); const b = make('button', '', t.on ? 'Équipé' : t.own ? 'Équiper' : `Acheter · ${fmt(t.cost)} Voidium`); b.addEventListener('click', () => { if (t.on) return; api.sfx && api.sfx(); const r = api.use(t.id); api.toast(r === 'ok' ? (t.own ? 'Décor équipé' : 'Décor acheté et équipé') : r === 'poor' ? 'Pas assez de Voidium' : ''); draw(); api.after && api.after(); }); c.append(b); th.append(c); }
  };
  m.body.append(make('p', 'sh-p', `L'ambiance de ta cuve en partie. Tu as ${fmt(api.dust())} Voidium.`), th); draw(); return m;
}
const tierLabel = (api, t) => (api.tierName ? api.tierName(t) : 'Rang ' + (t + 1));

export function mount(page, api) {
  css();
  const ZN = api.zn, root = make('div', 'sh'), body = make('div', 'sh-body'); root.append(body); page.append(root);
  let items = ZN.cached(), conf = { ...DEF_CONF, ...ZN.cachedConf() }, packsBox = null, stops = [], loaded = false, filter = 'all', tick = 0, offersBox = null;
  const visible = () => !page.classList.contains('hm-off');
  const rar = (d) => RAR[Math.max(0, Math.min(4, d.rar | 0))];
  const offers = () => (Array.isArray(conf.offers) && conf.offers.length ? conf.offers : ZN.OFFERS).map((o) => ({ ...o, eur: Math.min(ZN.MAX_EUR, +o.eur || 0.99) }));
  const starter = () => (conf.starter === false ? null : { ...ZN.STARTER, ...(conf.starter || {}) });
  const off = (it) => (it.was > it.price ? Math.round((1 - it.price / it.was) * 100) : 0);
  // packs d'astres (conf.bundles) : un prix d'ensemble ; si tu as déjà certains astres, tu ne paies que la part des autres
  const bundles = () => (Array.isArray(conf.bundles) ? conf.bundles : []).filter((b) => b && b.on !== false && Array.isArray(b.ids)).map((b) => ({ ...b, list: b.ids.map((id) => items.find((x) => x.id === id)).filter(Boolean) })).filter((b) => b.list.length >= 2);
  const bPrice = (b) => { const tot = b.list.reduce((a, x) => a + x.price, 0), miss = b.list.filter((x) => !ZN.owns(x.id)); const mp = miss.reduce((a, x) => a + x.price, 0); return { tot, mp, n: miss.length, miss, price: miss.length ? Math.max(1, Math.min(mp, Math.round(((+b.price || tot) * mp) / tot / 10) * 10)) : 0 }; };
  const bTint = (b) => tint(b.list[b.list.length - 1].def);

  function state(it) { return ZN.owns(it.id) ? (ZN.equippedOn(ZN.tierOf(it.id)) === it.id ? 'eq' : 'own') : 'buy'; }
  function buyBtn(it, after) {
    const s = state(it), poor = s === 'buy' && ZN.balance() < it.price, b = make('button', 'sh-buy' + (s === 'own' ? ' own' : s === 'eq' ? ' eq' : poor ? ' poor' : ''));
    if (s === 'buy') { b.append(document.createTextNode(poor ? 'Obtenir' : 'Acheter')); if (it.was > it.price) b.append(make('s', '', fmt(it.was))); b.append(ZN.amount(it.price, 18)); } else b.textContent = s === 'eq' ? 'Équipé · retirer' : 'Équiper';
    b.addEventListener('click', (e) => { e.stopPropagation(); act(it, after); }); return b;
  }
  function act(it, after) {
    const s = state(it);
    if (s === 'buy') return confirmBuy(it, after);
    if (s === 'own') { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); api.toast(`« ${it.def.name} » remplace ${tierLabel(api, it.def.tier)} en partie`); api.vib && api.vib(12); }
    else { ZN.equip(it.id, false); api.skins(); api.toast('Apparence d\'origine rétablie'); }
    render(); if (after) after();
  }
  function confirmBuy(it, after) {
    if (ZN.balance() < it.price) return poor(it.def.name, it.price);
    const m = sheet('Confirmer l\'achat'), pv = make('div', 'shx-pv'), cv = make('canvas'); pv.style.setProperty('--a', tint(it.def)); pv.append(cv); m.body.append(pv, make('div', 'shx-nm', esc(it.def.name)));
    m.onClose(live(cv, it.def));
    m.body.append(make('p', 'sh-p', `Remplace ${esc(tierLabel(api, it.def.tier))} dans tes parties. Après l'achat, il te restera ${fmt(ZN.balance() - it.price)} ZN.`));
    const row = make('div', 'shx-row'), no = make('button', 'shx-ghost', 'Annuler'), ok = make('button', 'sh-buy'); ok.dataset.tuto = 'pay'; ok.append(document.createTextNode('Payer '), ZN.amount(it.price, 18));
    no.addEventListener('click', () => m.close()); ok.addEventListener('click', () => { const r = ZN.buy(it); m.close(); if (r === 'ok') { win(it); render(); if (after) after(); } else api.toast(r === 'poor' ? 'Pas assez de ZN' : 'Déjà à toi'); });
    row.append(no, ok); m.body.append(row);
  }
  function win(it) { // révélation : l'astre prend tout l'écran, pour qu'on voie vraiment sa qualité
    api.vib && api.vib([20, 50, 30, 60, 40]); api.sfx && api.sfx('rare');
    const [rn, rc] = rar(it.def), w = make('div', 'shx-win'), cv = make('canvas'), st = make('div', 'stage'); w.style.setProperty('--a', tint(it.def)); w.style.setProperty('--c', rc);
    st.append(make('i', 'rays'), make('i', 'halo'), cv); w.append(make('div', 'kick', 'NOUVEL ASTRE ACQUIS'), st);
    const nm = make('div', 'big', esc(it.def.name)), rr = make('div', 'rr', rn.toUpperCase()), sb = make('div', 'sb', `Remplace ${esc(tierLabel(api, it.def.tier))} dans tes parties`); w.append(nm, rr, sb);
    for (let i = 0; i < 36; i++) { const p = make('i', 'p'), a = Math.random() * Math.PI * 2, r = 140 + Math.random() * 200; p.style.setProperty('--x', Math.cos(a) * r + 'px'); p.style.setProperty('--y', Math.sin(a) * r + 'px'); p.style.animationDelay = (0.15 + Math.random() * 0.3) + 's'; w.append(p); }
    const row = make('div', 'shx-row'); row.style.width = 'min(90vw,380px)'; const later = make('button', 'shx-ghost', 'Plus tard'), eq = make('button', 'sh-buy', 'Équiper maintenant'); eq.dataset.tuto = 'equip';
    const stop = live(cv, it.def, { max: 420 }); const close = () => { stop(); w.remove(); };
    later.addEventListener('click', close); eq.addEventListener('click', () => { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); close(); render(); api.toast('Équipé !'); }); row.append(later, eq); w.append(row); document.body.append(w);
  }
  function detail(it, tab = 'astre') {
    const m = sheet(it.def.tag || 'Astre ZN'), [rn, rc] = rar(it.def), a = tint(it.def);
    const tabs = make('div', 'shx-tabs'), pv = make('div', 'shx-pv'); pv.style.setProperty('--a', a); let stop = null;
    const show = (k) => { if (stop) stop(); pv.textContent = ''; const cv = make('canvas'); pv.append(cv); pv.classList.toggle('cuve', k === 'cuve'); stop = k === 'cuve' && api.paint ? cuve(cv, it.def, api.paint) : live(cv, it.def, { max: 360 }); [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k)); };
    for (const [k, n] of [['astre', 'L\'astre'], ['cuve', 'Dans la cuve']]) { const b = make('button', '', n); b.dataset.k = k; b.addEventListener('click', () => { api.sfx && api.sfx(); show(k); }); tabs.append(b); }
    m.onClose(() => stop && stop());
    m.body.append(tabs, pv, make('div', 'shx-nm', esc(it.def.name))); const rr = make('div', 'shx-rr', rn.toUpperCase()); rr.style.setProperty('--c', rc); m.body.append(rr); show(tab);
    if (it.def.desc) m.body.append(make('p', 'sh-p', esc(it.def.desc)));
    const f = make('div', 'shx-f'); f.innerHTML = `<div>Remplace<b>${esc(tierLabel(api, it.def.tier))}</b></div><div>Rang<b>${(it.def.tier | 0) + 1}</b></div><div>${C.animated(C.norm(it.def)) ? 'Animé' : 'Fixe'}<b>${C.animated(C.norm(it.def)) ? 'oui' : '—'}</b></div>`; m.body.append(f);
    m.body.append(make('p', 'sh-p', 'Purement visuel : l\'astre garde la taille, le poids et les points de son rang. Tu peux le retirer à tout moment (ici ou dans le Codex).'));
    if (ZN.owns(it.id) && api.sandbox) { const t = make('button', 'shx-ghost', 'Essayer dans le bac à sable'); t.addEventListener('click', () => { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); m.close(); api.sandbox(); }); m.body.append(t); }
    const cta = make('div', 'shx-cta'); cta.dataset.tuto = 'cta'; const draw = () => { cta.textContent = ''; if (off(it) && state(it) === 'buy') cta.append(make('p', 'sh-p', `<b style="color:#ff6f8f">−${off(it)} %</b> · au lieu de ${fmt(it.was)} ZN`)); cta.append(buyBtn(it, draw)); }; draw(); m.el.append(cta);
  }
  function poor(name, price) {
    const m = sheet('Il te manque des ZN'); m.body.append(make('div', 'shx-nm', fmt(price - ZN.balance()) + ' ZN'), make('p', 'sh-p', `« ${esc(name)} » coûte ${fmt(price)} ZN, tu en as ${fmt(ZN.balance())}. Les ZN sont rares : ils se gagneront en jeu (bientôt) ou se rechargeront ici.`));
    const g = make('button', 'sh-buy', 'Voir les recharges'); g.addEventListener('click', () => { m.close(); offersBox && offersBox.scrollIntoView({ behavior: 'smooth' }); }); m.body.append(g);
  }
  function packCard(b) {
    const P = bPrice(b), c = make('button', 'sh-pk'); c.style.setProperty('--a', bTint(b)); c.dataset.pack = b.id;
    c.append(make('span', 'k', `PACK · ${b.list.length} ASTRES${P.n && P.n < b.list.length ? ` · ${P.n} À DÉBLOQUER` : ''}`), make('b', 'n', esc(b.n || 'Pack')));
    if (b.sub) c.append(make('span', 's', esc(b.sub)));
    const mo = make('div', 'mo'); for (const it of b.list) { const cv = make('canvas', ZN.owns(it.id) ? 'ok' : ''); thumb(cv, it.def, 56); mo.append(cv); } c.append(mo);
    const ft = make('div', 'ft');
    if (P.n) { if (P.mp > P.price) ft.append(make('s', '', fmt(P.mp) + ' ZN')); ft.append(ZN.amount(P.price, 18)); if (P.mp > P.price) ft.append(make('span', 'off', '−' + Math.round((1 - P.price / P.mp) * 100) + ' %')); } else ft.append(make('span', '', 'Pack complet')); c.append(ft);
    c.addEventListener('click', () => { api.sfx && api.sfx(); packSheet(b); }); return c;
  }
  function equipAll(list) { for (const it of list) if (ZN.owns(it.id)) { ZN.equip(it.id, true); api.equipped(ZN.tierOf(it.id)); } render(); api.toast(`${list.length} astres équipés`); api.vib && api.vib(15); }
  function packSheet(b) {
    const m = sheet('Pack d\'astres'), a = bTint(b), top = b.list[b.list.length - 1], pv = make('div', 'shx-pv'), cv = make('canvas'); pv.style.setProperty('--a', a); pv.append(cv); m.onClose(live(cv, top.def, { max: 360 }));
    m.body.append(pv, make('div', 'shx-nm', esc(b.n || 'Pack'))); if (b.sub) m.body.append(make('p', 'sh-p', esc(b.sub)));
    const g = make('div', 'sh-pkg'); const stops2 = [];
    for (const it of b.list) { const [, rc] = rar(it.def), t = make('button'), c2 = make('canvas'); t.style.setProperty('--c', rc); t.style.setProperty('--a', tint(it.def)); thumb(c2, it.def, 76); t.append(c2, make('b', '', esc(it.def.name)), make('small', '', esc(tierLabel(api, it.def.tier)))); if (ZN.owns(it.id)) t.append(make('em', '', 'À TOI')); t.addEventListener('click', () => { api.sfx && api.sfx(); detail(it); }); g.append(t); }
    m.onClose(() => stops2.forEach((f) => f()));
    m.body.append(make('p', 'sh-p', 'Touche un astre pour le voir en grand et dans la cuve. Purement visuel : tailles, poids et points ne changent pas.'), g);
    const cta = make('div', 'shx-cta'), draw = () => {
      cta.textContent = ''; const P = bPrice(b);
      if (P.n) { if (P.mp > P.price) cta.append(make('p', 'sh-p', `<b style="color:#ff6f8f">−${Math.round((1 - P.price / P.mp) * 100)} %</b> · ${P.n} astre${P.n > 1 ? 's' : ''} au lieu de ${fmt(P.mp)} ZN`)); const bb = make('button', 'sh-buy' + (ZN.balance() < P.price ? ' poor' : '')); bb.append(document.createTextNode(ZN.balance() < P.price ? 'Obtenir le pack ' : 'Acheter le pack '), ZN.amount(P.price, 18)); bb.addEventListener('click', () => buyPack(b, () => { m.close(); })); cta.append(bb); }
      else { const bb = make('button', 'sh-buy', 'Tout équiper'); bb.addEventListener('click', () => { equipAll(b.list); m.close(); }); cta.append(bb); }
    }; draw(); m.el.append(cta);
  }
  function buyPack(b, after) {
    const P = bPrice(b); if (!P.n) return; if (ZN.balance() < P.price) return poor(b.n, P.price);
    const m = sheet('Confirmer l\'achat'), mo = make('div', 'sh-pkg'); for (const it of P.miss) { const t = make('button'), c2 = make('canvas'); t.style.setProperty('--c', rar(it.def)[1]); t.style.setProperty('--a', tint(it.def)); thumb(c2, it.def, 76); t.append(c2, make('b', '', esc(it.def.name))); mo.append(t); }
    m.body.append(make('div', 'shx-nm', esc(b.n)), make('p', 'sh-p', `${P.n} astre${P.n > 1 ? 's' : ''} pour ${fmt(P.price)} ZN. Après l'achat, il te restera ${fmt(ZN.balance() - P.price)} ZN.`), mo);
    const row = make('div', 'shx-row'), no = make('button', 'shx-ghost', 'Annuler'), ok = make('button', 'sh-buy'); ok.dataset.tuto = 'paypack'; ok.append(document.createTextNode('Payer '), ZN.amount(P.price, 18));
    no.addEventListener('click', () => m.close()); ok.addEventListener('click', () => { const r = ZN.buyMany(P.miss, P.price, b.n || 'Pack'); m.close(); if (r === 'ok') { if (after) after(); winPack(b, P.miss); render(); } else api.toast(r === 'poor' ? 'Pas assez de ZN' : 'Déjà à toi'); });
    row.append(no, ok); m.body.append(row);
  }
  function winPack(b, got) { // révélation du pack : les astres apparaissent l'un après l'autre
    api.vib && api.vib([20, 50, 30, 60, 40, 80, 60]); api.sfx && api.sfx('rare');
    const w = make('div', 'shx-win pk'), gr = make('div', 'gr'), a = bTint(b); w.style.setProperty('--a', a); w.style.setProperty('--c', '#fff');
    got.forEach((it, i) => { const cv = make('canvas'); cv.style.animationDelay = (0.3 + i * 0.12) + 's'; thumb(cv, it.def, 96); gr.append(cv); });
    w.append(make('div', 'kick', 'PACK ACQUIS'), make('div', 'big', esc(b.n || 'Pack')), make('div', 'sb', `${got.length} nouvel${got.length > 1 ? 's' : ''} astre${got.length > 1 ? 's' : ''} : ${got.length > 1 ? 'ils remplacent' : 'il remplace'} les astres de base dans tes parties`), gr);
    for (let i = 0; i < 36; i++) { const p = make('i', 'p'), an = Math.random() * Math.PI * 2, r = 140 + Math.random() * 200; p.style.setProperty('--x', Math.cos(an) * r + 'px'); p.style.setProperty('--y', Math.sin(an) * r + 'px'); p.style.animationDelay = (0.15 + Math.random() * 0.3) + 's'; w.append(p); }
    const row = make('div', 'shx-row'); row.style.width = 'min(90vw,380px)'; const later = make('button', 'shx-ghost', 'Plus tard'), eq = make('button', 'sh-buy', 'Tout équiper'); eq.dataset.tuto = 'equippack';
    later.addEventListener('click', () => w.remove()); eq.addEventListener('click', () => { w.remove(); equipAll(b.list); }); row.append(later, eq); w.append(row); document.body.append(w);
  }
  function soon(o) {
    const m = sheet('Bientôt disponible'); m.body.append(ZN.amount(o.zn, 40), make('div', 'shx-nm', esc(o.n)), make('p', 'sh-p', `Le paiement n'est pas encore ouvert : aucun débit n'a été effectué. Quand il le sera, cette offre (${ZN.eur(o.eur)}) créditera ${fmt(o.zn)} ZN sur ton compte.`));
    m.body.firstChild.style.alignSelf = 'center'; const k = make('button', 'shx-ghost', 'Compris'); k.onclick = m.close; m.body.append(k);
  }
  // ---------- carte d'un astre ----------
  function card(it, i) {
    const [rn, rc] = rar(it.def), c = make('button', 'sh-c r' + (it.def.rar | 0)); if ((it.def.rar | 0) >= 3) seen(c); const cv = make('canvas'); c.style.setProperty('--c', rc); c.style.setProperty('--a', tint(it.def)); c.style.setProperty('--d', (i % 4) * 1.3 + 's'); thumb(cv, it.def, 120);
    c.append(make('i', 'fl'), cv, make('b', '', esc(it.def.name)), make('span', 'rr', rn.toUpperCase()), make('small', '', 'Remplace ' + esc(tierLabel(api, it.def.tier))));
    const s = state(it), pr = make('div', 'pr' + (s === 'own' ? ' ok' : s === 'eq' ? ' eq' : ''));
    if (s === 'buy') { if (it.was > it.price) pr.append(make('s', '', fmt(it.was))); pr.append(ZN.amount(it.price, 16)); } else pr.textContent = s === 'eq' ? 'ÉQUIPÉ' : 'À TOI · ÉQUIPER';
    c.append(pr);
    if (s === 'buy') { if (it.tag) c.append(make('span', 'tg', esc(it.tag).toUpperCase())); if (off(it)) c.append(make('span', 'off', '−' + off(it) + ' %')); }
    c.dataset.id = it.id; c.addEventListener('click', () => { api.sfx && api.sfx(); detail(it); }); return c;
  }
  // sélection du jour : les mêmes pour tout le monde, renouvelée à minuit (heure locale)
  function daily() {
    const n = Math.max(0, Math.min(8, conf.dailyN | 0)); if (!n || items.length <= n) return [];
    const day = new Date(); const seed = day.getFullYear() * 400 + day.getMonth() * 32 + day.getDate(); const r = F.mulberry32(seed), L = items.slice();
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, n);
  }
  const left = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((m - n) / 1000)); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map((v) => String(v).padStart(2, '0')).join(':'); };

  // ---------- admin : modifier la boutique (astres, puis textes et offres) ----------
  function editor() {
    const m = sheet('Modifier la boutique'); let L = items.map((x) => ({ id: x.id, def: C.norm(JSON.parse(JSON.stringify(x.def))), price: x.price, was: x.was || 0, tag: x.tag || '', featured: !!x.featured }));
    const tabs = make('div', 'shx-tabs'), box = make('div'); box.style.cssText = 'display:flex;flex-direction:column;gap:10px'; let tab = 'items';
    for (const [k, n] of [['items', 'Astres'], ['conf', 'Textes et offres']]) { const b = make('button', k === tab ? 'on' : '', n); b.onclick = () => { tab = k; [...tabs.children].forEach((x) => x.classList.toggle('on', x === b)); draw(); }; tabs.append(b); }
    const inp = (lab, val, on, type = 'text', extra = {}) => { const l = make('label', '', esc(lab)), e = make(type === 'area' ? 'textarea' : 'input'); if (type !== 'area') e.type = type; Object.assign(e, extra); e.value = val ?? ''; e.addEventListener('input', () => on(e.value)); l.append(e); return l; };
    const sel = (lab, opts, val, on) => { const l = make('label', '', esc(lab)), e = make('select'); e.innerHTML = opts.map(([v, n]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join(''); e.addEventListener('change', () => on(e.value)); l.append(e); return l; };
    const cf = { ...DEF_CONF, ...conf, offers: offers().map((o) => ({ ...o })), starter: conf.starter === false ? false : { ...starter() }, bundles: (Array.isArray(conf.bundles) ? conf.bundles : []).map((b) => ({ ...b, ids: [...(b.ids || [])] })) };
    function drawItems() {
      L.forEach((it, i) => {
        const e = make('div', 'shx-ed'), l1 = make('div', 'l'), cv = make('canvas'); thumb(cv, it.def, 54);
        const up = make('button', '', '↑'), dn = make('button', '', '↓'), del = make('button', '', '🗑'), ft = make('button', it.featured ? 'on' : '', '★'); ft.title = 'À la une';
        up.onclick = () => { if (i) { L.splice(i - 1, 0, L.splice(i, 1)[0]); draw(); } }; dn.onclick = () => { if (i < L.length - 1) { L.splice(i + 1, 0, L.splice(i, 1)[0]); draw(); } }; del.onclick = () => { L.splice(i, 1); draw(); };
        ft.onclick = () => { const v = !it.featured; L.forEach((x) => (x.featured = false)); it.featured = v; draw(); };
        const nm = inp('Nom', it.def.name, (v) => { it.def.name = v.slice(0, 32); }); nm.classList.add('nmw'); l1.append(cv, nm, up, dn, ft, del);
        const l2 = make('div', 'l'); l2.append(inp('Prix (ZN)', it.price, (v) => { it.price = Math.max(1, Math.min(1000000, Math.round(+v) || 1)); }, 'number', { min: 1 }), inp('Prix barré (0 = aucun)', it.was || 0, (v) => { it.was = Math.max(0, Math.min(1000000, Math.round(+v) || 0)); }, 'number', { min: 0 }), inp('Étiquette', it.tag, (v) => { it.tag = v.slice(0, 24); }, 'text', { maxLength: 24, placeholder: 'Nouveau, Limité…' }));
        const l3 = make('div', 'l'); l3.append(sel('Remplace', Array.from({ length: F.MAX_TIER + 1 }, (_, t) => [t, `${t + 1}. ${tierLabel(api, t)}`]), it.def.tier | 0, (v) => { it.def.tier = +v; }), sel('Rareté', RAR.map(([n], r) => [r, n]), it.def.rar | 0, (v) => { it.def.rar = +v; }));
        e.append(l1, l2, l3, inp('Description', it.def.desc || '', (v) => { it.def.desc = v.slice(0, 200); }, 'area', { maxLength: 200, placeholder: 'Une phrase qui donne envie…' })); box.append(e);
      });
      if (!L.length) box.append(make('p', 'sh-p', 'Boutique vide.'));
      const add = make('button', 'shx-ghost', '+ Ajouter un astre de mon Atelier');
      add.addEventListener('click', () => {
        const A = api.atelier().filter((a) => !L.some((x) => x.id === a.id.toLowerCase().replace(/[^a-z0-9_-]/g, ''))); if (!A.length) return api.toast('Tous tes astres sont déjà en boutique (crée-en à l\'Atelier)');
        const p = sheet('Choisir un astre'); const g = make('div', 'sh-g'); p.body.append(g);
        for (const a of A) { const c = make('button', 'sh-c'), cv = make('canvas'); c.style.setProperty('--c', rar(a.def)[1]); c.style.setProperty('--a', tint(a.def)); thumb(cv, a.def, 120); c.append(cv, make('b', '', esc(a.def.name))); c.addEventListener('click', () => { L.push({ id: a.id.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'a' + Date.now(), def: C.norm(JSON.parse(JSON.stringify(a.def))), price: (a.def.rar | 0) >= 4 ? 1200 : (a.def.rar | 0) >= 3 ? 600 : 300, was: 0, tag: 'Nouveau', featured: false }); p.close(); draw(); }); g.append(c); }
      });
      const pub = make('button', 'shx-go', 'Publier les astres pour tous les joueurs');
      pub.addEventListener('click', async () => { pub.disabled = true; try { await api.call('admin_shop_set', { p_items: L.map((x) => ({ ...x, was: x.was > x.price ? x.was : null, enabled: true })) }); await reload(); api.toast('Boutique publiée'); m.close(); } catch (e) { api.toast('Échec : ' + e.message); pub.disabled = false; } });
      box.append(add, pub);
    }
    function drawConf() {
      const e = make('div', 'shx-ed'); e.append(make('b', '', 'Titres'));
      for (const [k, n] of [['hero', 'Vitrine'], ['daily', 'Sélection du jour'], ['cat', 'Catalogue'], ['packs', 'Packs'], ['topup', 'Recharges']]) e.append(inp(n, cf[k], (v) => { cf[k] = v.slice(0, 40); }));
      e.append(inp('Nombre d\'astres dans la sélection du jour (0 = aucune)', cf.dailyN, (v) => { cf.dailyN = Math.max(0, Math.min(8, Math.round(+v) || 0)); }, 'number', { min: 0, max: 8 }), inp('Message sous les recharges', cf.note, (v) => { cf.note = v.slice(0, 240); }, 'area')); box.append(e);
      const s = make('div', 'shx-ed'), son = make('button', cf.starter ? 'on' : '', cf.starter ? '✓ Offre de bienvenue affichée' : 'Offre de bienvenue masquée'); son.onclick = () => { cf.starter = cf.starter ? false : { ...ZN.STARTER }; draw(); }; s.append(son);
      if (cf.starter) { const r = make('div', 'l'); r.append(inp('Nom', cf.starter.n, (v) => { cf.starter.n = v.slice(0, 30); }), inp('ZN', cf.starter.zn, (v) => { cf.starter.zn = Math.max(1, Math.round(+v) || 1); }, 'number'), inp('Prix €', cf.starter.eur, (v) => { cf.starter.eur = Math.min(ZN.MAX_EUR, Math.max(0.49, +String(v).replace(',', '.') || 0.99)); }, 'number', { step: 0.01, max: ZN.MAX_EUR }), inp('Prix barré €', cf.starter.was, (v) => { cf.starter.was = Math.max(0, +String(v).replace(',', '.') || 0); }, 'number', { step: 0.01 })); s.append(r); }
      box.append(s);
      box.append(make('b', '', 'Packs d\'astres (un prix pour plusieurs astres ; un joueur qui en a déjà ne paie que le reste, au prorata)'));
      cf.bundles.forEach((b, i) => {
        const e3 = make('div', 'shx-ed'), r1 = make('div', 'l'), del = make('button', '', '🗑'), on = make('button', b.on !== false ? 'on' : '', b.on !== false ? '✓ Affiché' : 'Masqué'); del.onclick = () => { cf.bundles.splice(i, 1); draw(); }; on.onclick = () => { b.on = b.on === false; draw(); };
        const sum = b.ids.reduce((a, id) => a + ((items.find((x) => x.id === id) || {}).price || 0), 0);
        r1.append(inp('Nom', b.n, (v) => { b.n = v.slice(0, 32); }), inp(`Prix (ZN) · à l'unité : ${fmt(sum)}`, b.price, (v) => { b.price = Math.max(1, Math.min(1000000, Math.round(+v) || 1)); }, 'number', { min: 1 }), on, del);
        const ch = make('div', 'sh-chips'); [...items].sort((x, y) => (x.def.tier | 0) - (y.def.tier | 0)).forEach((it) => { const k = make('button', b.ids.includes(it.id) ? 'on' : '', `${(it.def.tier | 0) + 1}. ${esc(it.def.name)}`); k.onclick = () => { const j = b.ids.indexOf(it.id); if (j < 0) b.ids.push(it.id); else b.ids.splice(j, 1); b.ids.sort((p, q) => ((items.find((x) => x.id === p) || { def: {} }).def.tier | 0) - ((items.find((x) => x.id === q) || { def: {} }).def.tier | 0)); draw(); }; ch.append(k); });
        e3.append(r1, inp('Description', b.sub || '', (v) => { b.sub = v.slice(0, 160); }, 'area', { maxLength: 160 }), make('small', '', `${b.ids.length} astre${b.ids.length > 1 ? 's' : ''} (touche pour ajouter / retirer)`), ch); box.append(e3);
      });
      if (cf.bundles.length < 6) { const a = make('button', 'shx-ghost', '+ Nouveau pack d\'astres'); a.onclick = () => { cf.bundles.push({ id: 'b' + Date.now().toString(36), n: 'Nouveau pack', sub: '', price: 1000, ids: [], on: false }); draw(); }; box.append(a); }
      box.append(make('b', '', `Recharges (prix max ${ZN.eur(ZN.MAX_EUR)})`));
      cf.offers.forEach((o, i) => {
        const e2 = make('div', 'shx-ed'), r1 = make('div', 'l'), r2 = make('div', 'l'), del = make('button', '', '🗑'); del.onclick = () => { cf.offers.splice(i, 1); draw(); };
        r1.append(inp('Nom', o.n, (v) => { o.n = v.slice(0, 24); }), inp('ZN', o.zn, (v) => { o.zn = Math.max(1, Math.round(+v) || 1); }, 'number'), del);
        r2.append(inp('Prix €', o.eur, (v) => { o.eur = Math.min(ZN.MAX_EUR, Math.max(0.49, +String(v).replace(',', '.') || 0.99)); }, 'number', { step: 0.01, max: ZN.MAX_EUR }), inp('Bonus %', o.bonus || 0, (v) => { o.bonus = Math.max(0, Math.min(500, Math.round(+v) || 0)); }, 'number'), inp('Bandeau', o.hot || '', (v) => { o.hot = v.slice(0, 20); }, 'text', { placeholder: 'Populaire…' }));
        e2.append(r1, r2); box.append(e2);
      });
      if (cf.offers.length < 8) { const a = make('button', 'shx-ghost', '+ Ajouter une recharge'); a.onclick = () => { cf.offers.push({ id: 'p' + Date.now(), n: 'Nouvelle offre', zn: 100, eur: 0.99 }); draw(); }; box.append(a); }
      const pub = make('button', 'shx-go', 'Publier les textes et offres');
      pub.addEventListener('click', async () => { pub.disabled = true; try { await api.call('admin_shop_conf', { p_conf: cf }); await reload(); api.toast('Textes et offres publiés'); m.close(); } catch (e) { api.toast('Échec : ' + e.message); pub.disabled = false; } });
      box.append(pub);
    }
    function draw() { box.textContent = ''; if (tab === 'items') drawItems(); else drawConf(); }
    m.body.append(tabs, make('p', 'sh-p', 'Rien n\'est visible avant « Publier ». Un joueur garde pour toujours un astre déjà acheté. Les prix en euros restent indicatifs (paiement fermé).'), box); draw();
  }

  // ---------- page ----------
  function render() {
    for (const f of stops) f(); stops = []; clearInterval(tick); const sc = body.scrollTop; for (const ch of [...body.children]) if (ch !== packsBox) ch.remove();
    // portefeuille : solde + « + » (recharger), Voidium à droite
    if (api.isAdmin()) { const a = make('div', 'sh-adm'), e = make('button', '', 'Modifier la boutique'), g = make('button', '', '+1 000 ZN (admin)'); e.onclick = editor; g.onclick = () => { ZN.add(1000, 'Admin'); render(); }; if (api.tuto) { const t = make('button', '', 'Rejouer le tuto boutique'); t.onclick = () => api.tuto(); a.append(e, g, t); } else a.append(e, g); body.append(a); }
    if (api.passCard) body.append(api.passCard()); // Pass astral : la façon de gagner des ZN en jouant
    // vitrine
    const feat = items.find((x) => x.featured) || items[0];
    if (feat) {
      const [rn, rc] = rar(feat.def), h = make('div', 'sh-hero'), cv = make('canvas'), bd = make('div', 'bdg'); h.style.setProperty('--c', rc); h.style.setProperty('--a', tint(feat.def));
      bd.append(make('span', 'sh-bd', esc(conf.hero || 'À la une').toUpperCase())); const r = make('span', 'sh-bd r', rn.toUpperCase()); r.style.setProperty('--c', rc); bd.append(r); if (off(feat) && state(feat) === 'buy') bd.append(make('span', 'sh-bd off', '−' + off(feat) + ' %'));
      const row = make('div', 'row'); row.append(buyBtn(feat));
      h.append(cv, bd, make('div', 'nm', esc(feat.def.name)), make('div', 'sb', feat.def.desc ? esc(feat.def.desc) : `Remplace ${esc(tierLabel(api, feat.def.tier))}`), row);
      h.addEventListener('click', () => detail(feat)); body.append(h); stops.push(live(cv, feat.def, { max: 280, on: visible }));
    }
    // offre de bienvenue (argent réel, simulée)
    const st = starter(); if (st) {
      const b = make('button', 'sh-st'), ic = make('div', 'ic'); ic.append(ZN.icon(54)); const tx = make('div'); const x = st.was > st.eur ? Math.round(st.was / st.eur * 10) / 10 : 0;
      tx.append(make('span', 'x', x ? `×${String(x).replace('.', ',')} DE VALEUR · UNE SEULE FOIS` : 'UNE SEULE FOIS'), make('b', '', esc(st.n)), make('small', '', `${fmt(st.zn)} ZN pour démarrer ta collection`));
      const p = make('div', 'p'); if (st.was > st.eur) p.append(make('s', '', ZN.eur(st.was))); p.append(document.createTextNode(ZN.eur(st.eur))); b.append(ic, tx, p); b.addEventListener('click', () => soon(st)); body.append(b);
    }
    // packs d'astres
    for (const b of bundles()) body.append(packCard(b));
    // sélection du jour
    const D = daily(); if (D.length) {
      const hd = make('div', 'sh-h', `<b>${esc(conf.daily)}</b><i></i>`), cd = make('span', 'cd', left()); hd.append(cd); body.append(hd);
      const g = make('div', 'sh-g'); D.forEach((it, i) => g.append(card(it, i))); body.append(g);
      tick = setInterval(() => { if (!visible() || document.hidden) return; cd.textContent = left(); if (left() === '00:00:00') setTimeout(render, 1500); }, 1000);
    }
    // catalogue
    const own = items.filter((x) => ZN.owns(x.id)).length; body.append(make('div', 'sh-h', `<b>${esc(conf.cat)}</b><small>${items.length} astre${items.length > 1 ? 's' : ''} · ${own} à toi</small><i></i>`));
    if (!items.length) body.append(make('p', 'sh-p', loaded ? 'La boutique est vide pour le moment.' : 'Chargement de la boutique…'));
    else {
      const ch = make('div', 'sh-chips'), opts = [['all', 'Tous'], ...RAR.map(([n], r) => [String(r), n]).reverse().filter(([r]) => items.some((x) => String(x.def.rar | 0) === r)), ['own', 'À moi'], ['promo', 'Promos']].filter(([k]) => k !== 'promo' || items.some(off));
      for (const [k, n] of opts) { const b = make('button', filter === k ? 'on' : '', n); b.addEventListener('click', () => { filter = k; api.sfx && api.sfx(); render(); }); ch.append(b); } body.append(ch);
      const L = items.filter((x) => filter === 'all' || (filter === 'own' ? ZN.owns(x.id) : filter === 'promo' ? off(x) > 0 : String(x.def.rar | 0) === filter)).sort((a, b) => (b.def.rar | 0) - (a.def.rar | 0) || a.price - b.price);
      const g = make('div', 'sh-g'); L.forEach((it, i) => g.append(card(it, i))); body.append(g); if (!L.length) body.append(make('p', 'sh-p', 'Rien ici pour l\'instant.'));
    }
    // packs : désactivés pour l'instant (déc. 2026, à refaire au niveau du reste du jeu)
    // recharges ZN (argent réel, pas encore ouvert)
    offersBox = make('div', 'sh-h', `<b>${esc(conf.topup)}</b><small>bientôt</small><i></i>`); body.append(offersBox);
    const of = make('div', 'sh-of'); body.append(of); const O = offers(), best = O.reduce((a, o, i) => (o.zn / o.eur > O[a].zn / O[a].eur ? i : a), 0);
    O.forEach((o, i) => {
      const big = i === best && O.length % 2 === 1, c = make('div', 'sh-o' + (big ? ' big' : '')), stk = make('div', 'st'), n = Math.min(5, 1 + Math.floor(i * 1.1)); for (let k = 0; k < n; k++) stk.append(ZN.icon(k === n >> 1 ? 42 : 30));
      const tx = make('div', 'tx'); tx.append(ZN.amount(o.zn, 0), make('small', '', esc(o.n))); if (o.bonus) tx.append(make('span', 'bn', `+${o.bonus} % offerts`)); c.append(stk, tx); if (o.hot) c.append(make('span', 'hot', esc(o.hot).toUpperCase()));
      const b = make('button', 'eur', ZN.eur(o.eur)); b.addEventListener('click', () => soon(o)); c.append(b); of.append(c);
    });
    body.append(make('div', 'sh-soon', '<span>' + esc(conf.note) + '</span>'));
    body.append(make('p', 'sh-p', 'Les ZN se gagneront aussi en jeu, très rarement. Tout achat d\'astre est définitif et reste à toi, même s\'il quitte la boutique.'));
    body.scrollTop = sc;
  }
  async function reload() { const r = await ZN.load2(); items = r.items; conf = { ...DEF_CONF, ...r.conf }; loaded = true; render(); }
  render();
  reload().catch(() => { loaded = true; });
  ZN.onChange(() => { if (visible()) render(); });
  window.addEventListener('critical:admin', () => render()); // le statut admin arrive du serveur après l'ouverture
  let lastZ = -1, lastD = -1, lastP = '';
  return {
    refresh() { // appelé souvent par l'accueil : on ne redessine que si un solde a changé
      const ps = api.passSig ? api.passSig() : ''; if (ps !== lastP) { lastP = ps; const old = body.querySelector('.ps-card'); if (old && api.passCard) old.replaceWith(api.passCard()); }
      const z = ZN.balance(), d = api.dust(); if (z === lastZ && d === lastD) return; lastZ = z; lastD = d;
      const w = body.querySelector('.sh-wal'); if (!w) return; w.querySelector('.zn-n').textContent = fmt(z); w.querySelector('.vd').innerHTML = `${fmt(d)}<small>Voidium</small>`;
    },
    open(id) { const it = items.find((x) => x.id === id); if (it) detail(it); },
    items: () => items, ready: () => (loaded ? Promise.resolve() : reload().catch(() => {})), render: () => render(), body,
  };
}
