import { tabUpdate } from './liquid.js';
import * as VD from './voidium.js';
import * as ZN from './zn.js';
// Critical — écran d'accueil « Liquid Glass ».
// Non destructif : il réorganise les boutons EXISTANTS (mêmes identifiants, mêmes actions) et ajoute des décors.
// Il doit être lancé après CH.init() et ED.init() (qui ajoutent leurs boutons au menu).
const $ = (s, r = document) => r.querySelector(s);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const ico = (p) => `<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICONS = {
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  levels: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  atelier: '<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 013 3L8 18.5z"/><path d="M14.5 6l3.5 3.5"/>',
  coll: '<path d="M7 4h10l3.5 5L12 20.5 3.5 9z"/><path d="M3.5 9h17M9.5 9L12 20.5M14.5 9L12 20.5M7 4l2.5 5M17 4l-2.5 5"/>',
  casc: '<path d="M6 3v6M12 3v11M18 3v4"/><circle cx="6" cy="13" r="3"/><circle cx="12" cy="18.5" r="3"/><circle cx="18" cy="11" r="3"/>',
  theme: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 000 17c2 0 2.4-1.6 1.4-2.8-1-1.3 0-3 1.8-3h2.3a3 3 0 003-3"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4.2 4.2-6 8-6s6.8 1.8 8 6"/>',
  rank: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4M8.5 20h7M10 17h4"/>',
  bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
  more: '<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>',
  fuse: '<circle cx="9" cy="12" r="5.2"/><circle cx="15" cy="12" r="5.2"/>',
  shop: '<path d="M5 8h14l-1.2 11.2a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8z"/><path d="M9 8V6.5a3 3 0 016 0V8"/><path d="M9.5 13.5c.8 1 4.2 1 5 0"/>',
  book: '<path d="M4.5 5.5c2.5-1 5-1 7.5.8v13c-2.5-1.8-5-1.8-7.5-.8z"/><path d="M19.5 5.5c-2.5-1-5-1-7.5.8v13c2.5-1.8 5-1.8 7.5-.8z"/>',
  goal: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  hole: '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="9.5" ry="3.6" transform="rotate(-18 12 12)"/>',
  duel: '<path d="M5 19L16 8M13 5h6v6M19 19L8 8M11 5H5v6"/>',
  code: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
};
const GEM = VD.icon('hm-gem');
const CHEV = '<svg class="hm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

const CSS = `@keyframes hm-nbsw{from{opacity:.2;transform:translateY(4px)}to{opacity:1;transform:none}}.hm-newb.hm-nbs span{animation:hm-nbsw .45s ease-out}
.hm-pet{position:absolute!important;left:10px;right:auto!important;top:31%;z-index:5;display:flex!important;flex-direction:column;align-items:center;gap:1px;width:60px!important;max-width:60px!important;height:auto!important;margin:0!important;padding:6px 3px 5px;border-radius:18px;color:#fff;font:800 8px var(--disp);letter-spacing:.05em;border:1.5px solid rgba(199,155,255,.6);background:radial-gradient(100% 80% at 50% 20%,rgba(160,120,255,.35),rgba(14,16,46,.6));box-shadow:0 0 22px rgba(150,100,255,.35)}.hm-pet canvas{width:36px;height:36px}.hm-pet i{position:absolute;top:4px;right:6px;width:10px;height:10px;border-radius:5px;background:#5dffc0;box-shadow:0 0 8px #5dffc0;display:none}.hm-pet.has i{display:block}
.hm-newb{display:flex;align-items:center;gap:10px;margin:10px auto 0;max-width:330px;width:calc(100% - 32px);padding:9px 14px 9px 10px;border-radius:20px;border:1.5px solid rgba(93,255,192,.75);background:linear-gradient(120deg,rgba(93,255,192,.24),rgba(77,243,255,.14) 50%,rgba(255,79,216,.2));color:#fff;text-align:left;box-shadow:0 0 22px rgba(93,255,192,.35),inset 0 1px 0 rgba(255,255,255,.35);animation:hm-nbp 2.4s ease-in-out infinite;position:relative;z-index:7}
.hm-newb i{flex:none;font:900 11px var(--disp);letter-spacing:.08em;color:#04121a;background:#5dffc0;border-radius:9px;padding:5px 7px;box-shadow:0 0 12px #5dffc0;font-style:normal}.hm-newb span{flex:1;display:flex;flex-direction:column;gap:1px;min-width:0}.hm-newb b{font:800 13px var(--disp);letter-spacing:.02em}.hm-newb small{font-size:11px;color:rgba(255,255,255,.75)}.hm-newb em{font-style:normal;font-size:22px;color:#5dffc0}
@keyframes hm-nbp{50%{transform:scale(1.02)}}
.hm-newt{position:absolute;top:8%;right:6%;z-index:3;font:900 10px var(--disp);letter-spacing:.08em;color:#04121a;background:#5dffc0;border-radius:8px;padding:4px 6px;box-shadow:0 0 12px #5dffc0}
@media (prefers-reduced-motion:reduce){.hm-newb{animation:none}}
/* page hors de l'écran : plus rien n'est dessiné ni composé (avant : 5 pages entières restaient en calques graphiques, ≈ 47 écrans de surface) */
.hm-pg.hm-off{content-visibility:hidden;visibility:hidden}.hm-hole.hm-off{visibility:hidden}
.hm-pg.hm-off *,.hm-pg.hm-off *::before,.hm-pg.hm-off *::after,.hm-hole.hm-off,.hm-hole.hm-off *{animation-play-state:paused!important}

#s-title.hm{padding:0;overflow:hidden}
.hm-hw{position:absolute;transition:transform .35s cubic-bezier(.2,.9,.2,1)}.hm-hw::before{content:'';position:absolute;inset:-14%;border-radius:50%;background:radial-gradient(circle,rgba(190,90,255,.36),rgba(255,90,200,.12) 46%,rgba(0,0,0,0) 70%);animation:hm-gl 7s ease-in-out infinite}
.hm-bh{position:relative;display:block;width:100%;height:100%;pointer-events:none;animation:hm-hb 7s ease-in-out infinite}
@keyframes hm-hb{50%{transform:scale(1.035)}}@keyframes hm-gl{50%{opacity:.55}}
.hm-hole.press .hm-hw{transform:scale(1.07)}
#s-title.hm>*{z-index:1}
#s-title.hm .hm-bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.hm-space{position:absolute;inset:0;width:100%;height:100%;display:block}
@keyframes hm-fl{0%,100%{transform:translate(0,0) rotate(0deg)}50%{transform:translate(14px,-28px) rotate(14deg)}}
@keyframes hm-in{from{opacity:0;transform:translateY(28px) scale(.94);filter:blur(12px)}}
.hm-in{animation:hm-in .95s cubic-bezier(.2,.9,.2,1) backwards;animation-delay:var(--e,0s)}

/* verre liquide */
.gl{position:relative;display:block;border-radius:30px;background:linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,.06) 42%,rgba(255,255,255,.12));border:1px solid rgba(255,255,255,.2);background-color:rgba(14,16,46,.5);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.6),inset 0 -1px 0 rgba(255,255,255,.1),inset 1px 0 0 rgba(255,255,255,.2),inset 0 0 26px rgba(255,255,255,.08),0 16px 40px rgba(0,0,0,.42);overflow:hidden;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:transform .55s cubic-bezier(.2,1.6,.4,1),filter .3s}
.gl::before{content:'';position:absolute;inset:0;border-radius:inherit;background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.42),rgba(255,255,255,0) 55%),radial-gradient(90% 60% at 95% 110%,rgba(255,255,255,.16),rgba(255,255,255,0) 60%);pointer-events:none}
.gl>*{position:relative;z-index:1}
.gl:active{transform:scale(.955);filter:brightness(1.22)}

#s-title.hm .gear{position:absolute;right:16px;top:calc(env(safe-area-inset-top,0px) + 12px);width:46px;height:46px;border-radius:23px;padding:0;display:grid;place-items:center;z-index:2}
#s-title.hm .gear svg{width:22px;height:22px}
#s-title.hm .hm-pill{position:absolute;left:16px;top:calc(env(safe-area-inset-top,0px) + 12px);height:46px;margin:0;border-radius:23px;padding:0 18px;display:flex;align-items:center;font:700 13px/1 var(--disp);color:rgba(238,244,255,.7);cursor:default;z-index:2}
#s-title.hm .hm-pill b{color:#ffc247;text-shadow:0 0 12px rgba(255,194,71,.7)}
#s-title.hm .ch-adm{left:50%;transform:translateX(-50%);z-index:2}
#s-title.hm .title-wrap{position:relative;gap:0}
#s-title.hm .logo{display:block;margin:0;text-align:center;font:900 min(13vw,52px)/1 var(--disp);letter-spacing:.03em;background:linear-gradient(100deg,#fff 0%,#7ff6ff 28%,#ff7be5 52%,#fff 76%,#7ff6ff 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:hm-lg 9s ease-in-out infinite;filter:drop-shadow(0 0 14px rgba(77,243,255,.6)) drop-shadow(0 0 34px rgba(255,79,216,.4))}
@keyframes hm-lg{0%{background-position:0 0}15%,100%{background-position:-250% 0}}
#s-title.hm .tag{margin:6px 0 14px}
#s-title.hm .menu{gap:14px}

