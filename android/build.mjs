// Sestaví podepsané APK: node android/build.mjs
// Potřebuje jen Android Studio (kvůli Javě) a Android SDK. Gradle ani internet nepotřebuje.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIN = '26', TARGET = '36';
const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), out = process.env.LANY_OUT || join(here, 'build');
const sdk = process.env.ANDROID_HOME || join(process.env.LOCALAPPDATA, 'Android/Sdk');
const jdk = process.env.JAVA_HOME || 'C:/Program Files/Android/Android Studio/jbr';
const newest = dir => join(dir, readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).pop());
const tools = newest(join(sdk, 'build-tools')), jar = join(newest(join(sdk, 'platforms')), 'android.jar');
const run = (cmd, args, cwd = here) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
const java = (...a) => run(join(jdk, 'bin/java'), a);

const version = readFileSync(join(game, 'game.js'), 'utf8').match(/VERSION = '(\d+)\.(\d+)\.(\d+)'/);
if (!version) throw new Error('V game.js chybí VERSION ve tvaru 1.2.3');
const name = version.slice(1).join('.'), code = version[1] * 10000 + version[2] * 100 + +version[3];

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'classes'), { recursive: true });

// soubory hry
const web = join(out, 'assets');
for (const f of ['index.html', 'style.css', 'i18n.js', 'art.js', 'engine.js', 'snakes.js', 'dots.js', 'intro.js', 'cups.js', 'extras.js', 'shop.js', 'quests.js', 'iso.js', 'farm.js', 'music.js', 'game.js', 'install.js', 'update.js', 'admin.js', 'LICENSE', 'assets'])
  cpSync(join(game, f), join(web, f), { recursive: true });

// zdroje, kód, balíček
const apk = join(out, 'app.apk'), aligned = join(out, 'aligned.apk'), final = join(here, `lany-${name}.apk`);
run(join(tools, 'aapt2'), ['compile', '--dir', 'res', '-o', join(out, 'res.zip')]);
run(join(tools, 'aapt2'), ['link', '-o', apk, '--java', join(out, 'gen'), '-I', jar, '--manifest', 'AndroidManifest.xml',
  '--min-sdk-version', MIN, '--target-sdk-version', TARGET, '--version-code', String(code), '--version-name', name, join(out, 'res.zip')]);
const src = join(here, 'java/io/github/tomoxdesign/lany');
run(join(jdk, 'bin/javac'), ['-encoding', 'UTF-8', '-source', '17', '-target', '17', '-Xlint:-options', '-classpath', jar,
  '-d', join(out, 'classes'), join(out, 'gen/io/github/tomoxdesign/lany/R.java'), ...readdirSync(src).map(f => join(src, f))]);
const pkg = join(out, 'classes/io/github/tomoxdesign/lany');
java('-cp', join(tools, 'lib/d8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', MIN, '--lib', jar, '--output', out,
  ...readdirSync(pkg).map(f => join(pkg, f)));
// aapt2 -A na Windows zapisuje podsložky se zpětným lomítkem a Android je pak nenajde, proto aapt add
const files = readdirSync(web, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  .map(f => relative(out, join(f.parentPath, f.name)).replaceAll('\\', '/'));
run(join(tools, 'aapt'), ['add', apk, 'classes.dex', ...files], out);
const packed = execFileSync(join(tools, 'aapt'), ['list', apk], { encoding: 'utf8' }).split(/\r?\n/);
for (const f of files) if (!packed.includes(f)) throw new Error('V APK chybí ' + f);
run(join(tools, 'zipalign'), ['-f', '-P', '16', '4', apk, aligned]);

// Podpisový klíč leží mimo projekt. Bez něj nejde vydat aktualizaci, proto si ho zálohuj.
const keys = process.env.LANY_KEYS || join(homedir(), '.android/lany'), store = join(keys, 'lany.jks'), pass = join(keys, 'heslo.txt');
if (!existsSync(store)) {
  mkdirSync(keys, { recursive: true });
  writeFileSync(pass, randomBytes(18).toString('hex'), { flag: 'wx' });
  run(join(jdk, 'bin/keytool'), ['-genkeypair', '-keystore', store, '-storepass:file', pass, '-alias', 'lany',
    '-keyalg', 'RSA', '-keysize', '4096', '-validity', '18250', '-dname', 'CN=tomoxdesign']);
}
java('-jar', join(tools, 'lib/apksigner.jar'), 'sign', '--ks', store, '--ks-pass', 'file:' + pass, '--v4-signing-enabled', 'false', '--out', final, aligned);
java('-jar', join(tools, 'lib/apksigner.jar'), 'verify', '--print-certs', final);
copyFileSync(final, join(here, 'lany-latest.apk')); // stálý název pro vydání na GitHubu, vede na něj odkaz v README
console.log(`\nHotovo: ${final}`);
