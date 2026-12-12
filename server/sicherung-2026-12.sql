-- Telvo Player – Sicherung ohne Abspiel-Adressen (Dezember 2026)
-- Einmal im Supabase SQL-Editor ausführen. Kann gefahrlos wiederholt werden.
-- Voraussetzung: server/sicherung-2026-11.sql und server/grenzen-2026-11.sql liefen bereits.
-- ACHTUNG: Dieses Skript ersetzt app_save_backup. Wer danach sicherung-2026-11.sql oder grenzen-2026-11.sql noch
-- einmal ausführt, stellt die alte Fassung wieder her – dann dieses Skript erneut ausführen.
--
-- Warum: Bis App-Version 1.15.19 schickte die App gemerkte Einträge (Favoriten, Weiterschauen, Zuletzt gesehen,
-- Später ansehen, Nächste Folge) mit ihrer Abspiel-Adresse in die Sicherung. Bei M3U-Playlists steht darin oft
-- Benutzername und Passwort, bei Xtream in Archiv-Aufnahmen ebenso. Versprochen ist: keine Passwörter, keine Adressen.
-- Ab 1.15.20 lässt die App die Adressen selbst weg. Dieses Skript sorgt dafür, dass auch ältere App-Versionen nichts
-- mehr davon speichern können, und bereinigt vorhandene Sicherungen.
--
-- Was es macht:
-- 1. app_save_backup entfernt vor dem Speichern aus den gemerkten Einträgen: die Felder „url“ und „alt“,
--    Archiv-Aufnahmen (kind = catchup) ganz, und Bild-Adressen (logo, backdrop), die Zugangsdaten enthalten.
--    Alles andere (Einstellungen, Kategorien, ausgeblendete Sender, Gesehen-Häkchen) bleibt unverändert.
-- 2. Vorhandene Sicherungen werden einmal genauso bereinigt.

-- Archiv-Aufnahme? (direkt oder als „item“ eines Weiterschauen-Eintrags)
create or replace function public.lumio_backup_drop(j jsonb)
returns boolean language sql immutable set search_path = public as $$
  select coalesce(jsonb_typeof(j) = 'object' and (j->>'kind' = 'catchup' or j->'item'->>'kind' = 'catchup'), false)
$$;

-- Einen Teil der Sicherung durchgehen (beliebig tief) und Adressen entfernen
create or replace function public.lumio_backup_strip(j jsonb)
returns jsonb language plpgsql immutable set search_path = public as $$
declare o jsonb;
begin
  if jsonb_typeof(j) = 'array' then
    select coalesce(jsonb_agg(public.lumio_backup_strip(x.e) order by x.i), '[]'::jsonb) into o
      from jsonb_array_elements(j) with ordinality as x(e, i)
      where not public.lumio_backup_drop(x.e);
    return o;
  elsif jsonb_typeof(j) = 'object' then
    select coalesce(jsonb_object_agg(x.key, public.lumio_backup_strip(x.value)), '{}'::jsonb) into o
      from jsonb_each(j) as x
      where x.key not in ('url', 'alt')
        and not public.lumio_backup_drop(x.value)
        and not (x.key in ('logo', 'backdrop') and jsonb_typeof(x.value) = 'string'
                 and (x.value #>> '{}') ~* '[?&](username|user|password|pass|token|key)=|//[^/@]+:[^/@]*@');
    return o;
  end if;
  return j;
end $$;

-- Die gemerkten Einträge einer Daten-Gruppe (eine Playlist bzw. eine Person) bereinigen
create or replace function public.lumio_backup_group(d jsonb)
returns jsonb language plpgsql immutable set search_path = public as $$
declare k text;
begin
  if jsonb_typeof(d) is distinct from 'object' then return d; end if;
  foreach k in array array['fav', 'resume', 'recent', 'last', 'upnext', 'swatch', 'later'] loop
    if d ? k then d := jsonb_set(d, array[k], public.lumio_backup_strip(d->k)); end if;
  end loop;
  return d;
end $$;

-- Ganze Sicherung: jede Playlist („lists“), darin die Daten („d“) und die Daten weiterer Personen („pd“)
create or replace function public.lumio_backup_clean(p jsonb)
returns jsonb language plpgsql immutable set search_path = public as $$
declare lists jsonb := '[]'::jsonb; l jsonb; pd jsonb; pe text;
begin
  if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'lists') is distinct from 'array' then return p; end if;
  for l in select x.e from jsonb_array_elements(p->'lists') with ordinality as x(e, i) order by x.i loop
    if jsonb_typeof(l) = 'object' then
      if l ? 'd' then l := jsonb_set(l, '{d}', public.lumio_backup_group(l->'d')); end if;
      if jsonb_typeof(l->'pd') = 'object' then
        pd := l->'pd';
        for pe in select jsonb_object_keys(pd) loop
          pd := jsonb_set(pd, array[pe], public.lumio_backup_group(pd->pe));
        end loop;
        l := jsonb_set(l, '{pd}', pd);
      end if;
    end if;
    lists := lists || jsonb_build_array(l);
  end loop;
  return jsonb_set(p, '{lists}', lists);
end $$;

revoke all on function public.lumio_backup_drop(jsonb) from public, anon, authenticated;
revoke all on function public.lumio_backup_strip(jsonb) from public, anon, authenticated;
revoke all on function public.lumio_backup_group(jsonb) from public, anon, authenticated;
revoke all on function public.lumio_backup_clean(jsonb) from public, anon, authenticated;

-- ---------- App: Sicherung speichern (wie grenzen-2026-11.sql, zusätzlich bereinigt) ----------
create or replace function public.app_save_backup(p_mac text, p_token text, p_data jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if not public.lumio_app_ok(p_mac, p_token) then return public.lumio_error('wrong'); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then return public.lumio_error('Ungültige Sicherung.'); end if;
  if octet_length(p_data::text) > 1048576 then return public.lumio_error('Die Sicherung ist zu groß.'); end if;
  p_data := public.lumio_backup_clean(p_data);
  n := octet_length(p_data::text);
  insert into public.backups(mac, data, bytes, updated_at) values (upper(p_mac), p_data, n, now())
  on conflict (mac) do update set data = excluded.data, bytes = excluded.bytes, updated_at = now();
  return json_build_object('ok', true, 'at', now());
end $$;
-- Rechte bleiben unverändert (create or replace behält revoke/grant der bestehenden Funktion).

-- ---------- Vorhandene Sicherungen einmal bereinigen (Zeitpunkt der Sicherung bleibt) ----------
update public.backups b
   set data = c.data, bytes = octet_length(c.data::text)
  from (select mac, public.lumio_backup_clean(data) as data from public.backups) c
 where c.mac = b.mac and c.data is distinct from b.data;
