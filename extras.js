/* Kapitoly, síň slávy, odznaky, kalendář, sdílení, vzhled a záloha. Načítá se před game.js, propojí se v initExtras(). */
'use strict';

/* ---------- kapitoly ---------- */
const CH = 25; // levelů v kapitole; poslední je velké pole
const CH_COLORS = ['#ffae14', '#86c95a', '#ff8f7a', '#b79cf0', '#62b8f0', '#d0cf4a'];
const isBoss = n => n % CH === 0;
const chapterOf = n => Math.ceil(n / CH);
const chapterColor = c => CH_COLORS[(c - 1) % CH_COLORS.length];
const chapterName = c => t('chapters')[(c - 1) % CH_COLORS.length];
const BOSS_TIPS = 3; // nápovědy za velké pole
const growFrom = (levels, a) => Object.fromEntries(['kids', 'teen', 'adult'].map(k => [k, (levels[k] || 1) + (k === a ? 1 : 0)]));
const grown = (n, a) => S.track === 'main' && n >= S.from[a]; // větší pole od verze 1.9
/* Kola se zamčenými políčky: každý pátý level Lánů kromě velkých polí. Platí až pro levely, které hráč před verzí 1.10 neodehrál. */
const LOCK_EVERY = 5, LOCK_SHARE = { kids: .07, teen: .09, adult: .11 };
const locked = (n, a = age()) => S.track === 'main' && n % LOCK_EVERY === 0 && !isBoss(n) && n >= S.lockFrom[a];
function specOf(n, a = age()) {
  if (S.track === 'snake') {
    const q = SNAKE_STEPS[a], f = q.steps.find(e => n <= e[0]), [W, H, max] = f ? f.slice(1) : [...q.loop[n % q.loop.length], q.max];
    return isBoss(n) ? { W: Math.min(8, W + 1), H: Math.min(10, H + 1), max } : { W, H, max };
  }
  if (S.track === 'dots') {
    const q = DOT_STEPS[a], f = q.steps.find(e => n <= e[0]), [W, H, max] = f ? f.slice(1) : q.loop[n % q.loop.length];
    return isBoss(n) ? { W: W + 1, H: H + 1, max: max + 1 } : { W, H, max };
  }
  const big = grown(n, a), s = Engine.levelSpec(n, a, big); if (locked(n, a)) s.locks = LOCK_SHARE[a]; if (!isBoss(n)) return s;
  const d = a === 'kids' ? 1 : 2;
  return { W: Math.min(big ? 13 : 12, s.W + d), H: Math.min(big ? 20 : 18, s.H + d), max: s.max + d * 2 };
}
const levelTitle = n => S.track === 'main' ? t(isBoss(n) ? 'boss' : 'level', { n }) : t('tracks')[S.track] + ' ' + n;
const tint = color => document.documentElement.style.setProperty('--amber', color || CH_COLORS[0]);

/* ---------- speciální kola: skrytá čísla hadi a tečky, každá hra má vlastní levely, poháry a medaile ---------- */
const TRACKS = ['main', 'hidden', 'snake', 'dots'];
const SNAKE_STEPS = { // jako TRACKS v engine.js: [do levelu, šířka, výška, nejdelší had]
  kids: { steps: [[6, 4, 4, 4], [24, 4, 5, 5]], loop: [[5, 5], [4, 6], [5, 6]], max: 5 },
  teen: { steps: [[6, 4, 5, 5], [24, 5, 5, 5], [60, 5, 6, 6]], loop: [[6, 6], [5, 7], [6, 7]], max: 6 },
  adult: { steps: [[6, 5, 5, 5], [24, 5, 6, 6], [60, 6, 7, 6]], loop: [[6, 8], [7, 8], [6, 7], [7, 7], [8, 9]], max: 7 } };
const SNAKE_FREE = { kids: [[4, 4, 4], [4, 5, 5], [5, 5, 5], [5, 6, 5]], teen: [[5, 5, 5], [5, 6, 6], [6, 6, 6], [6, 7, 6]], adult: [[5, 6, 6], [6, 7, 6], [7, 8, 7], [8, 9, 7], [8, 10, 7]] };
const DOT_STEPS = { // [do levelu, šířka, výška, počet barev]
  kids: { steps: [[6, 4, 4, 2], [24, 4, 5, 3]], loop: [[5, 5, 3], [4, 6, 3], [5, 6, 4]] },
  teen: { steps: [[6, 4, 5, 3], [24, 5, 5, 3], [60, 5, 6, 4]], loop: [[6, 6, 4], [5, 7, 4], [6, 7, 5]] },
  adult: { steps: [[6, 5, 5, 3], [24, 6, 6, 4], [60, 6, 7, 5]], loop: [[7, 7, 5], [7, 8, 6], [6, 8, 5], [8, 8, 6], [8, 9, 7]] } };
