/* Экскурсия по приложению: подсолнух Сеня переходит по разделам и подсвечивает нужное место. */
PP.tour = (function () {
  const { t } = PP;
  const STEPS = [
    { id: 'hello', tab: 'home' },
    { id: 'level', tab: 'home', target: '.levelbar' },
    { id: 'garden', tab: 'home', target: '.garden' },
    { id: 'add', tab: 'home', target: '#fab' },
    { id: 'lists', tab: 'plants', target: '.seg' },
    { id: 'remind', tab: 'reminders', target: '.notice' },
    { id: 'games', tab: 'games', target: '.game-card' },
    { id: 'rewards', tab: 'rewards', target: '.level-card' },
    { id: 'options', tab: 'options', target: '#nav a[href="#options"]' },
    { id: 'bye', tab: 'home' },
  ];
  let i = 0, frame = 0, scrolled = false;
  const root = () => document.querySelector('#tour');
  const isOpen = () => !root().hidden;

  function start() {
    PP.ui.close(); PP.games.close();
    document.querySelector('#toast').hidden = true;
    const el = root();
    el.innerHTML = `<div class="spot"></div>
      <div class="guide" role="dialog" aria-modal="true" aria-labelledby="tour-name">
        <div class="guide-pal"></div>
        <div class="guide-say"><p class="guide-head"><b id="tour-name">${t('tour.name')}</b><span id="tour-count"></span></p><p id="tour-text" aria-live="polite"></p></div>
        <div class="guide-buttons"><button class="link" data-tour="skip">${t('tour.skip')}</button>
          <button class="btn btn-soft btn-small" data-tour="back">${t('tour.back')}</button><button class="btn btn-primary btn-small" data-tour="next"></button></div></div>`;
    el.hidden = false;
    document.body.classList.add('locked');
    document.querySelector('#app').inert = true;
    if (!PP.store.state.tourSeen) { PP.store.state.tourSeen = true; PP.store.save(); }
    show(0);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  }

  function show(n) {
    i = n; scrolled = false;
    const s = STEPS[i], el = root(), last = i === STEPS.length - 1;
    el.querySelector('#tour-text').textContent = t('tour.' + s.id);
    el.querySelector('#tour-count').textContent = `${i + 1} / ${STEPS.length}`;
    el.querySelector('[data-tour=back]').hidden = i === 0;
    el.querySelector('[data-tour=skip]').hidden = last;
    el.querySelector('[data-tour=next]').textContent = t(last ? 'tour.done' : i === 0 ? 'tour.go' : 'tour.next');
    el.querySelector('.guide-pal').innerHTML = PP.art.sunflower(i === 0 || last ? 'party' : 'happy');
    el.dataset.step = s.id;
    if (location.hash.slice(1) !== s.tab) location.hash = s.tab;
    el.querySelector('[data-tour=next]').focus({ preventScroll: true });
  }

  /* Подсветка следует за элементом, пока экран перерисовывается и анимируется. */
  function follow() {
    frame = requestAnimationFrame(follow);
    const s = STEPS[i], el = root(), spot = el.querySelector('.spot'), guide = el.querySelector('.guide');
    const view = document.querySelector('#view');
    const target = s.target && view.dataset.tab === s.tab ? document.querySelector(s.target) : null;
    const floating = !!target?.closest('#nav, #fab');
    guide.classList.toggle('top', floating);
    spot.classList.toggle('none', !target);
    if (!target) { if (view.dataset.tab === s.tab) window.scrollTo(0, 0); return; }
    if (!scrolled) {
      scrolled = true;
      if (!floating) window.scrollTo(0, Math.max(0, target.getBoundingClientRect().top + window.scrollY - 16));
    }
    const r = target.getBoundingClientRect(), pad = 6;
    const limit = floating ? innerHeight : guide.getBoundingClientRect().top - 8;
    const top = Math.max(4, r.top - pad), bottom = Math.min(limit, r.bottom + pad);
    Object.assign(spot.style, { left: `${Math.max(2, r.left - pad)}px`, top: `${top}px`, width: `${Math.min(innerWidth - 4, r.width + pad * 2)}px`, height: `${Math.max(0, bottom - top)}px` });
  }

  function close() {
    if (!isOpen()) return;
    cancelAnimationFrame(frame);
    root().hidden = true; root().innerHTML = '';
    document.body.classList.remove('locked');
    document.querySelector('#app').inert = false;
    if (location.hash !== '#home') location.hash = 'home';
    window.scrollTo(0, 0);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tour]');
    if (!b) return;
    const a = b.dataset.tour;
    if (a === 'skip') close();
    else if (a === 'back') show(i - 1);
    else if (i === STEPS.length - 1) close();
    else show(i + 1);
  });
  return { STEPS, start, close, isOpen };
})();
