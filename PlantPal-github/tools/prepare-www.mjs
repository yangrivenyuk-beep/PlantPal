// Собирает папку www для Android: без service worker и со шрифтами внутри приложения.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const dir of ['css', 'js', 'assets']) cpSync(dir, `www/${dir}`, { recursive: true });

const fonts = [['nunito', [600, 800, 900]], ['balsamiq-sans', [700]]];
const links = [];
for (const [name, weights] of fonts) {
  const from = `node_modules/@fontsource/${name}`;
  if (!existsSync(from)) {
    if (process.env.CI) throw new Error(`Нет пакета шрифта ${name}: выполните npm install`);
    console.warn(`Шрифт ${name} не установлен, будет системный`);
    continue;
  }
  cpSync(`${from}/files`, `www/fonts/${name}/files`, { recursive: true });
  for (const w of weights) {
    cpSync(`${from}/${w}.css`, `www/fonts/${name}/${w}.css`);
    links.push(`<link rel="stylesheet" href="fonts/${name}/${w}.css">`);
  }
}

const html = readFileSync('index.html', 'utf8')
  .replace(/<link rel="manifest"[^>]*>\n/, '')
  .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/, links.join('\n'));
writeFileSync('www/index.html', html);
console.log('www готова');
