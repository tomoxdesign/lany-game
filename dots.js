/* Tečky: mřížka plná barevných teček, všechny tečky jedné barvy se musí spojit jedním tahem přes sousední políčka.
   Stejné rozhraní jako Engine: generate() dá pole s jediným řešením, solve() vrátí barvy od nejsnazší po nejtěžší. */
(function (root) {
  'use strict';
  const MIN = 4, MAX = 20; // kolik teček může mít jedna barva
  const neighbours = (W, H) => root.Snakes.neighbours(W, H);

  /* Kolika způsoby jde barvu projít jedním tahem: 0, 1, nebo 2 (= víc). Směr tahu nerozhoduje.
     loose = kolik sousedních dvojic čára nevyužije; čím víc, tím víc slepých cest. */
  function count(cells, nb) {
    const n = cells.length, at = new Map(cells.map((c, i) => [c, i])), adj = cells.map(c => nb[c].filter(d => at.has(d)).map(d => at.get(d)));
    const loose = adj.reduce((s, l) => s + l.length, 0) / 2 - (n - 1), used = new Uint8Array(n), free = adj.map(l => l.length);
    let ways = 0, budget = 6000;
    function walk(i, k, start) {
      if (!budget--) ways = 9;
      if (ways > 2) return;
      if (k === n) { if (start < i) ways++; return; }
      used[i] = 1; for (const j of adj[i]) free[j]--;
      let dead = 0; // políčka, kam už vede jediná cesta: může jít jen o konec tahu
      for (let j = 0; j < n; j++) if (!used[j] && free[j] + adj[i].includes(j) < 2) dead += free[j] + adj[i].includes(j) ? 1 : 2;
      if (dead < 2) for (const j of adj[i]) if (!used[j]) walk(j, k + 1, start);
      used[i] = 0; for (const j of adj[i]) free[j]++;
    }
    for (let i = 0; i < n && ways < 2; i++) walk(i, 1, i);
    return { ways: Math.min(2, ways), loose };
  }

  function solve(W, H, clues, known = {}) {
    const nb = neighbours(W, H), list = clues.map((r, i) => ({ i, ...count(r.p, nb) }));
    const order = list.map(({ i, loose }) => ({ i, round: known[i] ? 0 : loose })).sort((a, b) => a.round - b.round || clues[a.i].n - clues[b.i].n);
    return { solved: list.every(e => e.ways === 1), order };
  }

  /* Náhodně přeskupí čáry: konec jedné se natáhne na sousední políčko a převezme zbytek čáry, která tam vedla. */
  function shuffle(paths, own, nb, rnd, steps) {
    for (let t = 0; t < steps; t++) {
      const i = (rnd() * paths.length) | 0, p = paths[i];
      if (rnd() < .5) p.reverse();
      const l = p[p.length - 1], x = nb[l][(rnd() * nb[l].length) | 0], j = own[x], q = paths[j], k = q.indexOf(x);
      if (j === i) { if (k < p.length - 2) paths[i] = [...p.slice(0, k + 1), ...p.slice(k + 1).reverse()]; continue; }
      if (rnd() < .5) q.reverse();
      const at = q.indexOf(x); if (at < MIN || p.length + q.length - at > MAX) continue;
      const tail = q.splice(at); tail.forEach(c => { own[c] = i; }); p.push(...tail);
    }
  }

  function generate(seed, W, H, colors) {
    const rnd = root.Engine.rng(seed), nb = neighbours(W, H), size = W * H, memo = new Map();
    const rate = p => { // nejednoznačná barva je velká chyba, slepé cesty jsou vítané
      const k = String.fromCharCode(...[...p].sort((a, b) => a - b)); let v = memo.get(k);
      if (v === undefined) { const c = count(p, nb); v = c.ways > 1 ? 10 + c.loose : -Math.min(3, c.loose); memo.set(k, v); }
      return v;
    };
    const score = paths => paths.reduce((s, p) => s + rate(p), 0);
    for (;;) {
      let paths = [], own = new Int16Array(size);
      const all = Array.from({ length: size }, (_, c) => { const y = (c / W) | 0; return y % 2 ? y * W + W - 1 - c % W : c; });
      for (let i = 0; i < colors; i++) paths.push(all.slice(Math.round(i * size / colors), Math.round((i + 1) * size / colors)));
      paths.forEach((p, i) => p.forEach(c => { own[c] = i; }));
      shuffle(paths, own, nb, rnd, size * 12);
      let best = score(paths);
      for (let t = 0; t < size * 12; t++) {
        const next = paths.map(p => [...p]), o = own.slice(); shuffle(next, o, nb, rnd, 1 + ((rnd() * 4) | 0));
        const s = score(next); if (s <= best) { best = s; paths = next; own = o; }
      }
      if (paths.some(p => rate(p) > 0)) continue;
      for (let i = paths.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [paths[i], paths[j]] = [paths[j], paths[i]]; } // náhodné barvy
      return { W, H, rects: paths.map(p => ({ p, n: p.length, cx: p[0] % W, cy: (p[0] / W) | 0 })) };
    }
  }

  root.Dots = { solve, generate, count };
})(typeof window === 'undefined' ? globalThis : window);
