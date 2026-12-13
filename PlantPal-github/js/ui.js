/* Общие элементы: карточки, нижняя шторка, тосты, эффекты. */
PP.ui = (function () {
  const { t } = PP;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, root = document) => root.querySelector(s);

  function date(iso) {
    const L = PP.logic;
    const d = L.daysBetween(L.today(), iso);
    if (d === 0) return t('date.today');
    if (d === 1) return t('date.tomorrow');
    if (d === -1) return t('date.yesterday');
    return new Intl.DateTimeFormat(PP.i18n.locale(), { day: 'numeric', month: 'long' }).format(L.parse(iso));
  }
  const picture = (p) => {
    const src = PP.store.photo(p.id);
    return src ? `<img src="${src}" alt="">` : PP.art.plant(p.type);
  };
  function statusChip(p) {
    const s = PP.logic.status(p);
    return `<span class="chip chip-${s.kind}">${t('status.' + s.kind, { n: -s.diff })}</span>`;
  }
  function waterButton(p, small) {
    const s = PP.logic.status(p);
    if (s.done) return `<button class="btn btn-done ${small ? 'btn-small' : ''}" disabled>${PP.art.icon('check')}<span>${t('plant.watered')}</span></button>`;
    return `<button class="btn ${s.needs ? 'btn-water' : 'btn-soft'} ${small ? 'btn-small' : ''}" data-action="water" data-id="${p.id}">${PP.art.icon('drop')}<span>${t('plant.water')}</span></button>`;
  }
  const card = (p, i) => `<article class="card plant-card" data-plant="${p.id}" style="--i:${i}">
      <button class="plant-open" data-action="open" data-id="${p.id}" aria-label="${esc(t('plant.open', { name: p.name }))}">
        <span class="frame frame-${PP.logic.status(p).needs ? 'thirsty' : 'ok'}">${picture(p)}</span>
        <span class="plant-name">${esc(p.name)}</span>
        <span class="muted">${p.species ? esc(p.species) : t('type.' + p.type)}</span>
        ${statusChip(p)}
        <span class="next">${t('next.label')}: <b>${date(PP.logic.status(p).next)}</b></span>
      </button>${waterButton(p)}</article>`;
  const empty = (title, text, mood = 'happy') => `<div class="card empty">${PP.art.mascot(mood)}<h2>${title}</h2><p>${text}</p>
      <button class="btn btn-primary" data-action="add">${PP.art.icon('plus')}<span>${t('plant.add')}</span></button></div>`;

  /* Выбор времени без системных диалогов, чтобы весь интерфейс был на выбранном языке. */
  function timeSelects(prefix, value, allowDefault) {
    const [h, m] = (value || ':').split(':');
    const mins = [...new Set(['00', '15', '30', '45', m].filter(Boolean))].sort();
    const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
    const def = allowDefault ? `<option value="">${t('f.timeDefault', { time: PP.store.state.time })}</option>` : '';
    return `<div class="time-row"><select id="${prefix}-h" aria-label="${t('s.hour')}">${def}${hours.map((x) => `<option ${x === h ? 'selected' : ''}>${x}</option>`).join('')}</select><b>:</b>
      <select id="${prefix}-m" aria-label="${t('s.minute')}">${mins.map((x) => `<option ${x === m ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`;
  }

  let lastFocus = null;
  function sheet(title, body) {
    const root = $('#sheet');
    if (root.hidden) lastFocus = document.activeElement;
    root.innerHTML = `<div class="scrim" data-action="close"></div><div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="panel-head"><h2>${esc(title)}</h2><button class="round" data-action="close" aria-label="${t('close')}">${PP.art.icon('x')}</button></header>
      <div class="panel-body">${body}</div></div>`;
    root.hidden = false;
    document.body.classList.add('locked');
    $('#app').inert = true;
    $('.panel .round', root).focus({ preventScroll: true });
  }
  function close() {
    const root = $('#sheet');
    if (root.hidden) return;
    root.hidden = true; root.innerHTML = '';
    document.body.classList.remove('locked');
    $('#app').inert = false;
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
  }

  let timer = null;
  function toast(text, actionLabel, onAction) {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(text)}</span>${actionLabel ? `<button>${actionLabel}</button>` : ''}`;
    el.hidden = false;
    if (actionLabel) $('button', el).onclick = () => { el.hidden = true; onAction(); };
    clearTimeout(timer);
    timer = setTimeout(() => { el.hidden = true; }, actionLabel ? 6000 : 2500);
  }
  function rain(points) {
    const fx = document.createElement('div');
    fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="left:${6 + (i * 6.7) % 88}%;animation-delay:${(i % 5) * 0.09}s"></i>`).join('') +
      `<div class="burst">${PP.art.mascot('party')}<b>+${points}</b></div>`;
    document.body.appendChild(fx);
    setTimeout(() => fx.remove(), 1700);
  }
  return { esc, $, date, picture, statusChip, waterButton, card, empty, timeSelects, sheet, close, toast, rain };
})();
