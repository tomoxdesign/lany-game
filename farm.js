/* Postupné odemykání her a farma, která vydělává mince, i když se nehraje. Načítá se před game.js, propojí se v initFarm(). */
'use strict';

/* ---------- odemykání her: podle všech odehraných levelů dohromady ---------- */
const OPEN_AT = { hidden: 25, snake: 50, dots: 75 };
const isOpen = tr => tr === 'main' || !!S.open[tr];
const OPEN_ART = {
  hidden: '<rect x="8" y="8" width="104" height="104" rx="10" fill="var(--soft)"/><path d="M12 12h46v46H22a10 10 0 01-10-10z" fill="#ffae14"/><path d="M62 12h46v96H92a30 30 0 01-30-30z" fill="#ffd98a"/><path d="M12 62h46v46H12z" fill="#ffc650"/><g fill="#333" font-family="Outfit,sans-serif" font-weight="700" font-size="30" text-anchor="middle"><text x="35" y="46">4</text><text x="85" y="72">?</text><text x="35" y="96">?</text></g>',
  snake: '<rect x="8" y="8" width="104" height="104" rx="10" fill="var(--soft)"/><path d="M30 92h36a14 14 0 0014-14v-6a14 14 0 00-14-14H44a14 14 0 01-14-14v-2a14 14 0 0114-14h44" fill="none" stroke="#86c95a" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M101 28h12" stroke="#d2351f" stroke-width="3" stroke-linecap="round"/><circle cx="92" cy="22.500" r="3" fill="#333"/><circle cx="92" cy="33.500" r="3" fill="#333"/>',
  dots: '<rect x="8" y="8" width="104" height="104" rx="10" fill="var(--soft)"/><path d="M28 28h32v32h32" fill="none" stroke="#4b8ff5" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><g fill="#e9573f"><circle cx="92" cy="28" r="10"/></g><g fill="#36b36a"><circle cx="28" cy="60" r="10"/><circle cx="28" cy="92" r="10"/><circle cx="60" cy="92" r="10"/><circle cx="92" cy="92" r="10"/></g>' };
const openArt = tr => `<svg viewBox="0 0 120 120" aria-hidden="true">${OPEN_ART[tr]}</svg>`;
function openGames() { // po výhře: co je nově odemčené
  const n = doneCount(), fresh = Object.keys(OPEN_AT).filter(tr => !S.open[tr] && n >= OPEN_AT[tr]);
  for (const tr of fresh) S.open[tr] = 1;
  return fresh;
}
function showLock(art, title, text, have, need) {
  $('lockArt').innerHTML = art; $('lockTitle').textContent = title; $('lockText').textContent = text;
  $('lockBar').style.width = have / need * 100 + '%'; $('lockCount').textContent = have + '/' + need; $('lockDlg').showModal();
}
const lockedGame = tr => showLock(openArt(tr), t('tracks')[tr], t('openAt', { n: OPEN_AT[tr] }), Math.min(doneCount(), OPEN_AT[tr]), OPEN_AT[tr]);

/* ---------- farma: louka, na kterou si hráč sám rozmisťuje pole, zvířata a stavby ---------- */
const HOUR = 3600e3, WIN_PUSH = 10 * 60e3, CELL = 3, LAND_MAX = 80, FARM_TOP = 9, LAND_BUY = 5, WEED = 3 * HOUR, WEEDS = 8; // nový level posune celou farmu o 10 minut
/* w = políček na stranu, ch = po které dokončené kapitole, step = o kolik zdraží každý další kus (nejvýš na top), h = za kolik hodin dá gain mincí */
const THINGS = { // turn = jde otáčet
  field: { tab: 'grow', w: 2, ch: 1, price: 10, step: 5, top: 60 }, apple: { tab: 'grow', w: 1, ch: 1, price: 50, step: 15, h: 8, gain: 6 }, cherry: { tab: 'grow', w: 1, ch: 2, price: 60, step: 18, h: 5, gain: 5 }, pear: { tab: 'grow', w: 1, ch: 3, price: 80, step: 22, h: 10, gain: 11 }, plum: { tab: 'grow', w: 1, ch: 4, price: 90, step: 25, h: 7, gain: 9 },
  hen: { tab: 'animal', w: 3, ch: 1, price: 40, step: 20, h: 2, gain: 3, turn: 1 }, rabbit: { tab: 'animal', w: 1, ch: 2, price: 70, step: 20, h: 3, gain: 4, turn: 1 }, cow: { tab: 'animal', pen: 1, ch: 2, price: 120, step: 30, h: 4, gain: 8 }, pig: { tab: 'animal', pen: 1, ch: 3, price: 140, step: 35, h: 5, gain: 10 },
  hive: { tab: 'animal', w: 1, ch: 3, price: 160, step: 40, h: 4, gain: 9, turn: 1 }, sheep: { tab: 'animal', pen: 1, ch: 4, price: 200, step: 50, h: 6, gain: 14 }, horse: { tab: 'animal', pen: 1, ch: 5, price: 260, step: 65, h: 8, gain: 21 }, pond: { tab: 'animal', w: 3, ch: 5, price: 350, step: 90, h: 6, gain: 22, turn: 1 },
  plough: { tab: 'mach', w: 1, ch: 1, price: 40, turn: 1 }, trailer: { tab: 'mach', w: 2, ch: 1, price: 80, turn: 1 }, tank: { tab: 'mach', w: 2, ch: 2, price: 90, turn: 1 }, pickup: { tab: 'mach', w: 2, ch: 2, price: 220, turn: 1, on: 'road', v: 1.9 }, tractor: { tab: 'mach', w: 2, ch: 3, price: 300, turn: 1, on: 'road', v: 1.3 }, tractor2: { tab: 'mach', w: 2, ch: 3, price: 300, turn: 1, on: 'road', v: 1.3 }, combine: { tab: 'mach', w: 3, ch: 5, price: 600, turn: 1, on: 'field', v: .8 },
  house: { tab: 'house', w: 2, ch: 1, price: 60, step: 20, turn: 1 }, kennel: { tab: 'house', w: 1, ch: 1, price: 40, turn: 1 }, barn: { tab: 'house', w: 3, ch: 2, price: 400, max: 1, turn: 1 }, well: { tab: 'house', w: 1, ch: 2, price: 60, turn: 1 }, mill: { tab: 'house', w: 2, ch: 3, price: 500, max: 1, turn: 1 }, silo: { tab: 'house', w: 1, ch: 3, price: 120, turn: 1 },
  market: { tab: 'house', w: 2, ch: 4, price: 500, max: 1, turn: 1 }, gazebo: { tab: 'house', w: 2, ch: 4, price: 180, turn: 1 }, greenhouse: { tab: 'house', w: 2, ch: 5, price: 250, turn: 1 }, fountain: { tab: 'house', w: 2, ch: 6, price: 300 },
  path: { tab: 'road', w: 1, ch: 1, price: 2 }, dirt: { tab: 'road', w: 1, ch: 1, price: 2 }, steps: { tab: 'road', w: 1, ch: 1, price: 2 }, gravel: { tab: 'road', w: 1, ch: 1, price: 3 }, pave: { tab: 'road', w: 1, ch: 1, price: 3 }, wood: { tab: 'road', w: 1, ch: 2, price: 3 }, brick: { tab: 'road', w: 1, ch: 2, price: 4 }, cobble: { tab: 'road', w: 1, ch: 3, price: 4 }, tiles: { tab: 'road', w: 1, ch: 4, price: 5 },
  fence: { tab: 'deco', w: 1, ch: 1, price: 3, turn: 1 }, puddle: { tab: 'deco', w: 2, ch: 1, price: 40, turn: 1 }, poppies: { tab: 'deco', w: 1, ch: 1, price: 4 }, tulips: { tab: 'deco', w: 1, ch: 1, price: 4 }, bush: { tab: 'deco', w: 1, ch: 1, price: 5 }, rose: { tab: 'deco', w: 1, ch: 2, price: 8 },
  tree: { tab: 'deco', w: 1, ch: 1, price: 10 }, spruce: { tab: 'deco', w: 1, ch: 1, price: 10 }, birch: { tab: 'deco', w: 1, ch: 2, price: 10 }, pine: { tab: 'deco', w: 1, ch: 3, price: 12 }, sakura: { tab: 'deco', w: 1, ch: 4, price: 25 }, bench: { tab: 'deco', w: 1, ch: 1, price: 15, turn: 1 }, rocks: { tab: 'deco', w: 1, ch: 1, price: 6 }, scarecrow: { tab: 'deco', w: 1, ch: 1, price: 30, turn: 1 }, lamp: { tab: 'deco', w: 1, ch: 2, price: 20 }, hay: { tab: 'deco', w: 1, ch: 2, price: 8, turn: 1 }, lavenders: { tab: 'deco', w: 1, ch: 4, price: 5 } };
const CROPS = { // osivo, výnos, hodiny
  carrot: { ch: 1, cost: 1, gain: 2, h: .5 }, wheat: { ch: 1, cost: 1, gain: 4, h: 2 }, cabbage: { ch: 2, cost: 2, gain: 4, h: 1 }, sunflower: { ch: 2, cost: 2, gain: 7, h: 4 }, poppy: { ch: 3, cost: 2, gain: 6, h: 3 },
  pumpkin: { ch: 3, cost: 3, gain: 11, h: 8 }, corn: { ch: 4, cost: 2, gain: 5, h: 2 }, lavender: { ch: 4, cost: 3, gain: 10, h: 6 }, tomato: { ch: 5, cost: 3, gain: 9, h: 5 }, hops: { ch: 6, cost: 4, gain: 17, h: 12 } };
