/* Telvo-Webseite – Sprachen, Downloads, Kundenportal (Playlists per MAC + KEY), Hilfe & Support.
   Fünf Seiten teilen sich dieses Skript; jeder Teil läuft nur, wenn seine Seite geladen ist ($('viewMain') …). */
(function () {
  'use strict';
  var T0 = window.TELVO;
  if (!T0) return;   // start.js leitet gerade weiter
  var API ='https://oofzhklrbrpxjoicwbsf.supabase.co/rest/v1/rpc/';
  var KEY = 'sb_publishable_cx6n8buREFat_yE7kKW6FA_SnMsOQX7';
  // Support-Adresse für Besucher ohne App (z. B. 'support@lumio-player.de'). Leer = Kontakt-Kasten bleibt ausgeblendet.
  var CONTACT_EMAIL = 'support@telvoplayer.de';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Häufige Fragen (Deutsch ist die Grundsprache, Übersetzungen unten) ---------- */
  var FAQ = [
    ['Wie installiere ich die App auf Fire TV oder einer Android-Box?', [
      'Installiere aus dem App-Store die kostenlose App „Downloader“ und öffne sie.',
      'Gib dort den Code 5619512 ein (oder die Adresse telvoplayer.de/app). Der Download startet von selbst, danach auf „Installieren“ drücken.',
      'Fire TV fragt beim ersten Mal nach einer Erlaubnis: unter Einstellungen → Mein Fire TV → Entwickleroptionen → „Apps unbekannter Herkunft installieren“ für Downloader einschalten. Fehlen die Entwickleroptionen, unter Mein Fire TV → Info 7-mal auf den Gerätenamen drücken.']],
    ['Wo finde ich MAC-Adresse und KEY?', [
      'Öffne Telvo Player auf deinem Fernseher oder Handy. MAC und KEY stehen auf der Willkommensseite und unter Einstellungen → Profil.',
      'Ist noch keine Playlist eingerichtet, zeigt die App beides groß auf dem Startbildschirm, zusammen mit einem QR-Code. Scannst du ihn mit dem Handy, öffnet sich diese Seite mit allem schon ausgefüllt.']],
    ['Meine Playlist erscheint nicht in der App', [
      'Die App fragt alle 30 Sekunden nach neuen Playlists, solange sie geöffnet und mit dem Internet verbunden ist. Warte kurz oder starte die App neu.',
      'Prüfe, ob MAC und KEY hier genau mit denen in der App übereinstimmen. Jedes Gerät hat eigene Werte.']],
    ['In der App steht „Anmeldung abgelehnt“', [
      'Dein Anbieter lässt den Zugang gerade nicht herein. Meist ist er abgelaufen, oder Benutzername und Passwort stimmen nicht mehr.',
      'Frag bei deinem Anbieter nach, ob der Zugang noch läuft. Hast du neue Daten bekommen, trage sie hier unter „Playlist“ ein.']],
    ['Das Bild ruckelt oder bleibt hängen', [
      'Meist liegt es an der Internetverbindung oder am Server der Playlist. Ein Netzwerkkabel statt WLAN hilft beim Fernseher oft spürbar.',
      'Viele Zugänge erlauben nur eine Verbindung gleichzeitig. Läuft derselbe Zugang auf einem zweiten Gerät, bricht das Bild ab.']],
    ['Was ist der Unterschied zwischen M3U und Xtream?', [
      'Ein M3U-Link ist eine einzelne Adresse mit allen Sendern. Xtream Codes besteht aus Server-Adresse, Benutzername und Passwort.',
      'Wenn du beides hast, nimm Xtream: Kategorien laden schneller und Filme und Serien bekommen Beschreibungen, Cover und Staffeln.']],
    ['Gehen Favoriten verloren, wenn ich eine Playlist bearbeite?', [
      'Nein. Beim Bearbeiten bleibt die Playlist dieselbe – Favoriten und „Weiterschauen“ bleiben in der App erhalten. Nur beim Löschen werden sie mit entfernt.']],
    ['Sind meine Zugangsdaten sicher?', [
      'Alle Daten werden verschlüsselt übertragen. Abrufen kann sie nur, wer MAC-Adresse und KEY deines Geräts kennt. Nach 20 falschen Versuchen wird das Gerät für eine Stunde gesperrt.',
      'Gib MAC und KEY deshalb nicht an Fremde weiter.']],
    ['Woher bekomme ich Sender?', [
      'Telvo ist nur der Player und enthält keine Sender oder Inhalte. Die Playlist bringst du selbst mit.']],
    ['In der App steht „Der Stream ist nicht erreichbar“', [
      'Geht nur ein einzelner Sender nicht, liegt es meist am Anbieter. Versuche es später noch einmal.',
      'Geht gar kein Sender, drücke in der App oben auf „Playlist aktualisieren“. Bei Xtream hilft oft auch ein anderes Format: Einstellungen → Erweitert → Live-Stream-Format, dort zwischen HLS und MPEG-TS wechseln.']],
    ['In der App steht „Das Video konnte nicht abgespielt werden“', [
      'Versuche zuerst einen anderen Film. Geht der, kommt dein Gerät mit dem Format des ersten nicht zurecht.',
      'Auf Fire TV und Android kannst du ihn dann mit einer anderen App wie VLC öffnen: Einstellungen → Geräte & Verbindungen → Externer Player.']]
  ];

  var DL_FAQ = [
    ['Android blockiert die Installation', [
      'Beim ersten Mal fragt Android nach einer Erlaubnis. Tippe auf „Einstellungen“ und erlaube „Aus dieser Quelle installieren“ für deinen Browser oder für Downloader. Danach geht die Installation weiter.',
      'Erscheint „App nicht installiert“, ist noch eine ältere Telvo-Version drauf. Deinstalliere sie einmal und installiere dann neu.']],
    ['Windows meldet „Der Computer wurde durch Windows geschützt“', [
      'Das erscheint bei neuen Programmen, die Windows noch nicht kennt. Klicke auf „Weitere Informationen“ und dann auf „Trotzdem ausführen“.',
      'Danach findest du Telvo Player im Startmenü und auf dem Desktop.']],
    ['Der Mac öffnet die App nicht', [
      'Öffne die heruntergeladene Datei und ziehe Telvo Player in den Ordner „Programme“.',
      'Meldet der Mac beim ersten Start, dass die App nicht überprüft werden kann: Systemeinstellungen → Datenschutz & Sicherheit → ganz unten „Dennoch öffnen“ wählen. Das ist nur einmal nötig.',
      'Steht dort, die App sei „beschädigt“: Programm „Terminal“ öffnen, xattr -cr "/Applications/Telvo Player.app" eingeben und Enter drücken. Danach startet die App normal.']],
    ['Wie bekomme ich Updates?', [
      'Lade die App hier einfach erneut herunter und installiere sie über die alte Version. Die Links liefern immer die neueste Version.',
      'Playlists, Favoriten und Einstellungen bleiben dabei erhalten.']]
  ];

  /* ---------- Sprachen: dieselben 14 wie in der App ----------
     Deutsch ist die Grundsprache (steht direkt im HTML). Jede andere Sprache liegt in assets/i18n/<code>.js
     und wird erst geladen, wenn sie gebraucht wird. Reihenfolge: T0.codes in start.js (Erays Wahl 26.12.2026). */
  var NAMES = { de: 'Deutsch', en: 'English', tr: 'Türkçe', it: 'Italiano', ro: 'Română', fr: 'Français', es: 'Español', uk: 'Українська',
    el: 'Ελληνικά', ku: 'Kurdî', hr: 'Bos/Hrv/Srp', pl: 'Polski', ru: 'Русский', ar: 'العربية' };
  var LOCALES = { de: 'de-DE', en: 'en-GB', tr: 'tr-TR', pl: 'pl-PL', ru: 'ru-RU', ar: 'ar-u-nu-latn', uk: 'uk-UA', ro: 'ro-RO', it: 'it-IT', el: 'el-GR', ku: 'ku', hr: 'hr-HR', es: 'es-ES', fr: 'fr-FR' };
  var RTL = { ar: 1 };
  var known = T0.known, lang = 'de';
  function dict() { var all = window.LUMIO_I18N || {}; return lang !== 'de' ? all[lang] : null; }
  function tr(s) { var d = dict(); return d && d[s] != null ? d[s] : s; }
  var docTitle = document.title.split(' – ');

  // Lädt die Sprachdatei (einmal) und ruft dann done() auf. Fehlt sie, bleibt es bei Deutsch.
  var langLoading = {};
  function loadLang(l, done) {
    if (l === 'de' || (window.LUMIO_I18N && window.LUMIO_I18N[l])) { done(true); return; }
    if (langLoading[l]) { langLoading[l].push(done); return; }
    langLoading[l] = [done];
    var sc = document.createElement('script');
    sc.src = 'assets/i18n/' + l + '.js';
    function fin(ok) { var cbs = langLoading[l]; delete langLoading[l]; cbs.forEach(function (cb) { cb(ok); }); }
    sc.onload = function () { fin(!!(window.LUMIO_I18N && window.LUMIO_I18N[l])); };
    sc.onerror = function () { sc.parentNode && sc.parentNode.removeChild(sc); fin(false); };
    document.head.appendChild(sc);
  }
  function setLang(l, remember) {
    if (!known(l)) l = 'de';
    if (remember) try { sessionStorage.setItem('lumio.lang', l); } catch (e) {}
    loadLang(l, function (ok) { lang = ok ? l : 'de'; applyLang(); });
  }

  function buildFaq(box, list) {
    var open = {};
    Array.prototype.forEach.call(box.querySelectorAll('details'), function (d, i) { if (d.open) open[i] = 1; });
    box.textContent = '';
    list.forEach(function (f, i) {
      var d = document.createElement('details');
      d.setAttribute('name', 'faq');   // gleicher Name = der Browser hält immer nur eine Frage offen
      if (open[i]) d.open = true;
      var s = document.createElement('summary'); s.textContent = tr(f[0]);
      var a = document.createElement('div'); a.className = 'a';
      f[1].forEach(function (p) { var el = document.createElement('p'); el.textContent = tr(p); a.appendChild(el); });
      d.appendChild(s); d.appendChild(a); box.appendChild(d);
    });
  }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function applyLang() {
    var root = document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', RTL[lang] ? 'rtl' : 'ltr');
    document.title = docTitle.length > 1 ? tr(docTitle[0]) + ' – ' + docTitle[1] : docTitle[0];
    each('[data-t]', function (el) {
      if (!el.hasAttribute('data-k')) el.setAttribute('data-k', el.textContent.trim());
      el.textContent = tr(el.getAttribute('data-k'));
    });
    each('[data-tp]', function (el) {
      if (!el.hasAttribute('data-kp')) el.setAttribute('data-kp', el.placeholder);
      el.placeholder = tr(el.getAttribute('data-kp'));
    });
    // Beschriftungen, die man nicht sieht: Bildtext (alt) oder Name eines Zeichen-Knopfs
    each('[data-ta]', function (el) {
      var a = el.tagName === 'IMG' ? 'alt' : 'aria-label';
      if (!el.hasAttribute('data-ka')) el.setAttribute('data-ka', el.getAttribute(a));
      el.setAttribute(a, tr(el.getAttribute('data-ka')));
    });
    paintLangPicker();
    if ($('faq1')) { buildFaq($('faq1'), [FAQ[0], FAQ[1], FAQ[5]]); buildFaq($('faq2'), [FAQ[2], FAQ[3], FAQ[9], FAQ[10], FAQ[4]]); buildFaq($('faq3'), [FAQ[8], FAQ[6], FAQ[7]]); }
    if ($('homeFaq')) buildFaq($('homeFaq'), [FAQ[8], FAQ[5], FAQ[7], FAQ[6]]);   // Sender, M3U/Xtream, Sicherheit, Favoriten
    if ($('plFaq')) buildFaq($('plFaq'), [FAQ[1], FAQ[5], FAQ[2], FAQ[7]]);   // MAC und KEY, M3U/Xtream, erscheint nicht, Sicherheit
    if ($('dlFaq')) { buildFaq($('dlFaq'), DL_FAQ); paintReleases(); }
    if ($('viewKontakt') && repaintPortal) repaintPortal();
    if ($('viewMain')) { $('showPass').textContent = tr($('pass').type === 'password' ? 'Anzeigen' : 'Verbergen'); if (device && repaintPortal) repaintPortal(); }
    root.classList.remove('wartet');
  }

  /* ---------- Sprachauswahl: Flagge mit Pfeil, Liste erst nach Klick ---------- */
  var langBtn = $('langBtn'), langMenu = $('langMenu');
  function flag(l) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    s.setAttribute('class', 'fl'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', 'assets/zeichen.svg#f-' + l); s.appendChild(u); return s;
  }
  T0.codes.forEach(function (l) {
    var li = document.createElement('li');
    li.setAttribute('role', 'none');
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('data-lang', l); b.setAttribute('lang', l);
    b.appendChild(flag(l)); b.appendChild(el('span', null, NAMES[l]));
    b.addEventListener('click', function () { closeLangMenu(true); if (l !== lang) setLang(l, true); });
    li.appendChild(b); langMenu.appendChild(li);
  });
  function paintLangPicker() {
    langBtn.replaceChild(flag(lang), langBtn.firstElementChild);
    langBtn.setAttribute('aria-label', 'Sprache / Language: ' + NAMES[lang]);
    Array.prototype.forEach.call(langMenu.querySelectorAll('button'), function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-lang') === lang)); });
  }
  function langItems() { return Array.prototype.slice.call(langMenu.querySelectorAll('button')); }
  function openLangMenu() {
    langMenu.hidden = false; langBtn.setAttribute('aria-expanded', 'true');
    var cur = langMenu.querySelector('[aria-checked="true"]') || langItems()[0];
    cur.focus(); cur.scrollIntoView({ block: 'nearest' });
  }
  function closeLangMenu(focusBtn) {
    if (langMenu.hidden) return;
    langMenu.hidden = true; langBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) langBtn.focus();
  }
  langBtn.addEventListener('click', function () { if (langMenu.hidden) openLangMenu(); else closeLangMenu(true); });
  langMenu.addEventListener('keydown', function (e) {
    var items = langItems(), i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeLangMenu(true); }
    else if (e.key === 'Tab') closeLangMenu(false);
  });
  document.addEventListener('click', function (e) { if (!langMenu.hidden && !$('langPick').contains(e.target)) closeLangMenu(false); });

  /* ---------- Hilfsfunktionen ---------- */
  var device = null, items = null, editing = null, mode = 'm3u', toastTimer = null, repaintPortal = null;   // repaintPortal: setzt initPortal, applyLang ruft es
  function rpc(fn, body) {
    // Zeitlimit 15 s: ohne Antwort blieb der Knopf sonst für immer auf „Verbinde …“ stehen
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    return fetch(API + fn, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(timer); return r.json(); }).then(function (j) {
      return j && typeof j === 'object' && 'ok' in j ? j : { ok: false, error: (j && j.message) || 'Keine Verbindung. Bitte Internet prüfen und erneut versuchen.' };
    }, function () {
      return { ok: false, net: true, error: 'Keine Verbindung. Bitte Internet prüfen und erneut versuchen.' };
    });
  }
  function say(el, text, kind) { el.textContent = text ? tr(text) : ''; el.className = 'msg' + (kind ? ' ' + kind : ''); }
  function toast(text) {
    var el = $('toast'); el.textContent = text; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 3200);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function normMac(v) {
    var hex = String(v || '').toUpperCase().replace(/[^0-9A-F]/g, '');
    if (hex.length !== 12) return null;
    return hex.match(/../g).join(':');
  }
  function hostOf(u) { var m = /^[a-z]+:\/\/([^\/?#]+)/i.exec(String(u || '')); return m ? m[1] : String(u || ''); }
  function parseXtream(link) {
    var m = /^(https?:\/\/[^\/?#]+)(?:\/[^?#]*)?\/(?:get|player_api)\.php\?(.*)$/i.exec(String(link || '').trim());
    if (!m) return null;
    var q = {};
    m[2].split('&').forEach(function (p) { var kv = p.split('='); try { q[decodeURIComponent(kv[0])] = decodeURIComponent(kv.slice(1).join('=')); } catch (e) {} });
    return q.username && q.password ? { server: m[1], username: q.username, password: q.password } : null;
  }

  /* ---------- Download ---------- */
  function myPlatform() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/AFT|TV/.test(ua)) return '';   // Fernseher: dafür ist der Kasten mit dem Code da
    if (/Android|Silk/i.test(ua)) return 'apk';
    if (/Windows/.test(ua)) return 'win';
    if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
    return '';
  }
  // Eigenes Gerät hervorheben; iPhone und iPad bekommen stattdessen einen Hinweis
  if ($('dlIos')) {
    $('dlIos').hidden = myPlatform() !== 'ios';
    var mine = document.querySelector('[data-geraet="' + myPlatform() + '"]');
    if (mine) mine.classList.add('mein');
  }
  function locale() { return LOCALES[lang] || 'de-DE'; }
  /* Version und Datum je Gerät direkt von GitHub (nur Download-Seite; ohne Antwort bleibt die Zeile weg) */
  var REL = { 'neueste/telvo-player.apk': 'apk', 'pc/telvo-player-setup.exe': 'win', 'pc/telvo-player-mac.dmg': 'mac', 'pc/telvo-player-mac-alt.dmg': 'macAlt' };
  var relInfo = null;
  function paintReleases() {
    if (!relInfo) return;
    $('macAlt').hidden = !relInfo.macAlt;   // erst zeigen, wenn die Datei wirklich bereitliegt
    each('[data-rel]', function (n) {
      var i = relInfo[n.getAttribute('data-rel')];
      if (!i || !i.v) return;
      n.textContent = tr('Version {0} vom {1}').replace('{0}', i.v).replace('{1}', new Date(i.date).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }));
      n.hidden = false;
    });
  }
  function loadReleases() {
    try {
      var c = JSON.parse(sessionStorage.getItem('lumio.rel3') || 'null');
      if (c && Date.now() - c.t < 10 * 60 * 1000) { relInfo = c.d; paintReleases(); return; }
    } catch (e) {}
    fetch('https://api.github.com/repos/Splix66/lumio-player/releases?per_page=10', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (rels) {
        var d = {};
        rels.forEach(function (rel) {
          var v = (/(\d+\.\d+\.\d+)/.exec(rel.name || '') || [])[1] || '';
          (rel.assets || []).forEach(function (a) { var id = REL[rel.tag_name + '/' + a.name]; if (id) d[id] = { date: a.updated_at, v: v }; });
        });
        relInfo = d;
        try { sessionStorage.setItem('lumio.rel3', JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
        paintReleases();
      }).catch(function () {});
  }
  if ($('viewDl')) loadReleases();
  function copyText(text, done) {
    function fallback() {
      var ta = el('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      return ok ? Promise.resolve() : Promise.reject();
    }
    var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(fallback) : fallback();
    p.then(done, function () { toast(text); });
  }
  each('[data-kopie]', function (b) {
    var t = 0;
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-kopie'), function () {
        b.setAttribute('data-ok', tr('Kopiert')); b.classList.add('fertig'); toast(tr('Kopiert'));
        clearTimeout(t); t = setTimeout(function () { b.classList.remove('fertig'); }, 1800);
      });
    });
  });

  /* ---------- Playlist-Seite: Gerät verbinden, Playlists verwalten ---------- */
  function saveDevice() { try { if (device) sessionStorage.setItem('lumio.device', JSON.stringify(device)); else sessionStorage.removeItem('lumio.device'); } catch (e) {} }
  function savedDevice() { try { var d = JSON.parse(sessionStorage.getItem('lumio.device') || 'null'); return d && d.mac && d.key ? d : null; } catch (e) { return null; } }
  function macFeld(feld) {
    // Doppelpunkte automatisch setzen, während man tippt. Eingefügtes „MAC: AA:BB:…“ ohne die Beschriftung lesen
    // (A und C sind Hex-Ziffern), Cursor an derselben Ziffer lassen (sprang ans Ende) und Rücktaste direkt hinter
    // einem Doppelpunkt löscht die Ziffer davor (vorher passierte nichts).
    feld.addEventListener('beforeinput', function () { this._old = this.value; });
    feld.addEventListener('input', function (e) {
      var raw = this.value.replace(/^\s*MAC(-Adresse)?\s*[:=]?\s*/i, '');
      var cut = this.value.length - raw.length;
      var pos = this.selectionStart == null ? raw.length : Math.max(0, this.selectionStart - cut);
      var before = raw.slice(0, pos).toUpperCase().replace(/[^0-9A-F]/g, '').length;
      var hex = raw.toUpperCase().replace(/[^0-9A-F]/g, '');
      var oldHex = String(this._old || '').toUpperCase().replace(/[^0-9A-F]/g, '');
      if (e && e.inputType === 'deleteContentBackward' && hex === oldHex && before > 0) { hex = hex.slice(0, before - 1) + hex.slice(before); before--; }
      hex = hex.slice(0, 12); before = Math.min(before, hex.length);
      var v = (hex.match(/.{1,2}/g) || []).join(':');
      if (v !== this.value) this.value = v;
      var c = before ? Math.min(v.length, before + Math.floor((before - 1) / 2)) : 0;
      try { if (document.activeElement === this) this.setSelectionRange(c, c); } catch (x) {}
    });
  }
  function initPortal() {
    repaintPortal = function () { render(); paintEditor(); };
    macFeld($('mac'));
    function setConnected(on) { $('connect').hidden = on; $('dash').hidden = !on; window.scrollTo(0, 0); }
    function connect(mac, key, quiet) {
      var btn = $('loginBtn');
      btn.disabled = true; btn.textContent = tr('Verbinde …');
      return rpc('list_playlists', { p_mac: mac, p_key: key }).then(function (r) {
        btn.disabled = false; btn.textContent = tr('Verbinden');
        if (!r.ok) {
          say($('loginMsg'), r.error, 'bad');
          // nur bei falschen Zugangsdaten vergessen – bei „Keine Verbindung“ bleibt das Gerät gemerkt
          if (quiet && !r.net) { device = null; saveDevice(); }
          if (quiet) { $('mac').value = mac; $('key').value = key; }
          return;
        }
        say($('loginMsg'), '');
        device = { mac: mac, key: key };
        saveDevice();
        $('devMac').textContent = mac;
        items = r.items || [];
        setConnected(true);
        render();
        if (!items.length) openEditor(null);
      });
    }
    $('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var mac = normMac($('mac').value);
      var key = $('key').value.trim().toUpperCase();
      if (!mac) { say($('loginMsg'), 'Bitte eine vollständige MAC-Adresse eingeben (12 Zeichen).', 'bad'); $('mac').focus(); return; }
      if (!/^[A-Z0-9]{6,12}$/.test(key)) { say($('loginMsg'), 'Bitte den KEY aus der App eingeben.', 'bad'); $('key').focus(); return; }
      say($('loginMsg'), '');
      connect(mac, key);
    });
    $('logoutBtn').addEventListener('click', function () {
      device = null; items = null; closeEditor();
      saveDevice();
      setConnected(false);
      $('mac').value = ''; $('key').value = ''; $('mac').focus();
    });

    /* ---------- Playlists anzeigen ---------- */
    function refresh() {
      if (!device) return Promise.resolve();
      return rpc('list_playlists', { p_mac: device.mac, p_key: device.key }).then(function (r) {
        if (!r.ok) { toast(tr(r.error)); return; }
        items = r.items || [];
        render();
      });
    }
    function render() {
      var list = $('list');
      $('loading').hidden = items !== null;
      if (items === null) return;
      list.textContent = '';
      $('empty').hidden = items.length > 0 || !$('editor').hidden;
      items.forEach(function (it) {
        var li = el('li', 'ger' + (editing && editing.id === it.id ? ' is-editing' : ''));
        var bu = el('span', 'bu', (Array.from(String(it.name).trim())[0] || '?').toUpperCase()); bu.setAttribute('aria-hidden', 'true');
        var txt = el('div');
        var nm = el('h3', null, it.name); nm.setAttribute('dir', 'auto'); txt.appendChild(nm);
        var line = el('p', null, (it.type === 'xtream' ? 'Xtream' : 'M3U') + ' · ' + hostOf(it.type === 'xtream' ? it.server : it.url));
        line.setAttribute('dir', 'auto'); txt.appendChild(line);   // lateinische Namen/Adressen auch auf Arabisch vom Anfang her
        if (it.type === 'xtream' && it.username) txt.appendChild(el('p', null, tr('Benutzer') + ': ' + it.username));
        var edit = el('button', 'btn grau k', tr('Bearbeiten')); edit.type = 'button';
        edit.addEventListener('click', function () { openEditor(it); });
        var del = el('button', 'btn grau k weg-damit', tr('Löschen')); del.type = 'button';
        var disarm = null;
        del.addEventListener('click', function () {
          if (!del.classList.contains('is-armed')) {
            // Zweimal tippen zum Löschen – schützt vor Versehen
            del.classList.add('is-armed'); del.textContent = tr('Wirklich löschen?');
            disarm = setTimeout(function () { del.classList.remove('is-armed'); del.textContent = tr('Löschen'); }, 4000);
            return;
          }
          clearTimeout(disarm); del.disabled = true;
          rpc('delete_playlist', { p_mac: device.mac, p_key: device.key, p_id: it.id }).then(function (r) {
            if (!r.ok) { del.disabled = false; toast(tr(r.error)); return; }
            if (editing && editing.id === it.id) closeEditor();
            toast(tr('Gelöscht.'));
            refresh();
          });
        });
        var tun = el('div', 'tun'); tun.appendChild(edit); tun.appendChild(del);
        li.appendChild(bu); li.appendChild(txt); li.appendChild(tun);
        list.appendChild(li);
      });
    }

    /* ---------- Hinzufügen und Bearbeiten ---------- */
    function setMode(m) {
      mode = m;
      $('modeM3u').setAttribute('aria-selected', String(m === 'm3u'));
      $('modeXt').setAttribute('aria-selected', String(m === 'xtream'));
      $('m3uFields').hidden = m !== 'm3u';
      $('xtFields').hidden = m !== 'xtream';
    }
    /* Ein M3U-Link mit Benutzername und Passwort wird als Xtream gespeichert (parseXtream). Damit man ihn trotzdem sehen und
       ändern kann, zeigt der Reiter „M3U-Link“ die Xtream-Daten als Link, und umgekehrt (Erays Hinweis 26.12.2026). */
    function mitHttp(srv) { srv = srv.trim().replace(/\/+$/, ''); return srv && !/^https?:\/\//i.test(srv) ? 'http://' + srv : srv; }
    $('modeM3u').addEventListener('click', function () {
      var srv = mitHttp($('server').value), u = $('user').value.trim(), p = $('pass').value, alt = $('url').value;
      if (mode === 'xtream' && srv && u && p && (!alt || parseXtream(alt))) $('url').value = srv + '/get.php?username=' + encodeURIComponent(u) + '&password=' + encodeURIComponent(p) + '&type=m3u_plus';
      setMode('m3u');
    });
    $('modeXt').addEventListener('click', function () {
      var x = mode === 'm3u' && parseXtream($('url').value);
      if (x) { $('server').value = x.server; $('user').value = x.username; $('pass').value = x.password; }
      setMode('xtream');
    });
    $('showPass').addEventListener('click', function () {
      var p = $('pass'); p.type = p.type === 'password' ? 'text' : 'password';
      this.textContent = tr(p.type === 'password' ? 'Anzeigen' : 'Verbergen');
    });
    function paintEditor() {
      $('edTitle').textContent = tr(editing ? 'Playlist bearbeiten' : 'Neue Playlist');
      $('edNote').textContent = tr(editing ? 'Favoriten und „Weiterschauen“ bleiben in der App erhalten.' : 'Die Playlist erscheint nach etwa 30 Sekunden in der App.');
      $('saveBtn').textContent = tr(editing ? 'Änderungen speichern' : 'Zum Gerät senden');
    }
    /* Vorschlag für den Namen einer neuen Playlist (wie in der App, 1.15.15): „Meine Playlist“, sonst „… 2“, „… 3“. */
    function suggestName() {
      var base = tr('Meine Playlist'), used = {};
      (items || []).forEach(function (x) { if (x && x.name) used[String(x.name).trim().toLowerCase()] = 1; });
      if (!used[base.toLowerCase()]) return base;
      for (var i = 2; i < 100; i++) if (!used[(base + ' ' + i).toLowerCase()]) return base + ' ' + i;
      return base;
    }
    function openEditor(it) {
      editing = it || null;
      say($('edMsg'), '');
      $('name').value = it ? it.name : suggestName();
      $('url').value = it && it.type === 'm3u' ? it.url || '' : '';
      $('server').value = it && it.type === 'xtream' ? it.server || '' : '';
      $('user').value = it && it.type === 'xtream' ? it.username || '' : '';
      $('pass').value = it && it.type === 'xtream' ? it.password || '' : '';
      $('pass').type = 'password'; $('showPass').textContent = tr('Anzeigen');
      setMode(it ? it.type : 'xtream');
      paintEditor();
      $('editor').hidden = false;
      $('newBtn').hidden = true;
      render();
      $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { (it ? $('name') : (mode === 'm3u' ? $('url') : $('server'))).focus({ preventScroll: true }); }, 250);
    }
    function closeEditor() {
      editing = null;
      $('editor').hidden = true; $('newBtn').hidden = false;
      if (items) render();
    }
    $('newBtn').addEventListener('click', function () { openEditor(null); });
    // Vorgeschlagenen Namen beim Antippen ganz markieren – Tippen ersetzt ihn
    $('name').addEventListener('focus', function () { var n = this; setTimeout(function () { try { n.select(); } catch (e) {} }, 0); });
    $('cancelBtn').addEventListener('click', closeEditor);

    $('editor').addEventListener('submit', function (e) {
      e.preventDefault();
      var body = { p_mac: device.mac, p_key: device.key, p_name: $('name').value.trim() };
      var x = mode === 'm3u' ? parseXtream($('url').value) : parseXtream($('server').value);
      if (x) {
        body.p_type = 'xtream'; body.p_server = x.server; body.p_username = x.username; body.p_password = x.password;
      } else if (mode === 'm3u') {
        body.p_type = 'm3u'; body.p_url = $('url').value.trim();
      } else {
        body.p_type = 'xtream'; body.p_server = mitHttp($('server').value);
        body.p_username = $('user').value.trim(); body.p_password = $('pass').value;
      }
      // leerer Name beim Bearbeiten = alten Namen behalten (der Server macht das auch so); nur neue bekommen einen Standardnamen
      if (!body.p_name) body.p_name = editing ? editing.name : suggestName();
      var fn = 'add_playlist';
      if (editing) { fn = 'update_playlist'; body.p_id = editing.id; }
      var btn = $('saveBtn');
      btn.disabled = true; btn.textContent = tr(editing ? 'Speichere …' : 'Sende …');
      rpc(fn, body).then(function (r) {
        btn.disabled = false; paintEditor();
        if (!r.ok) { say($('edMsg'), r.error, 'bad'); return; }
        toast((x && mode === 'm3u' ? tr('Als Xtream-Zugang erkannt.') + ' ' : '') + tr(editing ? 'Gespeichert.' : 'Gesendet.') + ' ' + tr('Die Playlist erscheint nach etwa 30 Sekunden in der App.'));
        closeEditor();
        refresh();
      });
    });

    // Neue Playlists aus der App erscheinen, sobald man zur Seite zurückkehrt
    document.addEventListener('visibilitychange', function () { if (!document.hidden && device && $('editor').hidden) refresh(); });

    /* ---------- Start: Werte aus dem QR-Code übernehmen, sonst das zuletzt verbundene Gerät ---------- */
    var qm = normMac(T0.mac), qk = T0.key.toUpperCase(), saved = savedDevice();
    if (qm) $('mac').value = qm;
    if (qk) $('key').value = qk;
    if (qm && /^[A-Z0-9]{6,12}$/.test(qk)) connect(qm, qk);
    else if (saved) connect(saved.mac, saved.key, true);
  }

  /* ---------- Kontakt-Seite ---------- */
  function initKontakt() {
    if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(CONTACT_EMAIL)) {
      $('contactMail').hidden = false;
      $('contactMailLink').href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Telvo Player');
    }
    device = savedDevice();
    if (device) $('koMac').value = device.mac;
    macFeld($('koMac'));

    var dateien = [], ARTEN = $('koDatei').accept.split(',');
    function zeigDateien() {
      $('koListe').textContent = '';
      dateien.forEach(function (d, i) {
        var li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
        s.textContent = d.name; s.dir = 'auto'; b.type = 'button'; b.textContent = tr('Entfernen'); b.setAttribute('aria-label', tr('Entfernen') + ': ' + d.name);
        b.addEventListener('click', function () { dateien.splice(i, 1); zeigDateien(); $('koDatei').focus(); });
        li.appendChild(s); li.appendChild(b); $('koListe').appendChild(li);
      });
    }
    repaintPortal = zeigDateien;
    $('koDatei').addEventListener('change', function () {
      var falsch = false;
      Array.prototype.forEach.call(this.files, function (d) {
        if (dateien.length < 3 && d.size && d.size <= 50 * 1024 * 1024 && ARTEN.indexOf(d.type) >= 0) dateien.push(d); else falsch = true;
      });
      this.value = '';
      say($('koMsg'), falsch ? 'Das geht leider nicht: nur Fotos und Videos, höchstens 3 Dateien mit je 50 MB.' : '', 'bad');
      zeigDateien();
    });
    // Anhänge kommen erst nach der Nachricht: Der Speicher nimmt nur Dateien zu einer gerade eingegangenen Nachricht an.
    function ladeHoch(id, liste) {
      return liste.reduce(function (vorher, d, i) {
        return vorher.then(function (gut) {
          return fetch(API.replace('rest/v1/rpc/', 'storage/v1/object/kontakt/') + id + '/' + (i + 1), {
            method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': d.type }, body: d
          }).then(function (r) { return gut && r.ok; }, function () { return false; });
        });
      }, Promise.resolve(true));
    }
    $('koForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('koBtn'), thema = document.querySelector('[name="thema"]:checked'), mac = $('koMac').value, liste = dateien;
      function fehlt(feld, text) { say($('koMsg'), text, 'bad'); feld.focus(); }
      if (btn.disabled) return;
      if (!$('koName').value.trim()) return fehlt($('koName'), 'Bitte gib deinen Namen ein.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test($('koMail').value.trim())) return fehlt($('koMail'), 'Bitte gib eine gültige E-Mail-Adresse ein.');
      if (!thema) return fehlt(document.querySelector('[name="thema"]'), 'Bitte wähle ein Thema.');
      if ($('koText').value.trim().length < 5) return fehlt($('koText'), 'Bitte beschreibe dein Anliegen etwas genauer.');
      if (mac && mac.length !== 17) return fehlt($('koMac'), 'Bitte eine vollständige MAC-Adresse eingeben (12 Zeichen).');
      btn.disabled = true; btn.textContent = tr('Sende …'); say($('koMsg'), '');
      function fertig() { btn.disabled = false; btn.textContent = tr('Nachricht senden'); }
      rpc('kontakt_senden', { p_name: $('koName').value.trim(), p_email: $('koMail').value.trim(), p_topic: thema.value, p_message: $('koText').value.trim(), p_mac: mac || null, p_dateien: liste.length }).then(function (r) {
        if (!r.ok) { fertig(); say($('koMsg'), r.error, 'bad'); return; }
        return ladeHoch(r.id, liste).then(function (gut) {
          fertig(); $('koForm').reset(); dateien = []; zeigDateien();
          if (gut) say($('koMsg'), 'Danke! Deine Nachricht ist angekommen.', 'ok');
          else say($('koMsg'), 'Deine Nachricht ist angekommen, aber nicht jeder Anhang. Schick ihn uns bitte per E-Mail.', 'bad');
        });
      });
    });
  }

  /* ---------- Knopf „Nach oben“: erscheint, sobald man einen Bildschirm weit unten ist ---------- */
  var hoch = el('button', 'hoch');
  hoch.type = 'button'; hoch.setAttribute('data-ta', ''); hoch.setAttribute('aria-label', 'Nach oben');
  hoch.innerHTML = '<svg aria-hidden="true"><use href="assets/zeichen.svg#hoch"/></svg>';
  hoch.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    document.querySelector('.marke').focus({ preventScroll: true });   // der Knopf verschwindet, die Tastatur macht oben weiter
  });
  addEventListener('scroll', function () { hoch.classList.toggle('on', scrollY > innerHeight); }, { passive: true });
  document.body.appendChild(hoch);

  if ($('viewMain')) initPortal();
  if ($('viewKontakt')) initKontakt();
  setLang(T0.lang, false);
})();
