/* Läuft im Seitenkopf, bevor etwas zu sehen ist: alte Adressen weiterleiten und die Sprache bestimmen. */
(function () {
  'use strict';
  var root = document.documentElement, hash = location.hash.slice(1), qs = new URLSearchParams(location.search);
  function go(url) { root.className = 'wartet'; location.replace(url); }
  // Link „Passwort vergessen“ aus der Supabase-Mail landet je nach Einstellung auf der Startseite:
  // dann zur Verwaltungsseite weiter, die das neue Passwort setzt (Anker bleibt nur im Browser).
  if (/(^|&)(type=recovery|error_code=)/.test(hash)) { go('admin.html#' + hash); return; }

  // Werte aus dem QR-Code der App: hinter „#“ (wird nie an einen Server geschickt),
  // ältere App-Versionen schicken sie als ?mac=…&key=… – beides wird gelesen.
  var hs = /(^|&)(mac|key)=/i.test(hash) ? new URLSearchParams(hash) : null;
  function qp(k) { return (hs && hs.get(k)) || qs.get(k) || ''; }

  // Die App verlinkt immer auf die Startseite. Bis 12/2026 war alles eine Seite, #download usw. sind noch im Umlauf.
  if (root.hasAttribute('data-start')) {
    if (qp('mac') || qp('key')) {
      go('playlist.html#mac=' + encodeURIComponent(qp('mac')) + '&key=' + encodeURIComponent(qp('key')) + (qp('lang') ? '&lang=' + encodeURIComponent(qp('lang')) : ''));
      return;
    }
    var alt = { playlist: 'playlist.html', download: 'download.html', hilfe: 'hilfe.html' }[hash.toLowerCase()];
    if (alt) { go(alt + location.search); return; }
  }

  // Reihenfolge: ?lang= aus der App > zuletzt gewählt > Sprache des Browsers > Deutsch
  var CODES = ['de', 'en', 'tr', 'it', 'ro', 'fr', 'es', 'uk', 'el', 'ku', 'hr', 'pl', 'ru', 'ar'];
  function known(l) { return CODES.indexOf(l) >= 0; }
  function norm(l) { l = String(l || '').slice(0, 2).toLowerCase(); return l === 'bs' || l === 'sr' ? 'hr' : l; }
  var lang = norm(qp('lang'));
  if (known(lang)) try { sessionStorage.setItem('lumio.lang', lang); } catch (e) {}
  if (!known(lang)) try { lang = sessionStorage.getItem('lumio.lang') || ''; } catch (e) {}
  if (!known(lang)) lang = norm((navigator.languages && navigator.languages[0]) || navigator.language);
  if (!known(lang)) lang = 'de';
  window.TELVO = { codes: CODES, known: known, lang: lang, mac: qp('mac'), key: qp('key') };

  // MAC und KEY sofort aus der Adresszeile entfernen (Verlauf, Lesezeichen, Bildschirmfotos)
  if (hs || qs.has('mac') || qs.has('key') || qs.has('lang')) history.replaceState(null, '', location.pathname + (hs ? '' : location.hash));

  // Andere Sprache: Seite erst zeigen, wenn die Übersetzung da ist (sonst blitzt Deutsch auf), spätestens nach 2 s
  if (lang !== 'de') { root.className = 'wartet'; setTimeout(function () { root.classList.remove('wartet'); }, 2000); }
})();
