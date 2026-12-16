// Affiches de Critical : géométrie orbitale, encres superposées, grain d'impression.
// Ces illustrations de menu sont indépendantes des sprites jouables.
const TAU = 2 * Math.PI;
const ink = '#080f20';
const cream = '#fff2d6';
let paper;
function grain(ctx, w, h, rand) {
  if (!paper) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const pen = tile.getContext('2d'), pixels = pen.createImageData(192, 192);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const col = rand() > 0.53 ? 255 : 0;
      pixels.data.set([col, col, col, Math.round(rand() * (col ? 20 : 49))], i);
    }
    pen.putImageData(pixels, 0, 0);
    paper = tile;
  }
  ctx.fillStyle = ctx.createPattern(paper, 'repeat'); ctx.fillRect(0, 0, w, h);
}

export function printArt(kind) {
  const full = kind === 'social' || kind === 'missions';
  const w = full ? 400 : 175, h = full ? 360 : 100;
  const canvas = document.createElement('canvas');
  canvas.width = w * 2; canvas.height = h * 2;
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d');
  g.scale(2, 2);
  let seed = 711 + kind.length * 17;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const path = (d, col, width) => {
    const p = new Path2D(d);
    if (width) { g.strokeStyle = col; g.lineWidth = width; g.stroke(p); }
    else { g.fillStyle = col; g.fill(p); }
  };
  const oval = (x, y, rx, ry, col, stroke, from = 0, to = TAU) => {
    g.beginPath(); g.ellipse(x,y,rx,ry,0,from,to);
    if (stroke) { g.strokeStyle = col; g.lineWidth = stroke; g.stroke(); }
    else { g.fillStyle = col; g.fill(); }
  };
  const dot = (x, y, r, col) => oval(x,y,r,r,col);
  const grad = (y1, y2, ...colors) => {
    const v = g.createLinearGradient(0,y1,0,y2);
    colors.forEach((c,i) => v.addColorStop(i / (colors.length - 1),c));
    return v;
  };
  const planet = (x, y, r, colors, tilt, bands = true) => {
    g.save(); g.translate(x, y); g.rotate(tilt);
    dot(0,0,r,grad(-r,r,...colors)); g.clip();
    if (bands) for (let i = 0; i < 76; i++) {
      const b = (random()*2-1)*r;
      g.globalAlpha = 0.04 + random() * 0.17;
      path('M' + -r + ' ' + b + ' Q0 ' + (b+r*0.32) + ' ' + r + ' ' + b, i%3 ? ink : cream, r * (0.003 + random()**4*0.057));
    }
    g.restore();
  };
  const sky = n => {
    for(let i=0;i<n;i++) {
      g.globalAlpha = 0.2 + random()*0.8;
      dot(random()*w, random()*h, 0.28 + random()**6 * 0.84, cream);
    }
    g.globalAlpha=1;
  };
  // Profils de montagnes. Les trois plans se découpent sur le ciel.
  function ridge(points, color, rough) {
    g.beginPath(); g.moveTo(0,h);
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1], [x1,y1]=points[i];
      for(let x=x0;x<x1;x++) {
        const f=(x-x0)/(x1-x0);
        g.lineTo(x, y0+(y1-y0)*f + rough*(random()+Math.sin(x*.31)*.4+Math.sin(x*.88)*.24));
      }
    }
    g.lineTo(w,h); g.closePath(); g.fillStyle=color;g.fill();
  }
  function antenna(x,y,s) {
    g.save();g.translate(x,y);g.scale(s,s);
    path('M-16 5L-6 -36L7 -36L15 5Z',ink);
    path('M-10 0L0 -29L10 0M-5 -14H6', '#344257',1);
    g.translate(0,-37);g.rotate(0.61);
    path('M-36 -14 Q-6 34 36 -14 Q0 -3 -36 -14', ink);
    path('M-36 -14 Q0 -4 36 -14',cream,0.9);
    path('M-32 -11L0 -33L31 -11M0 -33V-5',ink,1.3);
    dot(0,-33,2.4,ink);dot(0,-33,1.1,'#ffb080');
    g.restore();
  }
  const warm=['#fff5b7','#ffac62','#ff674f','#ad384e'];
  const ice=['#d7fff1','#6fd7de','#376398','#252956'];
  if (full) {
    const radio = kind === 'social';
    g.fillStyle = radio ? grad(40,310,ink,'#183761','#417d95','#f9b083') : grad(50,324,ink,'#22284e','#bb5461','#ffa060');
    g.fillRect(0,0,w,h); sky(235);
    if (radio) {
      g.save(); g.translate(296,183); g.rotate(-0.33);
      for(const r of [98,105,126]) oval(0,0,r,r,'#ffd9a35e',0.64);
      oval(0,0,187,27,'#f9e6c6ab',1.2);
      planet(0,0,83,warm,0);
      for(const [a,b,size] of [[191,23,1],[183,28,5],[169,32,1]]) oval(0,0,a,b,'#fbeac6d9',size,0,Math.PI);
      dot(-103,23,5,cream);
      g.restore();
      planet(193,222,22,ice,0.2,false);
      path('M6 281 Q68 163 329 77','#e6f4f987',0.8);
      dot(157,150,3.8,cream);
      ridge([[0,256],[76,271],[127,256],[182,279],[243,250],[266,258],[338,231],[400,251]],'#485785',4);
      ridge([[0,268],[58,297],[129,276],[206,300],[302,270],[400,255]],'#222e53',4);
      ridge([[0,284],[55,276],[126,284],[196,314],[259,327],[400,283]],ink,3);
      antenna(78,286,1.15);antenna(144,300,0.65);
      path('M15 280V243M23 284V265M362 302V271',ink,1.2);
      dot(15,243,1.7,'#ff9369');
    } else {
      g.save(); g.translate(314,197);g.rotate(-0.54);
      for (let i=0;i<164;i++) {
        g.rotate(TAU/164);g.fillStyle='#ffcb858f';
        g.fillRect(74,0,4 + random()**3*29,0.7);
      }
      oval(0,0,71,71,'#ffe9b0',1.3);
      planet(0,0,65,['#fff3ba','#ffbc65','#fa6954'],0.54,false);
      dot(2,-11,60,'#192041');
      oval(0,0,150,29,'#ffe2b7c9',0.9);
      dot(107,20,5,cream);g.restore();
      ridge([[0,246],[90,258],[236,237],[314,251],[400,194]],'#843752',5);
      ridge([[0,300],[108,280],[221,297],[271,254],[297,267],[400,242]],'#392444',4);
      ridge([[0,320],[118,306],[209,331],[289,295],[321,289],[364,235],[400,223]],ink,3);
      path('M364 248V208',ink,2);path('M365 208l21 6 -21 7Z','#ff845d');
      const shade=g.createLinearGradient(0,0,286,0);
      shade.addColorStop(0,ink);shade.addColorStop(0.4,'#080f20dd');shade.addColorStop(1,'#080f2000');
      g.fillStyle=shade;g.fillRect(0,0,w,h);
    }
  } else {
    sky(66);
    g.translate(101,50);
    if(kind==='play'){
      g.rotate(-0.32);
      for(let i=0;i<19;i++)oval(0,0,34+i*0.45,34+i*0.45,i%2?'#ff8b67':'#e04b65',0.48);
      dot(0,0,31,cream);dot(0,0,29,'#090d1d');
      for(let i=0;i<12;i++)oval(0,0,72-i*1.35,7+i*0.48,i%3?'#ffc588':'#fe725f',0.9,0,Math.PI);
    } else if(kind==='shaker') {
      g.rotate(-0.46);planet(0,0,31,ice,0);
      for(let i=0;i<3;i++)for(const dir of [-1,1]) {
        g.save();g.scale(dir,1);
        path('M'+(33+i*7)+' -21q15 21 0 42','#9deade',2-i*0.4);g.restore();
      }
    } else if(kind==='blitz') {
      g.rotate(-0.53);
      for(let i=0;i<22;i++) {
        const y=random()*47-24;g.fillStyle=i%3?'#ffbc5f':cream;
        g.fillRect(-18-random()*70,y,68,0.6+random()*1.5);
      }
      planet(18,0,26,['#fff3af','#ffaf49','#f14239'],0,false);
      path('M26 -22L3 4H18L10 21L36 -5H20Z',cream);
    } else if(kind==='daily') {
      for(let i=0;i<56;i++) {g.rotate(TAU/56);g.fillStyle='#f9c178';g.fillRect(32,0,i%4?5:12,1.5);}
      dot(0,0,28,'#ffbd67');dot(1,-6,25,'#271b37');
    } else if(kind==='duel') {
      planet(-25,7,24,warm,0.22);planet(25,-7,24,ice,-0.36);
      path('M-16 41L16 -41',cream,1.5);
      oval(0,0,68,12,'#fff5',0.8);
    } else {
      g.rotate(-0.3);
      for(let i=0;i<4;i++)oval(0,0,20+i*14,9+i*9,'#d7c6ff8c',0.9);
      planet(0,0,16,['#ffdfec','#c88aff','#546dc0'],0.2);
      dot(0,-26,4,cream);dot(48,22,7,'#64ceca');dot(-33,0,5,'#ff916e');
    }
    g.setTransform(2,0,0,2,0,0);
  }
  // Le grain reste sur l'encre, y compris dans les vignettes transparentes.
  g.globalCompositeOperation = 'source-atop';
  grain(g,w,h,random);
  return canvas;
}

