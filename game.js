/* Lány – hra od tomoxdesign, https://github.com/tomoxdesign */
'use strict';
const VERSION = '1.10.1'; // číslo verze, ukazuje se na mapě a v nastavení
const $ = id => document.getElementById(id);
const KEY = 'lany-v1';
const S = Object.assign({ lang: null, age: null, tut: false, levels: {}, stars: {}, times: {}, solved: 0, sound: true, days: {}, saves: {}, late: {}, stat: {}, badges: {}, cupSeen: 0, cupDays: {}, wonSeen: 0, wonDays: {}, vibro: true, theme: 'auto', calm: false, track: 'main', seen: {}, special: {}, coins: 30, items: {} }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})());
if (S.level) { S.levels.adult = S.level; delete S.level; } // postup z první verze
if (!LANGS[S.lang]) S.lang = null;
if (S.music === undefined) S.music = S.sound; // kdo má vypnutý zvuk, nedostane ani hudbu
if (!TUNES.includes(S.tune)) S.tune = TUNES[0];
/* Kdo už některou hru zkusil, má ji odemčenou dál. */
S.farm = { ...S.farm }; delete S.farm.plots;
if (!S.open) { S.open = {}; for (const tr in OPEN_AT) S.open[tr] = +(!!S.seen[tr] || doneCount(tr) > 0 || doneCount() >= OPEN_AT[tr]); }
if (!isOpen(S.track)) S.track = 'main';
S.items = { moves: 1, time: 1, skip: 1, ...S.items }; // každý začíná s jedním kusem
/* Rozehraná pole mají vlastní malý záznam, aby se při každém tahu nezapisoval celý postup. */
const PLAY = KEY + '-hra', MAX_LEVEL = 9999;
try { const p = JSON.parse(localStorage.getItem(PLAY)); if (p && typeof p === 'object') S.saves = p; } catch {}
/* Od kterého levelu mají Lány větší pole. Levely odehrané před verzí 1.9 zůstávají stejné, aby jejich časy platily. */
const busyAge = S.saves.path && (S.saves.path.placed || []).length ? S.age : null;
S.from ||= growFrom(S.levels, busyAge);
S.lockFrom ||= growFrom(S.levels, busyAge); // a odkdy se v nich objevují zamčená políčka
const savePlay = () => { try { localStorage.setItem(PLAY, JSON.stringify(S.saves)); } catch {} };
const save = () => { savePlay(); try { localStorage.setItem(KEY, JSON.stringify({ ...S, saves: {} })); } catch {} };
const pad = n => String(n).padStart(2, '0');
const clock = s => (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const deviceLang = (navigator.languages || [navigator.language || '']).map(l => l.slice(0, 2)).find(l => Object.hasOwn(LANGS, l)) || 'en';
const lang = () => S.lang || deviceLang;
const t = (k, v = {}) => { let s = LANGS[lang()][k] ?? LANGS.en[k] ?? k; for (const x in v) s = s.replaceAll('{' + x + '}', v[x]); return s; };
const age = () => S.age || 'adult';
const pk = () => S.track === 'main' ? age() : S.track + '-' + age(); // klíč postupu: každá hra i obtížnost má vlastní
const pathSlot = () => S.track === 'main' ? 'path' : 'path-' + S.track;
const level = () => S.levels[pk()] || 1;
const starsOf = n => (S.stars[pk()] || {})[n] || 0;
const HINT_COST = 20; // sekund za nápovědu
const fillsLeft = () => Math.max(0, Math.max(1, Math.min(3, Math.floor(G.rects.length / 6))) - G.hints); // kolik polí ještě nápověda doplní (1 až 3 na level)
/* Zásoba nápověd: přibývá časem (jen do TIP_MAX) a za každý třetí nový level (bez omezení). */
const TIP_START = 3, TIP_MAX = 5, TIP_EVERY = 3600e3, TIP_LEVELS = 3;
if (!S.tipAt) { S.tips = TIP_START; S.tipAt = Date.now(); save(); }
function refill() {
  const now = Date.now();
  if (S.tips >= TIP_MAX || now < S.tipAt) { S.tipAt = now; return; }
  const k = Math.floor((now - S.tipAt) / TIP_EVERY);
  if (k) { S.tips = Math.min(TIP_MAX, S.tips + k); S.tipAt += k * TIP_EVERY; save(); }
}
const tipWait = () => Math.max(1, Math.ceil((S.tipAt + TIP_EVERY - Date.now()) / 60e3)); // minut do další
const usable = () => S.tipFree ? Infinity : Math.min(S.tips, fillsLeft());
function showTips() {
  refill();
  if (G) { $('hint').lastChild.textContent = S.tipFree ? '∞' : usable(); $('jump').lastChild.textContent = S.items.skip; }
  const e = $('tipSum'); if (e) e.textContent = S.tips;
}
const goalOf = g => Math.round((g.rects.length * 3 + g.W * g.H * .5) * ({ snake: 1.6, hidden: 1.3, dots: 1.3 }[g.track] || 1) / 5) * 5; // cílový čas na 3 body
const rand = () => (Math.random() * 2 ** 32) >>> 0;

let G = null, drag = null, cursor = null, pendingHint = -1, pid = null;

/* ---------- zvuk ---------- */
let ac;
function tone(freq, at = 0, len = .14, vol = .1, slide = 1) {
  if (!S.sound) return;
  try {
    ac = ac || new AudioContext(); ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
    o.type = 'sine'; o.frequency.setValueAtTime(freq, s); o.frequency.exponentialRampToValueAtTime(freq * slide, s + len);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + len);
    o.connect(g).connect(ac.destination); o.start(s); o.stop(s + len);
  } catch {}
}
const pop = n => { tone(300 + n * 26, 0, .13, .14, 1.9); tone(600 + n * 52, .05, .1, .05, 1.4); };
const nope = () => { tone(190, 0, .16, .1, .7); buzz([25, 40, 25]); };

