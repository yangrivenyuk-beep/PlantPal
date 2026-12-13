"""Собирает приложение в один файл: dist/plantpal.html (открывать на телефоне) и dist/artifact.html (для публикации)."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
css = '\n'.join((root / h).read_text(encoding='utf-8') for h in re.findall(r'href="(css/[^"]+)"', html))
js = '\n;\n'.join((root / s).read_text(encoding='utf-8') for s in re.findall(r'<script src="([^"]+)"', html)).replace('</script', '<\\/script')
font = re.search(r'<link rel="stylesheet" href="https://fonts[^>]+>', html).group(0)
body = re.search(r'<body>(.*?)<script', html, re.S).group(1).strip()
page = f'<title>PlantPal</title>\n<meta name="theme-color" content="#f4f8e9">\n{font}\n<style>\n{css}\n</style>\n{body}\n<script>\n{js}\n</script>\n'
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist/artifact.html').write_text('<meta name="claude:search" content="PlantPal is a cartoon plant care app. Add house plants with photos, see when to water them, water for points. Russian, Ukrainian and English.">\n' + page, encoding='utf-8')
(root / 'dist/plantpal.html').write_text('<!doctype html>\n<html lang="ru">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + page, encoding='utf-8')
print('OK', (root / 'dist/plantpal.html').stat().st_size, 'bytes')
