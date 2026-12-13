PP.screens.options = function () {
  const { t } = PP, { esc, timeSelects } = PP.ui;
  const st = PP.store.state;
  return `<h1 class="title">${t('nav.options')}</h1>
    <div class="card form"><label class="label" for="s-name">${t('s.name')}</label>
      <input id="s-name" type="text" maxlength="30" autocomplete="given-name" value="${esc(st.name)}" placeholder="${esc(t('welcome.namePh'))}"></div>
    <div class="card form"><div class="sunny-row">${PP.art.sunflower()}<p>${t('tour.about')}</p></div><button class="btn btn-primary" data-action="tour">${t('tour.start')}</button></div>
    <div class="card form"><span class="label">${t('s.lang')}</span><div class="langs">${PP.i18n.list().map((l) =>
      `<button class="lang" data-action="lang" data-lang="${l.code}" aria-pressed="${l.code === st.lang}">${l.name}</button>`).join('')}</div></div>
    <div class="card form"><span class="label">${t('s.theme')}</span><div class="langs">${['auto', 'light', 'dark'].map((m) =>
      `<button class="lang" data-action="theme" data-theme-mode="${m}" aria-pressed="${m === st.theme}">${t('theme.' + m)}</button>`).join('')}</div></div>
    <div class="card form"><span class="label">${t('s.sound')}</span><button class="btn btn-soft" data-action="sound">${PP.art.icon(st.sound ? 'sound' : 'mute')}<span>${t(st.sound ? 'sound.on' : 'sound.off')}</span></button></div>
    <div class="card form"><span class="label">${t('s.time')}</span>${timeSelects('s', st.time)}</div>
    <div class="card form tip"><div class="tip-pal">${PP.art.mascot('party')}</div><h2>${t('s.points')}</h2>
      <ul><li>${t('s.p1')}</li><li>${t('s.p2')}</li><li>${t('s.p3')}</li><li>${t('s.p5')}</li></ul><p class="muted">${t('s.p4')}</p></div>
    <div class="card form"><h2>${t('s.data')}</h2><p class="muted">${t('s.dataText')}</p>
      <button class="btn btn-danger" data-action="reset">${t('s.reset')}</button></div>`;
};
