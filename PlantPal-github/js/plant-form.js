/* Шторки растения: карточка с деталями и форма добавления/редактирования. */
PP.plantForm = (function () {
  const { t } = PP;
  let draft = null;

  function details(id) {
    const p = PP.store.plant(id);
    if (!p) return;
    const { esc, date, picture, statusChip, waterButton, sheet } = PP.ui;
    const s = PP.logic.status(p);
    const P = PP.progress, st = PP.store.state;
    const log = P.logOf(st, id).slice().reverse(), done = log.filter((l) => P.kindOf(l) !== 'early');
    const g = P.stage(st, id);
    const chip = (l) => `<span class="chip chip-kind-${P.kindOf(l)}">${t('kind.' + P.kindOf(l))}</span>`;
    const when = (l) => date(l.date) + (l.at ? ', ' + new Date(l.at).toTimeString().slice(0, 5) : '');
    const list = (rows, html) => `<ul class="history">${rows.slice(0, 20).map(html).join('')}</ul>`;
    sheet(p.name, `<div class="photo-big">${picture(p)}</div>
      <p class="center">${statusChip(p)} <span class="muted">${p.species ? esc(p.species) : t('type.' + p.type)}</span></p>
      <div class="card growth"><span class="growth-art">${PP.art.plant(p.type, g.stage)}</span><span><b>${t('grow.title')}: ${t('stage.' + g.stage)}</b>
        <span class="meter"><i style="width:${100 * g.part}%"></i></span><small>${g.next == null ? t('grow.max') : t('grow.left', { n: g.left })}</small><small class="muted">${t('grow.how')}</small></span></div>
      <dl class="facts"><div><dt>${t('last.label')}</dt><dd>${date(p.last)}</dd></div><div><dt>${t('next.label')}</dt><dd>${date(s.next)}</dd></div>
        <div><dt>${t('f.interval')}</dt><dd>${t('f.days', { n: p.interval })}</dd></div><div><dt>${t('f.time')}</dt><dd>${p.time || PP.store.state.time}</dd></div><div><dt>${t('d.count')}</dt><dd id="d-count">${log.length}</dd></div></dl>
      ${waterButton(p)}
      ${p.notes ? `<h3>${t('f.notes')}</h3><p class="notes">${esc(p.notes)}</p>` : ''}
      <h3>${t('d.reminders')}</h3>${done.length ? list(done, (l) => `<li><span><b>${l.due ? t('d.dueOn', { date: date(l.due) }) : date(l.date)}</b><small>✓ ${when(l)}</small></span>${chip(l)}</li>`) : `<p class="muted">${t('d.noReminders')}</p>`}
      <h3>${t('d.history')}</h3>${log.length ? list(log, (l) => `<li><span>${when(l)}</span>${chip(l)}<b>+${l.points}</b></li>`) : `<p class="muted">${t('d.noHistory')}</p>`}
      <div class="pair"><button class="btn btn-soft" data-action="edit" data-id="${id}">${t('d.edit')}</button><button class="btn btn-danger" data-action="ask-delete" data-id="${id}">${t('d.delete')}</button></div>`);
  }

  function confirm(text, yesLabel, action, id) {
    PP.ui.sheet('PlantPal', `<div class="center confirm">${PP.art.mascot('thirsty')}<p>${PP.ui.esc(text)}</p></div>
      <div class="pair"><button class="btn btn-soft" data-action="close">${t('f.cancel')}</button><button class="btn btn-danger" data-action="${action}" data-id="${id || ''}">${yesLabel}</button></div>`);
  }

  function lastOptions(value) {
    const L = PP.logic, today = L.today();
    const fmt = new Intl.DateTimeFormat(PP.i18n.locale(), { day: 'numeric', month: 'long', year: 'numeric' });
    const dates = Array.from({ length: 91 }, (_, i) => L.addDays(today, -i));
    if (!dates.includes(value)) dates.push(value);
    return dates.map((d, i) => `<option value="${d}" ${d === value ? 'selected' : ''}>${i === 0 ? t('date.today') + ', ' : i === 1 ? t('date.yesterday') + ', ' : ''}${fmt.format(L.parse(d))}</option>`).join('');
  }

  function photoBlock() {
    const { $ } = PP.ui;
    $('#photo-preview').innerHTML = draft.photo ? `<img src="${draft.photo}" alt="">` : PP.art.plant(draft.type);
    $('#photo-label').textContent = t(draft.photo ? 'f.photoChange' : 'f.gallery');
    $('#photo-remove').hidden = !draft.photo;
  }

  function form(id) {
    const p = id ? PP.store.plant(id) : null;
    draft = p ? { ...p, photo: PP.store.photo(id), touched: true } : { id: null, type: 'other', name: '', interval: 7, last: PP.logic.today(), time: '', notes: '', photo: null, touched: false };
    const { esc, sheet, timeSelects, $ } = PP.ui;
    sheet(t(p ? 'plant.edit' : 'plant.add'), `<form id="plant-form" novalidate>
      <span class="label">${t('f.photo')}</span>
      <div class="photo-row"><div class="photo-preview" id="photo-preview"></div><div class="stack">
        <label class="btn btn-primary"><span>📷 ${t('f.camera')}</span><input id="f-camera" class="vh" type="file" accept="image/*" capture="environment"></label>
        <label class="btn btn-soft"><span id="photo-label"></span><input id="f-photo" class="vh" type="file" accept="image/*"></label>
        <button type="button" class="link" id="photo-remove" data-action="photo-remove">${t('f.photoRemove')}</button></div></div>
      <p class="error" id="err-photo" role="alert" hidden></p>
      <div id="ai-box" class="ai-box" role="status"></div>
      <label class="label" for="f-name">${t('f.name')}</label>
      <input id="f-name" type="text" maxlength="40" value="${esc(draft.name)}" placeholder="${esc(t('f.namePh'))}">
      <p class="error" id="err-name" role="alert" hidden>${t('err.name')}</p>
      <label class="label" for="f-species">${t('f.species')}</label>
      <input id="f-species" type="text" maxlength="60" value="${esc(draft.species || '')}" placeholder="${esc(t('f.speciesPh'))}">
      <span class="label">${t('f.type')}</span>
      <div class="types">${PP.art.types.map((k) => `<button type="button" class="type" data-action="type" data-type="${k}" aria-pressed="${k === draft.type}">${PP.art.plant(k)}<span>${t('type.' + k)}</span></button>`).join('')}</div>
      <span class="label">${t('f.interval')}</span>
      <div class="stepper"><button type="button" class="round" data-action="step" data-d="-1" aria-label="${t('f.less')}">−</button><output id="f-days">${t('f.days', { n: draft.interval })}</output><button type="button" class="round" data-action="step" data-d="1" aria-label="${t('f.more')}">+</button></div>
      <label class="label" for="f-last">${t('f.last')}</label><select id="f-last">${lastOptions(draft.last)}</select>
      <span class="label">${t('f.time')}</span>${timeSelects('f', draft.time, true)}
      <label class="label" for="f-notes">${t('f.notes')}</label><textarea id="f-notes" rows="3" maxlength="500" placeholder="${esc(t('f.notesPh'))}">${esc(draft.notes)}</textarea>
      <button class="btn btn-primary wide" type="submit" id="f-save">${PP.art.icon('check')}<span>${t('f.save')}</span></button></form>`);
    photoBlock();
    ai = { busy: false, result: null, error: null, ctl: null };
    aiBlock();
    PP.ai.ready.then(() => { if ($('#ai-box')) aiBlock(); });
    $('#f-name').addEventListener('input', () => { $('#err-name').hidden = true; });
    $('#f-photo').addEventListener('change', onPhoto);
    $('#f-camera').addEventListener('change', onPhoto);
    $('#plant-form').addEventListener('submit', onSubmit);
  }

  function resize(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 800 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }
  async function onPhoto(e) {
    const file = e.target.files[0];
    const { $ } = PP.ui, err = $('#err-photo'), save = $('#f-save'), mine = draft;
    e.target.value = '';
    if (!file) return;
    err.hidden = true;
    if (!file.type.startsWith('image/')) { err.textContent = t('err.photoType'); err.hidden = false; return; }
    save.disabled = true; $('#photo-label').textContent = t('f.photoWait');
    let data = null;
    try { data = await resize(file); } catch (x) { data = null; }
    if (draft !== mine || !save.isConnected) return;   // форму уже закрыли
    if (data) draft.photo = data; else { err.textContent = t('err.photoRead'); err.hidden = false; }
    save.disabled = false; photoBlock();
    if (!data) return;
    ai.ctl?.abort();
    ai = { busy: false, result: null, error: null, ctl: null };
    aiBlock();
    await PP.ai.ready;
    if (draft === mine && save.isConnected && draft.photo === data && !draft.id && PP.ai.state === 'ready') identify();
  }

  /* ---- распознавание ---- */
  let ai = { busy: false, result: null, error: null, ctl: null };
  function aiBlock() {
    const box = PP.ui.$('#ai-box');
    if (!box) return;
    const { esc } = PP.ui, r = ai.result;
    if (PP.ai.state === 'off') { box.innerHTML = `<p class="ai-note">${t('ai.off')}</p>`; return; }
    if (PP.ai.state !== 'ready' || !draft.photo) { box.innerHTML = ''; return; }
    if (ai.busy) { box.innerHTML = `<div class="ai-card busy">${PP.art.mascot('happy')}<b>${t('ai.working')}</b></div>`; return; }
    const denied = ai.error === 'ai.denied';
    box.innerHTML = (r ? `<div class="ai-card"><span><b>${t('ai.result', { species: esc(r.species) })}</b>${r.latin ? `<i>${esc(r.latin)}</i>` : ''}<span class="chip">${t('ai.sure.' + r.confidence)}</span><small>${t('ai.check')}</small></span></div>` : '') +
      (ai.error ? `<p class="error">${t(ai.error)}</p>` : '') +
      (denied ? '' : `<button type="button" class="btn btn-water wide" data-action="identify">✨ ${t('ai.identify')}</button><p class="ai-note">${t('ai.privacy')}</p>`);
  }
  async function identify() {
    const mine = draft, photo = draft.photo, { $ } = PP.ui;
    const ctl = new AbortController();
    ai.ctl?.abort();
    ai = { busy: true, result: null, error: null, ctl };
    aiBlock();
    const current = () => draft === mine && draft.photo === photo && ai.ctl === ctl && !!$('#ai-box');
    /* что пользователь уже вписал сам, не перезаписываем */
    const before = { name: $('#f-name').value, species: $('#f-species').value };
    try {
      const r = await PP.ai.identify(photo, ctl.signal);
      if (!current()) return;
      ai.result = r;
      draft.type = r.type;
      document.querySelectorAll('.type').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === r.type));
      if (r.interval) { draft.interval = r.interval; draft.touched = true; setDays(r.interval); }
      const fill = (sel, was, value) => { const el = $(sel); if (value && el.value === was) el.value = value; };
      fill('#f-species', before.species, r.species);
      if (!before.name.trim()) fill('#f-name', before.name, r.nickname || r.species);
      $('#err-name').hidden = true;
    } catch (e) {
      if (!current() || e?.code === 'cancelled') return;
      ai.error = { not_granted: 'ai.denied', sampling_disabled: 'ai.denied', rate_limited: 'ai.limit', not_plant: 'ai.notPlant' }[e?.code] || 'ai.fail';
    }
    ai.busy = false; aiBlock();
  }

  async function onSubmit(e) {
    e.preventDefault();
    const { $, close, toast } = PP.ui;
    const name = $('#f-name').value.trim();
    if (!name) { $('#err-name').hidden = false; $('#f-name').focus(); return; }
    const h = $('#f-h').value;
    const { photo, touched, ...data } = draft;
    ai.ctl?.abort();
    Object.assign(data, { name, species: $('#f-species').value.trim(), last: $('#f-last').value, time: h ? `${h}:${$('#f-m').value}` : '', notes: $('#f-notes').value.trim() });
    delete data.notified;
    const plants = PP.store.state.plants;
    if (data.id) plants[plants.findIndex((p) => p.id === data.id)] = data;
    else { data.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); plants.push(data); }
    close();
    await PP.store.setPhoto(data.id, photo);
    PP.store.save();
    if (!PP.store.failed) toast(t('toast.saved'));
  }

  const actions = {
    type(el) {
      draft.type = el.dataset.type;
      document.querySelectorAll('.type').forEach((b) => b.setAttribute('aria-pressed', b === el));
      if (!draft.touched) setDays(PP.art.defaultDays(draft.type));
      photoBlock();
    },
    step(el) { draft.touched = true; setDays(draft.interval + Number(el.dataset.d)); },
    'photo-remove'() { draft.photo = null; ai.ctl?.abort(); ai = { busy: false, result: null, error: null, ctl: null }; photoBlock(); aiBlock(); },
    identify() { identify(); },
  };
  function setDays(n) {
    draft.interval = Math.min(90, Math.max(1, n));
    PP.ui.$('#f-days').textContent = t('f.days', { n: draft.interval });
  }
  return { details, form, confirm, actions };
})();