.hm-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.hm-tx .hm-t{font:900 27px/1 var(--disp);letter-spacing:.06em;text-transform:uppercase}
.hm-tx small{font-size:13px;color:rgba(238,244,255,.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-chev{flex:none;width:22px;height:22px;stroke:#fff;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:.85}

.hm-camp{width:100%;height:84px;display:flex;align-items:center;gap:16px;padding:0 20px 0 16px;border-radius:28px}
.hm-camp .hm-tx .hm-t{font-size:15px;letter-spacing:.03em;text-transform:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-sbi{flex:none;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}.hm-sbi .hm-ic{width:26px;height:26px}
.hm-ic{width:34px;height:34px;stroke:#fff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hm-live{position:absolute;right:16px;top:16px;width:10px;height:10px;border-radius:50%;background:#5dffc0;box-shadow:0 0 12px #5dffc0;animation:hm-pu 1.8s ease-in-out infinite}
@keyframes hm-pu{50%{transform:scale(1.7);opacity:.5}}

@media (prefers-reduced-motion:reduce){.hm-blob,.hm-gem,.hm-hero,.hm-hero::before,.hm-orb *,#s-title.hm .logo{animation:none!important}}

/* sélecteur de modes : un astre par mode, en profondeur ; on glisse (ou on touche un voisin) pour changer, toucher l'astre central lance le mode */
.hm-pg>.hm-ev{position:relative;flex:none;width:auto;max-width:92%;display:flex;align-items:center;gap:10px;height:44px;padding:0 18px 0 12px;border-radius:22px;margin:0;animation:hm-bn 1.5s cubic-bezier(.3,0,.3,1) infinite;color:#fff;background:linear-gradient(135deg,rgba(110,80,255,.5),rgba(255,79,216,.4));border:1px solid rgba(255,255,255,.3)}.hm-ev[hidden]{display:none}.hm-ev::after{content:'';position:absolute;inset:-3px;border-radius:25px;border:2px solid rgba(190,120,255,.8);animation:hm-ring 1.5s ease-out infinite;pointer-events:none}.hm-evi{font-size:20px;filter:drop-shadow(0 0 8px #ffd86b);color:#ffd86b}.hm-evt{display:flex;flex-direction:column;text-align:left;line-height:1.15}.hm-evt b{font:900 12.5px var(--disp);letter-spacing:.08em}.hm-evt small{font:600 11px var(--font);color:rgba(255,255,255,.8)}@keyframes hm-bn{0%,100%{transform:translateY(0) scale(1)}30%{transform:translateY(-10px) scale(1.05)}50%{transform:translateY(0) scale(.97,1.04)}65%{transform:translateY(-3px) scale(1.01)}}@keyframes hm-ring{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.14,1.5)}}@media (prefers-reduced-motion:reduce){.hm-pg>.hm-ev,.hm-ev::after{animation:none}}
.hm-deck{position:relative;flex:none;width:min(86vw,400px,44vh);height:min(86vw,400px,44vh);margin:2px 0 0;perspective:900px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.hm-dg{position:absolute;left:50%;top:50%;width:92%;height:92%;margin:-46% 0 0 -46%;border-radius:50%;pointer-events:none;will-change:opacity}
.hm-it{position:absolute;left:50%;top:50%;width:70%;height:70%;margin:-35% 0 0 -35%;display:grid;place-items:center;cursor:pointer;will-change:transform,opacity}
.hm-it>*{pointer-events:none}.hm-it canvas{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 22px rgba(var(--c),.6))}.hm-it img{width:132%;height:132%;object-fit:contain;max-width:none}
.hm-it.on .hm-ib{animation:hm-fl 5s ease-in-out infinite}.hm-ib{display:grid;place-items:center;width:100%;height:100%}@keyframes hm-fl{50%{transform:translateY(-3%) scale(1.02)}}
.hm-it .hm-live{right:18%;top:18%}
.bh{position:relative;width:132%;height:132%;flex:none}.bh>*{position:absolute;inset:0;width:100%!important;height:100%!important;filter:none!important}.hm-it .bh img{object-fit:contain}
.bh canvas,.bh-o{animation:bh-sp 70s linear infinite paused;will-change:transform}.bh .bh-r{animation-duration:5.5s;inset:-1% 0 1%}.bh .bh-s{animation-duration:9s;animation-direction:reverse}
.bh-o{animation:none;transform:rotate(-19.5deg) scaleY(.21)}.bh-m{-webkit-mask:radial-gradient(circle at 50% 49%,transparent 26%,#000 29%);mask:radial-gradient(circle at 50% 49%,transparent 26%,#000 29%)}
.bh-g{background:radial-gradient(circle at 50% 49%,transparent 27%,rgba(255,190,120,.32) 31%,rgba(210,100,255,.14) 40%,transparent 55%);animation:bh-pu 3.2s ease-in-out infinite paused;will-change:opacity}
.hm-it.on .bh canvas,.hm-it.on .bh-g{animation-play-state:running}@keyframes bh-sp{to{transform:rotate(360deg)}}@keyframes bh-pu{0%,100%{opacity:.35}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.bh canvas,.bh-g{animation:none!important}}
.hm-di{position:relative;z-index:40;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;margin-top:2px}.hm-dn{margin:0;font:900 clamp(20px,6.4vw,26px)/1 var(--disp);letter-spacing:.06em;text-transform:uppercase;text-shadow:0 0 22px rgba(var(--c,190,110,255),.7);transition:opacity .2s}
.hm-ds{margin:0;font:600 13px/1.3 var(--font);color:rgba(238,244,255,.72);min-height:17px;transition:opacity .2s}
.hm-cta{height:54px;min-width:min(72vw,260px);padding:0 26px;border-radius:27px;border:0;color:#fff;font:900 14px var(--disp);letter-spacing:.12em;text-transform:uppercase;background:linear-gradient(135deg,rgba(var(--c,190,110,255),.95),rgba(255,79,216,.85));box-shadow:0 8px 30px rgba(var(--c,190,110,255),.4);transition:transform .15s}.hm-cta:active{transform:scale(.95)}
.hm-dots{position:absolute;right:-2px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:8px;z-index:30;pointer-events:none}.hm-dots i{width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.3);transition:height .25s,background .25s}.hm-dots i.on{height:22px;background:rgb(var(--c,190,110,255))}
.hm-hid{display:none!important}
@media (max-height:700px){.hm-cta{height:46px}.hm-dn{font-size:19px}.hm-di{gap:4px}}
/* pager : trois pages qui glissent (aimantées), la page centrale est celle du jeu */
.hm-pager{position:absolute;inset:0;z-index:1;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch}
.hm-pager::-webkit-scrollbar{display:none}
.hm-pg{flex:none;width:100%;height:100%;scroll-snap-align:center;scroll-snap-stop:always;display:flex;flex-direction:column;align-items:center;gap:14px;padding:calc(env(safe-area-inset-top,0px) + 76px) 20px calc(env(safe-area-inset-bottom,0px) + 112px);overflow:hidden;contain:layout paint;max-width:100vw}
.hm-pg>*{width:100%;max-width:400px}
.hm-hd{text-align:left;margin:10px 4px 6px}.hm-hd h2{margin:0;font:900 30px/1 var(--disp);letter-spacing:.04em;text-transform:uppercase;text-shadow:0 0 24px rgba(77,243,255,.4)}.hm-hd p{margin:8px 0 0;color:rgba(238,244,255,.6);font-size:14px}
.hm-pg:nth-child(2){justify-content:flex-start;gap:0}
.hm-pg:nth-child(3){overflow-y:auto;scrollbar-width:none;justify-content:flex-start}.hm-pg:nth-child(3)::-webkit-scrollbar{display:none}
.hm-pg:nth-child(2) .logo{margin:calc(clamp(0px,100vh - 700px,40px)) 0 0;text-align:center;font:900 min(13vw,50px)/1 var(--disp);letter-spacing:.03em;background:linear-gradient(100deg,#fff 0%,#7ff6ff 28%,#ff7be5 52%,#fff 76%,#7ff6ff 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
.hm-pg:nth-child(2) .tag{margin:6px 0 0;text-align:center;color:rgba(238,244,255,.7);font-size:14px}
@keyframes hm-lg{0%{background-position:0 0}15%,100%{background-position:-250% 0}}
.hm-hole{position:absolute;inset:0;pointer-events:none;will-change:transform,opacity}
.hm-slot{position:relative;flex:none;width:min(80vw,340px,40vh);height:min(80vw,340px,40vh);margin:2px 0 0}
.hm-core-btn{position:absolute;inset:27%;border-radius:50%;border:0;background:none;color:#fff;cursor:pointer;display:grid;place-items:center;transition:transform .5s cubic-bezier(.2,1.6,.4,1);-webkit-tap-highlight-color:transparent}
.hm-core-btn:active{transform:scale(.9)}
.hm-core-btn .hm-t{position:relative;font:900 clamp(15px,5.2vw,21px)/1 var(--disp);letter-spacing:.2em;padding-left:.2em;text-transform:uppercase;text-shadow:0 0 14px rgba(255,190,110,.9),0 0 30px rgba(255,120,60,.55);animation:hm-bt 3.6s ease-in-out infinite}
@keyframes hm-bt{50%{opacity:.72;letter-spacing:.26em}}
.hm-rec{margin:0;text-align:center;font:600 13px var(--font);color:rgba(238,244,255,.72)}.hm-rec small{font-size:13px}
.hm-chips{display:flex;gap:12px;margin-top:18px}.hm-chips>*{flex:1;min-width:0}
.hm-chip{height:64px;display:flex;align-items:center;gap:10px;padding:0 14px 0 10px;border-radius:24px;text-align:left}
.hm-chip .hm-sbi{width:40px;height:40px}.hm-chip .hm-sbi .hm-ic{width:20px;height:20px}
.hm-chip .hm-t{font:800 12px/1.1 var(--disp);letter-spacing:.04em;text-transform:uppercase}.hm-chip small{display:block;margin-top:4px;font:500 11.5px/1.2 var(--font);color:rgba(238,244,255,.7)}
#s-title.hm #b-quests{height:64px;border-radius:24px;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;padding:0 16px;font:800 12px/1.1 var(--disp)}#s-title.hm #b-quests em{font:500 11.5px/1.2 var(--font);font-style:normal;letter-spacing:0;text-transform:none;color:rgba(238,244,255,.7)}#s-title.hm #b-quests u{color:#5dffc0;text-decoration:none;font-weight:700}
.hm-camp{height:92px}.hm-av{width:44px;height:44px;border-radius:50%;display:block}
.set-h{align-self:flex-start;margin:12px 2px 0!important;font:700 11px var(--disp);letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,255,255,.5)!important}
.sw small{display:block;margin-top:3px;font-size:12px;font-weight:500;line-height:1.3;color:rgba(255,255,255,.55);max-width:220px}
.set-row{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#fff;font:600 16px var(--font)}.set-row small{color:rgba(255,255,255,.6);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.set-row:active{transform:scale(.97)}
.hm-slot,.hm-deck{width:min(86vw,400px,44vh)!important;height:min(86vw,400px,44vh)!important}.hm-chips{margin-top:auto!important}.hm-pg:nth-child(2){gap:0}.hm-core-btn .hm-t{text-shadow:0 0 6px rgba(0,0,0,.9),0 0 14px rgba(255,190,110,.9),0 0 30px rgba(255,120,60,.55)}.hm-camp .hm-tx small{white-space:normal}
/* onglets */
.hm-tabs{position:absolute;left:18px;right:18px;max-width:400px;margin:0 auto;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);height:68px;border-radius:34px;display:grid;grid-template-columns:repeat(5,1fr);padding:6px;z-index:3}
.hm-ind{position:absolute;left:6px;top:6px;bottom:6px;width:calc((100% - 12px) / 5);border-radius:28px;background:linear-gradient(135deg,rgba(77,243,255,.34),rgba(255,79,216,.3));box-shadow:0 0 22px rgba(77,243,255,.3),inset 0 1px 0 rgba(255,255,255,.5);will-change:transform}
.hm-tab{position:relative;z-index:1;border:0;background:none;color:rgba(238,244,255,.62);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0;cursor:pointer;transition:color .25s}.hm-tab.on{color:#fff}
.hm-tab .hm-ic{width:22px;height:22px;stroke-width:1.9}.hm-tab span{font:700 10.5px/1 var(--font);letter-spacing:.3px}
/* monnaie */
#s-title.hm .hm-pill{gap:8px;padding:0 16px 0 12px;font:800 15px/1 var(--disp);color:#fff}
#s-title.hm .hm-pill .hm-gem{width:22px;height:22px;filter:drop-shadow(0 0 8px rgba(120,160,255,.8));animation:hm-gm 4s ease-in-out infinite}
#s-title.hm .hm-pill b{color:#fff;text-shadow:0 0 12px rgba(120,200,255,.6);font-variant-numeric:tabular-nums}#s-title.hm .hm-pill span{font:600 10.5px var(--font);color:rgba(238,244,255,.6);letter-spacing:.04em}
@keyframes hm-gm{50%{transform:rotate(-8deg) scale(1.08)}}
#s-title.hm .hm-pill .hm-cv,#s-title.hm .hm-pill .hm-cz{display:flex;align-items:center;gap:6px}#s-title.hm .hm-pill .hm-sep{width:1px;height:22px;background:rgba(255,255,255,.18);margin:0 4px}#s-title.hm .hm-pill .hm-znb{background:linear-gradient(180deg,#f4ffb8,#9dff3a 50%,#3fdc4a);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 0 6px rgba(110,255,60,.5))}
#s-title.hm .hm-pill.pop{animation:hm-pop .7s cubic-bezier(.2,1.6,.4,1)}@keyframes hm-pop{30%{transform:scale(1.16);box-shadow:0 0 34px rgba(120,200,255,.8)}}
@media (max-height:700px){.hm-pg{padding-top:calc(env(safe-area-inset-top,0px) + 68px);gap:10px}.hm-camp{height:72px!important}.hm-pg:nth-child(2) .tag{display:none}.hm-chips{margin-top:10px}.hm-chip,#s-title.hm #b-quests{height:56px}.hm-hd{margin-top:2px}}
.hm-hint{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);transform:translateX(-50%);z-index:4;display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:22px;font:600 13px var(--font);white-space:nowrap;animation:hmh 1s cubic-bezier(.2,1.4,.3,1);transition:opacity .4s}.hm-hint.out{opacity:0}.hm-hint svg{width:22px;height:22px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;animation:hmw 1.6s ease-in-out infinite}
@keyframes hmh{from{opacity:0;transform:translate(-50%,24px)}}@keyframes hmw{50%{transform:translateX(5px)}0%,100%{transform:translateX(-5px)}}
.set-row span{white-space:nowrap}.set-row small{min-width:0}
@media (max-width:359px){.hm-chip .hm-sbi{display:none}.hm-chip{padding:0 12px}.hm-chip .hm-t{font-size:11px}.hm-pill span{display:none}.hm-hd h2{font-size:26px}}
.hm-lv{position:absolute;right:70px;top:calc(env(safe-area-inset-top,0px) + 12px);width:46px;height:46px;border-radius:23px;padding:0;display:grid;place-items:center;z-index:2;font:900 14px var(--disp);color:#fff}
.hm-lvr{position:absolute;inset:4px;border-radius:50%;background:conic-gradient(var(--c,#4df3ff) calc(var(--p,0) * 1%),rgba(255,255,255,.16) 0);-webkit-mask:radial-gradient(circle,transparent 57%,#000 60%);mask:radial-gradient(circle,transparent 57%,#000 60%)}.hm-lv b{position:relative}
.hm-lv.hm-lvd::after{content:'';position:absolute;right:1px;top:1px;width:11px;height:11px;border-radius:50%;background:#d6ff6a;box-shadow:0 0 10px rgba(160,255,90,.9)}
.hm-pf,.hm-lv,.hm-pill,#s-title.hm #b-set2{z-index:6!important} /* la barre du haut passe au-dessus des pages (sinon le toucher part dans la page) */
.hm-pf{position:absolute;right:122px;top:calc(env(safe-area-inset-top,0px) + 12px);height:46px;max-width:128px;padding:0 14px 0 6px;border-radius:23px;display:flex;align-items:center;gap:7px;z-index:2;color:#fff}.hm-pf b{font:800 12px var(--font);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:76px}.hm-pfa{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);overflow:hidden}.hm-pfa svg{width:18px;height:18px}.hm-pfa canvas{width:30px!important;height:30px!important}@media (max-width:370px){.hm-pf{padding:0 6px;right:122px}.hm-pf b{display:none}}
.hm-lvb{width:100%;height:10px;border-radius:5px;background:rgba(255,255,255,.14);overflow:hidden}.hm-lvb i{display:block;height:100%;border-radius:5px}.hm-lvn{font-size:13px!important;line-height:1.45;color:rgba(255,255,255,.7)!important;text-align:left}
.hm-tab span{font-size:10px!important}.hm-tab.dot::after{content:'';position:absolute;top:9px;right:calc(50% - 22px);width:9px;height:9px;border-radius:50%;background:#5dffc0;box-shadow:0 0 9px #5dffc0}
.arming button{pointer-events:none!important;opacity:.4!important;filter:saturate(.4)}
@media (prefers-reduced-motion:reduce){.hm-core-btn .hm-t,.hm-bh,.hm-gem{animation:none!important}}
/* pages à contenu (Boutique, Codex, Défis) : toute la page défile d'un bord à l'autre (plus de cadre figé) ; en descendant, la barre du haut s'efface
   et la barre d'onglets se fait plus discrète ; en remontant, tout revient. Uniquement transform/opacity (carte graphique). */
.hm-pg.hm-scr{overflow-x:hidden;overflow-y:auto;overscroll-behavior-y:contain;scrollbar-width:none;justify-content:flex-start;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 100px)}
.hm-pg.hm-scr::-webkit-scrollbar{display:none}.hm-pg.hm-scr>*{flex-shrink:0}
.hm-pg.hm-scr>.sh,.hm-pg.hm-scr>.co,.hm-pg.hm-scr>.chp{flex:none;min-height:auto}
.hm-pg.hm-scr .sh-body,.hm-pg.hm-scr .co-body,.hm-pg.hm-scr .chp-body{flex:none;min-height:auto;overflow:visible}
#s-title.hm .hm-tb{transition:transform .38s cubic-bezier(.2,.9,.2,1),opacity .28s}
#s-title.hm.hm-up .hm-tb{transform:translate3d(0,-86px,0);opacity:0;pointer-events:none}
#s-title.hm .hm-tabs{transition:transform .38s cubic-bezier(.2,.9,.2,1)}
#s-title.hm.hm-up .hm-tabs{transform:translate3d(0,8px,0) scale(.9)}
.hm-fade{position:absolute;left:0;right:0;top:0;height:calc(env(safe-area-inset-top,0px) + 92px);z-index:5;pointer-events:none;background:linear-gradient(rgba(3,5,14,.94) 35%,rgba(3,5,14,0));opacity:0;transition:opacity .3s,transform .38s cubic-bezier(.2,.9,.2,1);will-change:transform}
#s-title.hm>.hm-fade{z-index:5}.hm-fade.b{top:auto;bottom:0;height:calc(env(safe-area-inset-bottom,0px) + 120px);background:linear-gradient(rgba(3,5,14,0),rgba(3,5,14,.9) 62%);transition:opacity .3s}#s-title.hm>.hm-fade.b{z-index:1}#s-title.hm.hm-cp .hm-fade.b{opacity:1}#s-title.hm.hm-up .hm-fade.b{transform:none}#s-title.hm.hm-sc .hm-fade{opacity:1}#s-title.hm.hm-up .hm-fade{transform:translate3d(0,-62px,0)}
/* barre d'onglets v2 (déc. 2026) : le sélecteur suit la position réelle des onglets (mesurée, ResizeObserver), se glisse au doigt, s'étire
   en passant d'un onglet à l'autre ; chaque onglet a sa couleur, fondue en continu (seulement des opacités et un transform : carte graphique) */
.hm-tabs{touch-action:none;-webkit-user-select:none;user-select:none}
.hm-ind{left:0!important;width:20%;background:none!important;box-shadow:none!important;transform-origin:50% 50%}
.hm-ind i{position:absolute;inset:0;border-radius:inherit;opacity:0;background:linear-gradient(135deg,rgba(var(--c),.55),rgba(var(--c2),.3));box-shadow:0 0 22px rgba(var(--c),.42),inset 0 1px 0 rgba(255,255,255,.6),inset 0 0 0 1px rgba(var(--c),.6)}
.hm-tth{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;z-index:0}
.hm-tth i{position:absolute;inset:0;opacity:0;background:radial-gradient(42% 120% at var(--x) 115%,rgba(var(--c),.34),transparent 72%),linear-gradient(90deg,transparent,rgba(var(--c),.1),transparent)}
.hm-tab .hm-ic{transition:transform .5s cubic-bezier(.2,1.7,.35,1),stroke .35s}
.hm-tab span{transition:transform .4s cubic-bezier(.2,1.5,.35,1),opacity .3s}
.hm-tab.on .hm-ic{transform:translateY(-2px) scale(1.16);stroke:rgb(var(--c))!important}
.hm-tab.on span{transform:translateY(1px)}
.hm-tabs.drag .hm-tab span{opacity:.7}
.hm-tab:active .hm-ic{transform:scale(.86)}
@media (prefers-reduced-motion:reduce){.hm-tab .hm-ic,.hm-tab span{transition:none}}
/* loupe de verre clair (déc. 2026, façon iOS) : au toucher, la pastille se soulève en une lentille transparente plus grande que la barre,
   qui grossit vraiment les onglets dessous (copie agrandie, découpée par la lentille) et suit le doigt avec un ressort.
   Seuls transform et opacity changent à chaque image (carte graphique) ; la boucle ne tourne que pendant le geste. */
.hm-tabs.gl:active{filter:none}#s-title.hm:not(.hm-up) .hm-tabs.gl:active{transform:none}
.hm-lens{position:absolute;left:0;top:6px;height:calc(100% - 12px);width:20%;border-radius:28px;z-index:2;pointer-events:none;opacity:0;transform-origin:50% 50%;will-change:transform,opacity;contain:layout paint}
.hm-lens>.hm-lc{position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:radial-gradient(80% 70% at 50% 35%,rgba(255,255,255,.07),rgba(255,255,255,.02))}
.hm-lz{position:absolute;left:0;top:0;display:grid;grid-template-columns:repeat(5,1fr);padding:6px;box-sizing:border-box;transform-origin:0 0;will-change:transform}
.hm-lz .hm-tab{color:rgba(238,244,255,.8)}.hm-lz .hm-tab.on{color:#fff}.hm-lz .hm-tab .hm-ic,.hm-lz .hm-tab span{transition:none}
.hm-lens>.hm-lg{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.42),inset 0 1.5px 1px rgba(255,255,255,.85),inset 0 -1.5px 2px rgba(255,255,255,.35),inset 3px 0 5px -2px rgba(120,230,255,.45),inset -3px 0 5px -2px rgba(255,110,220,.4),inset 0 0 14px rgba(255,255,255,.12),0 10px 26px -6px rgba(0,0,0,.55),0 0 0 .5px rgba(0,0,0,.25)}
.hm-lens>.hm-lg::before{content:'';position:absolute;left:12%;right:12%;top:2px;height:42%;border-radius:40px 40px 50% 50%/30px 30px 60% 60%;background:linear-gradient(rgba(255,255,255,.24),rgba(255,255,255,0))}
.hm-lens>.hm-lg::after{content:'';position:absolute;left:22%;right:22%;bottom:2px;height:20%;border-radius:50%;background:radial-gradient(50% 100% at 50% 100%,rgba(255,255,255,.28),transparent)}
`;


// Liquid Glass global : les classes partagées (.glass .big .icon .pill .card .lv …) servent à TOUS les écrans
// (niveaux, réglages, résultats, HUD, coffre, Atelier) : les restyler ici les met tous au même niveau.
const GCSS = `
@keyframes glow{50%{box-shadow:0 0 36px rgba(255,79,216,.45),0 0 70px rgba(77,243,255,.28),inset 0 1.5px 0 rgba(255,255,255,.6)}}
.glass{background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.34),rgba(255,255,255,0) 55%),radial-gradient(90% 60% at 95% 110%,rgba(255,255,255,.12),rgba(255,255,255,0) 60%),linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.05) 42%,rgba(255,255,255,.1));border:1px solid rgba(255,255,255,.2);background-color:rgba(14,16,46,.5);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(255,255,255,.1),inset 1px 0 0 rgba(255,255,255,.18),inset 0 0 26px rgba(255,255,255,.07),0 14px 38px rgba(0,0,0,.42)}
.icon{border-radius:23px;transition:transform .55s cubic-bezier(.2,1.6,.4,1)}
.pill{transition:transform .55s cubic-bezier(.2,1.6,.4,1)}
.big{border-radius:26px;transition:transform .55s cubic-bezier(.2,1.6,.4,1),filter .3s}
.icon:active,.pill:active,.big:active{transform:scale(.95);filter:brightness(1.2)}
.big.primary{background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.4),rgba(255,255,255,0) 55%),linear-gradient(135deg,rgba(77,243,255,.4),rgba(255,79,216,.36));border:1px solid rgba(255,255,255,.45);box-shadow:0 0 26px rgba(77,243,255,.35),0 0 60px rgba(255,79,216,.22),inset 0 1.5px 0 rgba(255,255,255,.6),inset 0 0 22px rgba(255,255,255,.1);background-color:rgba(14,16,46,.5)}
.hud-title{border-radius:23px}.count{border-radius:23px}
.bar h2,.card h2{text-shadow:0 0 18px rgba(77,243,255,.35)}
.modal{background:rgba(3,4,12,.42);background-color:rgba(14,16,46,.5)}
.card{border-radius:34px;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(255,255,255,.1),inset 0 0 40px rgba(255,255,255,.06),0 24px 60px rgba(0,0,0,.5),0 0 70px rgba(77,243,255,.16),0 0 100px rgba(255,79,216,.12);animation:rise .6s cubic-bezier(.2,1.3,.3,1)}
.world{border-radius:28px}
.lv{border-radius:18px;background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.3),rgba(255,255,255,0) 55%),linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4),0 6px 16px rgba(0,0,0,.3);transition:transform .55s cubic-bezier(.2,1.6,.4,1)}
.lv:active{transform:scale(.9)}
.lv.done{box-shadow:0 0 14px color-mix(in srgb,var(--acc) 40%,transparent),inset 0 0 14px color-mix(in srgb,var(--acc) 18%,transparent),inset 0 1.5px 0 rgba(255,255,255,.5)}
.stats div{border-radius:20px;background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.24),rgba(255,255,255,0) 55%),rgba(255,255,255,.05);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4)}
.sw i{background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.2));box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -6px 10px rgba(0,0,0,.22)}
.sw i::after{background:radial-gradient(circle at 35% 26%,#fff,#e4edff 58%,#b4c2e2);box-shadow:0 2px 8px rgba(0,0,0,.45),inset 0 -2px 4px rgba(0,0,0,.12)}
.sw input:checked+i{box-shadow:0 0 18px rgba(77,243,255,.55),inset 0 1px 0 rgba(255,255,255,.5)}
.seg div{border-radius:16px;background:rgba(255,255,255,.05);box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
.seg button.on{box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}
#toast{border-radius:22px;background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.06)),rgba(20,22,40,.6);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),0 14px 34px rgba(0,0,0,.4)}
/* niveaux : même fond vivant que l'accueil */
#s-levels.hm2{overflow:hidden}
#s-levels.hm2>*{position:relative;z-index:1}
#s-levels.hm2>.hm-bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
/* coffre / collection */
.ch-it{border-radius:20px;background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.2),rgba(255,255,255,0) 55%),rgba(255,255,255,.05);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.35)}
#ch-banner{border-radius:24px}
/* Atelier */
.ed-tool,.ed-pill,.ed-hp{background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.22),rgba(255,255,255,0) 55%),rgba(255,255,255,.06);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.35)}
.ed-tool{border-radius:20px;transition:transform .5s cubic-bezier(.2,1.6,.4,1)}
.ed-tool.on{box-shadow:0 0 18px color-mix(in srgb,var(--acc,#4df3ff) 50%,transparent),inset 0 1.5px 0 rgba(255,255,255,.5)}
.ed-pill.on{background:radial-gradient(120% 70% at 18% -5%,rgba(255,255,255,.35),rgba(255,255,255,0) 55%),linear-gradient(135deg,rgba(77,243,255,.4),rgba(255,79,216,.34))}
.ed-card{border-radius:26px;transition:transform .55s cubic-bezier(.2,1.6,.4,1)}
.ed-dock{border-radius:32px 32px 0 0}
.ed-code,.ed-name,.ed-prev{box-shadow:inset 0 2px 10px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.1)}
@media (prefers-reduced-motion:reduce){.card{animation:none}}
`;

// Retire les classes de l'ancien style et pose les nouvelles
const reskin = (e, add, drop = ['big', 'glass', 'half', 'primary', 'hero', 'icon']) => { e.classList.remove(...drop); e.classList.add(...add); };
// Marque le premier <span> d'un bouton comme titre (hm-t)
const titleOf = (b, sel) => { const t = sel ? $(sel, b) : b.querySelector('span:not(.ch-badge)'); if (t) t.classList.add('hm-t'); return t; };
const grab = (...nodes) => nodes.filter(Boolean);

const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Décor : un trou noir en haut de l'écran, son disque d'accrétion, et un champ d'étoiles qui spirale vers lui (elles s'étirent en arcs
// en s'approchant : la lumière est courbée). Un seul canvas, 30 images/s, à l'arrêt dès que l'écran n'est pas visible.
// Saison du Givre : ciel glacé, aurore qui ondule, planète de glace à l'horizon, cristaux hexagonaux qui dérivent
const WCSS = `html.winter .hm-bh,html.winter img[src$="hole.webp"]{filter:grayscale(1) brightness(1.1) sepia(1) hue-rotate(165deg) saturate(2.4) drop-shadow(0 0 22px rgba(150,215,255,.45))}
html.winter .hm-cta{background:linear-gradient(135deg,#bfe9ff,#6fb8ef 55%,#9a8cff)!important;color:#08213d!important;box-shadow:0 8px 28px rgba(110,190,255,.45),inset 0 2px 0 rgba(255,255,255,.7)!important;text-shadow:none!important}
html.winter .glass,html.winter .gl,html.winter .modal .card,html.winter .modal>div>.box{background:linear-gradient(160deg,rgba(225,242,255,.17),rgba(140,190,235,.07) 60%,rgba(200,230,255,.12))!important;border-color:rgba(205,236,255,.38)!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.45),inset 0 -8px 18px rgba(170,220,255,.08),0 6px 22px rgba(0,10,30,.35)!important}
html.winter h1,html.winter h2,html.winter .hm-t{text-shadow:0 0 14px rgba(170,225,255,.45)}
html.winter #mn{--acc:#9fdcff}`;
let WINTER = false; export const setWinter = (v) => { WINTER = !!v; document.documentElement.classList.toggle('winter', WINTER); if (WINTER && !document.getElementById('w-css')) { const st = document.createElement('style'); st.id = 'w-css'; st.textContent = WCSS; document.head.append(st); } };
const FLAKES = Array.from({ length: 34 }, (_, i) => ({ x: rnd(i * 5.1), y: rnd(i * 9.3), s: 3 + rnd(i * 2.7) * 9, v: 0.012 + rnd(i * 4.4) * 0.03, w: rnd(i * 1.9) * 6.28, r: rnd(i * 7.7) * 6.28 }));
let FLK = null; // cristal pré-dessiné une fois (drawImage tourné : bien moins cher que tracer six branches à chaque image)
function flakeSprite() { if (FLK) return FLK; const S = 48, c = document.createElement('canvas'); c.width = c.height = S; flakeDraw(c.getContext('2d'), S / 2, S / 2, S * 0.44, 0, 1); return (FLK = c); }
function flake(x, px, py, s, rot, a) { const c = flakeSprite(), d = (s / (48 * 0.44)) * 48; x.save(); x.globalAlpha = a; x.translate(px, py); x.rotate(rot); x.drawImage(c, -d / 2, -d / 2, d, d); x.restore(); }
function flakeDraw(x, px, py, s, rot, a) { // cristal de neige à six branches
  x.save(); x.translate(px, py); x.rotate(rot); x.strokeStyle = `rgba(220,238,255,${a})`; x.lineWidth = Math.max(0.8, s * 0.09); x.beginPath();
  for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an); x.moveTo(0, 0); x.lineTo(c * s, sn * s);
    for (const f of [0.45, 0.7]) { const bx = c * s * f, by = sn * s * f, l = s * (0.9 - f) * 0.7; for (const d of [-0.6, 0.6]) { x.moveTo(bx, by); x.lineTo(bx + Math.cos(an + d) * l, by + Math.sin(an + d) * l); } } }
  x.stroke(); x.restore();
}
// Décor d'hiver économe : le ciel et la planète sont dessinés une fois par taille d'écran ; l'aurore est calculée en petit (¼)
// et seulement toutes les 4 images, puis agrandie (elle est floue de toute façon) ; seuls les cristaux bougent à chaque image.
const WC = { w: 0, h: 0, base: null, aur: null, n: 0 };
function winterBase(W, H) {
  const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H); const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#07122a'); bg.addColorStop(0.5, '#0a1834'); bg.addColorStop(1, '#0c1d3a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const glow = (px, py, r, col) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  x.globalCompositeOperation = 'lighter'; glow(W * 0.15, H * 0.5, W * 0.7, 'rgba(60,140,255,.12)'); x.globalCompositeOperation = 'source-over';
  const R0 = W * 1.6, pcx = W * 0.5, pcy = H + R0 - H * 0.14;
  const pg = x.createRadialGradient(pcx - R0 * 0.1, pcy - R0, R0 * 0.2, pcx, pcy, R0); pg.addColorStop(0, '#dff3ff'); pg.addColorStop(0.08, '#9fcbea'); pg.addColorStop(0.3, '#3d6f9c'); pg.addColorStop(1, '#0b1f38');
  x.fillStyle = pg; x.beginPath(); x.arc(pcx, pcy, R0, 0, Math.PI * 2); x.fill();
  x.save(); x.beginPath(); x.arc(pcx, pcy, R0, 0, Math.PI * 2); x.clip(); x.strokeStyle = 'rgba(230,245,255,.22)'; x.lineWidth = 1;
  for (let i = 0; i < 9; i++) { const a0 = -Math.PI / 2 + (rnd(i * 3.3) - 0.5) * 0.5, l = 0.05 + rnd(i * 1.1) * 0.08; x.beginPath(); x.arc(pcx, pcy, R0 * (0.985 - rnd(i * 5.7) * 0.03), a0 - l, a0 + l); x.stroke(); }
  x.restore();
  const rim = x.createRadialGradient(pcx, pcy, R0 * 0.985, pcx, pcy, R0 * 1.03); rim.addColorStop(0, 'rgba(170,225,255,0)'); rim.addColorStop(0.45, 'rgba(170,225,255,.45)'); rim.addColorStop(1, 'rgba(170,225,255,0)'); x.fillStyle = rim; x.fillRect(0, H * 0.7, W, H * 0.3);
  return c;
}
function winterAurora(c, W, H, T) {
  const x = c.getContext('2d'), w = c.width, h = c.height; x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const base = h * (0.2 + k * 0.11), hue = [160, 185, 280][k], amp = h * 0.06;
    for (let i = 0; i <= 24; i++) { const u = i / 24, px = u * w, py = base + Math.sin(u * 7 + T * (0.35 + k * 0.12) + k * 2) * amp + Math.sin(u * 17 - T * 0.5) * amp * 0.3, hh = h * (0.32 + 0.1 * Math.sin(u * 5 + T * 0.4 + k));
      const g = x.createLinearGradient(px, py, px, py + hh); g.addColorStop(0, `hsla(${hue},90%,65%,0)`); g.addColorStop(0.25, `hsla(${hue},90%,62%,${0.075 - k * 0.015})`); g.addColorStop(1, `hsla(${hue},90%,55%,0)`); x.fillStyle = g; x.fillRect(px - w / 24, py, w / 12 + 1, hh); }
  }
  x.globalCompositeOperation = 'source-over';
}
// Fond de l'accueil, animé par la CARTE GRAPHIQUE (aucun dessin par image) : tout est dessiné une seule fois, puis bougé en CSS
// (transform / opacity, que le téléphone anime à 60 images/s sans le processeur).
//  • décor fixe (.hm-sbase) : dégradé, nébuleuses, halo du trou noir ; en hiver, ciel glacé et planète de glace ;
//  • étoiles qui tournent autour du trou noir : 4 anneaux pré-dessinés qui tournent chacun à sa vitesse (les plus proches plus vite) ;
//  • hiver : aurore pré-dessinée qui ondule, cristaux qui tombent en se balançant.
const ORB_CSS = `.hm-orb{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;transition:transform .35s cubic-bezier(.2,.9,.2,1)}
.hm-orb canvas{position:absolute;will-change:transform;animation:hm-rot linear infinite}.hm-orb canvas:nth-child(2n){animation-name:hm-rot,hm-tw;animation-timing-function:linear,ease-in-out;animation-direction:normal,alternate}
@keyframes hm-rot{to{transform:rotate(360deg)}}@keyframes hm-tw{0%{opacity:.75}100%{opacity:1}}
.hm-aur{position:absolute;left:-8%;top:0;width:116%;height:62%;pointer-events:none;will-change:transform,opacity;transform-origin:50% 0;animation:hm-aur 13s ease-in-out infinite alternate}
@keyframes hm-aur{0%{transform:translateX(-4%) scaleY(.9);opacity:.75}50%{opacity:1}100%{transform:translateX(4%) scaleY(1.1);opacity:.85}}
.hm-snow{position:absolute;inset:0;overflow:hidden;pointer-events:none}.hm-snow b{position:absolute;top:0;will-change:transform;animation:hm-fall linear infinite}.hm-snow i{display:block;background-size:100% 100%;will-change:transform;animation:hm-sway ease-in-out infinite alternate}
@keyframes hm-fall{from{transform:translate3d(0,-8vh,0)}to{transform:translate3d(0,108vh,0)}}@keyframes hm-sway{from{transform:translateX(-14px) rotate(-40deg)}to{transform:translateX(14px) rotate(40deg)}}
.hm-bg.hm-paused *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.hm-orb canvas,.hm-aur,.hm-snow b,.hm-snow i{animation:none!important}}`;
function space(cv, scr) {
  const TAU = Math.PI * 2, bg = cv.parentNode; let W = 0, H = 0, baseKey = '', snowOn = null;
  if (!document.getElementById('orb-css')) { const st = document.createElement('style'); st.id = 'orb-css'; st.textContent = ORB_CSS; document.head.append(st); }
  cv.classList.add('hm-sbase'); const bx = cv.getContext('2d', { alpha: false }); // la toile du fond = le décor fixe (garde la classe hm-space : le verre liquide la réfracte)
  const aur = document.createElement('canvas'); aur.className = 'hm-aur'; aur.hidden = true; cv.after(aur);
  const orb = make('div', 'hm-orb'); aur.after(orb); const snow = make('div', 'hm-snow'); orb.after(snow);
  // Trou noir : l'image du logo (assets/hole.webp), posée sur le bouton Jouer ; elle respire doucement et glisse avec les pages.
  const still = document.createElement('img'); still.className = 'hm-bh'; still.alt = ''; still.src = 'assets/hole.webp'; still.decoding = 'async'; const hole = make('div', 'hm-hole'), hw = make('div', 'hm-hw'); snow.after(hole); hole.append(hw); hw.append(still);
  let cx = 0, cy = 0, SZ = 340;
  const place = () => { // le trou noir se pose sur l'emplacement du bouton Jouer
    const sl = document.querySelector('.hm-deck'), r = sl && sl.getBoundingClientRect(); SZ = Math.min(W * 0.98, 440, sl && sl.clientWidth ? sl.clientWidth * 1.04 : 340);
    cx = W / 2; cy = r && r.height ? r.top + r.height / 2 : H * 0.3;
    hw.style.width = hw.style.height = SZ + 'px'; hw.style.left = cx - SZ / 2 + 'px'; hw.style.top = cy - SZ / 2 + 'px';
    orb.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scaleY(.92)`;
  };
  const rings = () => { // 4 anneaux d'étoiles (arcs étirés près du centre : la lumière est courbée), chacun tourne à sa vitesse
    orb.textContent = ''; const U = H * 0.8, reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) / 0.92 + 20;
    const bands = [[0.1, 0.3, 11], [0.3, 0.55, 28], [0.55, 0.85, 64], [0.85, 1.45, 130]], col = WINTER ? '225,242,255' : '215,232,255', dpr = 1; // (résolution d'écran CSS, comme l'ancien fond : textures légères pour la carte graphique)
    bands.forEach(([r0, r1, sec], k) => {
      const R = Math.min(r1 * U, reach); if (r0 * U > R) return; const c = document.createElement('canvas'), sz = Math.ceil(R * 2 + 8); c.width = Math.ceil(sz * dpr); c.height = c.width; c.style.width = c.style.height = sz + 'px'; c.style.left = c.style.top = -sz / 2 + 'px';
      c.style.animationDuration = k % 2 ? `${sec}s,${2.4 + k}s` : `${sec}s`; c.style.animationDelay = `-${(rnd(k * 9.1) * sec).toFixed(1)}s`;
      const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(sz / 2, sz / 2); x.lineCap = 'round';
      const n = Math.round(140 * ((r1 ** 1.4 - r0 ** 1.4) / (1.45 ** 1.4 - 0.1 ** 1.4)) + 6);
      for (let i = 0; i < n; i++) { const r = r0 + rnd(k * 100 + i * 3.3) * (r1 - r0), rad = r * U; if (rad > R - 4) continue; const a = rnd(k * 77 + i) * TAU, z = 0.3 + rnd(k * 31 + i * 7) * 0.7, len = Math.min(0.5, 0.012 / (r * r)), al = (0.55 + 0.45 * rnd(i * 1.9)) * z * Math.min(1, (r - 0.1) * 12);
        x.strokeStyle = `rgba(${col},${al.toFixed(2)})`; x.lineWidth = 1 + z; x.beginPath(); x.arc(0, 0, rad, a - len, a + 0.002); x.stroke(); }
      orb.append(c);
    });
  };
  const flakes = () => { // cristaux qui tombent (hiver)
    snow.textContent = ''; if (!WINTER) return; const url = flakeSprite().toDataURL();
    for (let i = 0; i < 26; i++) { const b = document.createElement('b'), it = document.createElement('i'), s = 8 + rnd(i * 2.7) * 18, fall = 22 + rnd(i * 4.4) * 26;
      b.style.left = (rnd(i * 5.1) * 100).toFixed(1) + '%'; b.style.animationDuration = fall.toFixed(1) + 's'; b.style.animationDelay = '-' + (rnd(i * 9.3) * fall).toFixed(1) + 's'; b.style.opacity = (0.35 + rnd(i * 3.1) * 0.4).toFixed(2);
      it.style.width = it.style.height = s.toFixed(1) + 'px'; it.style.backgroundImage = `url(${url})`; it.style.animationDuration = (3 + rnd(i * 6.6) * 4).toFixed(1) + 's'; b.append(it); snow.append(b); }
  };
  const drawBase = () => { // décor fixe (et l'aurore pré-dessinée en hiver)
    cv.width = Math.ceil(W); cv.height = Math.ceil(H);
    if (WINTER) bx.drawImage(winterBase(W, H), 0, 0, W, H);
    else { const g0 = bx.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#0a0b22'); g0.addColorStop(0.55, '#070818'); g0.addColorStop(1, '#03030c'); bx.fillStyle = g0; bx.fillRect(0, 0, W, H); }
    bx.globalCompositeOperation = 'lighter'; const gl = (px, py, r, col) => { const g = bx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); bx.fillStyle = g; bx.fillRect(px - r, py - r, r * 2, r * 2); };
    if (WINTER) gl(cx, cy, SZ * 0.45, 'rgba(140,200,255,.22)');
    else { gl(W * 0.12, H * 0.42, W * 0.75, 'rgba(40,120,255,.2)'); gl(W * 0.95, H * 0.62, W * 0.7, 'rgba(255,60,200,.16)'); gl(W * 0.3, H * 0.98, W * 0.6, 'rgba(255,170,50,.1)'); gl(cx, cy, SZ * 0.4, 'rgba(150,80,255,.26)'); }
    bx.globalCompositeOperation = 'source-over';
    aur.hidden = !WINTER; if (WINTER) { aur.width = Math.ceil(W / 3); aur.height = Math.ceil(H * 0.62 / 3); winterAurora(aur, W, H, 7); }
    rings(); if (snowOn !== WINTER) { snowOn = WINTER; flakes(); }
    tabUpdate(); // le verre liquide de la barre d'onglets réfracte ce décor
  };
  // pas de boucle de dessin : on vérifie juste, de temps en temps, la taille de l'écran, la place du trou noir et le thème
  const check = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; W = w; H = h; place();
    const key = W + 'x' + H + (WINTER ? 'w' : '') + Math.round(cy / 4); if (key !== baseKey) { baseKey = key; drawBase(); }
    bg.classList.toggle('hm-paused', !scr.classList.contains('on') || document.hidden || document.documentElement.classList.contains('mn-open'));
  };
  let n = 0; const boot = () => { check(); if (++n < 40) requestAnimationFrame(boot); }; requestAnimationFrame(boot); // les premières images : le titre finit de se placer
  setInterval(check, 700); window.addEventListener('resize', check); document.addEventListener('visibilitychange', check);
}
const bgLayer = (scr) => { const d = make('div', 'hm-bg', '<canvas class="hm-space"></canvas>'); space(d.firstChild, scr); return d; };

let pagePos = 1, live = null, pager = null, shownDust = null, dustRaf = 0;
// Trou noir du mode Univers : l'image du logo (identité gardée) + 4 calques pré-dessinés UNE fois qui tournent en CSS (carte graphique seule) :
// traînées du disque d'accrétion, éclat qui file sur l'anneau de photons, comètes sur l'anneau incliné, halo qui respire.
function holeArt() {
  const N = 512, h = N / 2, cv = (draw, cls) => { const c = document.createElement('canvas'); c.width = c.height = N; c.className = cls; const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter'; x.lineCap = 'butt'; draw(x); return c; };
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const arc = (x, r, a0, len, w, col, al, steps = 14) => { for (let k = 0; k < steps; k++) { x.strokeStyle = `rgba(${col},${(al * (k + 1) / steps).toFixed(3)})`; x.lineWidth = w * (0.4 + 0.6 * (k + 1) / steps); x.beginPath(); x.arc(h, h, r, a0 + len * k / steps, a0 + len * (k + 1) / steps); x.stroke(); } };
  const COL = ['255,190,120', '230,130,255', '160,130,255', '255,120,200'];
  const disk = cv((x) => { for (let i = 0; i < 34; i++) arc(x, N * (0.27 + 0.15 * rnd()), rnd() * 6.283, 0.25 + 0.9 * rnd(), 1 + 2.4 * rnd(), COL[i % 4], 0.16 + 0.3 * rnd()); }, 'bh-d');
  const ring = cv((x) => { x.translate(h, h * 0.98); x.translate(-h, -h); arc(x, N * 0.243, 0, 2.6, 5, '255,214,160', 0.95, 40); arc(x, N * 0.243, 2.25, 0.35, 6, '255,250,235', 0.9, 24); }, 'bh-r');
  const sp = cv((x) => { [0, 2.1, 3.3, 4.6].forEach((a, i) => { arc(x, N * 0.47, a, 0.55 + 0.25 * i % 0.5, 4.5, i % 2 ? '255,170,230' : '255,225,170', 0.95, 18); }); }, 'bh-s');
  const im = new Image(); im.src = 'assets/hole.webp'; im.alt = ''; im.decoding = 'async';
  const b = make('div', 'bh'), g = make('div', 'bh-g'), m = make('div', 'bh-m'), o = make('div', 'bh-o'), mr = make('div', 'bh-m'); o.append(sp); m.append(o); mr.append(disk);
  b.append(im, g, mr, ring, m); return b;
}

const PAGES = [['Social', ICONS.rank], ['Jouer', ICONS.hole], ['Boutique', ICONS.shop], ['Codex', ICONS.book], ['Défis', ICONS.goal]];
let col = null, chp = null, shop = null, opts = {};
// Une ligne de verre : icône ronde, titre, sous-titre, valeur à droite
const row = (b, icon) => {
  reskin(b, ['gl', 'hm-camp', 'hm-in']); const t = titleOf(b), s = b.querySelector('small'), tx = make('span', 'hm-tx');
  tx.append(...grab(t, s || make('small', ''))); b.textContent = ''; b.append(make('span', 'hm-sbi', ico(icon)), tx); b.insertAdjacentHTML('beforeend', CHEV); return b;
};
export function init(o = {}) {
  opts = o;
  const scr = $('#s-title'); if (!scr || scr.classList.contains('hm')) return;
  const menu = $('.menu', scr), wrap = $('.title-wrap', scr); if (!menu || !wrap) return;
  const st = make('style'); st.textContent = CSS + GCSS + VD.CSS; document.head.appendChild(st);
  scr.classList.add('hm'); scr.prepend(bgLayer(scr));

  // barre du haut : monnaie (Voidium) et réglages
  const gear = $('#b-set2'); if (gear) { reskin(gear, ['gl', 'hm-in'], ['glass', 'icon']); gear.style.setProperty('--e', '.1s'); }
  const stars = $('#t-stars'); if (stars) { reskin(stars, ['gl', 'hm-pill', 'hm-in'], ['foot']); stars.style.setProperty('--e', '.05s'); scr.appendChild(stars); }

  // niveau : anneau de progression à gauche de la roue des réglages
  const lv = make('button', 'gl hm-lv hm-in', '<i class="hm-lvr"></i><b>1</b>'); lv.setAttribute('aria-label', 'Niveau'); lv.style.setProperty('--e', '.08s'); scr.append(lv);
  lv.addEventListener('click', () => { opts.sfx && opts.sfx(); if (opts.pass) opts.pass(); else levelModal(); });
  const pf = make('button', 'gl hm-pf hm-in', '<span class="hm-pfa"></span><b>Profil</b>'); pf.setAttribute('aria-label', 'Mon profil'); pf.style.setProperty('--e', '.12s'); scr.append(pf); pf.addEventListener('click', () => { opts.sfx && opts.sfx(); opts.openProfile && opts.openProfile(); });
  // pages
  pager = make('div', 'hm-pager'); const pg = PAGES.map(() => make('section', 'hm-pg')); pager.append(...pg);
  const head = (p, t, s) => p.append(make('div', 'hm-hd', `<h2>${t}</h2><p>${s}</p>`));
  head(pg[0], 'Social', 'Affronte les autres joueurs');
  head(pg[2], 'Boutique', 'Astres uniques, aperçus dans ta cuve'); head(pg[3], 'Codex', 'Chaque astre, du plus commun au plus rare'); head(pg[4], 'Défis', 'Missions, objectifs, récompenses');
  if (opts.shop) shop = opts.shop(pg[2]); if (opts.collection) col = opts.collection(pg[3]); if (opts.challenges) chp = opts.challenges(pg[4]);
  const place = (p, id, icon, d) => { const b = $(id); if (b) { row(b, icon); b.style.setProperty('--e', d); p.append(b); } };
  place(pg[0], '#b-rank', ICONS.rank, '.15s'); place(pg[0], '#b-duel', ICONS.duel, '.22s'); { const b = $('#b-profile'); if (b) b.style.display = 'none'; } // doublon du bouton Profil en haut

  // page centrale : le trou noir EST le bouton Jouer
  const logo = $('.logo', wrap); if (logo) { logo.textContent = 'CRITICAL'; logo.classList.add('hm-in'); }
  const tag = $('.tag', wrap); if (tag) tag.classList.add('hm-in');
  const play = $('#b-mine') || $('#b-endless'), daily = $('#b-daily'), qb = $('#b-quests'), bz = $('#b-blitz');
  const rec = play && ($('#b-mine-s', play) || $('#b-endless-s', play));
  live = make('span', 'hm-live');
  const hid = make('div', 'hm-hid'); for (const b of [play, daily, bz, $('#b-shaker'), $('#b-sandbox')]) if (b) hid.append(b); scr.append(hid); // les boutons d'origine restent dans la page (câblage, textes mis à jour) mais cachés : l'astre central est le bouton
  // — modes : un astre par mode (key = astre du jeu, peint en direct) ; ajouter un mode = ajouter une ligne ici
  const MODES = [
    { id: 'play', n: 'Univers', col: [190, 110, 255], btn: play, cta: 'Jouer', sub: () => (rec && rec.textContent) || 'Fusionne, monte de secteur, bats ton record', art: 'hole' },
    { id: 'shaker', n: 'Shaker', col: [255, 120, 220], btn: $('#b-shaker'), cta: 'Secouer !', sub: () => 'Secoue ton téléphone : les astres valsent et fusionnent', key: '9:2', isNew: true },
    { id: 'blitz', n: 'Blitz', col: [77, 243, 255], btn: bz, cta: 'Lancer le Blitz', sub: () => 'Cuve étroite · chrono · tempo jusqu\'à ×5', key: '9' },
    { id: 'daily', n: 'Défi du jour', col: [255, 194, 71], btn: daily, cta: 'Relever le défi', sub: () => (daily && daily.querySelector('small') && daily.querySelector('small').textContent) || 'Une règle, tout le monde', key: '7', live: true },
    { id: 'duel', n: 'Duel 1v1', col: [255, 106, 138], btn: pager.querySelector('#b-duel') || $('#b-duel'), cta: 'Choisir un duel', sub: () => 'Duel de cuve classé Elo · duel classique', key: '11' },
    { id: 'sandbox', n: 'Bac à sable', col: [110, 170, 255], btn: $('#b-sandbox'), cta: 'Explorer', sub: () => 'Tous tes astres, sans limite', key: '12:2' },
  ].filter((m) => m.btn);
  const slot = make('div', 'hm-deck'), items = [], glows = [], N = MODES.length; let pos = 0, target = 0, sel = 0, anim = 0, paintAt = 0;
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  MODES.forEach((m, i) => {
    const g = make('div', 'hm-dg'); g.style.background = `radial-gradient(circle,rgba(${m.col.join(',')},.34),transparent 66%)`; glows.push(g); slot.append(g);
    const it = make('div', 'hm-it'); it.style.setProperty('--c', m.col.join(',')); const ib = make('div', 'hm-ib');
    if (m.art === 'hole') ib.append(holeArt());
    else { const c = document.createElement('canvas'); c.dataset.key = m.key; m.cv = c; if (opts.paint) opts.paint(c, m.key, 200, false); ib.append(c); }
    it.append(ib); if (m.live) it.append(live); it.setAttribute('role', 'button'); it.setAttribute('aria-label', m.n); items.push(it); slot.append(it);
  });
  const info = make('div', 'hm-di'), nm = make('p', 'hm-dn'), ds = make('p', 'hm-ds'), cta = make('button', 'hm-cta'), dots = make('div', 'hm-dots'); dots.append(...MODES.map(() => make('i')));
  info.append(nm, ds, cta); slot.append(dots);
  let laid = null; window.addEventListener('resize', () => { laid = null; });
  const layout = () => { if (laid === pos) return; laid = pos; // (immobile : rien à recalculer) pile verticale en profondeur : o = écart à l'astre central (fractionnaire pendant le glissé) ; les voisins dépassent au-dessus et en dessous
    const S = slot.clientHeight || 300;
    items.forEach((it, i) => {
      const o = i - pos, a = Math.min(Math.abs(o), 2.2), s = 1 - 0.4 * Math.min(a, 1.4), oc = Math.max(-1.3, Math.min(1.3, o));
      const far = Math.abs(o) > 2.4; if (it.hidden !== far) it.hidden = far; if (far) { glows[i].style.opacity = '0'; return; }
      it.style.transform = reduce ? `translate3d(0,${(o * S * 0.42).toFixed(1)}px,0) scale(${s.toFixed(3)})` : `translate3d(0,${(o * S * 0.31).toFixed(1)}px,${(-a * 150).toFixed(1)}px) rotateX(${(oc * 22).toFixed(1)}deg) scale(${s.toFixed(3)})`; it.style.opacity = (1 - 0.62 * Math.min(a, 1.4)).toFixed(2); const zi = String(20 - Math.round(a * 4)); if (it.style.zIndex !== zi) it.style.zIndex = zi; it.classList.toggle('on', Math.abs(o) < 0.5);
      glows[i].style.opacity = Math.max(0, 1 - a * 1.3).toFixed(2);
    });
    const hl = document.querySelector('.hm-hole'); if (hl) hl.style.display = 'none'; // le trou noir est maintenant l'astre du mode Univers
  };
  const texts = () => { const m = MODES[sel]; nm.textContent = m.n; ds.textContent = typeof m.sub === 'function' ? m.sub() : m.sub; cta.textContent = m.cta; info.style.setProperty('--c', m.col.join(',')); dots.style.setProperty('--c', m.col.join(',')); dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === sel)); };
  deckTexts = texts;
  const select = (i, quiet) => { i = Math.max(0, Math.min(N - 1, i)); target = i; if (i !== sel) { sel = i; texts(); if (!quiet) { if (opts.sfx) opts.sfx(); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* sans vibration */ } } } if (!anim) anim = requestAnimationFrame(step); };
  function step(now) { // ressort vers l'astre visé ; l'astre central est repeint en direct (15 images/s)
    anim = 0; const dts = Math.min(0.05, ((now - (step.t || now)) / 1000) || 0.016); step.t = now; const d = target - pos; if (drag && drag.pt != null) { const pred = Math.max(-0.25, Math.min(N - 0.75, drag.pt + (drag.pv || 0) * Math.min(24, now - drag.pe))); pos += (pred - pos) * (reduce ? 1 : 1 - Math.pow(0.35, dts * 60)); } // pendant le glissé : l'astre glisse vers le doigt à chaque image (pas d'à-coups entre deux événements tactiles)
    else if (Math.abs(d) > 0.002 && !drag) { pos += d * (reduce ? 1 : 1 - Math.pow(0.72, dts * 60)); } else if (!drag) pos = target;
    layout(); const m = MODES[sel]; if (m.cv && opts.paint && now - paintAt > 66 && !drag && Math.abs(target - pos) < 0.01 && scr.classList.contains('on')) { paintAt = now; opts.paint(m.cv, m.key, 200, true); }
    if (drag || Math.abs(target - pos) > 0.002 || (m.cv && scr.classList.contains('on') && !document.hidden)) anim = requestAnimationFrame(step);
  }
  // annonce des nouveautés : plusieurs messages qui défilent (pass, effets, boutique…) ; un toucher mène à la bonne page
  const news = (opts.news && opts.news()) || [];
  if (news.length) {
    const nb = make('button', 'hm-newb', '<i>NEW</i><span><b></b><small></small></span><em>›</em>'); let ni = 0;
    const show = () => { const n = news[ni % news.length]; nb.querySelector('b').textContent = n.t; nb.querySelector('small').textContent = n.s; nb.classList.remove('hm-nbs'); void nb.offsetWidth; nb.classList.add('hm-nbs'); };
    nb.addEventListener('click', () => { const n = news[ni % news.length]; if (n.go) n.go(); }); show(); setInterval(() => { if (!document.hidden) { ni++; show(); } }, 4200);
    setTimeout(() => { const tg = document.querySelector('#s-title .tag'); if (tg && tg.parentElement) tg.after(nb); else if (slot.parentElement) slot.before(nb); }, 0);
  }
  const launch = () => { const m = MODES[sel]; if (opts.sfx) opts.sfx(); if (m.btn) m.btn.click(); };
  cta.addEventListener('click', launch);
  // — geste : l'axe est décidé dès les premiers pixels (vertical favorisé) et verrouillé jusqu'à la fin du geste.
  // Vertical = astres ; horizontal = pages, pilotées ici par un ressort interrompable : on peut commencer un geste vertical pendant qu'une page finit de se poser,
  // ou reprendre la page en plein mouvement. Le défilement natif (doigt hors de l'astre) reprend la main sans à-coup.
  let drag = null, pgRaf = 0; const STEP = () => (slot.clientHeight || 300) * (reduce ? 0.42 : 0.31); // le doigt et les astres avancent ensemble
  const pgStop = () => { if (pgRaf) { cancelAnimationFrame(pgRaf); pgRaf = 0; } };
  const pgGo = (to) => { // ressort vers la page `to` (sans défilement fluide natif ni aimantation CSS, qui se battaient avec le doigt)
    pgStop(); pager.style.scrollSnapType = 'none'; pager.style.scrollBehavior = 'auto'; const w = pager.clientWidth || 1, tx = to * w; let last = performance.now();
    const t0 = last, f = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; const x = pager.scrollLeft, k = reduce ? 1 : 1 - Math.pow(0.0006, dt); if (Math.abs(tx - x) < 0.6 || now - t0 > 1500) { /* au-delà de 1,5 s on pose la page : l'arrondi des pixels pouvait empêcher d'arriver pile, et le ressort tournait sans fin */ pager.scrollLeft = tx; pgRaf = 0; pager.style.scrollSnapType = ''; return; } pager.scrollLeft = x + (tx - x) * k; pgRaf = requestAnimationFrame(f); };
    pgRaf = requestAnimationFrame(f);
  };
  pager.addEventListener('pointerdown', (e) => { if (pgRaf && !slot.contains(e.target)) { pgStop(); pager.style.scrollSnapType = ''; } }, true); // un doigt posé ailleurs reprend le défilement natif
  slot.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: pos, s0: 0, axis: null, moved: false, y: e.clientY, x: e.clientX, tm: performance.now(), v: 0 }; try { slot.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } if (!anim) anim = requestAnimationFrame(step); });
  slot.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.axis) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return; drag.axis = Math.abs(dy) > Math.abs(dx) * 0.75 ? 'v' : 'h'; drag.moved = true; if (drag.axis === 'h') { pgStop(); pager.style.scrollSnapType = 'none'; pager.style.scrollBehavior = 'auto'; drag.s0 = pager.scrollLeft + dx; drag.p0pg = Math.round(pager.scrollLeft / (pager.clientWidth || 1)); } }
    const now = performance.now(), dt = Math.max(1, now - drag.tm);
    if (drag.axis === 'h') { drag.v = 0.6 * ((e.clientX - drag.x) / dt) + 0.4 * drag.v; drag.x = e.clientX; drag.tm = now; pager.scrollLeft = drag.s0 - dx; return; } // la page suit le doigt, d'où qu'elle parte
    drag.v = 0.6 * ((e.clientY - drag.y) / dt) + 0.4 * drag.v; drag.y = e.clientY; drag.tm = now;
    const nt = Math.max(-0.25, Math.min(N - 0.75, drag.p0 - dy / STEP())); drag.pv = drag.pt == null ? 0 : 0.5 * ((nt - drag.pt) / dt) + 0.5 * (drag.pv || 0); drag.pt = nt; drag.pe = now; // cible du doigt + sa vitesse (astres / ms)
    const ns = Math.max(0, Math.min(N - 1, Math.round(nt))); if (ns !== sel) { sel = ns; texts(); if (opts.sfx) opts.sfx(); }
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; const w = pager.clientWidth || 1;
    if (d.axis === 'h') { // page visée : là où la page va avec son élan, au plus une page plus loin ; plus de 20 % tirés suffisent
      const cur = pager.scrollLeft / w, p0 = d.p0pg, last = Math.max(0, Math.round(pager.scrollWidth / w) - 1); let to = Math.round(cur - (d.v * 170) / w); if (Math.abs(cur - p0) > 0.2 && to === p0) to = p0 + Math.sign(cur - p0); to = Math.max(0, Math.min(last, Math.max(p0 - 1, Math.min(p0 + 1, to))));
      if (e.type === 'pointercancel') to = Math.max(0, Math.min(last, Math.round(cur))); pgGo(to); return;
    }
    if (e.type === 'pointercancel') { select(sel); return; }
    if (!d.moved) { // simple toucher : l'astre central se lance, un voisin devient l'astre central
      const r = slot.getBoundingClientRect(), y = e.clientY - (r.top + r.height / 2), o = Math.round(y / (r.height * 0.31)), i = Math.max(0, Math.min(N - 1, Math.round(pos) + o)); if (o === 0 || i === Math.round(pos)) launch(); else select(i); return;
    }
    const fling = Math.max(-3, Math.min(3, (-d.v * 240) / STEP())); select(Math.round((d.pt != null ? d.pt : pos) + (Math.abs(d.v) > 0.25 ? fling + Math.sign(fling) * 0.35 : 0))); // élan : plus le geste est rapide, plus on va loin (jusqu'à 3 modes)
  };
  slot.addEventListener('pointerup', end); slot.addEventListener('pointercancel', end);
  slot.addEventListener('pointerdown', () => { const hl = document.querySelector('.hm-hole'); if (hl) hl.classList.add('press'); }); ['pointerup', 'pointercancel'].forEach((ev) => slot.addEventListener(ev, () => { const hl = document.querySelector('.hm-hole'); if (hl) hl.classList.remove('press'); }));
  texts(); requestAnimationFrame(() => { layout(); anim = requestAnimationFrame(step); });
  // — événement en cours : pastille qui rebondit en continu au-dessus du sélecteur de modes
  const evb = make('button', 'gl hm-ev hm-in', '<span class="hm-evi">✦</span><span class="hm-evt"><b></b><small></small></span>'); evb.hidden = true; evb.setAttribute('aria-label', 'Événement en cours'); evb.addEventListener('click', () => { opts.sfx && opts.sfx(); opts.event && opts.event.open(); });
  evUpdate = () => { const i = opts.event && opts.event.info(); if (!i || !i.active) { evb.hidden = true; return; } evb.hidden = false; $('b', evb).textContent = i.name.toUpperCase(); const l = i.left, d = Math.floor(l / 86400000), hh = Math.floor(l % 86400000 / 3600000); $('small', evb).textContent = `${Math.floor(i.pct)} % · ${d ? d + ' j ' + hh + ' h' : hh + ' h ' + String(Math.floor(l % 3600000 / 60000)).padStart(2, '0')}`; };
  if (opts.event) { const chk = () => opts.event.check().then(evUpdate).catch(() => {}); chk(); setInterval(chk, 60000); }
  pg[1].append(...[logo, tag, evb, slot, info].filter(Boolean));
  wrap.remove(); menu.remove(); scr.append(pager);

  // barre d'onglets : l'indicateur suit le doigt (variable --p = position de la page, 0 à 2)
  const tabs = make('nav', 'gl hm-tabs hm-in', '<i class="hm-ind"></i>'); tabs.setAttribute('aria-label', 'Navigation');
  PAGES.forEach(([n, ic], i) => { const b = make('button', 'hm-tab', ico(ic) + `<span>${n}</span>`); b.addEventListener('click', () => tapGo(i)); tabs.append(b); });
  scr.append(tabs);
  const hole = $('.hm-hole', scr), ind = $('.hm-ind', tabs), tb = [...tabs.querySelectorAll('.hm-tab')]; let cur = 1, tick = 0, shown = ''; tb[1].classList.add('on');
  // couleur de chaque onglet : Social or, Jouer violet, Boutique vert ZN, Codex cyan, Défis rose
  const TC = [['255,194,71', '255,120,60'], ['190,110,255', '255,79,216'], ['120,255,90', '30,200,140'], ['77,243,255', '90,120,255'], ['255,106,170', '255,170,80']];
  ind.innerHTML = TC.map(([a, b]) => `<i style="--c:${a};--c2:${b}"></i>`).join(''); const IL = [...ind.children];
  const tth = make('div', 'hm-tth', TC.map(([a], i) => `<i style="--c:${a};--x:${10 + i * 20}%"></i>`).join('')); tabs.prepend(tth); const TL = [...tth.children];
  tb.forEach((b, i) => b.style.setProperty('--c', TC[i][0]));
  let TX = [], TW = 0; const LO = IL.map(() => -1);
  const lens = make('div', 'hm-lens', '<div class="hm-lc"><div class="hm-lz"></div></div><div class="hm-lg"></div>'); lens.setAttribute('aria-hidden', 'true'); tabs.append(lens);
  const lz = $('.hm-lz', lens), LT = tb.map((b) => { const c = b.cloneNode(true); c.tabIndex = -1; c.removeAttribute('aria-label'); lz.append(c); return c; });
  const measure = () => { TX = tb.map((b) => b.offsetLeft); TW = tb[0].offsetWidth; if (TW) { ind.style.width = TW + 'px'; lens.style.width = TW + 'px'; } lz.style.width = tabs.clientWidth + 'px'; lz.style.height = tabs.clientHeight + 'px'; };
  const drawInd = (q, xi, st) => {
    ind.style.transform = `translate3d(${xi.toFixed(1)}px,0,0) scale(${(1 + 0.32 * st).toFixed(3)},${(1 - 0.12 * st).toFixed(3)})`; // s'étire entre deux onglets, comme une goutte
    for (let k = 0; k < tb.length; k++) { const o = Math.round(Math.max(0, 1 - Math.abs(q - k)) * 100) / 100; if (o !== LO[k]) { LO[k] = o; IL[k].style.opacity = o; TL[k].style.opacity = o; } }
  };
  let onIdx = 1; const setOn = (n) => { if (n === onIdx) return; onIdx = n; tb.forEach((b, i) => b.classList.toggle('on', i === n)); LT.forEach((b, i) => b.classList.toggle('on', i === n)); };
  // toucher une icône : la pastille glisse d'elle-même jusqu'à l'onglet (ressort), indépendamment des pages ; la page arrive depuis sa voisine
  // (jamais en traversant les pages du milieu : elles se dessinaient toutes au passage et faisaient chuter les images/s)
  const GL = { on: false, x: 0, v: 0, to: 0, raf: 0, t: 0 };
  const glideStep = (now) => {
    GL.raf = 0; const dt = GL.t ? Math.min(0.034, (now - GL.t) / 1000) : 1 / 60; GL.t = now; const tx = TX[GL.to] != null ? TX[GL.to] : GL.to * TW;
    for (let k = 0, h = dt / 4; k < 4; k++) { GL.v += (520 * (tx - GL.x) - 40 * GL.v) * h; GL.x += GL.v * h; }
    const step = (TX[1] - TX[0]) || TW || 60, q = Math.max(0, Math.min(tb.length - 1, (GL.x - (TX[0] || 0)) / step)), st = reduce ? 0 : Math.min(1, Math.abs(GL.v) / 2600);
    indX = GL.x; drawInd(q, GL.x, st);
    if (Math.abs(tx - GL.x) < 0.4 && Math.abs(GL.v) < 8) { GL.on = false; GL.x = tx; go(); return; }
    GL.raf = requestAnimationFrame(glideStep);
  };
  const tapGo = (to) => {
    if (!TW) measure(); const w = pager.clientWidth || 1, from = Math.round(pagePos);
    if (reduce) { pager.style.scrollBehavior = 'auto'; pager.scrollLeft = to * w; return; }
    if (!GL.on) { GL.x = indX; GL.v = 0; } GL.on = true; GL.to = to; GL.t = 0; setOn(to); if (!GL.raf) GL.raf = requestAnimationFrame(glideStep);
    if (Math.abs(to - pagePos) > 1) { pgStop(); pager.style.scrollSnapType = 'none'; pager.style.scrollBehavior = 'auto'; pager.scrollLeft = (to - Math.sign(to - from)) * w; } // on part de la page voisine
    pgGo(to);
  };
  const go = () => { // une seule mise à jour par image, uniquement sur le trou noir et l'indicateur (pas de variables CSS : elles recalculaient tout l'écran)
    tick = 0; const w = pager.clientWidth || 1, p = pager.scrollLeft / w, n = Math.round(p); pagePos = p; // le fond étoilé ralentit à 15 images/s hors de la page Jouer (étoiles très lentes : invisible)
    hole.style.opacity = Math.max(0, 1 - Math.abs(p - 1) * 1.5).toFixed(3); hole.style.transform = `translate3d(${((1 - p) * 34).toFixed(1)}vw,0,0) rotate(${((1 - p) * 26).toFixed(1)}deg)`;
    if (!TW) measure(); const N5 = tb.length, q = Math.max(0, Math.min(N5 - 1, p)), i0 = Math.min(N5 - 2, Math.floor(q)), f = q - i0, xi = TX.length ? TX[i0] + (TX[i0 + 1] - TX[i0]) * f : q * TW, st = Math.sin(Math.PI * f) * (reduce ? 0 : 1);
    if (!GL.on) { indX = xi; drawInd(q, xi, st); if (LN.run === 0 && LN.L > 0) lensKick(); }
    if (n !== cur) { cur = n; if (!GL.on) setOn(n); syncBar(); }
    const vis = pg.map((_, i) => Math.abs(p - i) < 0.999 ? 1 : 0).join(''); // pages hors de l'écran : leurs animations se mettent en pause (elles coûtaient plus que tout le reste)
    if (vis !== shown) { shown = vis; pg.forEach((el, i) => el.classList.toggle('hm-off', vis[i] === '0')); hole.classList.toggle('hm-off', vis[1] === '0'); }
  };
  pager.addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(go); }, { passive: true });
  // barre du haut qui s'efface quand on descend dans une page à contenu (voir .hm-scr)
  const fade = make('div', 'hm-fade'); scr.insertBefore(fade, scr.firstChild); tabs.before(make('div', 'hm-fade b')); // entre les pages et la barre d'onglets
  for (const e of [$('.hm-pill', scr), $('#b-set2'), $('.hm-lv', scr), $('.hm-pf', scr)]) if (e) e.classList.add('hm-tb');
  const setBar = (up, sc) => { scr.classList.toggle('hm-up', up); scr.classList.toggle('hm-sc', sc); };
  pg.forEach((el, i) => {
    if (i < 2 || !el.querySelector('.sh,.co,.chp')) return; el.classList.add('hm-scr'); let last = 0, f = 0;
    el.addEventListener('scroll', () => { if (f) return; f = requestAnimationFrame(() => { f = 0; if (cur !== i) return; const y = el.scrollTop, d = y - last;
      if (y < 30) setBar(false, y > 4); else if (d > 6) setBar(true, true); else if (d < -10) setBar(false, true); if (Math.abs(d) > 6 || y < 30) last = y; }); }, { passive: true });
  });
  const syncBar = () => { const el = pg[cur], on = !!(el && el.classList.contains('hm-scr')); scr.classList.toggle('hm-cp', on); setBar(false, on && el.scrollTop > 4); };
  // ---- loupe : x suit une cible (doigt pendant le geste, sinon la pastille) par un ressort un peu souple ; L = soulèvement (0 posée, 1 loupe) ----
  const TO = tb.map(() => 1), LN = { x: 0, v: 0, L: 0, lv: 0, run: 0, t: 0, hold: false, tx: null, init: false };
  function lensKick() { if (!LN.run) { LN.t = 0; LN.run = requestAnimationFrame(lensStep); } }
  function lensStep(now) {
    LN.run = 0; const dt = LN.t ? Math.min(0.034, (now - LN.t) / 1000) : 1 / 60; LN.t = now; if (!TW) measure();
    const pressed = !!(bd && bd.on), target = pressed && LN.tx != null ? LN.tx : indX; if (!LN.init) { LN.x = target; LN.init = true; }
    const lt = reduce ? 0 : (pressed || LN.hold ? 1 : 0);
    for (let k = 0, n = 4, h = dt / n; k < n; k++) { // petits pas : stable même si une image saute
      LN.v += (760 * (target - LN.x) - 34 * LN.v) * h; LN.x += LN.v * h;
      LN.lv += (420 * (lt - LN.L) - (lt ? 26 : 34) * LN.lv) * h; LN.L += LN.lv * h; }
    if (LN.hold && !pressed && Math.abs(target - LN.x) < 1.5 && Math.abs(LN.v) < 60) LN.hold = false; // posée sur son onglet : la loupe redescend
    const L = Math.max(0, LN.L), sp = Math.min(0.22, Math.abs(LN.v) / 4200) * Math.min(1, L * 1.5), W = TW, H = tabs.clientHeight - 12, cx = LN.x + W / 2, cy = tabs.clientHeight / 2;
    const sx = 1 + 0.3 * L + sp, sy = 1 + 0.3 * L - sp * 0.45, M = 1 + 0.22 * L, kx = M / sx, ky = M / sy;
    lens.style.transform = `translate3d(${LN.x.toFixed(2)}px,0,0) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    lz.style.transform = `translate3d(${(W / 2 - cx * kx).toFixed(2)}px,${(H / 2 + 6 - cy * ky - 6).toFixed(2)}px,0) scale(${kx.toFixed(4)},${ky.toFixed(4)})`;
    for (let k = 0; k < tb.length; k++) { const d = Math.abs(TX[k] + W / 2 - cx) / (W * sx * 0.62), q = Math.round((1 - Math.min(1, L * 1.4) * Math.max(0, 1 - d * d)) * 50) / 50; if (q !== TO[k]) { TO[k] = q; tb[k].style.opacity = q === 1 ? '' : q; } } // l'onglet réel s'efface sous la loupe (pas d'image doublée)
    const o = Math.min(1, L * 2.2); lens.style.opacity = o.toFixed(3); ind.style.opacity = Math.max(0, 1 - L * 1.6).toFixed(3);
    if (LN.hold || Math.abs(LN.L - lt) > 0.002 || Math.abs(LN.lv) > 0.01 || (L > 0.002 && (Math.abs(target - LN.x) > 0.3 || Math.abs(LN.v) > 1))) LN.run = requestAnimationFrame(lensStep);
    else { LN.L = lt; LN.lv = 0; if (!lt) { lens.style.opacity = '0'; ind.style.opacity = ''; } }
  }
  const localX = (cx) => { const r = tabs.getBoundingClientRect(); return (cx - r.left) * (tabs.offsetWidth / (r.width || 1)); };
  const fingerP = (cx) => { const step = (TX[1] - TX[0]) || TW || 60, lim = tb.length - 1; let p = (localX(cx) - (TX[0] || 6) - TW / 2) / step; if (p < 0) p *= 0.25; if (p > lim) p = lim + (p - lim) * 0.25; return p; };
  const pToX = (p) => { const step = (TX[1] - TX[0]) || TW || 60; return (TX[0] || 6) + p * step; };
  // glisser le sélecteur : la loupe se place sous le doigt et emmène les pages ; on lâche et l'onglet le plus proche (élan compris) s'aimante
  let bd = null, eatUntil = 0, indX = 0;
  tabs.addEventListener('pointerdown', (e) => { if (e.button > 0) return; if (!TW) measure(); bd = { id: e.pointerId, x0: e.clientX, p0: pagePos, on: false, lx: e.clientX, lt: performance.now(), v: 0, n: Math.round(pagePos) }; LN.tx = pToX(fingerP(e.clientX)); });
  const bdMove = (e) => {
    if (!bd || e.pointerId !== bd.id) return; const dx = e.clientX - bd.x0; if (!bd.on) LN.tx = pToX(fingerP(e.clientX));
    if (!bd.on) { if (Math.abs(dx) < 10) return; bd.on = true; tabs.classList.add('drag'); if (GL.raf) { cancelAnimationFrame(GL.raf); GL.raf = 0; } GL.on = false; if (LN.L < 0.05) { LN.x = indX; LN.v = 0; } lensKick(); pgStop(); pager.style.scrollSnapType = 'none'; pager.style.scrollBehavior = 'auto'; try { tabs.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } }
    const step = (TX[1] - TX[0]) || TW || 60, now = performance.now(), dt = Math.max(1, now - bd.lt); bd.v = bd.v * 0.6 + ((e.clientX - bd.lx) / step / dt) * 1000 * 0.4; bd.lx = e.clientX; bd.lt = now;
    const lim = tb.length - 1, p = fingerP(e.clientX); LN.tx = pToX(p); // la loupe reste sous le doigt (résistance aux bords)
    pager.scrollLeft = Math.max(0, Math.min(lim, p)) * pager.clientWidth;
    const n = Math.max(0, Math.min(lim, Math.round(p))); if (n !== bd.n) { bd.n = n; try { navigator.vibrate && navigator.vibrate(5); } catch (er) { /* ignore */ } }
  };
  const bdEnd = (e) => {
    if (!bd || e.pointerId !== bd.id) return; const was = bd.on, v = bd.v; bd = null;
    if (!was) { // simple toucher : on change d'onglet ici, au relâchement, sans attendre le « clic » du navigateur (sur iPhone, il peut ne jamais venir
      // quand quelque chose bouge sous le doigt, comme la loupe) ; le clic qui suit éventuellement est ignoré pour ne pas compter deux fois
      if (e.type !== 'pointerup') return;
      const x = localX(e.clientX); let to = 0, bdist = 1e9; for (let k = 0; k < tb.length; k++) { const d = Math.abs(TX[k] + TW / 2 - x); if (d < bdist) { bdist = d; to = k; } }
      eatUntil = performance.now() + 700; if (opts.sfx) opts.sfx(); try { navigator.vibrate && navigator.vibrate(6); } catch (er) { /* ignore */ } tapGo(to); return; }
    LN.hold = true; lensKick(); tabs.classList.remove('drag'); eatUntil = performance.now() + 700;
    const to = Math.max(0, Math.min(tb.length - 1, Math.round(pagePos + Math.max(-0.6, Math.min(0.6, v * 0.12))))); if (opts.sfx) opts.sfx(); pgGo(to);
  };
  tabs.addEventListener('pointermove', bdMove); tabs.addEventListener('pointerup', bdEnd); tabs.addEventListener('pointercancel', bdEnd);
  tabs.addEventListener('click', (e) => { if (e.detail !== 0 && performance.now() < eatUntil) { e.stopPropagation(); e.preventDefault(); } }, true); // clavier (detail 0) : toujours accepté
  if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); go(); }).observe(tabs);
  const park = () => { measure(); pager.style.scrollBehavior = 'auto'; pager.scrollLeft = cur * pager.clientWidth; pager.style.scrollBehavior = ''; go(); }; // garde la page courante quand la taille change (barre d'adresse du navigateur, rotation)
  window.addEventListener('resize', park); requestAnimationFrame(park);
}