const PEN_W = [3, 4, 5, 5, 6, 6]; // strana ohrady podle počtu zvířat (i.n)
const HOUSES = [{ w: 2 }, { w: 3, price: 250 }, { w: 3, price: 600 }, { w: 4, price: 1500 }], HOUSE_PLUS = .1; // domek po rozšíření (i.lv); největší dům zvedá výdělek celé farmy
const ROAD = k => THINGS[k].tab === 'road';
const wideOf = i => THINGS[i.k].pen ? PEN_W[(i.n || 1) - 1] : i.k === 'house' ? HOUSES[i.lv || 0].w : THINGS[i.k].w;
const farmOpen = () => S.farm.all ? FARM_TOP : Math.min(FARM_TOP, bossCount()); // kolik kapitol je dokončených
const landSize = () => Math.min(LAND_MAX, 24 + 4 * farmOpen() + 4 * (S.farm.land || 0)); // kapitoly i dokoupené pruhy
const landPrice = () => 50 * ((S.farm.land || 0) + 1) * ((S.farm.land || 0) + 2); // 100, 300, 600, 1000, 1500
const things = () => S.farm.items || [];
const stored = k => Object.entries(S.farm.store || {}).reduce((s, [id, n]) => s + (id.split(':')[0] === k ? n : 0), 0);
const placed = k => things().reduce((s, i) => s + (i.k === k ? i.n || 1 : 0), 0);
const owned = k => placed(k) + stored(k);
const priceOf = k => Math.min(THINGS[k].top || 1e9, THINGS[k].price + (THINGS[k].step || 0) * owned(k));
const refund = i => Math.floor((THINGS[i.k].price + HOUSES.slice(1, 1 + (i.lv || 0)).reduce((s, h) => s + h.price, 0)) / 2);
let plus8 = null; // co zrovna zvedá výdělek; přepočítá se, jen když se farma změní
const plus = () => { const a = things(); if (!plus8 || plus8.a !== a || plus8.n !== a.length) { const lv = a.reduce((m, i) => Math.max(m, i.lv || 0), 0); plus8 = { a, n: a.length, barn: placed('barn') ? .8 : 1, field: (placed('mill') ? 1.2 : 1) * (1 + HOUSE_PLUS * lv), other: (placed('market') ? 1.2 : 1) * (1 + HOUSE_PLUS * lv) }; } return plus8; };
const jobOf = i => i.k === 'field' ? CROPS[i.c] : THINGS[i.k].h ? THINGS[i.k] : null; // co se na políčku právě vyrábí
const spanOf = i => jobOf(i).h * HOUR * plus().barn;
const gainOf = i => Math.round(jobOf(i).gain * (i.n || 1) * (i.k === 'field' ? plus().field : plus().other));
function ripe(i) { // 0 až 1
  if (!jobOf(i)) return 0;
  if (i.at > Date.now()) i.at = Date.now();
  return Math.min(1, (Date.now() - i.at) / spanOf(i));
}
const ready = i => ripe(i) >= 1;
const allGoods = () => things().reduce((s, i) => s + (ready(i) ? gainOf(i) : 0), 0);
const perHour = () => things().reduce((s, i) => s + (jobOf(i) ? gainOf(i) / spanOf(i) * HOUR : 0), 0);
const perHourText = () => t('perHour', { n: perHour().toLocaleString(lang(), { maximumFractionDigits: 1 }) });
function farmPush() { for (const i of things()) if (i.at) i.at -= WIN_PUSH; }
function takeGoods(i) {
  const n = gainOf(i); S.coins += n; S.farm.sold = (S.farm.sold || 0) + n;
  if (i.k === 'field') { delete i.c; delete i.at; } else i.at = Date.now();
  return n;
}
const nameOf = (k, lv) => lv ? t('houses')[lv - 1] : t('things')[k];
function farmNews(n) { // co přinese n-tá dokončená kapitola
  const list = [...Object.keys(CROPS).filter(k => CROPS[k].ch === n), ...Object.keys(THINGS).filter(k => THINGS[k].ch === n && !/deco|road/.test(THINGS[k].tab))].slice(0, 5).map(k => nameOf(k)); if (n <= FARM_TOP) list.push(t('moreLand'));
  return list.length ? t('farmNew', { p: list.map(s => lang() === 'de' ? s : s.toLocaleLowerCase(lang())).join(', ') }) + ' ' : '';
}
function firstFarm() {
  const old = Date.now() - HOUR;
  S.farm.items = [{ k: 'house', x: 2, y: 1 }, { k: 'field', x: 5, y: 5, c: 'carrot', at: old }, { k: 'field', x: 7, y: 5, c: 'carrot', at: old }, { k: 'field', x: 5, y: 7 }, { k: 'field', x: 7, y: 7 },
    ...[2, 3, 4, 5, 6].map(x => ({ k: 'path', x, y: 3 })), { k: 'tree', x: 0, y: 2 }, { k: 'tree', x: 10, y: 1 }, { k: 'bush', x: 1, y: 5 }, { k: 'poppies', x: 5, y: 1 }, { k: 'tulips', x: 5, y: 2 }]; S.farm.weeds = [[9, 9], [3, 10]]; S.farm.weedAt = Date.now();
}
function cleanFarm(f, num, obj) { // farma ze zálohy: propustí jen to, co hra zná
  const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), o = { seen: num(f.seen, 0, FARM_TOP, 0), sold: num(f.sold, 0, 1e9, 0), land: num(f.land, 0, LAND_BUY, 0), weedAt: num(f.weedAt, 0, Date.now(), 0), store: {} };
  o.weeds = (Array.isArray(f.weeds) ? f.weeds : []).filter(Array.isArray).slice(0, WEEDS).map(q => [num(q[0], 0, LAND_MAX - 1, 0), num(q[1], 0, LAND_MAX - 1, 0)]);
  for (const [id, n] of Object.entries(obj(f.store))) { const [k, lv] = id.split(':'); if (own(THINGS, k) && (lv === undefined || k === 'house' && /^[1-3]$/.test(lv)) && num(n, 0, 9999, 0)) o.store[id] = num(n, 0, 9999, 0); }
  if (Array.isArray(f.items)) o.items = f.items.slice(0, LAND_MAX * LAND_MAX).filter(i => own(THINGS, obj(i).k)).map(i => {
    const d = THINGS[i.k], q = { k: i.k, x: num(i.x, 0, LAND_MAX - 1, 0), y: num(i.y, 0, LAND_MAX - 1, 0) }, r = num(i.r, 0, 3, 0), n = num(i.n, 1, PEN_W.length, 1), lv = num(i.lv, 0, HOUSES.length - 1, 0);
    if (r) q.r = r; if (d.pen && n > 1) q.n = n; if (i.k === 'house' && lv) q.lv = lv;
    if (i.k === 'field' ? own(CROPS, i.c) : d.h) { if (i.k === 'field') q.c = i.c; q.at = num(i.at, 0, Date.now(), Date.now()); } return q;
  });
  return o;
}

/* ---------- sklad: co nestojí na louce, čeká tady ---------- */
const storeId = i => i.k + (i.lv ? ':' + i.lv : '');
function toStore(i, n = 1) { const s = S.farm.store ||= {}, id = storeId(i); s[id] = (s[id] || 0) + n; }
function fromStore(id) { const s = S.farm.store || {}; if (!s[id]) return false; if (!--s[id]) delete s[id]; return true; }
const storeCount = () => Object.values(S.farm.store || {}).reduce((a, b) => a + b, 0);
function fixFarm() { // co se překrývá (třeba po změně velikosti), jde do skladu
  const all = things(), keep = []; let n = 0; S.farm.items = keep;
  for (const i of all) if (fits(i, i.x, i.y)) keep.push(i); else { toStore(i, i.n || 1); n++; }
  return n;
}

/* Plevel: každé 3 hodiny vyroste jeden na volném políčku, nejvýš osm. Vytržení dá minci. */
function taken() { const n = landSize(), g = new Uint8Array(n * n); for (const i of things()) { const w = wideOf(i); for (let x = i.x; x < Math.min(n, i.x + w); x++) for (let y = i.y; y < Math.min(n, i.y + w); y++) g[x * n + y] = 1; } return g; }
function growWeeds() {
  const f = S.farm, now = Date.now(); if (!f.items) return false; f.weeds ||= []; if (!f.weedAt || f.weedAt > now) f.weedAt = now;
  let n = Math.floor((now - f.weedAt) / WEED); if (!n) return false; f.weedAt = now - (now - f.weedAt) % WEED;
  const free = [], size = landSize(), g = taken(); for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) if (!g[x * size + y] && !weedAt(x, y)) free.push([x, y]);
  n = Math.min(n, WEEDS - f.weeds.length, free.length); for (let i = 0; i < n; i++) f.weeds.push(free.splice(Math.floor(Math.random() * free.length), 1)[0]);
  if (n > 0) save(); return n > 0;
}
const weedAt = (x, y) => (S.farm.weeds || []).find(q => q[0] === x && q[1] === y);
function pullWeed(q) { S.farm.weeds = S.farm.weeds.filter(o => o !== q); S.coins++; S.farm.sold = (S.farm.sold || 0) + 1; save(); tone(300, 0, .09, .12, 1.8); buzz(12); fly8({ k: 'bush', x: q[0], y: q[1] }, '+1'); say8(t('weedOut')); drawFarm(); }

