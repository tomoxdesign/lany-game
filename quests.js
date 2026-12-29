/* Denní úkoly a série výher. Načítá se před game.js, propojí se v initQuests(). */
'use strict';
const QUEST_COIN = 15, QUEST_ALL = 25; // mince za úkol a navíc za všechny tři
const QUESTS = { // cíl, ikona a kdy výhra úkol posune
  win5: [5, 'grid', () => true], clean3: [3, 'bulb', () => !G.hints], crowns3: [3, 'crown', () => G.stars === 3], spare2: [2, 'moves', () => movesLeft() >= 5],
  hidden2: [2, 'grid', () => G.track === 'hidden'], snake2: [2, 'grid', () => G.track === 'snake'], dots2: [2, 'grid', () => G.track === 'dots'],
  daily1: [1, 'cal', () => G.mode === 'daily' && G.slot === 'daily'] };
const QUEST_SKILL = ['win5', 'clean3', 'crowns3', 'spare2'], QUEST_PLACE = ['hidden2', 'snake2', 'dots2', 'daily1'];
/* Každý den dva úkoly na dovednost a jeden, který hráče zavede jinam. Všem vyjdou stejné. */
function questsFor(day) {
  const rnd = Engine.rng(Engine.hash('ukoly-' + day)), list = [...QUEST_SKILL], take = l => l.splice((rnd() * l.length) | 0, 1)[0];
  return [take(list), take(list), take(QUEST_PLACE.filter(id => id === 'daily1' || isOpen(id.slice(0, -1))))]; // jen odemčené hry
}
function quests() { // dnešní stav; o půlnoci začnou nové
  const today = dayKey(new Date());
  if (!S.quests || S.quests.day !== today) S.quests = { day: today, n: {}, all: 0 };
  S.quests.ids ||= questsFor(today); // výběr se během dne nemění, ani když se odemkne hra
  return S.quests.ids.map(id => { const [goal, icon] = QUESTS[id], n = Math.min(goal, S.quests.n[id] || 0); return { id, goal, icon, n, done: n >= goal }; });
}
const questName = id => ['hidden2', 'snake2', 'dots2'].includes(id) ? t('questIn', { g: t('tracks')[id.slice(0, -1)] }) : t('quests')[id];
function questWin() { // po výhře; vrátí mince a připíše řádky do výsledku
  let coins = 0;
  for (const q of quests()) if (!q.done && QUESTS[q.id][2]()) {
    S.quests.n[q.id] = q.n + 1;
    if (q.n + 1 >= q.goal) { coins += QUEST_COIN; G.extra.push(['check', t('questDone', { q: questName(q.id) })]); }
  }
  if (!S.quests.all && quests().every(q => q.done)) { S.quests.all = 1; coins += QUEST_ALL; G.extra.push(['check', t('questAll')]); }
  return coins;
}

/* ---------- série výher: počítají se nové levely a dnešní pole, aby nešla nahrát na malých polích ---------- */
const RUN_PRIZE = n => n === 3 ? 5 : n === 5 ? 10 : n >= 10 && n % 10 === 0 ? 20 : 0;
const inRun = () => G && (G.mode === 'path' || (G.mode === 'daily' && G.slot === 'daily'));
function runWin(fresh) {
  if (!inRun() || !fresh) return 0;
  S.run = (S.run || 0) + 1; S.stat.bestRun = Math.max(st('bestRun'), S.run);
  if (S.run > 1) G.extra.push(['flame', t('run', { n: S.run })]);
  return RUN_PRIZE(S.run);
}
function runLost() { if (inRun()) { G.runWas = S.run || 0; S.run = 0; } } // když hráč pokračuje za věc z obchodu, série se vrátí
function runBack() { if (G.runWas) S.run = G.runWas; G.runWas = 0; }
function nextPrize() { let n = (S.run || 0) + 1; while (!RUN_PRIZE(n)) n++; return n; }

/* ---------- okno a lišta na mapě ---------- */
function drawQuestBar() {
  const list = quests(), done = list.filter(q => q.done).length, b = $('questBtn');
  b.innerHTML = `${Art.icons.check}<b></b><i class="ticks">${list.map(q => `<i class="prog"><i style="width:${q.n / q.goal * 100}%"></i></i>`).join('')}</i>${S.run > 1 ? `<span>${Art.icons.flame}${S.run}</span>` : ''}`;
  b.querySelector('b').textContent = t('questTitle');
  b.setAttribute('aria-label', `${t('questTitle')}: ${done}/3` + (S.run > 1 ? ', ' + t('run', { n: S.run }) : ''));
}
function openQuests() {
  const n = nextPrize(), run = S.run || 0;
  $('questList').replaceChildren(...quests().map(q => {
    const e = div('item quest' + (q.done ? ' done' : ''));
    e.innerHTML = `<span class="tile">${Art.icons[q.done ? 'check' : q.icon]}</span><span><b></b><i class="prog"><i style="width:${q.n / q.goal * 100}%"></i></i><small>${q.n}/${q.goal}</small></span><em>${Art.icons.coin}${QUEST_COIN}</em>`;
    e.querySelector('b').textContent = questName(q.id); return e;
  }));
  $('questInfo').textContent = t('questInfo', { n: QUEST_ALL });
  $('runBox').innerHTML = `<span class="tile">${Art.icons.flame}</span><span><b></b><small></small></span><em>${Art.icons.coin}${RUN_PRIZE(n)}</em>`;
  $('runBox').querySelector('b').textContent = t('run', { n: run }); $('runBox').querySelector('small').textContent = t('runNext', { n });
  $('quests').showModal();
}
function initQuests() { $('questBtn').onclick = openQuests; }
