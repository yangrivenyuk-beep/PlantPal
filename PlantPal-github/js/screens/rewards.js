PP.screens.rewards = function () {
  const { t } = PP;
  const st = PP.store.state, P = PP.progress, L = PP.logic;
  const lvl = P.level(st.points), streak = P.streak(st), today = L.today();
  const days = new Set(st.days);
  const wd = new Intl.DateTimeFormat(PP.i18n.locale(), { weekday: 'short' });
  const week = Array.from({ length: 7 }, (_, i) => L.addDays(today, i - 6));
  const got = P.AWARDS.filter((a) => st.awards[a.id]).length;

  return `<h1 class="title">${t('nav.rewards')}</h1>
    <div class="card level-card">${PP.art.mascot('party')}<p class="lvl-big">${t('level.n', { n: lvl.n })}</p><h2>${t('level.title' + lvl.title)}</h2>
      <span class="meter" role="progressbar" aria-valuenow="${lvl.have}" aria-valuemax="${lvl.of}"><i style="width:${(100 * lvl.have) / lvl.of}%"></i></span>
      <p class="muted">⭐ ${st.points} · ${t('level.toNext', { n: lvl.of - lvl.have })}</p></div>
    <div class="card form"><h2>🔥 ${t('streak.label', { n: streak })}</h2>
      <ol class="week">${week.map((d) => `<li class="${days.has(d) ? 'on' : ''} ${d === today ? 'today' : ''}"><i>${days.has(d) ? '✓' : ''}</i><span>${wd.format(L.parse(d))}</span></li>`).join('')}</ol>
      <p class="muted">${t('streak.how')}</p></div>
    <h2 class="section">${t('a.title')} <span class="chip">${got}/${P.AWARDS.length}</span></h2>
    <ul class="awards">${P.AWARDS.map((a) => {
      const done = !!st.awards[a.id], v = Math.min(a.goal, done ? a.goal : a.value(st));
      return `<li class="card award ${done ? 'done' : ''}" data-award="${a.id}"><span class="badge" aria-hidden="true">${a.icon}</span>
        <span class="award-text"><b>${t('a.' + a.id)}</b><small>${t('a.' + a.id + 'D')}</small>
          <span class="meter"><i style="width:${(100 * v) / a.goal}%"></i></span><small>${done ? '✓ ' + t('a.done') : `${v} / ${a.goal}`}</small></span>
        <span class="chip chip-today">+${a.points}</span></li>`;
    }).join('')}</ul>`;
};
