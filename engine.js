/* Lány – generátor a logický řešitel. Bez závislostí, funguje v prohlížeči i v Node. */
(function (root) {
  'use strict';

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  /* Rozdělí plochu na náhodné obdélníky o výměře 2..max. locks = zamčená políčka, kterým se obdélníky vyhnou; když to nejde, vrátí null. */
  function partition(W, H, max, rnd, locks) {
    for (;;) {
      const used = new Uint8Array(W * H), out = [];
      const shut = (x, y, w) => { for (let k = 0; k < w; k++) if (locks.includes(y * W + x + k)) return true; return false; };
      if (locks) for (const k of locks) used[k] = 1;
      const fill = (r, v) => {
        for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) used[y * W + x] = v;
      };
      for (let step = 0; step < 1500; step++) {
        const at = used.indexOf(0);
        if (at < 0) return out;
        const x = at % W, y = (at / W) | 0, opts = [];
        let free = 0, total = 0;
        while (x + free < W && !used[at + free]) free++;
        for (let w = 1; w <= free; w++) for (let h = 1; y + h <= H && w * h <= max; h++) {
          const n = w * h;
          if (locks && shut(x, y + h - 1, w)) break;
          if (n < 2) continue;
          const weight = (w === 1 || h === 1) ? (n > 5 ? 0.25 : 1) : (n > 12 ? 1 : 2.4);
          total += weight;
          opts.push({ x, y, w, h, weight });
        }
        if (!opts.length) { // slepá ulička: pár posledních obdélníků vrátit
          for (let k = 1 + ((rnd() * 4) | 0); k-- && out.length;) fill(out.pop(), 0);
          continue;
        }
        let pick = rnd() * total, r = opts[opts.length - 1];
        for (const o of opts) if ((pick -= o.weight) <= 0) { r = o; break; }
        fill(r, 1);
        out.push({ x: r.x, y: r.y, w: r.w, h: r.h });
      }
      if (locks) return null;
    }
  }

  /* Řeší jen dedukcí, nikdy nehádá. Když uspěje, je řešení jediné.
     known: { indexČísla: obdélník } – pole, která už jsou správně umístěná. */
  function solve(W, H, clues, known, locks) {
    const at = new Int16Array(W * H).fill(-1);
    clues.forEach((c, i) => { at[c.cy * W + c.cx] = i; });
    const shut = new Uint8Array(W * H); if (locks) for (const k of locks) shut[k] = 1;
    const cand = clues.map((c, i) => {
      const list = [];
      const add = (x, y, w, h) => {
        const cells = [];
        for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) {
          const k = b * W + a;
          if (shut[k] || (at[k] >= 0 && at[k] !== i)) return;
          cells.push(k);
        }
        list.push({ x, y, w, h, cells });
      };
      if (known && known[i]) { const k = known[i]; add(k.x, k.y, k.w, k.h); return list; }
      if (c.q) { // skryté číslo: každý obdélník od dvou políček, který nevede přes jiné číslo
        const free = (x0, x1, y) => { for (let x = x0; x <= x1; x++) if (at[y * W + x] >= 0 && at[y * W + x] !== i) return false; return true; };
        for (let x0 = c.cx; x0 >= 0 && free(x0, c.cx, c.cy); x0--) for (let x1 = c.cx; x1 < W && free(x0, x1, c.cy); x1++)
          for (let y0 = c.cy; y0 >= 0 && free(x0, x1, y0); y0--) for (let y1 = c.cy; y1 < H && free(x0, x1, y1); y1++)
            if ((x1 - x0 + 1) * (y1 - y0 + 1) > 1) add(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
        return list;
      }
      for (let w = 1; w <= Math.min(W, c.n); w++) {
        if (c.n % w || c.n / w > H) continue;
        const h = c.n / w;
        for (let y = Math.max(0, c.cy - h + 1); y <= Math.min(c.cy, H - h); y++)
          for (let x = Math.max(0, c.cx - w + 1); x <= Math.min(c.cx, W - w); x++) add(x, y, w, h);
      }
      return list;
    });

    const order = [], done = new Set();
    const note = round => cand.forEach((l, i) => {
      if (l.length === 1 && !done.has(i)) { done.add(i); order.push({ i, round }); }
    });
    note(0);
    for (let round = 1, changed = true; changed; round++) {
      changed = false;
      const must = new Int16Array(W * H).fill(-1);
      const only = new Int16Array(W * H).fill(-1); // -1 nikdo, -2 víc čísel
      cand.forEach((l, i) => {
        const count = new Map();
        for (const r of l) for (const k of r.cells) count.set(k, (count.get(k) || 0) + 1);
        count.forEach((n, k) => {
          if (n === l.length) must[k] = i;
          only[k] = only[k] === -1 ? i : -2;
        });
      });
      const need = clues.map(() => []);
      only.forEach((i, k) => { if (i >= 0) need[i].push(k); });
      cand.forEach((l, i) => {
        if (l.length < 2) return;
        const next = l.filter(r =>
          r.cells.every(k => must[k] < 0 || must[k] === i) && need[i].every(k => r.cells.includes(k)));
        if (next.length < l.length) { cand[i] = next; changed = true; }
      });
      note(round);
    }
    return { solved: cand.every(l => l.length === 1), cand, order };
  }

  /* Sousední pole dostanou různé plodiny. */
  function plant(rects, rnd) {
    const touch = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
    rects.forEach((r, i) => {
      const taken = new Set(rects.slice(0, i).filter(o => touch(o, r)).map(o => o.crop));
      let free = [0, 1, 2, 3, 4, 5].filter(c => !taken.has(c));
      if (!free.length) free = [0, 1, 2, 3, 4, 5];
      r.crop = free[(rnd() * free.length) | 0];
    });
  }

  /* Náhodná zamčená políčka; žádné volné políčko nesmí zůstat osamocené. */
  function pickLocks(W, H, share, rnd) {
    for (;;) {
      const set = new Set(); while (set.size < Math.max(2, Math.round(W * H * share))) set.add((rnd() * W * H) | 0);
      const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !set.has(y * W + x); let ok = true;
      for (let y = 0; y < H && ok; y++) for (let x = 0; x < W; x++) if (free(x, y) && !free(x - 1, y) && !free(x + 1, y) && !free(x, y - 1) && !free(x, y + 1)) { ok = false; break; }
      if (ok) return [...set].sort((a, b) => a - b);
    }
  }

  /* share = jaká část políček je zamčená; bez ní vznikne obyčejné pole. */
  function generate(seed, W, H, max, share) {
    const rnd = rng(seed);
    for (;;) {
      const locks = share ? pickLocks(W, H, share, rnd) : undefined, rects = partition(W, H, max, rnd, locks);
      if (!rects) continue;
      const place = r => {
        r.cx = r.x + ((rnd() * r.w) | 0);
        r.cy = r.y + ((rnd() * r.h) | 0);
        r.n = r.w * r.h;
      };
      rects.forEach(place);
      for (let t = 0; t < 60; t++) {
        const s = solve(W, H, rects, null, locks);
        if (s.solved) { plant(rects, rnd); return locks ? { W, H, rects, locks } : { W, H, rects }; }
        s.cand.forEach((l, i) => { if (l.length > 1 && rnd() < 0.6) place(rects[i]); });
      }
    }
  }

  /* Skryje část čísel (q = true) tak, aby pole šlo dál vyřešit bez hádání. */
  function hide(p, seed, share) {
    const rnd = rng(seed ^ 0x5bd1e995), list = p.rects.map((r, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
    let left = Math.max(1, Math.round(p.rects.length * share)), tries = left * 2 + 4;
    for (const i of list) {
      if (!left || !tries--) break;
      p.rects[i].q = true;
      if (solve(p.W, p.H, p.rects).solved) left--; else delete p.rects[i].q;
    }
    return p;
  }

  /* Obtížnost podle věku: [do levelu, šířka, výška, největší pole]; potom se střídá "loop". */
  const TRACKS = {
    kids: { steps: [[6, 4, 4, 4], [20, 5, 5, 6], [50, 5, 6, 6]], loop: [[5, 6], [6, 6], [5, 7], [6, 7]], max: 8 },
    teen: { steps: [[4, 5, 5, 6], [15, 5, 6, 6], [35, 6, 7, 8], [80, 7, 8, 10]], loop: [[7, 8], [7, 9], [8, 9], [6, 8], [8, 10]], max: 12 },
    adult: { steps: [[5, 5, 5, 6], [15, 6, 6, 8], [30, 6, 7, 9], [50, 7, 8, 10], [80, 8, 9, 12], [120, 9, 10, 14]],
      loop: [[8, 10], [9, 11], [10, 12], [7, 9], [10, 13], [12, 16], [9, 12], [11, 15], [12, 18]], max: 24 }
  };
  const BIG = { // větší pole pro hlavní hru
    kids: { steps: [[6, 4, 5, 5], [20, 5, 6, 6], [50, 6, 7, 8]], loop: [[6, 7], [6, 8], [7, 8], [7, 9]], max: 9 },
    teen: { steps: [[4, 5, 6, 6], [15, 6, 7, 8], [35, 7, 9, 10], [80, 8, 10, 12]], loop: [[8, 10], [9, 11], [8, 11], [9, 12], [10, 12]], max: 15 },
    adult: { steps: [[5, 6, 7, 8], [15, 7, 9, 10], [30, 8, 10, 12], [50, 9, 12, 14], [80, 10, 13, 16], [120, 11, 14, 18]],
      loop: [[10, 13], [11, 15], [12, 16], [9, 12], [12, 18], [11, 14], [12, 17]], max: 24 }
  };
  function levelSpec(n, age, big) {
    const t = (big ? BIG : TRACKS)[age || 'adult'], s = t.steps.find(q => n <= q[0]);
    if (s) return { W: s[1], H: s[2], max: s[3] };
    const c = t.loop[n % t.loop.length];
    return { W: c[0], H: c[1], max: t.max };
  }

  const api = { rng, hash, solve, generate, hide, levelSpec };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
