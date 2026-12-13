/* Две мини-игры в отдельном слое поверх приложения. */
PP.games = (function () {
  const { t } = PP;
  let stop = null;          // снимает таймеры и обработчики текущей игры
  let pauser = null;        // ставит игру на паузу
  let opener = null;
  let audio = null;
  const root = () => document.querySelector('#game');
  const $ = (s) => root().querySelector(s);

  function beep(freq, dur = 0.09, delay = 0) {
    if (!PP.store.state.sound || !audio) return;
    try {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + delay;
      o.type = 'triangle'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + dur);
    } catch (e) { /* без звука */ }
  }
  const soundIcon = () => PP.art.icon(PP.store.state.sound ? 'sound' : 'mute');
  const soundLabel = () => t(PP.store.state.sound ? 'sound.on' : 'sound.off');

  function shell(title, hud, body, pausable) {
    const el = root();
    el.innerHTML = `<div class="game-screen" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="game-head"><h2>${title}</h2><span class="tools">
        ${pausable ? `<button class="round" data-action="game-pause" id="g-pause" aria-pressed="false" aria-label="${t('games.pause')}">${PP.art.icon('pause')}</button>` : ''}
        <button class="round" data-action="game-sound" id="g-sound" aria-label="${soundLabel()}">${soundIcon()}</button>
        <button class="round" data-action="game-close" aria-label="${t('close')}">${PP.art.icon('x')}</button></span></header>
      <div class="hud">${hud}</div>${body}</div>`;
    el.hidden = false;
    document.body.classList.add('locked');
    document.querySelector('#app').inert = true;
  }
  function toggleSound() {
    const st = PP.store.state;
    st.sound = !st.sound; PP.store.save();
    const b = $('#g-sound'); b.innerHTML = soundIcon(); b.setAttribute('aria-label', soundLabel());
    beep(660);
  }
  function togglePause() { if (pauser) pauser(); }
  function halt() { if (stop) stop(); stop = pauser = null; }
  function close() {
    const el = root();
    if (el.hidden) return;
    halt();
    el.hidden = true; el.innerHTML = '';
    document.body.classList.remove('locked');
    document.querySelector('#app').inert = false;
    if (opener) document.querySelector(`#view [data-game="${opener}"]`)?.focus({ preventScroll: true });
  }

  /* Начисление с дневным лимитом, рекорд по уровню и звёзды. */
  function finish(name, level, result, raw, stars) {
    halt();
    const st = PP.store.state, L = PP.logic, g = st.games, key = `${name}-${level}`;
    if (g.date !== L.today()) { g.date = L.today(); g.earned = 0; }
    const given = Math.min(raw, L.GAME_CAP - g.earned);
    const best = g.best[key];
    const better = result > 0 && (best == null || (name === 'catch' ? result > best : result < best));
    if (better) g.best[key] = result;
    g.earned += given;
    st.points += given;
    PP.store.save();
    const note = given ? t('games.gained', { n: given }) : raw ? t('games.limit') : t('games.none');
    const confetti = stars >= 2 ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 41) % 100}%;animation-delay:${(i % 8) * 0.12}s;background:${['#ffd968', '#ffb3c1', '#5bc0eb', '#3fae5a'][i % 4]}"></i>`).join('')}</div>` : '';
    shell(t('games.' + name), '', `${confetti}<div class="game-over">${PP.art.mascot(stars ? 'party' : 'thirsty')}
      <p class="stars" role="img" aria-label="${t('games.stars', { n: stars })}">${[1, 2, 3].map((i) => `<i class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s">★</i>`).join('')}</p>
      <p class="big">${t(name === 'catch' ? 'games.score' : 'games.moves')}: <b>${result}</b></p>
      ${better && best != null ? `<p class="chip chip-today">${t('games.newBest')}</p>` : ''}
      <p class="${given ? 'reward' : ''}" role="status">${note}</p>
      <button class="btn btn-primary wide" data-action="game-play" data-game="${name}">${t('games.again')}</button>
      <button class="btn btn-soft wide" data-action="game-close">${t('games.back')}</button></div>`);
    if (stars) [523, 659, 784].forEach((f, i) => beep(f, 0.18, i * 0.12));
    $('.game-over .btn').focus({ preventScroll: true });
  }

  const CATCH = {
    easy: { speed: 105, grow: 2, bug: 0.12, gap: 0.72 },
    normal: { speed: 150, grow: 4, bug: 0.2, gap: 0.55 },
    hard: { speed: 200, grow: 6, bug: 0.27, gap: 0.44 },
  };
  function catchGame(level) {
    const C = CATCH[level];
    shell(t('games.catch'), `<span>${t('games.time')}: <b id="g-time">30</b></span><span>${t('games.score')}: <b id="g-score">0</b></span><span id="g-lives" role="img"></span>`,
      `<div class="field" id="field" tabindex="0" aria-label="${t('games.field')}"><div class="catcher" id="catcher">${PP.art.mascot('happy')}</div>
         <div class="banner-mid" id="g-mid" aria-live="polite"></div></div>
       <p class="center muted">${t('games.catchHow')}</p>`, true);
    const field = $('#field'), catcher = $('#catcher'), mid = $('#g-mid');
    let x = 0.5, left = 30, played = 0, score = 0, lives = 3, row = 0, shield = false, spawn = 0.2, count = 3, paused = false, last = null, frame = 0, items = [];
    const lifeView = () => { const l = $('#g-lives'); l.textContent = '❤️'.repeat(lives) + '🤍'.repeat(3 - lives) + (shield ? ' 🛡️' : ''); l.setAttribute('aria-label', t('games.lives', { n: lives })); };
    const move = (e) => { if (paused) return; const r = field.getBoundingClientRect(); x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    const key = (e) => { if (paused) return; if (e.key === 'ArrowLeft') x = Math.max(0, x - 0.08); if (e.key === 'ArrowRight') x = Math.min(1, x + 0.08); };
    const setPause = (on) => {
      paused = on; last = null;
      const b = $('#g-pause'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', t(on ? 'games.resume' : 'games.pause'));
      mid.innerHTML = on ? `<button class="btn btn-primary" data-action="game-pause">${t('games.resume')}</button>` : '';
    };
    const hidden = () => { if (document.hidden) setPause(true); };
    field.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; field.setPointerCapture(e.pointerId); move(e); });
    field.addEventListener('pointermove', move);
    document.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', hidden);
    field.focus({ preventScroll: true });
    lifeView();

    function float(text, px, py, cls = '') {
      const el = document.createElement('div');
      el.className = 'float ' + cls; el.textContent = text;
      el.style.left = Math.max(30, Math.min(field.clientWidth - 30, px)) + 'px'; el.style.top = py + 'px';
      field.appendChild(el); setTimeout(() => el.remove(), 700);
    }
    function react(cls) { catcher.classList.remove('gulp', 'yuck'); void catcher.offsetWidth; catcher.classList.add(cls); }
    function caught(i, cx, line) {
      if (i.kind === 'bug') {
        row = 0;
        if (shield) { shield = false; float('🛡️', cx, line - 30); beep(300); }
        else { lives -= 1; react('yuck'); float('−❤️', cx, line - 30, 'bad'); beep(140, 0.25); }
      } else if (i.kind === 'clock') { left += 5; float('+5 ⏱', cx, line - 30); beep(880); }
      else if (i.kind === 'shield') { shield = true; float('🛡️', cx, line - 30); beep(740); }
      else {
        row += 1;
        const gain = (i.kind === 'gold' ? 3 : 1) * (row >= 5 ? 2 : 1);
        score += gain; react('gulp'); float('+' + gain, cx, line - 30);
        beep(i.kind === 'gold' ? 990 : 520 + Math.min(row, 10) * 30);
        if (row === 5) float(t('games.combo'), field.clientWidth / 2, field.clientHeight * 0.3, 'combo');
      }
      lifeView();
      $('#g-score').textContent = score;
    }

    function step(now) {
      frame = requestAnimationFrame(step);
      if (paused) return;
      /* шаг ограничен, чтобы после задержки капли не прыгали */
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const W = field.clientWidth, H = field.clientHeight;
      const cw = catcher.offsetWidth, cx = cw / 2 + x * (W - cw);
      catcher.style.transform = `translateX(${cx - cw / 2}px)`;
      if (count > 0) {
        const before = Math.ceil(count);
        count -= dt;
        const n = Math.ceil(count);
        if (mid.textContent !== String(n) && n > 0) { mid.innerHTML = `<b>${n}</b>`; if (n !== before) beep(440); }
        if (count <= 0) { mid.innerHTML = `<b class="go">${t('games.go')}</b>`; beep(880); setTimeout(() => { if (!paused && mid.isConnected) mid.innerHTML = ''; }, 600); }
        return;
      }
      left -= dt; played += dt; spawn -= dt;
      if (spawn <= 0) {
        const r = Math.random();
        const kind = r < C.bug ? 'bug' : r < C.bug + 0.08 ? 'gold' : r < C.bug + 0.12 ? 'clock' : r < C.bug + 0.16 ? 'shield' : 'water';
        const el = document.createElement('div');
        el.className = 'item item-' + kind; el.innerHTML = PP.art.falling[kind]();
        field.appendChild(el);
        items.push({ el, kind, x: 22 + Math.random() * (W - 44), y: -44, v: C.speed + Math.random() * 50 + played * C.grow });
        spawn = C.gap * (0.8 + Math.random() * 0.5);
      }
      const line = H - cw * 0.75;              // уровень листьев
      items = items.filter((i) => {
        const before = i.y;
        i.y += i.v * dt;
        if (before < line && i.y >= line && Math.abs(i.x - cx) < cw * 0.45) { caught(i, cx, line); i.el.remove(); return false; }
        if (i.y > H) { if (i.kind === 'water' || i.kind === 'gold') row = 0; i.el.remove(); return false; }
        i.el.style.transform = `translate(${i.x - 18}px, ${i.y}px)`;
        return true;
      });
      field.classList.toggle('hot', row >= 5);
      $('#g-time').textContent = Math.max(0, Math.ceil(left));
      if (left <= 0 || lives <= 0) finish('catch', level, score, PP.logic.catchReward(score, level), PP.logic.catchStars(score));
    }
    frame = requestAnimationFrame(step);
    pauser = () => setPause(!paused);
    stop = () => { cancelAnimationFrame(frame); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hidden); };
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const MEMORY = { easy: { pairs: 6, peek: 3000 }, normal: { pairs: 8, peek: 2800 }, hard: { pairs: 10, peek: 2500 } };
  function memoryGame(level) {
    const { pairs, peek } = MEMORY[level];
    const kinds = shuffle([...PP.art.types, 'pal', 'sun']).slice(0, pairs);
    const deck = shuffle([...kinds, ...kinds]);
    shell(t('games.memory'), `<span>${t('games.moves')}: <b id="g-moves">0</b></span><span>${t('games.time')}: <b id="g-time">0</b></span>`,
      `<div class="memory memory-${level}">${deck.map((k) => `<button class="mcard" data-kind="${k}"><span class="inner">
        <span class="back">${PP.art.icon('drop')}</span><span class="face">${PP.art.card(k)}</span></span></button>`).join('')}</div>
       <p class="center muted" id="g-hint" role="status">${t('games.watch')}</p>`);
    const cards = [...root().querySelectorAll('.mcard')];
    const names = { pal: 'PlantPal', sun: '☀️' };
    let open = [], moves = 0, found = 0, seconds = 0, ready = false, clock = null;
    const timers = [];
    const flip = (c, on) => {
      c.classList.toggle('open', on);
      c.setAttribute('aria-label', on ? names[c.dataset.kind] || t('type.' + c.dataset.kind) : t('games.card', { n: cards.indexOf(c) + 1 }));
    };
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    cards.forEach((c) => flip(c, true));
    later(() => {
      cards.forEach((c) => flip(c, false));
      ready = true; $('#g-hint').textContent = t('games.memoryHow');
      clock = setInterval(() => { if (!document.hidden) $('#g-time').textContent = ++seconds; }, 1000);
    }, peek);
    $('.memory').addEventListener('click', (e) => {
      const c = e.target.closest('.mcard');
      if (!ready || !c || open.length === 2 || c.classList.contains('open')) return;
      flip(c, true); open.push(c); beep(500);
      if (open.length < 2) return;
      $('#g-moves').textContent = ++moves;
      const [a, b] = open;
      if (a.dataset.kind === b.dataset.kind) {
        a.classList.add('found'); b.classList.add('found'); open = []; beep(660, 0.1, 0.1); beep(880, 0.15, 0.2);
        if (++found === pairs) { clearInterval(clock); later(() => finish('memory', level, moves, PP.logic.memoryReward(moves, pairs, level), PP.logic.memoryStars(moves, pairs)), 800); }
      } else later(() => { flip(a, false); flip(b, false); open = []; }, 850);
    });
    stop = () => { clearInterval(clock); timers.forEach(clearTimeout); };
  }

  function play(name) {
    halt();
    opener = name;
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) { audio = null; }
    (name === 'catch' ? catchGame : memoryGame)(PP.store.state.level);
  }
  return { play, close, toggleSound, togglePause };
})();
