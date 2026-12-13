PP.screens = PP.screens || {};

/* Переключатель разделов сада: сад, список растений, напоминания. */
PP.ui.segments = function (current) {
  const item = (k, label) => `<a href="#${k}" ${k === current ? 'aria-current="page"' : ''}>${label}</a>`;
  return `<nav class="seg" aria-label="${PP.t('nav.garden')}">${item('home', PP.t('nav.garden'))}${item('plants', PP.t('nav.plants'))}${item('reminders', PP.t('nav.reminders'))}</nav>`;
};

PP.screens.home = function () {
  const { t } = PP, { esc, date, waterButton, picture, segments } = PP.ui;
  const st = PP.store.state, L = PP.logic, P = PP.progress;
  const sorted = [...st.plants].sort((a, b) => L.status(a).diff - L.status(b).diff);
  const thirsty = sorted.filter((p) => L.status(p).needs);
  const h = new Date().getHours();
  const part = h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'day' : h < 23 ? 'evening' : 'night';
  const mood = thirsty.length ? 'thirsty' : 'happy';
  const say = !st.plants.length ? t('say.empty') : thirsty.length ? t('say.thirsty', { name: thirsty[0].name }) : t('say.happy');
  const stat = (cls, n, label) => `<div class="stat stat-${cls}"><b>${n}</b><span>${label}</span></div>`;
  const lvl = P.level(st.points), streak = P.streak(st), n = st.plants.length;

  /* Чем больше растений, тем наряднее сад. */
  const DECOR = [[2, 'garland'], [3, 'butterfly'], [4, 'can'], [5, 'lights'], [7, 'cat'], [10, 'rainbow']];
  const has = DECOR.filter(([c]) => n >= c).map(([, d]) => d);
  const nextDecor = DECOR.find(([c]) => n < c);
  const potted = (p) => {
    const s = P.stage(st, p.id), photo = PP.store.photo(p.id), needs = L.status(p).needs;
    return `<button class="pot ${needs ? 'wilt' : ''}" data-action="open" data-id="${p.id}" aria-label="${esc(p.name)}, ${t('stage.' + s.stage)}${needs ? ', ' + t('status.today') : ''}">
      <span class="pot-art">${PP.art.plant(p.type, s.stage)}${needs ? '<i class="need">💧</i>' : ''}${photo ? `<img class="medal" src="${photo}" alt="">` : ''}</span>
      <b>${esc(p.name)}</b><small>${t('stage.' + s.stage)}</small></button>`;
  };
  const slot = `<button class="pot slot" data-action="add" aria-label="${t('plant.add')}"><span class="pot-art">${PP.art.icon('plus')}</span><b>${t('nav.add')}</b><small>&nbsp;</small></button>`;
  const cells = [...st.plants.map(potted), slot];
  const shelves = [];
  for (let i = 0; i < cells.length; i += 3) shelves.push(`<div class="shelf">${cells.slice(i, i + 3).join('')}</div>`);

  return `<header class="topbar"><p class="brand">PlantPal 🌿<small>${t('slogan.short')}</small></p>
      <span class="tools">
        <a class="pill" href="#rewards" aria-label="${t('streak.label', { n: streak })}">🔥 ${streak}</a>
        <a class="pill" href="#rewards" aria-label="${t('stat.points')}: ${st.points}">⭐ ${st.points}</a>
        <button class="round" data-action="theme-toggle" aria-label="${t(PP.theme.isDark() ? 'theme.toLight' : 'theme.toDark')}">${PP.art.icon(PP.theme.isDark() ? 'sunny' : 'moon')}</button>
      </span></header>
    ${segments('home')}
    <div class="greet"><div><h1>${t('hello.' + part)}${st.name ? `, ${esc(st.name)}` : ''}!</h1><p class="sub">${t('home.sub')}</p></div>
      <button class="sunny-btn" data-action="tour" aria-label="${t('tour.open')}">${PP.art.sunflower()}</button></div>
    <a class="card levelbar" href="#rewards"><span class="lvl">${lvl.n}</span><span><b>${t('level.title' + lvl.title)}</b>
      <span class="meter"><i style="width:${(100 * lvl.have) / lvl.of}%"></i></span><small>${t('level.toNext', { n: lvl.of - lvl.have })}</small></span></a>
    <section class="garden ${has.map((d) => 'has-' + d).join(' ')}" aria-label="${t('garden.title')}">
      <div class="sky"><span class="sun"></span><span class="cloud c1"></span><span class="cloud c2"></span>
        ${has.includes('rainbow') ? '<span class="deco rainbow"></span>' : ''}
        ${has.includes('garland') ? `<span class="deco garland">${'<i></i>'.repeat(9)}</span>` : ''}
        ${has.includes('lights') ? `<span class="deco lights">${'<i></i>'.repeat(7)}</span>` : ''}
        ${has.includes('butterfly') ? '<span class="deco butterfly">🦋</span>' : ''}
        ${has.includes('cat') ? '<span class="deco cat">🐈</span>' : ''}
        ${has.includes('can') ? '<span class="deco can">🪣</span>' : ''}
        <p class="bubble" id="bubble" aria-live="polite">${esc(say)}</p>
        <button class="pal-btn" data-action="poke" aria-label="PlantPal">${PP.art.mascot(mood)}</button>
      </div><div class="sill"></div>
      <div class="shelves">${shelves.join('')}</div>
      ${nextDecor ? `<p class="hint">🎁 ${t('garden.next', { n: nextDecor[0] - n })}</p>` : `<p class="hint">✨ ${t('garden.full')}</p>`}
    </section>
    <div class="stats">${stat('a', n, t('stat.plants'))}${stat('b', thirsty.length, t('stat.thirsty'))}${stat('c', st.points, t('stat.points'))}</div>
    ${n ? `<h2 class="section">${t('home.upcoming')} <a href="#reminders">${t('home.all')}</a></h2>
    <ul class="card list">${sorted.slice(0, 3).map((p) => `<li><button class="row-open" data-action="open" data-id="${p.id}"><span class="thumb">${picture(p)}</span>
        <span><b>${esc(p.name)}</b><small>${date(L.status(p).next)}, ${p.time || st.time}</small></span></button>${waterButton(p, true)}</li>`).join('')}</ul>`
    : `<div class="card empty"><h2>${t('empty.title')}</h2><p>${t('empty.text')}</p></div>`}
    <button class="btn btn-primary wide" data-action="add">${PP.art.icon('plus')}<span>${t('plant.add')}</span></button>
    <a class="card teaser" href="#games"><span class="teaser-pal">${PP.art.mascot('party')}</span><span><b>${t('games.teaser')}</b><small>${t('games.teaserSub')}</small></span></a>`;
};
