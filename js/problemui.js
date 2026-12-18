import {board,shoot,levels,chapters,STEPS,HEIGHT} from './problems.js';
import {step,TIERS,DROP_Y,GLASS_RADIUS,clampX} from './fusion.js';
import {createMergeFX} from './mergefx.js';
import {makeVessel} from './scenery.js';
import {enableDismiss} from './motion.js';
import * as A from './audio.js';

const pad = n => String(n).padStart(2,'0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const icons = {
  back:'M15 5l-7 7 7 7', undo:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  retry:'M4 10a8 8 0 1 1 1 7M4 4v6h6', hint:'M9 21h6M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Z',
  tick:'M5 12l5 5 9-10',lock:'M6 10h12v10H6ZM9 10V7a3 3 0 1 1 6 0v3'
};
const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';

export function openProblems(api) {
  if (document.getElementById('problem')) return;
  const root=document.createElement('dialog');
  root.id='problem';
  root.setAttribute('aria-label','Problème');
  root.innerHTML=`
    <header><button class="pr-back" aria-label="Retour à l’accueil">${icon('back')}</button>
      <b>Problème</b><small>BÊTA</small></header>
    <nav><button data-tab="play">Jouer</button><button data-tab="progress">Progression</button></nav>
    <section class="pr-game">
      <div class="pr-level"><span></span><strong></strong></div>
      <div class="pr-goal"><div class="pr-target"></div><div class="pr-queue"></div></div>
      <div class="pr-field"><canvas tabindex="0" aria-label="Cuve. Flèches pour viser, Entrée pour lâcher."></canvas>
        <div class="pr-result" hidden role="status"></div>
      </div>
      <p class="pr-note" role="status"></p>
      <footer><button data-action="undo">${icon('undo')}Annuler</button>
        <button data-action="hint">${icon('hint')}Indice</button>
        <button data-action="retry">${icon('retry')}Rejouer</button></footer>
    </section>
    <section class="pr-progress" hidden></section>`;
  document.body.append(root);
  const el=s=>root.querySelector(s);
  const game=el('.pr-game'), progress=el('.pr-progress'), result=el('.pr-result');
  const cv=el('.pr-field canvas'), ctx=cv.getContext('2d'), note=el('.pr-note');
  const undo=el('[data-action=undo]'),hint=el('[data-action=hint]');
  const unit=36, margin=14, width=10*unit, height=HEIGHT*unit;
  const scale=Math.min(devicePixelRatio,2);
  cv.width=(width+2*margin)*scale; cv.height=(height+2*margin)*scale;
  ctx.scale(scale,scale);
  const vessel=makeVessel(width+8,height+8,scale);
  const sprites=new Map(), fx=createMergeFX();
  const box={x:margin,y:margin,w:width,h:height,u:unit};
  const light=(navigator.hardwareConcurrency||4)<=4;
  function sprite(t) {
    if (!sprites.has(t)) {
      const c=document.createElement('canvas');
      api.paint(c,String(t),160,false,true);
      sprites.set(t,c);
    }
    return sprites.get(t);
  }
  function thumbnail(t) {
    const c=document.createElement('canvas');
    c.setAttribute('aria-label',api.name(t));
    api.paint(c,String(t),44,false,true);
    return c;
  }
  let index,level,g,aimX,selected,history,shots,remaining,raf,last,carry,timer,won,aiming;
  let completed=Math.min(levels.length,Math.max(0,api.done()|0));
  function orb(t,x,y,r,angle=0) {
    if (!r) return;
    const size=r/.36;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(sprite(t),-size/2,-size/2,size,size);
    ctx.restore();
  }
  function paint() {
    ctx.clearRect(0,0,width+margin*2,height+margin*2);
    vessel(ctx,margin-4,margin-4);
    ctx.save();ctx.translate(margin,margin);ctx.scale(unit,unit);
    ctx.lineCap='round';
    for (const [x,y,x2,y2] of level.glass) {
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y2-y,x2-x));
      const r=GLASS_RADIUS, shine=ctx.createLinearGradient(0,-r,0,r);
      for(const [a,c] of [[0,'#fff'],[.24,'#96edff'],[.48,'#408ad68a'],[.84,'#956ae696'],[1,'#e1cfff']]) shine.addColorStop(a,c);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.hypot(x2-x,y2-y),0);
      ctx.strokeStyle='#7adaff30';ctx.lineWidth=.4;ctx.stroke();
      ctx.strokeStyle=shine;ctx.lineWidth=2*r;ctx.stroke();
      ctx.restore();
    }
    if (!remaining && !won && g.pool.length) {
      const tier=g.pool[selected], r=TIERS[tier].r;
      const x=clampX({k:'c',tier},aimX);
      ctx.lineWidth=.035;ctx.setLineDash([.06,.16]);ctx.strokeStyle='#e7eaff7d';
      // Arrêter le guide au premier contact. Le joueur anticipe la déviation.
      let end=HEIGHT-r;
      for(const b of g.bodies) {
        const d=(b.r+r)**2-(b.x-x)**2;
        if(d>0) end=Math.min(end,b.y-Math.sqrt(d));
      }
      for(const [x1,y1,x2,y2] of level.glass) {
        const dx=x2-x1,dy=y2-y1;
        for(let y=DROP_Y;y<end;y+=.04) {
          const u=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));
          if((x-x1-u*dx)**2+(y-y1-u*dy)**2<=(r+GLASS_RADIUS)**2){end=y;break;}
        }
      }
      ctx.beginPath();ctx.moveTo(x,DROP_Y+r);ctx.lineTo(x,end);ctx.stroke();ctx.setLineDash([]);
      orb(tier,x,DROP_Y,r);
    }
    for (const b of g.bodies) orb(b.tier,b.x,b.y,b.r*fx.scale(b.id),b.ang);
    ctx.restore();
    fx.draw(ctx,box,(b,x,y,k,angle)=>orb(b.tier,x,y,b.r*unit*k,angle));
  }
  function update() {
    const count=g.pool.length;
    const queue=el('.pr-queue');
    queue.innerHTML='<small>'+count+' coup'+(count===1?'':'s')+' restant'+(count===1?'':'s')+'</small>';
    const row=document.createElement('div');
    g.pool.forEach((tier,i)=>{
      const button=document.createElement('button');
      button.setAttribute('aria-label','Choisir '+api.name(tier));
      button.setAttribute('aria-pressed',String(i===selected));
      button.disabled=won;
      button.append(thumbnail(tier));
      button.onclick=()=>{
        selected=i;
        for (const b of row.children) b.setAttribute('aria-pressed',String(b===button));
        note.textContent=api.name(tier)+' · Glisse pour viser, relâche pour lâcher.';
        paint();
      };
      row.append(button);
    });
    queue.append(row);
    undo.disabled=!history.length || won;
    hint.disabled=!!remaining || won;
    result.hidden=!won && (remaining>0 || count>0);
    if(!result.hidden) {
      const final=index===levels.length-1;
      result.innerHTML=won ? '<b>'+api.name(level.target)+' !</b><span>'+(final?'Tous les niveaux sont résolus':'Niveau suivant · '+levels[index+1].name)+'</span>'
        : '<b>Plus de coups</b><button>Réessayer</button>';
      if(!won) result.querySelector('button').onclick=()=>start(index);
    }
    note.textContent=won?'Niveau résolu':remaining?'':!count?'Annule un coup ou demande un indice.':
      !index?'Déclenche une cascade pour réunir les deux soleils.':
      count>1?'Choisis un astre, puis vise librement dans la cuve.':'Quel appui faut-il faire disparaître ?';
    paint();
  }
  function advance() {
    if (index===levels.length-1) showProgress();
    else start(index+1);
  }
  function frame(now) {
    if (game.hidden || !root.open) return;
    carry+=Math.min(64,now-last)*.12;
    last=now;
    while (carry>=1 && remaining) {
      step(g);carry--;remaining--;
      for(const e of g.ev) if(e.t==='merge') {
        note.textContent=g.fusions+' fusion'+(g.fusions===1?'':'s')+' · '+api.name(e.tier);
        fx.start(e,g.t,api.color(e.tier),TIERS[e.tier].r,{light,reduced:reduced.matches,fast:false});
        A.fuse(Math.min(2,Math.floor(e.tier/3)),e.chain);
      }
      g.ev.length=0;
    }
    fx.tick(g.t,g.bodies);
    if (remaining) {paint();raf=requestAnimationFrame(frame);return;}
    fx.clear();
    won=g.maxTier>=level.target;
    if (won) {
      completed=Math.max(completed,index+1);
      api.save(completed);
      api.track('problem_win',index+1);
      A.win();
      timer=setTimeout(advance,1250);
    } else if (shots.length===level.queue.length) api.track('problem_miss',index+1);
    update();
  }
  function fire() {
    if (remaining || won || shots.length>=level.queue.length || game.hidden) return;
    const before=JSON.stringify(g);
    const tier=g.pool[selected];
    if(!shoot(g,level,aimX,selected)) return;
    history.push(before);
    shots.push({x:g.log.at(-1)/1000,tier,selected});
    selected=0;
    A.ui();fx.clear();remaining=STEPS;carry=0;last=performance.now();
    update();raf=requestAnimationFrame(frame);
  }
  function stop() {
    cancelAnimationFrame(raf);clearTimeout(timer);aiming=null;
  }
  function tabs(show) {
    game.hidden=show;progress.hidden=!show;
    for(const b of root.querySelectorAll('nav button')) b.setAttribute('aria-pressed',String((b.dataset.tab==='progress')===show));
  }
  function start(i) {
    stop();tabs(false);
    index=i;level=levels[i];g=board(level);aimX=5;selected=0;
    history=[];shots=[];fx.clear();remaining=0;won=false;
    el('.pr-level span').textContent='NIVEAU '+pad(i+1)+' / '+levels.length;
    el('.pr-level strong').textContent=level.name;
    const goal=el('.pr-target');
    goal.innerHTML='<div><small>À créer</small><b>'+api.name(level.target)+'</b></div>';
    goal.prepend(thumbnail(level.target));
    api.track('problem_start',i+1);
    update();
  }
  function showProgress() {
    stop();tabs(true);
    progress.innerHTML='<h2>'+completed+' / '+levels.length+' niveaux résolus</h2><progress max="'+levels.length+'" value="'+completed+'"></progress>';
    chapters.forEach((name,i)=>{
      const h=document.createElement('h3');
      h.textContent=pad(i+1)+'  ·  '+name;
      progress.append(h);
      levels.slice(i*4,i*4+4).forEach((l,j)=>{
        const n=i*4+j, b=document.createElement('button');
        b.disabled=n>completed;
        b.innerHTML='<span>'+pad(n+1)+'</span><b>'+l.name+'</b><small>'+l.queue.length+' coup'+(l.queue.length>1?'s':'')+'</small>'+
          (n<completed?icon('tick'):b.disabled?icon('lock'):'<strong>Jouer</strong>');
        b.setAttribute('aria-label',l.name+(b.disabled?', verrouillé':n<completed?', résolu':', jouer'));
        b.onclick=()=>start(n);progress.append(b);
      });
    });
    progress.scrollTop=0;
    if (completed>=4) progress.querySelectorAll('button')[Math.min(completed,levels.length-1)].scrollIntoView({block:'center'});
  }
  el('[data-tab=progress]').onclick=showProgress;
  el('[data-tab=play]').onclick=()=>{
    if(!game.hidden) return;
    if(won) return start(Math.min(index+1,levels.length-1));
    tabs(false);update();
    if(remaining){last=performance.now();raf=requestAnimationFrame(frame);}
  };
  el('[data-action=retry]').onclick=()=>start(index);
  undo.onclick=()=>{
    if(!history.length || won) return;
    stop();g=JSON.parse(history.pop());
    const previous=shots.pop();
    aimX=previous.x;selected=previous.selected;remaining=0;fx.clear();update();
  };
  hint.onclick=()=>{
    if(!g.pool.length || shots.some((s,i)=>s.tier!==level.queue[i] || Math.abs(s.x-level.hint[i])>.4)) {
      note.textContent='Annule le dernier coup pour suivre l’indice.';
      return;
    }
    const i=shots.length, x=level.hint[i];
    const side=x<2?'près du bord gauche':x<4?'à gauche':x<6?'au centre':x<8?'à droite':'près du bord droit';
    note.textContent=api.name(level.queue[i])+' · Cherche un point d’appui '+side+'.';
  };
  function aim(e) {
    const box=cv.getBoundingClientRect();
    if (e.clientX<box.left-6 || e.clientX>box.right+6 || e.clientY<box.top-40 || e.clientY>box.bottom+8) {
      aiming=null;note.textContent='Geste annulé · Aucun coup utilisé.';return;
    }
    aimX=clampX({k:'c',tier:g.pool[selected]}, ((e.clientX-box.left)/box.width*(width+2*margin)-margin)/unit);
    paint();
  }
  cv.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0 || remaining || won || !result.hidden) return;
    aiming=e.pointerId;cv.setPointerCapture(aiming);aim(e);
  };
  cv.onpointermove=e=>{if(aiming===e.pointerId) aim(e);};
  cv.onpointerup=e=>{
    if(aiming!==e.pointerId) return;
    aim(e);if(aiming===null) return;
    aiming=null;fire();
  };
  cv.onlostpointercapture=cv.onpointercancel=()=>{aiming=null;};
  cv.onkeydown=e=>{
    if(remaining || won || !g.pool.length) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();const delta=(e.key==='ArrowRight'?1:-1)*(e.shiftKey ? .02 : .1);
      aimX=clampX({k:'c',tier:g.pool[selected]},aimX+delta);paint();
    } else if(!e.repeat && (e.key==='Enter'||e.key===' ')) {e.preventDefault();fire();}
  };
  el('.pr-back').onclick=()=>root.close();
  root.onclose=()=>{
    stop();root.remove();document.documentElement.classList.remove('mn-open');api.refresh();
  };
  document.documentElement.classList.add('mn-open');
  root.showModal();
  enableDismiss(root);
  start(Math.min(completed,levels.length-1));
  if(completed===levels.length) showProgress();
}
