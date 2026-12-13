/* Фирменная графика PlantPal: один персонаж и одна семья растений, всё нарисовано в SVG. */
PP.art = (function () {
  const INK = '#1f4d36';
  const leaf = (x, y, rot, s, fill = '#5cc56b') =>
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0C-22-10-26-40 0-58C26-40 22-10 0 0Z" fill="${fill}" stroke="${INK}" stroke-width="${3 / s}" stroke-linejoin="round"/><path d="M0-6V-42" stroke="#c8f0c0" stroke-width="${3 / s}" stroke-linecap="round" fill="none"/></g>`;
  const eye = (x, y, r) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.18}" fill="${INK}"/><circle cx="${x + r * 0.34}" cy="${y - r * 0.45}" r="${r * 0.38}" fill="#fff"/><circle cx="${x - r * 0.35}" cy="${y + r * 0.45}" r="${r * 0.18}" fill="#fff"/></g>`;
  const stroke = (d, w = 4) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const star = (x, y, s) => `<path class="twinkle" transform="translate(${x} ${y}) scale(${s})" d="M0-10L3-3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z" fill="#ffc93c"/>`;
  const drop = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-12C6-3 9 1 9 5A9 9 0 1 1-9 5C-9 1-6-3 0-12Z" fill="#5bc0eb" stroke="${INK}" stroke-width="${2.5 / s}"/>`;
  const pot = (fill, rim) =>
    `<path d="M52 138H148L139 180Q136 192 122 192H78Q64 192 61 180Z" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><rect x="44" y="127" width="112" height="22" rx="11" fill="${rim}" stroke="${INK}" stroke-width="4"/>`;
  const shadow = '<ellipse cx="100" cy="194" rx="58" ry="5" fill="#1f4d36" opacity=".12"/>';

  /* mood: happy | thirsty | party */
  function mascot(mood = 'happy', title = '') {
    const droop = mood === 'thirsty';
    const leaves = droop
      ? leaf(92, 58, -105, 0.75, '#9fca6c') + leaf(108, 58, 105, 0.75, '#9fca6c') + leaf(100, 52, 38, 0.6, '#9fca6c')
      : leaf(96, 54, -46, 0.82) + leaf(104, 54, 46, 0.82, '#48b35d') + leaf(100, 50, 2, 0.9, '#72d27a');
    let face;
    if (mood === 'party') face = stroke('M68 94Q78 82 88 94', 5) + stroke('M112 94Q122 82 132 94', 5) + `<path d="M86 106Q100 130 114 106Z" fill="#c2415a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    else if (droop) face = eye(78, 95, 9) + eye(122, 95, 9) + stroke('M66 79L84 74', 3.5) + stroke('M134 79L116 74', 3.5) + stroke('M90 116Q100 108 110 116');
    else face = eye(78, 92, 10) + eye(122, 92, 10) + stroke('M88 108Q100 120 112 108');
    const extra = mood === 'party' ? star(34, 52, 1.2) + star(170, 70, 0.9) + star(160, 30, 1.3)
      : droop ? drop(166, 58, 1.1) : star(166, 46, 0.8) + drop(34, 76, 0.8);
    return `<svg class="pal pal-${mood}" viewBox="0 0 200 200" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>${shadow}
      <g class="sway">${leaves}</g>
      <g class="breathe"><path d="M100 46C142 46 160 72 160 100C160 132 134 146 100 146C66 146 40 132 40 100C40 72 58 46 100 46Z" fill="#8bdc7d" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="72" cy="66" rx="14" ry="8" transform="rotate(-30 72 66)" fill="#c8f5ba"/>
      <ellipse cx="62" cy="111" rx="11" ry="7" fill="#ff9db4"/><ellipse cx="138" cy="111" rx="11" ry="7" fill="#ff9db4"/>${face}</g>
      ${pot('#ff9d8a', '#ffb7a5')}<circle cx="100" cy="169" r="9" fill="#ffd968" stroke="${INK}" stroke-width="3"/>${extra}</svg>`;
  }

  const smallFace = (y) => eye(86, y, 5) + eye(114, y, 5) + stroke(`M93 ${y + 8}Q100 ${y + 15} 107 ${y + 8}`, 3) +
    `<ellipse cx="75" cy="${y + 9}" rx="6" ry="4" fill="#ff9db4"/><ellipse cx="125" cy="${y + 9}" rx="6" ry="4" fill="#ff9db4"/>`;
  const stem = (d) => stroke(d, 5);
  const flower = (x, y, c) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 13}" rx="9" ry="13" transform="rotate(${a} ${x} ${y})" fill="${c}" stroke="${INK}" stroke-width="2.5"/>`).join('') + `<circle cx="${x}" cy="${y}" r="7" fill="#ffd968" stroke="${INK}" stroke-width="2.5"/>`;

  const TYPES = {
    succulent: { days: 10, pot: ['#8fd3f4', '#b5e3fa'], body: () => [-74, 74, -48, 48, -22, 22, 0].map((a, i) => leaf(100, 132, a, 1.15 + (i === 6 ? 0.25 : 0), i % 2 ? '#7fcfa6' : '#9adfbb')).join('') },
    cactus: { days: 14, pot: ['#ffd968', '#ffe599'], body: (s) => {
      const arms = s >= 2 ? `<path d="M82 100H62Q50 100 50 86V70M118 90H138Q150 90 150 76V66" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M82 100H62Q50 100 50 86V70M118 90H138Q150 90 150 76V66" fill="none" stroke="#5cc56b" stroke-width="15" stroke-linecap="round"/>` : '';
      const spines = stroke('M88 56l-6-4M112 62l6-4', 2.5) + (s >= 2 ? stroke('M90 112l-6 4M110 118l6 4', 2.5) : '') + (s >= 3 ? stroke('M76 76l-8-2M124 112l8 2M100 70v-8M100 104v-8M50 70l-6-6M150 66l6-6', 2.5) : '');
      return `${arms}<rect x="76" y="38" width="48" height="100" rx="24" fill="#5cc56b" stroke="${INK}" stroke-width="4"/>${spines}${s >= 3.5 ? flower(100, 38, '#ff8fab') : ''}`;
    } },
    monstera: { days: 7, pot: ['#ffb3c1', '#ffcbd5'], body: () => [[66, 92, -38], [136, 88, 40], [100, 72, 0]].map(([x, y, a]) => `${stem(`M100 132L${x} ${y}`)}<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 14C-42 14-46-34-20-46Q0-56 20-46C46-34 42 14 0 14Z" fill="#3fae5a" stroke="${INK}" stroke-width="3.5"/><path d="M0 8V-40M-34-24L-14-18M34-24L14-18M-32-4L-12-4M32-4L12-4" stroke="#fff7e6" stroke-width="5" stroke-linecap="round"/></g>`).join('') },
    ficus: { days: 7, pot: ['#c8a2e8', '#dbc0f0'], body: () => stem('M100 132V46') + [[100, 118, -68], [100, 116, 68], [100, 92, -58], [100, 90, 58], [100, 66, -40], [100, 64, 40], [100, 48, 0]].map(([x, y, a], i) => leaf(x, y, a, 0.8, i % 2 ? '#48b35d' : '#66cc70')).join('') },
    fern: { days: 3, pot: ['#ffb37a', '#ffcaa0'], body: () => [[-68, 88], [68, 88], [-40, 98], [40, 98], [-13, 104], [15, 100]].map(([a, h], i) => `<g transform="translate(100 134) rotate(${a})">${stem(`M0 0Q4 ${-h / 2} 0 ${-h}`)}${[0.3, 0.5, 0.7, 0.9].map((k) => leaf(0, -h * k, -62, 0.34, i % 2 ? '#72d27a' : '#4fbb62') + leaf(0, -h * k, 62, 0.34, i % 2 ? '#72d27a' : '#4fbb62')).join('')}</g>`).join('') },
    flower: { days: 4, pot: ['#9ed9a0', '#bde8bd'], body: (s) => stem('M100 132Q96 90 100 62') + stem('M96 132Q76 110 60 88') + stem('M106 132Q130 112 142 92') + leaf(98, 122, -62, 0.8) + leaf(102, 116, 62, 0.8) + (s < 3 ? [[60, 86], [142, 90], [100, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#ff8fab" stroke="${INK}" stroke-width="3"/>`).join('') : flower(60, 84, '#c8a2e8') + flower(142, 88, '#ffb3c1') + flower(100, 56, '#ff8fab')) },
    herb: { days: 2, pot: ['#ff9d8a', '#ffb7a5'], body: () => [[72, 70], [100, 52], [128, 72], [86, 92], [116, 96]].map(([x, y]) => stem(`M100 134L${x} ${y}`) + leaf(x, y + 6, -50, 0.55, '#72d27a') + leaf(x, y + 6, 50, 0.55, '#72d27a') + leaf(x, y + 2, 0, 0.6, '#4fbb62')).join('') },
    other: { days: 7, pot: ['#8fd3f4', '#b5e3fa'], body: () => stem('M100 132V80') + leaf(100, 104, -70, 1.1) + leaf(100, 100, 70, 1.1, '#48b35d') + leaf(100, 84, 0, 1.15, '#72d27a') },
  };
  /* stage: 0 росток … 4 цветёт. Без stage — взрослое растение для значков и выбора типа. */
  const SIZE = [0, 0.62, 0.82, 1, 1];
  const BLOOM = { succulent: [[100, 66], [52, 100]], monstera: [[58, 56], [146, 58]], ficus: [[100, 40], [66, 96], [136, 88]], fern: [[62, 58], [138, 62]], herb: [[100, 46], [70, 62], [132, 66]], other: [[100, 36], [58, 92], [144, 90]], cactus: [[50, 66], [150, 62]] };
  function plant(type, stage) {
    const name = TYPES[type] ? type : 'other', k = TYPES[name];
    let body;
    if (stage === 0) body = stem('M100 132V108') + leaf(100, 112, -58, 0.55, '#72d27a') + leaf(100, 112, 58, 0.55);
    else {
      body = k.body(stage ?? 3.5);
      if (stage === 4) body += (BLOOM[name] || []).map(([x, y]) => flower(x, y, name === 'cactus' ? '#ffb3c1' : '#ff8fab')).join('') + star(36, 44, 1.2) + star(168, 36, 1);
      if (stage != null && SIZE[stage] !== 1) body = `<g transform="translate(100 135) scale(${SIZE[stage]}) translate(-100 -135)">${body}</g>`;
    }
    return `<svg class="plant-art" viewBox="0 0 200 200" aria-hidden="true">${shadow}<g class="sway">${body}</g>${pot(k.pot[0], k.pot[1])}${smallFace(166)}</svg>`;
  }

  const I = {
    home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>',
    plants: '<path d="M12 13V8M12 9C7 9 5 6 5 3c4 0 7 2 7 6Zm0 0c5 0 7-2 7-5-4 0-7 2-7 5ZM6 13h12l-2 8H8Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4Zm4 4h4"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/>',
    sunny: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
    moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4ZM17 9a4 4 0 0 1 0 6"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4ZM17 9l5 6M22 9l-5 6"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    game: '<path d="M7 8h10a5 5 0 0 1 5 5v2a3 3 0 0 1-5.4 1.8L15 15H9l-1.6 1.8A3 3 0 0 1 2 15v-2a5 5 0 0 1 5-5ZM8 10v4M6 12h4M16 11h.1M18 13h.1"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10 5 3h5l2 5 2-5h5l-3.5 7"/>',
    drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
  };
  const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  const dropShape = (fill) => `<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 3C30 17 36 24 36 31A16 15 0 0 1 4 31C4 24 10 17 20 3Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="13" cy="31" rx="3" ry="6" fill="#fff" opacity=".8"/></svg>`;
  const falling = {
    water: () => dropShape('#5bc0eb'),
    gold: () => dropShape('#ffc93c'),
    bug: () => `<svg viewBox="0 0 48 48" aria-hidden="true">${stroke('M10 20L3 15M9 29H2M11 37l-7 5M38 20l7-5M39 29h7M37 37l7 5M19 8l-4-6M29 8l4-6', 3)}<ellipse cx="24" cy="28" rx="16" ry="17" fill="#a9785a" stroke="${INK}" stroke-width="3"/><circle cx="24" cy="12" r="8" fill="#7d533c" stroke="${INK}" stroke-width="3"/>${stroke('M24 21V44', 2.5)}<circle cx="21" cy="11" r="2" fill="#fff"/><circle cx="28" cy="11" r="2" fill="#fff"/></svg>`,
  };
  Object.assign(falling, {
    clock: () => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#fff" stroke="${INK}" stroke-width="4"/>${stroke('M24 13V25L32 30', 4)}</svg>`,
    shield: () => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4L42 11V24Q40 38 24 45Q8 38 6 24V11Z" fill="#c8a2e8" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>${stroke('M15 24l7 7 12-13', 4)}</svg>`,
  });
  const card = (k) => k === 'pal' ? mascot('happy') : k === 'sun'
    ? `<svg class="plant-art" viewBox="0 0 200 200" aria-hidden="true">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M100 14V36" transform="rotate(${a} 100 100)" stroke="#ffb627" stroke-width="12" stroke-linecap="round"/>`).join('')}<circle cx="100" cy="100" r="52" fill="#ffd968" stroke="${INK}" stroke-width="4"/>${smallFace(94)}</svg>`
    : plant(k);
  /* Проводник — подсолнух Сеня, в том же стиле, что и Пал. */
  function sunflower(mood = 'happy') {
    const petals = (n, turn, fill) => Array.from({ length: n }, (_, i) => `<ellipse cx="100" cy="34" rx="13" ry="28" transform="rotate(${turn + (i * 360) / n} 100 78)" fill="${fill}" stroke="${INK}" stroke-width="3"/>`).join('');
    const face = mood === 'party'
      ? stroke('M77 72Q85 62 93 72M107 72Q115 62 123 72', 4.5) + `<path d="M86 86Q100 108 114 86Z" fill="#c2415a" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
      : eye(85, 71, 7.5) + eye(115, 71, 7.5) + stroke('M89 88Q100 100 111 88', 3.5);
    return `<svg class="sunflower" viewBox="0 0 200 200" aria-hidden="true">${shadow}${stroke('M100 110V158', 9)}<path d="M100 110V158" stroke="#4fbb62" stroke-width="4"/>
      ${leaf(96, 150, -72, 0.75)}${leaf(104, 144, 72, 0.75, '#48b35d')}
      <g class="breathe">${petals(12, 15, '#ffb627')}${petals(12, 0, '#ffd23f')}<circle cx="100" cy="78" r="37" fill="#c98a52" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="74" cy="87" rx="7" ry="4.5" fill="#ff8f9f"/><ellipse cx="126" cy="87" rx="7" ry="4.5" fill="#ff8f9f"/>${face}</g>
      <path d="M68 156H132L125 188Q122 194 114 194H86Q78 194 75 188Z" fill="#8fd3f4" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><rect x="62" y="150" width="76" height="16" rx="8" fill="#b5e3fa" stroke="${INK}" stroke-width="4"/></svg>`;
  }
  return { sunflower, card, falling, mascot, plant, icon, types: Object.keys(TYPES), defaultDays: (t) => TYPES[t].days };
})();
