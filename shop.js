/* Limit tahů a času, prohra, mince, obchod a přeskočení levelu. Načítá se před game.js, propojí se v initShop(). */
'use strict';

/* ---------- limity ---------- */
const SPARE = { kids: [1, 4], teen: [.6, 3], adult: [.35, 3] }; // tahy navíc: [na každé pole, k tomu pevně]
const SPARE_TRACK = { hidden: 1.3, snake: 1.3, dots: 2 };
const TIME_MIN = 120; // sekund, míň času nedostane ani nejmenší pole
const MORE_MOVES = 5, MORE_TIME = 60; // kolik přidá jeden kus z obchodu
function moveLimit(g) {
  const [each, fixed] = SPARE[age()], n = g.rects.length;
  return n + Math.ceil(n * each * (SPARE_TRACK[g.track] || 1)) + fixed + g.moreMoves;
}
const timeLimit = g => Math.max(TIME_MIN, goalOf(g) * 3) + g.moreTime;
const movesLeft = () => Math.max(0, moveLimit(G) - G.used);
function checkLose() {
  if (!G || G.won || G.lost || G.auto || G.mode === 'tut') return;
  const why = movesLeft() <= 0 ? 'moves' : timed() && G.sec >= timeLimit(G) ? 'time' : '';
  if (!why) return;
  G.lost = why; runLost(); drag = null; pid = null; cursor = null; drawSel(); showTime();
  delete S.saves[G.slot]; S.seen.limit = 1; save(); // kdo odejde, začíná level znovu
  [392, 330, 262].forEach((f, i) => tone(f, i * .16, .3, .1)); buzz([60, 60, 120]);
  drawLose(); $('lose').showModal();
}
function drawLose() {
  const k = G.lost, full = G.placed.filter(fine).reduce((s, r) => s + sizeOf(r), 0);
  $('loseTitle').textContent = t(k === 'moves' ? 'lostMoves' : 'lostTime');
  $('loseText').textContent = t('lostText', { n: Math.floor(full / cellCount() * 100) }) + (G.runWas > 1 ? ' ' + t('runEnds', { n: G.runWas }) : '');
  $('loseBar').style.width = full / cellCount() * 100 + '%';
  offer($('loseMore'), k, t(k === 'moves' ? 'addMoves' : 'addTime', { n: k === 'moves' ? MORE_MOVES : MORE_TIME }));
  offer($('loseSkip'), 'skip', t('skipLevel')); $('loseSkip').hidden = G.mode !== 'path';
  $('loseCoins').innerHTML = `${Art.icons.coin}<b>${S.coins}</b>`; $('loseCoins').setAttribute('aria-label', t('coins', { n: S.coins }));
}
function offer(b, item, text) { // tlačítko ukáže zásobu, bez ní cenu
  const have = S.items[item];
  b.innerHTML = `<span></span><em>${have ? '' : Art.icons.coin}<i></i></em>`; b.firstChild.textContent = text;
  b.querySelector('i').textContent = have ? t('have', { n: have }) : PRICES[item];
  b.disabled = !have && S.coins < PRICES[item];
}
function goOn() { // pokračování po prohře
  const k = G.lost; if (!spend(k)) return;
  if (k === 'moves') G.moreMoves += MORE_MOVES; else G.moreTime += MORE_TIME;
  G.lost = ''; runBack(); $('lose').close(); showTime(); persist(); save(); draw(); pop(5); $('board').focus({ preventScroll: true });
}
function skipLevel() {
  if (!G || G.mode !== 'path' || G.won || !spend('skip')) return;
  S.levels[pk()] = G.ref + 1; delete S.saves[G.slot]; save(); G = null; startPath();
}

