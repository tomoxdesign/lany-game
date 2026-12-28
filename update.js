/* Aktualizace aplikace pro Android: při startu se zeptá GitHubu na nejnovější vydání, stáhne ho a předá instalátoru.
   Síť obstarává Updater.java. Web a hra nainstalovaná z prohlížeče se aktualizují samy (sw.js). */
'use strict';
let updVersion = null, updBusy = false;
function updTexts() {
  if (!updVersion) return;
  for (const id of ['update', 'update2']) { $(id).hidden = false; $(id).textContent = t('update', { v: updVersion }); }
  $('updTitle').textContent = t('updTitle', { v: updVersion });
}
function openUpdate() {
  updTexts(); if (!updBusy) $('updText').textContent = t('updText', { v: VERSION });
  $('updDlg').showModal();
}
/* Volá aplikace: found (číslo verze), progress (procenta), ready, failed. */
function onUpdate(state, value) {
  if (state === 'found') {
    updVersion = value; updTexts();
    if (S.updSeen === value) return; // okno vyskočí pro každou verzi jednou, tlačítko zůstává
    const wait = setInterval(() => { // až po úvodní animaci a jen na mapě
      if ($('splash') || $('home').hidden || document.querySelector('dialog[open]')) return;
      clearInterval(wait); S.updSeen = value; save(); openUpdate();
    }, 400);
    return;
  }
  updBusy = state === 'progress'; $('updGo').disabled = updBusy;
  $('updText').textContent = t({ progress: 'updLoad', ready: 'updReady', failed: 'updFail' }[state], { n: value });
}
$('update').onclick = $('update2').onclick = openUpdate;
$('updGo').onclick = () => { onUpdate('progress', 0); LanyApp.update(); };
$('settings').addEventListener('close', updTexts); // jazyk se mění v nastavení
if (window.LanyApp && LanyApp.checkUpdate) LanyApp.checkUpdate();
