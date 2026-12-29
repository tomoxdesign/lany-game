/* Testovací panel pro autora. Zapíná se kódem v nastavení; tady je jen jeho otisk, ne kód samotný. */
'use strict';
(function () {
  const PRINT = '78595897a88a733d31eefe4a34a7837002c5142dae236fcde21180920a0737e8';
  const BACKUP = KEY + '-zaloha'; // postup z doby před zapnutím panelu
  const MAX = MAX_LEVEL;
  const fab = $('fab'), dlg = $('admin'), body = $('adminBody');
  let pick = 1, points = 3, sure = '';

  /* ---------- kód ---------- */
  async function matches(text) {
    const enc = new TextEncoder(), code = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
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
    const order = solver(g).solve(g.W, g.H, g.rects, {}).order.map(o => g.rects[o.i]).filter(r => !g.placed.some(q => same(q, r)));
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
  function draw2() {
    const playing = G && !G.won && !G.auto && G.mode !== 'tut', wait = S.tips >= TIP_MAX ? 'Časem se teď nepřidává, zásoba je plná.' : `Další sama za ${tipWait()} min.`;
    const chips = el('div', 'arow three', ...[1, 2, 3].map(p => btn(p + (p === 1 ? ' bod' : ' body'), () => { points = p; draw2(); }, points === p ? 'on' : '')));
    const top = dlg.scrollTop;
    body.replaceChildren(
      head('Hra'), el('div', 'arow', ...TRACKS.map(k => btn(t('tracks')[k], () => { home(); S.track = k; save(); texts(); home(); pick = level(); sure = ''; draw2(); }, S.track === k ? 'on' : ''))),
      head('Dohrát na'), chips,
      ...(playing ? [act(`Dohrát rozehrané: ${$('title').textContent}`, () => autoplay(points), 'main')] : []),
      stepper('Level', pick, 1, MAX, v => { pick = v; }),
      row(act('Přehrát dohrání', () => { openLevel(pick); autoplay(points); }, playing ? '' : 'main'), act('Otevřít a hrát', () => openLevel(pick))),
      edit(`Jen zapsat body k levelu ${pick}`, () => write(pick, points)),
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
      head('Oslavy'),
      act('Konec kapitoly', () => party([{ chapter: chapterOf(pick) }], () => {})),
      row(...[false, true].map(dia => act(dia ? 'Diamantový pohár' : 'Nový pohár', () => party([{ cup: Math.max(0, cupCount(dia, S.track) - 1), dia, track: S.track }], () => {})))),
      head('Ostatní'),
      row(btn('Úvodní animace', () => { if (G) persist(); location.reload(); }), act('První spuštění', () => { G = null; S.lang = S.age = null; S.tut = false; save(); location.reload(); })),
      danger('Vynulovat postup', () => { G = null; Object.assign(S, { levels: {}, stars: {}, times: {}, days: {}, saves: {}, solved: 0, late: {}, stat: {}, badges: {}, cupSeen: 0, cupDays: {}, wonSeen: 0, wonDays: {}, special: {}, seen: {}, tips: TIP_START, tipAt: Date.now(), coins: 30, items: { moves: 1, time: 1, skip: 1 }, from: growFrom({}) }); save(); home(); draw2(); }),
      danger('Vrátit postup před testováním', () => leave(true)),
      btn('Vypnout panel, změny nechat', () => leave(false)));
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
