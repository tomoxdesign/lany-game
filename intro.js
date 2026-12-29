/* Úvodní animace: oranžové kapky postupně zaplní obrazovku a hladina se stáhne do znaku hry. */
window.playIntro = function (splash, options) {
  'use strict';
  const { sound, context } = options;
  const AMBER = '#ffae14', LIGHT = '#ffd27a', FILL = 3.1; // sekundy do naplnění
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const img = splash.querySelector('img');
  let over = false, woken = false;

  const leave = () => { // rychlé odejití: klepnutí nebo omezený pohyb
    if (over) return;
    if (out && !woken && ac.state !== 'running') { woken = true; ac.resume(); return; } // prohlížeč zvuk blokoval: první klepnutí ho pustí, další přeskočí
    over = true; hush(); splash.classList.add('out'); setTimeout(() => splash.remove(), 400);
  };
  splash.addEventListener('click', leave);
  const onKey = e => { if (!splash.isConnected) { removeEventListener('keydown', onKey); return; } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); leave(); } };
  addEventListener('keydown', onKey);

  /* ---------- zvuk: všechno se počítá, žádné nahrávky ---------- */
  let ac = null, out = null, rush = null;
  function openSound() {
    if (!sound || out) return;
    try {
      ac = context(); ac.resume();
      out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination);
      const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < len; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 7; } // hluboký šum vody
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      const g = ac.createGain(); g.gain.value = 0; src.connect(f).connect(g).connect(out); src.start();
      rush = { f, g, src };
    } catch { out = null; rush = null; }
  }
  function note(from, to, len, vol, delay = 0) {
    if (!out || ac.state !== 'running') return;
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + delay;
    o.frequency.setValueAtTime(from, s); o.frequency.exponentialRampToValueAtTime(to, s + len * .7);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + len);
    o.connect(g).connect(out); o.start(s); o.stop(s + len + .02);
  }
  function plip(r, fill) { // čím plnější nádoba a menší kapka, tím vyšší tón
    const f = (330 + fill * 420) * (14 / Math.max(8, Math.min(20, r))) * (.92 + Math.random() * .16);
    note(f, f * 2.3, .13, .2); note(f * 1.9, f * 3.1, .07, .06, .05);
  }
  function hush(time = .25) {
    if (!out) return;
    const s = ac.currentTime; out.gain.setValueAtTime(out.gain.value, s); out.gain.linearRampToValueAtTime(0, s + time);
    const o = out, r = rush; setTimeout(() => { try { r.src.stop(); } catch {} o.disconnect(); }, time * 1000 + 60);
  }
  if (calm) { setTimeout(leave, 1200); return; }

  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  splash.prepend(cv);
  let W, H, N, off, vel;
  const STEP = 7;
  function resize() {
    const d = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    N = Math.ceil(W / STEP) + 2; off = new Float32Array(N); vel = new Float32Array(N);
  }
  resize(); addEventListener('resize', resize);

  let t = 0, nextDrop = .05, count = 0;
  const drops = [], spray = [], bubbles = [];
  const level = () => { const s = Math.max(0, t - .75) / (FILL - .75); return H - (H + 60) * Math.pow(Math.min(1, s), 2.1); };
  const surface = x => level() + off[Math.max(0, Math.min(N - 1, Math.round(x / STEP)))];

  function addDrop() {
    const big = count < 3;
    const x = count === 0 ? W / 2 : W * (.08 + Math.random() * .84);
    drops.push({ x, y: 0, v: 0, r: (big ? 15 : 8 + Math.random() * 11) * Math.min(1.5, Math.max(1, W / 700)), hang: 0, time: big ? .34 : .16 });
    count++;
    nextDrop = t + Math.max(.045, .42 - count * .035); // nejdřív kapání, pak déšť
  }
  function impact(d, y) {
    const c = d.x / STEP, spread = d.r * 2.2 / STEP;
    for (let i = Math.max(0, Math.floor(c - spread * 3)); i < Math.min(N, c + spread * 3); i++) {
      const q = (i - c) / spread; vel[i] += d.r * 26 * (1 - q * q) * Math.exp(-q * q); // důlek a val kolem
    }
    const n = d.r > 13 ? 7 : 3;
    plip(d.r, Math.max(0, Math.min(1, 1 - y / H)));
    for (let i = 0; i < n; i++) spray.push({ x: d.x, y: y - 2, vx: (Math.random() - .5) * 330, vy: -170 - Math.random() * 270, r: d.r * (.13 + Math.random() * .2) });
    if (bubbles.length < 26) bubbles.push({ x: d.x + (Math.random() - .5) * 30, y: y + 30 + Math.random() * 50, r: 2 + Math.random() * 6, p: Math.random() * 6 });
  }
  function step(dt) {
    t += dt;
    if (t > nextDrop && t < FILL - .3) addDrop();
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.hang < 1) { d.hang += dt / d.time; if (d.hang >= 1) d.y = d.r * 1.7; continue; }
      d.v += 2600 * dt; d.y += d.v * dt;
      const s = Math.min(H, surface(d.x));
      if (d.y + d.r * .4 > s) { impact(d, s); drops.splice(i, 1); }
    }
    for (let i = spray.length - 1; i >= 0; i--) {
      const p = spray[i]; p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vy > 0 && p.y > surface(p.x)) spray.splice(i, 1);
    }
    for (const b of bubbles) { b.y -= (34 + b.r * 7) * dt; b.x += Math.sin(t * 5 + b.p) * 14 * dt; }
    for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].y < surface(bubbles[i].x) + 5) bubbles.splice(i, 1);
    for (let i = 0; i < N; i++) { // hladina jako řada pružin
      const l = off[Math.max(0, i - 1)], r = off[Math.min(N - 1, i + 1)];
      vel[i] += ((l + r - 2 * off[i]) * 1500 - off[i] * 26 - vel[i] * 1.9) * dt;
    }
    for (let i = 0; i < N; i++) off[i] = Math.max(-46, Math.min(46, off[i] + vel[i] * dt));
  }

  function wave(color, lift, amp, phase) {
    const y = i => level() + off[i] * (lift ? .55 : 1) - lift + Math.sin(i * .085 + t * 3.2 + phase) * amp;
    cx.fillStyle = color; cx.beginPath(); cx.moveTo(-STEP, H + 80); cx.lineTo(-STEP, y(0));
    for (let i = 0; i < N - 1; i++) cx.quadraticCurveTo(i * STEP, y(i), (i + .5) * STEP, (y(i) + y(i + 1)) / 2);
    cx.lineTo(W + STEP, y(N - 1)); cx.lineTo(W + STEP, H + 80); cx.fill();
  }
  function drop(d) {
    cx.beginPath();
    if (d.hang < 1) { // kapka visí na horní hraně a natahuje se
      const g = d.hang * d.hang, w = d.r * (2.3 - g * .9), h = d.r * (.3 + g * 2.5);
      cx.moveTo(d.x - w, -1); cx.bezierCurveTo(d.x - w * .35, 0, d.x - d.r * 1.15, h, d.x, h);
      cx.bezierCurveTo(d.x + d.r * 1.15, h, d.x + w * .35, 0, d.x + w, -1);
    } else {
      const tail = d.r * (1.7 + Math.min(1.9, d.v / 700)), r = d.r * (1 - Math.min(.16, d.v / 9000));
      cx.arc(d.x, d.y, r, -.35, Math.PI + .35);
      cx.quadraticCurveTo(d.x - r * .72, d.y - r * .95, d.x, d.y - tail);
      cx.quadraticCurveTo(d.x + r * .72, d.y - r * .95, d.x + r * Math.cos(-.35), d.y + r * Math.sin(-.35));
    }
    cx.fill();
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    if (t > .7) wave(LIGHT, 13, 5, 2);
    cx.fillStyle = AMBER; drops.forEach(drop);
    for (const p of spray) { cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
    if (t > .7) wave(AMBER, 0, 3, 0);
    cx.fillStyle = '#ffffff4d';
    for (const b of bubbles) { cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 7); cx.fill(); }
    // logo se na hladině lehce zhoupne
    const box = splash.clientHeight / 2, near = Math.max(0, 1 - Math.abs(level() - box) / 190), m = N >> 1;
    img.style.transform = `translateY(${(off[m] * .35 - 9) * near}px) rotate(${Math.sin(t * 6) * 5 * near}deg)`;
  }

  function finish() { // celá plocha se smrští do oranžového znaku v logu
    if (rush) { rush.g.gain.setTargetAtTime(0, ac.currentTime, .09); rush.f.frequency.setTargetAtTime(180, ac.currentTime, .15); }
    note(720, 190, .6, .13, .3);                                     // stažení plochy
    [523, 784, 1047].forEach((f, i) => note(f, f, .7, .11, .96 + i * .08)); // cinknutí znaku
    setTimeout(() => hush(.2), 2100);
    over = true; splash.style.background = AMBER; cv.remove();
    const mark = [...document.querySelectorAll('.logo i')].find(e => e.offsetWidth);
    if (!mark) { over = false; leave(); return; }
    const b = mark.getBoundingClientRect(), w = innerWidth, h = innerHeight, s = b.width;
    splash.classList.add('drain');
    const a = splash.animate([
      { clipPath: 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)' },
      { clipPath: `inset(${b.top}px ${w - b.right}px ${h - b.bottom}px ${b.left}px round ${s * .1}px ${s * .1}px ${s * .6}px ${s * .1}px)` }
    ], { duration: 750, delay: 260, easing: 'cubic-bezier(.75,0,.2,1)', fill: 'both' });
    a.onfinish = () => splash.remove();
  }

  openSound(); // kde to prohlížeč dovolí, hraje hned od začátku
  let last = performance.now(), rest = 0;
  requestAnimationFrame(function frame(now) {
    if (over) { removeEventListener('resize', resize); return; }
    if (rush) { const q = Math.max(0, Math.min(1, 1 - level() / H)); rush.g.gain.setTargetAtTime(q * .42, ac.currentTime, .08); rush.f.frequency.setTargetAtTime(240 + q * 900, ac.currentTime, .1); }
    rest += Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    while (rest >= 1 / 120) { step(1 / 120); rest -= 1 / 120; }
    draw();
    if (t >= FILL + .15) { removeEventListener('resize', resize); finish(); return; }
    requestAnimationFrame(frame);
  });
};