/* ---------- mince a obchod: nic se nekupuje za peníze ---------- */
const PRICES = { hint: 30, moves: 40, time: 40, skip: 150 };
const COIN_BOSS = 5, COIN_DAILY = 10, COIN_LATE = 5, SKIP_STREAK = 7;
const SHOP = [['hint', 'bulb'], ['moves', 'moves'], ['time', 'clock'], ['skip', 'skip']];
function spend(item) { // vezme kus ze zásoby, jinak ho rovnou zaplatí
  if (S.items[item]) S.items[item]--; else if (S.coins >= PRICES[item]) S.coins -= PRICES[item]; else return false;
  return true;
}
/* Odměna za výhru. before = body, které hráč za level měl; platí se jen zlepšení, aby se nevyplatilo hrát totéž dokola. */
function reward(before, newDay) {
  let coins = 0, token = 0; G.extra = [];
  if (G.mode === 'path' || G.mode === 'replay') {
    coins = Math.max(0, G.stars - before) * (isBoss(G.ref) ? COIN_BOSS : 1);
    if (isBoss(G.ref) && G.stars === 3 && before < 3) token++;
  } else if (G.mode === 'daily') {
    coins = newDay ? G.slot === 'daily' ? COIN_DAILY : COIN_LATE : 0;
    if (newDay && G.slot === 'daily' && streak() % SKIP_STREAK === 0) token++;
  } else if (G.mode === 'free') coins = 1;
  coins += runWin(G.mode === 'path' || newDay) + questWin();
  S.coins += coins; S.items.skip += token; G.coins = coins; G.token = token;
}
function openShop() { drawShop(); $('shop').showModal(); }
function drawShop() {
  refill();
  $('shopCoins').innerHTML = `${Art.icons.coin}<b>${S.coins}</b>`; $('shopCoins').setAttribute('aria-label', t('coins', { n: S.coins }));
  $('shopList').replaceChildren(...SHOP.map(([id, icon]) => {
    const [name, text] = t('shopItems')[id], have = id === 'hint' ? S.tips : S.items[id], e = div('item');
    e.innerHTML = `<span class="tile">${Art.icons[icon]}</span><span><b></b><small></small><small class="have"></small></span>`;
    e.querySelector('b').textContent = name; e.querySelector('small').textContent = text; e.querySelector('.have').textContent = t('have', { n: have });
    const b = button('on', `${Art.icons.coin}<span>${PRICES[id]}</span>`, () => {
      if (S.coins < PRICES[id]) return;
      S.coins -= PRICES[id]; if (id === 'hint') S.tips++; else S.items[id]++;
      save(); pop(6); drawShop(); drawWallet();
    });
    b.disabled = S.coins < PRICES[id]; b.setAttribute('aria-label', name + ', ' + t('coins', { n: PRICES[id] })); e.append(b);
    return e;
  }));
}
function drawWallet() {
  $('shopBtn').innerHTML = `${Art.icons.coin}<b>${S.coins}</b>`; $('shopBtn').setAttribute('aria-label', t('shop') + ', ' + t('coins', { n: S.coins })); showTips();
}

/* ---------- barvy polí ---------- */
// odstíny barvy kapitoly: samotná, světlejší a o kousek tmavší
const FIELD_COLORS = [[100, 'white'], [58, 'white'], [88, 'black'], [40, 'white'], [78, 'white'], [94, 'black'], [48, 'white'], [68, 'white']].map(([n, c]) => `color-mix(in srgb,var(--amber) ${n}%,${c})`);
/* Barva záleží jen na poloze čísel, nic tedy neprozradí. Stejné odstíny jsou co nejdál od sebe. */
function paintClues(g) {
  const used = FIELD_COLORS.map(() => []);
  return g.rects.map((r, i) => {
    let best = 0, far = -1;
    used.forEach((l, k) => {
      const c = (k + i) % used.length, d = Math.min(99, ...used[c].map(([x, y]) => Math.hypot(x - r.cx, y - r.cy)));
      if (d > far) { far = d; best = c; }
    });
    used[best].push([r.cx, r.cy]); return FIELD_COLORS[best];
  });
}
function colorOf(r) { const i = G.rects.findIndex(c => inside(r, c.cx, c.cy)); return i < 0 ? '' : G.colors[i]; }
function setColor(e, c) { if (c) e.style.setProperty('--k', c); else e.style.removeProperty('--k'); }

function initShop() {
  $('shopBtn').onclick = openShop;
  $('lose').addEventListener('cancel', e => { e.preventDefault(); home(); });
  $('loseAgain').onclick = () => start(G.mode, G.spec, G.seed, G.ref);
  $('loseMore').onclick = goOn; $('loseSkip').onclick = skipLevel; $('loseMap').onclick = () => home();
}
