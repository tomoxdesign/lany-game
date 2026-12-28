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
  /* Poháry pro speciální kola: skrytá čísla mají otazníky, hadi přírodu, tečky barvy a spojování. */
  const ask = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"><path d="M-8-7C-8-18 9-18 9-7C9 0 0-1 0 7"/><path d="M0 15V15.100"/></g>`;
  const SPECIAL = {
    hidden: [
      { d: 'M60 10A32 32 0 1 1 59.900 10Z', y: 70, x: m => `<circle cx="60" cy="42" r="23" fill="${m[1]}"/>${ask(60, 42, 1, m[2])}` },
      { d: 'M60 8L94 25V59L60 76L26 59V25Z', y: 70, x: m => `<path d="M26 25L60 42L94 25M60 42V76" fill="none" stroke="${m[1]}" stroke-width="3" stroke-linejoin="round"/>${ask(43, 47, .75, m[1])}${ask(77, 47, .75, m[1])}` },
      { d: 'M24 20H96A4 4 0 0 1 100 24V68A4 4 0 0 1 96 72H24A4 4 0 0 1 20 68V24A4 4 0 0 1 24 20Z', y: 70, x: m => `<path d="M22 24L60 50L98 24" fill="none" stroke="${m[1]}" stroke-width="4" stroke-linejoin="round"/><circle cx="60" cy="50" r="13" fill="${m[2]}"/>${ask(60, 49.500, .5, m[1])}` },
      { d: 'M60 6A20 20 0 0 1 66 45V52H76V60H66V66H80V75H54V45A20 20 0 0 1 60 6Z', y: 72, x: m => `<circle cx="60" cy="26" r="9" fill="${m[1]}"/>` },
      { d: 'M16 44C30 22 46 16 60 16S90 22 104 44C90 66 74 72 60 72S30 66 16 44Z', y: 70, x: m => `<circle cx="60" cy="44" r="19" fill="${m[1]}"/><circle cx="60" cy="44" r="13" fill="${m[2]}"/>${ask(60, 43, .52, '#fff')}` },
      { d: 'M24 40C24 22 34 14 46 14H74C86 14 96 22 96 40V74H24Z', y: 72, x: m => `<path d="M24 42H96" stroke="${m[2]}" stroke-width="5"/><path d="M50 34H70V56A10 10 0 0 1 60 60A10 10 0 0 1 50 56Z" fill="${m[1]}"/>${ask(60, 46, .5, m[2])}` }],
    snake: [
      { d: 'M30 14H90C90 34 86 46 78 55C72 62 68 67 66 75H54C52 67 48 62 42 55C34 46 30 34 30 14Z', h: 'M33 22H20C17 39 26 50 41 52M87 22H100C103 39 94 50 79 52', y: 73, x: m => `<path d="M60 22C72 30 73 44 60 55C47 44 48 30 60 22Z" fill="${m[1]}"/><path d="M60 33V62" stroke="${m[2]}" stroke-width="3.500" stroke-linecap="round"/>` },
      { d: 'M56 6H64V14C82 15 95 23 95 35A5 5 0 0 1 90 40H87C86 58 75 70 60 78C45 70 34 58 33 40H30A5 5 0 0 1 25 35C25 23 38 15 56 14Z', y: 72, x: m => `<path d="M56 6H64V14C82 15 95 23 95 35A5 5 0 0 1 90 40H30A5 5 0 0 1 25 35C25 23 38 15 56 14Z" fill="${m[2]}"/><path d="M37 31H37.100M52 31H52.100M68 31H68.100M83 31H83.100M45 23H45.100M60 23H60.100M75 23H75.100" stroke="${m[1]}" stroke-width="5" stroke-linecap="round"/>` },
      { d: 'M60 27C70 18 96 20 94 45C92 65 78 79 68 77C63 76 57 76 52 77C42 79 28 65 26 45C24 20 50 18 60 27ZM63 17C68 6 80 3 91 7C87 18 75 23 63 17Z', y: 74, x: m => `<path d="M60 28C59 20 61 14 65 9" fill="none" stroke="${m[2]}" stroke-width="5" stroke-linecap="round"/><path d="M63 17C68 6 80 3 91 7C87 18 75 23 63 17Z" fill="${m[1]}"/><path d="M37 49C36 40 40 35 47 33" fill="none" stroke="${m[1]}" stroke-width="6" stroke-linecap="round"/>` },
      { d: 'M60 4C86 20 95 43 85 60C79 70 69 75 60 77C51 75 41 70 35 60C25 43 34 20 60 4Z', y: 74, x: m => `<path d="M60 20V74M60 38L74 28M60 38L46 28M60 53L78 41M60 53L42 41M60 67L77 55M60 67L43 55" fill="none" stroke="${m[1]}" stroke-width="4" stroke-linecap="round"/>` },
      { d: 'M60 4C72 22 89 35 89 50A29 29 0 0 1 31 50C31 35 48 22 60 4Z', y: 72, x: m => `<path d="M60 26C67 36 76 43 76 52A16 16 0 0 1 44 52C44 43 53 36 60 26Z" fill="${m[1]}"/><path d="M67 52A8 8 0 0 1 60 60" fill="none" stroke="${m[2]}" stroke-width="4" stroke-linecap="round"/>` },
      { d: 'M60 8C66 14 70 20 72 27C78 19 85 15 93 13C97 47 88 73 60 76C32 73 23 47 27 13C35 15 42 19 48 27C50 20 54 14 60 8Z', y: 73, x: m => `<path d="M60 18C75 34 75 54 60 70C45 54 45 34 60 18Z" fill="${m[1]}"/><path d="M60 40V60" stroke="${m[2]}" stroke-width="4" stroke-linecap="round"/>` }],
    dots: [
      { d: 'M60 12C88 12 104 28 102 46C100 60 86 58 78 58C70 58 72 66 70 71C68 76 60 77 52 75C30 71 18 58 18 42C18 24 36 12 60 12Z', y: 72, x: m => `<g fill="${m[1]}"><circle cx="38" cy="36" r="7"/><circle cx="58" cy="25" r="7"/><circle cx="80" cy="32" r="7"/></g><circle cx="38" cy="55" r="7" fill="${m[2]}"/>` },
      { d: 'M60 10A32 32 0 1 1 59.900 10Z', y: 70, x: m => `<path d="M34 28C52 24 74 34 86 54M29 42C46 36 66 48 74 68M46 15C64 18 82 28 90 40M36 62C44 44 62 22 80 20" fill="none" stroke="${m[1]}" stroke-width="4" stroke-linecap="round"/>` },
      { d: 'M28 10H48V42A12 12 0 0 0 72 42V10H92V42A32 32 0 0 1 28 42Z', y: 70, x: m => `<path d="M28 10H48V24H28ZM72 10H92V24H72Z" fill="${m[1]}"/>` },
      { d: 'M14 66A46 46 0 0 1 106 66V74H14Z', y: 72, x: m => `<path d="M27 74V66A33 33 0 0 1 93 66V74" fill="none" stroke="${m[1]}" stroke-width="7"/><path d="M41 74V66A19 19 0 0 1 79 66V74" fill="none" stroke="${m[2]}" stroke-width="7"/>` },
      { d: 'M60 6L96 27V59L60 78L24 59V27Z', y: 72, x: m => `<path d="M42 32L58 24L78 35L66 48L74 62L46 56" fill="none" stroke="${m[2]}" stroke-width="3.500" stroke-linejoin="round"/><g fill="${m[1]}"><circle cx="42" cy="32" r="5.500"/><circle cx="58" cy="24" r="5.500"/><circle cx="78" cy="35" r="5.500"/><circle cx="66" cy="48" r="5.500"/><circle cx="74" cy="62" r="5.500"/><circle cx="46" cy="56" r="5.500"/></g>` },
      { d: 'M60 20C82 20 94 34 94 50C94 66 80 76 60 76S26 66 26 50C26 34 38 20 60 20Z', h: 'M50 20C48 12 43 8 37 8M70 20C72 12 77 8 83 8', y: 74, x: m => `<path d="M38 27C44 18 76 18 82 27C76 34 44 34 38 27Z" fill="${m[2]}"/><path d="M60 32V76" stroke="${m[2]}" stroke-width="4"/><g fill="${m[1]}"><circle cx="43" cy="44" r="6"/><circle cx="77" cy="44" r="6"/><circle cx="47" cy="62" r="5"/><circle cx="73" cy="62" r="5"/></g>` }]
  };
  const DOTS = { dots: ['#2d5f9e', '#1e4272'], hidden: ['#57407c', '#3a2b57'], snake: ['#2f6b4f', '#1f4a36'] }; // podstavce
  /* Medaile za speciální kola: metal 0 bronz, 1 stříbro, 2 zlato, 3 diamant */
  function medal(track, metal, off) {
    const m = off ? ['currentColor', 'var(--soft)', 'var(--soft)'] : [METALS[6], METALS[4], METALS[0], DIAMOND][metal], r = off ? 'currentColor' : DOTS[track][0];
    const mark = track === 'hidden' ? ask(30, 40, .72, m[2]) : track === 'dots' ? `<path d="M23 34H37V46H23" fill="none" stroke="${m[2]}" stroke-width="2.500"/><g fill="${m[2]}"><circle cx="23" cy="34" r="4"/><circle cx="37" cy="34" r="4"/><circle cx="37" cy="46" r="4"/><circle cx="23" cy="46" r="4"/></g>` : `<path d="M30 29C39 35 39 44 30 50C21 44 21 35 30 29Z" fill="${m[2]}"/><path d="M30 37V52" stroke="${off ? m[2] : m[1]}" stroke-width="2"/>`;
    return `<svg viewBox="0 0 60 62" aria-hidden="true"${off ? ' class="nocup"' : ''}><path d="M14 2H27L34 22H22Z" fill="${r}"/><path d="M46 2H33L26 22H38Z" fill="${r}" opacity=".8"/><circle cx="30" cy="40" r="20" fill="${m[0]}"/><circle cx="30" cy="40" r="15" fill="${m[1]}"/>${mark}</svg>`;
  }
  let uid = 0;
  const laurel = color => `<g fill="${color}">${[[26, 92, -78], [15, 78, -48], [9, 62, -24], [8, 45, -4]].map(([x, y, r]) => leaf(x, y, r, .85) + leaf(120 - x, y, -r, .85)).join('')}</g>`;
  /* i = pořadí poháru od 0; dia = diamantový; off = ještě nezískaný (jen obrys) */
  function svg(i, dia = false, off = false, track = 'main') {
    const forms = SPECIAL[track] || FORMS, f = forms[i % forms.length], round = Math.floor(i / forms.length), rule = f.r ? ` fill-rule="${f.r}" clip-rule="${f.r}"` : '', m = off ? ['currentColor', 'none', 'none'] : dia ? DIAMOND : METALS[(i + round * 3) % METALS.length], id = 'cup' + uid++;
    const plate = (i + 1) * 25;
    const stem = `<path d="M55 ${f.y}H65V88C65 94 72 97 78 100H42C48 97 55 94 55 88Z" fill="${off ? 'currentColor' : m[2]}"/>`;
    const base = `<path d="M34 100H86A3 3 0 0 1 89 103V122H31V103A3 3 0 0 1 34 100Z" fill="${off ? 'currentColor' : dia ? '#1f3f5c' : DOTS[track] ? DOTS[track][0] : '#4a3a33'}"/>`;
    const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 124" aria-hidden="true"`;
    if (off) return `${open} class="nocup">${stem}${f.h ? `<path d="${f.h}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>` : ''}<path d="${f.d}"${rule} fill="currentColor"/>${base}</svg>`;
    const wreath = round ? laurel(dia ? '#5fb4dc' : '#6fae5c') : '';
    return `${open}>${wreath}<clipPath id="${id}"><path d="${f.d}"${rule}/></clipPath>${stem}` +
      (f.h ? `<path d="${f.h}" fill="none" stroke="${m[2]}" stroke-width="6" stroke-linecap="round"/>` : '') +
      `<path d="${f.d}"${rule} fill="${m[0]}"/><g clip-path="url(#${id})"><path d="M66 0H120V90H66Z" fill="${m[2]}" opacity=".32"/><path d="M34 0H42V90H34Z" fill="#fff" opacity=".35"/>${dia ? '<path d="M12 60L60 0H74L20 74Z" fill="#fff" opacity=".3"/><path d="M52 90L104 14V34L66 90Z" fill="#fff" opacity=".22"/>' : ''}</g>${f.x(m)}` +
      (dia ? `<g fill="#fff" stroke="#2f93cc" stroke-width=".8">${glint(27, 13, 1)}${glint(95, 27, .75)}${glint(89, 70, .9)}</g>` : '') +
      `${base}<path d="M44 105H76V113A5 5 0 0 1 71 118H44Z" fill="${m[0]}"/><text x="59" y="115.500" text-anchor="middle" font-family="Outfit,sans-serif" font-size="10.500" font-weight="700" fill="#333">${plate}</text></svg>`;
  }
  window.Cups = { svg, medal, each: 25 };
})();
