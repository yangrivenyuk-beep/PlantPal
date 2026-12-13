/* Рост растений, серия дней, уровни и достижения. Без DOM. */
PP.progress = (function () {
  const L = PP.logic;
  /* Рост зависит от ухода: полив в срок +2, с опозданием +1, раньше срока +0. */
  const STAGES = [0, 2, 5, 9, 14];
  const kindOf = (e) => e.kind || (e.points === 15 ? 'ontime' : e.points === 10 ? 'late' : 'early');
  const logOf = (st, id) => st.log.filter((e) => e.plantId === id);
  const growth = (st, id) => logOf(st, id).reduce((n, e) => n + ({ ontime: 2, late: 1, early: 0 })[kindOf(e)], 0);
  function stage(st, id) {
    const g = growth(st, id);
    let s = 0;
    while (s < STAGES.length - 1 && g >= STAGES[s + 1]) s++;
    const next = STAGES[s + 1];
    return { stage: s, growth: g, next, left: next == null ? 0 : next - g, part: next == null ? 1 : (g - STAGES[s]) / (next - STAGES[s]) };
  }

  /* День ухода: в саду есть растения и ни одно не ждёт полива. */
  function markDay(st, now = L.today()) {
    const ok = st.plants.length > 0 && st.plants.every((p) => !L.status(p, now).needs);
    const i = st.days.indexOf(now);
    if (ok && i < 0) st.days.push(now);
    if (!ok && i >= 0) st.days.splice(i, 1);
  }
  function streak(st, now = L.today()) {
    const set = new Set(st.days);
    let d = set.has(now) ? now : L.addDays(now, -1), n = 0;
    while (set.has(d)) { n++; d = L.addDays(d, -1); }
    return n;
  }

  /* Уровень n начинается с 25·n·(n−1) очков: 0, 50, 150, 300, 500, 750… */
  const need = (n) => 25 * n * (n - 1);
  function level(points) {
    let n = 1;
    while (points >= need(n + 1)) n++;
    return { n, title: Math.min(n, 6), have: points - need(n), of: need(n + 1) - need(n) };
  }

  const AWARDS = [
    { id: 'firstPlant', icon: '🌱', points: 5, goal: 1, value: (st) => st.plants.length },
    { id: 'firstWater', icon: '💧', points: 10, goal: 1, value: (st) => st.log.length },
    { id: 'five', icon: '🪴', points: 25, goal: 5, value: (st) => st.plants.length },
    { id: 'regular', icon: '⏰', points: 40, goal: 10, value: (st) => st.log.filter((e) => kindOf(e) === 'ontime').length },
    { id: 'week', icon: '🔥', points: 50, goal: 7, value: (st) => streak(st) },
    { id: 'hundred', icon: '💯', points: 20, goal: 100, value: (st) => st.points },
    { id: 'bloom', icon: '🌸', points: 50, goal: 14, value: (st) => Math.max(0, ...st.plants.map((p) => growth(st, p.id))) },
  ];
  /* Вызывается перед каждым сохранением. Награда выдаётся один раз. */
  let fresh = [];
  function sync(st) {
    markDay(st);
    let again = true;
    while (again) {
      again = false;
      for (const a of AWARDS) {
        if (st.awards[a.id] || a.value(st) < a.goal) continue;
        st.awards[a.id] = L.today(); st.points += a.points; fresh.push(a); again = true;
      }
    }
  }
  const take = () => fresh.splice(0);
  const bonus = () => AWARDS.reduce((n, a) => n + (PP.store.state.awards[a.id] ? a.points : 0), 0);
  return { STAGES, AWARDS, kindOf, logOf, growth, stage, markDay, streak, level, sync, take, bonus };
})();