const DOT_FREE = { kids: [[4, 4, 2], [4, 5, 3], [5, 5, 3], [5, 6, 4]], teen: [[5, 5, 3], [5, 6, 4], [6, 6, 4], [6, 7, 5]], adult: [[5, 6, 4], [6, 7, 5], [7, 8, 6], [8, 9, 7], [9, 10, 8]] };
const DOT_COLORS = ['#4b8ff5', '#e9573f', '#36b36a', '#f2b90c', '#9a58c4', '#ff86bd', '#1fbfc4', '#9b6a43'];
const HIDE = { kids: .25, teen: .35, adult: .45 }; // jaká část čísel se schová
const solver = g => ({ snake: Snakes, dots: Dots }[g.track] || Engine);
function makePuzzle(track, seed, { W, H, max, locks }) {
  if (track === 'snake') return Snakes.generate(seed, W, H, max);
  if (track === 'dots') return Dots.generate(seed, W, H, max);
  const p = Engine.generate(seed, W, H, max, locks);
  return track === 'hidden' ? Engine.hide(p, seed, HIDE[age()]) : p;
}
function snakeSvg(p, W, H) {
  const xy = c => [c % W + .5, Math.floor(c / W) + .5], [x, y] = xy(p[0]), [nx, ny] = p.length > 1 ? xy(p[1]) : [x - 1, y], dx = x - nx, dy = y - ny;
  const line = cls => `<polyline class="${cls}" points="${p.map(c => xy(c).join()).join(' ')}"/><circle class="${cls}" cx="${x}" cy="${y}" r=".08"/>`;
  const eye = s => `<circle class="e" cx="${x + dx * .29 + dy * s}" cy="${y + dy * .29 + dx * s}" r=".055"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="tongue" d="M${x + dx * .38} ${y + dy * .38}l${dx * .2} ${dy * .2}"/>${line('o')}${line('i')}${eye(.17)}${eye(-.17)}</svg>`;
}
const dotSvg = (p, W, H) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${p.map(c => (c % W + .5) + ',' + (Math.floor(c / W) + .5)).join(' ')}"/></svg>`;
function drawTracks() {
  $('tracks').replaceChildren(...TRACKS.map(k => { const ok = isOpen(k), b = button(k === S.track ? 'on' : ok ? '' : 'shut', (ok ? '' : Art.icons.lock) + `<span>${t('tracks')[k]}</span>`, () => ok ? pickTrack(k) : lockedGame(k)); b.setAttribute('aria-pressed', k === S.track); if (!ok) b.setAttribute('aria-label', t('tracks')[k] + ', ' + t('lockedWord')); return b; }));
}
function pickTrack(k) {
  S.track = k; save(); texts(); home();
  if (k !== 'main' && !S.seen[k]) { S.seen[k] = 1; save(); tutorial(); } // poprvé začne tutoriálem
}

/* ---------- souhrny napříč obtížnostmi ---------- */
const trackOf = key => key.includes('-') ? key.split('-')[0] : 'main';
const allStars = tr => Object.entries(S.stars).filter(([k]) => !tr || trackOf(k) === tr).map(e => e[1]);
const crownCount = tr => allStars(tr).reduce((s, o) => s + Object.values(o).filter(v => v === 3).length, 0);
const doneCount = tr => allStars(tr).reduce((s, o) => s + Object.keys(o).length, 0); // odehrané levely bez ohledu na body
const cupCount = (dia, tr) => Math.floor((dia ? crownCount(tr) : doneCount(tr)) / Cups.each);
const cupTotal = () => TRACKS.reduce((s, tr) => s + cupCount(false, tr) + cupCount(true, tr), 0);
const cupStore = tr => tr === 'main' ? S : (S.special[tr] ||= { cupSeen: 0, cupDays: {}, wonSeen: 0, wonDays: {} }); // klasické za odehrané, diamantové za plný počet
const cupText = (i, dia, tr = 'main') => (tr === 'main' ? '' : t('tracks')[tr] + '. ') + t(dia ? 'diaFor' : 'cupFor', { n: (i + 1) * Cups.each });
const bossCount = () => allStars().reduce((s, o) => s + Object.keys(o).filter(n => isBoss(+n)).length, 0);
function bestChapter() { // nejvíc korunek v jedné kapitole
  let best = 0;
  for (const o of allStars()) { const c = {}; for (const n in o) if (o[n] === 3) best = Math.max(best, c[chapterOf(+n)] = (c[chapterOf(+n)] || 0) + 1); }
  return best;
}
const cupName = (i, tr = 'main') => { const l = t('cupNames')[tr]; return l[i % l.length] + (i >= l.length ? ' ' + (Math.floor(i / l.length) + 1) : ''); };
const showDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(lang(), { day: 'numeric', month: 'numeric', year: 'numeric' }); };

/* ---------- odznaky ---------- */
const st = k => S.stat[k] || 0;
const BADGES = [ // id, ikona, cíl, současná hodnota
  ['first', 'star', 1, () => S.solved], ['s100', 'grid', 100, () => S.solved], ['s500', 'grid', 500, () => S.solved],
  ['crowns10', 'crown', 10, () => st('bestCrown')], ['chapter', 'crown', CH, bestChapter], ['clean7', 'bulb', 7, () => st('bestClean')],
  ['streak7', 'cal', 7, () => st('bestStreak')], ['streak30', 'cal', 30, () => st('bestStreak')],
  ['boss1', 'flag', 1, bossCount], ['boss10', 'flag', 10, bossCount], ['fast', 'bolt', 1, () => st('fast')], ['giant', 'grid', 1, () => st('big')],
  // medaile za speciální kola: bronz, stříbro, zlato a diamant
  ...TRACKS.slice(1).flatMap(tr => [[1, doneCount], [10, doneCount], [50, doneCount], [25, crownCount]].map(([goal, count], m) => [tr + m, 'medal', goal, () => count(tr), tr, m]))];