/* ---------- texty a výběry ---------- */
function button(cls, html, fn) {
  const b = document.createElement('button'); b.className = 'btn ' + cls; b.innerHTML = html; b.onclick = fn; return b;
}
const AGES = ['kids', 'teen', 'adult'];
function texts() {
  document.documentElement.lang = lang();
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('.version').forEach(e => { e.textContent = t('version', { v: VERSION }); });
  document.querySelectorAll('[data-l]').forEach(e => e.setAttribute('aria-label', t(e.dataset.l)));
  $('board').setAttribute('aria-label', t('board'));
  const lab = (id, ic) => { $(id).innerHTML = Art.icons[ic] + `<span>${t(id)}</span><em></em>`; };
  lab('undo', 'undo'); lab('hint', 'bulb'); lab('reset', 'again'); lab('jump', 'skip'); showTips();
  extraTexts();
  $('agePick').replaceChildren(...AGES.map(a =>
    button('ageb', `${Art.ages[a]}<span><b>${t(a)}</b><small>${t(a + 'S')}</small></span>`, () => { setAge(a); texts(); tutorial(); })));
  $('setAge').replaceChildren(...AGES.map(a => button(a === age() ? 'on' : '', t(a), () => { setAge(a); texts(); if (!G) home(); })));
  for (const id of ['setLang', 'langPick']) {
    if (!$(id).length) $(id).append(...Object.keys(LANGS).map(l => new Option(LANGS[l]._name, l)));
    $(id).value = lang();
  }
  $('sizes').replaceChildren(...({ snake: SNAKE_FREE, dots: DOT_FREE }[S.track] || FREE)[age()].map(([W, H, max]) => button('', W + '×' + H, () => { $('sizesDlg').close(); startFree({ W, H, max }); })));
}
function setAge(a) { // rozehraná hra se uloží; saves.path patří vždy jen aktuálnímu věku
  if (a !== S.age && G && G.mode !== 'free') { persist(); G = null; }
  S.age = a; save();
}
function setLang(l) {
  S.lang = l; save(); texts();
  if (G) { draw(); titles(); if (G.mode === 'tut') tutStep(); else if (G.won) winTexts(); else say(''); } else if (!$('home').hidden) home();
}
function show(id) { for (const s of ['onb', 'home', 'game', 'room', 'farm']) $(s).hidden = s !== id; }

