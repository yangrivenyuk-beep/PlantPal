/* Запуск, навигация и действия. */
(async function () {
  const { t, store, ui, logic } = PP;
  const { $ } = ui;
  const TABS = ['home', 'plants', 'games', 'reminders', 'rewards', 'options'];
  const GARDEN = ['home', 'plants', 'reminders'];
  let tab = 'home';

  await store.load();
  await PP.notify.init();
  const bests = store.state.games.best;
  if (bests.catch != null) { bests['catch-normal'] ??= bests.catch; delete bests.catch; }
  if (bests.memory != null) { bests['memory-easy'] ??= bests.memory; delete bests.memory; }
  const guess = (navigator.language || 'ru').slice(0, 2);
  PP.i18n.set(store.state.lang || (['ru', 'uk', 'en'].includes(guess) ? guess : 'en'));

  function nav() {
    const item = (k, ic, label, on) => `<a href="#${k}" ${on ? 'aria-current="page"' : ''}>${PP.art.icon(ic)}<span>${t(label)}</span></a>`;
    $('#nav').setAttribute('aria-label', t('nav.label'));
    $('#nav').innerHTML = item('home', 'plants', 'nav.garden', GARDEN.includes(tab)) + item('games', 'game', 'nav.games', tab === 'games') +
      item('rewards', 'medal', 'nav.rewards', tab === 'rewards') + item('options', 'gear', 'nav.options', tab === 'options');
    const fab = $('#fab');
    fab.hidden = !GARDEN.includes(tab);
    fab.innerHTML = PP.art.icon('plus');
    fab.setAttribute('aria-label', t('plant.add'));
  }

  /* Всплывающие карточки новых достижений, по очереди. */
  const queue = [];
  let showing = false;
  function celebrate() {
    queue.push(...PP.progress.take());
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift(), el = $('#award');
    el.innerHTML = `<span class="badge">${a.icon}</span><span><small>${t('a.new')}</small><b>${t('a.' + a.id)}</b></span><span class="chip chip-today">+${a.points}</span>`;
    el.hidden = false;
    setTimeout(() => { el.hidden = true; showing = false; celebrate(); }, 2600);
  }

  function render(animate) {
    if (!store.state.lang) return welcome();
    const view = $('#view');
    PP.theme.apply(store.state.theme);
    view.classList.toggle('enter', !!animate);
    view.dataset.tab = tab;
    view.innerHTML = PP.screens[tab]();
    $('#nav').hidden = false;
    nav();
    const banner = $('#banner');
    banner.hidden = !store.failed; banner.textContent = store.failed ? t('err.save') : '';
    const name = $('#s-name');
    if (name) {
      name.addEventListener('input', () => { store.state.name = name.value.trim(); });
      name.addEventListener('change', () => { store.save(); });
      for (const id of ['#s-h', '#s-m']) $(id).addEventListener('change', () => { store.state.time = `${$('#s-h').value}:${$('#s-m').value}`; store.save(); ui.toast(t('toast.saved')); });
    }
  }

  function welcome() {
    $('#nav').hidden = true;
    $('#fab').hidden = true;
    PP.theme.apply(store.state.theme);
    const typed = $('#w-name')?.value ?? store.state.name;
    $('#view').innerHTML = `<div class="welcome">
      <p class="brand">PlantPal</p>
      <div class="welcome-pal">${PP.art.mascot('happy', 'PlantPal')}</div>
      <h1>${t('welcome.title')}</h1><p>${t('slogan')}</p>
      <div class="card form"><span class="label">${t('welcome.pick')}</span><div class="langs">${PP.i18n.list().map((l) =>
        `<button class="lang" data-action="pick" data-lang="${l.code}" aria-pressed="${l.code === PP.i18n.get()}">${l.name}</button>`).join('')}</div>
        <label class="label" for="w-name">${t('welcome.name')}</label><input id="w-name" type="text" maxlength="30" autocomplete="given-name" value="${ui.esc(typed)}" placeholder="${ui.esc(t('welcome.namePh'))}">
        <button class="btn btn-primary wide" data-action="start">${t('welcome.start')}</button></div></div>`;
  }

  function water(id) {
    const p = store.plant(id);
    if (!p) return;
    const gained = logic.points(p);
    if (!gained) return;
    const before = { last: p.last, notified: p.notified };
    const s = logic.status(p);
    const stageBefore = PP.progress.stage(store.state, id).stage;
    const entry = { plantId: id, date: logic.today(), at: Date.now(), points: gained, due: s.next, kind: s.diff === 0 ? 'ontime' : s.diff < 0 ? 'late' : 'early' };
    p.last = entry.date;
    store.state.points += gained;
    store.state.log.push(entry);
    const inSheet = !$('#sheet').hidden;
    store.save();
    if (inSheet) PP.plantForm.details(id);
    ui.rain(gained);
    const bubble = $('#bubble');
    if (bubble) { bubble.textContent = t('say.thanks'); $('.pal-btn').innerHTML = PP.art.mascot('party'); }
    const grew = PP.progress.stage(store.state, id).stage > stageBefore;
    ui.toast(t('toast.water', { n: gained, name: p.name }) + (grew ? ' 🌱 ' + t('grow.up', { name: p.name }) : ''), t('toast.undo'), () => {
      const plant = store.plant(id), i = store.state.log.findIndex((l) => l.at === entry.at && l.plantId === id);
      if (!plant || i < 0) return;
      Object.assign(plant, before);
      store.state.log.splice(i, 1);
      store.state.points -= gained;
      store.save();
      if (!$('#sheet').hidden) PP.plantForm.details(id);
      ui.toast(t('toast.undone'));
    });
  }

  const actions = {
    ...PP.plantForm.actions,
    add: () => PP.plantForm.form(),
    edit: (el) => PP.plantForm.form(el.dataset.id),
    open: (el) => PP.plantForm.details(el.dataset.id),
    close: () => ui.close(),
    water: (el) => water(el.dataset.id),
    'ask-delete': (el) => PP.plantForm.confirm(t('d.deleteAsk', { name: store.plant(el.dataset.id).name }), t('d.deleteYes'), 'delete', el.dataset.id),
    async delete(el) {
      const id = el.dataset.id, st = store.state;
      st.plants = st.plants.filter((p) => p.id !== id);
      st.log = st.log.filter((l) => l.plantId !== id);
      ui.close();
      await store.setPhoto(id, null);
      store.save(); ui.toast(t('toast.deleted'));
    },
    reset: () => PP.plantForm.confirm(t('s.resetAsk'), t('s.resetYes'), 'do-reset'),
    async 'do-reset'() {
      ui.close(); await store.reset(); PP.tour.close();
      store.state.notify = false; PP.notify.sync();
      tab = 'home'; history.replaceState(null, '', '#home'); $('#view').innerHTML = ''; welcome();
    },
    pick: (el) => { PP.i18n.set(el.dataset.lang); welcome(); },
    start: () => {
      store.state.lang = PP.i18n.get(); store.state.name = $('#w-name').value.trim();
      store.save(); window.scrollTo(0, 0);
      PP.tour.start();
    },
    lang: (el) => { store.state.lang = el.dataset.lang; PP.i18n.set(el.dataset.lang); $('#toast').hidden = true; store.save(); },
    async notify() {
      if (PP.notify.active()) store.state.notify = false;
      else store.state.notify = await PP.notify.enable();
      store.save(); PP.notify.check();
    },
    tour: () => PP.tour.start(),
    'game-play': (el) => PP.games.play(el.dataset.game),
    'game-close': () => PP.games.close(),
    theme: (el) => { store.state.theme = el.dataset.themeMode; store.save(); },
    'theme-toggle': () => { store.state.theme = PP.theme.isDark() ? 'light' : 'dark'; store.save(); },
    sound: () => { store.state.sound = !store.state.sound; store.save(); },
    level: (el) => { store.state.level = el.dataset.level; store.save(); },
    'game-sound': () => PP.games.toggleSound(),
    'game-pause': () => PP.games.togglePause(),
    poke: () => { $('#bubble').textContent = t('say.tap'); const b = $('.pal-btn'); b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (el && !el.disabled) actions[el.dataset.action]?.(el);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { ui.close(); PP.games.close(); PP.tour.close(); } });

  function route() {
    const h = location.hash.slice(1);
    tab = TABS.includes(h) ? h : 'home';
    ui.close(); PP.games.close(); render(true); window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  /* Android: «Назад» закрывает открытое окно, потом возвращает в сад, потом выходит. */
  const nativeApp = window.Capacitor?.Plugins?.App;
  nativeApp?.addListener('backButton', () => {
    if (PP.tour.isOpen()) PP.tour.close();
    else if (!$('#game').hidden) PP.games.close();
    else if (!$('#sheet').hidden) ui.close();
    else if (tab !== 'home') location.hash = 'home';
    else nativeApp.exitApp();
  });
  PP.theme.onSystemChange(() => render(false));
  store.onChange(() => { render(false); celebrate(); PP.notify.sync(); });
  window.addEventListener('storage', () => { store.reload(); if (store.state.lang) PP.i18n.set(store.state.lang); render(false); });
  let day = logic.today();
  const tick = () => {
    if (logic.today() !== day) { day = logic.today(); if (store.state.lang) store.save(); }
    PP.notify.check();
  };
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  route(); PP.notify.sync(); tick();
  if (store.state.lang) store.save();   // отметить день ухода и выдать заслуженное раньше
  if (store.state.lang && !store.state.tourSeen) PP.tour.start();
})();