function badgeText(id) {
  const m = /^(hidden|snake|dots)(\d)$/.exec(id); if (!m) return t('badges')[id];
  return [t('tracks')[m[1]] + ': ' + t('medals')[m[2]][0], t('medals')[m[2]][1]];
}
function checkBadges() {
  const fresh = BADGES.filter(([id, , goal, val]) => !S.badges[id] && val() >= goal).map(b => b[0]);
  for (const id of fresh) S.badges[id] = dayKey(new Date());
  return fresh;
}
function noteHint() { const s = S.stat; s.hints = st('hints') + 1; s.dirty = dayKey(new Date()); s.clean = 0; s.cleanDay = null; }

/* Po výhře: statistiky, odměny a oslavy. Naplní G.news (řádky ve výsledku) a G.party (velké oslavy). */
function recordWin() {
  const s = S.stat, d = new Date(), today = dayKey(d), path = G.mode === 'path' || G.mode === 'replay';
  d.setDate(d.getDate() - 1); const yesterday = dayKey(d);
  G.news = []; G.party = [];
  if (timed()) { s.time = st('time') + G.sec; if (G.sec * 2 <= goalOf(G)) s.fast = 1; }
  if (!G.hints) s.nohint = st('nohint') + 1;
  if (path) { s.crownRun = G.stars === 3 ? st('crownRun') + 1 : 0; s.bestCrown = Math.max(st('bestCrown'), s.crownRun); }
  if (s.dirty !== today && s.cleanDay !== today) { s.clean = s.cleanDay === yesterday ? st('clean') + 1 : 1; s.cleanDay = today; s.bestClean = Math.max(st('bestClean'), s.clean); }
  s.bestStreak = Math.max(st('bestStreak'), streak());
  if (G.W * G.H >= 130) s.big = 1;
  if (G.token) G.news.push(['skip', t('newSkip', { n: G.token })]);
  if (G.coins) G.news.push(['coin', t('newCoins', { n: G.coins })]);
  G.news.push(...G.extra);
  if (G.gift) G.news.push(['bulb', t('gift', { n: G.gift })]);
  if (G.mode === 'path' && isBoss(G.ref)) G.party.push({ chapter: chapterOf(G.ref), plot: S.farm.all ? 0 : bossCount() });
  if (G.mode === 'path') farmPush();
  for (const track of TRACKS) for (const [dia, seen, days] of [[false, 'wonSeen', 'wonDays'], [true, 'cupSeen', 'cupDays']]) {
    const have = cupCount(dia, track), box = cupStore(track);
    if (have > box[seen]) { for (let i = box[seen]; i < have; i++) box[days][i] = today; G.party.push({ cup: have - 1, dia, track }); }
    box[seen] = have;
  }
  for (const tr of openGames()) G.party.push({ open: tr });
  const special = id => /^(hidden|snake|dots)\d$/.test(id), fresh = checkBadges().sort((a, b) => special(b) - special(a)); // medaile napřed
  fresh.slice(0, 2).forEach(id => G.news.push(['medal', t(special(id) ? 'newMedal' : 'newBadge', { b: badgeText(id)[0] })]));
  if (fresh.length > 2) G.news.push(['medal', t('moreBadges', { n: fresh.length - 2 })]);
}

/* ---------- velká oslava ---------- */
function confetti(box) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const W = innerWidth, H = innerHeight;
  for (let i = 0; i < 46; i++) {
    const e = document.createElement('i'), size = 9 + Math.random() * 13, x = Math.random() * W, turn = Math.random() * 720 - 360;
    e.className = 'conf'; e.style.cssText = `width:${size}px;height:${size}px;background:${CH_COLORS[i % CH_COLORS.length]}`; box.append(e);
    e.animate([{ transform: `translate(${x}px,-30px)` }, { transform: `translate(${x + Math.random() * 120 - 60}px,${H + 30}px) rotate(${turn}deg)` }],
      { duration: 1900 + Math.random() * 1900, delay: Math.random() * 900, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' }).onfinish = () => e.remove();
  }
}
function party(list, done) {
  const p = list[0], dlg = $('party');
  if (!p) { done(); return; }
  const c = p.chapter, o = p.open;
  $('partyArt').innerHTML = o ? openArt(o) : c ? `<div class="chbig" style="--amber:${chapterColor(c)}"><b>${c}</b></div>` : Cups.svg(p.cup, p.dia, false, p.track);
  $('partyTitle').textContent = o ? t('openTitle') : c ? t('chapterDone') : t(p.dia ? 'newDia' : 'newCup');
  $('partyName').textContent = o ? t('tracks')[o] : c ? chapterName(c) : cupName(p.cup, p.track);
  $('partyText').textContent = o ? t('openText')[o] : c ? (p.plot ? farmNews(p.plot) : '') + t('chapterNext', { n: c + 1, name: chapterName(c + 1) }) : cupText(p.cup, p.dia, p.track);
  $('partyGo').textContent = t(o ? 'tryIt' : 'goOn'); $('partyShare').textContent = t(o ? 'updLater' : 'share');
  $('partyGo').onclick = () => { if (o) dlg.onclose = () => { dlg.querySelectorAll('.conf').forEach(e => e.remove()); pickTrack(o); }; dlg.close(); }; // novou hru si jde hned vyzkoušet
  $('partyShare').hidden = !!c; $('partyShare').onclick = () => o ? dlg.close() : shareCup(p.cup, p.dia, p.track);
  dlg.onclose = () => { dlg.querySelectorAll('.conf').forEach(e => e.remove()); party(list.slice(1), done); };
  dlg.showModal(); confetti(dlg); buzz([40, 60, 40, 60, 160]);
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .1, .4, .11));
}