/* ---------- stav obrazovky ---------- */
const cam = { x: 0, y: 0, z: 1 }, farmCam = cam, farmAct = () => act8;
let act8 = null;      // rozdělaná práce: { t: 'place', k, x, y, r, n, lv, item | from } | { t: 'edit' } | { t: 'sow', c } | { t: 'land' } | { t: 'join', k, item, from } | { t: 'up', item } | { t: 'dig', item }
let panel8 = null;    // otevřená nabídka: 'shop' | 'crops' | 'store'
let shopTab = 'grow', dirty8 = true, cur8 = null, raf8 = 0, last8 = 0, tip8 = '', look8 = null; // look8 = věc, u které dole běží čas
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const covers = (i, x, y) => { const w = wideOf(i); return x >= i.x && y >= i.y && x < i.x + w && y < i.y + w; };
function fits(what, x, y, except) { // what = druh, nebo věc (ohrada a dům mají různé velikosti)
  const w = wideOf(typeof what === 'string' ? { k: what } : what), n = landSize(); if (x < 0 || y < 0 || x + w > n || y + w > n) return false;
  return !things().some(i => { if (i === except) return false; const v = wideOf(i); return x < i.x + v && i.x < x + w && y < i.y + v && i.y < y + w; });
}
const clampTo = (v, w) => Math.max(0, Math.min(landSize() - w, v));
function openFarm() {
  if (!farmOpen()) { const n = Math.min(CH - 1, Object.keys(S.stars[pk()] || {}).length % CH); showLock(Iso.icon('cow'), t('farm'), t('farmLock'), n, CH); return; }
  const first = !S.farm.items; if (first) firstFarm(); Iso.load(() => { wood8.map = null; turn8s++; dirty8 = true; });
  const moved = fixFarm(); S.farm.seen = farmOpen(); growWeeds(); save(); show('farm'); act8 = panel8 = cur8 = look8 = null; tip8 = t(first ? 'farmHello' : moved ? 'movedStore' : 'farmInfo');
  if (first || !cam.x && !cam.y) { const c = Iso.pt(6 * CELL, 5.5 * CELL); cam.x = c[0]; cam.y = c[1]; cam.z = .82; }
  $('farmLand').lastChild.textContent = t('landBuy'); $('farmShare').lastChild.textContent = t('share');
  drawFarm(); if (!raf8) raf8 = requestAnimationFrame(loop8);
}
function loop8(now) {
  if ($('farm').hidden) { raf8 = 0; return; }
  raf8 = requestAnimationFrame(loop8);
  if (now - last8 < 30 || calm.matches && !dirty8) return; // 30 snímků za sekundu stačí a šetří baterii
  const h = Math.min(.1, (now - last8) / 1000); last8 = now; dirty8 = false; if (!calm.matches && !still8()) move8(h); paint8(calm.matches ? 0 : now / 1000);
}

/* ---------- pohyb: zvířata chodí ve své ohradě, stroje jezdí po cestách a polích ---------- */
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], herds = new WeakMap(), drives = new WeakMap(); // směr 0–3 je zároveň otočení obrázku
const quiet8 = a => !a || a.t === 'sow' || a.t === 'dig'; // nestaví se, farma žije dál
const still8 = () => !quiet8(act8); // při stavění všechno stojí na svém místě
let ways8 = null; // políčka, po kterých se dá jet
const rnd = (a, b) => a + Math.random() * (b - a);
function herd(i) { // zvířata jedné ohrady nebo kurníku, souřadnice od rohu ohrady
  const hen = i.k === 'hen', want = hen ? 3 : i.n || 1, w = wideOf(i); let h = herds.get(i); if (!h) herds.set(i, h = []);
  const box = hen ? [.4, 2.25, 2.7, 2.75] : [.8, .8, w - .8, w - .8]; h.length = Math.min(h.length, want);
  while (h.length < want) { const j = h.length, a = { k: hen ? j === 1 ? 'chick2' : 'chick' : i.k, x: 0, y: 0, t: j * 3 % 4, go: false, left: rnd(.5, 3), s: 0 }; for (let q = 0; q < 12; q++) { a.x = q ? rnd(box[0], box[2]) : box[0] + (box[2] - box[0]) * (hen ? j / 2 : (j * .382 + .5) % 1); a.y = q ? rnd(box[1], box[3]) : box[1] + (box[3] - box[1]) * (hen ? .5 : (j * .618 + .5) % 1); if (h.every(o => Math.hypot(o.x - a.x, o.y - a.y) > (hen ? .5 : .9))) break; } h.push(a); }
  for (const a of h) { a.x = Math.max(box[0], Math.min(box[2], a.x)); a.y = Math.max(box[1], Math.min(box[3], a.y)); }
  return [h, box, hen ? .45 : .95];
}
function walk8(i, h) {
  const [all, b, gap] = herd(i), v = gap < .5 ? .45 : i.k === 'horse' ? .75 : .5;
  for (const a of all) {
    a.left -= h; if (a.left < 0) { a.go = !a.go; a.eat = !a.go && Math.random() < .65; a.left = a.go ? rnd(1, 4) : rnd(2, 6); if (a.go) a.t = Math.random() * 4 | 0; }
    if (!a.go) continue;
    const x = a.x + DIR[a.t][0] * v * h, y = a.y + DIR[a.t][1] * v * h;
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3] || all.some(o => o !== a && Math.hypot(o.x - x, o.y - y) < gap && Math.hypot(o.x - x, o.y - y) < Math.hypot(o.x - a.x, o.y - a.y))) { a.t = (a.t + 1 + (Math.random() * 3 | 0)) % 4; continue; }
    a.x = x; a.y = y; a.s += h * v * (gap < .5 ? 14 : 9);
  }
}
const poseOf = a => a.go ? 1 + (a.s | 0) % 6 : a.eat ? a.left > .35 ? 8 : 7 : 0;
const wayKey = (x, y) => x * 100 + y;
function ways() {
  if (ways8) return ways8; ways8 = { road: new Set(), field: new Set() };
  for (const i of things()) if (ROAD(i.k)) ways8.road.add(wayKey(i.x, i.y)); else if (i.k === 'field') for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) ways8.field.add(wayKey(i.x + x, i.y + y));
  return ways8;
}
function drive8(i, h, busy) {
  const d = THINGS[i.k], set = ways()[d.on]; let q = drives.get(i);
  if (q && !(set.has(wayKey(q.x, q.y)) && set.has(wayKey(q.tx, q.ty)))) { drives.delete(i); q = null; }
  if (!q) { // vyjede na nejbližší cestu, nejvýš dvě políčka od svého místa
    let best = null, far = 1e9; for (let x = i.x - 2; x < i.x + d.w + 2; x++) for (let y = i.y - 2; y < i.y + d.w + 2; y++) if (set.has(wayKey(x, y)) && !busy.has(wayKey(x, y)) && DIR.some(([a, b]) => set.has(wayKey(x + a, y + b)))) { const l = Math.hypot(x + .5 - i.x - d.w / 2, y + .5 - i.y - d.w / 2); if (l < far) { far = l; best = [x, y]; } }
    if (!best) return; q = { x: best[0], y: best[1], tx: best[0], ty: best[1], p: 1, t: i.r || 0, s: 0 }; drives.set(i, q);
  }
  busy.add(wayKey(q.x, q.y)); busy.add(wayKey(q.tx, q.ty));
  q.p += d.v * h; if (q.p < 1) { q.s += d.v * h * 7; return; }
  q.x = q.tx; q.y = q.ty; q.p = 1; const free = [0, 1, 2, 3].filter(t => { const k = wayKey(q.x + DIR[t][0], q.y + DIR[t][1]); return set.has(k) && !busy.has(k); }), on = free.filter(t => t !== (q.t + 2) % 4), pick = on.length ? on : free; // zpátky jen na konci cesty
  if (!pick.length) return; q.t = pick.includes(q.t) && Math.random() < .85 ? q.t : pick[Math.random() * pick.length | 0]; q.tx = q.x + DIR[q.t][0]; q.ty = q.y + DIR[q.t][1]; q.p = 0; busy.add(wayKey(q.tx, q.ty));
}
function move8(h) { const cars = things().filter(i => THINGS[i.k].on), busy = new Set(); for (const i of cars) { const q = drives.get(i); if (q) { busy.add(wayKey(q.x, q.y)); busy.add(wayKey(q.tx, q.ty)); } } for (const i of cars) drive8(i, h, busy); for (const i of things()) if (THINGS[i.k].pen || i.k === 'hen') walk8(i, h); }

