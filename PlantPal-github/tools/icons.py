"""Квадратная аватарка: assets/avatar.svg и PNG-иконки для Android."""
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page()
    g.set_content('<div></div>')
    g.add_script_tag(content='window.PP={}')
    g.add_script_tag(path=str(root / 'js/art.js'))
    svg = g.evaluate("PP.art.mascot('happy').replace(/ class=\"[^\"]*\"/g,'').replace('<svg','<svg xmlns=\"http://www.w3.org/2000/svg\" x=\"56\" y=\"52\" width=\"400\" height=\"400\"')")
    full = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="#ddf5d6"/><circle cx="256" cy="256" r="196" fill="#fff7e6"/>{svg}</svg>'
    (root / 'assets/avatar.svg').write_text(full, encoding='utf-8')
    for n in (192, 512):
        g.set_viewport_size({'width': n, 'height': n})
        g.set_content('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + full)
        g.screenshot(path=str(root / f'assets/icon-{n}.png'))
    b.close()
