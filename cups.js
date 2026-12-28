/* Poháry v SVG: 12 tvarů × 7 kovů, od druhého kola s vavřínem. Každý má i diamantovou podobu. */
(function () {
  'use strict';
  // [základ, světlo, stín]
  const METALS = [['#ffb627', '#ffe08a', '#d98a00'], ['#b7c244', '#e3eb9c', '#7f8a1f'], ['#f0806c', '#fbc0b5', '#bd4f3c'], ['#4fbf98', '#a9e8d0', '#2b8a69'],
    ['#c3ccd5', '#f1f5f8', '#8e9ba7'], ['#a98bea', '#d8c9fa', '#7656bd'], ['#d08a55', '#efc09a', '#a0602f']];
  const DIAMOND = ['#74cdf2', '#e6f9ff', '#2f93cc'];
  const glint = (x, y, s) => `<path d="M0-8C1-2 2-1 8 0C2 1 1 2 0 8C-1 2-2 1-8 0C-2-1-1-2 0-8Z" transform="translate(${x} ${y}) scale(${s})"/>`;
  const leaf = (x, y, r, s = 1) => `<path d="M0 0C5-6 5-13 0-18C-5-13-5-6 0 0Z" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;
  const star = (cx, cy, R, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return (cx + q * Math.cos(a)).toFixed(1) + ' ' + (cy + q * Math.sin(a)).toFixed(1); }).join('L') + 'Z';
  const ears = 'M36 26H22C20 44 28 54 42 56M84 26H98C100 44 92 54 78 56';
  /* tělo d, volitelně ucha h (čára), ozdoba x(kov), výška stonku od y */
  const FORMS = [
    { d: 'M32 16H88V40C88 62 75 74 60 74S32 62 32 40Z', h: ears, y: 72, x: m => `<path d="${star(60, 41, 14, 6)}" fill="${m[1]}"/>` },
    { d: 'M26 10H94C94 34 82 48 65 52V60H55V52C38 48 26 34 26 10Z', y: 58, x: m => `<path d="M31 20H89" stroke="${m[1]}" stroke-width="4"/>` },
    { d: 'M34 14H86A4 4 0 0 1 90 18V42A30 30 0 0 1 60 72H34A4 4 0 0 1 30 68V18A4 4 0 0 1 34 14Z', y: 70, x: m => `<path d="M42 26H76V40A18 18 0 0 1 58 58H42Z" fill="${m[1]}"/>` },
    { d: 'M18 34H102C100 60 82 72 60 72S20 60 18 34Z', y: 70, x: m => `<g fill="${m[1]}"><circle cx="44" cy="25" r="10"/><circle cx="76" cy="25" r="10"/><circle cx="60" cy="19" r="12"/></g><path d="M18 34H102" stroke="${m[2]}" stroke-width="5" stroke-linecap="round"/>` },
    { d: star(60, 42, 36, 16), y: 60, x: m => `<path d="${star(60, 42, 17, 7.500)}" fill="${m[1]}"/>` },
    { d: 'M44 10H76L70 24C94 34 88 62 68 76H52C32 62 26 34 50 24Z', h: 'M48 16C26 14 24 34 34 42M72 16C94 14 96 34 86 42', y: 74, x: m => `<path d="M34 46C48 54 72 54 86 46M37 56C50 63 70 63 83 56" stroke="${m[1]}" stroke-width="4" fill="none"/>` },
    { d: 'M20 24L42 42L60 12L78 42L100 24L92 74H28Z', y: 72, x: m => `<g fill="${m[1]}"><circle cx="20" cy="22" r="6"/><circle cx="60" cy="11" r="6"/><circle cx="100" cy="22" r="6"/><circle cx="60" cy="58" r="6"/><circle cx="42" cy="59" r="4"/><circle cx="78" cy="59" r="4"/></g>` },
    { d: 'M60 6C70 14 70 24 60 32C50 24 50 14 60 6ZM57 34C44 34 37 27 37 15C50 17 57 24 57 34ZM63 34C76 34 83 27 83 15C70 17 63 24 63 34ZM57 52C44 52 37 45 37 33C50 35 57 42 57 52ZM63 52C76 52 83 45 83 33C70 35 63 42 63 52ZM57 70C44 70 37 63 37 51C50 53 57 60 57 70ZM63 70C76 70 83 63 83 51C70 53 63 60 63 70Z', y: 34, x: m => `<path d="M60 32V80" stroke="${m[2]}" stroke-width="4"/>` },
    { d: 'M60 20A24 24 0 1 1 59.900 20Z', y: 66, x: m => `<g stroke="${m[0]}" stroke-width="6" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M60 12V6" transform="rotate(${a} 60 44)"/>`).join('')}</g><circle cx="60" cy="44" r="13" fill="${m[1]}"/>` },
    { d: 'M60 8C70 15 80 17 92 17C94 44 84 66 60 78C36 66 26 44 28 17C40 17 50 15 60 8Z', y: 74, x: m => `<path d="M60 20C67 25 74 27 82 27C82 46 75 59 60 67C45 59 38 46 38 27C46 27 53 25 60 20Z" fill="${m[1]}"/><path d="M48 44L57 53L73 35" fill="none" stroke="${m[2]}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` },
    { d: 'M38 14H82L100 36L60 78L20 36Z', y: 74, x: m => `<path d="M38 14L48 36L60 14L72 36L82 14M20 36H100M48 36L60 78L72 36" fill="none" stroke="${m[1]}" stroke-width="3" stroke-linejoin="round"/>` },
    { d: 'M58 40C34 42 24 30 32 18C40 8 56 16 58 40ZM62 40C86 42 96 30 88 18C80 8 64 16 62 40ZM58 43C34 41 24 53 32 65C40 75 56 67 58 43ZM62 43C86 41 96 53 88 65C80 75 64 67 62 43Z', y: 42, x: m => `<circle cx="60" cy="41.500" r="7" fill="${m[1]}"/>` }
  ];
  let uid = 0;
  /* i = pořadí poháru od 0; dia = diamantový; off = ještě nezískaný (jen obrys) */
  function svg(i, dia = false, off = false) {
    const f = FORMS[i % FORMS.length], round = Math.floor(i / FORMS.length), m = off ? ['currentColor', 'none', 'none'] : dia ? DIAMOND : METALS[(i + round * 3) % METALS.length], id = 'cup' + uid++;
    const plate = (i + 1) * 25;
    const stem = `<path d="M55 ${f.y}H65V88C65 94 72 97 78 100H42C48 97 55 94 55 88Z" fill="${off ? 'currentColor' : m[2]}"/>`;
    const base = `<path d="M34 100H86A3 3 0 0 1 89 103V122H31V103A3 3 0 0 1 34 100Z" fill="${off ? 'currentColor' : dia ? '#1f3f5c' : '#4a3a33'}"/>`;
    const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 124" aria-hidden="true"`;
    if (off) return `${open} class="nocup">${stem}${f.h ? `<path d="${f.h}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>` : ''}<path d="${f.d}" fill="currentColor"/>${base}</svg>`;
    const wreath = round ? `<g fill="${dia ? '#5fb4dc' : '#6fae5c'}">${[[26, 92, -78], [15, 78, -48], [9, 62, -24], [8, 45, -4]].map(([x, y, r]) => leaf(x, y, r, .85) + leaf(120 - x, y, -r, .85)).join('')}</g>` : '';
    return `${open}>${wreath}<clipPath id="${id}"><path d="${f.d}"/></clipPath>${stem}` +
      (f.h ? `<path d="${f.h}" fill="none" stroke="${m[2]}" stroke-width="6" stroke-linecap="round"/>` : '') +
      `<path d="${f.d}" fill="${m[0]}"/><g clip-path="url(#${id})"><path d="M66 0H120V90H66Z" fill="${m[2]}" opacity=".32"/><path d="M34 0H42V90H34Z" fill="#fff" opacity=".35"/>${dia ? '<path d="M12 60L60 0H74L20 74Z" fill="#fff" opacity=".3"/><path d="M52 90L104 14V34L66 90Z" fill="#fff" opacity=".22"/>' : ''}</g>${f.x(m)}` +
      (dia ? `<g fill="#fff" stroke="#2f93cc" stroke-width=".8">${glint(27, 13, 1)}${glint(95, 27, .75)}${glint(89, 70, .9)}</g>` : '') +
      `${base}<path d="M44 105H76V113A5 5 0 0 1 71 118H44Z" fill="${m[0]}"/><text x="59" y="115.500" text-anchor="middle" font-family="Outfit,sans-serif" font-size="10.500" font-weight="700" fill="#333">${plate}</text></svg>`;
  }
  window.Cups = { svg, kinds: FORMS.length, each: 25 };
})();