/* ---------- kreslení ---------- */
function lookOf(i) { // [obrázek, otočení]
  if (i.k === 'field') return [!i.c ? 'f_empty' : ready(i) ? 'f_' + i.c : ripe(i) < .35 ? 'f_sprout' : 'f_young', 0];
  if (i.k === 'house') return ['house' + (i.lv ? i.lv + 1 : ''), i.r || 0];
  if (i.k !== 'fence') return [i.k, i.r || 0];
  const b = DIR.reduce((s, [x, y], n) => s | (fence8.has(wayKey(i.x + x, i.y + y)) ? 1 << n : 0), 0); return ['fence' + (b || (i.r % 2 ? 10 : 5)), 0]; // plot se napojí na sousedy
}
let fence8 = new Set(), grass8 = null;
const mapAt = (x, y) => Iso.pt(x * CELL, y * CELL);
function diamond(c, x, y, w) { const p = [[x, y], [x + w, y], [x + w, y + w], [x, y + w]].map(q => mapAt(...q)); c.moveTo(...p[0]); c.lineTo(...p[1]); c.lineTo(...p[2]); c.lineTo(...p[3]); c.closePath(); }
const hash8 = (x, y) => { let h = Math.imul(x + 50, 374761393) + Math.imul(y + 50, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const wood8 = (x, y) => { const h = hash8(x, y); return h % 100 < 46 ? ['spruce', 'spruce', 'spruce', 'spruce', 'spruce2', 'spruce2', 'pine', 'pine', 'birch', 'bush'][(h >>> 8) % 10] : ''; }; // les kolem pozemku
const EDGE = 11; // kolik políček je les široký
function woods(n, fn, near) { // near: true jen stromy těsně před farmou, false jen ty ostatní
  for (let x = -EDGE; x < n + EDGE; x++) for (let y = -EDGE; y < n + EDGE; y++) if (x < -1 || y < -1 || x > n || y > n) { const k = wood8(x, y); if (k && (near === undefined || front(n, x, y) === near)) { const h = hash8(y, x); fn(k, x + .2 + h % 64 / 100, y + .2 + (h >>> 7) % 64 / 100); } } }
function grass(c) { // dlaždice trávníku, která na sebe navazuje
  if (grass8) return grass8; const N = 1024, g = Object.assign(document.createElement('canvas'), { width: N, height: N }), d = g.getContext('2d'); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const at = (x, y, r, f) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (x + a > -r && x + a < N + r && y + b > -r && y + b < N + r) { d.save(); d.translate(x + a, y + b); f(); d.restore(); } };
  for (let i = 0; i < 44; i++) { const r = 60 + R() * 130, a = d.createRadialGradient(0, 0, 0, 0, 0, r), l = R() < .5 ? '197,234,106' : '95,154,32'; a.addColorStop(0, `rgba(${l},.17)`); a.addColorStop(1, `rgba(${l},0)`); at(R() * N, R() * N, r, () => { d.scale(1, .58); d.fillStyle = a; d.fillRect(-r, -r, 2 * r, 2 * r); }); }
  for (let i = 0; i < 620; i++) { const h = 6 + R() * 4; d.strokeStyle = R() < .5 ? '#6fa52899' : '#c8ec7899'; d.lineWidth = 2; at(R() * N, R() * N, 12, () => { d.beginPath(); for (const x of [-4, 0, 4]) { d.moveTo(x * .5, 0); d.lineTo(x, -h); } d.stroke(); }); }
  grass8 = c.createPattern(g, 'repeat'); grass8.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0])); return grass8;
}
const TIP8 = new Path2D('M-5 9l5 8 5-8z'), COIN8 = new Path2D('M-3.3-3.3h6.6v3a3.6 3.6 0 01-3.6 3.6h-3z'), SEED8 = new Path2D('M0 7V0M0 1C-1-4-5-5-7-5c0 4 3 6 7 6zM0-1c1-4 4-6 7-6 0 4-3 6-7 6z');
function bubble8(c, x, y, k) {
  const dot = (r, f) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = f; c.fill(); };
  c.save(); c.translate(x, y); const s = 1 / Math.max(.6, Math.min(1.2, cam.z)); c.scale(s, s); c.fillStyle = '#fff'; c.fill(TIP8); dot(12.5, '#fff');
  if (k === 'coin') { dot(9.5, '#e09000'); dot(7.4, '#ffc53d'); c.fillStyle = '#a86200'; c.fill(COIN8); } else { c.fillStyle = c.strokeStyle = '#5fae2a'; c.lineWidth = 1.8; c.lineCap = 'round'; c.stroke(SEED8); c.fill(SEED8); } c.restore();
}
const SMOKE = [[-1.05, .75, 5.6], [1.5, -1.45, 5.8], [.45, -1.4, 8], [-1.8, -1.9, 8.4]]; // komíny domů
const spin3 = ([x, y, z], r) => { for (let q = 0; q < r; q++) [x, y] = [-y, x]; return Iso.pt(x, y, z); };
const shortWait = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : ''); };
function parts8(i, now, still, add) { // z čeho se věc skládá: add(hloubka, obrázek, x, y, otočení, snímek, zdvih)
  const w = wideOf(i), d = THINGS[i.k], mx = i.x + w / 2, my = i.y + w / 2, seed = i.x * 1.7 + i.y * 2.3;
  if (d.pen) {
    const at = v => .1 + v * (w - .2) / w; for (let a = 0; a <= w; a++) for (let b = 0; b <= w; b++) if (!a || !b || a === w || b === w) { const m = (a < w && (!b || b === w) ? 1 : 0) | (b < w && (!a || a === w) ? 2 : 0) | (a && (!b || b === w) ? 4 : 0) | (b && (!a || a === w) ? 8 : 0); add(i.x + a + i.y + b, 'fence' + m, i.x + at(a), i.y + at(b)); }
    for (const a of herd(i)[0]) add(i.x + a.x + i.y + a.y, a.k, i.x + a.x, i.y + a.y, a.t, still ? 0 : poseOf(a)); return;
  }
  if (i.k === 'hen') { add(i.x + i.y + 2, 'hen', i.x + 1, i.y + 1, i.r); for (const a of herd(i)[0]) add(i.x + a.x + i.y + a.y, a.k, i.x + a.x, i.y + a.y, a.t, still ? 0 : poseOf(a)); return; }
  if (d.on && !still) { const q = drives.get(i); if (q) { const p = Math.min(1, q.p), x = q.x + (q.tx - q.x) * p + .5, y = q.y + (q.ty - q.y) * p + .5; add(x + y + .3, i.k, x, y, q.t, 1 + (q.s | 0) % 3); return; } }
  const [k, r] = lookOf(i); add(mx + my, k, mx, my, r);
  if (i.k === 'pond') for (let q = 0; q < 3; q++) { const a = now * .22 + q * 2.1 + seed, l = .5 + .1 * q, dx = -Math.sin(a), dy = Math.cos(a); add(mx + my + .1, 'duck', mx + Math.cos(a) * l, my + Math.sin(a) * l, Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3); }
  if (i.k === 'hive') for (let q = 0; q < 2; q++) { const a = now * 1.3 + q * 3 + seed, l = .55 + .25 * Math.sin(a * 2.3), dx = -Math.sin(a), dy = Math.cos(a); add(mx + my + .5, 'bee', mx + Math.cos(a) * l, my + Math.sin(a) * l, Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3, 0, 14 + 4 * Math.sin(a * 3)); }
}
const FLAT8 = /^(f_empty|f_sprout|f_young|pond|puddle)$/;
const back8 = {}; let turn8s = 0; // turn8s = kolikátá podoba farmy
const front = (n, x, y) => x > n && x < n + 5 && y > -4 || y > n && y < n + 5 && x > -4;
function ground8(c, n, sharp, [x, y, w, h], seen, still, held) {
  c.fillStyle = '#8cbf3a'; c.fillRect(x, y, w, h); c.beginPath(); diamond(c, 0, 0, n); c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#7fb332'; c.stroke(); c.fillStyle = '#a6d64c'; c.fill(); c.fillStyle = grass(c); c.fillRect(x, y, w, h);
  for (const i of things()) if (i !== held) { const v = wideOf(i), p = mapAt(i.x + v / 2, i.y + v / 2); if (!seen(p[0], p[1], 30 + v * 26)) continue; if (ROAD(i.k)) Iso.put(c, i.k, p[0], p[1]); else if (THINGS[i.k].pen) { c.beginPath(); diamond(c, i.x + .1, i.y + .1, v - .2); c.fillStyle = '#c9cf6a66'; c.fill(); } }
  if (still) { c.beginPath(); for (let i = 0; i <= n; i++) { c.moveTo(...mapAt(i, 0)); c.lineTo(...mapAt(i, n)); c.moveTo(...mapAt(0, i)); c.lineTo(...mapAt(n, i)); } c.lineWidth = .8; c.strokeStyle = '#ffffff66'; c.stroke(); }
  if (sharp > .5) { const l = []; woods(n, (k, x, y) => { const p = mapAt(x, y); if (seen(p[0], p[1], 120)) l.push([x + y, k, p]); }, false); l.sort((a, b) => a[0] - b[0]); for (const [, k, p] of l) Iso.put(c, k, p[0], p[1]); return; }
  const m = wood8.map ||= {}; // z dálky stačí předkreslený les
  if (m.n !== n) { const q = .4, X = (n + 2 * EDGE) * 26 + 60, w = Object.assign(document.createElement('canvas'), { width: 2 * X * q, height: ((n + 2 * EDGE) * 30 + 160) * q }), g = w.getContext('2d'), l = []; g.scale(q, q); g.translate(X, EDGE * 30 + 100); woods(n, (k, x, y) => l.push([x + y, k, x, y])); l.sort((a, b) => a[0] - b[0]); for (const [, k, x, y] of l) Iso.put(g, k, ...mapAt(x, y)); Object.assign(m, { n, w, X, q }); }
  c.drawImage(m.w, -m.X, -EDGE * 30 - 100, m.w.width / m.q, m.w.height / m.q);
}
function paint8(now, view) { // view = obrázek ke sdílení místo mapy na obrazovce
  const cv = view ? view.cv : $('farmMap'), r = view ? 1 : Math.min(2.5, devicePixelRatio || 1), W = view ? cv.width : cv.clientWidth, H = view ? cv.height : cv.clientHeight, cam = view || farmCam, act8 = view ? null : farmAct(), still = !quiet8(act8); if (!W) return;
  if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
  const n = landSize(), z = cam.z, dark = document.documentElement.dataset.theme === 'dark', held = act8?.t === 'place' ? act8.item : null;
  const seen = (x, y, m) => Math.abs(x - cam.x) < W / 2 / z + m && Math.abs(y - cam.y) < H / 2 / z + m, aim = c => { c.setTransform(r, 0, 0, r, 0, 0); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cam.x, -cam.y); };
  const back = view ? {} : back8, key = [cam.x, cam.y, z, cv.width, cv.height, n, still, turn8s].join(); // tráva, les a cesty se překreslí, jen když se něco změní
  if (back.key !== key) { back.cv ||= document.createElement('canvas'); if (back.cv.width !== cv.width || back.cv.height !== cv.height) { back.cv.width = cv.width; back.cv.height = cv.height; } const b = back.cv.getContext('2d'); aim(b); ground8(b, n, z * r, [cam.x - W / 2 / z, cam.y - H / 2 / z, W / z, H / z], seen, still, held); back.key = key; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back.cv, 0, 0); aim(c);
  fence8 = new Set(things().filter(i => i.k === 'fence' && i !== act8?.item).map(i => wayKey(i.x, i.y)));
  const list = [], flat = [], bubbles = [], times = [], lights = [];
  const add = (d, k, x, y, t = 0, f = 0, up = 0, ghost = false) => { const p = mapAt(x, y); if (seen(p[0], p[1], 150)) (FLAT8.test(k) && !ghost ? flat : list).push([d, k, p[0], p[1] - up, t, f, ghost]); };
  if (z * r > .5) woods(n, (k, x, y) => add(x + y, k, x, y), true); // stromy před farmou, ať ji můžou zakrýt
  for (const [x, y] of S.farm.weeds || []) add(x + y + 1, 'weed', x + .5, y + .5);
  for (const i of things()) {
    if (i === held) continue; const w = wideOf(i), x = i.x + w / 2, y = i.y + w / 2, p = mapAt(x, y), near = seen(p[0], p[1], 90 + w * 30); if (!near && !THINGS[i.k].on) continue;
    if (ROAD(i.k)) continue;
    parts8(i, now, still, add); if (!near) continue;
    if (i.k === 'lamp' || i.k === 'house') lights.push(i.k === 'lamp' ? [p[0], p[1] - 34, 62] : [p[0], p[1] - 10, 36 + w * 16]);
    if (!jobOf(i) && i.k !== 'field') continue;
    const up = i.k === 'field' ? 16 : i.k === 'pond' ? 14 : THINGS[i.k].pen ? 40 : i.k === 'hen' ? 62 : 8 - Iso.top(i.k, i.r), foot = i.k === 'field' ? 16 : w * 15 - 2;
    if (ready(i)) bubbles.push([p[0], p[1] - up + (now ? Math.sin(now * 3 + i.x * 1.7 + i.y * 2.3) * 2 : 0), 'coin']); else if (!i.c && i.k === 'field') bubbles.push([p[0], p[1] - 14, 'seed']); else times.push([p[0], p[1] + foot, i]);
  }
  if (act8?.t === 'place') {
    const w = wideOf(act8), ok = fits(act8, act8.x, act8.y, held); c.beginPath(); diamond(c, act8.x, act8.y, w); c.fillStyle = ok ? '#ffffff99' : '#e8412caa'; c.fill(); c.lineWidth = 2; c.strokeStyle = ok ? '#fff' : '#a3200f'; c.stroke();
    const g = held ? { ...held, x: act8.x, y: act8.y, r: act8.r, n: act8.n } : act8; if (held) herds.set(g, herds.get(held) || []); parts8(g, now, true, (d, ...a) => add(d + .2, a[0], a[1], a[2], a[3], a[4], a[5], true));
  }
  const pick = /^(join|up|dig)$/.test(act8?.t) ? act8.item : null; if (act8?.t === 'join') for (const i of roomy(act8.k)) { c.beginPath(); diamond(c, i.x, i.y, wideOf(i)); c.fillStyle = i === pick ? '#ffffffb0' : '#ffffff50'; c.fill(); c.lineWidth = i === pick ? 5 : 2; c.strokeStyle = '#fff'; c.stroke(); } else if (pick) { c.beginPath(); diamond(c, pick.x, pick.y, wideOf(pick)); c.fillStyle = '#ffffff99'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
  flat.sort((a, b) => a[0] - b[0]); for (const [, k, x, y, t, f] of flat) Iso.put(c, k, x, y, t, f);
  const blades = (x, y, t) => { const p = spin3([1.85, 0, 4.45], t); c.save(); c.translate(x + p[0], y + p[1]); c.transform(.866, t % 2 ? .5 : -.5, 0, 1, 0, 0); c.rotate(now * .7 + .4); Iso.put(c, 'blades', 0, 0); c.restore(); };
  list.sort((a, b) => a[0] - b[0]);
  for (const [, k, x, y, t, f, ghost] of list) {
    if (ghost) c.globalAlpha = .85; if (k === 'mill' && t > 1) blades(x, y, t);
    Iso.put(c, k, x, y, t, f);
    if (k === 'mill' && t < 2) blades(x, y, t);
    if (k.startsWith('house')) for (let q = 0; q < 3; q++) { const a = (now * .3 + q / 3 + Math.abs(x) * .013) % 1, p = spin3(SMOKE[(k[5] || 1) - 1], t); c.globalAlpha = (1 - a) * .6; c.fillStyle = '#fff'; c.beginPath(); c.arc(x + p[0] + a * 11, y + p[1] - a * 26, 2.5 + a * 5, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  if (dark) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0d153866'; c.fillRect(0, 0, cv.width, cv.height); c.restore(); c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y, q] of lights) { const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, '#ffc85a88'); g.addColorStop(1, '#ffc85a00'); c.fillStyle = g; c.fillRect(x - q, y - q, 2 * q, 2 * q); } c.restore(); } // v tmavém vzhledu je na farmě večer
  if (view) return;
  if (act8?.t === 'land') { c.beginPath(); diamond(c, 0, 0, n + 4); c.fillStyle = '#ffffff40'; c.fill(); c.lineWidth = 4 / z; c.strokeStyle = '#fff'; c.setLineDash([14 / z, 10 / z]); c.stroke(); c.setLineDash([]); }
  if (quiet8(act8)) {
    if (z >= .45) for (const [x, y, i] of times) { // nad polem zbývající čas a proužek, u ostatních jen proužek
      const k = 1 / Math.max(.75, z), field = i.k === 'field' && z >= .55, bw = field ? 56 : 30, bh = field ? 21 : 7, p = ripe(i);
      c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#ffffffeb'; c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, 4); c.fill();
      if (field) { c.fillStyle = '#333'; c.font = '600 12px Outfit, sans-serif'; c.textAlign = 'center'; c.fillText(shortWait((1 - p) * spanOf(i)), 0, 2.5, bw - 6); }
      const by = field ? 5.5 : -1.5; c.fillStyle = '#d9d9d9'; c.fillRect(-bw / 2 + 4, by, bw - 8, 3); c.fillStyle = '#5fae2a'; c.fillRect(-bw / 2 + 4, by, (bw - 8) * p, 3); c.restore();
    }
    if (z >= .3) for (const [x, y, k] of bubbles) bubble8(c, x, y, k);
  }
  if (cur8 && act8?.t !== 'place' && document.activeElement === cv) { c.beginPath(); diamond(c, cur8[0], cur8[1], 1); c.lineWidth = 2.5; c.strokeStyle = '#333'; c.stroke(); }
}

/* ---------- ovládání mapy ---------- */
function mapPoint(e) { const b = $('farmMap').getBoundingClientRect(); return [(e.clientX - b.left - b.width / 2) / cam.z + cam.x, (e.clientY - b.top - b.height / 2) / cam.z + cam.y]; }
const cellOf = ([x, y]) => { const u = x / 8.66, v = y / 5; return [Math.floor((u + v) / 2 / CELL), Math.floor((v - u) / 2 / CELL)]; };
const farZoom = () => { const cv = $('farmMap'), n = landSize() + 2; return Math.min(.4, Math.max(cv.clientWidth / (n * 52), cv.clientHeight / (n * 30)) || .4); }; // z dálky je vidět celá louka
function clampCam() { const n = landSize() * CELL; cam.z = Math.max(farZoom(), Math.min(2.5, cam.z)); cam.x = Math.max(-n * 8.66, Math.min(n * 8.66, cam.x)); cam.y = Math.max(0, Math.min(n * 10, cam.y)); dirty8 = true; }
function zoomAt(k, e) { const a = e && mapPoint(e); cam.z = Math.max(farZoom(), Math.min(2.5, cam.z * k)); if (a) { const b = mapPoint(e); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; } clampCam(); }
function thingAt(p) { // nejdřív podle kresby odpředu dozadu, aby šlo klepnout i na střechu; pole a cesty podle políčka
  const [cx, cy] = cellOf(p), list = things().filter(i => !ROAD(i.k)).sort((a, b) => b.x + b.y + wideOf(b) - a.x - a.y - wideOf(a));
  for (const i of list) {
    if (covers(i, cx, cy)) return i; if (i.k === 'field' || THINGS[i.k].pen) continue;
    const w = i.k === 'hen' ? 2 : wideOf(i), [x, y] = mapAt(i.x + w / 2, i.y + w / 2); if (Math.abs(p[0] - x) < 130 && Math.abs(p[1] - y) < 130 && Iso.solid(...lookOf(i), 0, p[0] - x, p[1] - y)) return i;
  }
  return things().find(i => covers(i, cx, cy));
}
function initMap() {
  const cv = $('farmMap'), on = new Map(); let from = null, moved = false, ghost = null, gap = 0;
  cv.onpointerdown = e => {
    try { cv.setPointerCapture(e.pointerId); } catch {} on.set(e.pointerId, e); cur8 = null;
    if (on.size === 1) { from = e; moved = false; ghost = null; if (act8?.t === 'place') { const [x, y] = cellOf(mapPoint(e)), w = wideOf(act8); if (x >= act8.x - 1 && y >= act8.y - 1 && x <= act8.x + w && y <= act8.y + w) ghost = [x - act8.x, y - act8.y]; } }
    else { moved = true; ghost = null; gap = 0; }
  };
  cv.onpointermove = e => {
    const old = on.get(e.pointerId); if (!old) return;
    if (on.size === 1) {
      if (!moved && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) < 8) return; moved = true;
      if (ghost) { const [x, y] = cellOf(mapPoint(e)), w = wideOf(act8); act8.x = clampTo(x - ghost[0], w); act8.y = clampTo(y - ghost[1], w); dirty8 = true; drawBar8(); }
      else { cam.x -= (e.clientX - old.clientX) / cam.z; cam.y -= (e.clientY - old.clientY) / cam.z; clampCam(); }
      on.set(e.pointerId, e); return;
    }
    const mid = () => { const [a, b] = [...on.values()]; return { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; }, a = mid(); on.set(e.pointerId, e); const b = mid();
    cam.x -= (b.clientX - a.clientX) / cam.z; cam.y -= (b.clientY - a.clientY) / cam.z; zoomAt(b.d / Math.max(1, a.d), b);
  };
  cv.onpointerup = e => { if (!on.delete(e.pointerId)) return; if (!on.size && !moved) { const p = mapPoint(e); tapMap(cellOf(p), thingAt(p)); } };
  cv.onpointercancel = e => on.delete(e.pointerId);
  cv.onwheel = e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * .0015), e); };
  cv.onkeydown = e => {
    const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (d) {
      e.preventDefault(); let p;
      if (act8?.t === 'place') { const w = wideOf(act8); act8.x = clampTo(act8.x + d[0], w); act8.y = clampTo(act8.y + d[1], w); p = [act8.x, act8.y]; drawBar8(); }
      else { cur8 = cur8 ? [clampTo(cur8[0] + d[0], 1), clampTo(cur8[1] + d[1], 1)] : cellOf([cam.x, cam.y]).map(v => clampTo(v, 1)); p = cur8; const i = things().find(o => covers(o, ...p)); if (i) say8(tellOf(i), jobOf(i) ? i : null); }
      const q = mapAt(...p); if (Math.abs(q[0] - cam.x) > cv.clientWidth / 3 / cam.z || Math.abs(q[1] - cam.y) > cv.clientHeight / 3 / cam.z) { cam.x = q[0]; cam.y = q[1]; } dirty8 = true;
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (act8?.t === 'place') putDown(); else if (cur8) tapMap(cur8, things().find(o => covers(o, ...cur8))); }
    else if (e.key === '+' || e.key === '-') zoomAt(e.key === '+' ? 1.25 : .8);
    else if (e.key === 'r' || e.key === 'R') turn8(); else if (e.key === 'Escape') farmBack8();
  };
}
const waitText = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min'; };
const titleOf = i => nameOf(i.c || i.k, i.lv) + (i.n > 1 ? ' × ' + i.n : '');
const waitLine = i => t('readyIn', { p: titleOf(i), t: waitText((1 - ripe(i)) * spanOf(i)) }) + ' (' + new Date(i.at + spanOf(i)).toLocaleTimeString(lang(), { hour: 'numeric', minute: '2-digit' }) + ')';
const aboutOf = i => titleOf(i) + (t('bonus')[i.k] ? '. ' + t('bonus')[i.k] : '');
const tellOf = i => jobOf(i) ? ready(i) ? `${titleOf(i)}: +${gainOf(i)}` : waitLine(i) : i.k === 'field' ? t('fieldTip') : aboutOf(i);
function tapMap([x, y], i) {
  dirty8 = true;
  if (act8?.t === 'place') {
    if (act8.item && i && i !== act8.item) { if (fits(act8, act8.x, act8.y, act8.item)) { putDown(); pickUp(i); } return; }
    const w = wideOf(act8); act8.x = clampTo(x - (w >> 1), w); act8.y = clampTo(y - (w >> 1), w); tone(520, 0, .05, .06); drawBar8(); return;
  }
  if (act8?.t === 'edit') { if (i) pickUp(i); return; }
  if (act8?.t === 'land') return;
  if (act8?.t === 'join') { if (i && roomy(act8.k).includes(i)) { act8.item = i; pop(3); drawFarm(); } return; }
  if (act8?.t === 'up' || act8?.t === 'dig') { if (i === act8.item) return; act8 = null; drawFarm(); }
  const weed = weedAt(x, y); if (weed && !(i && ready(i))) { pullWeed(weed); return; }
  if (i && ready(i)) { gather([i]); return; }
  if (i?.k === 'field' && !i.c) { if (act8?.t === 'sow') sow([i]); else { act8 = { t: 'sow', c: null, first: i }; panel8 = 'crops'; say8(t('sowPick')); drawFarm(); } return; }
  if (panel8) { panel8 = null; if (act8?.t === 'sow' && !act8.c) act8 = null; drawFarm(); }
  if (i?.k === 'house' && !act8) { askHouse(i); return; }
  if (i?.c && !act8) { act8 = { t: 'dig', item: i }; tone(420, 0, .07, .06); say8(tellOf(i), i); drawFarm(); return; }
  say8(i ? tellOf(i) : t('farmInfo'), i && jobOf(i) ? i : null); if (i) tone(420, 0, .07, .06);
}
function gather(list) {
  let shown = 0; for (const i of list) { const n = takeGoods(i); if (shown++ < 10) fly8(i, '+' + n); }
  save(); if (list.length > 1) [660, 880, 1175].forEach((f, k) => tone(f, k * .07, .2, .1)); else { pop(5); tone(1047, .06, .18, .08); } buzz(18); drawFarm();
}
function sow(list) {
  const c = act8.c, cost = CROPS[c].cost; let n = 0;
  for (const i of list) if (S.coins >= cost) { S.coins -= cost; i.c = c; i.at = Date.now(); n++; }
  if (!n) { say8(t('poor')); tone(240, 0, .12, .08); return; }
  save(); pop(3); buzz(12); if (!things().some(i => i.k === 'field' && !i.c)) act8 = null;
  const i = list.find(o => o.c === c); say8(tellOf(i), i); drawFarm();
}
function digUp() { // zruší rozdělanou úrodu, vrátí osivo a hned nabídne, co zasít místo ní
  const i = act8.item; if (ready(i)) { act8 = null; gather([i]); return; }
  const n = CROPS[i.c].cost; S.coins += n; delete i.c; delete i.at; save(); tone(300, 0, .09, .12, 1.8); buzz(12); fly8(i, '+' + n);
  act8 = { t: 'sow', c: null, first: i }; panel8 = 'crops'; say8(t('sowPick')); drawFarm();
}
function pickUp(i) { act8 = { t: 'place', k: i.k, x: i.x, y: i.y, r: i.r || 0, n: i.n, lv: i.lv, item: i }; pop(2); say8(titleOf(i)); drawFarm(); }
function startPlace(k, from) { // nová věc se objeví na volném místě co nejblíž středu obrazovky; from = klíč ve skladu
  const a = { t: 'place', k, r: 0, from }; if (from?.includes(':')) a.lv = +from.split(':')[1];
  const w = wideOf(a), n = landSize(), m = cellOf([cam.x, cam.y]).map(v => clampTo(v - (w >> 1), w)), g = taken(); let best = null, far = 1e9;
  const free = (x, y) => { for (let q = 0; q < w; q++) for (let v = 0; v < w; v++) if (g[(x + q) * n + y + v]) return false; return true; };
  for (let x = 0; x <= n - w; x++) for (let y = 0; y <= n - w; y++) { const d = Math.hypot(x - m[0], y - m[1]); if (d < far && free(x, y)) { far = d; best = [x, y]; } }
  if (!best) { say8(t('noRoom')); return; }
  act8 = Object.assign(a, { x: best[0], y: best[1] }); panel8 = null; say8(t('placeTip')); drawFarm();
}
function turn8() { if (act8?.t !== 'place' || !THINGS[act8.k].turn) return; act8.r = ((act8.r || 0) + 1) % 4; tone(560, 0, .06, .08); buzz(8); dirty8 = true; }
const canMore = (k, from) => from ? !!S.farm.store?.[from] : owned(k) < (THINGS[k].max || 1e9) && S.coins >= priceOf(k); // jde přidat další kus?
function payFor(k, from) { // zaplatí nový kus, nebo ho vezme ze skladu; vrací cenu, při neúspěchu -1
  if (from) return fromStore(from) ? 0 : -1;
  const cost = priceOf(k); if (S.coins < cost) { say8(t('poor')); return -1; } S.coins -= cost; return cost;
}
function putDown() {
  const a = act8; if (!fits(a, a.x, a.y, a.item)) { say8(t('noFit')); tone(240, 0, .12, .08); return; }
  if (a.item) { a.item.x = a.x; a.item.y = a.y; if (a.r) a.item.r = a.r; else delete a.item.r; mow8(a); drives.delete(a.item); act8 = { t: 'edit' }; save(); pop(4); buzz(12); say8(t('editTip')); drawFarm(); return; }
  const cost = payFor(a.k, a.from), w = wideOf(a); if (cost < 0) return;
  const i = { k: a.k, x: a.x, y: a.y }; if (a.r) i.r = a.r; if (a.lv) i.lv = a.lv; mow8(a); if (THINGS[a.k].h) i.at = Date.now(); S.farm.items.push(i); save(); pop(6); buzz(20); if (cost) fly8(i, '-' + cost);
  const next = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => [a.x + x * w, a.y + y * w]), go = a.last ? next.sort((p, q) => Math.hypot(p[0] - 2 * a.x + a.last[0], p[1] - 2 * a.y + a.last[1]) - Math.hypot(q[0] - 2 * a.x + a.last[0], q[1] - 2 * a.y + a.last[1])) : next, spot = go.find(p => fits(a, ...p)); // další kus pokračuje stejným směrem
  if (!THINGS[a.k].pen && spot && canMore(a.k, a.from)) act8 = { ...a, x: spot[0], y: spot[1], last: [a.x, a.y] };
  else { act8 = null; say8(a.k === 'field' ? t('fieldTip') : aboutOf(i)); }
  drawFarm();
}