/* ---------- domů a mapa ---------- */
function streak() {
  const d = new Date(); let n = 0;
  if (!(dayKey(d) in S.days)) d.setDate(d.getDate() - 1);
  while (dayKey(d) in S.days) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const FREE = { kids: [[4, 4, 4], [5, 5, 6], [5, 6, 6], [6, 7, 8]], teen: [[5, 5, 6], [6, 7, 8], [7, 8, 10], [8, 10, 12]], adult: [[5, 5, 6], [6, 7, 9], [7, 9, 10], [8, 10, 12], [10, 13, 16], [12, 18, 28]] };
const DAILY = { kids: [5, 7, 6], teen: [8, 10, 12], adult: [10, 12, 18] };
const tag = a => a === 'adult' ? '' : a + '-';
const pathSeed = (n, a = age()) => Engine.hash('lany-' + (locked(n, a) ? 'zamek-' : '') + (grown(n, a) ? 'xl-' : '') + (isBoss(n) ? 'velke-' : '') + (S.track === 'main' ? '' : S.track + '-') + tag(a) + n);
const starRow = n => [1, 2, 3].map(i => Art.icons.star.replace('<svg', '<svg' + (i > n ? ' class="off"' : ''))).join('');
const narrow = matchMedia('(max-width:480px)'); // na mobilu je mapa drobnější
narrow.addEventListener('change', () => { if (!$('home').hidden) home(); });
/* Mapa: nahoře level 0 s tutoriálem, pod ním kapitoly; kapitola = nadpis, 24 levelů po řadách tam a zpět a přes celou šířku velké pole.
   V dokumentu jsou jen kapitoly kolem výřezu, ostatní se dokreslují při posouvání. */
let view = null;
function drawMap(n) {
  const map = $('map'), css = getComputedStyle(map), step = parseFloat(css.getPropertyValue('--r')) + parseFloat(css.getPropertyValue('--g'));
  const cols = narrow.matches ? 3 : 4, tall = (1 + Math.ceil(CH / cols)) * step, count = Math.min(chapterOf(MAX_LEVEL), chapterOf(n) + 1), box = div('');
  box.style.height = step + count * tall + 'px'; box.append(levelZero()); map.replaceChildren(box);
  view = { n, lead: step, cols, tall, count, box, shown: new Map(), best: S.times[pk()] || {}, stars: S.stars[pk()] || {} };
  const i = (Math.min(n, MAX_LEVEL) - 1) % CH, row = 1 + (i === CH - 1 ? Math.ceil(CH / cols) - 1 : Math.floor(i / cols));
  map.scrollTop = step + (chapterOf(Math.min(n, MAX_LEVEL)) - 1) * tall + (row + .5) * step - map.clientHeight / 2;
  paintMap();
}
function paintMap() {
  if (!view || $('home').hidden) return;
  const { tall, count, box, shown, lead } = view, top = $('map').scrollTop - lead, high = $('map').clientHeight, extra = 400;
  const from = Math.max(1, Math.floor((top - extra) / tall) + 1), to = Math.min(count, Math.floor((top + high + extra) / tall) + 1);
  for (const [c, e] of shown) if (c < from || c > to) { e.remove(); shown.delete(c); }
  for (let c = from; c <= to; c++) if (!shown.has(c)) { const e = chapterEl(c); shown.set(c, e); box.append(e); }
}
function levelZero() { // tutoriál, každá hra má svůj
  const b = button('', `<b>0</b><small>${t('tutTitle')}</small>`, tutorial);
  b.className = 'node done zero'; b.setAttribute('aria-label', t('level', { n: 0 }) + ', ' + t('tutTitle')); return b;
}
function chapterEl(c) {
  const { lead, n, cols, tall, best, stars } = view, wrap = div('chap'), head = div('chead'), base = (c - 1) * CH; let got = 0;
  wrap.style.cssText = `--amber:${chapterColor(c)};top:${lead + (c - 1) * tall}px`; head.style.gridArea = '1/1/auto/-1'; wrap.append(head);
  for (let i = 0; i < CH && base + i < MAX_LEVEL; i++) {
    const l = base + i + 1, boss = i === CH - 1, row = Math.floor(i / cols), pos = i % cols, back = row % 2, b = document.createElement('button');
    if (stars[l] === 3) got++;
    const sp = specOf(l), dims = sp.W + '×' + sp.H, time = best[l] !== undefined && age() !== 'kids' && l < n ? clock(best[l]) : '', skipped = l < n && !starsOf(l);
    b.className = 'node ' + (l === n ? 'cur' : l < n ? 'done' : 'locked') + (skipped ? ' skipped' : '') + (boss ? ' boss' : l === MAX_LEVEL ? '' : pos === cols - 1 ? ' down' : back ? ' left' : ' right');
    b.style.gridArea = `${2 + row}/${boss ? '1/auto/-1' : back ? cols - pos : pos + 1}`;
    b.innerHTML = `<b>${l}</b><small>${boss ? t('bossWord') + ', ' : ''}${dims}${time ? ' · ' + time : ''}</small>` + (l < n ? `<i>${starRow(starsOf(l))}</i>` : '') + (l < n && starsOf(l) === 3 ? Art.icons.crown : skipped ? Art.icons.skip.replace('<svg', '<svg class="flag"') : locked(l) ? Art.icons.lock.replace('<svg', '<svg class="flag"') : boss ? Art.icons.flag : '');
    b.disabled = l > n; b.onclick = () => startPath(l);
    b.setAttribute('aria-label', [levelTitle(l), dims, time, locked(l) ? t('lockWord') : '', skipped ? t('skipped') : l < n ? starsOf(l) + '/3' : ''].filter(Boolean).join(', '));
    wrap.append(b);
  }
  head.innerHTML = `<i></i><b>${c}. ${chapterName(c)}</b><span>${Art.icons.crown}${got}/${Math.min(CH, MAX_LEVEL - base)}</span>`;
  return wrap;
}
function home() {
  hideResult();
  if (G) { persist(); G = null; }
  show('home');
  const n = level(), sv = S.saves[pathSlot()];
  $('go').textContent = n > MAX_LEVEL ? t('allDone', { n: MAX_LEVEL }) : t(sv && sv.seed === pathSeed(n) && sv.placed.length ? 'resume' : 'play', { n });
  const st = streak();
  $('dailyS').textContent = dayKey(new Date()) in S.days ? t('dailyDone') : st ? t('streak', { n: st }) : t('dailyNew');
  const marks = Object.values(S.stars[pk()] || {}), sum = marks.reduce((a, b) => a + b, 0), crowns = marks.filter(m => m === 3).length;
  $('starBtn').innerHTML = `${Art.icons.star}<b>${sum}</b>`; $('starBtn').setAttribute('aria-label', t('totals', { n: sum, c: crowns, h: S.tips }));
  $('crownBtn').innerHTML = `${Art.icons.crown}<b>${crowns}</b>`; $('crownBtn').setAttribute('aria-label', t('sCrowns') + ': ' + crowns);
  $('tipBtn').innerHTML = `${Art.icons.bulb}<b id="tipSum"></b>`; $('tipBtn').setAttribute('aria-label', t('hint') + ': ' + S.tips + ', ' + t('shop')); showTips();
  drawMap(n); drawWallet(); drawQuestBar(); drawFarmBtn();
  const cups = cupTotal(); tint(); drawTracks();
  $('cupBtn').innerHTML = `${Art.icons.cup}<b>${cups}</b><i class="prog"><i style="width:${doneCount(S.track) % Cups.each / Cups.each * 100}%"></i></i>`;
  $('cupBtn').setAttribute('aria-label', t('room') + ': ' + cups);
}
const startPath = (n = level()) => n > MAX_LEVEL ? home() : start(n === level() ? 'path' : 'replay', specOf(n), pathSeed(n), n);
function startDaily(day = dayKey(new Date())) {
  const [W, H, max] = DAILY[age()];
  start('daily', { W, H, max }, Engine.hash('den2-' + tag(age()) + day), day);
}
const startFree = spec => start('free', spec, rand());

/* ---------- hra ---------- */
function start(mode, spec, seed, ref, puzzle) {
  hideResult(); if (G) persist();
  const track = mode === 'daily' ? 'main' : S.track, p = puzzle || makePuzzle(track, seed, spec);
  const slot = mode === 'daily' && ref !== dayKey(new Date()) ? 'late' : mode === 'path' ? pathSlot() : mode, sv = S.saves[slot], old = sv && sv.seed === seed && !puzzle;
  G = { mode, slot, track, calm: S.calm || !!(old && sv.calm), spec, seed, ref, ...p, placed: old ? sv.placed : [], sec: old ? sv.sec : 0, hints: old ? sv.hints : 0, used: old ? sv.used ?? sv.placed.length : 0, moreMoves: old && sv.moreMoves || 0, moreTime: old && sv.moreTime || 0, lost: '', history: [], won: false, step: 0, go: false };
  if (old && sv.used === undefined) G.sec = Math.min(G.sec, goalOf(G) * 2); // rozehráno ještě bez limitu
  G.colors = paintClues(G);
  drag = null; cursor = null; pendingHint = -1; pid = null;
  tint(mode === 'path' || mode === 'replay' ? chapterColor(chapterOf(ref)) : ''); show('game'); titles(); panel(); say(mode === 'tut' ? '' : !S.seen.limit ? t('limitInfo') : G.locks && !S.seen.lock ? t('lockInfo') : '');
  build(); $('board').focus({ preventScroll: true });
  if (mode === 'tut') board.classList.add('enter'); else raiseCurtain();
}
function titles() {
  $('title').textContent = { path: levelTitle(G.ref), replay: levelTitle(G.ref), daily: G.mode === 'daily' && dailyTitle(G.ref), tut: t('tutTitle'), free: (G.track === 'main' ? '' : t('tracks')[G.track] + ', ') + t('freeTitle', { s: G.W + '×' + G.H }) }[G.mode];
  $('time').hidden = !timed(); $('moves').hidden = G.mode === 'tut'; showTime();
}
/* Čas běží k hranici, do které se drží současný počet bodů; poslední hranice je časový limit. */
function showTime() {
  const goal = goalOf(G), limit = timeLimit(G), n = G.sec <= goal ? 3 : G.sec <= goal * 2 ? 2 : 1, left = movesLeft();
  $('time').innerHTML = `<i>${starRow(n)}</i>${clock(G.sec)} / ${clock([limit, goal * 2, goal][n - 1])}`;
  $('time').classList.toggle('low', limit - G.sec <= 20);
  $('moves').innerHTML = Art.icons.moves + left; $('moves').classList.toggle('low', left <= 3);
  $('moves').setAttribute('aria-label', t('moves', { n: left }));
}
const timed = () => age() !== 'kids' && G.mode !== 'tut' && !G.calm;

/* Opona na začátku levelu: vyjede, představí level, Start! a plocha se poskládá. */
let curtainRun = null;
function raiseCurtain() {
  const c = $('curtain'), title = $('title').textContent;
  if (curtainRun) curtainRun();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  board.classList.add('pre'); c.hidden = false;
  const b = c.children[0], s = c.children[1], timers = [];
  b.textContent = title;
  s.textContent = G.W + '×' + G.H + (G.mode === 'tut' ? '' : ', ' + t('moves', { n: movesLeft() })) + (timed() ? ', ' + t('goalWord', { t: clock(goalOf(G)) }) : '');
  const end = () => {
    timers.forEach(clearTimeout); c.getAnimations().forEach(a => a.cancel()); c.hidden = true; curtainRun = null;
    if (board.classList.replace('pre', 'enter')) return;
  };
  const text = [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }];
  c.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 300, easing: 'cubic-bezier(.7,0,.2,1)' });
  b.animate(text, { duration: 280, delay: 170, easing: 'ease-out', fill: 'backwards' });
  s.animate(text, { duration: 280, delay: 240, easing: 'ease-out', fill: 'backwards' });
  timers.push(setTimeout(() => {
    b.textContent = t('startWord'); s.textContent = '';
    b.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
    tone(523, 0, .12, .1); tone(784, .11, .22, .1);
  }, 1000), setTimeout(() => {
    board.classList.replace('pre', 'enter');
    c.animate([{ clipPath: 'inset(0 0 0 0 round 0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0 round 0 0 200px 0)' }], { duration: 380, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
  }, 1480), setTimeout(end, 1850));
  curtainRun = end;
}
function panel() {
  $('jump').hidden = G.mode !== 'path';
  $('tools').hidden = G.mode === 'tut'; $('tools').style.visibility = G.won ? 'hidden' : ''; // místo zůstane, plocha neposkočí
  $('skip').hidden = G.won || G.mode !== 'tut'; $('winbar').hidden = !G.won || G.mode !== 'tut'; // jinde má tlačítko výsledek
}
function persist() {
  if (!G || G.won || G.lost || G.mode === 'tut') return;
  S.saves[G.slot] = { calm: G.calm, seed: G.seed, placed: G.placed, sec: G.sec, hints: G.hints, used: G.used, moreMoves: G.moreMoves, moreTime: G.moreTime }; savePlay();
}
let sure = ''; // tlačítko, které čeká na druhé klepnutí
const say = s => { $('msg').textContent = s; sure = ''; };
function ask(id, text, fn) { if (sure === id) { say(''); fn(); } else { say(text); sure = id; } }
const area = (el, r) => { el.style.gridArea = `${r.y + 1}/${r.x + 1}/${r.y + r.h + 1}/${r.x + r.w + 1}`; return el; };
const div = c => { const e = document.createElement('div'); e.className = c; return e; };
// pole je buď obdélník { x, y, w, h }, nebo had či čára mezi tečkami { p: [políčka po řadě] }
const inside = (r, x, y) => r.p ? r.p.includes(y * G.W + x) : x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const cross = (a, b) => a.p ? a.p.some(c => b.p.includes(c)) : a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const same = (a, b) => a.p ? a.p.length === b.p.length && a.p.every(c => b.p.includes(c)) : a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const idOf = r => r.p ? r.p.join('.') : [r.x, r.y, r.w, r.h].join();
const sizeOf = r => r.p ? r.p.length : r.w * r.h;
const bare = r => r.p ? { p: [...r.p] } : { x: r.x, y: r.y, w: r.w, h: r.h };
const clueText = r => r.q ? '?' : r.n;
const fieldEl = r => [...board.querySelectorAll('.field')].find(e => e.dataset.id === idOf(r));
const colorAt = c => G.rects.findIndex(r => r.p.includes(c)); // Tečky: barva políčka
function owner(r) { // index čísla, pokud obdélník odpovídá pravidlům, jinak -1
  if (G.track === 'dots') { const i = colorAt(r.p[0]); return r.p.length === G.rects[i].n ? i : -1; } // čára jinou barvu nikdy neobsahuje
  let f = -1;
  for (let i = 0; i < G.rects.length; i++) if (inside(r, G.rects[i].cx, G.rects[i].cy)) { if (f >= 0) return -1; f = i; }
  if (f < 0) return -1;
  const c = G.rects[f];
  if (r.p) { const at = c.cy * G.W + c.cx; return c.n === r.p.length && (r.p[0] === at || r.p[r.p.length - 1] === at) ? f : -1; }
  return c.q ? (sizeOf(r) > 1 ? f : -1) : c.n === sizeOf(r) ? f : -1;
}
/* Dva správní, ale stejně dlouzí hadi vedle sebe. */
function clash(r) {
  if (G.track !== 'snake') return false;
  const nb = Snakes.neighbours(G.W, G.H);
  return G.placed.some(o => o.p.length === r.p.length && !same(o, r) && owner(o) >= 0 && r.p.some(c => nb[c].some(d => o.p.includes(d))));
}
const fine = r => owner(r) >= 0 && !clash(r);
const board = $('board');
let clueEls = [], cellEls = [], size = 40;
function build() {
  board.innerHTML = ''; board.className = ''; cellEls = []; clueEls = [];
  for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) {
    const c = area(div('cell'), { x, y, w: 1, h: 1 }); c.style.setProperty('--d', x + y); cellEls.push(c); board.append(c);
    if (isLock(x, y)) { c.classList.add('lock'); c.innerHTML = Art.icons.lock; }
  }
  if (G.track === 'dots') {
    board.className = 'dotted';
    clueEls = G.rects.map((r, i) => r.p.map(k => { const x = k % G.W, y = Math.floor(k / G.W), e = area(div('clue dot'), { x, y, w: 1, h: 1 }); e.style.cssText += `;--d:${x + y + 2};--k:${DOT_COLORS[i]}`; board.append(e); return e; }));
  } else G.rects.forEach(r => { const c = area(div('clue'), { x: r.cx, y: r.cy, w: 1, h: 1 }); c.style.setProperty('--d', r.cx + r.cy + 4); c.textContent = clueText(r); clueEls.push([c]); board.append(c); });
  fit(); draw();
}
function fit() {
  if (!G) return;
  const s = $('stage').getBoundingClientRect();
  size = Math.max(22, Math.floor(Math.min((s.width - 8) / G.W, (s.height - 12) / G.H, 84)));
  board.style.gridTemplate = `repeat(${G.H},${size}px)/repeat(${G.W},${size}px)`;
  board.style.setProperty('--c', size + 'px'); board.style.fontSize = Math.round(Math.max(size * .42, Math.min(17, size * .58))) + 'px';
  if (G.mode === 'tut') hand();
}
function draw() {
  const keep = new Set(G.placed.map(idOf));
  board.querySelectorAll('.field').forEach(e => { if (!keep.has(e.dataset.id)) e.remove(); });
  G.placed.forEach(r => {
    const old = fieldEl(r);
    if (G.track === 'dots') {
      const e = old || div(''), i = colorAt(r.p[0]); e.className = 'field snake dots' + (fine(r) ? ' ok' : ''); if (old) return;
      e.innerHTML = dotSvg(r.p, G.W, G.H); e.dataset.id = idOf(r); e.style.cssText = `--k:${DOT_COLORS[i]};--d:${r.p[0] % G.W + Math.floor(r.p[0] / G.W)}`; board.append(e); return;
    }
    if (old) { if (r.p) old.setAttribute('class', 'field snake ' + (fine(r) ? 'ok' : 'bad')); return; }
    if (r.p) { const e = div('field snake ' + (fine(r) ? 'ok' : 'bad')); e.innerHTML = snakeSvg(r.p, G.W, G.H); setColor(e, colorOf(r)); e.dataset.id = idOf(r); e.style.setProperty('--d', r.p[0] % G.W + Math.floor(r.p[0] / G.W)); board.append(e); return; }
    const o = owner(r), e = area(div('field ' + (o < 0 ? 'bad' : 'ok')), r);
    setColor(e, colorOf(r)); e.dataset.id = idOf(r); e.style.setProperty('--d', r.x + r.y); board.append(e);
  });
  clueEls.forEach((l, i) => { const on = G.placed.some(r => owner(r) === i && fine(r)); l.forEach(e => { e.classList.toggle('look', i === pendingHint); e.classList.toggle('on', on); }); });
  cellEls.forEach((e, i) => e.classList.toggle('cur', !!cursor && i === cursor.y * G.W + cursor.x));
  showTips();
  $('undo').disabled = !G.history.length; $('reset').disabled = !G.used && !G.placed.length;
  drawSel();
}
const dragRect = () => drag.p ? { p: [...drag.p] } : ({ x: Math.min(drag.ax, drag.bx), y: Math.min(drag.ay, drag.by), w: Math.abs(drag.ax - drag.bx) + 1, h: Math.abs(drag.ay - drag.by) + 1 });
function drawSel() {
  let e = $('sel');
  if (G.track === 'dots') board.querySelectorAll('.field').forEach(f => { f.style.visibility = drag && colorAt(+f.dataset.id.split('.')[0]) === colorAt(drag.p[0]) ? 'hidden' : ''; }); // místo staré čáry je vidět ta tažená
  if (!drag) { if (e) e.remove(); return; }
  if (!e) { e = div(''); e.id = 'sel'; e.append(document.createElement('i')); board.append(e); }
  const r = dragRect();
  if (G.track === 'dots') { e.className = 'snake dots' + (owner(r) >= 0 ? ' ok' : ''); e.style.setProperty('--k', DOT_COLORS[colorAt(r.p[0])]); e.innerHTML = dotSvg(r.p, G.W, G.H); return; }
  setColor(e, colorOf(r));
  if (r.p) {
    const c = r.p[r.p.length - 1]; e.className = 'snake' + (owner(r) >= 0 ? ' ok' : '');
    e.innerHTML = snakeSvg(r.p, G.W, G.H) + `<i style="left:${(c % G.W + .5) * size}px;top:${Math.floor(c / G.W) * size}px">${r.p.length}</i>`; return;
  }
  area(e, r); e.className = owner(r) >= 0 ? 'ok' : ''; e.firstChild.textContent = r.w * r.h;
}
/* Had i čára se prodlužují po sousedních políčkách; návrat zpět je zkrátí. */
function trail(x, y) {
  const p = drag.p, W = G.W, goal = y * W + x, dots = G.track === 'dots', color = dots && colorAt(p[0]), clueAt = c => G.rects.find(r => r.cy * W + r.cx === c), head = clueAt(p[0]);
  for (let k = 0; k < 60 && p[p.length - 1] !== goal; k++) {
    const l = p[p.length - 1], dx = x - l % W, dy = y - Math.floor(l / W), next = Math.abs(dx) >= Math.abs(dy) ? l + Math.sign(dx) : l + Math.sign(dy) * W, at = p.indexOf(next);
    if (at >= 0) { p.length = at + 1; drag.moved = true; continue; }
    if (dots) { if (colorAt(next) !== color) break; p.push(next); drag.moved = true; if (S.vibro) buzz(6); continue; }
    if (head ? p.length >= head.n || clueAt(next) : clueAt(l)) break; // hotová délka nebo cizí hlava
    p.push(next);
  }
}
/* Tah hráče: ubere z limitu. Mazání, krok zpět a nápověda tahy neberou. */
function move(next) { G.used++; showTime(); change(next); checkLose(); }
/* Přes zamčené políčko se pole neroztáhne: výběr zůstane, kde byl, a zámek se zatřese. */
const isLock = (x, y) => !!G.locks && G.locks.includes(y * G.W + x);
function stretch(x, y) {
  const x0 = Math.min(drag.ax, x), x1 = Math.max(drag.ax, x), y0 = Math.min(drag.ay, y), y1 = Math.max(drag.ay, y);
  const hit = (G.locks || []).filter(k => k % G.W >= x0 && k % G.W <= x1 && Math.floor(k / G.W) >= y0 && Math.floor(k / G.W) <= y1);
  if (!hit.length) { drag.bx = x; drag.by = y; drag.stuck = false; return true; }
  if (!drag.stuck) { drag.stuck = true; hit.forEach(k => bump(cellEls[k])); }
  return false;
}
function bump(e) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); tone(150, 0, .07, .07); buzz(12); }
function change(next) {
  G.history.push(G.placed); G.placed = next; pendingHint = -1; say(''); draw(); persist(); checkWin();
}
function commit() {
  const r = dragRect(), tap = sizeOf(r) === 1, moved = drag.moved; drag = null;
  if (G.mode === 'tut') { tutTry(r); return; }
  if (G.track === 'dots') { commitDots(r, moved); return; }
  const hit = tap && G.placed.find(p => r.p ? p.p.includes(r.p[0]) : inside(p, r.x, r.y));
  if (tap) { if (hit) { change(G.placed.filter(p => p !== hit)); tone(420, 0, .12, .1, .5); } else drawSel(); return; }
  if (G.placed.some(p => same(p, r))) { drawSel(); return; }
  if (r.p) { const c = G.rects.find(q => q.cy * G.W + q.cx === r.p[r.p.length - 1]); if (c) r.p.reverse(); } // hlava patří k číslu
  const ok = owner(r) >= 0 && !G.placed.some(p => r.p && !cross(p, r) && p.p.length === r.p.length && clash(r));
  move([...G.placed.filter(p => !cross(p, r)), r]);
  if (G.lost) return;
  if (ok) { pop(sizeOf(r)); if (!G.won) buzz(18); } else { nope(); if (r.p && owner(r) >= 0) say(t('snakeTouch')); }
}
/* Každá barva má jednu čáru. Nedokončená zůstane ležet a dá se protáhnout z obou konců. */
function commitDots(r, moved) {
  const color = colorAt(r.p[0]), old = G.placed.find(p => colorAt(p.p[0]) === color), rest = G.placed.filter(p => p !== old);
  if (!moved || r.p.length === 1) { // klepnutí čáru smaže
    if (old && old.p.includes(r.p[0])) { change(rest); tone(420, 0, .12, .1, .5); } else drawSel();
    return;
  }
  if (old && (idOf(old) === idOf(r) || idOf(old) === idOf({ p: [...r.p].reverse() }))) { drawSel(); return; }
  move([...rest, r]);
  if (G.lost) return;
  if (owner(r) >= 0) { pop(r.p.length); if (!G.won) buzz(18); } else tone(330, 0, .08, .08);
}
/* Čára je na správné cestě, když nikde neuhnula z řešení. */
const onTrack = r => { const way = G.rects[colorAt(r.p[0])].p; return r.p.every((c, i) => !i || Math.abs(way.indexOf(c) - way.indexOf(r.p[i - 1])) === 1); };
const cellCount = () => G.W * G.H - (G.locks ? G.locks.length : 0); // políčka k vyplnění
const covered = () => G.placed.every(fine) && G.placed.reduce((s, r) => s + sizeOf(r), 0) === cellCount();
function celebrate() {
  G.won = true; cursor = null; pendingHint = -1; draw(); board.className = G.track === 'dots' ? 'won dotted' : 'won'; panel(); winTexts();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, .1 + i * .11, .35, .12)); buzz([35, 60, 35, 60, 110]);
}
function checkWin() {
  if (!covered()) return;
  const goal = goalOf(G);
  G.stars = !timed() ? (G.hints === 0 ? 3 : G.hints < 3 ? 2 : 1) : G.sec <= goal ? 3 : G.sec <= goal * 2 ? 2 : 1; G.praise = (Math.random() * 4) | 0;
  delete S.saves[G.slot]; S.solved++; G.gift = 0; S.seen.limit = 1; if (G.locks) S.seen.lock = 1;
  const before = G.mode === 'path' || G.mode === 'replay' ? starsOf(G.ref) : 0, newDay = G.mode === 'daily' && !(G.ref in S.days) && !(G.slot === 'late' && G.ref in S.late);
  if (G.mode === 'path' || G.mode === 'replay') {
    const m = S.stars[pk()] ||= {}; m[G.ref] = Math.max(m[G.ref] || 0, G.stars);
    if (timed()) {
      const b = S.times[pk()] ||= {}; G.record = b[G.ref] !== undefined && G.sec < b[G.ref];
      b[G.ref] = G.best = Math.min(b[G.ref] ?? Infinity, G.sec);
    }
    if (G.mode === 'path') { S.levels[pk()] = G.ref + 1; G.gift = isBoss(G.ref) ? BOSS_TIPS : G.ref % TIP_LEVELS ? 0 : 1; if (G.gift) { refill(); S.tips += G.gift; } }
  }
  if (G.mode === 'daily' && !(G.ref in S.days)) { if (G.slot === 'daily') S.days[G.ref] = G.sec; else S.late[G.ref] ??= G.sec; }
  reward(before, newDay); recordWin(); save(); celebrate(); showResult();
}
function winTexts() {
  if (G.mode === 'tut') { $('stars').innerHTML = ''; say(t(TUT[G.track].end)); $('next').textContent = t('tutGo'); return; }
  const kids = !timed(), next = t(G.mode === 'free' ? 'nextFree' : G.mode === 'daily' ? 'toMap' : 'next');
  $('stars').innerHTML = ''; $('next').textContent = $('resNext').textContent = next;
  $('resLevel').textContent = $('title').textContent;
  $('resTitle').textContent = G.stars === 3 ? t('praise')[G.praise] : t('done' + G.stars);
  $('resStars').innerHTML = starRow(G.stars); $('resCrown').innerHTML = G.stars === 3 ? Art.icons.crown : ''; $('resStars').setAttribute('aria-label', G.stars + '/3');
  $('resTime').hidden = kids; $('resTime').textContent = clock(G.sec);
  $('resMsg').textContent = [
    kids ? '' : G.record ? t('record') : G.best < G.sec ? t('best', { t: clock(G.best) }) : '',
    kids || G.stars === 3 ? '' : t('goal', { t: clock(goalOf(G) * (G.stars === 1 ? 2 : 1)), n: G.stars + 1 }),
    G.hints ? t('hintsUsed', { n: G.hints }) + '.' : ''].filter(Boolean).join(' ');
  $('resNews').innerHTML = (G.news || []).map(([ic, s]) => `<p>${Art.icons[ic]}<span>${s}</span></p>`).join('');
  $('resMap').hidden = G.mode === 'daily';
}
let resultTimer, fill = null;
function hideResult() { if (curtainRun) curtainRun(); clearTimeout(resultTimer); fill = null; $('result').classList.remove('full'); $('result').close(); $('lose').close(); }
function showResult() { // až se zavlní celá plocha
  const g = G, free = fn => { // počká, až se zavře jiné okno
    if (G !== g) return;
    if (document.querySelector('dialog[open]')) resultTimer = setTimeout(() => free(fn), 300); else fn();
  };
  resultTimer = setTimeout(() => free(() => party(g.party, () => free(flood))), (G.W + G.H) * 35 + 250);
}
/* Výsledek přes celou obrazovku: přejede ji vlna v barvě kapitoly a na čistém pozadí se poskládá obsah. Klepnutí animaci přeskočí. */
function flood() {
  const dlg = $('result'), g = G;
  const ready = () => {
    if (G !== g || !dlg.open) return;
    fill = null; dlg.classList.add('full'); $('resNext').focus({ preventScroll: true });
    for (let i = 0; i < g.stars; i++) tone([523, 659, 880][i], .25 + i * .22, .3, .12);
  };
  dlg.classList.remove('full'); dlg.showModal(); dlg.scrollTop = 0;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { ready(); return; }
  const css = k => getComputedStyle(dlg).getPropertyValue(k).trim();
  fill = playFill($('resFill'), css('--amber'), css('--paper'), (r, k) => { const f = (330 + k * 420) * 14 / r; tone(f, 0, .13, .09, 2.3); }, ready);
}
function hint() {
  if (!G || G.won || G.auto || G.mode === 'tut') return;
  const dots = G.track === 'dots', wrong = G.placed.find(p => dots ? !onTrack(p) : !G.rects.some(r => same(r, p)));
  if (wrong) {
    const e = fieldEl(wrong); e.classList.remove('wrong'); void e.offsetWidth; e.classList.add('wrong');
    say(t(dots ? 'wrongDots' : 'wrong')); nope(); return;
  }
  if (pendingHint >= 0 && usable()) {
    const r = bare(G.rects[pendingHint]); G.hints++;
    if (!S.tipFree) { refill(); S.tips--; noteHint(); }
    G.go = true;
    if (timed()) { G.sec += HINT_COST; showTime(); }
    change([...G.placed.filter(p => !cross(p, r)), r]); if (!G.won) save(); pop(sizeOf(r)); buzz(18); return;
  }
  const known = {};
  G.rects.forEach((r, i) => { if (G.placed.some(p => same(p, r))) known[i] = r; });
  const step = solver(G).solve(G.W, G.H, G.rects, known, G.locks).order.find(o => !known[o.i]);
  refill(); pendingHint = step.i; draw(); say(t(dots ? step.round ? 'hintDots' : 'hintDot' : step.round ? 'hintLook' : 'hintOne') + ' ' + (!S.tipFree && !fillsLeft() ? t('hintNone') : !usable() ? t('hintEmpty', { m: tipWait() }) : t(dots ? 'hintDraw' : 'hintFill') + (!timed() ? '' : ' ' + t('hintCost', { n: HINT_COST }))));
}
function undo() {
  if (!G || G.won || G.auto || G.mode === 'tut' || !G.history.length) return;
  G.placed = G.history.pop(); pendingHint = -1; say(''); draw(); persist();
}

