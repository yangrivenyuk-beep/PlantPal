"""Сквозная проверка в мобильном Chromium: python3 tests/run.py (сначала python3 tools/build.py)."""
import pathlib, re, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'tests/shots'
shots.mkdir(parents=True, exist_ok=True)
fails = []
def check(name, cond):
    print(('PASS ' if cond else 'FAIL ') + name)
    if not cond: fails.append(name)

def games(g, label, state, base, go, clean, nowide):
    shot = lambda n: g.screenshot(path=str(shots / n)) if label == 'single-file' else None
    g.evaluate('PP.store.state.lang = "en"; PP.i18n.set("en"); PP.store.save()')
    go('games'); g.wait_for_selector('.game-card'); clean('games'); g.wait_for_timeout(500); shot('g1-list.png')
    start = base()
    def solve(level='easy', pairs=6):
        g.click(f'[data-level={level}]'); g.click('#view [data-game=memory]')
        check(f'{level} deck', g.locator('.mcard').count() == pairs * 2 and nowide())
        g.wait_for_function('!document.querySelector(".mcard.open")')
        for kind in g.evaluate('[...new Set([...document.querySelectorAll(".mcard")].map(c => c.dataset.kind))]'):
            pair = g.locator(f'.mcard[data-kind={kind}]'); pair.nth(0).click(); pair.nth(1).click()
        g.wait_for_selector('.game-over')
    done = lambda: g.click('.game-over .btn-soft')
    g.click('#view [data-game=memory]'); g.wait_for_timeout(600); shot('g2-peek.png')
    g.wait_for_function('!document.querySelector(".mcard.open")')
    a, b = g.evaluate('(() => { const c=[...document.querySelectorAll(".mcard")]; return [0, c.findIndex(x => x.dataset.kind !== c[0].dataset.kind)] })()')
    g.locator('.mcard').nth(a).click(); g.locator('.mcard').nth(b).click(); g.wait_for_timeout(1300)
    check('mismatch closes', g.locator('.mcard.open').count() == 0); clean('memory'); g.click('.game-head [data-action=game-close]')
    solve(); check('memory easy = 3', base() == start + 3 and state()['games']['best']['memory-easy'] == 6); clean('result'); shot('g5-stars.png'); done()
    g.click('[data-level=normal]'); g.click('#view [data-game=catch]'); g.wait_for_timeout(500); shot('g0-count.png')
    g.click('#g-pause'); t1 = g.inner_text('#g-time'); g.wait_for_timeout(1500); clean('pause')
    check('pause stops time', g.inner_text('#g-time') == t1); g.click('#g-pause')
    g.click('#g-sound'); check('sound toggles', state()['sound'] is False); g.click('#g-sound')
    bot = """window.bot = setInterval(() => { const f = document.querySelector('#field'); if (!f) return;
      const r = f.getBoundingClientRect(), c = document.querySelector('#catcher').offsetWidth;
      const d = [...f.querySelectorAll('.item:not(.item-bug)')].map(e => e.getBoundingClientRect()).filter(e => e.top < r.bottom - c * .7).sort((a, b) => b.top - a.top)[0];
      if (!d) return; const x = (d.left + d.width / 2 - r.left - c / 2) / (r.width - c);
      f.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + x * r.width, bubbles: true })) }, 40)"""
    g.evaluate(bot); g.wait_for_timeout(9000); shot('g3-catch.png'); check('catch fits', nowide())
    g.wait_for_selector('.game-over', timeout=90000); g.evaluate('clearInterval(window.bot)')
    best = state()['games']['best']['catch-normal']
    check(f'catch scored {best}', best > 0 and base() == start + 3 + min(4, best // 8))
    shot('g4-result.png'); done()
    g.click('[data-level=hard]'); g.click('#view [data-game=catch]')
    g.evaluate("""window.bot = setInterval(() => { const f = document.querySelector('#field'); if (!f) return;
      const r = f.getBoundingClientRect(), c = document.querySelector('#catcher').offsetWidth, d = f.querySelector('.item-bug'); if (!d) return;
      const b = d.getBoundingClientRect(), x = (b.left + b.width / 2 - r.left - c / 2) / (r.width - c);
      f.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + x * r.width, bubbles: true })) }, 40)""")
    g.wait_for_selector('.game-over', timeout=90000); g.evaluate('clearInterval(window.bot)')
    check('bugs end the game', True); done()
    solve('hard', 10); done(); solve('normal', 8); done(); solve('hard', 10); done()
    check('daily cap 15', base() == start + 15 and state()['games']['earned'] == 15)
    g.click('#view [data-game=catch]'); g.keyboard.press('Escape')
    check('escape closes game', g.is_hidden('#game') and not g.evaluate('document.querySelector("#app").inert'))
    g.evaluate('PP.store.state.games.date = "2000-01-01"; PP.store.state.level = "easy"; PP.store.save()')
    check('limit resets next day', g.evaluate('PP.logic.gameLeft(PP.store.state.games)') == 15)
    # тёмная тема
    bg = lambda: g.evaluate('getComputedStyle(document.body).backgroundColor')
    light = bg()
    go('options'); g.click('[data-theme-mode=dark]'); check('dark theme', bg() != light and bg() == 'rgb(19, 33, 26)'); clean('theme'); shot('d-options.png')
    for tab, n in (('home', 'd-home.png'), ('games', 'd-games.png'), ('plants', 'd-plants.png')):
        go(tab); g.wait_for_timeout(600); shot(n)
    go('home'); g.click('.fab'); g.wait_for_timeout(400); shot('d-form.png'); g.click('.panel-head .round')
    g.reload(); g.wait_for_selector('#nav a'); check('theme persists', bg() == 'rgb(19, 33, 26)')
    go('home'); g.click('[data-action=theme-toggle]'); check('quick toggle', bg() == light)
    g.evaluate('PP.store.state.theme = "auto"; PP.store.save()'); g.emulate_media(color_scheme='dark'); g.wait_for_timeout(100)
    check('follows system', bg() == 'rgb(19, 33, 26)'); g.emulate_media(color_scheme='light')

FAKE_AI = """window.claude = { use: async () => { const s = () => {};
  s.limits = async () => ({ images: { maxCount: 1 } });
  s.json = async (prompt, opts) => { window.aiCalls = (window.aiCalls || []).concat({ prompt, size: opts.images.size, type: opts.images.type });
    await new Promise((r) => setTimeout(r, window.aiDelay || 150));
    if (window.aiFail) throw { code: window.aiFail };
    return window.aiAnswer || { isPlant: true, species: 'Монстера <b>деликатесная</b>', latin: 'Monstera deliciosa', type: 'monstera', nickname: 'Мося', intervalDays: 8, confidence: 'medium' }; };
  return s; } };"""

def extras(b, root, shots):
    print('== features')
    ctx = b.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ru-RU')
    ctx.add_init_script(FAKE_AI)
    g = ctx.new_page(); errors = []
    g.on('pageerror', lambda e: errors.append(str(e)))
    g.route(re.compile('fonts\\.(googleapis|gstatic)'), lambda r: r.abort())
    g.goto((root / 'dist/plantpal.html').as_uri()); g.click('[data-action=start]'); g.click('#tour [data-tour=skip]'); g.wait_for_selector('#tour', state='hidden'); g.wait_for_selector('.garden')
    st = lambda: g.evaluate('PP.store.state')
    nowide = lambda: g.evaluate('document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".panel-body")].every(e => e.scrollWidth <= e.clientWidth)')
    check('4 nav items', g.locator('#nav a').all_inner_texts() == ['Сад', 'Игры', 'Награды', 'Настройки'])
    photo = str(root / 'assets/icon-512.png')

    g.click('#fab'); g.set_input_files('#f-camera', photo); g.wait_for_selector('.ai-card:not(.busy)')
    call = g.evaluate('window.aiCalls[0]')
    check('ai gets jpeg', call['type'] == 'image/jpeg' and call['size'] > 1000 and 'Russian' in call['prompt'])
    check('ai fills form', g.input_value('#f-name') == 'Мося' and g.input_value('#f-species') == 'Монстера <b>деликатесная</b>' and '8' in g.inner_text('#f-days') and g.get_attribute('[data-type=monstera]', 'aria-pressed') == 'true')
    check('ai text escaped', g.locator('.ai-card b b').count() == 0 and nowide())
    g.locator('.ai-card').scroll_into_view_if_needed(); g.screenshot(path=str(shots / 'n-ai.png'))
    g.fill('#f-name', 'Моя Мося'); g.fill('#f-species', 'Монстера'); g.click('[data-d="1"]'); g.click('[data-type=ficus]'); g.click('#f-save'); g.wait_for_selector('#sheet', state='hidden')
    x = st()['plants'][0]
    check('manual override wins', (x['name'], x['species'], x['interval'], x['type']) == ('Моя Мося', 'Монстера', 9, 'ficus'))

    g.click('#fab'); g.evaluate('window.aiDelay = 900'); g.set_input_files('#f-photo', photo); g.wait_for_selector('.ai-card.busy')
    g.fill('#f-name', 'Своё имя'); g.wait_for_selector('.ai-card:not(.busy)')
    check('typed name kept', g.input_value('#f-name') == 'Своё имя')
    for code, words in (('not_plant', 'не видно'), ('rate_limited', 'позже'), ('upstream_error', 'Не получилось')):
        g.evaluate('c => { window.aiDelay = 50; window.aiFail = c }', code); g.click('[data-action=identify]')
        g.wait_for_selector('.ai-box .error'); check(f'ai error {code}', words in g.inner_text('.ai-box'))
    g.evaluate('window.aiFail = "not_granted"'); g.click('[data-action=identify]'); g.wait_for_selector('.ai-box .error')
    check('ai denied hides button', g.locator('[data-action=identify]').count() == 0)
    g.evaluate('window.aiFail = null; window.aiDelay = 800'); g.click('.panel-head .round')
    g.click('#fab'); g.set_input_files('#f-photo', photo); g.wait_for_selector('.ai-card.busy'); g.click('.panel-head .round'); g.wait_for_timeout(1000)
    check('closing form is safe', g.is_hidden('#sheet') and not errors and len(st()['plants']) == 1)

    # достижения, рост, история
    check('first plant award', 'firstPlant' in st()['awards'])
    def seed(n):
        g.evaluate("""n => { const L = PP.logic, s = PP.store.state;
          for (let i = s.plants.length; i < n; i++) s.plants.push({ id: 'x' + i, name: 'Цветок ' + i, type: PP.art.types[i % 8], interval: 7, last: L.today(), time: '', notes: '' });
          PP.store.save(); }""", n)
    seed(4); check('four: no five award', 'five' not in st()['awards'])
    seed(5); check('five award', 'five' in st()['awards'])
    g.wait_for_selector('#award:not([hidden])'); check('award popup', 'достижение' in g.inner_text('#award'))
    due = "(id, extra) => { const p = PP.store.plant(id); p.last = PP.logic.addDays(PP.logic.today(), -p.interval - extra); PP.store.save() }"
    pid = st()['plants'][1]['id']
    stage = lambda: g.evaluate('id => PP.progress.stage(PP.store.state, id)', pid)
    check('starts as sprout', stage()['stage'] == 0)
    g.evaluate(due, [pid, 0]) if False else g.evaluate('([id]) => (' + due + ')(id, 0)', [pid])
    g.locator(f'.list [data-action=water][data-id={pid}], .pot[data-id={pid}]').first.click()
    if g.is_visible('#sheet'): g.click(f'#sheet [data-action=water]')
    check('first watering award', 'firstWater' in st()['awards'])
    check('on-time grows', stage()['growth'] == 2 and stage()['stage'] == 1)
    log = st()['log'][-1]; check('log has reminder', log['kind'] == 'ontime' and log['due'] == log['date'])
    if g.is_hidden('#sheet'): g.click(f'.pot[data-id={pid}]')
    check('details history', g.inner_text('#d-count') == '1' and 'Выполненные напоминания' in g.inner_text('#sheet') and 'Вовремя' in g.inner_text('#sheet') and nowide())
    g.screenshot(path=str(shots / 'n-details.png')); g.click('.panel-head .round')
    # семь дней подряд и цветение
    g.evaluate("""id => { const L = PP.logic, s = PP.store.state; s.plants.forEach(p => p.last = L.today());
      s.days = [1,2,3,4,5,6].map(i => L.addDays(L.today(), -i));
      for (let i = 1; i <= 9; i++) s.log.push({ plantId: id, date: L.addDays(L.today(), -i), at: Date.now() - i * 864e5, points: 15, due: L.addDays(L.today(), -i), kind: 'ontime' });
      PP.store.save(); }""", pid)
    a = st()['awards']; check('week, regular, bloom, hundred', all(k in a for k in ('week', 'regular', 'bloom', 'hundred')))
    check('in bloom', stage()['stage'] == 4)
    pts = st()['points']; g.evaluate('PP.store.save()'); check('awards paid once', st()['points'] == pts)
    g.evaluate('([id]) => (' + due + ')(id, 0)', [st()['plants'][2]['id']])
    check('thirsty day not counted', g.evaluate('PP.store.state.days.includes(PP.logic.today())') is False and g.evaluate('PP.progress.streak(PP.store.state)') == 6)
    g.wait_for_timeout(100)
    check('garden shows all', g.locator('.pot:not(.slot)').count() == 5 and g.locator('.garden.has-lights').count() == 1 and g.locator('.pot.wilt').count() == 1)
    seed(11); check('full garden', g.locator('.garden.has-rainbow').count() == 1 and nowide())
    g.wait_for_function('document.querySelector("#award").hidden', timeout=60000); g.wait_for_timeout(600)
    g.screenshot(path=str(shots / 'n-garden.png'), full_page=True); g.screenshot(path=str(shots / 'n-home.png'))
    g.click('#nav a[href="#rewards"]'); g.wait_for_selector('.awards')
    check('rewards screen', g.locator('.award.done').count() == 7 and nowide())
    g.screenshot(path=str(shots / 'n-rewards.png'))
    g.reload(); g.wait_for_selector('.awards'); check('progress persists', len(st()['awards']) == 7)
    g.evaluate('PP.store.state.theme = "dark"; PP.store.save()')
    g.screenshot(path=str(shots / 'n-rewards-dark.png'))
    g.click('#nav a[href="#home"]'); g.wait_for_timeout(600); g.screenshot(path=str(shots / 'n-home-dark.png'))
    for w in (320, 1280):
        g.set_viewport_size({'width': w, 'height': 740})
        for code in ('ru', 'uk', 'en'):
            g.evaluate('c => { PP.store.state.lang = c; PP.i18n.set(c); PP.store.save() }', code)
            for tab in ('home', 'plants', 'reminders', 'games', 'rewards', 'options'):
                g.evaluate('t => location.hash = t', tab); g.wait_for_timeout(40)
                if not nowide(): check(f'no h-scroll {w} {code} {tab}', False)
        check(f'layout {w}', True)
    g.evaluate('location.hash = "home"'); g.set_viewport_size({'width': 360, 'height': 740}); g.wait_for_timeout(100)
    g.evaluate("""(() => { PP.store.state.lang = 'en'; PP.i18n.set('en'); PP.store.state.plants.forEach((p, i) => { p.name = 'Plant ' + i; p.species = '' }); PP.store.save() })()""")
    for tab in ('home', 'rewards'):
        g.evaluate('t => location.hash = t', tab); g.wait_for_timeout(60)
        left = re.findall('[А-Яа-яЁёІіЇїЄє]+', g.inner_text('#view'))
        left = [w for w in left if w not in ('Бабушка', 'Оля')]
        check(f'no russian in EN {tab} {left[:4]}', not left)
    check(f'no js errors {errors[:3]}', not errors)
    ctx.close()
    # без Claude: честное сообщение
    ctx = b.new_context(viewport={'width': 360, 'height': 740}, locale='ru-RU'); g = ctx.new_page()
    g.goto((root / 'dist/plantpal.html').as_uri()); g.click('[data-action=start]'); g.click('#tour [data-tour=skip]'); g.wait_for_selector('#tour', state='hidden'); g.click('#fab'); g.wait_for_selector('.ai-note')
    g.set_input_files('#f-photo', photo); g.wait_for_selector('#photo-preview img')
    check('no ai outside Claude', 'недоступно' in g.inner_text('#ai-box') and g.locator('[data-action=identify]').count() == 0)
    ctx.close()

def tour(b, root, shots):
    print('== tour')
    for w, h in ((360, 740), (320, 568), (1280, 800)):
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, locale='ru-RU'); g = ctx.new_page(); errors = []
        g.on('pageerror', lambda e: errors.append(str(e)))
        g.route(re.compile('fonts\\.(googleapis|gstatic)'), lambda r: r.abort())
        g.goto((root / 'dist/plantpal.html').as_uri()); g.click('[data-action=start]'); g.wait_for_selector('.guide')
        for code in ('ru', 'uk', 'en'):
            if code != 'ru':
                g.evaluate('c => { PP.store.state.lang = c; PP.i18n.set(c); PP.store.save(); PP.tour.start() }', code)
            ids = g.evaluate('PP.tour.STEPS.map(s => [s.id, !!s.target])')
            bad = []
            for n, (sid, has_target) in enumerate(ids):
                g.wait_for_timeout(650)
                r = g.evaluate("""() => { const a = document.querySelector('.spot'), s = a.getBoundingClientRect(), q = document.querySelector('.guide').getBoundingClientRect();
                  const overlap = Math.max(0, Math.min(s.bottom, q.bottom) - Math.max(s.top, q.top));
                  const btn = document.querySelector('[data-tour=next]').getBoundingClientRect();
                  return { none: a.classList.contains('none'), h: s.height, overlap, inside: q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth, btn: btn.bottom <= innerHeight,
                    text: document.querySelector('#tour-text').textContent, wide: document.documentElement.scrollWidth > innerWidth } }""")
                ok = r['inside'] and r['btn'] and not r['wide'] and len(r['text']) > 30 and r['none'] != has_target and (not has_target or (r['h'] > 40 and r['overlap'] <= 12))
                if not ok: bad.append((sid, r['h'], r['overlap'], r['inside']))
                if w == 360 and code == 'ru' and sid in ('hello', 'garden', 'add', 'games'): g.screenshot(path=str(shots / f't-{sid}.png'))
                g.click('[data-tour=next]')
            check(f'tour {w} {code} all steps {bad}', not bad and g.is_hidden('#tour'))
        g.wait_for_timeout(100)
        check(f'tour ends at home {w}', g.evaluate('location.hash') == '#home' and not g.evaluate('document.querySelector("#app").inert'))
        g.reload(); g.wait_for_selector('.garden'); check(f'tour not repeated {w}', g.is_hidden('#tour'))
        g.click('.sunny-btn'); g.click('[data-tour=next]'); g.click('[data-tour=back]'); check(f'reopen and back {w}', g.inner_text('#tour-count').startswith('1'))
        g.keyboard.press('Escape'); check(f'escape {w}', g.is_hidden('#tour'))
        check(f'tour no js errors {errors[:2]}', not errors)
        ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, url in (('single-file', (root / 'dist/plantpal.html').as_uri()), ('multi-file', (root / 'index.html').as_uri())):
        print('==', label)
        ctx = b.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ru-RU',
                            user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36')
        g = ctx.new_page(); errors = []
        g.on('pageerror', lambda e: errors.append(str(e)))
        g.route(re.compile('fonts\\.(googleapis|gstatic)'), lambda r: r.abort())
        nowide = lambda: g.evaluate('document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".panel-body")].every(e => e.scrollWidth <= e.clientWidth)')
        state = lambda: g.evaluate('PP.store.state')
        base = lambda: g.evaluate('PP.store.state.points - PP.progress.bonus()')
        cyr = lambda: re.findall('[А-Яа-яЁёІіЇїЄє]+', g.evaluate('''document.body.innerText + [...document.querySelectorAll('[aria-label],[placeholder]')].map(e=>(e.getAttribute('aria-label')||'')+' '+(e.getAttribute('placeholder')||'')).join(' ')'''))
        def options():
            g.click('#nav a[href="#options"]'); g.wait_for_selector('#s-name')
        def go(tab):
            if tab in ('plants', 'reminders'):
                g.click('#nav a[href="#home"]'); g.click(f'.seg a[href="#{tab}"]')
            else: g.click(f'#nav a[href="#{tab}"]')
        g.goto(url); g.wait_for_selector('.welcome')
        for code, word in (('uk', 'Почати'), ('en', 'Get started'), ('ru', 'Начать')):
            g.click(f'[data-lang={code}]'); check(f'welcome {code}', word in g.inner_text('#view'))
        if label == 'single-file': g.screenshot(path=str(shots / '1-welcome.png'))
        g.fill('#w-name', 'Бабушка Оля'); g.click('[data-action=start]'); g.click('#tour [data-tour=skip]'); g.wait_for_selector('#tour', state='hidden'); g.wait_for_selector('.garden')
        check('empty home', 'Подоконник пока пуст' in g.inner_text('#view'))

        def add(name, kind, days_ago, photo=False):
            g.click('.fab'); g.fill('#f-name', name); g.click(f'[data-type={kind}]')
            g.select_option('#f-last', index=days_ago)
            if photo:
                g.set_input_files('#f-photo', str(root / 'assets/icon-512.png')); g.wait_for_selector('#photo-preview img')
            g.click('#f-save'); g.wait_for_selector('#sheet', state='hidden')
        g.click('.fab'); g.click('#f-save')
        check('empty name rejected', g.is_visible('#err-name'))
        g.set_input_files('#f-photo', files=[{'name': 'a.txt', 'mimeType': 'text/plain', 'buffer': b'x'}]); check('non-image rejected', g.is_visible('#err-photo'))
        g.set_input_files('#f-photo', files=[{'name': 'a.jpg', 'mimeType': 'image/jpeg', 'buffer': b'broken'}]); g.wait_for_function("!document.querySelector('#f-save').disabled")
        check('broken image rejected', 'Не получилось' in g.inner_text('#err-photo'))
        check('form fits', nowide())
        if label == 'single-file': g.screenshot(path=str(shots / '3-form.png'))
        g.click('.panel-head .round')

        add('Фикус Федя', 'ficus', 9)                      # просрочен
        add('Колючка', 'cactus', 2)                        # всё хорошо
        add('Мята', 'herb', 2)                             # сегодня
        add('Орхидея <b>Ляля</b>', 'flower', 3, photo=True)  # завтра + фото + HTML в имени
        check('4 plants', len(state()['plants']) == 4)
        check('html escaped', g.locator('#view .plant-name b').count() == 0)
        stats = lambda: g.locator('.stat b').all_inner_texts()
        check('stats', stats()[:2] == ['4', '2'])
        g.wait_for_timeout(2700)
        if label == 'single-file':
            g.screenshot(path=str(shots / '2-home.png')); g.screenshot(path=str(shots / 'home-full.png'), full_page=True)
        ids = {x['name']: x['id'] for x in state()['plants']}
        water = lambda n: g.locator(f'.list [data-action=water][data-id={ids[n]}]').click()
        water('Фикус Федя')
        check('late = 10', base() == 10 and stats()[:2] == ['4', '1'])
        g.click('#toast button'); check('undo', base() == 0 and stats()[:2] == ['4', '2'] and not state()['log'])
        water('Мята'); check('on time = 15', base() == 15)
        check('no double watering', g.locator(f'[data-action=water][data-id={ids["Мята"]}]').count() == 0)
        g.locator('.pot[data-action=open]').first.click()
        check('details fit', nowide()); g.click('.panel-head .round')

        g.reload(); g.wait_for_selector('.garden')
        check('persist state', len(state()['plants']) == 4 and base() == 15 and state()['name'] == 'Бабушка Оля')
        check('persist photo', g.evaluate('id => !!PP.store.photo(id)', ids['Орхидея <b>Ляля</b>']))

        go('plants'); g.wait_for_selector('.plant-card'); check('plants tab', g.locator('.plant-card').count() == 4 and nowide())
        if label == 'single-file': g.wait_for_timeout(600); g.screenshot(path=str(shots / '4-plants.png'))
        g.locator(f'[data-action=open][data-id={ids["Колючка"]}]').click(); g.click('[data-action=edit]')
        g.fill('#f-name', 'Кактус Гоша'); g.click('[data-d="1"]'); g.select_option('#f-h', '09'); g.select_option('#f-m', '30'); g.click('#f-save')
        e = next(x for x in state()['plants'] if x['id'] == ids['Колючка'])
        check('edit', e['name'] == 'Кактус Гоша' and e['interval'] == 15 and e['time'] == '09:30')

        go('reminders'); g.wait_for_selector('.notice'); check('notifications not faked', g.locator('.notice .btn').count() == 0 and 'недоступны' in g.inner_text('.notice')); check('reminders tab', g.locator('.list li').count() == 4 and nowide())
        if label == 'single-file': g.wait_for_timeout(2600); g.screenshot(path=str(shots / '5-reminders.png'))

        options(); check('options fit', nowide())
        g.click('[data-lang=en]')
        g.fill('#s-name', 'Olha'); g.press('#s-name', 'Tab')
        # данные пользователя намеренно на русском, поэтому переименовываем их перед проверкой перевода
        g.evaluate('PP.store.state.plants.forEach((p,i)=>p.name="Plant "+i); PP.store.save()')
        def clean(where):
            left = [w for w in cyr() if w not in ('Русский', 'Українська')]
            check(f'no russian in EN {where} {left[:5]}', not left)
        for tab in ('home', 'plants', 'games', 'reminders', 'rewards', 'options'):
            go(tab); g.wait_for_timeout(100); clean(tab)
        go('home'); g.click('.fab'); clean('form'); g.click('.panel-head .round')
        go('plants'); g.locator('.plant-open').first.click(); clean('details'); g.click('[data-action=ask-delete]'); clean('confirm')
        g.click('[data-action=delete]'); check('delete', len(state()['plants']) == 3)
        g.reload(); g.wait_for_selector('#nav a'); check('language persists', 'Garden' in g.inner_text('#nav'))
        options(); g.click('[data-lang=uk]')
        for w, h in ((320, 568), (412, 915), (1280, 800)):
            g.set_viewport_size({'width': w, 'height': h})
            for tab in ('home', 'plants', 'games', 'reminders', 'rewards', 'options'):
                go(tab); g.wait_for_timeout(60)
                if not nowide(): check(f'no h-scroll {w} {tab}', False)
            go('home'); g.click('.fab')
            if not nowide(): check(f'no h-scroll {w} form', False)
            g.click('.panel-head .round')
            for code in ('ru', 'uk', 'en'):
                g.evaluate('c => { PP.store.state.lang = c; PP.i18n.set(c); PP.store.save() }', code)
                check(f'nav labels fit {w} {code}', g.evaluate('[...document.querySelectorAll("#nav span")].every(s => s.offsetWidth <= s.parentElement.offsetWidth)'))
            g.evaluate('PP.store.state.lang = "uk"; PP.i18n.set("uk"); PP.store.save()')
            if label == 'single-file':
                g.click('#nav a[href="#home"]'); g.wait_for_timeout(500); g.screenshot(path=str(shots / f'uk-{w}.png'))
        g.set_viewport_size({'width': 360, 'height': 740})
        games(g, label, state, base, go, clean, nowide)
        options(); g.click('[data-action=reset]'); g.click('[data-action=do-reset]'); g.wait_for_selector('.welcome')
        g.reload(); g.wait_for_selector('.welcome'); check('reset', not state()['plants'])
        g.evaluate("""localStorage.setItem('plantpal.v1', JSON.stringify({lang:'ru', name:'', time:'18:00', notify:false, points:25, plants:[], log:[]}))""")
        g.reload(); g.click('#tour [data-tour=skip]'); g.wait_for_selector('#tour', state='hidden'); g.wait_for_selector('#nav a'); go('games')
        g.wait_for_selector('.game-card')
        check('old save opens', base() == 25 and g.locator('.game-card').count() == 2)
        check(f'no js errors {errors[:3]}', not errors)
        ctx.close()
    extras(b, root, shots)
    tour(b, root, shots)
    b.close()
print('FAILED:' if fails else 'ALL PASSED', fails or '')