/* ---------- ohrady a dům: rostou na místě ---------- */
const roomy = k => things().filter(i => i.k === k && (i.n || 1) < PEN_W.length); // ohrady, kam se ještě někdo vejde
function growTo(i, change) { // zvětší věc tam, kde je kolem ní volno
  const next = { ...i, ...change }, d = wideOf(next) - wideOf(i), spot = [[0, 0], [d, 0], [0, d], [d, d]].map(([x, y]) => [i.x - x, i.y - y]).find(p => fits(next, ...p, i)); if (!spot) return false;
  const h = herds.get(i); if (h) for (const a of h) { a.x += i.x - spot[0]; a.y += i.y - spot[1]; }
  Object.assign(i, change); i.x = spot[0]; i.y = spot[1]; plus8 = null; mow8(i); return true;
}
function addAnimal(k, from) { // další zvíře: do ohrady, kterou už má, nebo do nové
  const list = roomy(k); if (!list.length) { startPlace(k, from); return; }
  const far = i => { const p = mapAt(i.x + 1, i.y + 1); return Math.hypot(p[0] - cam.x, p[1] - cam.y); }, i = list.sort((a, b) => far(a) - far(b))[0], p = mapAt(i.x + wideOf(i) / 2, i.y + wideOf(i) / 2);
  act8 = { t: 'join', k, from, item: i }; panel8 = null; cam.x = p[0]; cam.y = p[1]; clampCam(); say8(t('joinTip')); drawFarm();
}
function joinPen() {
  const { k, from, item: i } = act8; if (!canMore(k, from)) { say8(t('poor')); return; }
  const old = i.n || 1, done = ripe(i), cost = from ? 0 : priceOf(k); if (done >= 1) gather([i]); // cena platí před přidáním, dalším kusem už roste
  if (!growTo(i, { n: old + 1 })) { say8(t('penRoom')); tone(240, 0, .12, .08); return; }
  if (from) fromStore(from); else S.coins -= cost; if (done < 1) i.at = Date.now() - done * old / (old + 1) * spanOf(i); // rozdělaná práce se rozpočítá i na nového
  save(); pop(6); buzz(20); if (cost) fly8(i, '-' + cost);
  if (!canMore(k, from)) act8 = null; else if (i.n >= PEN_W.length) { act8.item = roomy(k)[0]; if (!act8.item) act8 = null; }
  say8(tellOf(i), i); drawFarm();
}
function askHouse(i) {
  const up = HOUSES[(i.lv || 0) + 1]; if (!up) { say8(aboutOf(i)); tone(420, 0, .07, .06); return; }
  act8 = { t: 'up', item: i }; panel8 = null; tone(420, 0, .07, .06); say8(t('houseAsk', { q: nameOf('house', (i.lv || 0) + 1) })); drawFarm();
}
function growHouse() {
  const i = act8.item, lv = (i.lv || 0) + 1, cost = HOUSES[lv].price; if (S.coins < cost) { say8(t('poor')); return; }
  if (!growTo(i, { lv })) { say8(t('houseRoom')); tone(240, 0, .12, .08); return; }
  S.coins -= cost; act8 = null; save(); [523, 659, 784, 1047].forEach((f, n) => tone(f, n * .08, .22, .1)); buzz([20, 30, 40]); fly8(i, '-' + cost); say8(aboutOf(i)); drawFarm();
}