/* ---------- tutoriál ---------- */
const TUT_RECTS = [
  { x: 0, y: 0, w: 2, h: 2, cx: 0, cy: 0, n: 4, crop: 3 }, { x: 2, y: 0, w: 2, h: 1, cx: 3, cy: 0, n: 2, crop: 0 },
  { x: 2, y: 1, w: 2, h: 2, cx: 2, cy: 2, n: 4, crop: 1 }, { x: 0, y: 2, w: 2, h: 1, cx: 1, cy: 2, n: 2, crop: 4 }];
const tutPaths = list => list.map(p => ({ p, n: p.length, cx: p[0] % 4, cy: p[0] >> 2 }));
const TUT = { // text = věta ke každému kroku, hands = v kolika krocích ukazuje ruka
  main: { rects: TUT_RECTS, text: ['tut1', 'tut2', 'tut3', 'tut4'], hands: 2, end: 'tutEnd' },
  hidden: { rects: TUT_RECTS.map((r, i) => i > 1 ? { ...r, q: true } : r), text: ['tut1', 'tut2', 'tutH3', 'tutH4'], hands: 3, end: 'tutEnd' },
  snake: { rects: tutPaths([[0, 1, 2, 3, 7], [4, 8, 9], [5, 6, 10, 11]]), text: ['tutS1', 'tutS2', 'tutS3'], hands: 2, end: 'tutEndS' },
  dots: { rects: tutPaths([[7, 11, 10, 9], [3, 2, 6, 5, 1, 0, 4, 8]]), text: ['tutD1', 'tutD2'], hands: 1, end: 'tutEndD' }
};
function tutorial() { const p = { W: 4, H: 3, rects: TUT[S.track].rects }; start('tut', p, 0, 0, p); tutStep(); }
function tutStep() {
  if (G.won) { winTexts(); return; }
  pendingHint = G.step; say(t(TUT[G.track].text[G.step])); draw(); hand();
}
function hand() {
  $('hand')?.remove();
  if (G.won || G.step >= TUT[G.track].hands) return;
  const r = G.rects[G.step], e = div(''); e.id = 'hand'; e.innerHTML = Art.icons.hand; board.append(e);
  const at = (x, y) => `translate(${(x + .5) * size - 22}px,${(y + .5) * size - 6}px)`, way = r.p ? r.p.map(c => at(c % G.W, Math.floor(c / G.W))) : [at(r.x, r.y), at(r.x + r.w - 1, r.y + r.h - 1)], a = way[0], b = way[way.length - 1];
  e.style.transform = b;
  e.animate([{ transform: a, opacity: 0 }, ...way.map((transform, i) => ({ transform, opacity: 1, offset: .15 + .6 * i / (way.length - 1) })), { transform: b, opacity: 0 }], { duration: 1300 + way.length * 300, iterations: Infinity, easing: r.p ? 'linear' : 'ease-in-out' });
}
function tutTry(r) {
  const goal = G.rects[G.step];
  if (!same(r, goal)) { say(goal.p || goal.q ? t('tutAgain') : t('tutNo', { n: goal.n })); nope(); draw(); return; }
  G.placed = [...G.placed, bare(goal)]; G.step++; pop(sizeOf(goal));
  if (covered()) { S.tut = true; save(); $('hand')?.remove(); celebrate(); } else { tutStep(); }
}
function tutDone() { S.tut = true; save(); G = null; startPath(); }