// Appelé par refreshTitle() : anneau de progression de la campagne + point « défi disponible »
// Appelé par app.js : poussière d'étoile possédée et état du défi du jour
// Indice unique « glisse pour explorer » sous la barre d'onglets, jusqu'au premier changement de page
export function hint() {
  return; // retiré : la barre d'onglets suffit
  const K = 'critical.hint.v1'; try { if (localStorage.getItem(K)) return; localStorage.setItem(K, '1'); } catch (e) { return; }
  const scr = $('#s-title'), pg = $('.hm-pager', scr); if (!scr || !pg) return;
  const el = make('div', 'gl hm-hint', '<svg viewBox="0 0 24 24"><path d="M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg><span>Glisse pour voir Social, Collection et Défis</span>'); scr.append(el);
  const off = () => { el.classList.add('out'); setTimeout(() => el.remove(), 400); pg.removeEventListener('scroll', off); };
  pg.addEventListener('scroll', off, { passive: true, once: true }); setTimeout(off, 7000);
}
function levelModal() {
  const L = opts.levelInfo(), col = `rgb(${L.col.join(',')})`, m = make('div', 'modal on', `<div class="card glass"><h2>Niveau ${L.level}</h2><div class="hm-lvb"><i style="width:${Math.round(L.pct * 100)}%;background:${col}"></i></div><p>${L.cur.toLocaleString('fr-FR')} / ${L.need.toLocaleString('fr-FR')} XP pour le niveau ${L.level + 1}</p><p class="hm-lvn">Chaque niveau offre des Voidium. La fissure du débris change de couleur tous les 5 niveaux${L.next ? ` : prochaine au niveau <b>${L.next}</b>` : ''}.</p><p class="hm-lvn">Gagne de l'XP en fusionnant, en découvrant de nouveaux astres, en finissant tes parties et en réussissant le défi du jour.</p><div class="btns"><button class="big primary">Fermer</button></div></div>`);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.tagName === 'BUTTON') m.remove(); }); document.body.append(m);
}
let deckTexts = () => {}, evUpdate = () => {};
export function profile(name, key) { // pastille « profil » du haut de l'écran : astre de profil et pseudo
  const b = $('.hm-pf'); if (!b) return; const a = $('.hm-pfa', b), t = $('b', b); t.textContent = name || 'Profil'; b.title = name || ''; a.textContent = '';
  if (key && opts.paint) { const c = document.createElement('canvas'); a.append(c); opts.paint(c, key, 30, false); } else a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4.2 4.2-6 8-6s6.8 1.8 8 6"/></svg>';
}
let pendUp = null; // pendant une partie, l'accueil est caché : on ne le reconstruit pas (c'était la cause des gros à-coups en jeu), on le fera à la sortie
export function update(o = {}) {
  if (document.documentElement.classList.contains('mn-open')) { pendUp = o; return; } pendUp = null; doUpdate(o);
}
new MutationObserver(() => { if (pendUp && !document.documentElement.classList.contains('mn-open')) update(pendUp); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
function doUpdate({ dust = 0, daily = null, codex = 0, themes = null, level = null, goals = null } = {}) {
  if (col) col.refresh(); if (shop) shop.refresh(); if (chp) { chp.refresh(); const t = qa('.hm-tab').pop(); if (t) t.classList.toggle('dot', chp.count() > 0); }
  const lv = $('.hm-lv'); if (lv && level) { lv.style.setProperty('--p', Math.round(level.pct * 100)); lv.style.setProperty('--c', `rgb(${level.col.join(',')})`); $('b', lv).textContent = level.level; lv.classList.toggle('hm-lvd', !!level.pass); }
  const sub = (id, t) => { const e = $(id + ' small'); if (e && t) e.textContent = t; };
  sub('#b-codex', codex ? `${codex} découverte${codex > 1 ? 's' : ''}` : 'Fusionne pour découvrir'); if (themes) sub('#b-themes', `${themes[0]} sur ${themes[1]} possédés`); sub('#b-rank', 'Mondial et défi du jour'); sub('#b-profile', 'Ton astre, ta vitrine, ta devise');
  const p = $('#t-stars');
  if (p) {
    if (!p.querySelector('.hm-znb')) { // deux monnaies : Voidium (toucher = « Mon Voidium ») et ZN (toucher = Boutique) ; un seul écouteur
      p.innerHTML = '<span class="hm-cv">' + GEM + '<b class="hm-eclats">0</b></span><i class="hm-sep"></i><span class="hm-cz"><b class="hm-znb">0</b></span>'; $('.hm-cz', p).prepend(ZN.icon(22));
      p.addEventListener('click', (ev) => { opts.sfx && opts.sfx(); if (ev.target.closest('.hm-cz')) { if (opts.goShop) opts.goShop(); } else if (opts.economy) opts.economy(); });
      ZN.onChange(() => { const z = $('.hm-znb', p); if (z) z.textContent = ZN.balance().toLocaleString('fr-FR'); });
    }
    $('.hm-znb', p).textContent = ZN.balance().toLocaleString('fr-FR');
    const n = Math.round(dust), el = $('.hm-eclats', p); cancelAnimationFrame(dustRaf);
    if (shownDust === null || document.hidden) { shownDust = n; el.textContent = n.toLocaleString('fr-FR'); }
    else if (shownDust !== n) { const from = shownDust, t0 = performance.now(); p.classList.remove('pop'); void p.offsetWidth; if (n > from) p.classList.add('pop');
      const step = (t) => { const k = Math.min(1, (t - t0) / 900); shownDust = Math.round(from + (n - from) * (1 - (1 - k) ** 3)); el.textContent = shownDust.toLocaleString('fr-FR'); if (k < 1) dustRaf = requestAnimationFrame(step); }; dustRaf = requestAnimationFrame(step); }
  }
  const d = $('#b-daily small'); if (d && daily) { d.textContent = daily.done ? 'Réussi aujourd\'hui' : 'Nouveau défi'; if (live) live.style.display = daily.done ? 'none' : ''; }
  deckTexts(); evUpdate();
}