/* ---------- síň slávy ---------- */
let roomTab = 'cups', roomEye = null, roomTrack = 'all'; // all = poháry ze všech her dohromady
function room(tab = roomTab, tr = roomTrack) {
  roomTrack = tr; $('roomTracks').hidden = tab !== 'cups';
  $('roomTracks').replaceChildren(...['all', ...TRACKS].map(k => { const b = button(k === tr ? 'on' : '', k === 'all' ? t('allCups') : t('tracks')[k], () => room('cups', k)); b.setAttribute('aria-pressed', k === tr); return b; }));
  roomTab = tab; show('room');
  document.querySelectorAll('#tabs .btn').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-pressed', b.dataset.tab === tab); });
  const box = $('roomBody'); box.className = tab;
  if (tab === 'cups') {
    // na poličce jsou dvě dvojice: klasický pohár a vedle něj tentýž diamantový
    const games = tr === 'all' ? TRACKS : [tr], info = Object.fromEntries(games.map(k => [k, { have: [cupCount(false, k), cupCount(true, k)], next: [doneCount(k) % Cups.each, crownCount(k) % Cups.each] }]));
    const won = games.flatMap(k => Array.from({ length: info[k].have[0] }, (_, i) => [k, i])), have = [0, 1].map(d => games.reduce((s, k) => s + info[k].have[d], 0));
    const day = ([k, i]) => cupStore(k).wonDays[i] || ''; if (tr === 'all') won.sort((a, b) => day(a) < day(b) ? -1 : day(a) > day(b) ? 1 : 0); // podle data, od nejstaršího
    const pairs = [...won]; // za získanými jsou obrysy dalších
    for (let i = 0; pairs.length < Math.max(8, won.length + (tr === 'all' ? 4 : 3)) || pairs.length % 2; i++) pairs.push([games[i % games.length], info[games[i % games.length]].have[0] + Math.floor(i / games.length)]);
    const fill = (shelf, r) => {
      for (const [tr, i] of pairs.slice(r * 2, r * 2 + 2)) for (const d of [0, 1]) {
        const { have, next } = info[tr], got = i < have[d], name = roomTrack === 'all' ? t('tracks')[tr] + ': ' : '', b = document.createElement('button'); b.className = 'slot';
        b.innerHTML = Cups.svg(i, !!d, !got, tr) + (i === have[d] ? `<span>${next[d]}/${Cups.each}</span>` : '');
        b.disabled = !got; b.setAttribute('aria-label', name + (got ? cupName(i, tr) + (d ? ', ' + t('diaWord') : '') : i === have[d] ? t(d ? 'nextDia' : 'nextCup', { n: next[d], m: Cups.each }) : t('emptySlot')));
        b.onclick = () => cupDetail(i, !!d, tr); shelf.append(b);
      }
    };
    // poháry se kreslí, až když je polička blízko výřezu
    const list = Array.from({ length: pairs.length / 2 }, () => div('shelf')); box.replaceChildren(...list); fill(list[0], 0);
    const high = list[0].getBoundingClientRect().height; list.slice(1).forEach(e => { e.style.height = high + 'px'; });
    if (roomEye) roomEye.disconnect();
    roomEye = new IntersectionObserver(seen => seen.forEach(({ isIntersecting, target }) => { if (isIntersecting) { roomEye.unobserve(target); fill(target, list.indexOf(target)); } }), { root: box, rootMargin: '500px' });
    list.slice(1).forEach(e => roomEye.observe(e));
    const p = document.createElement('p'); p.className = 'small'; p.textContent = t('cupRule', { n: Cups.each }); box.prepend(p);
    if (have[0]) p.after(button('', Art.icons.share + `<span>${t('shareAll')}</span>`, () => {
      const all = []; for (const [k, i] of won) { all.push([i, false, false, k]); if (i < info[k].have[1]) all.push([i, true, false, k]); }
      openShare({ cups: all.slice(-20), title: t('allShare') + (tr === 'main' || tr === 'all' ? '' : ': ' + t('tracks')[tr]), name: t('allFor', { n: have[0], d: have[1] }), line: '' });
    }));
  } else if (tab === 'badges') {
    box.replaceChildren(...BADGES.map(([id, icon, goal, val, special, metal]) => {
      const got = S.badges[id], v = got ? goal : Math.min(goal, val()), e = div('badge' + (got ? ' got' : '')), [name, text] = badgeText(id);
      e.innerHTML = `<span class="${special ? 'medal' : 'tile'}">${special ? Cups.medal(special, metal, !got) : Art.icons[icon]}</span><span><b></b><small></small>${got ? '' : `<i class="prog"><i style="width:${v / goal * 100}%"></i></i>`}</span><em></em>`;
      e.querySelector('b').textContent = name; e.querySelector('small').textContent = text; e.querySelector('em').textContent = got ? showDay(got) : v + '/' + goal;
      return e;
    }));
  } else {
    const h = Math.floor(st('time') / 3600), m = Math.floor(st('time') / 60) % 60, days = Object.keys(S.days).length + Object.keys(S.late).length;
    const rows = { sSolved: S.solved, sLevels: doneCount(), sCrowns: crownCount(), sTime: (h ? h + ' h ' : '') + m + ' min', sNoHint: st('nohint'), sHints: st('hints'), sDays: days, sStreak: streak(), sBest: Math.max(st('bestStreak'), streak()), sRun: st('bestCrown'), sWins: st('bestRun'), sFarm: S.farm.sold || 0 };
    box.replaceChildren(...Object.entries(rows).map(([k, v]) => { const e = div('stat'); e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = v; e.lastChild.textContent = t(k); return e; }));
  }
  const newest = tab === 'cups' ? Math.floor((tr === 'all' ? TRACKS : [tr]).reduce((s, k) => s + cupCount(false, k), 0) / 2) : 0; // u velké sbírky rovnou k nejnovějším
  box.scrollTop = newest > 3 ? box.querySelectorAll('.shelf')[newest].offsetTop - box.offsetTop - box.clientHeight / 2 : 0;
}
const shareCup = (i, dia, tr) => openShare({ cups: [[i, dia, false, tr]], title: t(dia ? 'diaShare' : 'cupShare'), name: cupName(i, tr), line: cupText(i, dia, tr) });
function cupDetail(i, dia, tr = 'main') {
  const box = cupStore(tr), day = (dia ? box.cupDays : box.wonDays)[i], both = i < cupCount(true, tr) && i < cupCount(false, tr);
  $('cupArt').innerHTML = Cups.svg(i, dia, false, tr); $('cupTitle').textContent = cupName(i, tr);
  $('cupText').textContent = cupText(i, dia, tr) + (day ? ' ' + t('since', { d: showDay(day) }) : '');
  $('cupShare').onclick = () => shareCup(i, dia, tr);
  $('cupSet').hidden = !both;
  $('cupSet').onclick = () => openShare({ cups: [[i, false, false, tr], [i, true, false, tr]], title: t('setShare'), name: cupName(i, tr), line: t('setFor', { n: (i + 1) * Cups.each }) });
  $('cupDlg').showModal();
}