/* ---------- ovládání ---------- */
function newDrag(c) {
  const k = c.y * G.W + c.x, old = G.track === 'dots' && G.placed.find(r => r.p[0] === k || r.p[r.p.length - 1] === k); // za konec čáry se pokračuje
  return { ax: c.x, ay: c.y, bx: c.x, by: c.y, p: old ? old.p[0] === k ? [...old.p].reverse() : [...old.p] : G.track === 'snake' || G.track === 'dots' ? [k] : null };
}
function cellAt(e) {
  const b = board.getBoundingClientRect(), lim = (v, m) => Math.max(0, Math.min(m - 1, Math.floor(v)));
  return { x: lim((e.clientX - b.left) / b.width * G.W, G.W), y: lim((e.clientY - b.top) / b.height * G.H, G.H) };
}
board.addEventListener('pointerdown', e => {
  if (!G || G.won || G.lost || G.auto || e.button || pid !== null) return;
  pid = e.pointerId; board.setPointerCapture(pid); cursor = null;
  G.go = true; board.classList.remove('enter');
  const c = cellAt(e); if (isLock(c.x, c.y)) { pid = null; bump(cellEls[c.y * G.W + c.x]); draw(); return; }
  drag = newDrag(c); draw();
});
board.addEventListener('pointermove', e => {
  if (e.pointerId !== pid || !drag) return;
  const c = cellAt(e);
  if (drag.p) { // v rohu mezi políčky se čeká, aby had neuhnul šikmo
    const b = board.getBoundingClientRect(), mid = v => { const f = v - Math.floor(v); return f > .13 && f < .87; };
    if (mid((e.clientX - b.left) / b.width * G.W) && mid((e.clientY - b.top) / b.height * G.H)) { trail(c.x, c.y); drawSel(); }
    return;
  }
  if ((c.x !== drag.bx || c.y !== drag.by) && stretch(c.x, c.y)) drawSel();
});
board.addEventListener('pointerup', e => { if (e.pointerId === pid) { pid = null; if (drag) commit(); } });
board.addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = null; drag = null; drawSel(); } });
addEventListener('keydown', e => {
  if (!G || G.won || G.auto || document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || document.activeElement !== board) return;
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (m) {
    e.preventDefault();
    cursor = cursor ? { x: Math.max(0, Math.min(G.W - 1, cursor.x + m[0])), y: Math.max(0, Math.min(G.H - 1, cursor.y + m[1])) } : { x: 0, y: 0 };
    if (drag) { if (drag.p) trail(cursor.x, cursor.y); else if (!stretch(cursor.x, cursor.y)) cursor = { x: drag.bx, y: drag.by }; }
    draw();
  } else if (cursor && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault();
    G.go = true;
    if (drag) commit(); else if (isLock(cursor.x, cursor.y)) bump(cellEls[cursor.y * G.W + cursor.x]); else { drag = newDrag(cursor); drawSel(); }
  } else if (cursor && G.mode !== 'tut' && (e.key === 'Delete' || e.key === 'Backspace')) {
    const hit = G.placed.find(p => inside(p, cursor.x, cursor.y));
    if (hit) { drag = null; change(G.placed.filter(p => p !== hit)); }
  } else if (e.key === 'Escape') { drag = null; drawSel(); }
});

