"""Значки и заставка Android из персонажа Пала (результат лежит в android-extra/)."""
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'android-extra'
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page()
    g.set_content('<div></div>'); g.add_script_tag(content='window.PP={}'); g.add_script_tag(path=str(root / 'js/art.js'))
    pal = g.evaluate("PP.art.mascot('happy').replace(/ class=\"[^\"]*\"/g,'')")
    def shot(path, w, h, body, transparent=False):
        path.parent.mkdir(parents=True, exist_ok=True)
        g.set_viewport_size({'width': w, 'height': h})
        g.set_content('<style>html,body{margin:0;background:transparent;width:100%;height:100%}body{display:grid;place-items:center}</style>' + body)
        g.screenshot(path=str(path), omit_background=transparent)
    art = lambda size: pal.replace('<svg', f'<svg width="{size}" height="{size}"', 1)
    for name, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
        d = out / 'res' / f'mipmap-{name}'
        s, f = int(48 * k), int(108 * k)
        box = lambda radius: f'<div style="width:{s}px;height:{s}px;border-radius:{radius};background:#ddf5d6;display:grid;place-items:center">{art(int(s * .84))}</div>'
        shot(d / 'ic_launcher.png', s, s, box('22%'), True)
        shot(d / 'ic_launcher_round.png', s, s, box('50%'), True)
        shot(d / 'ic_launcher_foreground.png', f, f, art(int(f * .62)), True)
    shot(out / 'splash.png', 1080, 1920, f'<div style="position:fixed;inset:0;background:#f4f8e9"></div><div style="position:relative">{art(560)}</div>')
    b.close()
(out / 'res/values').mkdir(parents=True, exist_ok=True)
(out / 'res/values/ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#DDF5D6</color>\n</resources>\n')