/* ---------- kalendář dnešních polí ---------- */
const DAILY_FROM = '2026-12-01'; // první den, který jde dohrát
let calAt = null;
function openCal() { const d = new Date(); calAt = [d.getFullYear(), d.getMonth()]; drawCal(); if (!$('cal').open) $('cal').showModal(); }
function drawCal() {
  const [y, m] = calAt, today = dayKey(new Date()), first = new Date(y, m, 1), from = DAILY_FROM < today ? DAILY_FROM : today;
  $('calMonth').textContent = first.toLocaleDateString(lang(), { month: 'long', year: 'numeric' });
  $('calPrev').disabled = dayKey(first) <= from; $('calNext').disabled = dayKey(new Date(y, m + 1, 1)) > today;
  const names = Array.from({ length: 7 }, (_, i) => { const e = document.createElement('small'); e.textContent = new Date(2024, 0, 1 + i).toLocaleDateString(lang(), { weekday: 'short' }).slice(0, 2); return e; });
  const days = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
    const k = dayKey(new Date(y, m, i + 1)), b = document.createElement('button'), done = k in S.days, late = k in S.late;
    b.className = 'day' + (done ? ' done' : late ? ' late' : '') + (k === today ? ' today' : ''); b.textContent = i + 1;
    if (!i) b.style.gridColumnStart = (first.getDay() + 6) % 7 + 1;
    b.disabled = k > today || k < from; b.setAttribute('aria-label', showDay(k) + (done || late ? ', ' + t('dayDone') : ''));
    b.onclick = () => { $('cal').close(); startDaily(k); };
    return b;
  });
  $('calGrid').replaceChildren(...names, ...days);
  $('calGo').textContent = t(today in S.days ? 'dailyAgain' : 'dailyPlay');
  const n = streak(); $('calInfo').textContent = (n ? t('streak', { n }) + '. ' : '') + t('calInfo');
}
const dailyTitle = day => day === dayKey(new Date()) ? t('daily') : t('dayTitle', { d: showDay(day) });

