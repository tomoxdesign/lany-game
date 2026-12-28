/* Instalace z prohlížeče: tlačítko „Instalovat jako aplikaci“ a hraní bez internetu (sw.js). V APK a v souboru z disku se nic neděje. */
'use strict';
(() => {
  if (window.LanyApp || !window.isSecureContext || !/^https?:$/.test(location.protocol)) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  const buttons = [$('install'), $('install2')], ua = navigator.userAgent;
  const installed = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPad se hlásí jako Mac
  const manual = ios ? 'installIos' : /Android/.test(ua) && /Firefox/.test(ua) ? 'installMenu' : null; // tyhle prohlížeče instalaci tlačítkem neumí, ukáže se návod
  let ask = null;
  const refresh = () => buttons.forEach(b => { b.hidden = installed || !(ask || manual); });

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; refresh(); });
  addEventListener('appinstalled', () => { ask = null; refresh(); });
  buttons.forEach(b => {
    b.onclick = () => {
      if (ask) { const e = ask; ask = null; refresh(); e.prompt(); return; } // výzva jde použít jen jednou, prohlížeč pak případně pošle novou
      $('installText').replaceChildren(...t(manual).map(s => { const e = document.createElement('li'); e.textContent = s; return e; }));
      $('installDlg').showModal();
    };
  });
  refresh();
})();
