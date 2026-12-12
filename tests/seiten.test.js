/* Tests: Neues Aussehen Teil 2 „Seiten“ (1.15.10) – Einstellungen aufgeräumt, Profil, Playlist löschen, Hinweis „abgelaufen“, Startseite, Filme/Serien */
(function () {
  var D = window.LumioDebug, t = Test.test, eq = Test.eq, ok = Test.ok;
  var G = 'Seiten';
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function withShell(fn, profile) {
    var keepProfile = D.App.profile, keepProv = D.App.provider;
    D.App.profile = profile || { id: 'tst-seiten', type: 'demo', name: 'Demo' };
    D.App.provider = D.makeProvider(D.App.profile);
    D.Shell.open();
    function done() { try { if (D.Dialog.open) D.Dialog.close(); D.Screens.reset('leer', document.createElement('div'), {}); } catch (e) {} D.App.profile = keepProfile; D.App.provider = keepProv; }
    return Promise.resolve().then(fn).then(function (v) { done(); return v; }, function (e) { done(); throw e; });
  }
  function texts(root, sel) { return Array.prototype.map.call(root.querySelectorAll(sel), function (e) { return e.textContent.trim(); }); }
  function dialogButtons() { return texts(document.getElementById('dialog-layer'), '.dialog .btn'); }

  t(G, 'Einstellungen: Profil + 7 Bereiche, gestrichene Einträge sind weg, „Darstellung“ steckt in „Allgemein“', function () {
    return withShell(function () {
      D.Shell.show('settings');
      return wait(60).then(function () {
        var view = D.Shell.view, secs = view.querySelectorAll('.st-sec'), by = {};
        eq(Array.prototype.map.call(secs, function (b) { return b.getAttribute('data-sec'); }), ['profile', 'general', 'play', 'content', 'users', 'devices', 'advanced', 'help'], 'Bereiche in dieser Reihenfolge');
        Array.prototype.forEach.call(secs, function (b) { b.click(); by[b.getAttribute('data-sec')] = texts(view, '.st-row .st-txt b'); });
        var all = [].concat.apply([], Object.keys(by).map(function (k) { return by[k]; }));
        ['Jetzt aktualisieren', 'Zwischenspeicher leeren', 'Schlaf-Timer', 'Zeitformat', 'Bildqualität', 'Vorschau auf Film- und Serienseiten', 'Tipps im Bildschirmschoner', 'Bildschirmschoner',
          'Problem melden', 'Feedback geben', 'Farben', 'Wetter neben der Uhr'].forEach(function (x) { ok(all.indexOf(x) < 0, '„' + x + '“ ist weg'); });
        ok(by.general.indexOf('Sprache') >= 0 && by.general.indexOf('App beim Start') >= 0, 'Allgemein: Sprache, App beim Start');
        ok(by.general.indexOf('Größe der Cover bei Filmen und Serien') >= 0, 'Allgemein enthält Cover-Größe: ' + by.general.join(', '));
        ok(by.play.indexOf('Vorschau bei Live TV') >= 0 && by.play.indexOf('Untertitel') >= 0, 'Wiedergabe: ' + by.play.join(', '));
        ok(by.help.indexOf('Nachricht an den Support') >= 0, 'Hilfe: Nachricht an den Support – ' + by.help.join(', '));
        ok(by.advanced.indexOf('Fehlerberichte senden') >= 0 && by.advanced.indexOf('Schaust du noch?') >= 0, 'Erweitert: ' + by.advanced.join(', '));
        ok(by.content.indexOf('Automatisch aktualisieren') >= 0 && by.content.indexOf('Sender sortieren') >= 0, 'Inhalte: ' + by.content.join(', '));
        ok(all.length <= 32, 'höchstens 32 Einträge (hier: ' + all.length + ')');
      });
    });
  });

  t(G, 'Gestrichene Einstellungen: früher gespeicherte Werte wirken nicht mehr', function () {
    var S = D.Settings, keep = JSON.stringify(S.data);
    try {
      S.set('quality', 'best'); S.set('heroPreview', true); S.set('saverTips', true); S.set('clock12', true); S.set('weatherLoc', { name: 'Köln', lat: 50.9, lon: 6.9 }); S.set('chanSort', 'za');
      eq(S.get('quality'), 'auto', 'Bildqualität immer automatisch');
      eq(S.get('heroPreview'), false, 'keine Vorschau auf Film- und Serienseiten');
      eq(S.get('saverTips'), false, 'keine Tipps im Bildschirmschoner');
      eq(S.get('weatherLoc'), null, 'kein Wetter');
      eq(S.get('chanSort'), 'az', 'Z–A gibt es nicht mehr → A–Z');
      var keepLang = D.Lang.cur; D.Lang.cur = 'de';
      ok(!/AM|PM/.test(D.clockStr(new Date(2026, 10, 17, 15, 5))), 'Deutsch: 24 Stunden, auch wenn früher 12 h gewählt war: ' + D.clockStr(new Date(2026, 10, 17, 15, 5)));
      eq(D.clockStr(new Date(2026, 10, 17, 15, 5)), '15:05');
      D.Lang.cur = keepLang;
    } finally { S.data = JSON.parse(keep); D.Store.set('settings', S.data); }
  });

  t(G, 'Externer Player: die gewählte App bleibt fest (VLC bleibt VLC, kein Auswahlfenster jedes Mal) – Aus bleibt Aus', function () {
    var S = D.Settings, keep = S.data.extPlayer;
    try {
      S.data.extPlayer = 'vlc'; eq(D.extMode(), 'vlc', 'VLC gespeichert → VLC');
      S.data.extPlayer = 'mx'; eq(D.extMode(), 'mx');
      S.data.extPlayer = 'kodi'; eq(D.extMode(), 'kodi');
      S.data.extPlayer = 'ask'; eq(D.extMode(), 'ask', 'nur wer „Jedes Mal fragen“ gewählt hat, bekommt die Auswahl');
      S.data.extPlayer = 'off'; eq(D.extMode(), 'off');
      S.data.extPlayer = 'gibtsnicht'; eq(D.extMode(), 'ask', 'unbekannte App → Android fragt');
      S.data.extPlayer = undefined; eq(D.extMode(), 'off', 'nichts gespeichert → Aus');
    } finally { S.data.extPlayer = keep; }
  });

  t(G, 'Live TV auf dem Handy/Tablet: kein automatischer Start der Vorschau (kein Ton, keine mobilen Daten) – auf Fernseher und PC wie bisher', function () {
    var P = D.Platform, keepTv = P.tv, keepMM = window.matchMedia;
    function mm(coarse) { window.matchMedia = function (q) { return { matches: /pointer: coarse/.test(q) ? coarse : false, addListener: function () {}, removeListener: function () {} }; }; }
    try {
      P.tv = false; mm(true); eq(D.autoPreviewOk(), false, 'Handy/Tablet (Touch) → keine automatische Vorschau');
      P.tv = false; mm(false); eq(D.autoPreviewOk(), true, 'PC mit Maus → Vorschau wie bisher');
      P.tv = true; mm(true); eq(D.autoPreviewOk(), true, 'Fernseher → Vorschau wie bisher');
    } finally { P.tv = keepTv; window.matchMedia = keepMM; }
  });

  t(G, 'Profil in den Einstellungen: Playlist mit Laufzeit, „Playlist wechseln“, rotes „Playlist löschen“ mit Rückfrage (Abbrechen vorgewählt), Zugang, Dieses Gerät', function () {
    var prof = { id: 'tst-seiten-x', type: 'xtream', name: 'Meine Playlist', server: 'http://beispiel.invalid', username: 'demo-nutzer', password: 'x' };
    return withShell(function () {
      var now = Math.floor(Date.now() / 1000);
      D.App.provider.account = function () { return Promise.resolve({ expires: now + 90 * 86400, status: 'Active' }); };
      D.openProfile();
      return wait(80).then(function () {
        var view = D.Shell.view;
        eq(D.Shell.current, 'settings', 'Profil ist ein Bereich der Einstellungen');
        ok(view.querySelector('.st-sec[data-sec="profile"]').classList.contains('is-on'), 'Bereich Profil gewählt');
        var card = view.querySelector('.pf-hero');
        ok(card && card.textContent.indexOf('Meine Playlist') >= 0, 'Name der Playlist');
        ok(/Gültig bis/.test(card.textContent), 'Laufzeit steht da: ' + card.textContent);
        var btns = texts(card, '.btn');
        eq(btns, ['Playlist wechseln', 'Playlist löschen'], 'zwei Knöpfe, kein „Daten neu laden“');
        ok(card.querySelectorAll('.btn')[1].classList.contains('danger'), '„Playlist löschen“ ist rot');
        ok(view.textContent.indexOf('demo-nutzer') >= 0 && view.textContent.indexOf('Xtream Codes') >= 0, 'Zugang: Typ und Benutzername');
        eq(view.querySelectorAll('.kv-copy').length, 2, 'Dieses Gerät: MAC und KEY zum Kopieren');
        ok(view.textContent.indexOf(D.config.version) >= 0, 'Version steht bei „Dieses Gerät“');
        var removed = null, keepRemove = D.Profiles.remove;
        D.Profiles.remove = function (id) { removed = id; };
        card.querySelectorAll('.btn')[1].click();
        ok(D.Dialog.open, 'Rückfrage erscheint');
        var layer = document.getElementById('dialog-layer');
        ok(layer.textContent.indexOf('Meine Playlist') >= 0 && layer.textContent.indexOf('Favoriten und Verlauf') >= 0, 'Rückfrage nennt die Playlist und die Folgen');
        eq(dialogButtons(), ['Abbrechen', 'Löschen']);
        ok(layer.querySelectorAll('.dialog .btn')[0]._focus, '„Abbrechen“ ist vorgewählt');
        ok(layer.querySelectorAll('.dialog .btn')[1].classList.contains('danger'), '„Löschen“ ist rot');
        layer.querySelectorAll('.dialog .btn')[0].click();
        eq(removed, null, 'Abbrechen löscht nichts');
        card.querySelectorAll('.btn')[1].click();
        document.getElementById('dialog-layer').querySelectorAll('.dialog .btn')[1].click();
        D.Profiles.remove = keepRemove;
        eq(removed, 'tst-seiten-x', 'Löschen entfernt genau diese Playlist');
        ok(!D.Screens.top() || D.Screens.top().name !== 'shell', 'danach ist man nicht mehr in der gelöschten Playlist');
      });
    }, prof);
  });

  t(G, 'Hinweis „Playlist abgelaufen“: Fenster mit Name und Datum, „Zum Profil“ (vorgewählt) und „Später“; kommt bei jedem Start wieder', function () {
    var prof = { id: 'tst-seiten-ab', type: 'xtream', name: 'Meine Playlist', server: 'http://beispiel.invalid', username: 'u', password: 'x' };
    return withShell(function () {
      var now = Math.floor(Date.now() / 1000);
      D.App.provider.account = function () { return Promise.resolve({ expires: now - 2 * 86400, status: 'Expired' }); };
      D.Store.del('expiry.tst-seiten-ab');
      D.Expiry.shown = {};
      D.Expiry.check();
      return wait(1500).then(function () {
        ok(D.Dialog.open, 'Fenster erscheint');
        var layer = document.getElementById('dialog-layer');
        ok(layer.querySelector('h3').textContent === 'Playlist abgelaufen', 'Überschrift: ' + layer.querySelector('h3').textContent);
        ok(layer.textContent.indexOf('Meine Playlist') >= 0, 'nennt die Playlist');
        eq(dialogButtons(), ['Zum Profil', 'Später']);
        ok(layer.querySelectorAll('.dialog .btn')[0].classList.contains('primary'), '„Zum Profil“ ist der Hauptknopf');
        layer.querySelectorAll('.dialog .btn')[1].click();
        ok(!D.Dialog.open, '„Später“ schließt');
        D.Expiry.check();
        return wait(1500);
      }).then(function () {
        ok(!D.Dialog.open, 'im selben Lauf der App nicht noch einmal (kein Nerven alle 6 Stunden)');
        D.Expiry.shown = {};   // = App neu gestartet
        D.Expiry.check();
        return wait(1500);
      }).then(function () {
        ok(D.Dialog.open, 'nach einem Neustart kommt der Hinweis wieder');
        document.getElementById('dialog-layer').querySelectorAll('.dialog .btn')[0].click();
        return wait(80);
      }).then(function () {
        eq(D.Shell.current, 'settings', '„Zum Profil“ öffnet die Einstellungen');
        ok(D.Shell.view.querySelector('.st-sec[data-sec="profile"]').classList.contains('is-on'), '… im Bereich Profil');
        D.Store.del('expiry.tst-seiten-ab');
      });
    }, prof);
  });

  t(G, 'Reiter wechseln, während TV-Programm, Film-Seite oder ein anderes Fenster darüberliegt: das Fenster geht zu, man sieht die neue Seite', function () {
    return withShell(function () {
      D.Shell.show('live');
      return wait(60).then(function () {
        D.Screens.push('guide', document.createElement('div'), { overlay: true });
        D.Screens.push('movie', document.createElement('div'), { overlay: true });
        D.Shell.show('movie');
        eq(D.Screens.top().name, 'shell', 'Fenster darüber sind zu');
        eq(D.Shell.current, 'movie');
        // ein ganzes Bild (z. B. „Wer schaut?“) bleibt – dort ist die Leiste gar nicht zu sehen
        D.Screens.push('persons', document.createElement('div'), {});
        D.Shell.show('series');
        eq(D.Screens.top().name, 'persons', '„Wer schaut?“ wird nicht übersprungen');
        D.Screens.pop();
      });
    });
  });

  t(G, 'Hinweis „Playlist abgelaufen“ wartet, bis „Wer schaut?“ (oder ein anderes Bild) weg ist – und geht nicht verloren', function () {
    var prof = { id: 'tst-seiten-ab2', type: 'demo', name: 'Meine Playlist' }, now = Math.floor(Date.now() / 1000);
    return withShell(function () {
      D.App.provider.account = function () { return Promise.resolve({ expires: now - 2 * 86400, status: 'Expired' }); };
      D.Expiry.shown = {};
      D.Screens.push('persons', document.createElement('div'), {});
      D.Expiry.check();
      return wait(1500).then(function () {
        ok(!D.Dialog.open, 'nicht über „Wer schaut?“');
        D.Screens.pop();
        return wait(5500);
      }).then(function () {
        ok(D.Dialog.open, 'danach erscheint er');
        document.getElementById('dialog-layer').querySelectorAll('.dialog .btn')[0].click();
        return wait(80);
      }).then(function () {
        eq(D.Shell.current, 'settings', '„Zum Profil“ zeigt das Profil wirklich');
        eq(D.Screens.top().name, 'shell');
      });
    }, prof);
  });

  t(G, 'Playlist löschen: keine Reste – auch „Startseite leer“, Titelbild-Auswahl (alle Sprachen) und was eine noch laufende Aktualisierung danach speichern will', function () {
    var P = D.Profiles, id = 'tst-weg-' + Date.now(), keepList = P.list();
    try {
      P.save(keepList.concat([{ id: id, type: 'm3u', name: 'Weg', url: 'http://beispiel.invalid/a.m3u' }]));
      D.Store.set('homeEmpty.' + id, true);
      D.Store.set('hero2.de.' + id + '.movie', [{ id: 1 }]); D.Store.set('hero2.en.' + id + '.series', [{ id: 2 }]);
      P.remove(id);
      eq(D.Store.get('homeEmpty.' + id, null), null, '„Startseite leer“ ist weg');
      eq(D.Store.get('hero2.de.' + id + '.movie', null), null, 'Titelbild-Auswahl (Deutsch) ist weg');
      eq(D.Store.get('hero2.en.' + id + '.series', null), null, 'Titelbild-Auswahl (Englisch) ist weg');
      // eine Aktualisierung, die vor dem Löschen begonnen hat, kommt erst jetzt an
      D.Stats.set('movie', 10, 0, id);
      eq(D.Store.get('stats.' + id, null), null, 'späte Zahlen einer gelöschten Playlist werden nicht mehr gespeichert');
    } finally { P.save(keepList); D.Store.del('stats.' + id); }
  });

  t(G, 'Nach dem Löschen der aktiven Playlist: die Auswahl steht auf der nächsten Playlist (nicht auf dem Sprach-Knopf)', function () {
    var P = D.Profiles, keepList = P.list(), keepActive = D.Store.get('active', null);
    try {
      P.save([{ id: 'tst-a', type: 'demo', name: 'Erste' }, { id: 'tst-b', type: 'demo', name: 'Zweite' }]);
      D.Store.del('active');   // so steht es nach dem Löschen der aktiven Playlist da
      D.showProfiles();
      var cards = document.querySelectorAll('.pl-cards .pl:not(.pl-add) .pl-card');
      eq(cards.length, 2);
      ok(cards[0].hasAttribute('data-autofocus'), 'erste Playlist ist vorgewählt');
      ok(!cards[1].hasAttribute('data-autofocus'), 'nur eine vorgewählt');
    } finally { P.save(keepList); if (keepActive) D.Store.set('active', keepActive); D.Screens.reset('leer', document.createElement('div'), {}); }
  });

  // Erays Entwurf A (19.11.2026): „Playlist wechseln“ im neuen Stil; den Schalter „Webseite an/aus“ gibt es nicht mehr
  t(G, 'Playlist wechseln: Karten im neuen Stil, aktive Playlist markiert, kein Schalter „Webseite an/aus“', function () {
    var P = D.Profiles, keepList = P.list(), keepActive = D.Store.get('active', null);
    try {
      P.save([{ id: 'tst-a', type: 'm3u', name: 'Wohnzimmer', url: 'http://x/a.m3u' }, { id: 'tst-b', type: 'demo', name: 'Demo' }]);
      D.Store.set('active', 'tst-a');
      D.showProfiles();
      var page = document.querySelector('.pl-page');
      ok(page, 'neue Seite ist da');
      ok(page.querySelector('.pl-head h1').textContent.length > 0, 'Überschrift');
      eq(page.querySelectorAll('.pl:not(.pl-add)').length, 2, 'zwei Playlists');
      ok(page.querySelector('.pl.is-active .pl-badge'), 'aktive Playlist hat das Schild');
      ok(page.querySelector('.pl-add .pl-card'), 'Karte „Hinzufügen“');
      eq(page.querySelectorAll('.pl-del').length, 2, 'je ein Mülleimer');
      ok(!page.querySelector('.web-toggle'), 'kein Schalter „Webseite an/aus“ mehr');
      ok(page.querySelector('.pl-ids'), 'MAC und KEY unten');
    } finally { P.save(keepList); if (keepActive) D.Store.set('active', keepActive); else D.Store.del('active'); D.Screens.reset('leer', document.createElement('div'), {}); }
  });

  // Erays Entwurf 11.12.2026: Willkommensseite mit MAC/KEY neben dem Titel, großem QR-Code und „Direkt hier anmelden“
  t(G, 'Willkommensseite: MAC/KEY im Kopf, QR-Code und Anmelden auf einer Seite, Kopieren nur außerhalb des Fernsehers', function () {
    var P = D.Profiles, keepList = P.list(), keepActive = D.Store.get('active', null), keepTv = D.Platform.tv;
    function done() { P.save(keepList); if (keepActive) D.Store.set('active', keepActive); else D.Store.del('active'); D.Platform.tv = keepTv; D.Screens.reset('leer', document.createElement('div'), {}); }
    try {
      P.save([]); D.Store.del('active');
      D.Platform.tv = false;
      D.showProfiles();
      var page = document.querySelector('.wl.wl-v2');
      ok(page, 'neue Willkommensseite ist da');
      eq(page.querySelectorAll('.wl-head .wl-ids .wl-id').length, 2, 'MAC und KEY stehen im Kopf');
      ok(!page.querySelector('.wl-steps'), 'keine Schritte 1–2–3 mehr');
      ok(page.querySelector('.wl-qrside .wl-qr-frame'), 'QR-Code-Bereich');
      ok(page.querySelector('.wl-login .wl-go'), 'Knopf „Anmelden & loslegen“');
      eq(page.querySelectorAll('.wl-ids .copy-btn').length, 2, 'Kopier-Knöpfe neben MAC und KEY');
      ok(page.querySelector('.wl-ids .wl-id.can-copy'), 'Antippen der Angabe kopiert');
      // aufgeräumt (Erays Wünsche 11.12.2026): keine Überschrift über den Feldern, Demo/Aktualisieren oben als Zeichen
      eq(page.querySelectorAll('.wl-lbl').length, 0, 'keine Feld-Überschriften – der Platzhalter reicht');
      eq(page.querySelector('.wl-xt input[type=password]').placeholder, 'Passwort', 'Passwortfeld sagt „Passwort“');
      eq(page.querySelectorAll('.wl-login .wl-row .wl-small').length >= 1, true, 'Demo (und Aktualisieren) unten unter „Anmelden“');
      ok(page.querySelector('.wl-seg .wl-seg-thumb'), 'Xtream/M3U als Schiebeschalter');
      // leer absenden: Hinweis statt Anmeldeversuch
      page.querySelector('.wl-go').click();
      ok(/Server, Benutzername und Passwort/.test(page.querySelector('.wl-err').textContent) || page.querySelector('.wl-err').textContent.length > 5, 'Hinweis bei leeren Feldern');
      eq(P.list().length, 0, 'keine Playlist angelegt');
      // M3U: ungültiger Link
      page.querySelectorAll('.wl-seg button')[1].click();
      ok(page.querySelector('.wl-m3u').style.display === '' && page.querySelector('.wl-xt').style.display === 'none', 'Umschalten auf M3U-Link');
      page.querySelector('.wl-m3u input').value = 'kein-link';
      page.querySelector('.wl-go').click();
      ok(page.querySelector('.wl-err').textContent.length > 5, 'Hinweis bei ungültigem Link');
      // Fernseher: kein Kopieren, Markierung auf „Xtream Codes“ (nicht im Feld – sonst öffnet die Tastatur)
      D.Platform.tv = true;
      D.showProfiles();
      var tv = document.querySelector('.wl.wl-v2');
      eq(tv.querySelectorAll('.copy-btn').length, 0, 'am Fernseher keine Kopier-Knöpfe');
      ok(!tv.querySelector('.wl-id.can-copy'), 'am Fernseher kein Kopieren per Klick');
      ok(tv.querySelector('.wl-seg button').hasAttribute('data-autofocus'), 'Fernseher: „Xtream Codes“ vorgewählt');
    } finally { done(); }
  });

  t(G, 'Profil: QR-Code zum Scannen mit dem Handy steht wieder bei „Dieses Gerät“', function () {
    return withShell(function () {
      D.openProfile();
      return wait(80).then(function () {
        var qr = D.Shell.view.querySelector('.pf-qr .qr');
        ok(qr, 'QR-Code ist da');
        ok(qr && qr.closest('.pf-card').textContent.indexOf('Dieses Gerät') >= 0, '… in der Karte „Dieses Gerät“');
      });
    });
  });

  function demoMovie() { return D.App.provider.items('movie', '__all').then(function (l) { return l[0]; }); }

  t(G, 'Filme und Serien: nur Kategorien und Cover – keine Reihen „Weiterschauen“ und „Top 10“ mehr', function () {
    return withShell(function () {
      return demoMovie().then(function (m) {
        D.Resume.set(m, 300, 3000);
        D.Shell.show('movie');
        return wait(400).then(function () {
          var v = D.Shell.view;
          ok(v.querySelector('.mv-side .cat'), 'Kategorien links');
          ok(v.querySelector('.mv-grid'), 'Cover-Raster');
          ok(!v.querySelector('.mv-resume') || !v.querySelector('.mv-resume').firstChild, 'keine Reihe „Weiterschauen“');
          ok(!v.querySelector('.mv-top') || !v.querySelector('.mv-top').firstChild, 'keine Reihe „Top 10“');
          ok(v.textContent.indexOf('Weiterschauen') < 0, 'Wort „Weiterschauen“ steht nirgends');
          ok(v.querySelector('.mv-head .sort-wrap, .mv-head .sort-btn, .mv-head button'), '„Sortieren“ bleibt in der Kopfzeile');
          D.Resume.set(m, 0, 0);
        });
      });
    });
  });

  t(G, 'Startseite: oben der Vorschlag, darunter nur Reihen – kein „Alle anzeigen“, keine Pfeile, nie die drei Kacheln', function () {
    return withShell(function () {
      D.Store.set('stats.tst-seiten', { live: { n: 6, at: Date.now() }, movie: { n: 4, at: Date.now() }, series: { n: 1, at: Date.now() } });
      return demoMovie().then(function (m) {
        D.Resume.set(m, 300, 3000);
        D.Shell.show('home');
        return wait(500).then(function () {
          var el = D.Shell.view.querySelector('.launcher');
          ok(el.classList.contains('hm2'), 'neuer Aufbau');
          eq(Array.prototype.map.call(el.children, function (c) { return c.className.split(' ')[0] + (c.className.indexOf('hm-t10rows') >= 0 ? ':t10' : ''); }),
            ['hm3-top', 'hm-rows', 'hm-rows:t10', 'hm-empty'], 'Reihenfolge: oben Vorschlag + Zuletzt gesehen, dann Weiterschauen, Top 10');
          var top = el.querySelector('.hm3-top');
          ok(top.children[0].classList.contains('hm-heroslot') && top.children[1].classList.contains('hm-livep'), 'oben links Vorschlag, rechts „Zuletzt gesehen“ (Entwurf C)');
          ok(!el.querySelector('.hm-quickrow, .hm-quick'), 'keine drei Kacheln');
          ok(!el.querySelector('.lr-all'), 'kein „Alle anzeigen“');
          ok(!el.querySelector('.hm-arrow'), 'keine Pfeile am Vorschlag');
          var row = el.querySelector('.hm-rows .hm-row');
          ok(row && row.querySelector('.hm-rtitle').textContent === 'Weiterschauen', 'Reihe „Weiterschauen“');
          ok(row.querySelectorAll('.lr-card').length >= 1 && row.querySelectorAll('.lr-card').length <= 10, 'höchstens 10 Kacheln');
          var play = el.querySelector('[data-key="hero:play"]');
          if (play) eq(play.textContent.trim(), 'Jetzt ansehen', 'oben nie „Weiter bei …“');
          ok(!el.classList.contains('is-loading'), 'fertig geladen');
          ok(!el.querySelector('.hm-w'), 'keine Felder der leeren Startseite');
          eq(D.Store.get('homeEmpty.tst-seiten', null), false, 'gemerkt: Startseite hat Inhalt');
          D.Resume.set(m, 0, 0); D.Store.del('stats.tst-seiten'); D.Store.del('homeEmpty.tst-seiten');
        });
      });
    });
  });

  t(G, 'Startseite Top 10: je Dienst zwei Reihen (Filme, Serien), bis zu 10 Plätze, nur Titel aus der Playlist mit echtem Platz', function () {
    var M = D.Top10Match, keep = D.Store.get('top10.de', null);
    var data = { v: 1, country: 'DE', services: [{ id: 'netflix', name: 'Netflix', week: '2026-11-08', separate: true,
      movies: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return { rank: n, title: 'Film ' + n }; }),
      series: [{ rank: 1, title: 'S1' }, { rank: 2, title: 'S2' }] }] };
    return withShell(function () {
      var stamp = M.stamp(data);
      D.Store.set('top10.de', { at: Date.now(), d: data });
      D.Store.set('stats.tst-seiten', { movie: { n: 4, at: Date.now() } });
      D.Store.set(M.key('movie'), { stamp: stamp, m: { 'netflix:1': { kind: 'movie', id: 'a', name: 'Film 1' }, 'netflix:3': { kind: 'movie', id: 'c', name: 'Film 3' }, 'netflix:9': { kind: 'movie', id: 'i', name: 'Film 9' } } });
      D.Store.set(M.key('series'), { stamp: stamp, m: {} });
      var rows = D.top10Rows(data.services[0]);
      eq(rows.map(function (r) { return r.kind + ':' + r.total + ':' + r.hits.map(function (x) { return x.rank; }).join(','); }), ['movie:10:1,3,9', 'series:2:'], 'Treffer mit echtem Platz, auch jenseits von Platz 5');
      D.Shell.show('home');
      return wait(500).then(function () {
        var el = D.Shell.view.querySelector('.launcher'), t10 = el.querySelectorAll('.hm-t10row');
        eq(t10.length, 1, 'Reihe ohne Treffer (Serien) entfällt');
        eq(t10[0].querySelector('.hm-rtitle .hm-rname').textContent, 'Top 10 Filme');
        eq(t10[0].querySelector('.hm-rtitle .hm-rsvc').textContent, 'Netflix', 'Dienst steht im Titel');
        var info = t10[0].querySelector('.hm-t10info').textContent;
        ok(info.indexOf('Deutschland') >= 0 && info.indexOf('3 von 10') >= 0, 'Hinweis rechts: ' + info);
        eq(Array.prototype.map.call(t10[0].querySelectorAll('.t10-n'), function (n) { return n.textContent; }), ['1', '3', '9'], 'nur die Treffer, Plätze nicht doppelt');
        ok(!t10[0].querySelector('.is-missing'), 'keine grauen Kacheln');
        D.Store.del(M.key('movie')); D.Store.del(M.key('series')); D.Store.del('stats.tst-seiten'); D.Store.del('homeEmpty.tst-seiten');
        if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      });
    });
  });

  // Erays Entscheidung 11.12.2026: Top 10 auch für Prime Video, Disney+ usw. – dort „beliebt laut TMDB“ (keine offizielle Liste)
  t(G, 'Startseite Top 10: weitere Dienste (Prime Video) mit Dienstnamen im Titel und Hinweis „Daten: TMDB“', function () {
    var M = D.Top10Match, keep = D.Store.get('top10.de', null);
    var data = { v: 1, country: 'DE', services: [
      { id: 'prime', name: 'Prime Video', period: 'popular', date: '2026-12-11', separate: true, movies: [{ rank: 1, title: 'P1' }, { rank: 2, title: 'P2' }], series: [] },
      { id: 'netflix', name: 'Netflix', week: '2026-12-06', separate: true, movies: [{ rank: 1, title: 'N1' }], series: [] }] };
    return withShell(function () {
      var stamp = M.stamp(data);
      D.Store.set('top10.de', { at: Date.now(), d: data });
      D.Store.set('stats.tst-seiten', { movie: { n: 4, at: Date.now() } });
      D.Store.set(M.key('movie'), { stamp: stamp, m: { 'netflix:1': { kind: 'movie', id: 'n', name: 'N1' }, 'prime:2': { kind: 'movie', id: 'p', name: 'P2' } } });
      D.Store.set(M.key('series'), { stamp: stamp, m: {} });
      D.Shell.show('home');
      return wait(500).then(function () {
        var rows = D.Shell.view.querySelectorAll('.hm-t10row');
        eq(Array.prototype.map.call(rows, function (r) { return r.getAttribute('data-svc'); }), ['netflix', 'prime'], 'Netflix zuerst, dann Prime Video');
        eq(rows[1].querySelector('.hm-rsvc').textContent, 'Prime Video');
        var info = rows[1].querySelector('.hm-t10info').textContent;
        ok(info.indexOf('TMDB') >= 0 && info.indexOf('Beliebt') >= 0, 'Hinweis nennt die Quelle: ' + info);
        ok(rows[0].querySelector('.hm-t10info').textContent.indexOf('TMDB') < 0, 'Netflix ohne TMDB-Hinweis');
        D.Store.del(M.key('movie')); D.Store.del(M.key('series')); D.Store.del('stats.tst-seiten'); D.Store.del('homeEmpty.tst-seiten');
        if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      });
    });
  });

  t(G, 'Startseite beim Laden: Platzhalter in derselben Form, keine Kacheln; „leer“ wird erst nach dem Laden festgestellt', function () {
    var keep = D.Store.get('top10.de', null);
    return withShell(function () {
      D.Store.set('top10.de', { at: Date.now(), d: { v: 1, country: 'DE', services: [] } });
      D.Store.del('stats.tst-laden'); D.Store.del('homeEmpty.tst-laden');
      var hold = D.App.provider.items;
      D.App.provider.items = function () { return new Promise(function () {}); };   // lädt „ewig“
      D.Shell.show('home');
      return wait(400).then(function () {
        var el = D.Shell.view.querySelector('.launcher');
        ok(el.classList.contains('is-loading'), 'Startseite lädt noch');
        ok(el.querySelectorAll('.sk').length >= 5, 'Platzhalter stehen da (' + el.querySelectorAll('.sk').length + ')');
        ok(!el.querySelector('.hm-quick'), 'keine drei Kacheln');
        ok(!el.querySelector('.hm-w'), 'noch keine Felder „leere Startseite“');
        eq(D.Store.get('homeEmpty.tst-laden', null), null, 'noch nichts gemerkt');
        D.App.provider.items = hold;
        if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      });
    }, { id: 'tst-laden', type: 'demo', name: 'Demo' });
  });

  t(G, 'Leere Startseite (z. B. Playlist nur mit Sendern): drei Felder statt Kacheln; beim nächsten Start öffnet die App Live TV', function () {
    var keep = D.Store.get('top10.de', null);
    return withShell(function () {
      D.Store.set('top10.de', { at: Date.now(), d: { v: 1, country: 'DE', services: [] } });
      D.Store.set('stats.tst-leer', { live: { n: 120, at: Date.now() } });
      D.Store.del('homeEmpty.tst-leer');
      D.Shell.show('home');
      return wait(600).then(function () {
        var el = D.Shell.view.querySelector('.launcher'), w = el.querySelectorAll('.hm-empty .hm-w');
        ok(!el.classList.contains('is-loading'), 'fertig geladen');
        eq(Array.prototype.map.call(w, function (x) { return x.querySelector('h2').textContent; }), ['Neuigkeiten', 'Deine Playlist', 'Zuletzt gesehene Sender'], 'drei Felder');
        ok(el.querySelector('.hm-w-pl').textContent.indexOf('120') >= 0, 'Zahl der Sender steht bei „Deine Playlist“');
        ok(el.querySelector('.hm-w-pl .btn'), 'Knopf Aktualisieren');
        ok(el.textContent.indexOf('Wusstest du schon') < 0, 'kein Feld „Wusstest du schon?“');
        ok(!el.querySelector('.hm-quick'), 'keine drei Kacheln');
        eq(D.Store.get('homeEmpty.tst-leer', null), true, 'gemerkt: Startseite ist leer');
        eq(D.startTabNow('home'), 'live', 'App beim Start = Startseite → es öffnet sich Live TV');
        eq(D.startTabNow('movie'), 'movie', 'eigene Wahl des Nutzers bleibt gültig');
        eq(D.startTabNow('last'), 'live');
        D.Store.set('homeEmpty.tst-leer', false);
        eq(D.startTabNow('home'), 'home', 'mit Inhalt wieder die Startseite');
        D.Store.del('stats.tst-leer'); D.Store.del('homeEmpty.tst-leer');
        if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      });
    }, { id: 'tst-leer', type: 'demo', name: 'Nur Sender' });
  });

  t(G, 'Startseite, während die Auswahl fürs Titelbild noch gerechnet wird (z. B. nach Sprachwechsel): Platzhalter, nicht „leer“, nichts Falsches gemerkt', function () {
    var keep = D.Store.get('top10.de', null);
    return withShell(function () {
      D.Store.set('top10.de', { at: Date.now(), d: { v: 1, country: 'DE', services: [] } });
      D.Store.set('stats.tst-rechnet', { movie: { n: 50, at: Date.now() }, series: { n: 20, at: Date.now() } });
      D.Store.del('homeEmpty.tst-rechnet');
      var hold = D.App.provider.items, waiting = [];
      D.App.provider.items = function () { return new Promise(function (r) { waiting.push(r); }); };   // Rechnen dauert
      D.Shell.show('home');
      return wait(3500).then(function () {
        var el = D.Shell.view.querySelector('.launcher');
        ok(el.classList.contains('is-loading'), 'zeigt noch Platzhalter');
        ok(!el.querySelector('.hm-w'), 'keine Felder „leere Startseite“');
        eq(D.Store.get('homeEmpty.tst-rechnet', null), null, 'nichts gemerkt, solange gerechnet wird');
        D.App.provider.items = hold;
        waiting.forEach(function (r) { r([]); });   // fertig gerechnet: wirklich nichts da
        return wait(1500);
      }).then(function () {
        var el = D.Shell.view.querySelector('.launcher');
        ok(!el.classList.contains('is-loading'), 'danach fertig');
        eq(D.Store.get('homeEmpty.tst-rechnet', null), true, 'erst jetzt als leer gemerkt');
        D.Store.del('stats.tst-rechnet'); D.Store.del('homeEmpty.tst-rechnet');
        if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      });
    }, { id: 'tst-rechnet', type: 'demo', name: 'Demo' });
  });

  t(G, 'Startseite ohne Internet: Platzhalter bleiben nicht für immer – nach kurzer Zeit stehen die Felder da, „leer“ wird aber nicht gemerkt', function () {
    var keep = D.Store.get('top10.de', null);
    return withShell(function () {
      D.Store.set('top10.de', { at: Date.now(), d: { v: 1, country: 'DE', services: [] } });
      D.Store.del('stats.tst-offline'); D.Store.del('homeEmpty.tst-offline');
      var hold = D.App.provider.items;
      D.App.provider.items = function () { return new Promise(function () {}); };
      D.Shell.show('home');
      return wait(13500).then(function () {
        var el = D.Shell.view.querySelector('.launcher');
        ok(!el.classList.contains('is-loading'), 'lädt nicht mehr „ewig“');
        ok(!el.querySelector('.hm-skrow, .hm-skhero'), 'Platzhalter sind weg');
        ok(el.querySelectorAll('.hm-w').length === 3, 'die drei Felder stehen da');
        eq(D.Store.get('homeEmpty.tst-offline', null), null, 'nicht als „leer“ gemerkt (die Playlist wurde ja nie geladen) – kein falscher Sprung zu Live TV');
        D.App.provider.items = hold;
        if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      });
    }, { id: 'tst-offline', type: 'demo', name: 'Demo' });
  });

  t(G, 'Fernseher: läuft der Sender schon in der Vorschau, wird das Bild mit OK nur groß – derselbe Stream, kein Neustart im TV-Player', function () {
    var P = D.Player, N = D.NativePlayer;
    var keep = { mini: P.mini, item: P.item, video: P.video, el: P.el, max: P.maximize, close: P.close, use: N.use, play: N.play };
    var ch = { kind: 'live', id: 'c1', name: 'Sender 1' }, other = { kind: 'live', id: 'c2', name: 'Sender 2' }, log = [];
    try {
      N.use = function () { return true; };                       // wie auf Fire TV / Box: sonst spielt der TV-Player
      N.play = function (it) { log.push('tv:' + it.id); return Promise.resolve({}); };
      P.maximize = function () { log.push('gross'); };
      P.close = function () { log.push('zu'); };
      P.el = document.createElement('div'); P.mini = true; P.item = ch;
      P.video = { error: null, readyState: 4, currentTime: 12, paused: false };
      D.playItemNow(ch, { list: [ch, other], index: 0 });
      eq(log, ['gross'], 'Vorschau zeigt schon ein Bild → nur groß machen');
      log = [];
      D.playItemNow(other, { list: [ch, other], index: 1 });
      eq(log, ['zu', 'tv:c2'], 'anderer Sender → wie bisher der TV-Player');
      log = [];
      P.video = { error: null, readyState: 0, currentTime: 0, paused: false };
      D.playItemNow(ch, { list: [ch, other], index: 0 });
      eq(log, ['zu', 'tv:c1'], 'Vorschau hat (noch) kein Bild → wie bisher der TV-Player');
      log = [];
      P.video = { error: { code: 4 }, readyState: 4, currentTime: 3, paused: false };
      D.playItemNow(ch, { list: [ch, other], index: 0 });
      eq(log, ['zu', 'tv:c1'], 'Vorschau mit Fehler → TV-Player');
    } finally {
      P.mini = keep.mini; P.item = keep.item; P.video = keep.video; P.el = keep.el; P.maximize = keep.max; P.close = keep.close; N.use = keep.use; N.play = keep.play;
    }
  });

  t(G, 'Kategorien: von Anfang an wie beim Anbieter (keine Flaggen-Gruppen), Gruppen nur nach Einschalten in den Einstellungen', function () {
    var S = D.Settings, keep = S.data.catGroups;
    var list = [{ id: 1, name: 'DE | SPORT ⚽' }, { id: 2, name: 'DE | NEWS' }, { id: 3, name: 'TR | SPOR' }, { id: 4, name: 'TR | ULUSAL' }];
    try {
      delete S.data.catGroups;
      eq(D.groupCats(list), null, 'Standard: keine Gruppen, Namen bleiben unverändert');
      S.data.catGroups = true;
      var g = D.groupCats(list);
      ok(g && g.length === 2, 'eingeschaltet: nach Sprache gruppiert');
    } finally { if (keep === undefined) delete S.data.catGroups; else S.data.catGroups = keep; }
  });

  t(G, 'Favoriten: bei Filmen zusätzlich „Später ansehen“ – auch wenn noch kein Favorit gemerkt ist', function () {
    var it = { kind: 'movie', id: 'tst-later-1', name: 'Test-Film' };
    return withShell(function () {
      var had = D.Later.has(it);
      if (!had) D.Later.toggle(it);
      try {
        var keepF = D.Favs.list('movie').slice();
        var v = D.FavoritesView();
        var b = Array.prototype.slice.call(v.querySelectorAll('.seg .btn')).filter(function (x) { return /Filme|Films|Movies/.test(x.textContent); })[0];
        b.click();
        var txt = v.textContent;
        ok(/Später ansehen/.test(txt), 'Abschnitt „Später ansehen“ ist da');
        ok(/Test-Film/.test(txt), 'der Film aus „Später ansehen“ steht drin');
        ok(!v.querySelector('.state') , 'kein „Noch nichts gemerkt“');
        eq(D.Favs.list('movie').length, keepF.length, 'Favoriten unverändert');
      } finally { if (!had) D.Later.toggle(it); }
    });
  });
  // Erays Box, 10.12.2026: In der Suche kam man mit „Runter“ nicht durch die Treffer (Sprung in die Seite dahinter, Suche ging zu);
  // dazu sein Wunsch: Filme und Serien zuerst, Sender zuletzt
  t(G, 'Suche: Filme, Serien, dann Sender – und „Runter“ läuft durch alle Treffer, ohne die Suche zu verlassen', function () {
    var app = document.getElementById('app'), Q = D.QuickSearch, keepTv = D.Platform.tv;
    app.hidden = false; D.Platform.tv = true;
    function cleanup() { try { if (Q.isOpen) Q.close(true); } catch (e) {} app.hidden = true; D.Platform.tv = keepTv; }
    function secs() { return Array.prototype.map.call(Q.pop.querySelectorAll('.qs-sec'), function (x) { return x.className.replace(/.*k-/, ''); }); }
    return withShell(function () {
      D.Shell.show('live');
      return wait(300).then(function () {
        Q.open();
        Q.input.value = 'ic';   // Demo: Serie „Open Movie Classics“, Sender „Demo Science-Fiction“
        Q.run();
        return wait(600);
      }).then(function () {
        eq(secs(), ['series', 'live'], 'Serien vor Sendern');
        Q.input.value = 'te';   // Demo: Filme „Sintel“, „Tears of Steel“, „Apple Testbild“, Sender „Demo Test-Bild“
        Q.run();
        return wait(600);
      }).then(function () {
        eq(secs(), ['movie', 'live'], 'Filme vor Sendern');
        // Seit 11.12.2026: Filme als Poster-Reihe (links/rechts), darunter die Sender (runter)
        var posters = Q.pop.querySelectorAll('.qs-sec.k-movie .qs-item'), chans = Q.pop.querySelectorAll('.qs-sec.k-live .qs-item');
        eq(posters.length, 3, 'drei Film-Poster in einer Reihe');
        ok(chans.length >= 1, 'Sender darunter');
        // Die Testseite lädt style.css nicht: Poster stünden untereinander, „rechts“ wäre dann Zufall der Textbreite.
        // Darum hier die Reihe wie in der App (style.css: .qs-sec.k-movie … als Reihe) nachbauen.
        posters[0].parentNode.style.display = 'flex';
        [].forEach.call(posters, function (x) { x.style.cssText = 'display:block;width:90px;height:150px;flex:none'; });
        D.Nav.focus(posters[0]);
        D.Nav.move('right'); ok(document.activeElement === posters[1], 'rechts → nächstes Poster');
        D.Nav.move('right'); ok(document.activeElement === posters[2], 'rechts → drittes Poster');
        D.Nav.move('down'); ok(document.activeElement === chans[0], 'runter → Sender');
        ok(Q.isOpen, 'Suche ist noch offen');
        D.Nav.move('down');
        ok(Q.contains(document.activeElement) && Q.isOpen, 'am Ende bleibt die Markierung in der Suche');
      });
    }).then(cleanup, function (e) { cleanup(); throw e; });
  });

  // Box-Test 19.11.2026 (PEAQ PGB 4000): Im TV-Player ans Ende der Kategorie umgeschaltet → nach dem Schließen stand der Fokus
  // noch auf dem ersten Sender, weil die Zeile des zuletzt geschauten noch nicht gezeichnet war (60 Zeilen auf einmal)
  t(G, 'Live TV: nach dem TV-Player steht der Fokus auf dem zuletzt geschauten Sender – auch weit hinten in der Liste', function () {
    var C = D.config, keepPage = C.pageSize, N = D.NativePlayer, keepPlugin = N.plugin, prof = 'tst-seiten-fokus', app = document.getElementById('app');
    C.pageSize = 2;   // nur 2 Zeilen auf einmal zeichnen: so liegen die Demo-Sender „weit hinten“
    app.hidden = false;   // nur Sichtbares lässt sich fokussieren
    function cleanup() { C.pageSize = keepPage; N.plugin = keepPlugin; N.active = false; app.hidden = true; try { if (D.Player.el) D.Player.close(); } catch (e) {} D.Store.del('recent.' + prof); D.Store.del('last.' + prof); }
    return withShell(function () {
      D.Shell.show('live');
      return wait(400).then(function () {
        var view = D.Shell.view.firstChild, drawn = {};
        ok(view && view._focusChan, 'Live TV kann eine Senderzeile nachzeichnen');
        Array.prototype.forEach.call(view.querySelectorAll('.chan[data-cid]'), function (r) { drawn[r.getAttribute('data-cid')] = true; });
        var far = null;
        for (var i = 0; i < 6 && !far; i++) if (!drawn['d' + i] && view._focusChan('d' + i)) far = 'd' + i;
        ok(far, 'ein noch nicht gezeichneter Sender wird bei Bedarf gezeichnet');
        // Seite neu öffnen: wieder nur 2 Zeilen gezeichnet
        D.Shell.show('movie'); D.Shell.show('live');
        return wait(400).then(function () {
          ok(!D.Shell.view.firstChild.querySelector('.chan[data-cid="' + far + '"]'), 'Zeile von ' + far + ' ist vor dem Player noch nicht gezeichnet');
          N.plugin = function () { return { play: function () { return Promise.resolve({ index: 1, visited: [0, 1] }); } }; };
          var list = [{ kind: 'live', id: 'zz-start', name: 'Start', num: 1 }, { kind: 'live', id: far, name: 'Zuletzt', num: 2 }];
          return N.play(list[0], { list: list, index: 0 });
        }).then(function () { return wait(300); }).then(function () {
          var a = document.activeElement;
          eq(a && a.getAttribute('data-cid'), far, 'Fokus auf dem zuletzt geschauten Sender');
        });
      });
    }, { id: prof, type: 'demo', name: 'Demo' }).then(cleanup, function (e) { cleanup(); throw e; });
  });
  // Erays Wunsch 11.12.2026: langer Text auf der Filmseite zum Aufklappen
  t(G, 'Filmseite: lange Beschreibung zugeklappt mit „Mehr“, kurze ohne Knopf', function () {
    return withShell(function () {
      var long = new Array(30).join('Ein sehr langer Satz über den Film. ');
      D.showMovie({ kind: 'movie', id: 'tst-lang', name: 'Lang', plot: long, url: 'http://x/a.mp4' });
      return wait(150).then(function () {
        var fold = document.querySelector('.tfold');
        ok(fold && fold.classList.contains('is-folded'), 'lang: zugeklappt');
        var btn = fold.querySelector('.tfold-btn');
        ok(btn && btn.style.display !== 'none' && /Mehr/.test(btn.textContent), 'Knopf „Mehr“');
        btn.click();
        ok(!fold.classList.contains('is-folded') && /Weniger/.test(btn.textContent), 'aufgeklappt, Knopf „Weniger“');
        D.Screens.pop && D.Screens.pop();
        D.showMovie({ kind: 'movie', id: 'tst-kurz', name: 'Kurz', plot: 'Kurz.', url: 'http://x/b.mp4' });
        return wait(150);
      }).then(function () {
        var folds = document.querySelectorAll('.tfold'), f2 = folds[folds.length - 1];
        ok(!f2.classList.contains('is-folded'), 'kurz: nicht zugeklappt');
        eq(f2.querySelector('.tfold-btn').style.display, 'none', 'kurz: kein Knopf');
      });
    });
  });

  // Erays Entwurf C (11.12.2026): rechts neben dem Vorschlag die zuletzt gesehenen Sender mit laufender Sendung
  t(G, 'Startseite: „Zuletzt gesehen“ zeigt die letzten Sender, ohne Verlauf bleibt der Vorschlag allein', function () {
    return withShell(function () {
      var key = 'recent.tst-seiten', keep = D.Store.get(key, null);
      D.Store.set(key, []);
      D.Shell.show('home');
      return wait(300).then(function () {
        var el = D.Shell.view.querySelector('.launcher');
        ok(el.classList.contains('no-live'), 'ohne Verlauf: kein Feld');
        return D.App.provider.items('live', '__all');
      }).then(function (l) {
        l.slice(0, 3).reverse().forEach(function (c) { D.Recent.push(c); });
        return wait(100);
      }).then(function () {
        var el = D.Shell.view.querySelector('.launcher'), rows = el.querySelectorAll('.hm-livep .chan');
        ok(!el.classList.contains('no-live'), 'mit Verlauf: Feld da');
        eq(rows.length, 3, 'drei Sender');
        if (keep) D.Store.set(key, keep); else D.Store.del(key);
      });
    }, { id: 'tst-seiten', type: 'demo', name: 'Demo' });
  });

  t(G, 'Bildschirmschoner ist komplett aus (Erays Wunsch 11.12.2026): startet auch nach langer Pause nicht', function () {
    var S = D.Saver, keep = D.StillWatching.last;
    try {
      D.StillWatching.last = Date.now() - 3 * 3600000;   // drei Stunden ohne Bedienung
      S.check();
      ok(!S.el, 'kein Bildschirmschoner zu sehen');
      ok(!document.querySelector('.sv, .saver'), 'nichts im Bild');
    } finally { D.StillWatching.last = keep; }
  });

  t(G, 'Filmseite: Regie und Darsteller sichtbar, kein „Als gesehen markieren“ (Erays Wunsch 11.12.2026)', function () {
    var it = { kind: 'movie', id: 'tst-cr-1', name: 'Test-Film', url: 'x' };
    return withShell(function () {
      var P = D.App.provider, keep = P.movieInfo;
      P.movieInfo = function () { return Promise.resolve({ plot: 'Kurz.', director: 'Greta Gerwig', cast: 'A, B, C, D, E, F, G, H' }); };
      D.showMovie(it);
      return wait(300).then(function () {
        var box = document.querySelector('.credits-box');
        ok(box, 'Regie/Darsteller-Block da');
        ok(/Greta Gerwig/.test(box.textContent), 'Regie steht drin');
        ok(/A, B, C, D, E, F …/.test(box.textContent), 'höchstens 6 Darsteller: ' + box.textContent);
        ok(!box.closest('.tfold-extra'), 'nicht hinter „Mehr“ versteckt');
        ok(!document.querySelector('[data-c="seen"]'), 'kein Knopf „Als gesehen markieren“');
      }).then(function () { P.movieInfo = keep; }, function (e) { P.movieInfo = keep; throw e; });
    });
  });

  t(G, 'Zusatzangaben vom Anbieter: FSK, Qualität, Tonsprachen, Land, Staffel-Infos, Erwachsenen-Kennzeichen', function () {
    eq(D.fskOf({ age: '12' }), 'FSK 12', 'Alter als Zahl → FSK 12');
    eq(D.fskOf({ mpaa_rating: 'FSK 16' }), 'FSK 16', 'schon mit FSK');
    eq(D.fskOf({ age: 'n/a' }), '', 'leer bei n/a');
    eq(D.fskOf({ mpaa_rating: 'PG-13' }), 'PG-13', 'anderes System bleibt wie geliefert');
    eq(D.qualityOf({ width: 3840, height: 2160 }), '4K', '4K aus Bildgröße');
    eq(D.qualityOf({ width: 1920, height: 1080 }), 'HD', 'HD aus Bildgröße');
    eq(D.qualityOf(null, 'Dune 4K'), '4K', '4K aus dem Namen');
    eq(D.qualityOf(null, 'Dune'), '', 'ohne Angabe leer');
    eq(D.langsOf([{ tags: { language: 'ger' } }, { tags: { language: 'eng' } }, { tags: { language: 'deu' } }]), ['DE', 'EN'], 'Tonsprachen ohne Doppelte');
    eq(D.langsOf({ tags: { language: 'tur' } }), ['TR'], 'eine Tonspur als Objekt');
    eq(D.countryOf('United States, Germany, France'), 'United States, Germany', 'höchstens zwei Länder');
    var sm = D.seasonMeta([{ season_number: 2, name: 'Staffel 2: Der Aufbruch', overview: 'Text', cover_big: 'c.jpg', air_date: '2021-03-05' }], '2');
    eq([sm.name, sm.plot, sm.cover, sm.aired], ['Staffel 2: Der Aufbruch', 'Text', 'c.jpg', '2021-03-05'], 'Staffel-Infos');
    ok(D.Parental.isAdult({ name: 'Kategorie 7', adult: 1 }), 'Kennzeichen vom Anbieter zählt als Erwachsenen-Kategorie');
    ok(!D.Parental.isAdult({ name: 'Kategorie 7' }), 'ohne Kennzeichen und harmloser Name: nicht gesperrt');
  });

  t(G, '„Telvo beenden?“: ruhiger Abschied mit Logo, „Weiterschauen“ vorgewählt (Erays Wunsch 11.12.2026)', function () {
    var keep = D.Platform.capacitor, app = document.getElementById('app'), keepHidden = app.hidden;
    app.hidden = false;   // im Testfenster ist die App sonst versteckt – dann lässt sich nichts markieren
    try {
      D.Platform.capacitor = true;
      D.askExit();
      var layer = document.getElementById('dialog-layer'), d = layer.querySelector('.dialog.exit-sheet');
      ok(layer.classList.contains('is-exit-sheet'), 'ganze Fläche als Abschied');
      ok(d && d.querySelector('.ex-logo svg'), 'mit Logo');
      var btns = d.querySelectorAll('.btn');
      eq(btns.length, 2, 'zwei Knöpfe');
      ok(btns[1].classList.contains('danger'), '„Beenden“ ist rot');
      return wait(80).then(function () {
        eq(document.activeElement, btns[0], '„Weiterschauen“ ist vorgewählt – ein versehentliches OK beendet nicht');
        D.Dialog.close();
        ok(!layer.classList.contains('is-exit-sheet'), 'nach dem Schließen wieder normal');
      }).then(function () { app.hidden = keepHidden; }, function (e) { app.hidden = keepHidden; throw e; });
    } finally { D.Platform.capacitor = keep; }
  });

  t(G, 'Fernseher: Eingabefeld öffnet die Tastatur erst mit OK, nicht schon beim Drüberfahren (Erays Box, 11.12.2026)', function () {
    var keepTv = D.Platform.tv, app = document.getElementById('app'), keepHidden = app.hidden;
    var box = document.createElement('div'), a = document.createElement('input'), b = document.createElement('button');
    b.className = 'f'; a.className = 'f'; box.appendChild(a); box.appendChild(b); app.appendChild(box);
    app.hidden = false;
    try {
      D.Platform.tv = true;
      D.Nav.focus(a);
      ok(document.activeElement === a, 'Feld ist markiert');
      ok(a.readOnly, 'nur markiert: gesperrt – keine Tastatur');
      a.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 13, which: 13, key: 'Enter', bubbles: true, cancelable: true }));
      ok(!a.readOnly, 'OK gedrückt: Feld offen – Tastatur kommt');
      ok(document.activeElement === a, '… und bleibt markiert');
      D.Nav.focus(b);
      ok(a.readOnly, 'verlassen: wieder gesperrt');
      D.Platform.tv = false;
      var c = document.createElement('input'); box.appendChild(c); D.Nav.focus(c);
      ok(!c.readOnly, 'Handy/PC: wie bisher sofort tippen');
    } finally { D.Platform.tv = keepTv; app.hidden = keepHidden; box.parentNode.removeChild(box); }
  });

  // Erays Box, 11.12.2026: „Ähnliche Titel“ – Rechts sprang auf „Abspielen“ hinter der Schublade
  t(G, 'Ähnliche Titel (Schublade): Rechts bleibt in der Leiste, springt nicht auf Knöpfe dahinter', function () {
    var app = document.getElementById('app'), keepHidden = app.hidden;
    var scr = document.createElement('div');
    scr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:800px';
    function btn(css, txt) { var b = document.createElement('button'); b.className = 'f'; b.textContent = txt; b.style.cssText = 'position:absolute;' + css; return b; }
    var play = btn('left:200px;top:300px;width:200px;height:60px', 'Abspielen');
    var dr = document.createElement('div'); dr.className = 'd-similar is-drawer'; dr.style.cssText = 'position:absolute;left:0;top:200px;width:1200px;height:500px;margin:0;padding:0;transform:none';
    var p1 = btn('left:0;top:0;width:240px;height:400px', 'A'), p2 = btn('left:260px;top:0;width:240px;height:400px', 'B');
    dr.appendChild(p1); dr.appendChild(p2); scr.appendChild(play); scr.appendChild(dr);
    app.hidden = false;
    D.Screens.reset('probe', scr, {});
    try {
      D.Nav.focus(p1);
      D.Nav.move('right');
      ok(document.activeElement === p2, 'Rechts: nächstes Cover (nicht „Abspielen“ dahinter)');
      D.Nav.move('right');
      ok(document.activeElement === p2, 'am Ende der Leiste: stehen bleiben');
    } finally { app.hidden = keepHidden; D.Screens.reset('leer', document.createElement('div'), {}); }
  });

  t(G, 'Hoch: passt das Element ganz oben auf die Seite, rollt die Seite ganz nach oben (Startseite, 11.12.2026)', function () {
    var app = document.getElementById('app'), keepHidden = app.hidden;
    var sc = document.createElement('div'); sc.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:400px;overflow-y:auto';
    var inner = document.createElement('div'); inner.style.cssText = 'position:relative;height:2000px';
    var el = document.createElement('button'); el.className = 'f'; el.style.cssText = 'position:absolute;top:150px;left:10px;width:100px;height:60px';
    inner.appendChild(el); sc.appendChild(inner); app.hidden = false;
    D.Screens.reset('probe', sc, {});
    try {
      sc.scrollTop = 300;
      D.Nav.focus(el);
      eq(sc.scrollTop, 0, 'ganz oben – nichts mehr abgeschnitten');
    } finally { app.hidden = keepHidden; D.Screens.reset('leer', document.createElement('div'), {}); }
  });

  t(G, 'Titelbild oben: keine Titel, die schon in den Top-10-Reihen darunter stehen (Erays Wunsch 11.12.2026)', function () {
    var H = D.HeroPicks, km = H.key('movie'), ks = H.key('series'), keepM = D.Store.get(km, null), keepS = D.Store.get(ks, null);
    D.Store.set(km, [{ id: 'a', kind: 'movie', name: 'A', catId: 'x' }, { id: 'b', kind: 'movie', name: 'B', catId: 'x' }, { id: 'c', kind: 'movie', name: 'C', catId: 'x' }]);
    D.Store.set(ks, [{ id: 's', kind: 'series', name: 'S', catId: 'y' }]);
    return H.load({ 'movie:a': 1, 'series:s': 1 }).then(function (list) {
      var ids = list.map(function (x) { return x.id; });
      ok(ids.indexOf('a') < 0 && ids.indexOf('s') < 0, 'doppelte Titel fehlen');
      ok(ids.indexOf('b') >= 0 && ids.indexOf('c') >= 0, 'andere Titel aus der Playlist rücken nach');
    }).then(function () { if (keepM) D.Store.set(km, keepM); else D.Store.del(km); if (keepS) D.Store.set(ks, keepS); else D.Store.del(ks); });
  });
  t(G, 'Live TV: Links aus der Senderliste landet auf der gewählten Kategorie, Rechts wieder auf demselben Sender (Erays Wunsch 11.12.2026)', function () {
    var app = document.getElementById('app'), keepHidden = app.hidden;
    var scr = document.createElement('div'); scr.className = 'section section-live';
    scr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:800px';
    function b(cls, css) { var x = document.createElement('button'); x.className = cls + ' f'; x.style.cssText = 'position:absolute;' + css; return x; }
    var cats = document.createElement('div'); cats.className = 'cats'; cats.style.cssText = 'position:absolute;left:0;top:0;width:300px;height:800px';
    var items = document.createElement('div'); items.className = 'items'; items.style.cssText = 'position:absolute;left:320px;top:0;width:400px;height:800px';
    var c1 = b('cat', 'left:0;top:0;width:280px;height:50px'), c2 = b('cat is-on', 'left:0;top:60px;width:280px;height:50px'), c5 = b('cat', 'left:0;top:420px;width:280px;height:50px');
    cats.appendChild(c1); cats.appendChild(c2); cats.appendChild(c5);
    var ch = []; for (var k = 0; k < 8; k++) { var x = b('chan', 'left:0;top:' + (k * 60) + 'px;width:380px;height:56px'); items.appendChild(x); ch.push(x); }
    scr.appendChild(cats); scr.appendChild(items); app.hidden = false;
    D.Screens.reset('probe', scr, {});
    try {
      D.Nav.focus(ch[7]);
      D.Nav.move('left');
      ok(document.activeElement === c2, 'Links: gewählte Kategorie (nicht die auf gleicher Höhe)');
      D.Nav.move('right');
      ok(document.activeElement === ch[7], 'Rechts: zurück auf denselben Sender');
    } finally { app.hidden = keepHidden; D.Screens.reset('leer', document.createElement('div'), {}); }
  });

  t(G, 'Kategorie-Namen ohne Sport-Zeichen, Flaggen bleiben (Erays Wunsch 11.12.2026)', function () {
    eq(D.catName('DE | Sport ⚽'), 'DE | Sport');
    eq(D.catName('⚽️ Fußball Live'), 'Fußball Live');
    eq(D.catName('TR | SPOR 🏆🥇'), 'TR | SPOR');
    eq(D.catName('Kinder 🇩🇪'), 'Kinder 🇩🇪');
  });

  t(G, 'Filme: „Neu hinzugefügt“ steht oben und ist beim Öffnen gewählt (Erays Wunsch 11.12.2026)', function () {
    return withShell(function () {
      D.Shell.show('movie');
      return wait(600).then(function () {
        var first = document.querySelector('.mv-side .cat');
        ok(first && /Neu hinzugefügt/.test(first.textContent), 'erste Kategorie: ' + (first && first.textContent));
        ok(first && first.classList.contains('is-on'), 'beim Öffnen gewählt');
      });
    });
  });

  // Playlists ohne „hinzugefügt am“ (alle M3U-Listen): „Neu hinzugefügt“ ist leer – die Seite begann bis 1.15.19 mit „Keine Einträge“
  t(G, 'Filme: ist „Neu hinzugefügt“ leer, öffnet die Seite mit „Alle Filme“ statt mit einer leeren Seite', function () {
    return withShell(function () {
      return D.App.provider.items('movie', '__all').then(function (l) {
        l.forEach(function (m) { delete m.added; });
        D.Shell.show('movie');
        return wait(700).then(function () {
          var on = document.querySelector('.mv-side .cat.is-on');
          ok(on && /Alle Filme/.test(on.textContent), 'gewählt: ' + (on && on.textContent));
          ok(document.querySelectorAll('.poster').length >= 4, 'Filme sichtbar: ' + document.querySelectorAll('.poster').length);
          var first = document.querySelector('.mv-side .cat');
          ok(first && /Neu hinzugefügt/.test(first.textContent), '„Neu hinzugefügt“ steht weiter oben');
        });
      });
    });
  });

  t(G, 'Film-/Serienseite ohne „Ähnliche Titel“ (Erays Wunsch 11.12.2026)', function () {
    return withShell(function () {
      return D.App.provider.items('movie', '__all').then(function (l) {
        D.showMovie(l[0]);
        return wait(500).then(function () {
          ok(!document.querySelector('.d-similar'), 'keine Leiste „Ähnliche Titel“');
          var t0 = D.Screens.top(); if (t0 && t0.el.querySelector('.detail')) D.Screens.pop();   // Fenster wieder zu (sonst laufen Zeitgeber weiter)
        });
      });
    });
  });
  t(G, 'Kategorie-Namen: auch Radio- und andere Bild-Zeichen weg, Flaggen bleiben', function () {
    var D = window.LumioDebug;
    ok(D.catName('DE | Radio 📻') === 'DE | Radio', D.catName('DE | Radio 📻'));
    ok(D.catName('Musik 🎵🎶 HD') === 'Musik HD', D.catName('Musik 🎵🎶 HD'));
    ok(D.catName('Deutschland 🇩🇪') === 'Deutschland 🇩🇪', 'Flagge bleibt');
  });
})();