/* ---------- odebrání z louky: z ohrady odchází zvířata po jednom ---------- */
function takeOne(i) {
  if (ready(i)) gather([i]); else if (i.c) S.coins += CROPS[i.c].cost; // osivo z rozdělaného pole se vrátí
  if (i.n > 1) { i.n--; if (i.n < 2) delete i.n; act8.n = i.n; return true; }
  S.farm.items = things().filter(o => o !== i); return false;
}
function storePicked() { const i = act8.item, left = takeOne(i); toStore(i); plus8 = null; save(); pop(3); buzz(12); if (!left) act8 = { t: 'edit' }; say8(t('inStore', { p: nameOf(i.k, i.lv) })); drawFarm(); }
function sellPicked() { const i = act8.item, n = refund(i), left = takeOne(i); S.coins += n; plus8 = null; save(); tone(700, 0, .1, .1); fly8(i, '+' + n); if (!left) act8 = { t: 'edit' }; say8(left ? titleOf(i) : t('editTip')); drawFarm(); }
function storeNew() { // koupit rovnou do skladu
  const { k } = act8; if (payFor(k) < 0) return; toStore({ k }); save(); pop(3); buzz(12); if (!canMore(k)) act8 = null; say8(t('inStore', { p: nameOf(k) })); drawFarm();
}
const mow8 = a => { const w = wideOf(a); S.farm.weeds = (S.farm.weeds || []).filter(([x, y]) => x < a.x || y < a.y || x >= a.x + w || y >= a.y + w); }; // stavba plevel zarovná
function askLand() {
  if (landSize() >= LAND_MAX || (S.farm.land || 0) >= LAND_BUY) { say8(t('landMax')); return; }
  const n = landSize(); act8 = { t: 'land' }; panel8 = null; const c = mapAt((n + 4) / 2, (n + 4) / 2), cv = $('farmMap'); cam.x = c[0]; cam.y = c[1]; cam.z = Math.min(1, cv.clientWidth / ((n + 6) * 52), cv.clientHeight / ((n + 6) * 30)); clampCam();
  say8(t('landAsk', { a: n + ' × ' + n, b: (n + 4) + ' × ' + (n + 4) })); drawFarm();
}
function buyLand() { const p = landPrice(); if (S.coins < p) { say8(t('poor')); return; } S.coins -= p; S.farm.land = (S.farm.land || 0) + 1; act8 = null; save(); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .22, .1)); buzz([20, 30, 40]); say8(t('landDone')); drawFarm(); }
async function shareFarm() { // celá farma jako obrázek
  const b = $('farmShare'); if (b.disabled) return; b.disabled = true;
  try {
    const box = things().reduce((q, i) => { const w = wideOf(i), p = mapAt(i.x, i.y); return [Math.min(q[0], p[0] - w * 26), Math.min(q[1], p[1] - 45), Math.max(q[2], p[0] + w * 26), Math.max(q[3], p[1] + w * 30)]; }, [1e9, 1e9, -1e9, -1e9]); if (box[0] > box[2]) { const p = mapAt(landSize() / 2, landSize() / 2); box.splice(0, 4, p[0] - 200, p[1] - 150, p[0] + 200, p[1] + 150); }
    const cv = document.createElement('canvas'); cv.width = 960; cv.height = 740; const view = { cv, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, z: Math.min(2, 900 / (box[2] - box[0]), 680 / (box[3] - box[1])) };
    await Iso.loaded(); paint8(1, view); await openShare({ farm: cv, title: t('farm'), name: perHourText(), line: t('farmBrag') });
  } catch {} finally { b.disabled = false; }
}
function farmBack8() { // zpět nejdřív zavře rozdělanou práci
  if (!act8 && !panel8) return false;
  act8 = act8?.t === 'place' && act8.item ? { t: 'edit' } : null; panel8 = null; say8(t(act8 ? 'editTip' : 'farmInfo')); drawFarm(); return true;
}
function fly8(i, text) {
  if (calm.matches) return; const cv = $('farmMap'), w = wideOf(i), p = mapAt(i.x, i.y), f = div('fly'); f.innerHTML = `${Art.icons.coin}<b>${text}</b>`;
  f.style.left = (p[0] - cam.x) * cam.z + cv.clientWidth / 2 + 'px'; f.style.top = (p[1] + w * 15 - 30 - cam.y) * cam.z + cv.clientHeight / 2 + 'px'; cv.parentNode.append(f);
  f.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-90px)', opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => f.remove();
}

