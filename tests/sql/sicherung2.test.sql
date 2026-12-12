-- Prüft server/sicherung-2026-12.sql gegen eine echte PostgreSQL-Datenbank (nach grenzen.test.sql).
\set ON_ERROR_STOP 1

-- Eine „alte“ Sicherung, wie sie App-Versionen bis 1.15.19 geschickt haben (keine echten Daten)
create temp table probe(data jsonb);
insert into probe values ('{
  "v": 1, "app": "1.15.19",
  "settings": {"lang": "de", "url": "bleibt-hier-stehen"},
  "lists": [
    {"fp": "m1", "name": "Liste", "type": "m3u", "d": {
      "fav": {"live": [{"kind": "live", "id": "l-1", "name": "News", "url": "http://s.invalid/live/1.ts?username=u&password=geheimM", "logo": "http://bild.invalid/a.png"}], "movie": [], "series": []},
      "recent": [{"kind": "catchup", "id": "5@1", "name": "Archiv", "url": "http://s.invalid/x"}, {"kind": "live", "id": "l-2", "name": "Sport", "url": "http://s.invalid/live/2.ts", "logo": "http://s.invalid/logo.png?username=u&password=geheimM"}],
      "last": {"at": 1, "item": {"kind": "live", "id": "l-1", "name": "News", "url": "http://s.invalid/live/1.ts"}},
      "resume": {"movie:m-1": {"t": 30, "d": 900, "at": 1, "item": {"kind": "movie", "id": "m-1", "name": "Film", "url": "http://s.invalid/movie/1.mp4"}},
                 "catchup:5@1": {"t": 5, "d": 60, "at": 1, "item": {"kind": "catchup", "id": "5@1", "url": "http://srv.invalid/timeshift/Max/geheim123/60/x/5.ts", "alt": "http://srv.invalid/timeshift/Max/geheim123/60/x/5.m3u8"}}},
      "upnext": {"s1": {"at": 1, "done": {"kind": "episode", "id": "e-1", "url": "http://s.invalid/series/1.mkv"}, "next": {"kind": "episode", "id": "e-2", "url": "http://s.invalid/series/2.mkv"}}},
      "later": [{"kind": "movie", "id": "m-1", "name": "Film", "url": "http://s.invalid/movie/1.mp4"}],
      "seen": {"movie:m-1": 1},
      "cats": {"hide": {"live": {"url": 1, "alt": 1}}},
      "hidech": {"l-9": "Teleshop"}},
     "pd": {"p1": {"fav": {"live": [{"kind": "live", "id": "l-3", "name": "Kinder", "url": "http://s.invalid/live/3.ts?password=geheimM"}]}}}}
  ]}'::jsonb);