/* ---------- sdílení: obrázek se nakreslí do plátna ---------- */
let shareData = null;
async function shareCard(what) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), W = cv.width = 1080, H = cv.height = 1350, INK = '#333333', color = what.farm ? '#a5d653' : what.cups ? (what.cups.length === 1 && what.cups[0][1] ? '#8ad6f5' : CH_COLORS[0]) : G && (G.mode === 'path' || G.mode === 'replay') ? chapterColor(chapterOf(G.ref)) : CH_COLORS[0];
  await Promise.all(['600 40px Outfit', '800 40px Outfit'].map(f => document.fonts.load(f, 'lány 0ěš').catch(() => {})));
  const text = (s, x, y, size, weight = 600, align = 'left', fill = INK, max = 960) => {
    c.fillStyle = fill; c.textAlign = align;
    do { c.font = `${weight} ${size}px Outfit, sans-serif`; size -= 2; } while (c.measureText(s).width > max && size > 20);
    c.fillText(s, x, y);
  };
  const shape = (x, y, w, h, R, fill, r = 8) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, [r, r, R, r]); c.fill(); };
  shape(0, 0, W, H, 0, color, 0);
  shape(60, 76, 58, 58, 34, INK, 6); c.letterSpacing = '-4px'; text('lány', 134, 134, 104, 800); c.letterSpacing = '0px';
  shape(60, 270, 960, 740, 130, '#ffffff', 14);
  let line;
  if (what.farm) {
    c.save(); c.beginPath(); c.roundRect(60, 270, 960, 740, [14, 14, 130, 14]); c.clip(); c.drawImage(what.farm, 60, 270); c.restore();
    text(what.title, 60, 226, 54, 600); text(what.name, 60, 1140, 96, 800); text(what.line, 60, 1210, 42, 400);
    line = what.title + ', ' + what.name + '. ' + what.line;
  } else if (what.cups) {
    const n = what.cups.length, cols = n < 3 ? n : Math.max(2, Math.ceil(Math.sqrt(n * 1.35))), rows = Math.ceil(n / cols), w = Math.min(880 / cols, 660 / rows * .96, 600), h = w * 124 / 120;
    for (let k = 0; k < n; k++) {
      const img = new Image(), row = Math.floor(k / cols), inRow = Math.min(cols, n - row * cols), q = w * (n > 1 ? .9 : 1);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Cups.svg(...what.cups[k]).replace('<svg ', `<svg width="${Math.round(q)}" height="${Math.round(q * 124 / 120)}" `)); await img.decode();
      c.drawImage(img, 540 - inRow * w / 2 + (k % cols) * w + (w - q) / 2, 640 - rows * h / 2 + row * h + (h - q * 124 / 120) / 2, q, q * 124 / 120);
    }
    text(what.title, 60, 226, 54, 600); text(what.name, 60, 1140, 96, 800); text(what.line, 60, 1210, 42, 400);
    line = what.title.replace(/([^!])$/, '$1:') + ' ' + what.name + (what.line ? '. ' + what.line : '');
  } else {
    const g = what.game, q = Math.min(880 / g.W, 660 / g.H, 130), x0 = 540 - q * g.W / 2, y0 = 640 - q * g.H / 2, gap = q * .035;
    if (g.track !== 'dots') for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) shape(x0 + x * q + gap, y0 + y * q + gap, q - 2 * gap, q - 2 * gap, 5, g.locks && g.locks.includes(y * g.W + x) ? '#3a3a40' : '#ececec', 5);
    if (g.track === 'dots') g.rects.forEach((r, i) => r.p.forEach(k => { c.fillStyle = DOT_COLORS[i]; c.beginPath(); c.arc(x0 + (k % g.W + .5) * q, y0 + (Math.floor(k / g.W) + .5) * q, q * .29, 0, 7); c.fill(); }));
    else for (const r of g.rects) { // jen zadání, řešení se neprozrazuje
      text(String(clueText(r)), x0 + (r.cx + .5) * q, y0 + (r.cy + .5) * q + q * .15, q * .42, 600, 'center');
    }
    const title = what.title, timeTxt = what.timed ? clock(g.sec) : t(g.hints ? 'calmDone' : 'calmClean');
    text(title, 60, 226, 58, 600);
    text(timeTxt, 60, 1160, what.timed ? 136 : 74, 800, 'left', INK, 600);
    for (let i = 0; i < 3; i++) { c.globalAlpha = i < g.stars ? 1 : .2; shape(690 + i * 114, 1062, 98, 98, 58, INK, 10); } c.globalAlpha = 1;
    const n = streak(), sub = g.mode === 'daily' && n > 1 ? t('streak', { n }) : t('challenge'); text(sub, 60, 1230, 44, 400);
    line = `${title}, ${what.timed ? timeTxt + ', ' : ''}${g.stars}/3`;
  }
  text('tomoxdesign', 1020, 1300, 36, 600, 'right');
  return { canvas: cv, text: 'Lány: ' + line };
}
async function openShare(what) {
  if (what.game) what = { ...what, title: $('title').textContent, timed: timed() };
  const { canvas, text } = await shareCard(what), url = canvas.toDataURL('image/png');
  shareData = { url, text, file: null };
  try { shareData.file = new File([await (await new Promise(r => canvas.toBlob(r, 'image/png'))).arrayBuffer()], 'lany.png', { type: 'image/png' }); } catch {}
  $('shareImg').src = url; $('shareImg').alt = text;
  $('shareGo').hidden = !(window.LanyApp || (shareData.file && navigator.canShare && navigator.canShare({ files: [shareData.file] })));
  $('shareDlg').showModal();
}
function saveFile(name, mime, dataUrl) {
  if (window.LanyApp) { LanyApp.save(name, mime, dataUrl.slice(dataUrl.indexOf(',') + 1)); return; }
  const a = document.createElement('a'); a.href = dataUrl; a.download = name; document.body.append(a); a.click(); a.remove();
}

