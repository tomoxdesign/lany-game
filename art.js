/* Ikony hry. Znak „pole“ (jeden velký oblý roh) vychází z písmene D v logu tomoxdesign. */
(function () {
  const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const grid = n => { let o = ''; const s = 20 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o += `<rect x="${2 + x * s + .5}" y="${2 + y * s + .5}" width="${s - 1}" height="${s - 1}" rx="1"/>`; return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${o}</svg>`; };
  window.Art = {
    ages: { kids: grid(2), teen: grid(3), adult: grid(5) },
    icons: {
      home: I('<path d="M4 11l8-7 8 7M6.500 9.500V19h11V9.500"/>'),
      undo: I('<path d="M9 5L4 10l5 5M4 10h9a5 5 0 010 10h-2"/>'),
      trash: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
      bulb: I('<path d="M9.500 18h5M10.500 21h3M9.500 15a6 6 0 115 0z"/>'),
      gear: I('<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.600"/><circle cx="9" cy="17" r="2.600"/>'),
      lock: I('<rect x="6" y="11" width="12" height="8" rx="1.500"/><path d="M8.500 11V8.500a3.500 3.500 0 017 0V11"/>'),
      crown: '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 7l5 4L12 4l4.500 7 5-4-1.700 9H4.200zM4.200 18h15.600v2.500H4.200z" fill="currentColor" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v7a9 9 0 01-9 9H4z" fill="currentColor"/></svg>',
      hand: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 36V10a4 4 0 018 0v16l17 4c5 1 7 4 6 9l-3 13c-1 5-4 7-8 7H28c-4 0-6-1-8-4L8 43c-3-5 5-11 10-7z" fill="#fff" stroke="#17142f" stroke-width="2.500" stroke-linejoin="round"/></svg>'
    }
  };
})();