export const atlasCSS = `
/* Atlas solaire */
.hm-pg.atlas{padding:env(safe-area-inset-top,0px) 0 calc(env(safe-area-inset-bottom,0px) + 106px);gap:0;justify-content:flex-start;background:#080f20;color:#fff4de;--edge:clamp(17px,5.6vw,27px);--rule:#a8bed62b}
.hm-pg.atlas>*{max-width:510px}
.at-hero{position:relative;isolation:isolate;width:100%;height:clamp(310px,44vh,435px);padding:clamp(82px,11vh,106px) var(--edge) 0;overflow:hidden;text-align:left}
.at-hero canvas{position:absolute;inset:0;z-index:-1;width:100%;height:100%;object-fit:cover;mask-image:linear-gradient(black 80%,transparent);-webkit-mask-image:linear-gradient(black 80%,transparent)}
.at-hero h2,.hm-picker h2{color:#fff3dc;margin:0;font:900 clamp(31px,9vw,44px)/1 var(--disp);letter-spacing:-.04em}
.at-hero h2:after{content:'';display:block;width:37px;height:3px;margin-top:12px;background:#ff976d;transform:skewX(-30deg)}
.hm-pg.atlas .at-row{display:flex;align-items:center;gap:14px;width:calc(100% - var(--edge)*2);max-width:calc(510px - var(--edge)*2);padding:0 2px;height:clamp(76px,10.3vh,98px);text-align:left;border-bottom:1px solid var(--rule)}
.at-row .hm-sbi{width:42px;height:44px;background:none;border:0}
.at-row .hm-ic{width:32px;height:32px;stroke:#ffac80;stroke-width:1.55}
.at-row .hm-t{font:800 clamp(15px,4.35vw,19px)/1.2 var(--disp);letter-spacing:0;color:#fff3dc}
.at-row .hm-tx{gap:6px}
.at-row .hm-tx small{font:500 13px/1.3 var(--font);color:#afbcd3;white-space:normal}
.at-row .hm-chev{width:17px;color:#c7cfe0;stroke:currentColor}
.at-row:active,.hm-choice:active{background-color:#ffffff0d}
.at-stats{display:flex;justify-content:space-between;padding:24px var(--edge) 5px;text-align:left}
.at-stats div{display:grid;gap:5px}
.at-stats small{font:600 11px var(--font);color:#adbad3}
.at-stats b{font:800 clamp(14px,4.2vw,19px) var(--disp);color:#8fdbdc}
.hm-picker{margin:auto;box-sizing:border-box;border:0;max-width:none;max-height:none;width:min(100%,500px);height:min(100%,960px);padding:calc(env(safe-area-inset-top,0px) + 18px) clamp(18px,5vw,26px) calc(env(safe-area-inset-bottom,0px) + 14px);background:#080f20;color:#fdf0dc;overscroll-behavior:contain}
.hm-picker[open]{display:flex;flex-direction:column}
.hm-picker::backdrop{background:#050917eb}
.hm-picker header{display:flex;flex:none;align-items:center;justify-content:space-between;gap:10px;padding-bottom:18px}
.hm-picker h2{font-size:clamp(23px,6.6vw,31px)}
.hm-dismiss{height:44px;width:44px;border:1px solid #e4e6f440;border-radius:50%;display:grid;place-items:center}
.hm-dismiss .hm-ic{width:22px;height:22px}
.hm-grid{display:grid;flex:1;grid-template-rows:repeat(6,minmax(74px,1fr))}
.hm-choice{display:flex;align-items:center;position:relative;text-align:left;border-top:1px solid #d5e0ff29;gap:12px;isolation:isolate}
.hm-choice canvas{position:absolute;right:-4%;width:48%;max-height:92%;object-fit:contain;z-index:-1;mask-image:linear-gradient(90deg,transparent,black 14%,black 95%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,black 14%,black 95%,transparent)}
.hm-choice .hm-ic{width:20px;height:20px;stroke:#ffad7d}
.hm-choice[aria-pressed=false] .hm-ic{opacity:0}
.hm-choice[aria-pressed=false]::before{content:'';position:absolute;left:6px;width:6px;height:6px;border-radius:50%;border:1px solid #7991ad}
.hm-choice b{display:block;font:800 clamp(15px,4.55vw,21px)/1.25 var(--disp)}
.hm-choice[aria-pressed=true] b{color:#ffb787}
.hm-choice small{display:block;margin-top:5px;font:500 clamp(12px,3.38vw,14px)/1.2 var(--font);color:#b9c6d9}
.hm-choice:focus-visible,.at-row:focus-visible,.chp button:focus-visible{outline:2px solid #ffb987;outline-offset:-2px}
/* Communauté et dialogues associés */
#rk .hub-in,#rk-edit .ed-in{background:#080f20;color:#fff3dc}
#rk .hub-in::before{background:radial-gradient(ellipse at 82% -75%,#9c5348,transparent 68%)}
#rk .hub-t h2{color:#fff3dc;background:none;letter-spacing:-.04em;font-size:clamp(20px,6.6vw,28px)}
#rk .hub-tabs{padding:0;border:0;border-bottom:1px solid #a8bed643;border-radius:0;background:none}
#rk .hub-tabs button{height:44px;font:700 13px var(--font);letter-spacing:0;border-radius:0;color:#afbdd2}
#rk .hub-tabs button.on{background:none;color:#ffb27b;box-shadow:inset 0 -3px currentColor}
#rk .rk-row{border:0;border-bottom:1px solid #a8bed62b;background:none;margin:0;border-radius:0;padding:12px 4px}
#rk .rk-row.me{background:#a5e3d812}
#rk .hub-dock{background:#101a30}
#rk-me b{color:#a5e3d8}
#rk-name,#rk-ask #rk-ok{border-radius:11px;background:#ffb27b;color:#261629;box-shadow:none}
:is(#rk-prof,#rk-ask,#mn-m-duel) .card{background:#0d162a;border:1px solid #afbdd240;border-radius:19px;color:#fff3dc}
:is(#rk-prof,#rk-ask,#mn-m-duel) .card::before{display:none}
:is(#mn-m-duel,#rk-ask) .card h2{color:#fff3dc;background:none;letter-spacing:-.03em}
#mn-m-duel .big{border-radius:11px}
#mn-m-duel .big.primary{color:#fff4de;background:#1a293f;box-shadow:none;border:1px solid #a8bed63a}
#mn-m-duel .big.primary span{color:#ffb27b}
#mn-m-duel .big.primary small{color:#b9c6d9}
@media(max-height:710px){.at-hero{height:clamp(235px,40vh,285px);padding-top:76px}.at-hero h2{font-size:29px}.at-row .hm-tx small{font-size:12px}.hm-pg.atlas .at-row{height:69px;gap:10px}.at-stats{padding-top:16px}.hm-picker header{padding-bottom:10px}}
@media(max-height:620px){
.hm-pg.atlas>.at-hero{height:clamp(196px,37vh,225px)}
.hm-pg.atlas .at-row{height:65px}
.at-stats{padding-top:12px}
.hm-picker{padding-top:calc(env(safe-area-inset-top,0px) + 8px)}.hm-choice{gap:7px}.at-row .hm-sbi{width:35px}}
`;
