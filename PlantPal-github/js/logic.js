/* Чистая логика: даты, статусы, очки. Без DOM, переносится в любую оболочку. */
PP.logic = (function () {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  function status(plant, now = today()) {
    const next = addDays(plant.last, plant.interval);
    const diff = daysBetween(now, next);
    const kind = diff < 0 ? 'overdue' : diff === 0 ? 'today' : diff === 1 ? 'tomorrow' : 'ok';
    return { next, diff, kind, needs: diff <= 0, done: plant.last === now };
  }
  function points(plant, now = today()) {
    const s = status(plant, now);
    if (s.done) return 0;
    return s.diff === 0 ? 15 : s.diff < 0 ? 10 : 2;
  }
  /* Мини-игры дают меньше, чем уход: до 5 за раунд и до 15 в день (полив в срок тоже 15). */
  const GAME_CAP = 15;
  const LEVELS = ['easy', 'normal', 'hard'];
  const catchReward = (score, level) => Math.min(3 + LEVELS.indexOf(level), Math.floor(score / 8));
  const catchStars = (score) => (score >= 40 ? 3 : score >= 20 ? 2 : score >= 8 ? 1 : 0);
  const memoryStars = (moves, pairs) => (moves <= pairs * 1.5 ? 3 : moves <= pairs * 2.2 ? 2 : 1);
  const memoryReward = (moves, pairs, level) => memoryStars(moves, pairs) + LEVELS.indexOf(level);
  const gameLeft = (games, now = today()) => GAME_CAP - (games.date === now ? games.earned : 0);
  return { GAME_CAP, LEVELS, catchReward, catchStars, memoryStars, memoryReward, gameLeft, iso, parse, today, addDays, daysBetween, status, points };
})();