/* ---------- lišta, nabídky ---------- */
function say8(s, i = null) { tip8 = s; look8 = i; drawTip8(); }
function drawTip8() { // u rostoucí věci čas běží a pod ním je proužek
  if (look8 && !things().includes(look8)) look8 = null; if (look8) tip8 = tellOf(look8);
  const e = $('farmTip'), going = look8 && jobOf(look8) && !ready(look8); if (e.firstChild.textContent !== tip8) e.firstChild.textContent = tip8; e.lastChild.hidden = !going; if (going) e.lastChild.firstChild.style.width = ripe(look8) * 100 + '%';
}
const priceTag = n => `<em>${Art.icons.coin}${n}</em>`;
function drawFarm() { dirty8 = true; turn8s++; ways8 = null; drawTip8(); drawPanel8(); drawBar8(); }
function drawBar8() {
  $('farmCoins').innerHTML = `${Art.icons.coin}<b>${S.coins}</b>`; $('farmCoins').setAttribute('aria-label', t('coins', { n: S.coins }));
  $('farmRate').textContent = perHourText(); $('farmLand').hidden = $('farmShare').hidden = !!act8;
  const bar = $('farmBar'), list = [], add = (cls, text, more, fn, off, icon) => { const b = button(cls, `${icon ? Art.icons[icon] : ''}<span></span>${more || ''}`, fn); b.querySelector('span').textContent = text; b.disabled = !!off; list.push(b); };
  const back = () => farmBack8();
  const spin = () => { if (THINGS[act8.k].turn) add('', t('turnIt'), '', turn8, false, 'turn'); };
  if (act8?.t === 'land') { add('', t('finish'), '', back, false, 'close'); add('main', t('landBuy'), priceTag(landPrice()), buyLand, S.coins < landPrice(), 'land'); }
  else if (act8?.t === 'join') { add('', t('finish'), '', back, false, 'close'); add('', t('newPen'), '', () => startPlace(act8.k, act8.from), false, 'fence'); add('main', t('joinIt'), act8.from ? '' : priceTag(priceOf(act8.k)), joinPen, !canMore(act8.k, act8.from), 'check'); }
  else if (act8?.t === 'dig') { add('', t('finish'), '', back, false, 'close'); add('main', t('digUp'), priceTag('+' + CROPS[act8.item.c].cost), digUp, false, 'sprout'); }
  else if (act8?.t === 'up') { const cost = HOUSES[(act8.item.lv || 0) + 1].price; add('', t('finish'), '', back, false, 'close'); add('main', t('landBuy'), priceTag(cost), growHouse, S.coins < cost, 'up'); }
  else if (act8?.t === 'place' && act8.item) { add('', t('sellIt'), priceTag('+' + refund(act8.item)), sellPicked, false, 'trash'); add('', t('toStore'), '', storePicked, false, 'crate'); spin(); add('main', t('putDown'), '', putDown, !fits(act8, act8.x, act8.y, act8.item), 'check'); }
  else if (act8?.t === 'place') { add('', t('finish'), '', back, false, 'close'); if (!act8.from) add('', t('toStore'), '', storeNew, !canMore(act8.k), 'crate'); spin(); add('main', t('placeIt'), act8.from ? '' : priceTag(priceOf(act8.k)), putDown, !canMore(act8.k, act8.from) || !fits(act8, act8.x, act8.y), 'check'); }
  else if (act8?.t === 'edit') add('main', t('finish'), '', back, false, 'check');
  else if (act8?.t === 'sow') {
    const free = things().filter(i => i.k === 'field' && !i.c), c = act8.c && CROPS[act8.c]; add('', t('finish'), '', back, false, 'close');
    if (c && free.length) { const n = Math.min(free.length, Math.floor(S.coins / c.cost)); add('main', t('sowAll', { n: n || free.length }), priceTag((n || free.length) * c.cost), () => sow(free), !n, 'sprout'); }
  } else {
    const n = allGoods(); add('', t('build'), '', () => { panel8 = panel8 === 'shop' ? null : 'shop'; drawFarm(); }, false, 'hammer'); list[0].setAttribute('aria-expanded', panel8 === 'shop');
    add('', t('store'), storeCount() ? `<em>${storeCount()}</em>` : '', () => { panel8 = panel8 === 'store' ? null : 'store'; drawFarm(); }, false, 'crate'); list[1].setAttribute('aria-expanded', panel8 === 'store');
    add('', t('edit8'), '', () => { act8 = { t: 'edit' }; panel8 = null; say8(t('editTip')); drawFarm(); }, false, 'move'); add('main', t('gatherAll'), n ? priceTag(n) : '', () => gather(things().filter(ready)), !n, 'basket');
  }
  const had = bar.contains(document.activeElement); bar.replaceChildren(...list); if (had) (bar.querySelector('.main:not(:disabled)') || bar.firstChild).focus();
}
const jobInfo = i => `<span>${Art.icons.clock}${waitText(spanOf(i))}</span><span class="gain">+${gainOf(i)} ${Art.icons.coin}</span>`; // za jak dlouho a kolik to vynese
function drawPanel8() {
  const box = $('farmPanel'); box.hidden = !panel8; if (!panel8) { box.replaceChildren(); return; }
  const keep = box.dataset.tab === panel8 + shopTab ? box.querySelector('.cards8')?.scrollLeft : 0; box.dataset.tab = panel8 + shopTab;
  const cards = div('cards8'), open = farmOpen(), card = (k, ch, info, cost, off, fn) => {
    const shut = ch > open, b = button('card8', `<span class="pic">${Iso.icon(k)}</span><b></b><small></small>${shut ? `<i>${Art.icons.lock}<span></span></i>` : cost == null ? '' : priceTag(cost)}`, fn);
    b.querySelector('b').textContent = nameOf(k); b.querySelector('small').innerHTML = info; if (shut) b.querySelector('i span').textContent = t('afterCh', { n: ch }); b.disabled = shut || off; if (!shut && off) b.classList.add('poor'); return b;
  };
  if (panel8 === 'crops') {
    cards.append(...Object.entries(CROPS).map(([k, c]) => card(k, c.ch, jobInfo({ k: 'field', c: k }), c.cost, S.coins < c.cost, () => { const i = act8.first; act8 = { t: 'sow', c: k }; panel8 = null; sow([i]); })));
    box.replaceChildren(cards);
  } else if (panel8 === 'store') {
    const all = Object.entries(S.farm.store || {}).filter(([, n]) => n > 0); if (!all.length) { const e = div('empty8'); e.textContent = t('storeEmpty'); box.replaceChildren(e); return; }
    cards.append(...all.map(([id, n]) => { const [k, lv] = id.split(':'), b = card(k, 0, '', null, false, () => THINGS[k].pen ? addAnimal(k, id) : startPlace(k, id)); if (lv) { b.querySelector('.pic').innerHTML = Iso.icon('house' + (+lv + 1)); b.querySelector('b').textContent = nameOf(k, +lv); } b.querySelector('small').textContent = '× ' + n; return b; })); box.replaceChildren(cards);
  } else {
    const tabs = div('tabs8'); tabs.append(...['grow', 'animal', 'mach', 'house', 'road', 'deco'].map(k => { const b = button(k === shopTab ? 'on' : '', '', () => { shopTab = k; drawFarm(); }); b.textContent = t('farmTabs')[k]; b.setAttribute('aria-pressed', k === shopTab); return b; }));
    cards.append(...Object.entries(THINGS).filter(([, d]) => d.tab === shopTab).map(([k, d]) => { const full = owned(k) >= (d.max || 1e9); return card(k, d.ch, full ? t('have8') : d.h ? jobInfo({ k }) : t('bonus')[k] || '', full ? null : priceOf(k), full || S.coins < priceOf(k), () => d.pen ? addAnimal(k) : startPlace(k)); }));
    box.replaceChildren(tabs, cards); const on = tabs.querySelector('.on'); tabs.scrollLeft = on.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
  }
  if (keep) cards.scrollLeft = keep;
}
function drawFarmBtn() {
  const b = $('farmBtn'), open = farmOpen(), n = allGoods();
  b.innerHTML = open ? `${Art.icons.barn}<b>${n || ''}</b>${open > (S.farm.seen || 0) ? '<i class="dot8"></i>' : ''}` : Art.icons.barn + Art.icons.lock;
  b.setAttribute('aria-label', t('farm') + (open ? n ? ', ' + t('gatherAll') + ': ' + n : '' : ', ' + t('lockedWord')));
}
function initFarm() {
  $('farmBtn').onclick = openFarm; $('farmBack').innerHTML = Art.icons.home; $('farmBack').onclick = () => home();
  $('farmLand').innerHTML = Art.icons.land + '<span></span>'; $('farmLand').onclick = askLand; $('farmShare').innerHTML = Art.icons.share + '<span></span>'; $('farmShare').onclick = shareFarm;
  $('farmIn').onclick = () => zoomAt(1.3); $('farmOut').onclick = () => zoomAt(1 / 1.3); initMap(); addEventListener('resize', () => { dirty8 = true; });
  let goods = -1; setInterval(() => { if (document.hidden) return; if (!$('farm').hidden) { dirty8 = true; growWeeds(); drawTip8(); const n = allGoods(); if (act8?.t === 'dig' && ready(act8.item)) { act8 = null; drawFarm(); } if (n !== goods && !act8) { goods = n; drawBar8(); } } else if (!$('home').hidden) drawFarmBtn(); }, 1000);
}
