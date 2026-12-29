/* Hudba při hraní: klidná melodie, která se skládá sama podle čísla levelu. Všechno se počítá, žádné nahrávky.
   Sama pozná, kdy má hrát: jen v rozehraném poli, když je hra vidět a hudba zapnutá. */
'use strict';
(function () {
  const STEP = .31, AHEAD = .45, VOLUME = .5; // délka osminy v sekundách, předstih plánování, hlasitost
  const SCALE = [0, 2, 4, 7, 9]; // pentatonika: žádné dva tóny se nehádají
  const ROOTS = { main: 60, hidden: 57, snake: 62, dots: 65 }; // každá hra má svou tóninu
  const CHORDS = [[0, 9, 5, 7], [0, 7, 9, 5], [9, 5, 0, 7], [0, 4, 5, 7]]; // základní tóny čtyř akordů
  const MINOR = new Set([4, 9]);
  const RHYTHMS = ['x..x..x.', 'x.x...x.', 'x...x.x.', 'x..x.x..', 'x.x.x...', 'x.....x.'];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  let out = null, song = null, step = 0, next = 0;

  const wanted = () => S.music && G && !G.won && !G.lost && !document.hidden && !$('game').hidden;

  function open() {
    out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    const echo = ac.createDelay(1), back = ac.createGain(), soft = ac.createBiquadFilter(); // jemná ozvěna
    echo.delayTime.value = STEP * 1.5; back.gain.value = .28; soft.type = 'lowpass'; soft.frequency.value = 1800;
    out.wet = ac.createGain(); out.wet.gain.value = .35;
    out.wet.connect(echo); echo.connect(soft).connect(back).connect(echo); soft.connect(out);
  }
  function play(freq, at, len, vol, type, wet, attack = .012) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(g); g.connect(out); if (wet) g.connect(out.wet);
    o.start(at); o.stop(at + len + .02);
  }
  /* Píseň má dvě části po osmi taktech; motiv se v nich vrací, proto si ji jde zapamatovat. */
  function compose(seed, root) {
    const rnd = Engine.rng(seed), pick = l => l[(rnd() * l.length) | 0], chords = pick(CHORDS);
    const part = high => {
      const motif = [pick(RHYTHMS), pick(RHYTHMS)], line = []; let at = high + ((rnd() * 3) | 0);
      for (let bar = 0; bar < 8; bar++) {
        if (bar >= 4 && bar < 7) { line.push(line[bar - 4]); continue; } // druhá půlka opakuje první, jen konec je jiný
        const chord = chords[bar % 4], tones = [0, MINOR.has(chord) ? 3 : 4, 7].map(n => (n + chord) % 12), r = motif[bar % 2];
        line.push([...r].map((c, i) => {
          if (c !== 'x') return null;
          at = Math.max(2, Math.min(11, at + pick([-2, -1, -1, 1, 1, 2])));
          if (!i) for (let k = 0; k < 3 && !tones.includes(SCALE[at % 5]); k++) at += at > 7 ? -1 : 1; // první doba patří k akordu
          return SCALE[at % 5] + 12 * Math.floor(at / 5);
        }));
      }
      return line;
    };
    return { root, chords, parts: [part(4), part(7)], order: [0, 0, 1, 0] };
  }
  function schedule(at) {
    const bar = Math.floor(step / 8), i = step % 8, part = Math.floor(bar / 8) % 4, chord = song.chords[bar % 4], low = song.root + chord - (chord > 6 ? 12 : 0);
    if (!i) {
      play(hz(low - 12), at, STEP * 7, .11, 'sine', false, .03);
      for (const n of [0, MINOR.has(chord) ? 3 : 4, 7]) play(hz(low + n), at, STEP * 8.5, .022, 'triangle', false, STEP * 2); // podkres
    }
    if (i % 2 && part) play(hz(low + [0, 7, 12, 7][(i - 1) / 2]), at, .5, .022, 'sine', true); // od druhé části doprovod
    const n = song.parts[song.order[part]][bar % 8][i];
    if (n !== null) { play(hz(song.root + n), at, .95, .085, 'triangle', true); play(hz(song.root + n + 12), at, .4, .018, 'sine', true); }
  }
  setInterval(() => {
    if (!ac || ac.state !== 'running') return;
    if (!wanted()) { if (out && song) { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, .15); song = null; } return; }
    if (!out) open();
    const key = G.track + G.seed;
    if (!song || song.key !== key) {
      song = compose(G.seed ^ 0x9e3779b9, ROOTS[G.track]); song.key = key; step = 0; next = ac.currentTime + .15;
      out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(VOLUME, ac.currentTime, .4);
    }
    if (next < ac.currentTime) next = ac.currentTime + .05; // po zaseknutí se zameškané noty nedohánějí
    while (next < ac.currentTime + AHEAD) { schedule(next); next += STEP; if (++step >= 256) step = 0; }
  }, 100);
  // prohlížeč pustí zvuk až po prvním dotyku
  const wake = () => { if (!S.music) return; try { ac = ac || new AudioContext(); if (ac.state !== 'running') ac.resume(); } catch {} };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', () => { if (document.hidden && out) { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, .05); song = null; } });
})();
