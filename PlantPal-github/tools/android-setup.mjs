// Донастраивает созданный Capacitor проект: значок, заставка, портретный экран, номер версии.
import { cpSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const res = 'android/app/src/main/res';
cpSync('android-extra/res', res, { recursive: true });
for (const dir of readdirSync(res)) {
  if (dir.startsWith('drawable') && existsSync(`${res}/${dir}/splash.png`)) cpSync('android-extra/splash.png', `${res}/${dir}/splash.png`);
}

const edit = (file, from, to) => {
  const text = readFileSync(file, 'utf8');
  if (!from.test(text)) throw new Error(`Не найдено ${from} в ${file}`);
  writeFileSync(file, text.replace(from, to));
};
const manifest = 'android/app/src/main/AndroidManifest.xml';
if (!readFileSync(manifest, 'utf8').includes('screenOrientation')) edit(manifest, /<activity\b/, '<activity\n            android:screenOrientation="portrait"');

const build = 'android/app/build.gradle';
const number = Number(process.env.GITHUB_RUN_NUMBER || 1);
edit(build, /versionCode \d+/, `versionCode ${number}`);
edit(build, /versionName "[^"]*"/, `versionName "1.0.${number}"`);
console.log('Android настроен, версия 1.0.' + number);
