/* Уведомления. Три режима:
   native      — сборка через Capacitor + @capacitor/local-notifications (работает при закрытом приложении);
   web         — системные уведомления браузера, только пока приложение открыто;
   unsupported — ничего не имитируем. */
PP.notify = (function () {
  const native = () => window.Capacitor?.Plugins?.LocalNotifications || null;
  const secure = () => location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  let framed = true;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  let sw = null;

  function mode() {
    if (native()) return 'native';
    if (!('Notification' in window) || framed) return 'unsupported';
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (mobile && !sw) return 'unsupported';   // мобильным браузерам нужен service worker
    return 'web';
  }
  async function init() {
    if (document.querySelector('link[rel="manifest"]') && 'serviceWorker' in navigator && secure()) {
      try { await navigator.serviceWorker.register('sw.js'); sw = await navigator.serviceWorker.ready; } catch (e) { sw = null; }
    }
  }
  async function enable() {
    try {
      if (native()) return (await native().requestPermissions()).display === 'granted';
      return (await Notification.requestPermission()) === 'granted';
    } catch (e) { return false; }
  }
  const denied = () => !native() && 'Notification' in window && Notification.permission === 'denied';
  const active = () => PP.store.state.notify && mode() !== 'unsupported' && (mode() === 'native' || Notification.permission === 'granted');

  const timeOf = (p) => p.time || PP.store.state.time;
  const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) & 0x7fffffff;

  async function syncNative() {
    const api = native();
    if (!api) return;
    try {
      const pending = await api.getPending();
      if (pending.notifications.length) await api.cancel({ notifications: pending.notifications });
      if (!PP.store.state.notify) return;
      const list = PP.store.state.plants.flatMap((p) => {
        const at = PP.logic.parse(PP.logic.status(p).next);
        const [h, m] = timeOf(p).split(':').map(Number);
        at.setHours(h, m, 0, 0);
        while (at <= new Date()) at.setDate(at.getDate() + 1);
        return [0, 1, 2].map((day) => {
          const when = new Date(at);
          when.setDate(when.getDate() + day);
          return { id: (hash(p.id) % 700000000) * 3 + day, title: PP.t('n.pushTitle'), body: PP.t('n.pushBody', { name: p.name }), schedule: { at: when, allowWhileIdle: true } };
        });
      });
      if (list.length) await api.schedule({ notifications: list });
    } catch (e) { console.warn('notifications', e); }
  }

  async function check() {
    if (mode() !== 'web' || !active()) return;
    const now = new Date();
    const hm = now.toTimeString().slice(0, 5);
    let changed = false;
    for (const p of PP.store.state.plants) {
      if (!PP.logic.status(p).needs || p.notified === PP.logic.today() || hm < timeOf(p)) continue;
      const opts = { body: PP.t('n.pushBody', { name: p.name }), tag: p.id };
      try {
        if (sw) await sw.showNotification(PP.t('n.pushTitle'), Object.assign({ icon: 'assets/icon-192.png' }, opts));
        else new Notification(PP.t('n.pushTitle'), opts);
        p.notified = PP.logic.today(); changed = true;
      } catch (e) { console.warn('notifications', e); }
    }
    if (changed) PP.store.save();
  }
  return { init, mode, enable, denied, active, check, sync: syncNative };
})();