/* ---------- záloha postupu ---------- */
const DAY = /^\d{4}-\d\d-\d\d$/;
function cleanSave(d) { // z cizího souboru se převezmou jen známé a správné hodnoty
  const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const num = (v, lo, hi, def) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : def;
  const map = (o, key, fix) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => key.test(k)).map(([k, v]) => [k, fix(v)]).filter(e => e[1] !== undefined));
  const byAge = (o, fix) => Object.fromEntries(TRACKS.flatMap(k => AGES.map(a => k === 'main' ? a : k + '-' + a)).filter(a => obj(o)[a] !== undefined).map(a => [a, fix(obj(o)[a])]));
  const N = /^[1-9]\d{0,3}$/, day = v => typeof v === 'string' && DAY.test(v) ? v : undefined, sec = v => num(v, 0, 1e7), stat = obj(d.stat);
  const cups = o => ({ cupSeen: num(obj(o).cupSeen, 0, 1e4, 0), cupDays: map(obj(o).cupDays, /^\d{1,4}$/, day), wonSeen: num(obj(o).wonSeen, 0, 1e4, 0), wonDays: map(obj(o).wonDays, /^\d{1,4}$/, day) });
  const levels = byAge(d.levels, v => num(v, 1, MAX_LEVEL + 1, 1)), old = growFrom(levels);
  return {
    coins: num(d.coins, 0, 1e6, 30), items: Object.fromEntries(['moves', 'time', 'skip'].map(k => [k, num(obj(d.items)[k], 0, 999, 1)])), music: (d.music ?? d.sound) !== false, tune: TUNES.includes(d.tune) ? d.tune : TUNES[0],
    lockFrom: Object.fromEntries(AGES.map(a => [a, num(obj(d.lockFrom)[a], 1, MAX_LEVEL + 2, old[a])])), run: num(d.run, 0, 1e5, 0),
    quests: day(obj(d.quests).day) ? { day: d.quests.day, n: Object.fromEntries(Object.keys(QUESTS).map(k => [k, num(obj(d.quests.n)[k], 0, 99, 0)])), all: +!!d.quests.all, ids: Array.isArray(d.quests.ids) && d.quests.ids.length === 3 && d.quests.ids.every(k => Object.hasOwn(QUESTS, k)) ? d.quests.ids : null } : null,
    open: d.open && typeof d.open === 'object' ? Object.fromEntries(Object.keys(OPEN_AT).map(k => [k, +!!d.open[k]])) : null,
    farm: cleanFarm(obj(d.farm), num, obj),
    from: Object.fromEntries(AGES.map(a => [a, num(obj(d.from)[a], 1, MAX_LEVEL + 2, old[a])])),
    track: TRACKS.includes(d.track) ? d.track : 'main', seen: { hidden: +!!obj(d.seen).hidden, snake: +!!obj(d.seen).snake, dots: +!!obj(d.seen).dots }, special: { hidden: cups(obj(d.special).hidden), snake: cups(obj(d.special).snake), dots: cups(obj(d.special).dots) },
    lang: Object.hasOwn(LANGS, d.lang) ? d.lang : null, age: AGES.includes(d.age) ? d.age : null, tut: !!d.tut,
    levels, stars: byAge(d.stars, o => map(o, N, v => num(v, 1, 3))), times: byAge(d.times, o => map(o, N, sec)),
    solved: num(d.solved, 0, 1e6, 0), sound: d.sound !== false, vibro: d.vibro !== false, calm: !!d.calm, theme: ['auto', 'light', 'dark'].includes(d.theme) ? d.theme : 'auto',
    days: map(d.days, DAY, sec), late: map(d.late, DAY, sec), saves: {}, tips: num(d.tips, 0, 999, TIP_START), tipAt: num(d.tipAt, 0, Date.now(), Date.now()),
    stat: { ...Object.fromEntries(['time', 'hints', 'nohint', 'crownRun', 'bestCrown', 'clean', 'bestClean', 'bestStreak', 'fast', 'big', 'bestRun'].map(k => [k, num(stat[k], 0, 1e9, 0)])), dirty: day(stat.dirty) || null, cleanDay: day(stat.cleanDay) || null },
    badges: Object.fromEntries(BADGES.filter(b => day(obj(d.badges)[b[0]])).map(b => [b[0], d.badges[b[0]]])), cupSeen: num(d.cupSeen, 0, 1e4, 0), cupDays: map(d.cupDays, /^\d{1,4}$/, day), wonSeen: num(d.wonSeen, 0, 1e4, 0), wonDays: map(d.wonDays, /^\d{1,4}$/, day)
  };
}
function backup() {
  if (G) persist();
  const bytes = new TextEncoder().encode(JSON.stringify({ game: 'lany', version: VERSION, data: cleanSave(S) }));
  saveFile('lany-postup-' + dayKey(new Date()) + '.json', 'application/json', 'data:application/json;base64,' + btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')));
}
async function readBackup(file) {
  const say = s => { $('backMsg').textContent = s; }; $('backUse').hidden = true;
  try {
    if (file.size > 4e6) throw 0;
    const d = JSON.parse(await file.text()); if (d.game !== 'lany' || !d.data || typeof d.data !== 'object') throw 0;
    const next = cleanSave(d.data), a = next.age || 'adult';
    say(t('backFound', { n: next.levels[a] || 1, c: Object.values(next.stars).reduce((s, o) => s + Object.values(o).filter(v => v === 3).length, 0) }));
    $('backUse').hidden = false;
    $('backUse').onclick = () => { G = null; Object.assign(S, next); save(); location.reload(); };
  } catch { say(t('backBad')); nope(); }
}

/* ---------- vzhled a vibrace ---------- */
const darkSys = matchMedia('(prefers-color-scheme:dark)');
function applyTheme() {
  const dark = S.theme === 'dark' || (S.theme === 'auto' && darkSys.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#1c1b1f' : '#ffffff';
  if (window.LanyApp) LanyApp.theme(dark);
}
function buzz(p) { if (S.vibro && navigator.vibrate) try { navigator.vibrate(p); } catch {} }

function extraTexts() {
  const toggles = { sound: [S.sound, 'sound'], vibro: [S.vibro, 'vibro'], timer: [!S.calm, 'timer'] };
  for (const id in toggles) { const [on, k] = toggles[id], b = $(id); b.textContent = t(k); b.className = 'btn' + (on ? ' on' : ''); b.setAttribute('aria-pressed', on); }
  $('timer').disabled = age() === 'kids'; if (age() === 'kids') $('timer').className = 'btn';
  $('setTune').replaceChildren(...['', ...TUNES].map(k => { // klepnutí skladbu rovnou pustí na ukázku
    const on = k === (S.music ? S.tune : ''), b = button(on ? 'on' : '', t('tunes')[k || 'off'], () => { S.music = !!k; if (k) S.tune = k; save(); extraTexts(); Music.preview(!!k); });
    b.setAttribute('aria-pressed', on); return b;
  }));
  $('setTheme').replaceChildren(...['auto', 'light', 'dark'].map(k => button(k === S.theme ? 'on' : '', t(k), () => { S.theme = k; save(); applyTheme(); extraTexts(); })));
}
function initExtras() {
  if (S.stat.time === undefined) S.stat.time = Object.values(S.times).reduce((s, o) => s + Object.values(o).reduce((a, b) => a + b, 0), 0); // u dřívějších hráčů aspoň součet nejlepších časů
  applyTheme(); darkSys.addEventListener('change', applyTheme); checkBadges();
  $('vibro').onclick = () => { S.vibro = !S.vibro; save(); extraTexts(); buzz(40); };
  $('timer').onclick = () => { S.calm = !S.calm; save(); extraTexts(); if (G && S.calm && !G.won) { G.calm = true; titles(); } }; // zapnutí času platí až od dalšího pole
  $('cupBtn').onclick = () => room('cups'); $('starBtn').onclick = $('crownBtn').onclick = () => room('stats'); $('tipBtn').onclick = openShop; $('roomBack').innerHTML = Art.icons.home; $('roomBack').onclick = () => home();
  document.querySelectorAll('#tabs .btn').forEach(b => { b.onclick = () => room(b.dataset.tab); });
  $('calPrev').onclick = () => { calAt = calAt[1] ? [calAt[0], calAt[1] - 1] : [calAt[0] - 1, 11]; drawCal(); };
  $('calNext').onclick = () => { calAt = calAt[1] < 11 ? [calAt[0], calAt[1] + 1] : [calAt[0] + 1, 0]; drawCal(); };
  $('calGo').onclick = () => { $('cal').close(); startDaily(); };
  $('resShare').onclick = () => { if (G) openShare({ game: G }); };
  $('shareGo').onclick = () => { if (window.LanyApp) LanyApp.share(shareData.url.slice(shareData.url.indexOf(',') + 1), shareData.text); else navigator.share({ files: [shareData.file], text: shareData.text }).catch(() => {}); };
  $('shareSave').onclick = () => saveFile('lany.png', 'image/png', shareData.url);
  $('backSave').onclick = backup; $('backLoad').onclick = () => $('backFile').click();
  $('backFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) readBackup(f); };
  $('settings').addEventListener('close', () => { Music.preview(false); $('backMsg').textContent = ''; $('backUse').hidden = true; });
}