do $$ declare a jsonb; c jsonb; d jsonb; begin
  select data into a from probe;
  c := public.lumio_backup_clean(a);
  d := c->'lists'->0->'d';
  assert c::text not like '%geheim%', 'kein Passwort mehr';
  assert c::text not like '%s.invalid%' and c::text not like '%timeshift%', 'keine Sender- und Archiv-Adressen mehr';
  assert d->'fav'->'live'->0->>'id' = 'l-1' and d->'fav'->'live'->0->>'name' = 'News', 'Favorit bleibt mit Kennung und Name';
  assert d->'fav'->'live'->0->>'logo' = 'http://bild.invalid/a.png', 'normales Bild bleibt';
  assert jsonb_array_length(d->'recent') = 1 and d->'recent'->0->>'id' = 'l-2', 'Archiv-Aufnahme aus „Zuletzt gesehen“ entfernt';
  assert not (d->'recent'->0 ? 'logo'), 'Bild-Adresse mit Zugangsdaten entfernt';
  assert d->'last'->'item'->>'id' = 'l-1' and not (d->'last'->'item' ? 'url'), 'Zuletzt gesehen ohne Adresse';
  assert (d->'resume'->'movie:m-1'->>'t') = '30' and not (d->'resume' ? 'catchup:5@1'), 'Weiterschauen bleibt, Archiv fällt weg';
  assert d->'upnext'->'s1'->'next'->>'id' = 'e-2' and not (d->'upnext'->'s1'->'next' ? 'url'), 'Nächste Folge ohne Adresse';
  assert d->'later'->0->>'id' = 'm-1', 'Später ansehen bleibt';
  assert d->'cats' = a->'lists'->0->'d'->'cats', 'Kategorien unangetastet (auch wenn sie „url“ heißen)';
  assert d->'seen' = a->'lists'->0->'d'->'seen' and d->'hidech' = a->'lists'->0->'d'->'hidech', 'Gesehen und ausgeblendete Sender unangetastet';
  assert c->'settings' = a->'settings', 'Einstellungen unangetastet';
  assert c->'lists'->0->'pd'->'p1'->'fav'->'live'->0->>'id' = 'l-3' and not (c->'lists'->0->'pd'->'p1'->'fav'->'live'->0 ? 'url'), 'weitere Person ebenso';
  assert c->'lists'->0->>'fp' = 'm1' and c->>'app' = '1.15.19', 'Rest der Sicherung bleibt';
  assert public.lumio_backup_clean(c) = c, 'zweimal bereinigen ändert nichts';
  assert public.lumio_backup_clean('{"v":1}'::jsonb) = '{"v":1}'::jsonb, 'Sicherung ohne Playlists bleibt';
  assert public.lumio_backup_clean('{"lists":"x"}'::jsonb) = '{"lists":"x"}'::jsonb, 'unerwartete Form bleibt';
end $$;

-- Über die App-Funktion: eine ältere App schickt Adressen mit – gespeichert wird ohne
set role anon;
do $$ declare t text := 'abcdefabcdefabcdefabcdefabcdef12'; r json;
  a jsonb := '{"v":1,"lists":[{"fp":"m1","type":"m3u","d":{"fav":{"live":[{"kind":"live","id":"l-1","name":"News","url":"http://s.invalid/live/1.ts?username=u&password=geheimM"}]},"recent":[{"kind":"catchup","id":"5@1","url":"http://s.invalid/x"}]}}]}';
begin
  assert (public.app_register('EE:00:00:00:00:01', 'KEYEE1', t)->>'ok') = 'true', 'app_register';
  assert (public.app_save_backup('EE:00:00:00:00:01', t, a)->>'ok') = 'true', 'speichern';
  r := public.restore_backup('EE:00:00:00:00:01', 'KEYEE1');
  assert (r->'backup')::text not like '%geheim%' and (r->'backup')::text not like '%s.invalid%', 'gespeichert ohne Adressen';
  assert (r->'backup'->'lists'->0->'d'->'fav'->'live'->0->>'name') = 'News', 'Favorit kommt zurück';
  assert (public.app_save_backup('EE:00:00:00:00:01', t, jsonb_build_object('x', repeat('a', 1100000)))->>'error') = 'Die Sicherung ist zu groß.', 'Größengrenze bleibt';
  assert (public.app_save_backup('EE:00:00:00:00:01', 'ffffffffffffffffffffffffffffffff', a)->>'ok') = 'false', 'falscher Token';
  begin
    perform public.lumio_backup_clean('{}'::jsonb);
    assert false, 'anon darf die Hilfsfunktion nicht aufrufen';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Vorhandene Sicherung mit Adressen (wie vor dem Skript gespeichert): das Skript bereinigt sie beim erneuten Ausführen
update public.backups set data = (select data from probe), updated_at = '2026-12-01 10:00+00' where mac = 'EE:00:00:00:00:01';
\i server/sicherung-2026-12.sql
do $$ declare b public.backups; begin
  select * into b from public.backups where mac = 'EE:00:00:00:00:01';
  assert b.data::text not like '%geheim%' and b.data::text not like '%s.invalid%', 'vorhandene Sicherung bereinigt';
  assert b.bytes = octet_length(b.data::text), 'Größe nachgezogen';
  assert b.updated_at = '2026-12-01 10:00+00'::timestamptz, 'Zeitpunkt der Sicherung bleibt';
end $$;

\echo 'Sicherung ohne Adressen: alle Prüfungen bestanden'
