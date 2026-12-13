"""Проверка папки www с имитацией Capacitor (сначала node tools/prepare-www.mjs)."""
import pathlib, re
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
FAKE = """window.calls = { scheduled: [], exit: 0 };
window.Capacitor = { Plugins: {
  App: { addListener: (e, f) => { window.back = f; }, exitApp: () => { window.calls.exit++; } },
  LocalNotifications: {
    requestPermissions: async () => ({ display: 'granted' }),
    getPending: async () => ({ notifications: window.calls.scheduled.map((n) => ({ id: n.id })) }),
    cancel: async () => { window.calls.scheduled = []; },
    schedule: async (o) => { window.calls.scheduled = o.notifications; },
  } } };"""
fails = []
def check(name, cond):
    print(('PASS ' if cond else 'FAIL ') + name)
    if not cond: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 360, 'height': 740}, locale='ru-RU'); errors = []
    g.on('pageerror', lambda e: errors.append(str(e)))
    g.route(re.compile('^https?://'), lambda r: r.abort())
    g.add_init_script(FAKE)
    g.goto((root / 'www/index.html').as_uri()); g.click('[data-action=start]'); g.wait_for_selector('.guide')
    back = lambda: (g.evaluate('window.back()'), g.wait_for_timeout(200))
    back(); check('back closes tour', g.is_hidden('#tour'))
    g.click('#fab'); g.fill('#f-name', 'Фикус'); g.click('#f-save'); g.wait_for_selector('#sheet', state='hidden')
    g.click('.seg a[href="#reminders"]'); g.click('[data-action=notify]'); g.wait_for_timeout(300)
    n = g.evaluate('window.calls.scheduled.map(x => ({ id: x.id, at: x.schedule.at.getTime(), now: Date.now(), title: x.title }))')
    check('3 notifications scheduled', len(n) == 3 and len({x['id'] for x in n}) == 3 and all(x['at'] > x['now'] and 0 < x['id'] < 2**31 for x in n))
    check('one day apart', len(n) == 3 and round((n[2]['at'] - n[0]['at']) / 864e5) == 2)
    check('says system reminders on', 'даже если приложение закрыто' in g.inner_text('.notice'))
    g.click('[data-action=notify]'); g.wait_for_timeout(300); check('turning off cancels', g.evaluate('window.calls.scheduled.length') == 0)
    g.click('#fab'); back(); check('back closes sheet', g.is_hidden('#sheet'))
    g.click('#nav a[href="#games"]'); g.click('[data-game=memory]'); back(); check('back closes game', g.is_hidden('#game'))
    back(); check('back returns to garden', g.evaluate('location.hash') == '#home' and g.evaluate('window.calls.exit') == 0)
    back(); check('back exits from garden', g.evaluate('window.calls.exit') == 1)
    check(f'no js errors {errors}', not errors)
    b.close()
print('FAILED:' if fails else 'ALL PASSED', fails or '')
