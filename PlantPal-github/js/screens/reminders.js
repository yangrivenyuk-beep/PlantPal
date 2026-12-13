PP.screens.reminders = function () {
  const { t } = PP, { esc, date, picture, waterButton, empty } = PP.ui;
  const st = PP.store.state, L = PP.logic, N = PP.notify;
  const groups = { overdue: [], today: [], week: [], later: [] };
  [...st.plants].sort((a, b) => L.status(a).diff - L.status(b).diff || (a.time || st.time).localeCompare(b.time || st.time)).forEach((p) => {
    const d = L.status(p).diff;
    groups[d < 0 ? 'overdue' : d === 0 ? 'today' : d <= 7 ? 'week' : 'later'].push(p);
  });
  const mode = N.mode();
  const key = mode === 'unsupported' ? 'n.unsupported' : N.denied() ? 'n.denied' : N.active() ? (mode === 'native' ? 'n.native' : 'n.web') : 'n.off';
  const toggle = mode === 'unsupported' || N.denied() ? '' :
    `<button class="btn ${N.active() ? 'btn-soft' : 'btn-primary'} wide" data-action="notify">${t(N.active() ? 'n.disable' : 'n.enable')}</button>`;
  const row = (p) => `<li><button class="row-open" data-action="open" data-id="${p.id}"><span class="thumb">${picture(p)}</span>
      <span><b>${esc(p.name)}</b><small>${date(L.status(p).next)}, ${p.time || st.time}</small><small>${t('d.every', { n: p.interval })}</small></span></button>${waterButton(p, true)}</li>`;

  return `${PP.ui.segments('reminders')}<h1 class="title">${t('nav.reminders')}</h1>
    <div class="card notice"><div class="notice-pal">${PP.art.mascot(N.active() ? 'happy' : 'thirsty')}</div><div><h2>${t('n.title')}</h2><p>${t(key)}</p></div>${toggle}</div>
    ${st.plants.length ? Object.entries(groups).filter(([, l]) => l.length).map(([k, l]) =>
      `<h2 class="section ${k === 'overdue' ? 'late' : ''}">${t('r.' + k)}</h2><ul class="card list">${l.map(row).join('')}</ul>`).join('')
    : empty(t('r.empty'), t('r.emptyText'))}`;
};
