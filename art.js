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
      barn: I('<path d="M3.500 10.500L12 4l8.500 6.500M5.500 9.500V20h13V9.500M9 20v-6.500h6V20M9 13.500l6 6.500M15 13.500L9 20"/>'),
      hammer: I('<path d="M14 6l4 4M5 21l9.500-9.500M10 5.500L13.500 2l8.500 8.500-3.500 3.500z"/>'),
      move: I('<path d="M12 3v18M3 12h18M12 3L9 6M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'), crate: I('<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8M7.500 5.500l9 5"/>'), fence: I('<path d="M5 21V6l2-2 2 2v15M15 21V6l2-2 2 2v15M2 10h20M2 16h20"/>'),
      turn: I('<path d="M20 12a8 8 0 11-2.500-5.800M20 3v4.500h-4.500"/>'),
      land: I('<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6"/>'),
      basket: I('<path d="M3 10h18l-2 10H5zM7 10l4-6M17 10l-4-6M9.500 13.500v3M14.500 13.500v3"/>'),
      sprout: I('<path d="M12 21v-9M12 13c0-4-3-6-8-6 0 4 3 6 8 6zM12 11c0-4 3-6 8-6 0 4-3 6-8 6z"/>'),
      up: I('<path d="M12 19V6M6 11.500L12 5.500l6 6"/>'),
      check: I('<path d="M4.500 12.500l5 5L19.500 7"/>'),
      flame: I('<path d="M12 21a6.500 6.500 0 006.500-6.500c0-4.500-3.500-6-4.500-11-3 2-4.500 4.500-4.300 7.500-1.200-.5-1.700-1.500-1.900-2.500C6.300 10.500 5.500 12.500 5.500 14.500A6.500 6.500 0 0012 21z"/>'),
      close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
      again: I('<path d="M19 12a7 7 0 11-2.200-5.100M19 4v4.500h-4.500"/>'),
      skip: I('<path d="M5 5l8 7-8 7zM18 5v14"/>'),
      clock: I('<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>'),
      moves: I('<path d="M5 19L19 5M12.500 5H19v6.500M5 12.500V19h6.500"/>'),
      coin: '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e09000"/><circle cx="12" cy="12" r="7.800" fill="#ffc53d"/><path d="M8.500 8.500h7v3.200a3.800 3.800 0 01-3.800 3.800H8.500z" fill="#a86200"/></svg>',
      lock: I('<rect x="6" y="11" width="12" height="8" rx="1.500"/><path d="M8.500 11V8.500a3.500 3.500 0 017 0V11"/>'),
      crown: '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 7l5 4L12 4l4.500 7 5-4-1.700 9H4.200zM4.200 18h15.600v2.500H4.200z" fill="currentColor" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/></svg>',
      cup: I('<path d="M7 4h10v6a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 15v4M8 20h8"/>'),
      share: I('<circle cx="6" cy="12" r="2.500"/><circle cx="17" cy="6" r="2.500"/><circle cx="17" cy="18" r="2.500"/><path d="M8.300 10.800l6.400-3.600M8.300 13.200l6.400 3.600"/>'),
      cal: I('<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>'),
      flag: I('<path d="M6 21V4h12l-3 4.500L18 13H6"/>').replace('<svg', '<svg class="flag"'),
      bolt: I('<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>'),
      grid: I('<path d="M4 4h16v16H4zM4 11h9M13 4v16M13 14h7"/>'),
      medal: I('<circle cx="12" cy="15" r="5.500"/><path d="M9 10L6 3h4l2 5 2-5h4l-3 7"/>'),
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v7a9 9 0 01-9 9H4z" fill="currentColor"/></svg>',
      hand: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 36V10a4 4 0 018 0v16l17 4c5 1 7 4 6 9l-3 13c-1 5-4 7-8 7H28c-4 0-6-1-8-4L8 43c-3-5 5-11 10-7z" fill="#fff" stroke="#17142f" stroke-width="2.500" stroke-linejoin="round"/></svg>'
    }
  };
})();
