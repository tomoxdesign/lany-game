/* Testovací panel pro autora. Zapíná se kódem v nastavení; tady je jen jeho otisk, ne kód samotný. */
'use strict';
(function () {
  const PRINT = '78595897a88a733d31eefe4a34a7837002c5142dae236fcde21180920a0737e8';
  const BACKUP = KEY + '-zaloha'; // postup z doby před zapnutím panelu
  const MAX = MAX_LEVEL;
  const fab = $('fab'), dlg = $('admin'), body = $('adminBody');
  let pick = 1, points = 3, sure = '', cupNo = 1;
  const openSec = new Set(['Hra a level', 'Animace a okna']); // rozbalené části panelu

  /* ---------- kód ---------- */
  /* Stejný otisk (PBKDF2, SHA-256) spočítaný bez pomoci prohlížeče. */
  function slowPrint(pass, salt, rounds) {
    const K = [], H0 = [], root = (n, p) => { const x = Math.pow(n, p); return (x - Math.floor(x)) * 4294967296 | 0; };
    for (let n = 2; K.length < 64; n++) { let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false; if (prime) { if (H0.length < 8) H0.push(root(n, 1 / 2)); K.push(root(n, 1 / 3)); } }
    const k = Int32Array.from(K), w = new Int32Array(64);
    const mix = (h, m) => { // jeden blok 16 slov
      for (let i = 0; i < 16; i++) w[i] = m[i];
      for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = w[i - 16] + w[i - 7] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ a >>> 3) + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ b >>> 10) | 0; }
      let [a, b, c, d, e, f, g, x] = h;
      for (let i = 0; i < 64; i++) {
        const p = x + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + k[i] + w[i] | 0, q = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
        x = g; g = f; f = e; e = d + p | 0; d = c; c = b; b = a; a = p + q | 0;
      }
      return [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0, h[4] + e | 0, h[5] + f | 0, h[6] + g | 0, h[7] + x | 0];
    };
    const words = bytes => { const o = new Array(16).fill(0); bytes.forEach((b, i) => { o[i >> 2] |= b << 24 - i % 4 * 8; }); return o; }; // heslo i sůl se vejdou do jednoho bloku
    const key = words(pass), inner = mix(H0, key.map(v => v ^ 0x36363636)), outer = mix(H0, key.map(v => v ^ 0x5c5c5c5c));
    const tail = h => [...h, 0x80000000 | 0, 0, 0, 0, 0, 0, 0, 768], first = words([...salt, 0, 0, 0, 1, 0x80]); first[15] = (64 + salt.length + 4) * 8;
    let u = mix(outer, tail(mix(inner, first))); const out = [...u];
    for (let i = 1; i < rounds; i++) { u = mix(outer, tail(mix(inner, tail(u)))); for (let j = 0; j < 8; j++) out[j] ^= u[j]; }
    return out.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  async function matches(text) {
    const enc = new TextEncoder(), code = text.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, ''); // nezáleží na velikosti písmen ani na háčcích a čárkách
    if (!globalThis.crypto?.subtle) return slowPrint(enc.encode(code), enc.encode('lany-admin'), 300000) === PRINT; // stránka otevřená přes http šifrování prohlížeče nemá
    const key = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('lany-admin'), iterations: 300000 }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('') === PRINT;
  }
  $('codeForm').onsubmit = async e => {
    e.preventDefault();
    const input = $('code'), text = input.value; let ok = false;
    if (!text.trim()) return;
    try { ok = await matches(text); } catch {}
    $('codeMsg').textContent = ok ? '' : t('codeBad');
    if (!ok) { nope(); return; }
    input.value = ''; input.blur();
    if (!S.admin) { if (G) persist(); localStorage.setItem(BACKUP, JSON.stringify(S)); S.admin = true; save(); }
    $('settings').close(); refresh(); open();
  };
  $('settings').addEventListener('close', () => { $('code').value = ''; $('codeMsg').textContent = ''; });

  /* ---------- plovoucí korunka: klepnutí otevře panel, tažením se přesune ---------- */
  fab.innerHTML = Art.icons.crown;
  let grab = null;
  const place = (x, y) => {
    fab.style.left = Math.max(6, Math.min(innerWidth - 62, x)) + 'px'; fab.style.top = Math.max(6, Math.min(innerHeight - 62, y)) + 'px';
  };
  const settle = () => { const p = S.fab || { x: 1, y: .77 }; place(p.x * (innerWidth - 56), p.y * (innerHeight - 56)); };
  fab.addEventListener('pointerdown', e => {
    const b = fab.getBoundingClientRect(); grab = { dx: e.clientX - b.left, dy: e.clientY - b.top, x: e.clientX, y: e.clientY, moved: false }; fab.setPointerCapture(e.pointerId);
  });
  fab.addEventListener('pointermove', e => {
    if (!grab) return;
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 8) grab.moved = true;
    if (grab.moved) place(e.clientX - grab.dx, e.clientY - grab.dy);
  });
  fab.addEventListener('pointerup', () => {
    if (!grab || !grab.moved) return;
    const b = fab.getBoundingClientRect(); S.fab = { x: b.left / (innerWidth - 56), y: b.top / (innerHeight - 56) }; save();
  });
  fab.addEventListener('pointercancel', () => { grab = null; settle(); });
  fab.onclick = () => { const moved = grab && grab.moved; grab = null; if (!moved) open(); };
  addEventListener('resize', settle);
  function refresh() { fab.hidden = !S.admin; settle(); }

  /* ---------- změny postupu ---------- */
  function setDone(n) { // hotové jsou levely 1 až n
    n = Math.max(0, Math.min(MAX, n)); home();
    const st = S.stars[pk()] ||= {}, tm = S.times[pk()] ||= {};
    for (let i = 1; i <= n; i++) st[i] ||= 3;
    for (const o of [st, tm]) for (const i in o) if (i > n) delete o[i];
    S.levels[pk()] = n + 1; delete S.saves[pathSlot()]; save(); home();
  }
  function write(n, p) { // zapíše body bez hraní
    if (n >= level()) setDone(n);
    S.stars[pk()][n] = p; delete (S.times[pk()] ||= {})[n]; save(); home();
  }
  function setStreak(n) {
    n = Math.max(0, Math.min(365, n)); S.days = {};
    const d = new Date(); for (let i = 0; i < n; i++) { S.days[dayKey(d)] = 60; d.setDate(d.getDate() - 1); }
    delete S.saves.daily; save(); if (!G) home();
  }
  function openLevel(n) { if (n > level()) setDone(n - 1); startPath(n); }

  /* ---------- level se dohraje sám ---------- */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function autoplay(p) {
    const g = G; if (!g || g.won || g.auto || g.mode === 'tut') return;
    const live = () => G === g, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    g.auto = true; drag = null; pid = null; cursor = null; pendingHint = -1;
    while (curtainRun && live()) await wait(60);
    await wait(still ? 0 : 350); if (!live()) return;
    const right = r => g.rects.some(q => same(q, r));
    if (!g.placed.every(right)) { change(g.placed.filter(right)); await wait(250); if (!live()) return; }
    say('');
    const order = solver(g).solve(g.W, g.H, g.rects, {}, g.locks).order.map(o => g.rects[o.i]).filter(r => !g.placed.some(q => same(q, r)));
    const slot = Math.max(170, Math.min(620, 9000 / order.length)); // celé nejdéle asi 10 sekund
    const ghost = document.createElement('div'); ghost.id = 'ghost'; ghost.innerHTML = Art.icons.crown; board.append(ghost);
    const to = (x, y, ms) => { ghost.style.transition = `transform ${ms}ms ease-in-out`; ghost.style.transform = `translate(${(x + .5) * size - 20}px,${(y + .5) * size - 20}px)`; };
    const cellsOf = r => r.p ? r.p.map(c => [c % g.W, Math.floor(c / g.W)]) : Array.from({ length: Math.max(r.w, r.h) }, (_, k) => [r.x + Math.min(r.w - 1, k), r.y + Math.min(r.h - 1, k)]);
    to(...cellsOf(order[0])[0], 0);
    for (let i = 0; i < order.length; i++) {
      const way = cellsOf(order[i]), [x, y] = way[0], snake = !!order[i].p;
      if (!still) {
        to(x, y, slot * .35); await wait(slot * .4); if (!live()) return;
        drag = newDrag({ x, y }); drawSel(); if (!snake) to(...way[way.length - 1], slot * .4);
        const steps = way.length;
        for (let k = 1; k < steps; k++) {
          await wait(slot * .4 / steps); if (!live()) return;
          [drag.bx, drag.by] = way[k]; if (snake) { trail(...way[k]); to(...way[k], slot * .4 / steps); } drawSel();
        }
        await wait(slot * .2); if (!live()) return;
      }
      drag = null;
      if (i === order.length - 1) { // výsledek přesně za zvolené body, i když už byl lepší
        const goal = goalOf(g); ghost.remove();
        g.hints = timed() ? g.hints : [0, 3, 1, 0][p];
        g.sec = Math.round(goal * [0, 2.5, 1.5, .6][p]);
        if (g.mode === 'path' || g.mode === 'replay') { delete (S.stars[pk()] || {})[g.ref]; delete (S.times[pk()] || {})[g.ref]; }
      }
      const note = 392 * 2 ** (i / order.length); tone(note, 0, .16, .12, 1.5); tone(note * 2, .05, .12, .04, 1.2);
      change([...g.placed, bare(order[i])]);
    }
  }

  /* ---------- ukázky: nic nezapíšou do postupu ---------- */
  function demoResult(list = []) { // zvolený level se ukáže jako vyhraný za zvolené body
    start('replay', specOf(pick), pathSeed(pick), pick); if (curtainRun) curtainRun();
    const goal = goalOf(G); board.className = '';
    Object.assign(G, { demo: () => demoResult(list), auto: true, placed: G.rects.map(bare), stars: points, praise: (Math.random() * 4) | 0, sec: Math.round(goal * [0, 2.5, 1.5, .6][points]), record: points === 3, party: list });
    G.best = G.sec; G.news = [['coin', t('newCoins', { n: points * (isBoss(pick) ? COIN_BOSS : 1) })]];
    if (list.length) G.news.push(['skip', t('newSkip', { n: 1 })], ['bulb', t('gift', { n: 1 })], ['medal', t('newBadge', { b: badgeText('fast')[0] })]);
    celebrate(); showResult();
  }
  const cupParty = dia => ({ cup: cupNo - 1, dia, track: S.track });
  const everything = () => [{ chapter: chapterOf(pick), plot: 2 }, cupParty(false), cupParty(true)];
  function needGame(fn) { if (!G || G.won || G.lost || G.auto || G.mode === 'tut') startPath(); if (!G) return; if (curtainRun) curtainRun(); fn(); showTime(); } // bez rozehraného pole otevře současný level
  const loseBy = k => needGame(() => { if (k === 'moves') G.used = moveLimit(G); else { G.calm = false; $('time').hidden = false; G.used = Math.min(G.used, moveLimit(G) - 1); G.sec = timeLimit(G); } checkLose(); });
  function demoUpdate() { // stahování se jen předvede
    const old = updVersion, go = $('updGo').onclick, timers = [];
    updVersion = '9.9.9'; openUpdate();
    $('updGo').onclick = () => { for (let i = 0; i <= 10; i++) timers.push(setTimeout(() => i < 10 ? onUpdate('progress', i * 10) : onUpdate('ready'), i * 200)); };
    $('updDlg').addEventListener('close', () => { timers.forEach(clearTimeout); updBusy = false; $('updGo').disabled = false; $('updGo').onclick = go; updVersion = old; for (const id of ['update', 'update2']) $(id).hidden = !old; updTexts(); }, { once: true });
  }
  function demoInstall(key) {
    $('installText').replaceChildren(...t(key).map(s => el('li', '', s))); $('installDlg').showModal();
  }
  dlg.addEventListener('close', () => Music.preview(false));

  /* ---------- panel ---------- */
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; };
  const row = (...kids) => el('div', 'arow', ...kids);
  const btn = (text, fn, cls = '') => button(cls, text, fn);
  const act = (text, fn, cls) => btn(text, () => { sure = ''; dlg.close(); fn(); }, cls); // zavře panel a provede
  const edit = (text, fn) => btn(text, () => { sure = ''; fn(); draw2(); });              // provede a panel nechá
  const danger = (text, fn) => btn(sure === text ? 'Opravdu? Klepni znovu' : text, () => { if (sure !== text) { sure = text; draw2(); return; } sure = ''; fn(); });
  function stepper(label, value, min, max, set) {
    const input = el('input', 'field-in'); input.type = 'number'; input.inputMode = 'numeric'; input.value = value; input.setAttribute('aria-label', label);
    const put = v => { sure = ''; set(Math.max(min, Math.min(max, Math.round(v) || min))); draw2(); };
    input.onchange = () => put(+input.value);
    const step = (sign, d) => { const b = btn(sign, () => put(value + d), 'step'); b.setAttribute('aria-label', label + ' ' + sign + '1'); return b; };
    return el('div', 'astep', el('span', '', label), step('−', -1), input, step('+', 1));
  }
  const head = text => el('h3', '', text);
  function sections(...items) { // nadpis a vše po další nadpis je jedna rozbalovací část
    const out = []; let box;
    for (const e of items) {
      if (e.tagName !== 'H3') { box.append(e); continue; }
      const name = e.textContent, d = document.createElement('details'), s = document.createElement('summary'); s.textContent = name; box = el('div', 'asec'); d.append(s, box);
      d.open = openSec.has(name); d.ontoggle = () => { if (d.open) openSec.add(name); else openSec.delete(name); }; out.push(d);
    }
    return out;
  }
  function draw2() {
    const playing = G && !G.won && !G.auto && G.mode !== 'tut', wait = S.tips >= TIP_MAX ? 'Časem se teď nepřidává, zásoba je plná.' : `Další sama za ${tipWait()} min.`;
    const chips = el('div', 'arow three', ...[1, 2, 3].map(p => btn(p + (p === 1 ? ' bod' : ' body'), () => { points = p; draw2(); }, points === p ? 'on' : '')));
    const top = dlg.scrollTop;
    body.replaceChildren(...sections(
      head('Hra a level'), el('div', 'arow', ...TRACKS.map(k => btn(t('tracks')[k], () => { home(); S.track = k; save(); texts(); home(); pick = level(); sure = ''; draw2(); }, S.track === k ? 'on' : ''))),
      el('p', 'small', 'Body pro dohrání a ukázky:'), chips,
      ...(playing ? [act(`Dohrát rozehrané: ${$('title').textContent}`, () => autoplay(points), 'main')] : []),
      stepper('Level', pick, 1, MAX, v => { pick = v; }),
      row(act('Přehrát dohrání', () => { openLevel(pick); autoplay(points); }, playing ? '' : 'main'), act('Otevřít a hrát', () => openLevel(pick))),
      edit(`Jen zapsat body k levelu ${pick}`, () => write(pick, points)),
      act('Tutoriál této hry', tutorial),
      head('Animace a okna'),
      el('p', 'small', `Ukázky používají level ${pick}, zvolené body a hru ${t('tracks')[S.track]}. Do postupu nic nezapíšou.`),
      act('Dokončení kola', () => demoResult(), 'on'),
      act('Všechno najednou: kapitola, poháry, výsledek', () => demoResult(everything())),
      stepper('Číslo poháru', cupNo, 1, 60, v => { cupNo = v; }),
      row(act('Nový pohár', () => party([cupParty(false)], () => {})), act('Diamantový pohár', () => party([cupParty(true)], () => {}))),
      row(act('Konec kapitoly', () => party([{ chapter: chapterOf(pick) }], () => {})), act('Začátek levelu', () => { if (G) { if (curtainRun) curtainRun(); raiseCurtain(); } else startPath(); })),
      row(btn('Úvodní animace', () => { if (G) persist(); location.reload(); }), act('Sdílení poháru', () => shareCup(cupNo - 1, false, S.track))),
      row(act('Aktualizace', demoUpdate), act('Obchod', openShop)),
      row(act('Instalace, iPhone', () => demoInstall('installIos')), act('Instalace, Android', () => demoInstall('installMenu'))),
      act('Denní úkoly a série', openQuests),
      head('Úkoly, série, zámky'),
      stepper('Série výher', S.run || 0, 0, 999, v => { S.run = v; save(); if (!G) home(); }),
      row(edit('Úkoly od začátku', () => { S.quests = null; save(); if (!G) home(); }), edit('Úkoly těsně před', () => { quests().forEach(q => { S.quests.n[q.id] = q.goal - 1; }); S.quests.all = 0; save(); if (!G) home(); })),
      edit('Zamčená políčka od levelu 1', () => { S.lockFrom = growFrom({}); save(); if (!G) home(); }),
      act('Hrát nejbližší zamčený level', () => { if (S.track !== 'main') { home(); S.track = 'main'; texts(); } let n = Math.max(pick, S.lockFrom[age()]); while (!locked(n)) n++; openLevel(n); }),
      head('Farma a odemykání her'),
      row(act('Otevřít farmu', openFarm), edit('Odemknout celou', () => { S.farm.all = 1; save(); if (!G) home(); })),
      row(edit('Posunout o hodinu', () => { for (const i of things()) if (i.at) i.at -= HOUR; save(); if (!G && !$('home').hidden) home(); }), edit('Všechno dozraje', () => { for (const i of things()) if (i.at) i.at -= HOUR * 24; save(); if (!G && !$('home').hidden) home(); })),
      edit('Přidat 1000 mincí', () => { S.coins += 1000; save(); if (!G) home(); }),
      row(edit('Nechat růst plevel', () => { S.farm.weedAt = Date.now() - WEED * WEEDS; growWeeds(); save(); }), act('Sdílení farmy', () => { if (farmOpen()) { openFarm(); shareFarm(); } })),
      row(edit('Zvětšit dům', () => { const i = things().find(q => q.k === 'house' && (q.lv || 0) < 3); if (i && !growTo(i, { lv: (i.lv || 0) + 1 })) say8(t('houseRoom')); save(); }), edit('Od všeho kus do skladu', () => { for (const k in THINGS) toStore({ k }); save(); })),
      edit('Celá louka', () => { S.farm.all = 1; S.farm.land = LAND_BUY; save(); }),
      edit('Farma od začátku', () => { S.farm = {}; save(); if (!G) home(); }),
      row(edit('Zamknout hry', () => { S.open = {}; for (const k in OPEN_AT) delete S.seen[k]; if (S.track !== 'main') { home(); S.track = 'main'; texts(); } save(); if (!G) home(); }), edit('Odemknout hry', () => { for (const k in OPEN_AT) S.open[k] = 1; save(); if (!G) home(); })),
      el('div', 'arow three', ...Object.keys(OPEN_AT).map(k => act('Okno: ' + t('tracks')[k], () => party([{ open: k }], () => {})))),
      head('Limity a prohra'),
      el('p', 'small', 'Mění rozehrané pole. Když žádné není, otevře současný level. Prohra je skutečná, i s odečtením věcí z obchodu.'),
      row(act('Došly tahy', () => loseBy('moves')), act('Vypršel čas', () => loseBy('time'))),
      row(act('Zbývá 1 tah', () => needGame(() => { G.used = moveLimit(G) - 1; })), act('Zbývá 15 s', () => needGame(() => { G.go = true; G.sec = timeLimit(G) - 15; }))),
      row(act('Na 2 body', () => needGame(() => { G.go = true; G.sec = goalOf(G) + 1; })), act('Na 1 bod', () => needGame(() => { G.go = true; G.sec = goalOf(G) * 2 + 1; }))),
      act('Ukázat znovu první rady', () => { S.seen = {}; save(); }),
      head('Hudba a zvuky'),
      el('div', 'arow three', ...TUNES.map(k => btn(t('tunes')[k], () => { S.tune = k; S.music = true; save(); extraTexts(); Music.preview(true); draw2(); }, S.music && S.tune === k ? 'on' : ''))),
      btn('Zastavit ukázku', () => Music.preview(false)),
      el('div', 'arow three', btn('Správně', () => pop(6)), btn('Chyba', nope), btn('Výhra', () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .35, .12)))),
      head('Postup'),
      stepper('Hotové levely', level() - 1, 0, MAX, setDone),
      stepper('Dní v řadě', Object.keys(S.days).length && streak(), 0, 365, setStreak),
      edit('Dnešní pole znovu', () => { if (G && G.mode === 'daily') { G = null; home(); } delete S.days[dayKey(new Date())]; delete S.saves.daily; save(); if (!G) home(); }),
      head('Nápovědy'),
      stepper('V zásobě', S.tips, 0, 999, v => { refill(); S.tips = v; save(); showTips(); }),
      row(btn('Bez omezení', () => { S.tipFree = !S.tipFree; save(); showTips(); draw2(); }, S.tipFree ? 'on' : ''), edit('Posunout o hodinu', () => { S.tipAt -= TIP_EVERY; refill(); save(); showTips(); })),
      el('p', 'small', wait),
      head('Obchod'),
      stepper('Mince', S.coins, 0, 999999, v => { S.coins = v; save(); drawWallet(); }),
      stepper('Přeskočení levelu', S.items.skip, 0, 999, v => { S.items.skip = v; save(); showTips(); }),
      stepper('Tahy navíc', S.items.moves, 0, 999, v => { S.items.moves = v; save(); }),
      stepper('Čas navíc', S.items.time, 0, 999, v => { S.items.time = v; save(); }),
      head('Odznaky'),
      row(edit('Získat všechny', () => { for (const [id] of BADGES) S.badges[id] ||= dayKey(new Date()); save(); }), edit('Smazat všechny', () => { S.badges = {}; save(); })),
      act('Otevřít síň slávy', () => { if (G) home(); room(); }),
      head('Ostatní'),
      act('První spuštění', () => { G = null; S.lang = S.age = null; S.tut = false; save(); location.reload(); }),
      danger('Vynulovat postup', () => { G = null; Object.assign(S, { levels: {}, stars: {}, times: {}, days: {}, saves: {}, solved: 0, late: {}, stat: {}, badges: {}, cupSeen: 0, cupDays: {}, wonSeen: 0, wonDays: {}, special: {}, seen: {}, tips: TIP_START, tipAt: Date.now(), coins: 30, items: { moves: 1, time: 1, skip: 1 }, from: growFrom({}), lockFrom: growFrom({}), run: 0, quests: null, farm: {}, open: {}, track: 'main' }); texts(); save(); home(); draw2(); }),
      danger('Vrátit postup před testováním', () => leave(true)),
      btn('Vypnout panel, změny nechat', () => leave(false))));
    dlg.scrollTop = top;
  }
  function leave(back) {
    G = null; const old = back && localStorage.getItem(BACKUP);
    if (old) { localStorage.setItem(KEY, old); localStorage.removeItem(PLAY); } else { S.admin = S.tipFree = false; save(); }
    localStorage.removeItem(BACKUP); location.reload();
  }
  function open() { pick = G && (G.mode === 'path' || G.mode === 'replay') ? G.ref : level(); sure = ''; draw2(); dlg.showModal(); dlg.scrollTop = 0; }
  refresh();
})();