$('go').onclick = () => { if (level() > MAX_LEVEL) $('sizesDlg').showModal(); else startPath(); }; $('daily').onclick = openCal; $('freeBtn').onclick = () => $('sizesDlg').showModal();
$('gear').onclick = $('gear2').onclick = () => $('settings').showModal();
$('settings').addEventListener('close', () => { if (!G && S.tut) home(); });
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
$('sound').onclick = () => { S.sound = !S.sound; save(); texts(); pop(4); };
$('back').onclick = () => { S.tut = true; home(); save(); };
$('undo').onclick = undo; $('hint').onclick = hint; $('skip').onclick = tutDone;
$('reset').onclick = () => { if (!G.auto) ask('reset', t('resetSure') + (inRun() && G.used && S.run > 1 ? ' ' + t('runEnds', { n: S.run }) : ''), () => { const g = G; if (inRun() && g.used) S.run = 0; save(); G = null; delete S.saves[g.slot]; start(g.mode, g.spec, g.seed, g.ref); }); };
$('jump').onclick = () => { if (G.auto) return; if (S.items.skip) ask('jump', t('jumpSure'), skipLevel); else openShop(); };
$('resMap').onclick = home;
$('result').addEventListener('pointerdown', () => { if (fill) fill(); });
$('result').addEventListener('cancel', e => { e.preventDefault(); if (fill) fill(); else home(); });
$('resAgain').onclick = () => { if (G.demo) G.demo(); // ukázka z testovacího panelu
  else if (G.mode === 'path' || G.mode === 'replay') startPath(G.ref);
  else start(G.mode, G.spec, G.seed, G.ref);
};
$('curtain').onclick = () => { if (curtainRun) curtainRun(); };
$('next').onclick = $('resNext').onclick = () => {
  if (G.demo) home(); else if (G.mode === 'tut') tutDone(); else if (G.mode === 'free') startFree(G.spec);
  else if (G.mode === 'daily') home(); else startPath(G.ref + 1);
};
setInterval(() => {
  if (!document.hidden) showTips();
  if (!G || G.won || G.auto || !G.go || !timed() || document.hidden || // čas běží až od prvního tahu
    document.querySelector('dialog[open]')) return;
  G.sec++; showTime(); if (G.sec % 5 === 0) persist();
  checkLose();
}, 1000);
/* Tlačítko Zpět v aplikaci: zavře okno nebo se vrátí na mapu; false = na mapě už není kam. */
function goBack() {
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  if (open) { if (open.id === 'result' || open.id === 'lose') home(); else open.close(); return true; }
  if (!$('game').hidden) { $('back').click(); return true; }
  if (!$('farm').hidden && farmBack8()) return true;
  if (!$('room').hidden || !$('farm').hidden) { home(); return true; }
  return false;
}
addEventListener('pagehide', persist);
new ResizeObserver(fit).observe($('stage'));
$('map').addEventListener('scroll', paintMap, { passive: true }); new ResizeObserver(paintMap).observe($('map'));

/* ---------- start ---------- */
initExtras(); initShop(); initQuests(); initFarm();
document.querySelectorAll('.logo').forEach(l => { l.innerHTML = '<i></i>lány'; });
$('gear').innerHTML = $('gear2').innerHTML = Art.icons.gear; $('back').innerHTML = Art.icons.home; document.querySelectorAll('.x').forEach(b => { b.innerHTML = Art.icons.close; });
$('setLang').onchange = $('langPick').onchange = e => setLang(e.target.value);
$('langGo').onclick = () => { setLang($('langPick').value); $('stepLang').hidden = true; $('stepAge').hidden = false; };
texts();
if (!S.lang || !S.age) { show('onb'); if (S.lang) { $('stepLang').hidden = true; $('stepAge').hidden = false; } }
else if (!S.tut) tutorial(); else home();
playIntro($('splash'), { sound: S.sound, context: () => ac = ac || new AudioContext() });