/* Přechod po výhře: pár kapek a barevná vlna, která přejede přes celou obrazovku a nechá za sebou čisté pozadí (paper). Vrátí funkci, která animaci přeskočí. */
window.playFill = function (cv, color, paper, plip, done) {
  'use strict';
  const FALL = .42, RISE = 1.2, LAG = .38, END = RISE + LAG, cx = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.fillStyle = color;
  const drops = Array.from({ length: 11 }, (_, i) => ({ x: i ? W * (.06 + Math.random() * .88) : W / 2, at: i * .06, r: 9 + Math.random() * 11, hit: false }));
  const level = t => H + 30 - (H + 110) * Math.pow(Math.max(0, Math.min(1, (t - .3) / (RISE - .3))), 1.9);
  let over = false, from = 0;
  const finish = () => { if (over) return; over = true; cx.clearRect(0, 0, W, H); done(); };
  function wave(y, alpha, high, phase, fill = color) {
    cx.fillStyle = fill; cx.globalAlpha = alpha; cx.beginPath(); cx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) cx.lineTo(x, y + Math.sin(x * .013 + phase) * high + Math.sin(x * .029 - phase * 1.4) * high * .45);
    cx.lineTo(W + 12, H); cx.fill(); cx.globalAlpha = 1; cx.fillStyle = color;
  }
  function frame(now) {
    if (over) return;
    from = from || now; const t = (now - from) / 1000, y = level(t);
    if (t >= END) { finish(); return; }
    cx.clearRect(0, 0, W, H);
    for (const p of drops) {
      const k = (t - p.at) / FALL, py = k * k * H; if (k < 0 || p.hit) continue;
      if (py > Math.min(H, y)) { p.hit = true; plip(p.r, Math.min(1, t / RISE)); continue; }
      cx.beginPath(); cx.arc(p.x, py, p.r, -.35, Math.PI + .35); cx.quadraticCurveTo(p.x - p.r * .7, py - p.r, p.x, py - p.r * (1.8 + k * 1.6)); cx.quadraticCurveTo(p.x + p.r * .7, py - p.r, p.x + p.r * .94, py - p.r * .34); cx.fill();
    }
    wave(y - 20, .5, 15, t * 7 + 2); wave(y, 1, 12, t * 8);
    const behind = level(t - LAG); wave(behind - 16, .5, 13, t * 7 + 4, paper); wave(behind, 1, 12, t * 8 + 1, paper);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return finish;
};
