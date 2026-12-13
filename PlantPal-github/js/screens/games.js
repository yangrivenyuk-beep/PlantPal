PP.screens.games = function () {
  const { t } = PP;
  const st = PP.store.state, g = st.games, L = PP.logic, left = L.gameLeft(g), level = st.level;
  const art = { catch: ['water', 'gold', 'clock', 'shield', 'bug'].map((k) => PP.art.falling[k]()).join(''), memory: PP.art.card('cactus') + PP.art.card('pal') + PP.art.card('flower') };
  const best = (name) => g.best[`${name}-${level}`];
  const card = (name, label, max) => `<article class="card game-card game-${name}"><div class="game-art">${art[name]}</div>
      <h2>${t('games.' + name)}</h2><p>${t('games.' + name + 'How')}</p><p class="muted">${t('games.' + name + 'Rule')}</p>
      <p><span class="chip">${t('games.upTo', { n: max })}</span> ${best(name) != null ? `<span class="chip chip-today">${t(label, { n: best(name) })}</span>` : ''}</p>
      <button class="btn btn-primary wide" data-action="game-play" data-game="${name}">${t('games.play')}</button></article>`;
  const i = L.LEVELS.indexOf(level);
  return `<h1 class="title">${t('games.title')}</h1>
    <p class="card quota">${left > 0 ? t('games.left', { n: left }) : t('games.limit')}<span class="meter"><i style="width:${(100 * (L.GAME_CAP - left)) / L.GAME_CAP}%"></i></span></p>
    <div class="levels" role="group" aria-label="${t('games.level')}">${L.LEVELS.map((l) => `<button class="lang" data-action="level" data-level="${l}" aria-pressed="${l === level}">${t('level.' + l)}</button>`).join('')}</div>
    ${card('catch', 'games.bestScore', 3 + i)}${card('memory', 'games.bestMoves', 3 + i)}`;
};
