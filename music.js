/* Hudba při hraní: tři skladby na výběr. Všechno se počítá, žádné nahrávky.
   Sama pozná, kdy má hrát: v rozehraném poli, když je hra vidět a hudba zapnutá, a při vybírání v nastavení. */
'use strict';
const TUNES = ['lofi', 'piano', 'happy'];
const Music = (function () {
  const AHEAD = .45, SHIFTS = [0, 2, -2, 3, -3]; // předstih plánování; každý level má trochu jinou tóninu
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  let hall = null, hiss = null, song = null, preview = false;

  const wanted = () => S.music && !document.hidden && (preview || (G && !G.won && !G.lost && !$('game').hidden));

  function buffers() { // dozvuk sálu a šum pro bicí
    const len = ac.sampleRate * 2.6 | 0; hall = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = hall.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    hiss = ac.createBuffer(1, ac.sampleRate * .3 | 0, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function band(shift) {
    if (!hall) buffers();
    const out = ac.createGain(), room = ac.createConvolver(), wet = ac.createGain();
    room.buffer = hall; wet.gain.value = .5; room.connect(wet).connect(out);
    out.gain.value = 0; out.gain.setTargetAtTime(.8, ac.currentTime, .3); out.connect(ac.destination);
    const env = (at, rise, len, vol) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(.0001, at + len); return g; };
    const osc = (freq, at, len, vol, type, rise, echo, cut) => {
      const o = ac.createOscillator(), g = env(at, rise, len, vol); let last = o; o.type = type; o.frequency.value = freq;
      if (cut) { last = ac.createBiquadFilter(); last.type = 'lowpass'; last.frequency.value = cut; o.connect(last); }
      last.connect(g); g.connect(out);
      if (echo) { const s = ac.createGain(); s.gain.value = echo; g.connect(s).connect(room); }
      o.start(at); o.stop(at + len + .05);
    };
    return {
      out,
      note: (n, at, len, vol, type = 'sine', rise = .008, echo = 0, cut = 0) => osc(hz(n + shift), at, len, vol, type, rise, echo, cut),
      kick(at) { osc(65, at, .18, .32, 'sine', .003); osc(98, at, .05, .12, 'sine', .002); },
      hit(at, len, vol, freq, type = 'highpass') {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = env(at, .002, len, vol);
        s.buffer = hiss; f.type = type; f.frequency.value = freq; s.connect(f).connect(g); g.connect(out); s.start(at); s.stop(at + len + .02);
      }
    };
  }
  const epiano = (b, n, at, len, vol) => { b.note(n, at, len, vol, 'sine', .006, .5); b.note(n + 12, at, len * .5, vol * .25, 'sine', .004, .4); b.note(n, at, len * .7, vol * .18, 'triangle', .006, .3, 900); };
  const piano = (b, n, at, len, vol) => { b.note(n, at, len, vol, 'triangle', .004, .8, 1500); b.note(n + 12, at, len * .6, vol * .25, 'sine', .003, .8); b.note(n + 19, at, len * .3, vol * .08, 'sine', .003, .8); };
  const marimba = (b, n, at, vol) => { b.note(n, at, .55, vol, 'sine', .003, .5); b.note(n + 24, at, .12, vol * .3, 'sine', .002, .3); };

  /* ---------- skladby: step = délka jednoho kroku v sekundách, play zahraje krok s ---------- */
  const LOFI = [[50, 65, 69, 72, 76], [43, 65, 69, 71, 76], [48, 64, 67, 71, 74], [45, 64, 67, 72, 76]];
  const LOFI_TUNE = [{ 0: [2, 76], 3: [2, 74], 6: [3, 72], 11: [4, 69] }, { 2: [2, 79], 4: [2, 76], 8: [4, 74], 14: [2, 72] }, { 4: [4, 71], 10: [4, 69] }]; // [délka, tón]
  const WALTZ = [[48, 64, 67], [43, 62, 67], [45, 60, 64], [40, 59, 64], [41, 60, 65], [48, 60, 64], [41, 60, 65], [43, 59, 65]];
  const WALTZ_A = [[76, 0, 0, 0, 79], [74, 0, 0, 0, 71], [72, 0, 0, 0, 76], [71, 0, 0, 0, 67], [69, 0, 72, 0, 77], [76, 0, 0, 0, 72], [74, 0, 72, 0, 69], [71, 0, 0, 0, 74]];
  const WALTZ_B = [[79, 0, 0, 0, 84], [83, 0, 0, 0, 79], [81, 0, 0, 0, 76], [79], [77, 0, 76, 0, 74], [76, 0, 79, 0, 72], [74, 0, 0, 0, 77], [72, 0, 71]];
  const HAPPY = [[48, 60, 64, 67], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]];
  const HAPPY_TUNE = [{ 0: 76, 3: 79, 6: 76, 8: 72, 10: 74, 12: 76 }, { 0: 81, 3: 79, 6: 76, 10: 72, 12: 74, 14: 76 }, { 0: 77, 2: 76, 4: 74, 6: 72, 10: 69, 12: 72 }, { 0: 74, 3: 71, 6: 74, 8: 79, 12: 77, 14: 74 }];
  const SONGS = {
    lofi: { step: .19, play(b, s, at) {
      const bar = (s >> 4) % 4, i = s % 16, chord = LOFI[bar]; if (i % 2) at += .035; // houpavý rytmus
      if (i === 0 || i === 10) chord.slice(1).forEach((n, k) => epiano(b, n, at + k * .012, i ? 1.1 : 2, .05));
      if (i === 0 || i === 7 || i === 10) b.note(chord[0] - 12, at, .5, .2, 'sine', .01);
      const m = LOFI_TUNE[bar === 3 ? 2 : bar % 2][i]; if (m && (s >> 7) % 3 !== 2) epiano(b, m[1], at, m[0] * .4, .07); // každá třetí část je bez melodie
      if (i === 0 || i === 10) b.kick(at);
      if (i === 4 || i === 12) b.hit(at, .13, .07, 1800, 'bandpass');
      if (i % 2 === 0) b.hit(at, .035, .018, 7000);
    } },
    piano: { step: .34, play(b, s, at) {
      const bar = Math.floor(s / 6) % 8, i = s % 6, chord = WALTZ[bar];
      if (!i) piano(b, chord[0], at, 2.4, .12);
      if (i === 2 || i === 4) { piano(b, chord[1], at, 1.2, .045); piano(b, chord[2], at, 1.2, .045); }
      const m = (Math.floor(s / 48) % 2 ? WALTZ_B : WALTZ_A)[bar][i]; if (m) piano(b, m, at, 2, .13);
    } },
    happy: { step: .165, play(b, s, at) {
      const bar = (s >> 4) % 4, i = s % 16, chord = HAPPY[bar];
      if (i === 0 || i === 6 || i === 8 || i === 14) b.note(chord[0] - (i === 6 ? 0 : 12) + (i === 14 ? 7 : 0), at, .32, .2, 'triangle', .005, 0, 500);
      if (i % 4 === 2) { chord.slice(1).forEach(n => marimba(b, n, at, .04)); b.hit(at, .03, .022, 6500); }
      const m = HAPPY_TUNE[bar][i]; if (m) marimba(b, m + ((s >> 6) % 4 === 3 ? 12 : 0), at, .15);
      if (i === 4 || i === 12) b.hit(at, .06, .05, 1500, 'bandpass');
    } }
  };

  function stop(fade) {
    if (!song) return;
    const { out } = song.band; song = null;
    out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, fade); setTimeout(() => out.disconnect(), fade * 6000);
  }
  setInterval(() => {
    if (!ac || ac.state !== 'running') return;
    if (!wanted()) { stop(.15); return; }
    const key = S.tune + (G ? G.track + G.seed : '');
    if (!song || song.key !== key) { stop(.15); song = { key, band: band(SHIFTS[(G ? G.seed : 0) % SHIFTS.length]), ...SONGS[S.tune], beat: 0, next: ac.currentTime + .15 }; }
    if (song.next < ac.currentTime) song.next = ac.currentTime + .05; // po zaseknutí se zameškané noty nedohánějí
    while (song.next < ac.currentTime + AHEAD) { song.play(song.band, song.beat++, song.next); song.next += song.step; }
  }, 100);
  // prohlížeč pustí zvuk až po prvním dotyku
  const wake = () => { if (!S.music) return; try { ac = ac || new AudioContext(); if (ac.state !== 'running') ac.resume(); } catch {} };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(.05); });
  return { preview(on) { preview = on; if (on) wake(); }, get playing() { return song ? song.key : ''; } };
})();
