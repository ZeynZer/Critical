import {milestones} from './stellar.js';

const icon = '<svg aria-hidden="true" viewBox="0 0 32 40"><path fill="currentColor" d="M17 1C19 12 3 14 3 26a13 13 0 0 0 26 0c0-6-3-10-5-12 0 4-2 6-3 6C25 11 21 4 17 1Z"/><path fill="#fff3cd" d="M16 36c-10-3-2-12 1-15-1 6 10 10-1 15Z"/></svg>';
const colors = ['#ffc66c','#ff8954','#69dfff','#bd93ff','#ffe38b','#ff88be','#968aff','#e9fcff'];
export function mountFlame(opts) {
  const button = document.createElement('button');
  button.className = 'gl hm-flame hm-in';
  button.innerHTML = icon + '<b></b>';
  const profile = document.createElement('button');
  profile.className = 'fl-profile';
  document.querySelector('#rk-edit .ed-body')?.prepend(profile);
  function update() {
    const {count=1,record=0} = opts.flame() || {};
    const index = milestones.reduce((n,m,i) => m[0] <= count ? i : n, 0);
    document.documentElement.style.setProperty('--fire',colors[index]);
    document.documentElement.dataset.halo = record >= 365 ? 'galaxy' : record >= 100 ? 'void' : record >= 30 ? 'sun' : '';
    button.querySelector('b').textContent = count;
    profile.textContent = milestones[index][1] + ' · ' + count + (count === 1 ? ' jour' : ' jours') + '  ›';
    button.setAttribute('aria-label','Série de connexion, ' + count + ' jours');
  }
  button.onclick = profile.onclick = event => {
    const f = opts.flame();
    if (!f) return;
    opts.sfx(); opts.track('streak_open',1);
    const origin = event.currentTarget;
    const modal = document.createElement('div');
    modal.id = 'flame-panel'; modal.className = 'modal on';
    modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true');
    modal.setAttribute('aria-label','Série de connexion');
    const days = Array.from({length:7},(_,i) => {
      const d = new Date(f.day + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate()+i-6);
      const on = f.recent.includes(d.toISOString().slice(0,10));
      return '<span class="'+(on?'lit':'')+'">'+ 'DLMMJVS'[d.getUTCDay()] + '<i>' + (on?'✓':'·') + '</i></span>';
    });
    const next = milestones.find(m => m[0] > f.record);
    modal.innerHTML = `<div class="card glass">
      ${icon}<h2>${f.count} jour${f.count>1?'s':''} de suite</h2>
      <p>Record personnel · ${f.record} j</p>
      <div class="fl-week">${days.join('')}</div>
      <p>${f.shield?'Protection disponible pour un jour manqué.':'Chaque série de 7 jours protège un jour manqué. Une seule protection en réserve.'}</p>
      ${next?'<progress value="'+f.count+'" max="'+next[0]+'"></progress>':''}
      <div class="fl-gifts">${milestones.map(([n,,gift]) => '<div class="'+(f.record>=n?'lit':'')+'"><b>J'+n+'</b>'+gift+(f.record>=n?' ✓':'')+'</div>').join('')}</div>
      <small>Chaque palier est offert une seule fois.</small>
      <button class="big primary" id="flame-close">Fermer</button></div>`;
    const close = () => { modal.remove(); origin.focus({preventScroll:true}); };
    modal.onclick = e => { if (e.target === modal || e.target.id === 'flame-close') close(); };
    modal.onkeydown = e => { if (e.key === 'Escape') close(); if (e.key === 'Tab') e.preventDefault(); };
    document.body.append(modal);
    modal.querySelector('button').focus({preventScroll:true});
  };
  return {button,update};
}
