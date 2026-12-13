/* Хранилище: состояние в localStorage, фото в IndexedDB. Для Android заменяется только этот файл. */
PP.store = (function () {
  const KEY = 'plantpal.v1';
  const fresh = () => ({ lang: null, tourSeen: false, name: '', time: '18:00', notify: false, theme: 'auto', sound: true, level: 'easy', points: 0, plants: [], log: [], days: [], awards: {}, games: { date: '', earned: 0, best: {} } });
  const photos = new Map();
  let state = fresh();
  let db = null;
  let failed = false;
  const listeners = [];
  const fail = () => { failed = true; listeners.forEach((f) => f()); };

  const openDb = () => new Promise((res) => {
    try {
      const r = indexedDB.open('plantpal', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos');
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
  const tx = (mode, fn) => new Promise((res, rej) => {
    const t = db.transaction('photos', mode);
    const out = fn(t.objectStore('photos'));
    t.oncomplete = () => res(out);
    t.onerror = t.onabort = () => rej(t.error);
  });

  async function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) state = Object.assign(fresh(), JSON.parse(raw));
    } catch (e) { failed = true; }
    db = await openDb();
    if (db) {
      try {
        await tx('readonly', (s) => {
          s.openCursor().onsuccess = (e) => {
            const c = e.target.result;
            if (c) { photos.set(c.key, c.value); c.continue(); }
          };
        });
      } catch (e) { failed = true; }
    }
  }
  function save() {
    if (PP.progress) PP.progress.sync(state);
    try { localStorage.setItem(KEY, JSON.stringify(state)); failed = false; } catch (e) { fail(); }
    listeners.forEach((f) => f());
  }
  async function setPhoto(id, data) {
    if (data) photos.set(id, data); else photos.delete(id);
    if (!db) return fail();
    try { await tx('readwrite', (s) => (data ? s.put(data, id) : s.delete(id))); } catch (e) { fail(); }
  }
  async function reset() {
    for (const id of [...photos.keys()]) await setPhoto(id, null);
    state = fresh();
    try { localStorage.removeItem(KEY); } catch (e) { fail(); }
  }
  return {
    load, save, setPhoto, reset,
    get state() { return state; },
    get failed() { return failed; },
    photo: (id) => photos.get(id) || null,
    plant: (id) => state.plants.find((p) => p.id === id),
    onChange: (f) => listeners.push(f),
    reload() { try { const r = localStorage.getItem(KEY); if (r) state = Object.assign(fresh(), JSON.parse(r)); } catch (e) { /* оставляем текущее */ } },
  };
})();
