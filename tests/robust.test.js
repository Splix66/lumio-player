/* Tests: Robustheit – Fehler aus der App-Prüfung vom 09.11.2026, damit sie nicht zurückkommen */
(function () {
  var D = window.LumioDebug, t = Test.test, eq = Test.eq, ok = Test.ok;
  var G = 'Robustheit';

  function fakeResponse(chunks, opts) {
    // Antwort mit Datenstrom: chunks = Uint8Arrays; opts.stall = danach keine Daten mehr (Server hängt)
    var i = 0;
    return {
      ok: true, status: 200,
      body: { getReader: function () {
        return {
          read: function () {
            if (i < chunks.length) return Promise.resolve({ done: false, value: chunks[i++] });
            if (opts && opts.stall) return new Promise(function () {});
            return Promise.resolve({ done: true });
          },
          cancel: function () {}
        };
      } },
      text: function () { return Promise.resolve(''); }
    };
  }
  function bytes(arr) { return new Uint8Array(arr); }

  t(G, 'Playlist-Download bricht ab, wenn der Server mitten in der Übertragung stehen bleibt', function () {
    var res = fakeResponse([bytes([35, 69, 88, 84, 77, 51, 85, 10])], { stall: true });
    var t0 = Date.now();
    return D.readText(res, 300).then(function () { ok(false, 'hätte abbrechen müssen'); }, function (e) {
      ok(/Zeitüberschreitung|timeout/i.test(e.message), 'Meldung: ' + e.message);
      ok(Date.now() - t0 < 3000, 'bricht nach kurzer Zeit ab');
    });
  });

  t(G, 'Langsamer, aber laufender Download wird nicht abgebrochen', function () {
    var chunks = [], i;
    for (i = 0; i < 4; i++) chunks.push(bytes([65 + i]));
    var res = fakeResponse([]), n = 0;
    res.body.getReader = function () {
      return { read: function () {
        if (n >= chunks.length) return Promise.resolve({ done: true });
        var c = chunks[n++];
        return new Promise(function (r) { setTimeout(function () { r({ done: false, value: c }); }, 120); });
      }, cancel: function () {} };
    };
    // Gesamtdauer ~480 ms > Zeitlimit 300 ms, aber nie 300 ms ohne Daten
    return D.readText(res, 300).then(function (txt) { eq(txt, 'ABCD'); });
  });

  t(G, 'Zeichensatz: UTF-8 bleibt UTF-8, alte Latin-1-Playlists zeigen Umlaute richtig', function () {
    eq(D.decodeBytes(bytes([0x4b, 0xc3, 0xbc, 0x63, 0x68, 0x65])), 'Küche', 'UTF-8');
    eq(D.decodeBytes(bytes([0x4b, 0xfc, 0x63, 0x68, 0x65])), 'Küche', 'Latin-1/Windows-1252');
  });

  t(G, 'Gleiche Playlist wird erkannt (verhindert doppelte Kopien beim Hochladen)', function () {
    ok(D.sameConnection({ type: 'm3u', url: 'http://a/b.m3u' }, { type: 'm3u', url: ' http://a/b.m3u ' }), 'M3U gleich');
    ok(!D.sameConnection({ type: 'm3u', url: 'http://a/b.m3u' }, { type: 'm3u', url: 'http://a/c.m3u' }), 'M3U verschieden');
    ok(D.sameConnection({ type: 'xtream', server: 'http://srv:8080/', username: 'u', password: 'p' }, { type: 'xtream', server: 'http://srv:8080', username: 'u', password: 'p' }), 'Xtream gleich');
    ok(!D.sameConnection({ type: 'xtream', server: 'http://srv:8080', username: 'u', password: 'p' }, { type: 'xtream', server: 'http://srv:8080', username: 'u', password: 'x' }), 'anderes Passwort');
  });

  t(G, 'Auf dem Gerät gelöschte Playlist kommt beim nächsten Abgleich nicht zurück', function () {
    var before = D.Store.get('profiles', []), pend = D.Store.get('cloudDel', []);
    try {
      D.Store.set('profiles', []);
      D.Store.set('cloudDel', ['remote-weg']);
      var r = D.Cloud.apply([{ id: 'remote-weg', type: 'm3u', name: 'Gelöscht', url: 'http://x/a.m3u' }]);
      eq(r.changed, false, 'nichts übernommen');
      eq(D.Store.get('profiles', []).length, 0);
    } finally { D.Store.set('profiles', before); D.Store.set('cloudDel', pend); }
  });

  t(G, 'Verspätete Upload-Antwort: Online-Kopie wird mit der Playlist verknüpft statt verdoppelt', function () {
    var before = D.Store.get('profiles', []);
    try {
      D.Store.set('profiles', [{ id: 'lokal1', type: 'm3u', name: 'Lokal', url: 'http://x/a.m3u' }]);
      D.Cloud.apply([{ id: 'r9', type: 'm3u', name: 'Lokal', url: 'http://x/a.m3u' }]);
      var l = D.Store.get('profiles', []);
      eq(l.length, 1, 'keine Kopie');
      eq(l[0].remoteId, 'r9', 'verknüpft');
    } finally { D.Store.set('profiles', before); }
  });

  // Erays Wunsch 18.11.2026: Ist eine Playlist da, direkt auf die Startseite – nicht auf „Welche Playlist möchtest du öffnen?“
  t(G, 'Laufende Playlist auf der Webseite ersetzt: die neue öffnet sich direkt (keine Playlist-Auswahl)', function () {
    var before = D.Store.get('profiles', []), act = D.Store.get('active'), keepProf = D.App.profile, keepProv = D.App.provider;
    var keepOpen = D.Shell.open, keepExp = D.Expiry.check, opened = 0;
    try {
      D.Shell.open = function () { opened++; };
      D.Expiry.check = function () {};
      var alt = { id: 'p-alt', type: 'm3u', name: 'Alt', url: 'http://x/alt.m3u', remoteId: 'r-alt' };
      D.Store.set('profiles', [alt]);
      D.Store.set('active', 'p-alt');
      D.App.profile = alt;
      D.Cloud.apply([{ id: 'r-neu', type: 'm3u', name: 'Neu', url: 'http://x/neu.m3u' }]);
      ok(D.App.profile && D.App.profile.name === 'Neu', 'neue Playlist ist aktiv: ' + (D.App.profile && D.App.profile.name));
      eq(D.Store.get('active'), D.App.profile.id, 'als aktiv gemerkt');
      eq(opened, 1, 'Startseite geöffnet (vorher: Playlist-Auswahl)');
    } finally {
      D.Shell.open = keepOpen; D.Expiry.check = keepExp;
      D.Store.set('profiles', before); if (act) D.Store.set('active', act); else D.Store.del('active');
      D.App.profile = keepProf; D.App.provider = keepProv;
    }
  });

  // Seit 1.15.14 bekommt jede in der App angelegte Playlist cloud: true (Schalter weg); ältere ohne Freigabe bleiben auf dem Gerät
  t(G, 'Datenschutz: ältere Playlists ohne Freigabe werden nicht hochgeladen, nur die mit cloud: true', function () {
    var before = D.Store.get('profiles', []), realRpc = D.Cloud.rpc, wasReg = D.Cloud.registered, sent = [];
    try {
      D.Store.set('profiles', [
        { id: 'ohne', type: 'xtream', name: 'Ohne Zustimmung', server: 'http://s', username: 'u', password: 'geheim' },
        { id: 'mit', type: 'm3u', name: 'Mit Zustimmung', url: 'http://x/a.m3u', cloud: true }
      ]);
      D.Cloud.registered = true;
      D.Cloud.rpc = function (fn, body) { sent.push(fn + ':' + body.p_name); return Promise.resolve({ ok: true, id: 'r-' + sent.length }); };
      D.Cloud.upload();
      return Test.wait(50).then(function () {
        eq(sent, ['add_playlist:Mit Zustimmung'], 'nur die freigegebene Playlist');
      });
    } finally {
      setTimeout(function () { D.Cloud.rpc = realRpc; D.Cloud.registered = wasReg; D.Store.set('profiles', before); }, 100);
    }
  });

  // 1.15.15: Name beim Hinzufügen schon ausgefüllt (Erays Wunsch 10.12.2026)
  t(G, 'Neue Playlist: Namensvorschlag „Meine Playlist“, bei Gleichstand mit Nummer', function () {
    var base = D.Profiles.suggestName([]);   // „Meine Playlist“ in der eingestellten Sprache
    eq(D.Profiles.suggestName(['Wohnzimmer', 'Demo']), base, 'andere Namen stören nicht');
    eq(D.Profiles.suggestName([base]), base + ' 2', 'zweite');
    eq(D.Profiles.suggestName([base, base + ' 2', base.toUpperCase() + ' 3']), base + ' 4', 'Groß/klein egal, nächste freie Nummer');
    var before = D.Store.get('profiles', []);
    try {
      D.Store.set('profiles', [{ id: 'a', type: 'm3u', name: base, url: 'http://x/a.m3u' }]);
      eq(D.Profiles.suggestName(), base + ' 2', 'ohne Liste: nimmt die Playlists auf dem Gerät');
    } finally { D.Store.set('profiles', before); }
  });

  t(G, 'Online-Dienst: sicherer Weg mit Token, sonst bisheriger Weg mit KEY', function () {
    var realRpc = D.Cloud.rpc, mode = D.Cloud.mode, sent = [];
    D.Cloud.rpc = function (fn, body) { sent.push(fn + ':' + (body.p_token ? 'token' : '') + (body.p_key ? 'key' : '')); return Promise.resolve({ ok: true }); };
    try {
      D.Cloud.mode = 'token'; D.Cloud.call('list_playlists', { p_mac: 'AA:BB:CC:DD:EE:FF' });
      D.Cloud.mode = 'legacy'; D.Cloud.call('list_playlists', { p_mac: 'AA:BB:CC:DD:EE:FF' });
      eq(sent, ['app_list_playlists:token', 'list_playlists:key']);
    } finally { D.Cloud.rpc = realRpc; D.Cloud.mode = mode; }
  });

  t(G, 'Anmeldung: fehlt die neue Datenbank-Funktion, wird der bisherige Weg genommen', function () {
    var realRpc = D.Cloud.rpc, mode = D.Cloud.mode, sent = [];
    D.Cloud.rpc = function (fn) {
      sent.push(fn);
      return Promise.resolve(fn === 'app_register' ? { code: 'PGRST202', message: 'Could not find the function' } : { ok: true });
    };
    return D.Cloud.register().then(function (r) {
      eq(sent, ['app_register', 'register_device']); eq(D.Cloud.mode, 'legacy'); ok(r.ok);
    }).then(function () { D.Cloud.rpc = realRpc; D.Cloud.mode = mode; }, function (e) { D.Cloud.rpc = realRpc; D.Cloud.mode = mode; throw e; });
  });

  t(G, 'TV-Player (Android): Übergabe bleibt klein – auch bei 30.000 Sendern mit langen Adressen', function () {
    var realPlugin = D.NativePlayer.plugin, realProv = D.App.provider, sent = null;
    var long = new Array(1200).join('x');   // Adresse mit sehr langem Zugangs-Token
    D.NativePlayer.plugin = function () { return { play: function (o) { sent = o; return Promise.resolve({}); } }; };
    D.App.provider = { streamUrl: function (it) { return { url: 'http://srv.example/live/' + long + '/' + it.id + '.ts' }; } };
    var list = [];
    for (var i = 0; i < 30000; i++) list.push({ kind: 'live', id: 'c' + i, name: 'Sender ' + i, num: i + 1 });
    var item = list[15000];
    return D.NativePlayer.play(item, { list: list, index: 15000 }).then(function () {
      var size = JSON.stringify(sent.items).length;
      ok(size <= 200000, 'Größe ' + size + ' Zeichen');
      eq(sent.items[sent.index].title, '15001   Sender 15000', 'aktueller Sender an der richtigen Stelle');
      ok(sent.items.length > 10, 'genug Nachbarn zum Umschalten: ' + sent.items.length);
    }).then(cleanup, function (e) { cleanup(); throw e; });
    function cleanup() { D.NativePlayer.plugin = realPlugin; D.App.provider = realProv; D.Store.del('recent.none'); D.Store.del('last.none'); }
  });

  function m3uProvider(text, id) {
    var realFetch = window.fetch;
    window.fetch = function () { return Promise.resolve({ ok: true, status: 200, body: null, text: function () { return Promise.resolve(text); } }); };
    var prov = D.makeProvider({ id: id, type: 'm3u', name: 'Test', url: 'http://test.invalid/' + id + '.m3u' });
    return prov.items('live', '__all').then(function (l) { window.fetch = realFetch; return { prov: prov, live: l }; }, function (e) { window.fetch = realFetch; throw e; });
  }
  var PL1 = '#EXTM3U\n#EXTINF:-1 group-title="News",Sender A\nhttp://x.invalid/a.ts\n#EXTINF:-1 group-title="News",Sender B\nhttp://x.invalid/b.ts\n';
  var PL2 = '#EXTM3U\n#EXTINF:-1 group-title="News",Neuer Sender\nhttp://x.invalid/neu.ts\n#EXTINF:-1 group-title="News",Sender A\nhttp://x.invalid/a.ts\n#EXTINF:-1 group-title="News",Sender B\nhttp://x.invalid/b.ts\n';

  t(G, 'M3U: Kennung bleibt gleich, wenn der Anbieter oben einen Sender einfügt (Favoriten rutschen nicht mehr)', function () {
    var a, b;
    return m3uProvider(PL1, 'idtest1').then(function (r) { a = r.live; return m3uProvider(PL2, 'idtest2'); }).then(function (r) {
      b = r.live;
      var idB1 = a.filter(function (x) { return x.name === 'Sender B'; })[0].id;
      var idB2 = b.filter(function (x) { return x.name === 'Sender B'; })[0].id;
      eq(idB1, idB2, 'Sender B behält seine Kennung');
      ok(!/^l\d+$/.test(idB1), 'keine Positions-Kennung mehr: ' + idB1);
    }).then(function () { ['idtest1', 'idtest2'].forEach(function (p) { D.Store.del('idv.' + p); }); });
  });

  t(G, 'M3U: gespeicherte Favoriten, Weiterschauen und Häkchen werden einmalig auf die neue Kennung umgestellt', function () {
    var P = 'idtest3';
    D.Store.set('fav.' + P, { live: [{ kind: 'live', id: 'l1', name: 'Sender B', url: 'http://x.invalid/b.ts' }], movie: [], series: [] });
    D.Store.set('recent.' + P, [{ kind: 'live', id: 'l0', name: 'Sender A', url: 'http://x.invalid/a.ts' }]);
    D.Store.set('seen.' + P, { 'live:l1': 123 });
    D.Store.set('resume.' + P, { 'live:l0': { t: 50, d: 100, at: 1, item: { kind: 'live', id: 'l0', url: 'http://x.invalid/a.ts' } } });
    D.Store.del('idv.' + P);
    // Der Anbieter hat inzwischen oben einen Sender eingefügt: Zuordnung muss über die Adresse laufen, nicht über die Position
    return m3uProvider(PL2, P).then(function (r) {
      var A = r.live.filter(function (x) { return x.name === 'Sender A'; })[0].id, B = r.live.filter(function (x) { return x.name === 'Sender B'; })[0].id;
      eq(D.Store.get('fav.' + P).live[0].id, B, 'Favorit zeigt weiter auf Sender B');
      eq(D.Store.get('recent.' + P)[0].id, A, 'Zuletzt gesehen: Sender A');
      ok(D.Store.get('resume.' + P)['live:' + A], 'Weiterschauen umgestellt');
      eq(D.Store.get('idv.' + P), 2, 'Umstellung gemerkt (läuft nur einmal)');
    }).then(function () { ['fav', 'recent', 'seen', 'resume', 'idv'].forEach(function (k) { D.Store.del(k + '.' + P); }); });
  });

  t(G, 'Xtream: abgelaufener Zugang wird als Fehler gemeldet, nicht als leere Liste', function () {
    var realFetch = window.fetch;
    window.fetch = function (url) {
      var body = /action=/.test(url) ? { user_info: { auth: 1, status: 'Expired' } } : { user_info: { auth: 1, status: 'Expired' } };
      return Promise.resolve({ ok: true, status: 200, body: null, text: function () { return Promise.resolve(JSON.stringify(body)); } });
    };
    var p = D.makeProvider({ type: 'xtream', server: 'http://test.invalid:8080', username: 'u', password: 'p' });
    return p.items('live', '__all').then(function (l) {
      window.fetch = realFetch; ok(false, 'hätte Fehler melden müssen, kam: ' + l.length + ' Einträge');
    }, function (e) {
      window.fetch = realFetch; ok(/abgelaufen/.test(e.message) && !/Expired/.test(e.message), 'Meldung: ' + e.message);
    });
  });

  t(G, 'Serien: Folgentext aus verschiedenen Feldern der Anbieter (plot, overview, description, an der Folge)', function () {
    eq(D.epPlot({ info: { plot: '  Ein  Mord im Hafen. ' } }), 'Ein Mord im Hafen.', 'info.plot, Leerraum bereinigt');
    eq(D.epPlot({ info: { overview: 'Neue Spur.' } }), 'Neue Spur.', 'info.overview');
    eq(D.epPlot({ info: { plot: 'N/A', description: 'Das Finale.' } }), 'Das Finale.', 'Platzhalter übersprungen');
    eq(D.epPlot({ info: [], plot: 'Direkt an der Folge.' }), 'Direkt an der Folge.', 'info als leere Liste, Text an der Folge');
    eq(D.epPlot({ info: '{"plot":"Als JSON-Text."}' }), 'Als JSON-Text.', 'info als JSON-Text');
    eq(D.epPlot({ info: { plot: 'No Data' } }), '', 'nur Platzhalter → kein Text');
    eq(D.epPlot(null), '', 'ohne Daten');
    var realFetch = window.fetch;
    window.fetch = function (url) {
      var body = /get_series_info/.test(url) ? { info: { plot: 'Serie' }, episodes: { '1': [
        { id: '11', episode_num: 2, title: 'Serie - S01E02 - Zwei', info: { overview: 'Text zwei' } },
        { id: '10', episode_num: 1, title: 'Serie - S01E01 - Eins', info: { plot: 'Text eins' } },
        { id: '12', episode_num: 3, title: 'Serie - S01E03 - Drei', info: [] }
      ] } } : { user_info: { auth: 1, status: 'Active' } };
      return Promise.resolve({ ok: true, status: 200, body: null, text: function () { return Promise.resolve(JSON.stringify(body)); } });
    };
    var p = D.makeProvider({ type: 'xtream', server: 'http://serien.invalid:8080', username: 'u', password: 'p' });
    return p.seriesInfo({ id: '5', name: 'Serie' }).then(function (d) {
      window.fetch = realFetch;
      eq(d.seasons[0].episodes.map(function (e) { return [e.num, e.name, e.plot]; }), [[1, 'Eins', 'Text eins'], [2, 'Zwei', 'Text zwei'], [3, 'Drei', '']], 'jede Folge mit ihrem eigenen Text');
    }, function (e) { window.fetch = realFetch; throw e; });
  });

  t(G, 'Fehlerprotokoll: keine Links, Benutzernamen oder Passwörter – und nur die letzten 15', function () {
    var L = D.ErrLog, before = L.list();
    try {
      Store_clear();
      L.add('Wiedergabe', 'Fehler bei http://anbieter.example:8080/live/maxmuster/geheim123/42.ts und get.php?username=maxmuster&password=geheim123');
      var e = L.list()[0];
      ok(e && e.m.indexOf('[Link]') >= 0, 'Link ersetzt: ' + (e && e.m));
      ok(!/maxmuster|geheim123|anbieter/.test(JSON.stringify(L.list())), 'keine Zugangsdaten gespeichert');
      L.add('Wiedergabe', 'gleich'); L.add('Wiedergabe', 'gleich');
      eq(L.list()[L.list().length - 1].n, 2, 'gleicher Fehler wird gezählt statt doppelt gespeichert');
      for (var i = 0; i < 30; i++) L.add('Test', 'Fehler ' + i);
      eq(L.list().length, 15, 'höchstens 15 Einträge');
      eq(L.list()[14].m, 'Fehler 29', 'der neueste bleibt erhalten');
      ok(!/maxmuster|geheim123/.test(D.techInfo()), 'technische Angaben ohne Zugangsdaten');
    } finally {
      try { localStorage.setItem('lumio.errlog', JSON.stringify(before)); } catch (x) {}
    }
    function Store_clear() { try { localStorage.removeItem('lumio.errlog'); } catch (x) {} }
  });

  t('Catch-up', 'Xtream: Archiv-Sender, vergangene Sendungen und Abspiel-Adresse in Serverzeit', function () {
    var realFetch = window.fetch, now = Math.floor(Date.now() / 1000), h0 = now - (now % 3600);
    function two(n) { return n < 10 ? '0' + n : '' + n; }
    function srvTime(ts) { var d = new Date((ts + 7200) * 1000); return d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()) + ' ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) + ':00'; }
    var listings = [], k;
    for (k = -60; k <= 2; k++) {
      var st = h0 + k * 3600;
      listings.push({ title: btoa('Sendung ' + k), description: '', start_timestamp: String(st), stop_timestamp: String(st + 3600),
        start: k === -2 ? '' : srvTime(st), has_archive: st + 3600 <= now ? 1 : 0 });
    }
    window.fetch = function (url) {
      var body = /get_live_streams/.test(url) ? [{ stream_id: 7, name: 'A', category_id: '1', tv_archive: 1, tv_archive_duration: '2' }, { stream_id: 8, name: 'B', category_id: '1', tv_archive: 0 }]
        : /get_simple_data_table/.test(url) ? { epg_listings: listings }
        : { user_info: { auth: 1, status: 'Active' }, server_info: { time_now: srvTime(now), timestamp_now: now } };
      return Promise.resolve({ ok: true, status: 200, body: null, text: function () { return Promise.resolve(JSON.stringify(body)); } });
    };
    var p = D.makeProvider({ type: 'xtream', server: 'http://srv.invalid:8080', username: 'u', password: 'p w' });
    return p.items('live', '__all').then(function (l) {
      eq(l[0].archive, 2, 'Sender mit Archiv: 2 Tage');
      eq(l[1].archive, 0, 'Sender ohne Archiv');
      return p.archive(l[0]).then(function (progs) {
        window.fetch = realFetch;
        ok(progs.length >= 48 && progs.length <= 51, 'nur die letzten 2 Tage (+ laufende Sendung): ' + progs.length);
        ok(progs[0].start <= now && progs[0].end > now, 'neueste zuerst – laufende Sendung oben');
        ok(progs.every(function (e) { return e.start <= now; }), 'keine künftigen Sendungen');
        var e1 = progs[1], it = p.catchup(l[0], e1);
        eq(it.kind, 'catchup', 'eigener Typ');
        eq(it.url, 'http://srv.invalid:8080/timeshift/u/p%20w/60/' + srvTime(e1.start).slice(0, 10) + ':' + srvTime(e1.start).slice(11, 13) + '-' + srvTime(e1.start).slice(14, 16) + '/7.ts', 'Adresse mit Startzeit des Servers');
        ok(/\.m3u8$/.test(it.alt), 'Ersatz-Adresse als HLS');
        var e2 = progs.filter(function (e) { return e.start === h0 - 2 * 3600; })[0];
        eq(e2.at, srvTime(e2.start).slice(0, 10) + ':' + srvTime(e2.start).slice(11, 13) + '-' + srvTime(e2.start).slice(14, 16), 'ohne Zeittext: aus Serverzeit-Abstand (+2 h) berechnet');
        eq(p.streamUrl(it).url, it.url, 'Player nimmt die Catch-up-Adresse');
      });
    }).catch(function (e) { window.fetch = realFetch; throw e; });
  });

  t('Catch-up', 'Programmführer-Zeit: Verschiebung um +1 Std. bei Xtream und M3U', function () {
    var realFetch = window.fetch, now = Math.floor(Date.now() / 1000), h0 = now - (now % 3600), listings = [], k;
    for (k = -3; k <= 3; k++) listings.push({ title: btoa('S' + k), description: '', start_timestamp: String(h0 + k * 3600), stop_timestamp: String(h0 + (k + 1) * 3600) });
    window.fetch = function (url) {
      var body = /get_simple_data_table/.test(url) ? { epg_listings: listings } : /get_short_epg/.test(url) ? { epg_listings: listings.slice(3) } : {};
      return Promise.resolve({ ok: true, status: 200, body: null, text: function () { return Promise.resolve(JSON.stringify(body)); } });
    };
    var prof = { type: 'xtream', server: 'http://srv.invalid', username: 'u', password: 'p', epgShift: 60 };
    var p = D.makeProvider(prof);
    return p.epg({ id: '1' }, 3).then(function (l) {
      eq(l[0].title, 'S-1', 'läuft gerade: die Sendung, die laut Programm eine Stunde früher war');
      eq(l[0].start, h0, 'um eine Stunde verschoben');
      prof.epgShift = 0;
      return p.epg({ id: '1' }, 3);
    }).then(function (l) {
      window.fetch = realFetch;
      eq(l[0].title, 'S0', 'ohne Verschiebung wie vom Server');
      eq(l[0].start, h0, 'Originalzeit');
    }, function (e) { window.fetch = realFetch; throw e; });
  });

  t(G, 'Kategorien: anheften, umbenennen – Umbenennen hebt die Kindersicherung nicht auf', function () {
    var C = D.CatPrefs, key = 'lumio.' + C.key(), before = localStorage.getItem(key), sBefore = localStorage.getItem('lumio.settings');
    try {
      localStorage.removeItem(key);
      var cats = [{ id: '1', name: 'Nachrichten' }, { id: '2', name: 'Sport' }, { id: '3', name: 'XXX Adults' }, { id: '4', name: 'Kinder' }];
      C.togglePin('live', '4'); C.togglePin('live', '2');
      C.setName('live', '3', 'Doku'); C.set('live', 'hide', '1', true);
      var v = D.visibleCats('live', cats);
      eq(v.map(function (c) { return c.name; }).join(','), 'Kinder,Sport,Doku', 'ausgeblendet weg, angeheftete zuerst (in Reihenfolge), eigener Name');
      eq(v[2].orig, 'XXX Adults', 'Originalname bleibt erhalten');
      ok(D.Parental.isAdult(v[2]), 'umbenannte Erwachsenen-Kategorie wird weiter erkannt');
      eq(cats[2].name, 'XXX Adults', 'Liste des Anbieters bleibt unverändert');
      C.setName('live', '3', '');
      eq(D.visibleCats('live', cats)[2].name, 'XXX Adults', 'leerer Name = Originalname');
    } finally {
      if (before === null) localStorage.removeItem(key); else localStorage.setItem(key, before);
      if (sBefore !== null) localStorage.setItem('lumio.settings', sBefore);
    }
  });

  t('Catch-up', 'M3U: Catch-up-Angaben lesen und Archiv-Adressen bauen (default, append, shift, flussonic, xc)', function () {
    var m3u = '#EXTM3U url-tvg="http://epg.invalid/e.xml" catchup="shift" catchup-days="2"\n' +
      '#EXTINF:-1 tvg-id="a" catchup="default" catchup-days="7" catchup-source="http://cdn.invalid/a/{utc}/{utcend}/{Y}-{m}-{d}:{H}-{M}.m3u8",A\nhttp://cdn.invalid/a/live.m3u8\n' +
      '#EXTINF:-1 catchup="append" catchup-days="3" catchup-source="?start=${start}&dur=${duration}",B\nhttp://cdn.invalid/b.m3u8?token=1\n' +
      '#EXTINF:-1,C (Vorgabe aus Kopfzeile)\nhttp://cdn.invalid/c.m3u8\n' +
      '#EXTINF:-1 catchup="flussonic" catchup-days="1",D\nhttp://fs.invalid/kanal/index.m3u8?token=x\n' +
      '#EXTINF:-1 catchup="xc" catchup-days="4",E\nhttp://xc.invalid:8080/user/pass/123.ts\n' +
      '#EXTINF:-1 timeshift="5",F\nhttp://old.invalid/f.m3u8\n' +
      '#EXTINF:-1 catchup="flussonic",G (unbekannte Form)\nhttp://fs.invalid/kanal/live.php\n';
    var e = D.parseM3U(m3u), byName = {};
    e.forEach(function (x) { byName[x.name.charAt(0)] = x; });
    var st = Date.UTC(2026, 10, 9, 18, 0, 0) / 1000, en = st + 3600;
    function url(n) { var x = byName[n]; return D.catchupUrl({ url: x.url, cu: x.cu }, st, en); }
    eq(byName.A.cu.d, 7, 'catchup-days');
    eq(url('A'), 'http://cdn.invalid/a/' + st + '/' + en + '/2026-11-09:18-00.m3u8', 'default mit Vorlage');
    eq(url('B'), 'http://cdn.invalid/b.m3u8?token=1?start=' + st + '&dur=3600', 'append hängt die Vorlage an');
    ok(/^http:\/\/cdn\.invalid\/c\.m3u8\?utc=\d+&lutc=\d+$/.test(url('C')) && url('C').indexOf('utc=' + st) > 0, 'Vorgabe aus der Kopfzeile: shift → ' + url('C'));
    eq(byName.C.cu.d, 2, 'Tage aus der Kopfzeile');
    eq(url('D'), 'http://fs.invalid/kanal/index-' + st + '-3600.m3u8?token=x', 'flussonic');
    eq(url('E'), 'http://xc.invalid:8080/timeshift/user/pass/60/2026-11-09:18-00/123.ts', 'xc');
    ok(/f\.m3u8\?utc=/.test(url('F')) && byName.F.cu.d === 5, 'alte Form timeshift="5"');
    eq(url('G'), null, 'unbekannte Form → kein Catch-up');
  });

  t('Sichern', 'Sichern und auf einem „neuen Gerät“ wiederherstellen: ohne Passwörter, Zuordnung über Fingerabdruck', function () {
    var S = D.Store, B = D.Backup, saved = {}, k;
    // aktuellen Zustand merken (Test läuft im echten Speicher der Test-Seite)
    for (k = 0; k < localStorage.length; k++) { var n = localStorage.key(k); if (n.indexOf('lumio.') === 0) saved[n] = localStorage.getItem(n); }
    var settingsBefore = JSON.stringify(D.Settings.data);
    try {
      var A = { id: 'altA', type: 'xtream', name: 'Mein TV', server: 'http://srv.invalid:8080/', username: 'Max', password: 'geheim123' };
      var M = { id: 'altM', type: 'm3u', name: 'Liste', url: 'http://m3u.invalid/get.php?username=u&password=geheimM' };
      D.Profiles.save([A, M]);
      S.set('fav.altA', { live: [{ kind: 'live', id: '7', name: 'Sender 7' }], movie: [], series: [] });
      S.set('cats.altA', { hide: { live: { '3': 1 } }, pin: { live: ['5'] } });
      S.set('hidech.altM', { 'l-abc': 'Teleshop' });
      D.Settings.data = { lang: 'de', theme: 'light', parentPin: 'hash-pin', deviceType: 'tv' };
      var b = B.build(), js = JSON.stringify(b);
      ok(js.indexOf('geheim') < 0 && js.indexOf('get.php') < 0 && js.indexOf('srv.invalid') < 0, 'keine Passwörter, Links oder Server in der Sicherung');
      ok(js.indexOf('hash-pin') < 0 && !b.settings.deviceType, 'keine PIN, kein Gerätetyp');
      eq(b.lists.length, 2, 'beide Playlists');
      // „neues Gerät“: andere Kennungen, Xtream mit anderer Schreibweise; M3U fehlt noch
      D.Profiles.save([{ id: 'neuA', type: 'xtream', name: 'TV', server: 'http://SRV.invalid:8080', username: 'max', password: 'geheim123' }]);
      ['fav.altA', 'cats.altA', 'hidech.altM'].forEach(function (x) { S.del(x); });
      D.Settings.data = { lang: 'en', deviceType: 'touch' };
      var res = B.apply({ backup: b, playlists: [] });
      eq(res.matched, 1, 'Xtream-Playlist wiedererkannt');
      eq(res.waiting, 1, 'M3U wartet, bis sie eingetragen wird');
      eq(S.get('fav.neuA', {}).live[0].id, '7', 'Favoriten übernommen');
      eq(S.get('cats.neuA', {}).pin.live[0], '5', 'Kategorien übernommen');
      eq(D.Settings.data.theme, 'light', 'Einstellung übernommen');
      eq(D.Settings.data.deviceType, 'touch', 'Gerätetyp des neuen Geräts bleibt');
      // M3U wird eingetragen und geöffnet → wartende Daten kommen dazu
      var M2 = { id: 'neuM', type: 'm3u', name: 'Liste', url: 'http://m3u.invalid/get.php?username=u&password=geheimM' };
      ok(B.pendingFor(M2), 'beim Öffnen übernommen');
      eq(S.get('hidech.neuM', {})['l-abc'], 'Teleshop', 'ausgeblendete Sender übernommen');
      ok(!B.pendingFor(M2), 'nur einmal');
      // Playlists von der Webseite (mit Zugangsdaten aus dem Online-Dienst) kommen dazu, ohne Doppel
      var r2 = B.apply({ backup: null, playlists: [{ name: 'TV', type: 'xtream', server: 'http://SRV.invalid:8080', username: 'max', password: 'geheim123' }, { name: 'Neu', type: 'm3u', url: 'http://neu.invalid/x.m3u' }] });
      eq(r2.added, 1, 'nur die neue Playlist hinzugefügt');
    } finally {
      for (k = localStorage.length - 1; k >= 0; k--) { var n2 = localStorage.key(k); if (n2.indexOf('lumio.') === 0) localStorage.removeItem(n2); }
      Object.keys(saved).forEach(function (x) { localStorage.setItem(x, saved[x]); });
      D.Settings.data = JSON.parse(settingsBefore);
    }
  });

  // Gesamtprüfung 12.12.2026: gemerkte Einträge trugen ihre Abspiel-Adresse (bei M3U mit Benutzername und Passwort) in die Sicherung
  t('Sichern', 'Sicherung enthält keine Sender-Adressen; nach dem Wiederherstellen findet die M3U-Playlist die Adresse selbst', function () {
    var S = D.Store, B = D.Backup, saved = {}, k;
    for (k = 0; k < localStorage.length; k++) { var n = localStorage.key(k); if (n.indexOf('lumio.') === 0) saved[n] = localStorage.getItem(n); }
    function restore() {
      for (var i = localStorage.length - 1; i >= 0; i--) { var n2 = localStorage.key(i); if (n2.indexOf('lumio.') === 0) localStorage.removeItem(n2); }
      Object.keys(saved).forEach(function (x) { localStorage.setItem(x, saved[x]); });
    }
    var Q = '?username=u&password=geheimM';
    var m3u = '#EXTM3U\n' +
      '#EXTINF:-1 group-title="Nachrichten",News 24\nhttp://s.invalid/live/1.ts' + Q + '\n' +
      '#EXTINF:-1 group-title="Kino",Ein Film (2024)\nhttp://s.invalid/movie/7.mp4' + Q + '\n' +
      '#EXTINF:-1 group-title="Serien",Meine Serie S01E01\nhttp://s.invalid/series/8.mkv' + Q + '\n';
    var prof = { id: 'sichM', type: 'm3u', name: 'Liste', url: 'data:text/plain;charset=utf-8,' + encodeURIComponent(m3u) };
    var p = D.makeProvider(prof);
    function cut(x) { var o = {}; ['kind', 'id', 'name', 'url', 'catId', 'seriesId'].forEach(function (f) { if (x[f] !== undefined) o[f] = x[f]; }); return o; }
    return Promise.all([p.items('live'), p.items('movie'), p.items('series')]).then(function (r) {
      return p.seriesInfo(r[2][0]).then(function (info) {
        var live = cut(r[0][0]), movie = cut(r[1][0]), ep = cut(info.seasons[0].episodes[0]);
        ok(/geheimM/.test(live.url) && /geheimM/.test(movie.url) && /geheimM/.test(ep.url), 'Ausgangslage: gemerkte Einträge tragen die Adresse');
        D.Profiles.save([prof, { id: 'sichX', type: 'xtream', name: 'TV', server: 'http://srv.invalid:8080', username: 'Max', password: 'geheim123' }]);
        S.set('fav.sichM', { live: [live], movie: [movie], series: [] });
        S.set('recent.sichM', [live]);
        S.set('last.sichM', { item: live, at: 1 });
        S.set('later.sichM', [movie]);
        S.set('resume.sichM', { 'episode:x': { t: 60, d: 600, at: 1, item: ep } });
        S.set('upnext.sichM', { s1: { at: 1, done: ep, next: ep } });
        S.set('cats.sichM', { hide: { live: { url: 1, alt: 1 } } });
        var cu = { kind: 'catchup', id: '5@1', name: 'Archiv', url: 'http://srv.invalid:8080/timeshift/Max/geheim123/60/x/5.ts', alt: 'http://srv.invalid:8080/timeshift/Max/geheim123/60/x/5.m3u8' };
        S.set('resume.sichX', { 'catchup:5@1': { t: 5, d: 60, at: 1, item: cu }, 'movie:9': { t: 5, d: 600, at: 1, item: { kind: 'movie', id: '9', name: 'Film 9', ext: 'mkv' } } });
        S.set('recent.sichX', [cu, { kind: 'live', id: '3', name: 'Sender 3', logo: 'http://srv.invalid:8080/logo.png?username=Max&password=geheim123', backdrop: 'http://bild.invalid/a.jpg' }]);
        var b = B.build(), js = JSON.stringify(b);
        ok(js.indexOf('geheim') < 0, 'kein Passwort in der Sicherung');
        ok(js.indexOf('s.invalid/') < 0 && js.indexOf('srv.invalid') < 0 && js.indexOf('timeshift') < 0, 'keine Sender- und Archiv-Adressen in der Sicherung');
        var lm = b.lists.filter(function (l) { return l.type === 'm3u'; })[0], lx = b.lists.filter(function (l) { return l.type === 'xtream'; })[0];
        eq(lm.d.fav.live[0].id, live.id, 'Favorit bleibt (mit Kennung und Name)');
        eq(lm.d.fav.live[0].name, 'News 24');
        ok(lm.d.resume['episode:x'] && lm.d.resume['episode:x'].t === 60, 'Weiterschauen bleibt');
        ok(lm.d.cats.hide.live.url === 1 && lm.d.cats.hide.live.alt === 1, 'Kategorien namens „url“/„alt“ bleiben unangetastet');
        ok(!lx.d.resume['catchup:5@1'] && lx.d.resume['movie:9'], 'Archiv-Aufnahme nicht gesichert, Film schon');
        eq(lx.d.recent.length, 1, 'Archiv-Aufnahme auch nicht in „Zuletzt gesehen“');
        ok(!lx.d.recent[0].logo && lx.d.recent[0].backdrop === 'http://bild.invalid/a.jpg', 'Bild-Adresse mit Zugangsdaten fällt weg, normale bleibt');
        ok(/geheimM/.test(S.get('fav.sichM', {}).live[0].url), 'auf dem Gerät selbst bleibt alles, wie es war');
        // Wiederherstellen: Einträge ohne Adresse spielen trotzdem – die Playlist kennt sie über die Kennung
        eq(p.streamUrl(lm.d.fav.live[0]).url, live.url, 'Sender: Adresse gefunden');
        eq(p.streamUrl(lm.d.later[0]).url, movie.url, 'Film: Adresse gefunden');
        eq(p.streamUrl(lm.d.resume['episode:x'].item).url, ep.url, 'Folge: Adresse gefunden');
        eq(p.streamUrl(lm.d.upnext.s1.next).url, ep.url, 'Nächste Folge: Adresse gefunden');
        eq(p.streamUrl({ kind: 'movie', id: 'gibt-es-nicht' }).url, undefined, 'unbekannter Eintrag: keine falsche Adresse');
        eq(p.streamUrl(live).url, live.url, 'Eintrag mit Adresse unverändert');
      });
    }).then(restore, function (e) { restore(); throw e; });
  });

  t('Filme & Serien', 'Nächste Folge in „Weiterschauen“, „Neue Folgen“, Sortieren und Gesehene ausblenden', function () {
    var saved = {}, k, n;
    for (k = 0; k < localStorage.length; k++) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) saved[n] = localStorage.getItem(n); }
    var sBefore = JSON.stringify(D.Settings.data), profBefore = D.App.profile;
    try {
      D.App.profile = { id: 'vodtest', type: 'xtream' };
      ['seen', 'resume', 'upnext', 'swatch'].forEach(function (x) { localStorage.removeItem('lumio.' + x + '.vodtest'); });
      var eps = [1, 2, 3].map(function (i) { return { kind: 'episode', id: 'e' + i, name: 'Folge ' + i, season: 1, num: i, seriesId: 's9', seriesName: 'Serie' }; });
      // Player kennt die Folgenliste; Folge 1 zu Ende → Serie mit Folge 2 in „Weiterschauen“
      D.UpNext.hint(eps);
      D.Seen.add(eps[0]);
      var e = D.UpNext.entries();
      eq(e.length, 1, 'ein Eintrag');
      eq(e[0].item.id, 'e2', 'nächste Folge');
      eq(e[0].upNext.series.name, 'Serie', 'Serienname');
      // Folge 2 angefangen → Eintrag weicht der angefangenen Folge
      D.Resume.set(eps[1], 300, 2700);
      eq(D.UpNext.entries().length, 0, 'angefangene Folge geht vor');
      // Von Hand gesehen markieren entfernt den Fortsetzen-Punkt
      D.Seen.setMany([eps[1]], true);
      ok(D.Seen.has(eps[1]) && !D.Resume.get(eps[1]), 'gesehen markiert, kein Fortsetzen mehr');
      D.Seen.setMany([eps[1]], false);
      ok(!D.Seen.has(eps[1]), 'wieder ungesehen');
      // Neue Folgen: Anbieter hat die Serie nach dem letzten Schauen geändert
      D.SeriesWatch.touch('s9');
      var later = { kind: 'series', id: 's9', added: String(Math.floor(Date.now() / 1000) + 3600) };
      var older = { kind: 'series', id: 's9', added: String(Math.floor(Date.now() / 1000) - 3600) };
      ok(D.SeriesWatch.hasNew(later), 'neue Folgen erkannt');
      ok(!D.SeriesWatch.hasNew(older), 'keine neuen Folgen');
      ok(!D.SeriesWatch.hasNew({ kind: 'series', id: 'nie', added: later.added }), 'nie geschaut → kein Hinweis');
      // Sortieren und Gesehene ausblenden
      var films = [
        { kind: 'movie', id: 'a', name: 'Zebra (2019)', rating: '6.1', added: '100' },
        { kind: 'movie', id: 'b', name: 'Apfel', year: '2024', rating: '8.4', added: '300' },
        { kind: 'movie', id: 'c', name: 'Mond (2021)', rating: '7.0', added: '200' }];
      function ids(l) { return l.map(function (x) { return x.id; }).join(''); }
      D.Settings.data.vodSort = { movie: 'az' }; eq(ids(D.sortVod('movie', films)), 'bca', 'A–Z');
      D.Settings.data.vodSort = { movie: 'rating' }; eq(ids(D.sortVod('movie', films)), 'bca', 'Bewertung');
      D.Settings.data.vodSort = { movie: 'year' }; eq(ids(D.sortVod('movie', films)), 'bca', 'Jahr (auch aus dem Namen)');
      D.Settings.data.vodSort = { movie: 'new' }; eq(ids(D.sortVod('movie', films)), 'bca', 'Neueste');
      D.Settings.data.vodSort = { movie: 'default' }; eq(ids(D.sortVod('movie', films)), 'abc', 'wie beim Anbieter');
      eq(ids(D.sortVod('movie', films, true)), 'bca', '„Alle“: neueste zuerst wie bisher');
      D.Seen.setMany([films[1]], true);
      D.Settings.data.vodHide = { movie: true };
      eq(ids(D.sortVod('movie', films)), 'ac', 'gesehener Film ausgeblendet');
      eq(films.length, 3, 'Liste des Anbieters unverändert');
    } finally {
      for (k = localStorage.length - 1; k >= 0; k--) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) localStorage.removeItem(n); }
      Object.keys(saved).forEach(function (x) { localStorage.setItem(x, saved[x]); });
      D.Settings.data = JSON.parse(sBefore); D.App.profile = profBefore;
    }
  });
  // Prüfung 12.12.2026: schickt der Anbieter statt des Films einen kurzen Ersatz-Clip, galt schon der Start als „gesehen“
  t('Filme & Serien', 'Kurze Clips gelten nicht als gesehen; der Hinweis auf die nächste Folge geht nicht verloren', function () {
    var saved = {}, k, n;
    for (k = 0; k < localStorage.length; k++) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) saved[n] = localStorage.getItem(n); }
    var profBefore = D.App.profile, hintsBefore = D.UpNext.hints;
    try {
      D.App.profile = { id: 'cliptest', type: 'xtream' };
      D.UpNext.hints = {};
      ['seen', 'resume', 'upnext'].forEach(function (x) { localStorage.removeItem('lumio.' + x + '.cliptest'); });
      var clip = { kind: 'movie', id: 'clip', name: 'Ersatz-Clip' }, film = { kind: 'movie', id: 'film', name: 'Film' };
      D.Resume.set(clip, 0, 45);
      ok(!D.Seen.has(clip), '45-Sekunden-Clip beim Start: nicht gesehen');
      D.Resume.set(clip, 40, 45);
      ok(!D.Seen.has(clip), '45-Sekunden-Clip am Ende: nicht gesehen');
      D.Resume.set(film, 5360, 5400);
      ok(D.Seen.has(film), 'Film bis kurz vor Schluss: gesehen');
      // Folge aus „Weiterschauen“ kam mit einer Ein-Folgen-Liste – der bekannte Hinweis „danach Folge 2“ wurde gelöscht
      var eps = [1, 2].map(function (i) { return { kind: 'episode', id: 'c' + i, name: 'Folge ' + i, season: 1, num: i, seriesId: 's7', seriesName: 'Serie' }; });
      D.UpNext.hint(eps);
      D.UpNext.hint([eps[0]]);
      D.Seen.add(eps[0]);
      var e = D.UpNext.entries();
      ok(e.length === 1 && e[0].item.id === 'c2', 'nächste Folge bleibt bekannt: ' + (e[0] && e[0].item && e[0].item.id));
    } finally {
      for (k = localStorage.length - 1; k >= 0; k--) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) localStorage.removeItem(n); }
      Object.keys(saved).forEach(function (x) { localStorage.setItem(x, saved[x]); });
      D.App.profile = profBefore; D.UpNext.hints = hintsBefore;
    }
  });
  t('Live TV', 'Erinnerungen (merken, fällig, verfallen) und Sendernummer → Sender', function () {
    var saved = {}, k, n;
    for (k = 0; k < localStorage.length; k++) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) saved[n] = localStorage.getItem(n); }
    var profBefore = D.App.profile, dlg = document.querySelector('#dialog-layer');
    try {
      D.App.profile = { id: 'livetest', type: 'xtream' };
      localStorage.removeItem('lumio.remind.livetest');
      var ch = { kind: 'live', id: '7', name: 'Sender Sieben', num: 7 }, t = Math.floor(Date.now() / 1000);
      var soon = { title: 'Gleich', start: t + 30, end: t + 1800 }, later = { title: 'Später', start: t + 7200, end: t + 9000 };
      ok(D.Reminders.toggle(ch, soon) && D.Reminders.toggle(ch, later), 'zwei Erinnerungen gemerkt');
      ok(D.Reminders.has(ch, soon) && D.Reminders.has(ch, later), 'beide vorhanden');
      // alte Erinnerung (Gerät war aus) verfällt still
      var a = D.Reminders.all();
      a['7@1'] = { ch: ch, title: 'Alt', start: t - 3600, end: t - 600 };
      D.Store.set(D.Reminders.key(), a);
      if (D.Dialog.open) D.Dialog.close();
      D.Reminders.check();
      ok(!D.Reminders.all()['7@1'], 'verpasste Erinnerung gelöscht');
      ok(!D.Reminders.has(ch, soon), 'fällige Erinnerung wurde gezeigt und entfernt');
      ok(D.Reminders.has(ch, later), 'spätere bleibt');
      ok(dlg && /Gleich/.test(dlg.textContent), 'Hinweis „Gleich beginnt“ sichtbar');
      D.Dialog.close();
      eq(D.Reminders.toggle(ch, later), false, 'zweites Drücken löscht');
      // Sendernummer: führende Nullen egal, ungültige Nummern ohne Treffer
      D.NumEntry.map = { 7: ch, 12: { id: '12', name: 'Zwölf' } };
      D.NumEntry.buf = '007'; eq(D.NumEntry.match() && D.NumEntry.match().name, 'Sender Sieben', '007 → Sender 7');
      D.NumEntry.buf = '12'; eq(D.NumEntry.match() && D.NumEntry.match().name, 'Zwölf', '12 → Sender 12');
      D.NumEntry.buf = '99'; eq(D.NumEntry.match(), null, '99 → kein Sender');
    } finally {
      D.NumEntry.buf = ''; D.NumEntry.map = null; D.NumEntry.src = null;
      for (k = localStorage.length - 1; k >= 0; k--) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) localStorage.removeItem(n); }
      Object.keys(saved).forEach(function (x) { localStorage.setItem(x, saved[x]); });
      D.App.profile = profBefore;
    }
  });
  t('Personen', 'Eigene Favoriten je Person, Kinderprofil blendet gesperrte Kategorien aus, Löschen entfernt die Daten', function () {
    var saved = {}, k, n;
    for (k = 0; k < localStorage.length; k++) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) saved[n] = localStorage.getItem(n); }
    var profBefore = D.App.profile, sBefore = JSON.stringify(D.Settings.data);
    try {
      D.App.profile = { id: 'pertest', type: 'xtream' };
      ['persons', 'person'].forEach(function (x) { localStorage.removeItem('lumio.' + x); });
      localStorage.removeItem('lumio.fav.pertest');
      var ch = { kind: 'live', id: '1', name: 'Eins' };
      D.Favs.toggle(ch);
      ok(D.Favs.has(ch), 'erste Person: Favorit gesetzt');
      var kid = D.Persons.add('Lea', true), max = D.Persons.add('Max', false);
      eq(D.Persons.list().length, 3, 'drei Personen');
      localStorage.setItem('lumio.person', JSON.stringify(max.id));
      ok(!D.Favs.has(ch), 'Max hat eigene (leere) Favoriten');
      D.Favs.toggle(ch);
      ok(localStorage.getItem('lumio.fav.pertest~' + max.id), 'Max speichert unter eigenem Schlüssel');
      ok(!D.Persons.kids(), 'Max ist kein Kind');
      var cats = [{ id: 'a', name: 'Nachrichten' }, { id: 'x', name: 'XXX Adult' }];
      eq(D.visibleCats('live', cats).length, 2, 'Erwachsene: alle Kategorien (ohne PIN)');
      localStorage.setItem('lumio.person', JSON.stringify(kid.id));
      ok(D.Persons.kids() && D.Parental.on(), 'Kinderprofil: Kindersicherung immer an');
      eq(D.visibleCats('live', cats).map(function (c) { return c.id; }).join(), 'a', 'Kinderprofil: Erwachsenen-Kategorie fehlt');
      D.Parental.unlocked = true;
      ok(D.Parental.blocked('live', cats[1]), 'Kinderprofil: lässt sich nicht entsperren');
      D.Parental.unlocked = false;
      // Sicherung enthält die Personen und ihre Daten
      D.Profiles.save([{ id: 'pertest', type: 'xtream', server: 'http://s', username: 'u', password: 'p' }]);
      var b = D.Backup.build();
      eq(b.persons.length, 3, 'Personen in der Sicherung');
      ok(b.lists[0].pd && b.lists[0].pd[max.id] && b.lists[0].pd[max.id].fav, 'Favoriten von Max gesichert');
      // Max löschen: seine Daten sind weg
      D.Persons.remove(max.id);
      ok(!localStorage.getItem('lumio.fav.pertest~' + max.id), 'Daten von Max gelöscht');
      eq(D.Persons.list().length, 2, 'zwei Personen übrig');
    } finally {
      for (k = localStorage.length - 1; k >= 0; k--) { n = localStorage.key(k); if (n.indexOf('lumio.') === 0) localStorage.removeItem(n); }
      Object.keys(saved).forEach(function (x) { localStorage.setItem(x, saved[x]); });
      D.App.profile = profBefore; D.Settings.data = JSON.parse(sBefore); D.Parental.unlocked = false;
    }
  });
  t('Filme & Serien', 'Trailer suchen: Anbieter-Zusätze fallen weg, Jahr kommt dazu', function () {
    eq(D.trailerQuery('DE - Die Feuer 4K', '2024'), 'Die Feuer 2024 Trailer', 'Sprache und Qualität entfernt, Jahr ergänzt');
    eq(D.trailerQuery('|EN| Moonlight [Multi-Sub] (2016)', '2016'), 'Moonlight (2016) Trailer', 'Jahr steht schon im Namen');
    eq(D.trailerQuery('Nacht & Sturm', ''), 'Nacht & Sturm Trailer', 'ohne Jahr');
  });
  t('Start', 'Hinweis zu den Nutzungsbedingungen: klein, blockiert nichts, erscheint nur einmal je Fassung', function () {
    var before = localStorage.getItem('lumio.terms');
    try {
      localStorage.removeItem('lumio.terms');
      Array.prototype.forEach.call(document.querySelectorAll('.terms-note'), function (x) { x.parentNode.removeChild(x); });
      D.Terms.show();
      var n = document.querySelector('.terms-note');
      ok(n, 'Hinweis erscheint');
      ok(!D.Dialog.open, 'kein Dialog, der die App blockiert');
      eq(JSON.parse(localStorage.getItem('lumio.terms')), D.Terms.version, 'gilt als gesehen');
      D.Terms.show();
      eq(document.querySelectorAll('.terms-note').length, 1, 'nicht doppelt');
      if (n && n.parentNode) n.parentNode.removeChild(n);
    } finally {
      if (before == null) localStorage.removeItem('lumio.terms'); else localStorage.setItem('lumio.terms', before);
    }
  });
  t('Player', 'Qualität, Tempo und Ton-Verzögerung erscheinen nur, wenn der Stream sie wirklich kann', function () {
    var P = D.Player;
    // Qualität: nur mit mehreren Stufen, gleiche Höhe einmal, die beste oben
    var hls = { levels: [{ height: 360, bitrate: 8e5 }, { height: 720, bitrate: 3e6 }, { height: 720, bitrate: 2e6 }], autoLevelEnabled: true, currentLevel: -1 };
    var lv = P.levels.call({ hls: hls });
    eq(lv.length, 3, 'Auto + 720p + 360p');
    eq(lv[1].label + ' ' + lv[2].label, '720p 360p', 'beste Stufe oben, doppelte 720p nur einmal');
    ok(lv[0].on, 'Automatisch ist gewählt');
    lv[2].pick(); eq(hls.currentLevel, 0, '360p wählen setzt die richtige Stufe');
    eq(P.levels.call({ hls: { levels: [{ height: 720 }] } }).length, 0, 'eine Stufe: keine Auswahl');
    eq(P.levels.call({ hls: null }).length, 0, 'ohne hls.js: keine Auswahl');
    // Tempo nur bei Filmen und Folgen, nie bei Live
    var v = {};
    P.applyRate.call({ video: v, rate: 2, isVod: function () { return false; } });
    eq(v.playbackRate, 1, 'Live bleibt bei normaler Geschwindigkeit');
    P.applyRate.call({ video: v, rate: 2, isVod: function () { return true; } });
    eq(v.playbackRate, 2, 'Film: doppelte Geschwindigkeit');
    // Ton-Verzögerung nur, wenn das Bild aus einem eigenen Puffer kommt (sonst würde der Ton verstummen)
    ok(!P.delayOk.call({ video: { currentSrc: 'http://anbieter.test/film.mp4' } }), 'direkte Adresse: keine Ton-Verzögerung');
    ok(!P.delayOk.call({ video: null }), 'ohne Video: keine Ton-Verzögerung');
    // Spurnamen: nur die Sprache, wenn der Anbieter nur die Sprache hinschreibt – Zusätze bleiben
    eq(D.trackLabel('English', 'en', 0), D.trackLabel('', 'en', 0), '„English“ → nur Sprachname');
    eq(D.trackLabel('Deutsch', 'ger', 0), D.trackLabel('', 'de', 0), '„Deutsch“ (ger) → nur Sprachname');
    ok(D.trackLabel('English Commentary', 'en', 0).indexOf('English Commentary') >= 0, 'Zusatz bleibt sichtbar');
  });

  t('Player', 'Live-Vorschau vom Wächter stumm geschaltet: im Vollbild kommt der eigene Ton zurück', function () {
    var P = D.Player, before = D.Settings.data.muted, painted = 0;
    try {
      D.Settings.data.muted = false;
      var fake = { autoMuted: true, userMuted: false, video: { muted: true }, paintVol: function () { painted++; } };
      P.restoreSound.call(fake);
      ok(!fake.video.muted, 'Ton wieder an (eigene Einstellung: Ton an)');
      ok(!fake.autoMuted, 'Wächter-Stummschaltung aufgehoben');
      eq(painted, 1, 'Ton-Knopf neu gezeichnet');
      // eigene Einstellung „stumm“ bleibt stumm
      D.Settings.data.muted = true;
      fake = { autoMuted: true, userMuted: true, video: { muted: true }, paintVol: function () {} };
      P.restoreSound.call(fake);
      ok(fake.video.muted, 'selbst stumm geschaltet: bleibt stumm');
      // ohne Wächter-Stummschaltung nichts anfassen (z. B. Ton gerade per Knopf aus)
      D.Settings.data.muted = false;
      fake = { autoMuted: false, video: { muted: true }, paintVol: function () {} };
      P.restoreSound.call(fake);
      ok(fake.video.muted, 'ohne Wächter: unverändert');
      // Vorschau groß machen (derselbe Sender, kein neues load) und Senderwechsel holen den Ton zurück
      ok(String(P.maximize).indexOf('restoreSound') >= 0, 'maximize() ruft restoreSound()');
      ok(String(P.load).indexOf('restoreSound') >= 0, 'load() ruft restoreSound()');
    } finally { D.Settings.data.muted = before; }
  });

  t('Titel', 'Jahr raus aus dem Titel, Folgen ohne Seriennamen, Dauer lesbar, Radio nur echte Radiosender', function () {
    eq(D.cleanTitle('Rocky III (1982)'), 'Rocky III');
    eq(D.cleanTitle('Blade Runner 2049', '2017'), 'Blade Runner 2049', 'Jahreszahl als Teil des Titels bleibt');
    eq(D.cleanTitle('Der Pate - 1972', '1972'), 'Der Pate', 'bekanntes Jahr am Ende fällt weg');
    eq(D.cleanTitle('(2020)'), '(2020)', 'nie ein leerer Titel');
    eq(D.cleanEpName('Murdoch Mysteries - S01E02 - Power', 'Murdoch Mysteries', 2), 'Power');
    eq(D.cleanEpName('Murdoch Mysteries (2008) S01E05', 'Murdoch Mysteries', 5), D.cleanEpName('', '', 5), 'nur Serienname + Nummer → „Folge 5“');
    eq(D.fmtDur('00:45:00'), D.fmtDur(2700), 'hh:mm:ss und Sekunden gleich');
    eq(D.fmtDur('00:00:20'), '', 'unter einer Minute: nichts');
    var ids = { r: 1 };
    ok(D.isRadio({ name: 'Radyo Fenomen', catId: 'r' }, ids) && D.isRadio({ name: 'Power FM HD', catId: 'r' }, ids), 'Radiosender in der Radio-Kategorie');
    ok(!D.isRadio({ name: 'Kral Pop TV HD', catId: 'r' }, ids) && !D.isRadio({ name: 'Radio Bremen TV', catId: 'r' }, ids), 'TV-Sender in gemischter Kategorie zählen nicht');
    ok(D.isRadio({ name: 'Irgendwas', catId: 'x', radio: 1 }, ids), 'vom Anbieter als Radio gekennzeichnet');
  });

  /* QA November 2026 */
  t('Playlists', 'Jede neue Playlist bekommt eine eigene Kennung – auch während eine andere aktiv ist; doppelte werden repariert', function () {
    var P = D.Profiles, keep = localStorage.getItem('lumio.profiles'), was = D.App.profile;
    try {
      localStorage.removeItem('lumio.profiles');
      var a = P.add({ type: 'm3u', name: 'A', url: 'http://a.test/a.m3u' });
      D.App.profile = a;                                  // A ist aktiv (vorher bekam B dann A’s Kennung)
      var b = P.add({ type: 'm3u', name: 'B', url: 'http://b.test/b.m3u' });
      ok(a.id && b.id && a.id !== b.id, 'verschiedene Kennungen: ' + a.id + ' / ' + b.id);
      localStorage.setItem('lumio.profiles', JSON.stringify([{ id: 'x', name: '1' }, { id: 'x', name: '2' }, { name: '3' }]));
      ok(P.fixIds(), 'Reparatur meldet Änderung');
      var ids = P.list().map(function (x) { return x.id; });
      eq(ids[0], 'x', 'erste behält ihre Kennung (und ihre Daten)');
      ok(ids[1] && ids[1] !== 'x' && ids[2] && ids[2] !== ids[1], 'weitere bekommen eigene: ' + ids.join(','));
      ok(!P.fixIds(), 'zweiter Lauf ändert nichts');
    } finally {
      D.App.profile = was;
      if (keep === null) localStorage.removeItem('lumio.profiles'); else localStorage.setItem('lumio.profiles', keep);
    }
  });

  t('Titel', 'Folgen: Serienname anders geschrieben als in der Liste · Initialen in jeder Schrift · Kontostatus verständlich', function () {
    eq(D.cleanEpName('Testserie - S01E02 - Folge 2', 'Testserie 1', 2), 'Folge 2', 'Präfix bis S01E02 fällt weg');
    eq(D.cleanEpName('DE - Dark (2017) - S02E05 - Verloren', 'Dark', 5), 'Verloren');
    eq(D.cleanEpName('Pilot', 'Dark', 1), 'Pilot', 'normaler Titel bleibt');
    eq(D.initials('Первый канал'), 'ПК', 'Kyrillisch');
    eq(D.initials('ΕΡΤ 1'), 'Ε1', 'Griechisch');
    ok(D.initials('قناة الاختبار').length === 2 && !/[?1]/.test(D.initials('قناة الاختبار')), 'Arabisch: zwei Buchstaben, kein „?“');
    eq(D.initials('DE: Das Erste HD'), 'DD');
    ok(!/Expired/.test(D.statusError('Expired').message), 'Expired übersetzt: ' + D.statusError('Expired').message);
    ok(!/Banned/.test(D.statusError('Banned').message), 'Banned übersetzt');
    eq(D.statusError('Active'), null, 'aktiv = kein Fehler');
  });

  t('Alte Geräte', 'Sichtbarkeit auch ohne „isIntersecting“ (Chrome bis 57: LG-Fernseher bis 2019, ältere Android-Boxen)', function () {
    ok(D.isVisible({ isIntersecting: true, intersectionRatio: 0 }), 'neuer Browser: isIntersecting zählt');
    ok(!D.isVisible({ isIntersecting: false, intersectionRatio: 0.5 }), 'neuer Browser: false bleibt false');
    ok(D.isVisible({ intersectionRatio: 0.3 }), 'alter Browser: sichtbar über intersectionRatio');
    ok(!D.isVisible({ intersectionRatio: 0 }), 'alter Browser: nicht sichtbar');
  });

  t('Startseite', '„Top Sender“: ein Sender zählt innerhalb von 10 Minuten nur einmal, „Verlauf löschen“ setzt zurück', function () {
    var k = D.ChanCount.key(), u = k.slice('chcount.'.length), keepC = D.Store.get(k, null), keepR = D.Store.get('recent.' + u, null), keepL = D.Store.get('last.' + u, null);
    var a = { kind: 'live', id: 'tst-ch-a', name: 'Test A' }, b = { kind: 'live', id: 'tst-ch-b', name: 'Test B' }, T0 = Date.now();
    function restore() {
      if (keepC === null) D.Store.del(k); else D.Store.set(k, keepC);
      if (keepR === null) D.Store.del('recent.' + u); else D.Store.set('recent.' + u, keepR);
      if (keepL !== null) D.Store.set('last.' + u, keepL);
    }
    D.Store.del(k);
    return Test.withTime(T0, function () {
      D.ChanCount.add(a); D.ChanCount.add(a); D.ChanCount.add(b);   // Start und Schließen melden denselben Sender doppelt
      D.ChanCount.add({ kind: 'movie', id: 'm1', name: 'Film' });    // Filme zählen nicht
    }).then(function () {
      return Test.withTime(T0 + 11 * 60000, function () { D.ChanCount.add(a); });
    }).then(function () {
      var all = D.ChanCount.all();
      eq(all['tst-ch-a'].n, 2, 'A: zweimal geschaut (nicht dreimal)');
      eq(all['tst-ch-b'].n, 1);
      eq(all.m1, undefined, 'Filme zählen nicht');
      eq(D.ChanCount.top(5).map(function (x) { return x.id; }), ['tst-ch-a', 'tst-ch-b'], 'meistgeschaut zuerst');
      D.clearHistory('live');
      eq(D.ChanCount.top(5).length, 0, '„Verlauf löschen“ (Live TV) leert auch „Top Sender“');
    }).then(restore, function (e) { restore(); throw e; });
  });

  t('Startseite', '„App beim Start“: bisheriger Schalter „Letzten Sender beim Start“ bleibt gültig', function () {
    var s = D.Settings, keepV = s.get('startView'), keepA = s.get('autoLast');
    try {
      s.set('startView', null); s.set('autoLast', undefined);
      eq(D.startView(), 'last', 'Standard wie bisher: letzter Sender');
      s.set('autoLast', false);
      eq(D.startView(), 'home', 'Schalter war aus → Startseite');
      s.set('startView', 'movie');
      eq(D.startView(), 'movie', 'neue Einstellung hat Vorrang');
      s.set('startView', 'quatsch');
      eq(D.startView(), 'home', 'unbekannter Wert → zurück zum Schalter');
    } finally { s.set('startView', keepV === undefined ? null : keepV); s.set('autoLast', keepA); }
  });

  t('Startseite', '„App beim Start: Letzter Sender“ öffnet Live TV (kleiner Player) statt Vollbild', function () {
    eq(D.startTab('last'), 'live', 'Letzter Sender → Reiter Live TV');
    eq(D.startTab('live'), 'live', 'Live TV bleibt Live TV');
    eq(D.startTab('movie'), 'movie', 'Filme');
    eq(D.startTab('series'), 'series', 'Serien');
    eq(D.startTab('home'), 'home', 'Startseite');
    eq(D.startTab('quatsch'), 'home', 'Unbekannt → Startseite');
  });

  t('Programmführer', 'Beschreibung: „\\n“ als Text wird zum echten Zeilenumbruch', function () {
    eq(D.epgText('Leben hinter Stacheldraht.\\n\\nManch ein Gefangener'), 'Leben hinter Stacheldraht.\n\nManch ein Gefangener');
    eq(D.epgText('Zeile 1\\r\\nZeile 2'), 'Zeile 1\nZeile 2', 'Windows-Umbruch');
    eq(D.epgText('A\\tB'), 'A B', 'Tabulator wird Leerzeichen');
    eq(D.epgText('  Text  \\n'), 'Text', 'Ränder weg');
    eq(D.epgText('Echter\nUmbruch bleibt'), 'Echter\nUmbruch bleibt');
    eq(D.epgText(''), '');
    eq(D.epgText(null), '');
  });

  /* Startseite 1.15.9 (Erays Wunsch 15.11.2026): kleines Titelbild mit Top-10-Titeln aus der Playlist, Wechsel alle 6 s */
  t('Startseite', 'Titelbild zeigt nur Top-10-Titel aus der Playlist, nach Platz, mit Schild – sonst die bisherige Auswahl', function () {
    var M = D.Top10Match, keep = D.Store.get('top10.de', null), keepM = M.get('movie'), keepS = M.get('series');
    var data = { v: 1, country: 'DE', services: [{ id: 'netflix', name: 'Netflix', week: '2026-11-08', separate: true,
      movies: [{ rank: 1, title: 'A' }, { rank: 2, title: 'B' }, { rank: 3, title: 'C' }],
      series: [{ rank: 1, title: 'S' }, { rank: 2, title: 'T' }] }] };
    var stamp = D.Top10.stamp(data);
    try {
      D.Store.set('top10.de', { at: Date.now(), d: data });
      eq(D.HERO_EVERY, 6000, 'wechselt alle 6 Sekunden');
      // nur ein Treffer: keine Top-10-Auswahl (dann bleibt die Auswahl aus der Playlist)
      D.Store.set(M.key('movie'), { stamp: stamp, m: { 'netflix:1': { kind: 'movie', id: 'a', name: 'A' } } });
      D.Store.set(M.key('series'), { stamp: stamp, m: {} });
      eq(D.top10Hero(8), null, 'unter 2 Treffern: null');
      // Treffer Film 1, Film 3 (doppelt als Platz 2 – zählt nur einmal), Serie 1; Film 2 und Serie 2 fehlen in der Playlist
      D.Store.set(M.key('movie'), { stamp: stamp, m: { 'netflix:1': { kind: 'movie', id: 'a', name: 'A' }, 'netflix:3': { kind: 'movie', id: 'c', name: 'C' }, 'netflix:2': { kind: 'movie', id: 'a', name: 'A' } } });
      D.Store.set(M.key('series'), { stamp: stamp, m: { 'netflix:1': { kind: 'series', id: 's', name: 'S' } } });
      var it = D.top10Hero(8);
      eq(it.map(function (x) { return x.kind[0] + ':' + x.id; }), ['m:a', 's:s', 'm:c'], 'nach Platz, Film und Serie im Wechsel, ohne Doppelte');
      eq(it[2]._t10, 'Netflix · Top 10 · Platz 3', 'Schild mit Dienst und Platz');
      eq(D.top10Hero(2).length, 2, 'Obergrenze');
      ok(!M.item('movie', 'netflix', 1)._t10, 'gespeicherter Treffer bleibt unverändert');
    } finally {
      if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      if (keepM) D.Store.set(M.key('movie'), keepM); else D.Store.del(M.key('movie'));
      if (keepS) D.Store.set(M.key('series'), keepS); else D.Store.del(M.key('series'));
    }
  });

  /* Startseite 1.15.8: Top-10-Reihen nur aus echten Ranglisten, 5 Filme + 5 Serien, nur Playlist-Titel öffnen */
  t('Startseite', 'Top 10: echte Plätze, Filme und Serien abwechselnd, nichts aufgefüllt; Abgleich mit der Playlist', function () {
    var T10 = D.Top10, M = D.Top10Match, keep = D.Store.get('top10.de', null);
    var keepM = M.get('movie'), keepS = M.get('series');
    var data = { v: 1, country: 'DE', services: [
      { id: 'prime', name: 'Prime Video', week: '2026-11-08', movies: [{ rank: 1, title: 'P1' }], series: [] },
      { id: 'netflix', name: 'Netflix', week: '2026-11-08', separate: true,
        movies: [1, 2, 3, 4, 5, 6, 7].map(function (n) { return { rank: n, title: 'Film ' + n }; }).concat([]),
        series: [{ rank: 1, title: 'Lupin', de: 'Lupin', year: 2021 }, { rank: 3, title: 'Black Doves' }, { rank: 4, title: 'Ghosts' }] },
      { id: 'leer', name: 'Leer', movies: [], series: [] }
    ] };
    data.services[1].movies[0] = { rank: 1, title: 'Collision Course', de: 'Kollisionskurs', year: 2025 };
    data.services[1].movies[1] = { rank: 2, title: 'Sinners', de: 'Blood & Sinners', year: 2025 };
    D.Store.set('top10.de', { at: Date.now(), d: data });
    // Reihenfolge der Dienste: Netflix vor Prime Video, leere Dienste fallen weg
    eq(T10.services(data).map(function (s) { return s.id; }), ['netflix', 'prime']);
    var row = T10.row(data.services[1]);
    eq(row.map(function (x) { return x.kind[0] + x.rank; }), ['m1', 's1', 'm2', 's3', 'm3', 's4', 'm4', 'm5'], '5 Filme, nur 3 Serien – kein Auffüllen, echte Plätze');
    ok(D.t10Key('DE - Kollisionskurs (2025)') === D.t10Key('Kollisionskurs'), 'Sprachkürzel und Jahr fallen weg');
    var list = [
      { kind: 'movie', id: 11, name: 'DE - Kollisionskurs', year: '2025', catId: 1, logo: '' },
      { kind: 'movie', id: 12, name: 'Blood and Sinners', year: '1999', catId: 1 },     // falsches Jahr → anderer Film
      { kind: 'movie', id: 13, name: 'Film 3 4K', catId: 1 },
      // ohne bekanntes Jahr zwei gleichnamige Filme → unklar, welcher gemeint ist → kein Treffer
      { kind: 'movie', id: 14, name: 'Film 4', year: '2001', catId: 1 },
      { kind: 'movie', id: 15, name: 'Film 4', year: '2019', catId: 1 }
    ];
    return M.save('movie', list).then(function () {
      eq(M.item('movie', 'netflix', 1).id, 11, 'deutscher Titel gefunden');
      eq(M.item('movie', 'netflix', 2), null, 'gleicher Name, falsches Jahr: kein Treffer');
      eq(M.item('movie', 'netflix', 3).id, 13, 'Qualitätsangabe stört nicht');
      eq(M.item('movie', 'netflix', 4), null, 'zwei gleichnamige Filme ohne Jahr: kein Treffer');
      ok(M.fresh('movie', data), 'Abgleich passt zur Liste');
      var hit = D.top10Tile(data.services[1], row[0]), miss = D.top10Tile(data.services[1], row[2]);
      eq(hit.querySelector('.t10-n').textContent, '1');
      ok(/film/i.test(hit.querySelector('.t10-tag').textContent), 'Schild FILM');
      ok(!hit.classList.contains('is-missing'), 'Treffer nicht gedimmt');
      ok(miss.classList.contains('is-missing') && miss.querySelector('.t10-miss'), 'kein Treffer: gedimmt mit Hinweis');
      var ser = D.top10Tile(data.services[1], row[1]);
      ok(/serie/i.test(ser.querySelector('.t10-tag').textContent), 'Schild SERIE');
      // kein Treffer: Antippen öffnet nichts (kein Player, keine Detailseite)
      var before = D.Screens.top();
      miss.click();
      return Test.wait(50).then(function () {
        ok(!D.Player.el, 'kein Player');
        eq(D.Screens.top(), before, 'keine Detailseite');
      });
    }).then(function () {
      if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      if (keepM) D.Store.set(M.key('movie'), keepM); else D.Store.del(M.key('movie'));
      if (keepS) D.Store.set(M.key('series'), keepS); else D.Store.del(M.key('series'));
    });
  });

  /* 1.15.9 (Gerätetest 15.11.2026): „Lupin“ stand dreimal in der Playlist (deutsch, türkisch, italienisch) –
     der Abgleich öffnete die italienische Fassung. Jetzt gewinnt die Fassung aus einer Kategorie der App-Sprache. */
  t('Startseite', 'Top 10: bei mehreren Fassungen gewinnt die in der App-Sprache', function () {
    var M = D.Top10Match, keep = D.Store.get('top10.de', null), keepS = M.get('series'), realProv = D.App.provider, realLang = D.Lang.cur;
    var data = { v: 1, country: 'DE', services: [{ id: 'netflix', name: 'Netflix', week: '2026-11-08', separate: true,
      movies: [], series: [{ rank: 2, title: 'Lupin', year: 2021 }] }] };
    D.Store.set('top10.de', { at: Date.now(), d: data });
    var cats = [{ id: 440, name: 'IT | SERIE TV' }, { id: 355, name: 'TR | DİZİLER' }, { id: 346, name: 'DE | SERIEN' }];
    D.App.provider = Object.create(realProv || {});
    D.App.provider.categories = function () { return Promise.resolve(cats); };
    D.Lang.cur = 'de';
    // italienische Fassung mit höherer Bewertung zuerst – trotzdem muss die deutsche gewinnen
    var list = [
      { kind: 'series', id: 13047, name: 'Lupin', year: '2021', rating: '8.5', catId: 440 },
      { kind: 'series', id: 13045, name: 'Lupin', year: '2021', rating: '8', catId: 355 },
      { kind: 'series', id: 1147, name: 'Lupin', year: '2021', rating: '8', catId: 346 }
    ];
    return M.save('series', list).then(function () {
      eq(M.item('series', 'netflix', 2).id, 1147, 'deutsche Fassung');
      ok(M.fresh('series', data), 'Abgleich passt zu Liste und Sprache');
      D.Lang.cur = 'tr';
      ok(!M.fresh('series', data), 'andere App-Sprache → neu abgleichen');
      return M.save('series', list);
    }).then(function () {
      eq(M.item('series', 'netflix', 2).id, 13045, 'App auf Türkisch → türkische Fassung');
    }).then(function () {
      D.Lang.cur = realLang; D.App.provider = realProv;
      if (keep) D.Store.set('top10.de', keep); else D.Store.del('top10.de');
      if (keepS) D.Store.set(M.key('series'), keepS); else D.Store.del(M.key('series'));
    }, function (e) {
      D.Lang.cur = realLang; D.App.provider = realProv;
      throw e;
    });
  });
  // Erays Box, 12.12.2026: „TV-Programm ist richtig verbuggt“ – Anbieter liefern Doppelte und Überschneidungen
  t('Player', 'Programmdaten aufräumen: sortiert, ohne Doppelte, ohne Überlappung, ohne kaputte Einträge', function () {
    var c = D.epgClean([
      { title: 'B', start: 2000, end: 3000 },
      { title: 'A', start: 1000, end: 2500 },
      { title: 'A', start: 1000, end: 2500 },
      { title: 'A2', start: 1030, end: 2400 },
      { title: 'kaputt', start: 5000, end: 4000 },
      { title: 'C', start: 3000, end: 4000 }
    ]);
    eq(c.map(function (e) { return e.title + ':' + e.start + '-' + e.end; }), ['A:1000-2000', 'B:2000-3000', 'C:3000-4000']);
    eq(D.epgClean(null), []);
  });

  t('Player', 'Laufende Sendungen bleiben gültig, bis die Sendung endet (nicht nur 3 Minuten)', function () {
    var C = D.EpgCache, now = Date.now() / 1000;
    ok(C.fresh({ at: Date.now() - 20 * 60000, list: [{ start: now - 600, end: now + 600 }] }), '20 Min. alt, Sendung läuft noch: gültig');
    ok(!C.fresh({ at: Date.now() - 40 * 60000, list: [{ start: now - 600, end: now + 600 }] }), '40 Min. alt: neu holen');
    ok(!C.fresh({ at: Date.now() - 20 * 60000, list: [{ start: now - 1200, end: now - 60 }] }), 'Sendung vorbei: neu holen');
    ok(!C.fresh(null), 'nichts da: holen');
  });
})();
