/* Tests: Player im Stil A (1.15.12) – Erays Entwürfe „Player A4“ und „Stil A für alle Player“ vom 17.11.2026 */
(function () {
  var D = window.LumioDebug, t = Test.test, eq = Test.eq, ok = Test.ok;
  var G = 'Player Stil A';
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function withPlayer(kind, tv, fn, prep) {
    var P = D.Player, keepTv = D.Platform.tv, keepProf = D.App.profile, keepProv = D.App.provider;
    D.Platform.tv = tv;
    D.App.profile = { id: 'tst-player-a', type: 'demo', name: 'Demo' };
    D.App.provider = D.makeProvider(D.App.profile);
    if (prep) prep();
    function done() { try { if (P.el) P.close(); } catch (e) {} D.Platform.tv = keepTv; D.App.profile = keepProf; D.App.provider = keepProv; }
    return D.App.provider.items(kind === 'episode' ? 'series' : kind, '__all').then(function (l) {
      if (kind !== 'episode') { P.open(l[0], { list: l, index: 0 }); return; }
      return D.App.provider.seriesInfo(l[0]).then(function (info) {
        var eps = (info.seasons ? info.seasons[0].episodes : info.episodes) || [];
        P.open(eps[0], { list: eps, index: 0 });
      });
    }).then(function () { return wait(300); }).then(function () { return fn(P); }).then(function (v) { done(); return v; }, function (e) { done(); throw e; });
  }
  function keys(box) { return Array.prototype.map.call(box.querySelectorAll('.cbtn'), function (b) { return b.getAttribute('data-c'); }); }

  t(G, 'Live am Fernseher: unten Pause, Senderliste, Zuletzt gesehen, Herz, Rad – kein „Letzter Sender“, kein „Verpasst“ unten, LIVE oben links', function () {
    return withPlayer('live', true, function (P) {
      eq(keys(P.ctrlLeft), ['play', 'list', 'recent', 'fav', 'menu']);
      ok(!P.osd.querySelector('[data-c="last"]'), 'kein Knopf „Letzter Sender“');
      ok(P.osd.querySelector('.osd-top .live-tag'), 'LIVE steht oben');
      ok(!P.osd.querySelector('.osd-top .p-back'), 'am Fernseher kein Zurück-Knopf im Bild (Zurück-Taste)');
      ok(P.ctrlLeft.querySelector('[data-c="play"] span'), 'Pause ist ein Knopf mit Schrift');
      ok(!P.ctrlLeft.querySelector('[data-c="menu"] span'), 'Rad nur als Symbol');
    }, function () { D.Recent.push({ kind: 'live', id: 'demo-x', name: 'Vorher' }); });
  });

  t(G, 'Handy/Tablet/PC: in der Mitte Sender zurück · Pause · Sender vor; bei Filmen nur Pause, 10 Sek. zurück/vor unten', function () {
    return withPlayer('live', false, function (P) {
      eq(keys(P.ctrls), ['prev', 'cplay', 'next']);
      ok(!P.ctrlLeft.querySelector('[data-c="play"]'), 'unten kein zweiter Pause-Knopf');
    }).then(function () {
      return withPlayer('movie', false, function (P) {
        // Erays Wunsch 11.12.2026: 10 Sek. zurück/vor stehen unten, in der Mitte nur Pause
        // seit Erays Entwurf 12.12.2026: unten in der Mitte ⟲10 · Pause · 10⟳, links Details
        ok(keys(P.ctrlMid).join() === 'rew,play,fwd', keys(P.ctrlMid).join());
        ok(keys(P.ctrlLeft).indexOf('info') >= 0, keys(P.ctrlLeft).join());
        eq(P.ctrlMid.querySelector('[data-c="rew"]').getAttribute('aria-label'), '10 Sekunden zurück');
      });
    });
  });

  // Erays Wunsch 18.11.2026: „Sender ausblenden“ nur noch in den Einstellungen der App – nicht im Rad
  t(G, 'Rad: Bild & Wiedergabe, Bild-in-Bild, Schlaf-Timer, Ton an/aus – kein „Sender ausblenden“, Favoriten sind NICHT im Rad', function () {
    return withPlayer('live', true, function (P) {
      P.openMenu();
      var txt = Array.prototype.map.call(P.el.querySelectorAll('.pa-list.is-menu .tp-item span'), function (s) { return s.textContent; });
      ok(txt.indexOf('Bild & Wiedergabe') >= 0 && txt.indexOf('Bild-in-Bild') >= 0 && txt.indexOf('Ton an/aus') >= 0, txt.join(', '));
      ok(txt.indexOf('Sender ausblenden') < 0, 'kein „Sender ausblenden“ im Rad');
      ok(txt.join(' ').indexOf('Schlaf-Timer') >= 0, 'Schlaf-Timer');
      ok(txt.indexOf('Merken') < 0 && txt.indexOf('Letzter Sender') < 0, 'kein Merken, kein Letzter Sender');
      P.openMenu();
      ok(!P.el.querySelector('.pa-list.is-menu'), 'zweimal Rad = zu');
    });
  });

  t(G, '„Zuletzt gesehen“: höchstens 5 Sender, der laufende ist markiert', function () {
    return withPlayer('live', true, function (P) {
      P.openRecent();
      var rows = P.el.querySelectorAll('.pa-list.is-recent .tp-item');
      ok(rows.length <= 5 && rows.length >= 2, rows.length + ' Zeilen');
      eq(P.el.querySelectorAll('.pa-list.is-recent .tp-item.is-on').length, 1, 'genau einer läuft gerade');
    }, function () { for (var i = 0; i < 8; i++) D.Recent.push({ kind: 'live', id: 'demo-r' + i, name: 'Sender ' + i }); });
  });

  t(G, '„Als Nächstes“ unten rechts ist nur Text (kein Knopf); Serie: „Nächste Folge“ ist ein Knopf; Film: kein „Ende um“', function () {
    return withPlayer('live', true, function (P) {
      return wait(300).then(function () {
        var n = P.paRight.querySelector('.pa-next');
        ok(n, 'Als Nächstes steht da (Demo hat Programmdaten)');
        ok(!P.paRight.querySelector('button'), 'kein Knopf');
      });
    }).then(function () {
      return withPlayer('episode', true, function (P) {
        ok(P.nextFab && !P.nextFab.classList.contains('is-gone'), 'Knopf Nächste Folge unten rechts');
        ok(keys(P.ctrlLeft).indexOf('eps') >= 0, 'Folgen-Knopf');
        P.fabTick(30);
        ok(P.fabBig && P.nextFab.classList.contains('is-big'), 'kurz vor Ende groß');
        P.fabCancel();
        ok(!P.fabBig, 'Zurück blendet ihn aus');
      });
    }).then(function () {
      return withPlayer('movie', true, function (P) {
        ok(P.times.textContent.indexOf('Ende') < 0, 'kein „Ende um“: ' + P.times.textContent);
        eq(P.chName.textContent, 'FILM');
      });
    });
  });

  // Gerätetest 17.11.2026: Im TV-Player umgeschaltete Sender fehlten in „Zuletzt gesehen“ (nur erster und letzter kamen an)
  t(G, 'TV-Player (Android): umgeschaltete Sender kommen in „Zuletzt gesehen“, der letzte steht vorn', function () {
    var realPlugin = D.NativePlayer.plugin, realProv = D.App.provider;
    D.NativePlayer.plugin = function () { return { play: function () { return Promise.resolve({ index: 7, visited: [2, 5, 7] }); } }; };
    D.App.provider = { streamUrl: function (it) { return { url: 'http://srv.example/live/' + it.id + '.ts' }; } };
    D.Store.del('recent.none');
    var list = [];
    for (var i = 0; i < 10; i++) list.push({ kind: 'live', id: 'v' + i, name: 'Sender ' + i, num: i + 1 });
    return D.NativePlayer.play(list[2], { list: list, index: 2 }).then(function () {
      eq(D.Recent.list().slice(0, 3).map(function (x) { return x.id; }), ['v7', 'v5', 'v2']);
    }).then(cleanup, function (e) { cleanup(); throw e; });
    function cleanup() { D.NativePlayer.plugin = realPlugin; D.App.provider = realProv; D.Store.del('recent.none'); D.Store.del('last.none'); }
  });

  // Erays Wunsch 17.11.2026: Herz überall gleich – nie als Wort, leer = nicht gemerkt, rot gefüllt = gemerkt
  t(G, 'TV-Player (Android): Herz bekommt die gemerkten Sender mit, Merken/Entfernen kommt in der App an', function () {
    var realPlugin = D.NativePlayer.plugin, realProv = D.App.provider, sent = null;
    D.NativePlayer.plugin = function () { return { play: function (o) { sent = o; return Promise.resolve({ index: 1, favAdd: [1], favDel: [0] }); } }; };
    D.App.provider = { streamUrl: function (it) { return { url: 'http://srv.example/live/' + it.id + '.ts' }; } };
    D.Store.del('fav.none');
    var list = [];
    for (var i = 0; i < 4; i++) list.push({ kind: 'live', id: 'h' + i, name: 'Sender ' + i, num: i + 1 });
    D.Favs.toggle(list[0], true);
    return D.NativePlayer.play(list[0], { list: list, index: 0 }).then(function () {
      eq(sent.menuTexts.favIdx, [0], 'gemerkte Sender gehen an den TV-Player');
      ok(sent.menuTexts.favOk, 'Herz bei Live');
      ok(D.Favs.has(list[1]), 'im TV-Player gemerkt');
      ok(!D.Favs.has(list[0]), 'im TV-Player entfernt');
    }).then(cleanup, function (e) { cleanup(); throw e; });
    function cleanup() { D.NativePlayer.plugin = realPlugin; D.App.provider = realProv; D.Store.del('fav.none'); D.Store.del('recent.none'); D.Store.del('last.none'); }
  });

  // Gesamtprüfung 12.12.2026: Der TV-Player meldete die Stelle nur beim sauberen Schließen. App hart beendet (Strom weg,
  // Android räumt auf) = „Weiterschauen“ verloren. Seit 1.15.20 sichert der TV-Player die Stelle selbst, die App holt sie nach.
  t(G, 'TV-Player (Android): App hart beendet – die gesicherte Stelle kommt beim nächsten Start in „Weiterschauen“', function () {
    var realPlugin = D.NativePlayer.plugin, realProv = D.App.provider, wasActive = D.NativePlayer.active;
    var sent = null, saved = null, takes = 0;
    D.NativePlayer.plugin = function () {
      return {
        play: function (o) { sent = o; return new Promise(function () {}); },   // kommt nie zurück = App wurde beendet
        takeProgress: function () { takes++; var r = saved || {}; saved = null; return Promise.resolve(r); }
      };
    };
    D.App.provider = { streamUrl: function (it) { return { url: 'http://srv.example/series/' + it.id + '.mkv' }; } };
    ['resume', 'seen', 'last', 'upnext', 'swatch'].forEach(function (k) { D.Store.del(k + '.none'); });
    D.Store.del('npPending');
    var eps = [];
    for (var i = 0; i < 4; i++) eps.push({ kind: 'episode', id: 'pe' + i, name: 'Folge ' + (i + 1), season: 1, num: i + 1, seriesId: 'ps1', seriesName: 'Probe-Serie' });
    function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
    function resume() { return D.Store.get('resume.none', {}); }

    D.NativePlayer.play(eps[1], { list: eps, index: 1 });
    ok(sent && sent.progId, 'Kennung der Wiedergabe geht an den TV-Player');
    ok(sent.txtNoAudio, 'Hinweis „kein Ton“ geht in der App-Sprache mit');
    var pend = D.Store.get('npPending', null);
    ok(pend && pend.id === sent.progId && pend.base === 1 && pend.list.length === 3, 'App merkt sich, was gespielt wird');

    // TV-Player noch offen: nichts holen, Merker bleibt
    D.NativePlayer.recover();
    eq(takes, 0, 'während der Wiedergabe wird nichts abgeholt');
    D.NativePlayer.active = false;   // ab hier: „App neu gestartet“
    saved = { open: true };
    D.NativePlayer.recover();
    return tick().then(function () {
      ok(D.Store.get('npPending', null), 'Player meldet „offen“: Merker bleibt');
      // Stelle einer anderen (älteren) Wiedergabe: nicht eintragen
      saved = { sid: 'alt', index: 1, positionMs: 900000, durationMs: 2400000, ended: false };
      D.NativePlayer.recover();
      return tick();
    }).then(function () {
      eq(Object.keys(resume()), [], 'fremde Stelle wird nicht eingetragen');
      eq(D.Store.get('npPending', null), null, 'Merker ist weg');
      // Richtiger Fall: Folge 2 gestartet, Folge 3 lief bei Minute 10, dann Strom weg
      D.NativePlayer.active = true;
      D.NativePlayer.play(eps[1], { list: eps, index: 1 });
      D.NativePlayer.active = false;
      saved = { sid: sent.progId, index: 2, positionMs: 600000, durationMs: 2400000, ended: false };
      D.NativePlayer.recover();
      return tick();
    }).then(function () {
      var r = resume()['episode:pe2'];
      ok(r && r.t === 600 && r.d === 2400, 'Folge 3 steht mit Minute 10 in „Weiterschauen“');
      ok(D.Store.get('seen.none', {})['episode:pe1'], 'die durchgelaufene Folge 2 gilt als gesehen');
      eq(D.Store.get('npPending', null), null, 'Merker ist weg');
      eq(saved, null, 'Stelle wurde abgeholt');
    }).then(cleanup, function (e) { cleanup(); throw e; });
    function cleanup() {
      D.NativePlayer.plugin = realPlugin; D.App.provider = realProv; D.NativePlayer.active = wasActive;
      ['resume', 'seen', 'last', 'upnext', 'swatch'].forEach(function (k) { D.Store.del(k + '.none'); });
      D.Store.del('npPending');
    }
  });

  t(G, 'Merken ist überall nur ein Herz ohne Wort – im Player und im eingebauten Player', function () {
    return withPlayer('live', true, function (P) {
      var b = P.ctrlLeft.querySelector('[data-c="fav"]');
      ok(b, 'Herz-Knopf da');
      eq(b.textContent.trim(), '', 'kein Wort auf dem Knopf');
      ok(b.querySelector('svg'), 'Herz-Symbol');
    });
  });

  // Erays Auftrag 18.11.2026: Filme in der PC-App auch als MKV (mit Endung .mp4), AVI oder mit Dolby-Ton
  t(G, 'PC-App: Umpack-Dienst – Adresse, Zeit ab Startpunkt, Spulen über die gemerkte Länge', function () {
    var keep = window.telvoDesktop;
    window.telvoDesktop = { remux: 'http://127.0.0.1:4711|geheim' };
    function done() { if (keep === undefined) delete window.telvoDesktop; else window.telvoDesktop = keep; }
    try {
      ok(D.Remux.ok(), 'Dienst erkannt');
      var u = D.Remux.url('http://srv/movie/a/b/1.mp4', 90.7, false);
      ok(u.indexOf('http://127.0.0.1:4711/play?k=geheim&t=90&u=') === 0, u);
      ok(u.indexOf(encodeURIComponent('http://srv/movie/a/b/1.mp4')) > 0, 'Film-Adresse verschlüsselt mitgegeben');
      ok(D.Remux.url('http://x/1.mkv', 0, true).indexOf('&v=h264') > 0, 'H.264-Neuberechnung als Rückfall');
      ok(D.Remux.canCopy('h264') && D.Remux.canCopy('av1'), 'H.264/AV1 unverändert');
      ok(!D.Remux.canCopy('mpeg4') && !D.Remux.canCopy('vc1'), 'DivX/VC-1 neu berechnen');
      ok(D.Remux.nativeOk({ video: 'h264', audio: 'aac' }), 'H.264 + AAC direkt');
      ok(!D.Remux.nativeOk({ video: 'h264', audio: 'ac3' }), 'Dolby-Ton (AC3) umpacken – direkt bliebe es stumm');
      ok(!D.Remux.nativeOk({ video: 'h264', audio: 'eac3' }) && !D.Remux.nativeOk({ video: 'mpeg4', audio: 'mp3' }), 'EAC3 bzw. DivX umpacken');
      ok(D.Remux.nativeOk(null), 'ohne Angaben direkt versuchen');
    } catch (e) { done(); throw e; }
    return withPlayer('movie', false, function (P) {
      P.remux = { off: 600, dur: 7200 };
      eq(P.dur(), 7200, 'Länge aus dem Dienst');
      ok(P.ct() >= 600, 'Zeit zählt ab dem Startpunkt: ' + P.ct());
      ok(P.canSeek(), 'spulen möglich');
      P.remux = null;
    }).then(done, function (e) { done(); throw e; });
  });

  t(G, 'Open-Source-Lizenzen: FFmpeg (PC-App) steht mit GPL-3.0-Text und Quellcode-Hinweis in der Liste', function () {
    return fetch('../www/js/licenses.js').then(function (r) { return r.text(); }).then(function (s) {
      ok(s.indexOf('"id": "ffmpeg"') > 0, 'FFmpeg-Eintrag');
      ok(s.indexOf('"GPL-3.0": "') > 0 && s.indexOf('GNU GENERAL PUBLIC LICENSE') > 0, 'vollständiger GPL-3.0-Text');
      ok(s.indexOf('github.com/FFmpeg/FFmpeg') > 0, 'Quellcode-Hinweis');
    });
  });

  t(G, 'Ohne PC-App kein Umpacken (Handy, Fernseher, Webseite bleiben wie bisher)', function () {
    var keep = window.telvoDesktop;
    delete window.telvoDesktop;
    try { ok(!D.Remux.ok(), 'kein Dienst'); } finally { if (keep !== undefined) window.telvoDesktop = keep; }
  });
  // Erays Wunsch 11.12.2026: „mit Fernbedienung links rechts spulen und dann bestätigen“
  t(G, 'Film am Fernseher: unten 10 Sek. zurück · Pause · 10 Sek. vor; Links/Rechts zeigt erst die Stelle, OK springt, Zurück bricht ab', function () {
    return withPlayer('movie', true, function (P) {
      ok(keys(P.ctrlMid).join() === 'rew,play,fwd', keys(P.ctrlMid).join());
      var jumped = [], cancelled = 0, oCommit = P.commitTo, oCancel = P.cancelScrub, keep = { canSeek: P.canSeek, dur: P.dur, ct: P.ct, commitTo: P.commitTo, cancelScrub: P.cancelScrub };
      function restore() { Object.keys(keep).forEach(function (k) { P[k] = keep[k]; }); }
      P.canSeek = function () { return true; }; P.dur = function () { return 600; }; P.ct = function () { return 100; };
      P.commitTo = function (x) { jumped.push(x); return oCommit.call(this, x); };
      P.cancelScrub = function () { cancelled++; return oCancel.call(this); };
      return Promise.resolve().then(function () {
        P.err.style.display = 'none';   // ohne Netz im Test: Fehlermeldung des Demo-Streams weg
        P.hideOsd();
        ok(P.handleKey(37), 'Links wird verarbeitet');
        P.handleKey(37);
        ok(P.scrubT === 80 && P.scrubWait, 'Stelle 2×10 Sek. zurück gewählt: ' + P.scrubT);
        ok(/OK/.test(P.seekTime.textContent), 'Hinweis „OK = springen“: ' + P.seekTime.textContent);
        return wait(1500).then(function () {
          ok(jumped.length === 0, 'springt nicht von selbst');
          P.err.style.display = 'none';   // der Demo-Stream kann ohne Netz in der Wartezeit wieder einen Fehler zeigen
          ok(P.handleKey(13), 'OK wird verarbeitet');
          ok(jumped.length === 1 && jumped[0] === 80, 'OK springt an die Stelle: ' + jumped.join());
          ok(P.scrubT == null, 'Vorschau weg');
          P.err.style.display = 'none';
          P.hideOsd();
          P.handleKey(39);
          ok(P.scrubT === 110, 'rechts: ' + P.scrubT);
          P.cancelScrub();
          ok(P.scrubT == null && jumped.length === 1 && cancelled === 1, 'abbrechen springt nicht');
          P.seek(10);
          ok(jumped.length === 2 && jumped[1] === 110, 'Knopf +10 springt sofort: ' + jumped.join());
        });
      }).then(restore, function (e) { restore(); throw e; });
    });
  });
  // Erays Wunsch 11.12.2026: „Ton-Leiste weg, immer ans Gerät anpassen, immer am lautesten“
  t(G, 'Handy/PC: keine Lautstärke-Leiste, kein Ton-Knopf unten; Player spielt immer laut und mit Ton', function () {
    var keepM = D.Settings.get('muted'), keepV = D.Settings.get('volume');
    D.Settings.set('muted', true); D.Settings.set('volume', 0.2);
    return withPlayer('movie', false, function (P) {
      ok(!P.el.querySelector('.vol-range') && !P.el.querySelector('.osd [data-c="mute"]'), 'keine Leiste, kein Ton-Knopf');
      ok(P.video.volume === 1 && !P.video.muted, 'voll und mit Ton: ' + P.video.volume + ' ' + P.video.muted);
    }).then(function () { D.Settings.set('muted', keepM); D.Settings.set('volume', keepV); }, function (e) { D.Settings.set('muted', keepM); D.Settings.set('volume', keepV); throw e; });
  });
  // Erays Box, 12.12.2026: „OK zum Vergrößern klappt flott, aber zurück zum Menü dauert länger“
  t(G, 'Vollbild-Player: Seite darunter bleibt aufgebaut (nur unsichtbar), Zurück macht sie sofort wieder sichtbar', function () {
    var under = D.Screens.top();
    return withPlayer('movie', true, function (P) {
      ok(under && under.el.classList.contains('is-behind') && !under.el.classList.contains('is-off'), 'darunter: is-behind statt display:none');
    }).then(function () {
      ok(!under.el.classList.contains('is-behind') && !under.el.classList.contains('is-off'), 'nach dem Schließen wieder sichtbar');
    });
  });
  // Erays Wünsche 12.12.2026: Titel oben, Tonspur/Untertitel/Bildformat als Knöpfe; Live: Auflösung + fps statt LIVE
  t(G, 'Film: Titel oben links; unten Knöpfe Tonspur, Untertitel (mit Wert) und Bildformat; Live: Titel unten', function () {
    return withPlayer('movie', true, function (P) {
      ok(P.el.classList.contains('is-vodp') && P.topInfo.contains(P.title), 'Titel oben');
      var keepTracks = P.tracks;
      P.tracks = function () { return { audio: [{ label: 'Deutsch', on: true, pick: function () {} }, { label: 'English', pick: function () {} }], subs: [{ label: 'Aus', on: true, pick: function () {} }, { label: 'Deutsch', pick: function () {} }] }; };
      P.paintCtrls();
      var k = keys(P.vodTools);
      ok(k.indexOf('audio') >= 0 && k.indexOf('subs') >= 0 && k.indexOf('format') >= 0 && k.indexOf('speed') >= 0, k.join());
      ok(/Deutsch/.test(P.vodTools.querySelector('[data-c="audio"]').getAttribute('aria-label')), 'Tonspur zeigt den Wert');
      P.tracks = keepTracks;   // nicht löschen: „tracks“ ist die echte Funktion des Players, danach gäbe es sie nicht mehr
    }).then(function () {
      return withPlayer('live', true, function (P) {
        ok(!P.el.classList.contains('is-vodp') && P.osdBottom.contains(P.title), 'Live: Titel unten');
        ok(P.tech && P.techTimer, 'Auflösung/fps wird gemessen');
      });
    });
  });

  /* ---------- Fehler aus der Prüfung vom 12.12.2026 (bis 1.15.19) ---------- */
  // nur Sichtbares lässt sich markieren – die App läuft in den Tests sonst unsichtbar mit
  function shown(fn) {
    var app = document.getElementById('app');
    app.hidden = false;
    return Promise.resolve().then(fn).then(function (v) { app.hidden = true; return v; }, function (e) { app.hidden = true; throw e; });
  }
  t(G, 'Fernbedienung im Film: OK blendet die Leiste ein und markiert „Abspielen“; ein direkt folgendes OK hält nicht an', function () {
    return shown(function () { return withPlayer('movie', true, function (P) {
      P.hidePause(); P.hideOsd();
      ok(P.osd.classList.contains('is-hidden'), 'Leiste zu');
      ok(P.handleKey(13) === true, 'OK verarbeitet');
      ok(!P.osd.classList.contains('is-hidden'), 'Leiste offen');
      ok(document.activeElement === P.ctrlMid.querySelector('[data-c="play"]'), 'Markierung auf „Abspielen“: ' + (document.activeElement && document.activeElement.className));
      ok(P.handleKey(13) === true, 'zweites OK direkt danach wird geschluckt (kein Klick auf Pause)');
      return wait(700).then(function () {
        ok(P.handleKey(13) !== true, 'später gedrücktes OK geht wie gewohnt an den markierten Knopf');
      });
    }); });
  });
  t(G, 'Eigene Tasten „Play“ und „Pause“: Play hält einen laufenden Film nicht an, Pause setzt einen angehaltenen nicht fort', function () {
    return withPlayer('movie', true, function (P) {
      var paused = false, pauses = 0, plays = 0, v = P.video;
      Object.defineProperty(v, 'paused', { configurable: true, get: function () { return paused; } });
      v.pause = function () { pauses++; paused = true; };
      v.play = function () { plays++; paused = false; return null; };
      P.hidePause();
      ok(P.handleKey(415) === true && pauses === 0 && !paused, 'Play bei laufendem Film: läuft weiter');
      ok(P.handleKey(19) === true && pauses === 1 && paused, 'Pause hält an');
      P.hidePause();
      ok(P.handleKey(19) === true && pauses === 1 && paused && plays === 0, 'Pause noch einmal: bleibt angehalten');
      P.hidePause();
      ok(P.handleKey(415) === true && plays === 1 && !paused, 'Play setzt fort');
    });
  });
  t(G, 'Spulen: mehrmals drücken wird schneller, ein Schritt in die Gegenrichtung ist wieder 10 Sekunden', function () {
    return withPlayer('movie', true, function (P) {
      var keepDur = P.dur, keepCt = P.ct, i;
      P.dur = function () { return 3600; }; P.ct = function () { return 600; };
      try {
        for (i = 0; i < 8; i++) P.scrubBy(10, true);
        eq(P.scrubT, 720, '8-mal vor: 6 × 10 + 2 × 30 Sekunden');
        P.scrubBy(-10, true);
        eq(P.scrubT, 710, 'ein Schritt zurück: 10 Sekunden (bis 1.15.19: 30 oder 60)');
      } finally { P.cancelScrub(); P.dur = keepDur; P.ct = keepCt; }
    });
  });
  t(G, 'Handy/Tablet/PC: nach dem Öffnen steht die Markierung nicht auf „Zurück“ (Leertaste/Enter schloss sonst den Film)', function () {
    return shown(function () { return withPlayer('movie', false, function (P) {
      ok(!!P.osd.querySelector('.p-back'), 'Zurück-Knopf ist da');
      var ae = document.activeElement;
      ok(!(ae && ae.classList && ae.classList.contains('p-back')), 'Markierung: ' + (ae && ae.tagName) + ' ' + (ae && ae.className));
      var paused = false, pauses = 0, v = P.video;
      Object.defineProperty(v, 'paused', { configurable: true, get: function () { return paused; } });
      v.pause = function () { pauses++; paused = true; };
      ok(P.handleKey(32) === true && pauses === 1, 'Leertaste hält an');
      ok(!!P.el, 'Film bleibt offen');
    }); });
  });
})();
