/* Hadi: plocha se dělí na hady (cesty), kteří začínají hlavou na čísle a jsou dlouzí jako to číslo; stejně dlouzí se nesmí dotýkat stranou.
   Stejné rozhraní jako Engine: generate() dá pole s jediným řešením, solve() vrátí pořadí logických kroků. */
(function (root) {
  'use strict';
  const nbCache = {};
  function neighbours(W, H) {
    return nbCache[W + 'x' + H] ||= Array.from({ length: W * H }, (_, c) => {
      const x = c % W, y = (c / W) | 0, o = [];
      if (x) o.push(c - 1); if (x < W - 1) o.push(c + 1); if (y) o.push(c - W); if (y < H - 1) o.push(c + W);
      return o;
    });
  }

  /* Všechny hady délky n s hlavou na start, které nevedou přes jiné číslo. Tvary se stejnými políčky se počítají jednou. */
  function paths(start, n, blocked, nb, limit) {
    const out = new Map(), used = new Uint8Array(blocked.length), p = [start];
    used[start] = 1;
    (function grow() {
      if (out.size > limit) return;
      if (p.length === n) { const k = String.fromCharCode(...[...p].sort((x, y) => x - y)); if (!out.has(k)) out.set(k, [...p]); return; }
      for (const c of nb[p[p.length - 1]]) if (!used[c] && !blocked[c]) { used[c] = 1; p.push(c); grow(); p.pop(); used[c] = 0; }
    })();
    return out.size > limit ? null : [...out.values()];
  }

  function solve(W, H, clues, known = {}) {
    const nb = neighbours(W, H), size = W * H, blocked = new Uint8Array(size), order = [], done = {};
    clues.forEach(r => { blocked[r.cy * W + r.cx] = 1; });
    const cand = clues.map((r, i) => {
      if (known[i]) return [known[i].p];
      return paths(r.cy * W + r.cx, r.n, blocked, nb, 4000);
    });
    if (cand.some(l => !l || !l.length)) return { solved: false, cand: cand.map(l => l || [0, 0]), order };
    const note = round => cand.forEach((l, i) => { if (l.length === 1 && !done[i]) { done[i] = 1; order.push({ i, round }); } });
    note(0);
    const count = new Int32Array(size);
    for (let round = 1, changed = true; changed; round++) {
      changed = false;
      const must = new Int32Array(size).fill(-1), only = new Int32Array(size).fill(-1); // only: -1 nikdo, -2 víc hadů
      cand.forEach((l, i) => {
        count.fill(0);
        for (const p of l) for (const c of p) count[c]++;
        for (let c = 0; c < size; c++) if (count[c]) { if (count[c] === l.length) must[c] = i; only[c] = only[c] === -1 ? i : -2; }
      });
      const need = clues.map(() => []);
      for (let c = 0; c < size; c++) { if (only[c] === -1) return { solved: false, cand, order }; if (only[c] >= 0) need[only[c]].push(c); }
      // políčka, která nemůže mít had délky n, protože sousedí s jistým políčkem jiného stejně dlouhého
      cand.forEach((l, i) => {
        if (l.length < 2) return;
        const n = clues[i].n, bad = new Uint8Array(size);
        for (let c = 0; c < size; c++) if (must[c] >= 0 && must[c] !== i) { bad[c] = 1; if (clues[must[c]].n === n) for (const d of nb[c]) bad[d] = 1; }
        const next = l.filter(p => { for (const c of p) if (bad[c]) return false; for (const c of need[i]) if (!p.includes(c)) return false; return true; });
        if (next.length < l.length) { cand[i] = next; changed = true; }
      });
      if (cand.some(l => !l.length)) return { solved: false, cand, order };
      note(round);
    }
    return { solved: cand.every(l => l.length === 1), cand, order };
  }

  /* Náhodné rozdělení na hady; null, když se nepovede. */
  function partition(W, H, max, rnd) {
    const nb = neighbours(W, H), size = W * H, own = new Int32Array(size).fill(-1), snakes = [];
    const free = c => { let k = 0; for (const d of nb[c]) if (own[d] < 0) k++; return k; };
    for (let left = size; left > 0;) {
      let best = -1, score = 9; // začíná v nejtěsnějším místě
      for (let c = 0; c < size; c++) if (own[c] < 0) { const f = free(c) + rnd() * .9; if (f < score) { score = f; best = c; } }
      const id = snakes.length; let ok = false;
      for (let t = 0; t < 14 && !ok; t++) {
        const want = 2 + ((rnd() * (max - 1)) | 0), p = [best]; own[best] = id;
        while (p.length < want) {
          const opt = nb[p[p.length - 1]].filter(d => own[d] < 0); if (!opt.length) break;
          opt.sort((a, b) => free(a) - free(b)); const c = opt[rnd() < .6 ? 0 : (rnd() * opt.length) | 0]; own[c] = id; p.push(c);
        }
        ok = p.length > 1;
        if (ok) for (const c of p) for (const d of nb[c]) {
          if (own[d] >= 0 && own[d] !== id && snakes[own[d]].length === p.length) ok = false; // dotyk stejně dlouhých
          else if (own[d] < 0 && !free(d)) ok = false;                                        // osamělé políčko
        }
        if (ok) { snakes.push(p); left -= p.length; } else for (const c of p) own[c] = -1;
      }
      if (!ok) return null;
    }
    return snakes;
  }

  function generate(seed, W, H, max) {
    const rnd = root.Engine.rng(seed), nb = neighbours(W, H);
    for (;;) {
      let snakes = partition(W, H, max, rnd); if (!snakes) continue;
      snakes = snakes.map(p => rnd() < .5 ? p : p.reverse());
      const clue = p => ({ p, n: p.length, cx: p[0] % W, cy: (p[0] / W) | 0 });
      for (let t = 0; t < 40; t++) {
        const rects = snakes.map(clue), s = solve(W, H, rects);
        if (s.solved) return { W, H, rects };
        const open = snakes.map((p, i) => i).filter(i => s.cand[i].length !== 1); if (!open.length) break;
        if (t % 3 < 2) { for (const i of open) if (rnd() < .5) snakes[i].reverse(); continue; } // hlava na druhý konec
        // nejednoznačný dlouhý had se rozdělí na dva kratší
        const own = new Int32Array(W * H); snakes.forEach((p, i) => p.forEach(c => { own[c] = i; }));
        const fits = (p, i) => p.every(c => nb[c].every(d => own[d] === i || snakes[own[d]].length !== p.length));
        for (const i of open.sort(() => rnd() - .5).slice(0, 1 + (open.length >> 2))) {
          const p = snakes[i], cuts = []; if (!p || p.length < 5) continue;
          for (let k = 2; k <= p.length - 2; k++) if (k * 2 !== p.length && fits(p.slice(0, k), i) && fits(p.slice(k), i)) cuts.push(k);
          if (!cuts.length) continue;
          const k = cuts[(rnd() * cuts.length) | 0], tail = p.slice(k); snakes[i] = p.slice(0, k); tail.forEach(c => { own[c] = snakes.length; }); snakes.push(tail);
        }
      }
    }
  }

  root.Snakes = { solve, generate, neighbours };
})(typeof window === 'undefined' ? globalThis : window);
