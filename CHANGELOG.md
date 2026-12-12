# Änderungsprotokoll – Telvo Player (früher Lumio Player)

## 1.15.21 – noch nicht veröffentlicht

- **Live-Player am Fernseher: „Pause“ wird markiert wieder lila** (Box-Test 12.12.2026): Der weiße Hauptknopf blieb weiß, wenn er markiert war – man sah nicht, wo man steht. Jetzt wie alle anderen Knöpfe kräftig lila mit weißer Schrift.

## 1.15.20 – 2026-12-12 · Neues Aussehen mit lila Markierung, ruhigeres Umschalten, viele Fehler behoben

**Aussehen** (Erays Wahl vom 12.12.2026)

- **Keine hellen Striche mehr an den Cover-Ecken:** Unter jedem Cover lagen der farbige Platzhalter mit dem Titel und ein heller Rahmen. An den runden Ecken glättet der Browser die Kante, dort schimmerten beide durch – beim Vergrößern (Markierung, Maus) noch deutlicher. Jetzt verschwindet der Platzhalter, sobald das Bild geladen ist, und der Rahmen liegt über dem Bild.
- **Markierung am Fernseher: kräftige lila Fläche mit weißer Schrift** (Wahl B) – in Listen, Kategorien, Menü, Einstellungen, Suche und Player. Cover und Logos bekommen einen lila Ring. „Ausgewählt“ (offene Kategorie, gewählter Reiter) bleibt eine leise helle Fläche, so sind Markierung und Auswahl sofort zu unterscheiden.
- **Feste Werte statt vieler Einzelwerte:** 5 Lilatöne mit fester Aufgabe, ein Rot für Herz und „Live“, Schalter überall lila, 6 Rundungen, 8 Schriftgrößen (große Ziffern wie Top 10 bleiben Grafik), 3 Tempi für Bewegungen. Am Fernseher keine Schrift unter 19 Pixel, Inhalte ab 22 Pixel. Hinweistexte heller (5,5 : 1 statt 3,5 : 1).
- **Rund 55 KB nicht mehr benutzte Gestaltungsregeln entfernt** (581 Regeln) – die App startet auf schwachen Boxen etwas schneller.
- **Ein Player-Stil für Live und Film:** überall runde Glasknöpfe, der Hauptknopf (Pause/Abspielen) weiß, eine Zeitleiste in einem Lila mit weißem Punkt, Zeiten darunter. Die Anordnung des Film-Players aus 1.15.19 bleibt.
- **TV-Player im selben Stil wie die App** (Erays Wahl 2 und B, 12.12.2026): Live und Film mit runden Glasknöpfen, der Hauptknopf (Pause/Abspielen) weiß, eine Zeitleiste in einem Lila mit weißem Punkt, Beginn und Ende jetzt auch bei Live darunter. Markiert ist ein Knopf oder eine Menüzeile jetzt mit einer kräftigen lila Fläche und weißer Schrift. Ein Rot für Herz und „Live“.

**TV-Player, Sicherung und Fehler** (Gesamtprüfung 12.12.2026)

- **Fehler behoben: „undefined ist nicht installiert … man kann nix machen“** (Erays Box, 12.12.2026): War als externer Player Kodi, Nova oder mpv gewählt und die App fehlt, stand dort „undefined“ und danach kam nur die (am Fernseher oft leere) Android-Auswahl. Jetzt steht der richtige Name da und Telvo spielt den Film/Sender selbst ab (bis zum nächsten App-Start).
- **Kopfzeile aufgeräumt** (Erays Wunsch 12.12.2026): Die Status-Zeichen neben der Uhr (Internet, Playlist, Player) sind weg. Auf der Startseite steht das Datum ausgeschrieben („Samstag, 12. Dez.“) unter Logo und Uhr; die Uhr bleibt auf jeder Seite an derselben Stelle.
- **Online-Sicherung ohne Sender-Adressen** (Gesamtprüfung 12.12.2026): Gemerkte Einträge (Favoriten, Weiterschauen, Zuletzt gesehen, Später ansehen, Nächste Folge) wurden mit ihrer Abspiel-Adresse gesichert – bei M3U-Playlists steht darin oft Benutzername und Passwort, bei Xtream in Archiv-Aufnahmen ebenso. Die App verspricht aber „keine Passwörter, keine Adressen“. Jetzt wird ohne Adressen gesichert; nach dem Wiederherstellen findet die App die Adresse über die Kennung in der Playlist. Archiv-Aufnahmen werden nicht mehr mitgesichert, Bild-Adressen mit Zugangsdaten auch nicht. Eine schon vorhandene Sicherung des Geräts wird nach dem Update einmal still durch eine saubere ersetzt.
- **Online-Dienst (Datenbank-Skript `server/sicherung-2026-12.sql`, eingespielt am 12.12.2026 mit Erays Freigabe):** Der Dienst entfernt Adressen und Archiv-Aufnahmen beim Speichern selbst, damit auch ältere App-Versionen nichts davon ablegen können, und bereinigt vorhandene Sicherungen einmal.
- **TV-Player merkt sich die Stelle auch bei hartem Ende** (Gesamtprüfung 12.12.2026): Bisher meldete der TV-Player die Stelle nur beim sauberen Schließen. Wurde die App hart beendet (Strom weg, Android räumt auf, Absturz), war „Weiterschauen“ für diesen Film verloren. Jetzt sichert der TV-Player die Stelle alle 15 Sekunden selbst; die App holt sie beim nächsten Start nach (auch durchgelaufene Folgen gelten dann als gesehen).
- **P+/P− auf günstigen Fernbedienungen:** Viele Android-Boxen senden dafür „Bild auf/ab“ statt „Programm +/−“ – beides schaltet jetzt den Sender um.
- **Medientasten wirken im TV-Player:** Play/Pause, Play, Pause, Stop (schließt den Player), Weiter/Zurück (Live: nächster/voriger Sender, Serie: nächste/vorige Folge).
- **Kein Ton? Jetzt steht da, warum:** Kann das Gerät das Tonformat nicht abspielen (oft Dolby oder DTS auf günstigen Boxen), lief das Bild bisher einfach stumm. Jetzt erscheint kurz „Kein Ton: Dieses Gerät kann das Tonformat nicht abspielen (Dolby Digital Plus)“. Außerdem darf der Player auf einen Ersatz-Decoder des Geräts ausweichen, wenn der bevorzugte scheitert (Bild und Ton).
- **Film bricht mitten drin ab:** Trennt der Server mitten im Film, verbindet der TV-Player an derselben Stelle neu (höchstens 2-mal). Klappt das nicht, bleibt die Stelle in „Weiterschauen“ – vorher galt der Film als gesehen.
- **Nach dem Umschalten** zählt die Wartezeit des vorigen Senders nicht mehr für den neuen (der Wächter verband sonst zu früh neu).
- **Sender durchblättern ohne Laden:** Hoch/Runter (oder P+/P−) gedrückt halten blättert nur die Anzeige weiter; geladen wird erst der Sender, bei dem man loslässt. Vorher wurde jeder Sender auf dem Weg angeladen, und alle landeten in „Zuletzt gesehen“.
- **Kein versehentliches Umschalten:** Blendet sich die Bedienung gerade von selbst aus (unter 1,2 Sekunden her) und man drückt noch Hoch/Runter, kommt die Bedienung zurück, statt dass der Sender wechselt. Nach „Zurück“ schaltet Hoch/Runter wie gewohnt sofort um.
- **Folge bricht mitten in der Staffel ab:** Der Player springt nicht mehr zur nächsten Folge, sondern verbindet an derselben Stelle neu (höchstens 2-mal); sonst bleibt die Stelle in „Weiterschauen“.
- **Handy hochkant: Menü unten zeigte Haus und Herz doppelt**, die Beschriftung rutschte aus dem Bild. Jetzt ein Zeichen und die Schrift darunter.
- **Demo: „Sintel“ spielte nicht mehr** (die bisherige Quelle antwortet nur noch mit einem Fehler) – neue Quelle. Die Demo zeigt jetzt auch „Neu hinzugefügt“ gefüllt.
- **Filme/Serien öffneten mit „Keine Einträge“**, wenn „Neu hinzugefügt“ leer ist (alle M3U-Playlists und Anbieter ohne Datum). Dann öffnet die Seite jetzt mit „Alle Filme“ bzw. „Alle Serien“; gibt es Neues, bleibt „Neu hinzugefügt“ vorgewählt.
- **Live-Player (Handy, Tablet, PC): das Schild mit Auflösung/Bildern pro Sekunde lag über dem Zurück-Knopf.** Bei offener Leiste steht es jetzt daneben.
- **Fernbedienung im Film:** OK blendet die Leiste ein und markiert jetzt „Abspielen“ (vorher stand die Markierung nirgends, ein zweites OK tat nichts, die erste Pfeiltaste landete oben rechts). Ein direkt folgendes zweites OK hält nicht mehr sofort an (Live und Film).
- **Eigene Tasten „Play“ und „Pause“** schalteten beide um – „Play“ hielt einen laufenden Film an. Jetzt spielt Play nur ab und Pause hält nur an.
- **Spulen:** Nach mehreren schnellen Schritten sprang ein einzelner Schritt in die Gegenrichtung gleich 30 oder 60 Sekunden. Richtungswechsel oder eine kurze Pause setzen das Tempo jetzt zurück – Feineinstellen geht wieder.
- **Handy, Tablet, PC: Leertaste oder Enter direkt nach dem Start schlossen den Film** (die Markierung stand auf „Zurück“). Jetzt hält die Leertaste an.
- **„Weiterschauen“ mit einer Folge:** Der Player bekam nur diese eine Folge – kein Knopf „Nächste Folge“, kein automatisches Weiterlaufen, keine Folgenliste; danach zeigte „Weiterschauen“ nur noch die Serie. Jetzt kommen die Folgen der Staffel mit.
- **Kurze Ersatz-Clips des Anbieters** (unter 2 Minuten) gelten nicht mehr als „gesehen“ und starten keinen Countdown zur nächsten Folge – sonst lief eine ganze Staffel von selbst durch und war abgehakt.
- **Gemerkte Stelle hinter dem Filmende** (Film beim Anbieter ersetzt): beginnt von vorn, statt ans Ende zu springen und den Film als gesehen zu werten.
- **Film zu Ende bei offenem Menü:** der Player schließt jetzt wirklich (vorher schloss nur das Menü). Der große Knopf „Nächste Folge“ und die Karte am Ende liegen nicht mehr übereinander.
- **Sendernummer im Vollbild:** OK bestätigt die getippte Nummer sofort (vorher erst nach knapp 2 Sekunden).
- **Schnelles Umschalten:** Der abgebrochene Start des alten Senders blendet den Ladekreis des neuen nicht mehr aus.
- **Knopf „Nächste Folge in 10 · E2“ auf kleinen Bildschirmen** blieb ein kleiner Kreis, der Text lief aus dem Bild – jetzt passt er.
- **Unsichtbare Knöpfe in der Bildmitte** (Sender zurück · Pause · Sender vor) ließen sich bei ausgeblendeter Leiste noch antippen.
- **Schneller bei großen Playlists:** „Gesehene ausblenden“ las die Liste der gesehenen Titel einmal je Film (bei 50.000 Filmen sekundenlanger Stillstand) – jetzt einmal. Sortieren A–Z nutzt einen gemeinsamen Vergleicher.
- **Gerätetyp „Fernseher“ von Hand gewählt:** der sparsame Modus für schwache Boxen zieht jetzt mit.
- **Zwei Abfragen übereinander:** die Markierung kehrt danach an die ursprüngliche Stelle zurück.

**Für die Entwicklung**

- **Für die Entwicklung:** Auf Testzweigen (rel-…) baut GitHub bei Änderungen am Android-Teil automatisch eine Test-APK (nur Download am Lauf, keine Veröffentlichung).
- Tests: 6 neue Prüfungen (148 statt 142); eine Testhilfe löschte bisher eine echte Player-Funktion.

## 1.15.19 – 2026-12-12 · Neuer Film-Player, TV-Programm aufgeräumt, flüssiger am Fernseher

- **TV-Programm aufgeräumt** (Erays Box, 12.12.2026: „richtig verbuggt“): Programmdaten werden sortiert, doppelte und kaputte Einträge entfernt und Überschneidungen abgeschnitten (vorher lagen Kästen übereinander). Titel und Uhrzeit bleiben bei Sendungen, die links schon angefangen haben, lesbar. Lange Sendungen ragen nicht mehr über das Ende der Zeitleiste. Schon bekannte laufende Sendungen stehen sofort da, der Rest lädt schneller (5 statt 3 gleichzeitig). Jetzt-Linie dünner mit Punkt oben, Markierung auf dem Sender rund.
- **Zurück aus dem Vollbild geht sofort:** Live TV bleibt unter dem großen Player aufgebaut (nur unsichtbar), statt beim Zurück alles neu aufzubauen und die laufenden Sendungen neu zu holen.
- **Film/Serie: neuer Player nach Erays Entwurf** (App- und TV-Player, 12.12.2026): oben links Titel groß, darunter „S3 E1“ in Lila und die Bilder pro Sekunde; oben rechts Untertitel · Tonspur · Tempo (1,0x) · Bildformat · Zahnrad; Zeitleiste über die ganze Breite mit Punkt, darunter Stelle · Auflösung · Länge; unten links **Folgen** (Serien) und **Details** (Jahr, Genre, Bewertung, Inhalt, Regie, Darsteller – ohne Bilder), in der Mitte ⟲10 · Pause · 10⟳, rechts **Nächste Folge**. 40 Sekunden vor Ende wird „Nächste Folge“ groß mit Countdown (10 Sek.) und startet dann von selbst (wenn „Nächste Folge automatisch“ an ist); Zurück blendet ihn aus.
- **Zeitleiste mit der Fernbedienung anwählbar** (TV-Player): Hoch aus den Knöpfen auf die Leiste, Links/Rechts wählt die Stelle, OK springt.
- **Live: Auflösung und Bilder pro Sekunde** immer oben links sichtbar (z. B. „1080p · 1920×1080 · 50 fps“), statt „LIVE“.
- **Kein „LIVE“-Schild** oben links (Vorschau und Vollbild), **keine Sender-Info im Vorschaubild**, darunter kurz „OK drücken für Vollbild“.
- **Keine Kacheln mehr hinter Senderlogos**; **keine Bild-Zeichen** in Kategorie-Namen (auch 📻 🎵 usw., Flaggen bleiben), kein Radio-Zeichen vor Radio-Kategorien.
- **Startseite:** Rechts kommt man auf den obersten Sender in „Zuletzt gesehen“, Hoch/Runter gehen von Sender zu Sender; Hoch in die Menüleiste landet auf dem gewählten Reiter und die Seite steht ganz oben.
- **Senderzeile:** Logo ganz links, Sendernummer ganz rechts (Senderlisten und TV-Programm).
- **Titel nicht unnötig abgeschnitten:** „Weiterschauen“ zeigt den Titel über die ganze Breite und zweizeilig; in der Suche stehen Titel zweizeilig.
- **Links zurück in die Kategorien** landet auf der Kategorie, von der man nach rechts gegangen ist – nicht mehr auf der (weiter unten) gewählten.
- **Flüssiger am Fernseher:** keine Unschärfe-Effekte und keine Übergangs-Animationen mehr auf Fernseher und schwachen Boxen.
- **Laufende Sendungen schneller da** (Erays Wunsch: „kann das nicht am Anfang laden“): Was läuft, wird im Gerät gemerkt und gilt, bis die Sendung endet (vorher nach 3 Minuten neu geholt). Nach dem Start werden Zuletzt gesehen, Favoriten und die Kategorie des letzten Senders im Hintergrund geholt; beim Öffnen einer Kategorie gleich alle ihre Sender, danach die nächste Kategorie; bleibt die Markierung kurz auf einer Kategorie, deren erste Sender schon vor dem OK.

## 1.15.18 – 2026-12-12 · Spulen mit OK, Neu hinzugefügt, Bewertung auf dem Cover

- **Filme und Serien: „Neu hinzugefügt“ ganz oben** (Erays Wunsch 11.12.2026): die 60 zuletzt beim Anbieter dazugekommenen Titel; beim Öffnen von Filme/Serien ist diese Liste gewählt. Nur bei Xtream-Zugängen (M3U liefert kein Datum).
- **Bewertung auf dem Cover:** „★ 7,4“ oben rechts auf jedem Cover, dunkel hinterlegt und immer lesbar; darunter steht nur noch das Jahr.
- **Suche zeigt die Sprache:** Filme und Serien in der Suche tragen links oben DE, TR, EN … – aus der Kategorie des Anbieters (sonst aus dem Titel).
- **Zurück aus einem Film landet wieder in der Suche** – mit denselben Treffern, die Markierung steht auf dem gewählten Film.
- **Spulen neu (Erays Wunsch 11.12.2026):** Mit der Fernbedienung wählt Links/Rechts erst nur die Stelle (Zeitleiste unten, „OK = springen“), **OK springt hin**, Zurück bricht ab; ohne Eingabe bricht es nach 10 Sekunden ab. Mehrmals drücken wird schneller. Gilt im TV-Player (Fire TV, Box) und im App-Player.
- **Keine Lautstärke-Leiste mehr** (Erays Wunsch 11.12.2026): Der Player spielt immer mit voller Lautstärke und mit Ton; leiser/lauter macht das Gerät (Fernbedienung, Handytasten, PC). „Ton an/aus“ im Rad gilt nur bis zum Schließen.
- **10 Sek. zurück / vor stehen unten** als eigene Knöpfe (zurück · Pause · vor), ein Druck springt sofort. In der Mitte (Handy, Tablet) bleibt nur Pause. Vorher hing das Spulen im TV-Player nach dem ersten Sprung.
- **Keine Sport-Zeichen mehr:** kein Fußball vor Sport-Kategorien, und ⚽ 🏆 🏀 … aus den Kategorie-Namen des Anbieters entfernt (Flaggen bleiben).
- **„Ähnliche Titel“ entfernt** (Erays Wunsch): Die Leiste unter Film- und Serienseiten gibt es nicht mehr.

## 1.15.17 – 2026-12-11 · Live TV besser lesbar, Menü passender, Webseite fertig

- **Live TV besser lesbar** (Erays Wunsch 11.12.2026: „ältere Leute können links nicht gut lesen“): Kategorien und Sender haben dieselbe Schriftgröße, dieselbe Schriftstärke und dieselbe Zeilenhöhe – größer als bisher. Kategorien sind hell statt grau, und Kategorien und Sender stehen Zeile für Zeile auf gleicher Höhe nebeneinander (nicht mehr versetzt). Am Handy bleibt alles kompakt.
- **Menüleiste oben wieder etwas kleiner** (Eray: „zu groß, kleiner, passender“): zwischen dem alten Stand und 1.15.16 – etwa 8 % größer als früher.
- **Markierung am laufenden Vorschau-Player mit runden Ecken** (Erays Hinweis 11.12.2026): Der weiße Rand lief an den Ecken eckig aus, obwohl der Player runde Ecken hat. Alle anderen markierbaren Flächen in Startseite, Live TV, Filme, Serien, Favoriten und Einstellungen geprüft – nur diese eine hatte keine Rundung.

### Webseite

- **Webseite fertiggestellt, auch am Handy** (Erays Auftrag 11.12.2026): neues Startbild aus der App 1.15.17 (Live TV, erfundene Sendernamen), doppelte Bild-in-Bild-Karte weg; „TelvoPlayer“ in der Fußzeile überlappt nicht mehr; Bild „Wo finde ich MAC und KEY?“ mit zwei Kacheln wie in der App statt leerer Fläche; am Handy „Was die App kann“ zweispaltig, „So funktioniert’s“ mit Nummer neben dem Text, kleinere Abstände zwischen den Abschnitten.

## 1.15.16 – 2026-12-11 · Live TV schlanker, Top 10 in Dienstfarben, Filmseite in Filmfarben

- **Film- und Serienseite in den Farben des Films** (Erays Wunsch 11.12.2026): Hinter dem ganzen Fenster liegt das Plakat stark unscharf, nach unten weich dunkler – kein harter Übergang mehr zwischen Kopfbild und Rest. Das Plakat links ist größer. Auf schwachen Boxen ohne Unschärfe.
- **Film- und Serienseite: Regie und Darsteller immer sichtbar** (Erays Wunsch 11.12.2026): eigene Zeilen unter der Beschreibung (höchstens 6 Namen), nicht mehr hinter „Mehr“.
- **„Als gesehen markieren“ entfernt** (Erays Wunsch 11.12.2026): kein Knopf mehr auf der Filmseite, kein Haken-Knopf je Folge und je Staffel. „Gesehen“ entsteht weiter automatisch beim Anschauen und wird angezeigt.
- **Mehr Angaben vom Anbieter** (Erays Wunsch 11.12.2026): Altersfreigabe als Schild „FSK 12“, Bildqualität (4K/HD), Tonsprachen (z. B. DE · EN) und Produktionsland bei Filmen und Serien – wenn der Anbieter sie liefert. Bei Serien: Datum je Folge, Bild/Name/Beschreibung je Staffel. Erwachsenen-Kennzeichen des Anbieters sperrt die Kategorie (Kindersicherung) zusätzlich zur Erkennung am Namen.
- **Film-/Serienseite nach Erays Entwurf** (11.12.2026): Infozeile als Text mit Punkten („★ 7,4 · 2010 · 15 Min. · Genre“), dahinter umrandete Schilder „FSK 12“ und „4K“ und die Tonsprachen „DE / EN“ (Land nicht mehr in der Zeile); Bewertung mit Komma.
- **„Telvo beenden?“ als ruhiger Abschied** (Erays Wunsch 11.12.2026: „finde ich nicht schön wenn’s aufploppt“): ganze Fläche weich abgedunkelt und unscharf, Logo, „Bis zum nächsten Mal!“, zwei große runde Knöpfe „Weiterschauen“ (vorgewählt) und „Beenden“ (rot, damit man es nicht aus Versehen drückt); blendet sanft ein statt aufzuploppen.
- **Fernseher/Box: Tastatur erst mit OK** (Erays Box, 11.12.2026): Fährt die Markierung nur über ein Eingabefeld, bleibt die Bildschirmtastatur zu. Erst OK (oder ein Klick) öffnet sie. Gilt für alle Felder der App. Am Handy und PC bleibt alles wie bisher.
- **Willkommensseite aufgeräumt:** keine doppelte Schrift mehr (die Überschrift über den Feldern ist weg, der Platzhalter sagt, was hinein gehört). Die Auswahl Xtream Codes / M3U-Link steht jetzt mittig als Schiebeschalter. Demo und Aktualisieren bleiben unten. MAC und KEY stehen in auffälligen, hellen Kacheln. Kein Leuchten mehr an Feldern und am Anmelde-Knopf.
- **Startseite: Hoch geht ganz nach oben** (Erays Box, 11.12.2026): Wer mit Hoch zurückgeht, sieht die Seite wieder ganz oben. Vorher blieb sie ein Stück verschoben, und das nächste Hoch sprang schon in die Menüleiste.
- **„Ähnliche Titel“: Rechts läuft durch die Leiste** (Fernseher): Vorher sprang Rechts nach dem zweiten Cover auf „Abspielen“ und die Knöpfe hinter der Leiste. Am Ende der Leiste bleibt die Markierung jetzt stehen; raus geht es mit Hoch.
- **Top 10 in den Farben der Dienste** (Erays Wünsche 11.12.2026): Die Platz-Zahlen stehen gefüllt und kompakt unten links neben dem Bild, in der Farbe des Dienstes (Netflix rot, Prime Video hellblau, Disney+ blau, WOW lila, Paramount+ blau, RTL+ rot); das Schild vor dem Titel ebenso. Nur die Farbe, kein Logo.
- **Volle Top-10-Reihen zuerst:** Reihen, in denen viele Titel aus der Playlist stehen, kommen nach oben; lückenhafte weiter nach unten.
- **Titelbild oben ohne Doppelte:** Das wechselnde Titelbild zeigt keine Titel mehr, die schon in den Top-10-Reihen darunter stehen, sondern andere aus der Playlist.
- **Netflix-Top-10 findet mehr Titel in der Playlist:** Die tägliche Liste ergänzt fehlende deutsche Titel und Jahre jetzt zusätzlich über TMDB (bisher nur Wikidata). Deutsche Playlists nennen Serien oft deutsch – ohne deutschen Namen fand die App sie nicht, und die Reihe „Netflix Top 10 Serien“ fiel weg.
- **Live TV schlanker** (Erays Wünsche 11.12.2026): Die Kategorienspalte ist schmal und fest. Vorher richtete sie sich nach dem längsten Namen und wurde bei manchen Anbietern riesig, dadurch war der Player klein. Die Senderzeilen sind flacher, Sendername und laufende Sendung stehen nebeneinander, der Fortschritt ist eine feine Linie. Der laufende Sender hat nur noch den grünen Punkt und sieht nicht mehr aus wie markiert. Das Vorschaufenster ist dadurch deutlich größer.
- **Sender wählen: erst Vorschau, dann Vollbild:** OK auf einem Sender spielt ihn rechts im Vorschaufenster, man bleibt in der Liste und kann weiterschauen, was läuft. Ein zweites OK auf denselben Sender öffnet das Vollbild. Ohne Vorschaufenster (Handy) oder mit ausgeschalteter Live-Vorschau wie bisher sofort groß.
- **Links/Rechts landet dort, wo man herkam:** Links aus der Sender- oder Coverliste führt auf die gewählte Kategorie, Rechts zurück auf den Sender bzw. das Cover, von dem man kam (Live TV, Filme, Serien).
- **Menüleiste oben größer** (Erays Wunsch 11.12.2026): Am Fernseher und PC sind Reiter, Knöpfe, Logo, Uhr und Statuszeichen etwa ein Fünftel größer. Am Handy bleibt die Leiste kompakt. Die Markierung dort ist ruhiger: helles Glas mit feinem weißem Rand statt einer ganz weißen Fläche.

### Webseite

- **Webseite und Verwaltung im Stil der App 1.15.15** (Erays Wunsch 11.12.2026): kein lila Leuchten mehr (Knöpfe, Eingabefelder, Reiter, Hinweise), gewählter Reiter als helle Glas-Pille wie in der App, Fokus als klarer heller Rand; neues Bild der App oben auf der Startseite (Live TV im neuen Aussehen). Gilt für Startseite, Verwaltung, Datenschutz, Impressum, Nutzungsbedingungen und 404-Seite.
- **Alles auf einer Seite** (Erays Wunsch 11.12.2026): Start, Playlist hochladen, Download und Hilfe stehen untereinander; das Menü oben scrollt weich zum Bereich und markiert beim Scrollen, wo man gerade ist. Direktlinks wie #download und #hilfe funktionieren weiter.
- **Hintergrund der Startseite genau wie in der App** (Erays Wunsch 11.12.2026): lila Schein oben links, leicht blau unten rechts (vorher lilaner).
- **Name „TelvoPlayer“ als ein Wort** (Erays Wahl 11.12.2026): „Telvo“ weiß und fett, „Player“ in Hell-Lila, etwas größer – auf allen Seiten (Verwaltung: „TelvoAdmin“).

## 1.15.15 – 2026-12-11 · Neues Aussehen: Startseite, Willkommen, Suche, Listen ohne Leuchten

- **Handy quer: Menü oben wie am Fernseher und PC** (Erays Wunsch 11.12.2026): Die Leiste mit Logo, Uhr, Statuszeichen, den Reitern (nur Text) und Suche/Aktualisieren/Einstellungen steht jetzt auch am Handy oben. Die frühere Seitenleiste links ist entfernt.
- **Leiste oben, Feinschliff** (Erays Wünsche 11.12.2026): Uhr und Datum stehen als Block senkrecht mittig; die Reiter-Leiste ist genau so hoch wie die runden Knöpfe rechts; „Start“ ist nur noch ein Haus, „Favoriten“ nur noch ein Herz – gewählt bzw. markiert gefüllt, das Herz rot, bis man woanders hingeht.
- **Logo überall etwa 20 % größer** (Erays Wunsch 11.12.2026): Leiste oben, Willkommensseite, Playlist wechseln, Bildschirmschoner, Ladebildschirm.
- **Kategorie-Menü links an derselben Stelle** (Erays Wunsch 11.12.2026): In Live TV, Filme und Serien hat das Menü jetzt dieselbe Breite, denselben Abstand und dieselben Zeilen – beim Wechsel zwischen den Seiten springt es nicht mehr (Fernseher und Handy quer nachgemessen).
- **Kategorie-Menü als schlichte Liste** (Erays Wunsch 11.12.2026): Kategorien stehen von Anfang an so wie beim Anbieter – Namen voll ausgeschrieben, mit Smileys und Flaggen-Zeichen. Die Spalte passt sich dem längsten Namen an (gleiche Schriftgröße). Gewählt: weiße Schrift mit lila Strich; feine Trennlinien zwischen den Zeilen (Erays Wahl).
- **Favoriten mit „Später ansehen“** (Erays Wunsch 11.12.2026): Unter Filme und Serien stehen neben den Favoriten auch die Titel aus „Später ansehen“ – mit eigener Überschrift.
- **Kein Leuchten beim Fokus**: überall ein klarer heller Rand statt lila Schein; bei „Sender / Filme / Serien“ unterscheiden sich gewählt (helle Fläche) und Fokus (Rand).
- **Live TV rechts: „Jetzt“ ohne Kasten**: roter Live-Punkt vor „JETZT“, Sendung frei darunter, danach die Liste „Als Nächstes“.
- **Gewählte Kategorie immer erkennbar**, auch wenn man schon in der Senderliste ist: leicht lila hinterlegte Zeile, Strich links, fette Schrift, Zahl in Lila.
- **Ruhigere Schrift im Kategorie-Menü**: so groß wie die Sendernamen (vorher größer).
- **Senderliste mit feinen Trennlinien** wie das Kategorie-Menü.
- **Dünne Scroll-Leiste**: erscheint in Kategorien, Senderliste, Filmen und Serien nur beim Scrollen und verschwindet danach wieder.
- **Flaggen-Gruppen nur noch auf Wunsch**: Einstellungen → Inhalte & Listen → „Kategorien nach Sprache ordnen“ (standardmäßig aus).
- **Auswahl-Fläche ohne Leuchten**: Die Fläche gleitet weich zum nächsten Eintrag und passt sich dessen Größe an – kein lila Schein mehr (auch nicht unter dem Vorschaufenster), weniger Rechenarbeit auf Fire TV.
- **Kein Leuchten mehr – überall** (Erays Wunsch 11.12.2026): Knöpfe, Karten, Player-Tasten, Programmführer usw. zeigen den Fokus mit einem klaren hellen Rand statt mit lila Schein (auch „Jetzt ansehen“ und „Abspielen“).
- **Uhr oben links schlanker**, Statuszeichen (WLAN, Playlist, Player) auf einer Linie mit der Uhrzeit, gleichmäßige Abstände.
- **Suchfenster kompakt und aufgeräumt** (Erays Wunsch 11.12.2026: „sah billig aus“): bei „Alle“ je Art nur eine Reihe – Filme und Serien als 5 kleine Poster plus „Alle …“, Sender als 3 Zeilen mit laufender Sendung (roter Punkt) plus „Alle … Sender anzeigen“. Feste Höhe, Trennlinien, kein Leuchten; am Fernseher mittig und breit. Oben Reihenfolge Alle · Filme · Serien · Live TV. „Runter“ aus dem Suchfeld springt zum ersten Treffer. Auf dem Handy kleiner und mittig.
- **Suche: Filme und Serien zuerst, Sender zuletzt** (Erays Wunsch 10.12.2026): Viele Sender-Treffer standen bisher ganz oben und schoben Filme und Serien nach unten. Jetzt kommen Filme, dann Serien, dann Sender.
- **Suche mit der Fernbedienung repariert** (Erays Box, 10.12.2026: „konnte die Suchliste nicht runter“): Mit den Pfeiltasten springt die Markierung nicht mehr auf Kacheln der Seite hinter der Suche (dann ging die Suche zu), sondern bleibt in Suchfeld und Treffern – man kommt mit „Runter“ durch alle Abschnitte.
- **Name der Playlist ist schon ausgefüllt** (Erays Wunsch 10.12.2026): Beim Hinzufügen steht im Feld „Name“ gleich „Meine Playlist“ (gibt es den Namen schon: „Meine Playlist 2“, „… 3“ usw.). Man kann direkt weitermachen; wer will, ändert ihn – beim Antippen ist der Name ganz markiert, Tippen ersetzt ihn. Gilt in der App und auf der Webseite. Ein leer gelassenes Feld bekommt denselben Vorschlag (vorher in der App der Benutzername).
- **Datenschutz-Erklärung angepasst:** Der Schalter „Auch auf der Webseite verwalten“ wird dort nicht mehr erwähnt – es gibt ihn seit 1.15.14 nicht mehr.
- **TV-Player: kein ungewolltes Pausieren mehr** (Box-Test 19.11.2026, PEAQ PGB 4000): Ist die Bedienleiste ausgeblendet, holt der erste Druck sie nur hervor. Ein schnelles zweites OK direkt danach (unter einer halben Sekunde) oder ein gehaltenes OK drückt jetzt nicht mehr sofort „Pause“. Gehaltenes Hoch/Runter (schnell umschalten) und Rechts/Links (spulen) bleiben wie bisher.
- **Live TV: nach dem TV-Player steht die Markierung auf dem zuletzt geschauten Sender** (Box-Test 19.11.2026): Wer im Vollbild weit umgeschaltet hatte (z. B. vom ersten an den letzten Sender einer langen Kategorie), landete beim Zurück wieder auf dem anfangs gewählten Sender, während die Vorschau schon den neuen zeigte. Ursache: Die Liste zeichnet 60 Sender auf einmal, die Zeile des neuen Senders war noch nicht da. Jetzt wird sie bei Bedarf nachgezeichnet und markiert.
- **Willkommensseite am Handy: Statuszeichen nicht mehr übereinander** (Erays Frage 10.12.2026): Die drei Zeichen oben (WLAN, Player, Playlist) sollen überall nur als Symbol erscheinen. Ältere Regeln für schmale Bildschirme gaben ihren Beschriftungen wieder eine Schriftgröße – die drei Texte lagen dann übereinander. Jetzt überall nur die Symbole, direkt neben dem Logo (am Handy hochkant vorher in einer eigenen Zeile darunter).
- **Neue Willkommensseite** (Erays Entwurf 11.12.2026): „Willkommen bei Telvo.“ links oben, MAC-Adresse und KEY rechts daneben – nur Schrift, ohne die dunklen Felder. Darunter zwei Wege: links ein großer QR-Code (Einrichten per Handy/Webseite), rechts „Direkt hier anmelden“ mit Server-Adresse, Benutzername und Passwort bzw. M3U-Link, Knopf „Anmelden & loslegen“, dazu „Demo ansehen“ und „Aktualisieren“. Die Schritte 1–2–3 entfallen. Am Handy (hoch und quer) kein QR-Code – das eigene Handy kann sich nicht selbst scannen –, dort steht die Anmeldung vorn und der Weg über die Webseite daneben bzw. darunter.
- **MAC und KEY kopieren** (außer am Fernseher): Kopier-Knopf direkt daneben, und auch ein Tipp/Klick auf die Angabe selbst kopiert; kurz grüner Haken.
- Lädt der QR-Code nicht (z. B. offline), verschwindet auch sein Rahmen statt eines leeren Punkts.
- **Keine Feiertags-Designs mehr** (Erays Wunsch 11.12.2026): Weihnachtsfarben, Silvester-Funkeln und das kleine Sternchen am Logo sind entfernt – die App sieht das ganze Jahr gleich aus (Telvo-Violett). Im Admin-Bereich entfallen „Saison-Design“ und „Funkeln an Silvester“.
- **Top 10 auch für Prime Video, Disney+, Apple TV+, WOW, Paramount+ und RTL+** (Erays Entscheidung 11.12.2026): Neben der offiziellen Netflix-Liste holt der tägliche Abruf die 10 beliebtesten Filme und Serien je Dienst in Deutschland laut TMDB (themoviedb.org). Auf der Startseite steht der Dienst als Schild vor „Top 10 Filme“ bzw. „Top 10 Serien“; bei TMDB-Reihen sagt der Hinweis „Beliebt in Deutschland · Daten: TMDB“. Wie bisher nur Titel aus der eigenen Playlist. TMDB-Hinweis unter „Open-Source-Lizenzen“. Braucht den GitHub-Schlüssel TMDB_API_KEY; ohne ihn bleibt es bei Netflix.
- **Film- und Serienseite: langer Text zum Aufklappen** (Erays Wunsch 11.12.2026): Die Beschreibung zeigt zuerst 3 Zeilen, Regie und Darsteller sind versteckt; „Mehr“ klappt alles auf, „Weniger“ wieder zu. Kurze Texte bleiben ohne Knopf.
- **Startseite neu (Erays Entwurf C, 11.12.2026)**: Oben links steht der Vorschlag als abgerundete Karte (Bild füllt die Karte, Text unten links), rechts daneben „Zuletzt gesehen“ – die letzten 5 Sender mit der Sendung, die gerade läuft, und Fortschrittsbalken; ein Klick schaltet direkt um. Ohne Verlauf steht der Vorschlag allein. Darunter wie bisher Weiterschauen und Top 10. Handy quer: kompakter, 3 Sender.
- **Hintergrund überall gleich** (Erays Meldung 11.12.2026): Die Startseite hatte noch einen eigenen, festen Hintergrund bzw. schaltete den gemeinsamen ab und wirkte dadurch flach dunkel. Jetzt liegt auf allen Seiten derselbe Hintergrund; er bleibt beim Seitenwechsel stehen, nur der Inhalt wird neu aufgebaut.
- **Bildschirmschoner komplett aus** (Erays Wunsch 11.12.2026): startet nie mehr; die Einstellung dazu ist weg.

## 1.15.14 – 2026-12-07 · Kein Schnee, Playlist wechseln, Willkommensseite

- **Willkommensseite auf dem Handy quer repariert** (Erays Foto vom 17.11.2026): Die App hält jetzt Abstand zu Statusleiste, Kamera-Loch und Android-Knöpfen – vorher lagen Logo, Sprache und Kopieren-Knöpfe darunter (Android 15 zeichnet Apps bis an den Rand). Die drei Statuszeichen oben links zeigen auch quer nur Symbole; vorher lagen die Texte übereinander. QR-Code etwas kleiner, bei sehr niedrigen Bildschirmen kürzere Begrüßung. Auf Handy, Tablet und PC steht unter dem QR-Code „Webseite öffnen“ statt der alten Adresse …/lumio-player (am Fernseher bleibt die Adresse zum Abtippen).
- **„Playlist wechseln“ im neuen Stil** (Erays Entwurf A vom 19.11.2026, wie die Profilauswahl am Apple TV): Kopf wie die Startseite mit Zurück-Knopf, Logo-Zeichen und Sprache; große Karten mit Anfangsbuchstaben, die geöffnete Playlist violett mit dem Schild „Aktiv“; Löschen nur noch als kleiner Mülleimer unter der gewählten Karte (am Handy oben rechts auf jeder Karte); unten eine ruhige Leiste zum Hinzufügen per Handy (QR-Code) bzw. am Handy über „Webseite öffnen“, daneben MAC und KEY. Zurück führt wieder zur geöffneten Playlist.
- **Kein Schalter „Webseite: an/aus“ mehr** (Erays Entscheidung 19.11.2026): Neue Playlists erscheinen immer auch auf der Webseite und lassen sich dort bearbeiten; das Formular „Playlist hinzufügen“ sagt das in einem kurzen Hinweis. Ältere Playlists, die man damals ausgeschaltet hatte, bleiben weiter nur auf dem Gerät.
- **Webseite mit dem Logo-Zeichen der App** (Erays Wunsch 19.11.2026): Oben links auf allen Seiten (Start, Download-Seite für den Fernseher, Verwaltung, Impressum, Datenschutz, Nutzungsbedingungen) steht jetzt dasselbe weiße T mit Play-Zeichen und Stern wie in der App, statt des lila Quadrats. Das Symbol im Browser-Tab und auf dem Gerät bleibt die lila Kachel.
- **Kein Schnee mehr an Weihnachten** (Erays Wunsch 07.12.2026: „gefällt mir nicht“). Der Schneefall im Hintergrund ist komplett entfernt – für alle Kunden. Die Weihnachtsfarben bleiben vom 1. bis 26. Dezember; das leichte Funkeln an Silvester bleibt ebenfalls. Der Schalter im Admin-Bereich heißt jetzt „Funkeln an Silvester“ (vorher „Schnee & Funkeln“).

## 1.15.13 – 2026-11-19 · Startseite, Ausblenden, Filme am PC

- **Direkt auf die Startseite statt auf die Playlist-Auswahl** (Erays Wunsch 18.11.2026): Ist eine Playlist da, öffnet die App sie sofort – auch wenn man die laufende Playlist auf der Webseite durch eine neue ersetzt, beim Start keine Playlist gemerkt ist oder man in den Einstellungen „Playlist löschen“ wählt und noch eine weitere da ist. Die Seite „Welche Playlist möchtest du öffnen?“ erscheint nur noch über Einstellungen → „Playlist wechseln“. Ohne Playlist bleibt es bei der Willkommensseite.
- **Sender ausblenden nur noch in den Einstellungen** (Erays Wunsch 18.11.2026): Der Knopf „Ausblenden“ neben der Live-Vorschau ist weg. Unter Einstellungen → „Ausgeblendete Sender“ gibt es jetzt oben ein Suchfeld: Sender suchen, antippen – ausgeblendet. Darunter wie bisher die ausgeblendeten Sender zum Wieder-Einblenden. Auch im Rad des Players gibt es „Sender ausblenden“ nicht mehr.
- **PC-Version (Windows, Mac): Filme laufen jetzt auch als MKV, AVI oder mit Dolby-Ton** (Erays Auftrag 18.11.2026). Viele Anbieter liefern MKV-Dateien – oft sogar mit der Endung „.mp4“ –, dazu Ton in AC3/EAC3. Das kann der eingebaute Player nicht („Wiedergabe nicht möglich“). Die PC-App bringt jetzt ffmpeg mit und packt solche Filme beim Abspielen um: Bild unverändert, Ton als AAC. Bildformate, die der PC-Player nicht kann (H.265 ohne Grafik-Unterstützung, DivX/Xvid, MPEG-2, VC-1), werden vorher erkannt und als H.264 neu berechnet. Getestet am 18.11.2026 mit Filmen aus Erays Playlist: H.264 + Dolby-Ton, AV1 + Opus und H.265 + Dolby-Ton laufen (Start nach etwa 2–6 Sekunden). Spulen und „Weiterschauen“ funktionieren (der Film startet dann an der gewählten Stelle neu). Läuft nur auf dem PC selbst (lokaler Dienst mit geheimem Schlüssel); Handy, Fernseher und Webseite sind unverändert.
- **Open-Source-Lizenzen:** FFmpeg (in der PC-App für das Umpacken) steht jetzt mit Lizenz GPL 3.0, vollständigem Lizenztext und Hinweis auf den Quellcode unter Einstellungen → Über & Updates → Open-Source-Lizenzen.
- **Senderliste im Player lässt sich mit dem Mausrad scrollen** (Erays Wunsch 18.11.2026). Bisher stellte das Mausrad überall im Player die Lautstärke – auch über der Senderliste. Jetzt scrollt es über einer offenen Liste (Senderliste, Zuletzt gesehen, Rad, Verpasste Sendungen); sonst bleibt es die Lautstärke.
- **Startseite: nahtloser Bildwechsel oben** (Erays Wunsch 19.11.2026). Vorher verschwand das alte Bild sofort, und es blitzte kurz leer, bis das neue geladen war. Jetzt wird das nächste Bild vorher geladen und blendet weich über das alte; der Text blendet kurz aus und neu ein.

## 1.15.12 – 2026-11-17 · Neuer Player (mit den Nachbesserungen aus 1.15.11)

**Player im Stil A** (Erays Entwürfe „Player A4“ und „Stil A für alle Player“ vom 17.11.2026, abgenommen mit „alles bauen“).

- **Eingebauter Player (App, Handy, Tablet, PC):** oben links LIVE, oben rechts die Uhr. Unten die Zeile mit Sender (bzw. „FILM“ oder „SERIE · STAFFEL 1 · FOLGE 3“), großer Titel, Zeit und Restzeit, eine Zeile Beschreibung, darunter die Zeitleiste mit Beginn und Ende.
- **Wenige Knöpfe:** am Fernseher Pause, Senderliste, Zuletzt gesehen, Herz, Rad. Das Rad sammelt alles Weitere (Ton & Untertitel, Bild & Wiedergabe, Verpasste Sendungen, Bild-in-Bild, Schlaf-Timer, Ton an/aus, Sender ausblenden). „Letzter Sender“ gibt es nicht mehr – dafür Hoch/Runter.
- **„Zuletzt gesehen“:** zeigt die letzten 5 Sender rechts in der Mitte; OK schaltet um.
- **Unten rechts nur Text:** „ALS NÄCHSTES · 21:00“ mit dem Titel – nur, wenn die Playlist Programmdaten hat. Bei Serien steht dort der Knopf „Nächste Folge“, beim Film Tonspur und Untertitel.
- **Handy, Tablet, PC:** in der Mitte drei durchsichtige Knöpfe (Sender zurück · Pause · Sender vor, beim Film 10 Sek. zurück · Pause · 10 Sek. vor), nur kurz sichtbar.
- **Ton im Player auch auf Handy, Tablet, PC und Mac:** unten rechts Ton an/aus und Lautstärke (iPhone/iPad: nur an/aus, Lautstärke über die Tasten).
- **TV-Player auf Fire TV und Android-Boxen im selben Stil:** LIVE oben links, Uhr oben rechts, Sender, großer Sendungstitel, Zeit, Zeitleiste, Knöpfe Pause, Senderliste, Zuletzt gesehen und Rad (Tonspur, Untertitel, Bildformat, Geschwindigkeit), rechts unten „ALS NÄCHSTES“ als Text. Filme: Links/Rechts spult 10 Sekunden.
- **Zurückspulen im Live-TV:** nicht gebaut (Erays Entscheidung 17.11.2026).
- **Korrekturen nach dem Gerätetest auf dem Fire TV Stick (17.11.2026):** Rad und „Zuletzt gesehen“ im TV-Player lassen sich auch beim ersten Öffnen sofort bedienen (vorher fehlte dort manchmal die Markierung). Sender, zwischen denen man im TV-Player umschaltet, stehen danach auch in „Zuletzt gesehen“ der App – vorher kamen nur der erste und der letzte an, darum fehlte im großen Vorschaubild der Knopf „Zuletzt gesehen“.
- **Merken ist überall nur noch ein Herz** (Erays Wunsch 17.11.2026): kein Wort mehr auf dem Knopf – leeres Herz = nicht gemerkt, rot gefülltes Herz = gemerkt. Gilt neben der Live-Vorschau, auf der Film- und Serienseite und in beiden Playern; auch das kleine Herz in der Senderliste ist rot.
- **TV-Player auf Fire TV und Android-Boxen:** jetzt mit Herz (Pause · Senderliste · Zuletzt gesehen · Herz · Rad; beim Film Pause · Herz · Rad) und mit Senderlogo vor „Nr · Sender“. Das alte kleine Sender-Banner ist weg: Beim Öffnen und Umschalten erscheint kurz die neue Anzeige ohne Knöpfe, Hoch/Runter schaltet dabei weiter um.

## 1.15.11 – 2026-11-17 · Nachbesserungen (nicht einzeln veröffentlicht, enthalten in 1.15.12)

**Nachbesserungen nach der unabhängigen Prüfung von 1.15.10** (Erays Auftrag vom 17.11.2026; Prüfbericht in brain: „Unabhängige Code-Prüfung Telvo 1.15.10“).

- **Nur noch eine weiße Markierung in der Leiste:** Auf der Einstellungsseite war der Knopf „Einstellungen“ weiß – genau wie die Markierung der Fernbedienung. Vom Sofa sah man zwei weiße Kreise. Der gewählte Knopf ist jetzt ruhig grau wie der gewählte Reiter.
- **Reiter wechseln, während das TV-Programm oder eine Film-Seite offen ist:** Ein Klick (Maus, Air-Mouse, PC) auf „Filme“ wechselte die Seite unsichtbar darunter – es schien nichts zu passieren. Jetzt geht das Fenster darüber zu und man sieht die neue Seite.
- **Hinweis „Playlist abgelaufen“ wartet, bis „Wer schaut?“ weg ist:** Vorher konnte er darüber erscheinen; „Zum Profil“ baute das Profil dann unsichtbar auf, und man landete trotzdem in Live TV. Er geht auch nicht mehr verloren, wenn man in dem Moment die Playlist wechselt.
- **Startseite nicht mehr kurz „leer“:** Direkt nach einem Sprachwechsel zeigte sie knapp 3 Sekunden die Felder der leeren Startseite und merkte sich fälschlich „leer“ – beim nächsten Start ging es dann auf Live TV. Jetzt stehen so lange die Platzhalter da, bis die Auswahl fürs Titelbild fertig ist.
- **Handy und Tablet: Live TV startet nicht mehr von selbst** (Erays Entscheidung) – kein Ton und keine mobilen Daten, bevor man einen Sender antippt. Fernseher und PC wie bisher.
- **Externer Player: die gewählte App bleibt fest** (Erays Entscheidung) – wer VLC, MX Player, Kodi … gewählt hat, muss nicht mehr jedes Mal auswählen. Die Auswahl in den Einstellungen ist wieder da wie in 1.15.9.
- **Profil: QR-Code zum Scannen mit dem Handy ist zurück** (bei „Dieses Gerät“). „Version“ ist jetzt übersetzt.
- **Playlist löschen:** Auch „Startseite leer“ und die Titelbild-Auswahl werden gelöscht; eine Aktualisierung, die noch lief, speichert danach nichts mehr. Die Auswahl steht danach auf der nächsten Playlist statt auf dem Sprach-Knopf.
- **Handy quer:** Von der Leiste am Rand kommt man mit Rechts wieder in den Inhalt (Tastatur, Gamepad).
- **Sparmodus:** Auch die Reiterleiste unten am Handy ohne Unschärfe.
- **Lila Hauptknöpfe eine Spur dunkler** (App und Webseite, Erays Wahl): Die weiße Schrift ist so besser lesbar.

## 1.15.10 – 2026-11-17 · Neues Aussehen

**Neues Aussehen, Teil 1 „Gerüst“** (Erays Auftrag vom 17.11.2026, Entwürfe im Chat abgenommen; Plan in brain: „Telvo – Plan Neues Aussehen v1“).

- **Leiste oben neu, auf jeder Seite gleich:** links das Logo-Zeichen, die Uhr (Datum nur auf der Startseite, klein darunter) und drei Statuszeichen ohne Text – Internet, Playlist, Player. Grün = in Ordnung, Gelb = Internet langsam, Orange = Playlist läuft in höchstens einer Woche ab, Rot = aus oder abgelaufen (dann anwählbar, OK zeigt den Grund). In der Mitte Start, Live TV, Filme, Serien, Favoriten nur als Text. Rechts Suche, Aktualisieren, Einstellungen.
- **Kein Balken unten mehr** – mehr Platz für den Inhalt. Die Uhr steht jetzt oben.
- **Kein Profil-Knopf mehr in der Leiste:** „Mein Zugang“ steht als erster Bereich „Profil“ in den Einstellungen. Zurück aus dem Profil führt wieder in die Einstellungen.
- **Fehler behoben: doppelte Markierung im Menü, Menü wirkte träge.** Ursache: Die gleitende Leuchtfläche der Reiter sprang auf den gewählten Reiter zurück, sobald man mit der Fernbedienung nach rechts zu den Knöpfen ging – dort leuchtete gleichzeitig der Knopf. Das sah aus wie zwei Markierungen. Die Leuchtfläche und das „Mitwippen“ der Nachbar-Reiter gibt es nicht mehr: Es gibt genau eine weiße Markierung, der gewählte Reiter bleibt ruhig grau.
- **Links/Rechts in der Leiste bleibt in der Leiste** (in den Inhalt nur mit Runter). Vorher sprang „Links“ vom ersten Reiter schräg nach unten in die Seite.
- **Lila Hintergrund auf allen Seiten, nur noch dunkel.** Die Einstellung „Farben“ (Hell / Automatisch) entfällt; wer früher „Hell“ gewählt hatte, sieht jetzt das dunkle Aussehen. „Wetter neben der Uhr“ entfällt (stand nur im Balken unten).
- **Suche klappt weich unter der Lupe auf** (Glas-Look, kurze Einblendung). Die Lupe bleibt markiert, solange die Suche offen ist.
- **Aktualisieren ohne eigene Seite:** Die Seite, auf der man ist, zeigt kurz Lade-Kacheln; unter dem Knopf erscheint ein kleines Feld mit Live TV, Filme, Serien und der Anzahl, dann „Alles aktuell!“. Man bleibt auf derselben Seite. Vorher: eigene Ladeseite mit erzwungenen rund 4,8 Sekunden und Sprung zur Startseite; jetzt mindestens eine halbe Sekunde, sonst so lange wie das Laden wirklich dauert. Klappt es nicht, steht der Grund im Feld.
- **Lade-Kacheln statt Lade-Kreis** in den Listen von Live TV, Filme und Serien – graue Platzhalter in der Form dessen, was gleich kommt.
- **Symbole:** einheitliches Icon-Set „Phosphor“ (MIT) statt selbst gezeichneter Zeichen; Profilbilder mit gefüllten Symbolen.
- **Logo:** lila Kachel mit Verlauf, „T“ und Play-Zeichen weiß – als App-Symbol, im Startbild und im TV-Banner; in der Leiste nur das weiße Zeichen.
- **Schrift im Menü:** „Bricolage Grotesque“ (SIL OFL 1.1), liegt der App bei (`www/schrift/`). Beide neuen Lizenzen stehen unter Einstellungen → Hilfe → Über → Open-Source-Lizenzen.
- **Handy:** hoch stehen die Reiter unten, oben Logo, Statuszeichen und die drei Knöpfe; quer steht die Leiste an der Seite.
- **Schwache Geräte (Sparmodus):** dieselbe Leiste ohne Unschärfe-Effekt.
- Technik: neue Tests in `tests/aussehen.test.js` (11 Tests: Symbole, Leiste, Statuszeichen, Steuerung, nur dunkel, Lade-Kacheln, Aktualisieren mit Fehlerfällen und Seitenwechsel).

**Neues Aussehen, Teil 2 „Seiten“** (Erays Auftrag vom 17.11.2026: „Mach 1“, nach den abgenommenen Entwürfen).

- **Startseite neu: oben ein Vorschlag, darunter nur Reihen.** Der Vorschlag (Top-10-Titel aus deiner Playlist) steht ohne Rahmen oben, das Bild liegt rechts dahinter; Knöpfe „Jetzt ansehen“ und „Details“, keine Pfeile mehr. Darunter „Weiterschauen“ (eine Reihe, höchstens 10 Kacheln, kein „Alle anzeigen“), „Top 10 Filme“ und „Top 10 Serien“ – je bis zu 10 Plätze, nur Titel aus der Playlist mit echtem Platz, rechts der Hinweis „Netflix · Deutschland · … · 8 von 10 in deiner Playlist“. Eine Reihe ohne Treffer entfällt.
- **Beim Laden stehen Platzhalter** in derselben Form. Die drei großen Kacheln Live TV / Filme / Serien gibt es nicht mehr.
- **Leere Startseite** (nichts vorzuschlagen, nichts zum Weiterschauen – z. B. Playlist nur mit Sendern): drei Felder „Neuigkeiten“, „Deine Playlist“ (Zahlen, zuletzt aktualisiert, Knopf Aktualisieren) und „Zuletzt gesehene Sender“. Die App merkt sich das je Playlist und öffnet beim nächsten Start gleich Live TV – nur wenn „App beim Start“ auf Startseite steht. „Leer“ wird erst nach dem Laden festgestellt; lässt sich die Playlist gar nicht laden, verschwinden die Platzhalter nach 12 Sekunden, gemerkt wird dann nichts.
- **Filme und Serien:** nur noch Kategorien links und Cover rechts. Die Reihen „Top 10“ und „Weiterschauen“ stehen nur noch auf der Startseite.
- **Live TV im neuen Aussehen:** Überschrift mit Kategorie und Anzahl über der Senderliste; Vorschau mit Lichtschein und Glas-Zeile im Bild (Logo, Sender, laufende Sendung mit Restzeit, Hinweis „OK Vollbild“, Fortschritt), Schild LIVE oben links; Knöpfe „Merken“ und „Ausblenden“ als Glas-Knöpfe. Der laufende Sender hat einen grünen Punkt.
- **Einstellungen aufgeräumt: Profil + 7 Bereiche, höchstens 32 Einträge.** Gestrichen: Wetter neben der Uhr, Farben, Jetzt aktualisieren, Zwischenspeicher leeren, Schlaf-Timer (bleibt im Player), Zeitformat, Bildqualität, Vorschau auf Film- und Serienseiten, Tipps im Bildschirmschoner. „Darstellung“ steckt in „Allgemein“. Früher gespeicherte Werte der gestrichenen Einstellungen wirken nicht mehr (z. B. „Immer beste Qualität“ → automatisch); 12 oder 24 Stunden richtet sich nach der Sprache.
- **Vereinfacht:** „Externer Player“ nur noch An/Aus (Android zeigt die Auswahl der Player-Apps selbst; eine früher gewählte App zählt als „An“). „Nachricht an den Support“ statt „Problem melden“ und „Feedback geben“ (das Fenster bietet beide Wege). „Sender sortieren“ ohne „Name Z–A“.
- **Profil in den Einstellungen:** Playlist mit Laufzeit, „Playlist wechseln“ und – neu – der rote Knopf **„Playlist löschen“** mit Rückfrage („Abbrechen“ ist vorgewählt). Darunter „Mein Zugang“ und „Dieses Gerät“ (MAC, KEY, Gerätetyp, Version); bei M3U-Playlists auch der Programmführer. „Daten neu laden“ entfällt.
- **Hinweis „Playlist abgelaufen“:** Fenster mit Name und Datum, Knöpfe „Zum Profil“ und „Später“. Kommt bei jedem Start der App wieder, solange die Playlist abgelaufen ist (im selben Lauf nur einmal). Vorher: einmaliges Fenster „Dein Zugang ist abgelaufen“ ohne Weg ins Profil.
- **Favoriten, Film- und Serien-Details, Auswahl-Fenster, „Wer schaut?“:** Glas-Look passend zum Rest (Umschalter nur mit Text, Fenster mit feinem lila Rand).
- **TV-Programm:** Die Leiste oben bleibt sichtbar; „Hoch“ am oberen Rand schließt das Programm und führt in die Leiste. Auf dem Handy weiter über den ganzen Bildschirm.
- **Willkommensseite:** nur das Logo-Zeichen und drei Statuszeichen oben links, Glas-Knöpfe, lila Hauptknopf.
- Technik: neue Tests in `tests/seiten.test.js` (12 Tests).

**Neues Aussehen, Teil 3 – erster Schritt** (Erays Auftrag vom 17.11.2026: „2 und 3“).

- **Fernseher: Die Vorschau wird ohne Neustart groß.** Läuft ein Sender schon sichtbar in der Vorschau bei Live TV, macht OK auf diesem Sender das Bild nur groß – derselbe Stream, kein zweites Laden. Vorher schloss die App die Vorschau und startete den TV-Player neu. Zeigt die Vorschau (noch) kein Bild oder einen Fehler, oder wählt man einen anderen Sender, startet wie bisher der TV-Player. Hinweis: Das große Bild läuft in diesem Fall im eingebauten Player (wie die Vorschau), nicht im TV-Player – der große Umbau „ein TV-Player für Vorschau und Vollbild“ steht noch aus und braucht Tests auf dem Gerät.
- **Handy (hoch): Bei Live TV läuft der Sender klein oben**, darunter Kategorien und Senderliste. Richtet sich nach „Vorschau bei Live TV“ (Einstellungen → Wiedergabe).
- **Eingebauter Player:** Bedienleiste mit Glas-Knöpfen passend zum neuen Aussehen.
- **TV-Player (Fire TV, Android-Boxen):** Bedienleiste, Info-Leiste und Menü im neuen Aussehen – lila getöntes Glas statt Schwarz, gewählter Knopf weiß mit lila Ring (dieselbe Markierung wie in der App), Schild LIVE als Glas-Schild mit rotem Punkt. Nur Farben und Formen, an der Wiedergabe selbst ist nichts geändert.
- **Webseite: neues Logo** (lila Kachel mit weißem Zeichen) in der Kopfzeile von Startseite, Download-Seite und Verwaltung, als Symbol im Browser-Reiter, als Apple-Symbol und im Vorschaubild für geteilte Links.
- **Webseite im Aussehen der App** (Erays Auftrag 17.11.2026: „die Webseite ist noch zu dunkel im Gegensatz zur App“): derselbe lila Hintergrund auf allen Seiten (Startseite, Playlist hochladen, Download, Hilfe, Verwaltung, Rechtsseiten, 404, Download-Seite für den Fernseher), Glas-Flächen mit feinem lila Rand, lila Hauptknopf, Menü-Schrift der App, einfarbig lila statt bunter Kacheln, gewählter Menüpunkt als ruhige Glas-Fläche. Der Fernseher im Kopf der Startseite zeigt ein echtes Bild der neuen App (mit Beispieldaten) statt der gezeichneten drei Kacheln. Zwei Hinweise berichtigt, in allen 13 Sprachen: MAC-Adresse und KEY stehen auf der Willkommensseite und unter Einstellungen → Profil (den Balken unten gibt es nicht mehr).

## 1.15.9 – 2026-11-16 · Kleineres Titelbild, Top 10 auf Deutsch, Online-Zeichen

- **Startseite: kleines Titelbild oben rechts, „Weiterschauen“ links daneben** (Erays Wunsch vom 15.11.2026 nach Ansicht auf dem Fire TV: „viel zu groß“). Auf Fernseher und breiten Fenstern bilden „Weiterschauen“ (Raster 3×2, mehr unter „Alle anzeigen“) und das Titelbild (44 % der Breite, gleich hoch) zusammen den ersten Block; die Top-10-Reihen beginnen direkt darunter statt erst nach einem ganzen Bildschirm. Ohne „Weiterschauen“ nimmt das Titelbild die ganze Breite ein, aber in der neuen, flachen Höhe. Auf dem Handy bleibt das Titelbild über „Weiterschauen“. Beim Öffnen steht die Markierung auf der ersten „Weiterschauen“-Kachel.
- **Titelbild zeigt die aktuellen Top-10-Titel aus deiner Playlist** – nach Platz, Film und Serie im Wechsel, mit Schild „Netflix · Top 10 · #3“. Es erscheinen nur Titel, die in der aktiven Playlist gefunden wurden (derselbe Abgleich wie bei den Top-10-Reihen); nichts kommt von anderswo. Gibt es weniger als 2 Treffer, bleibt die bisherige Auswahl aus der Playlist.
- **Titelbild wechselt schneller:** alle 6 statt 9 Sekunden (weiterhin nie, während man darin steht).
- **Fehler behoben: Pfeil im Titelbild sprang beim Ansteuern weg.** Eine allgemeine Fokus-Regel (`body.kbd/is-tv .f:focus { position: relative }`) hob die feste Position der Pfeile auf; der linke Pfeil landete rechts neben dem rechten, und mit Rechts kam man nicht mehr zu „Jetzt ansehen“. Gilt auch für 1.15.8 auf Fire TV.
- **Top 10: die deutsche Fassung zuerst.** Steht ein Top-10-Titel mehrfach in der Playlist (z. B. „Lupin“ deutsch, türkisch und italienisch), öffnet die Kachel jetzt die Fassung aus einer Kategorie in der App-Sprache. Vorher gewann die mit der höchsten Bewertung – im Gerätetest öffnete sich die italienische. Wechselt man die App-Sprache, wird neu abgeglichen. Neuer Test.
- **Top 10: mehr deutsche Titel.** Der tägliche Abruf (scripts/top10.js) sucht den deutschen Titel jetzt in zwei Schritten: zuerst wie bisher nur Einträge mit Netflix-Kennung; findet sich dort keiner, auch lizenzierte Filme und Serien ohne Kennung – aber nur Neuheiten (höchstens 2 Jahre vor der Netflix-Woche) und nur, wenn genau eine passt. So wird z. B. „Sinners“ als „Blood & Sinners“ (2025) und „A Minecraft Movie“ als „Minecraft“ (2025) gefunden. Gibt es mehrere oder keine, bleibt es beim englischen Titel.
- **„Online“ auch während der Wiedergabe:** Die App meldet sich weiter alle 30 Sekunden beim Online-Dienst, solange sie sichtbar ist. Neu: Läuft ein Video im TV-Player (Fire TV, Android-TV-Boxen) oder ist das Fenster bei offenem Player verdeckt, schickt sie alle 2 Minuten ein kurzes Lebenszeichen (nur Abruf, es wird nichts an den Playlists geändert). So zeigt „zuletzt gesehen“ im Verwaltungsbereich auch Geräte, auf denen gerade geschaut wird. Kein Datenbank-Skript nötig. Neuer Test. Gerätetest Fire TV Stick (16.11.2026): Im TV-Player laufen die Zeitgeber der App nur noch etwa 1 Minute (5 von 36 Takten). Darum schickt jetzt der Android-Teil das Lebenszeichen selbst, solange der TV-Player offen ist; die Anfrage liegt nur im Arbeitsspeicher. Auf dem Gerät noch zu prüfen.
- **Webseite, nachgereicht am 16.11.2026 – Verwaltungsbereich: Kachel „Gerade online“.** Neue erste Kachel mit der Zahl der Geräte, die sich in den letzten 3 Minuten gemeldet haben (grün, darunter „in der letzten Stunde“); ein Klick zeigt genau diese Geräte. In der Geräteliste steht bei ihnen „Online“ mit grünem Punkt, dazu gibt es den Filter „Online“. Möglich, weil sich die App seit 1.15.9 auch beim Schauen meldet. Braucht das Datenbank-Skript server/online-2026-11.sql (nur lesende Kennzahlen); ohne es zeigt die Kachel „–“ und „Datenbank-Update fehlt“. Nur Webseite, die App ändert sich nicht.
- **Webseite, nachgereicht am 16.11.2026 – Verwaltungsbereich: „Passwort vergessen?“.** Unter „Anmelden“ lässt sich ein Link an die E-Mail-Adresse des Admin-Kontos schicken; über den Link setzt man auf derselben Seite ein neues Passwort (mindestens 10 Zeichen). Der Schlüssel aus dem Link wird sofort aus der Adresse entfernt. Landet der Link auf der Startseite der Webseite, geht es automatisch zur Verwaltung weiter. Abgelaufene Links werden erkannt. Neuer Webseiten-Test.

## 1.15.8 – 2026-11-15 · Neue Startseite mit Top 10

- **Startseite neu aufgeteilt:** Auf dem ersten Bildschirm stehen nur noch das große Titelbild und die kompakte Reihe „Weiterschauen“. Das Titelbild hat jetzt abgerundete Ecken und Pfeile links und rechts zum Blättern (mit der Fernbedienung erreichbar); es wechselt weiter von selbst, aber nie, während man darin steht. „Zuletzt gesehene Sender“ steht nicht mehr auf der Startseite.
- **Top 10 der Streamingdienste:** Unter dem ersten Bildschirm folgen nur noch Top-10-Reihen. Jede Reihe zeigt bis zu 5 Filme und 5 Serien mit ihrem echten Platz, jede Kachel mit Titelbild, Platz und dem Schild FILM bzw. SERIE; waagerecht blättern, die Seite bleibt senkrecht scrollbar. Zurzeit gibt es nur die Reihe „Netflix – Top 10“: Netflix ist der einzige Dienst, der eine eigene Rangliste für Deutschland veröffentlicht (wöchentlich, Filme und Serien getrennt – die Reihe sagt das dazu). Für Prime Video, Disney+, Apple TV+, WOW, Paramount+ und RTL+ gibt es keine frei nutzbare echte Rangliste; dort wird nichts erfunden, die Reihen kommen dazu, sobald es eine Quelle gibt.
- **Nur was in der Playlist ist, lässt sich öffnen:** Die App sucht jeden Top-10-Titel in der aktiven Playlist (englischer und deutscher Titel, Jahr; ausgeblendete und gesperrte Kategorien zählen nicht). Gefunden → Detailseite in Telvo. Nicht gefunden → Kachel gedimmt mit „Nicht in deiner Playlist“, ohne Abspielen.
- **Täglicher Abruf:** Neuer GitHub-Ablauf „Top 10 abrufen“ (scripts/top10.js) holt die Liste jeden Morgen und legt sie in den Zweig „top10-daten“; main wird dabei nie verändert. Deutsche Titel und Jahr kommen von Wikidata – aber nur, wenn genau ein Eintrag mit Netflix-Kennung passt (sonst nur der englische Titel). Gibt es ohne bekanntes Jahr mehrere gleichnamige Titel in der Playlist, öffnet die App keinen davon. Neue Tests.
- **Haus und Herz oben gefüllt:** In der Menüleiste ist das Haus (Start) jetzt weiß gefüllt, wenn man auf der Startseite ist oder es mit der Fernbedienung bzw. Tastatur ansteuert – so sieht man sofort, wo man ist. Das Herz (Favoriten) ist im selben Fall rot gefüllt. Vorher waren beide nur Umrisse. Auf der hellen Leuchtfläche der Fernbedienung ist das Haus dunkel gefüllt, damit es sichtbar bleibt; im hellen Design in der Schriftfarbe.
- **Serien: Beschreibung neben jeder Folge auch bei weiteren Anbietern.** Bisher las die App den Folgentext nur aus dem Feld `info.plot` der Xtream-Antwort – bei Anbietern, die ihn anders liefern, blieb die Zeile unter dem Folgentitel leer (Meldung Eray: „bei keiner Serie steht das“, eine andere App zeigt die Texte beim selben Anbieter). Jetzt liest die App auch `overview`, `description`, `desc`, `summary`, `storyline` und Texte direkt an der Folge; `info` darf auch eine leere Liste oder JSON-Text sein. Platzhalter wie „N/A“ oder „No Data“ werden nicht angezeigt (neue Funktion `epPlot`). Die Demo-Serie zeigt jetzt ebenfalls Folgentexte. Neuer Test. Nicht geprüft: mit Erays echter Playlist (die genaue Antwort seines Anbieters ist unbekannt).
- **Android TV / Google TV: schärferes, randloses Banner.** 640x360 Pixel in `drawable-xhdpi` (= 320x180 dp, Vorgabe von Android TV) statt 320x180 ohne Dichte; lila Fläche bis an alle Ränder, Logo und „Telvo Player“ mittig.
- **Fire TV: graue Balken neben dem Symbol lassen sich in der App nicht beheben.** Fire OS 8 setzt bei Apps, die nicht aus dem Amazon Appstore kommen, das App-Symbol in ein festes Quadrat mitten in die Kachel und füllt links und rechts grau auf – auch ein breites Bild als Symbol wird nur ins Quadrat gequetscht (auf dem Fire TV Stick 4K Max geprüft, siehe Hinweis in `scripts/patch-android.js`). Randlose Kacheln wie Netflix gibt es nur über den Amazon Appstore. Versuche mit eigenem TV-Start-Eintrag und breitem App-Symbol wieder entfernt.

## 1.15.7 – 2026-11-15 · Letzter Sender im kleinen Player

- **„App beim Start: Letzter Sender“ startet nicht mehr im Vollbild.** Die App öffnet jetzt den Reiter Live TV, und der zuletzt gesehene Sender läuft dort im kleinen Player (Vorschaufenster rechts). Mit OK bzw. einem Klick auf den Sender geht er wie gewohnt ins Vollbild. Gilt auch, wenn die Live-Vorschau in den Einstellungen ausgeschaltet ist. Auf dem Handy gibt es kein Vorschaufenster – dort öffnet sich nur Live TV. Neuer Test.

- **Live TV: Ton fehlte nach dem Großmachen der Vorschau.** Hing die Live-Vorschau in der Senderliste, schaltete der eingebaute Player sie stumm, damit sie weiterläuft. Machte man danach genau diesen Sender groß, blieb er stumm – der Ton kam erst beim nächsten Senderwechsel zurück. Jetzt gilt im Vollbild wieder die eigene Ton-Einstellung. Betrifft Handy, Tablet und PC (der TV-Player auf Fire TV und Android-TV-Boxen war nicht betroffen). Neuer Test.

## 1.15.6 – 2026-11-13 · Neues Einstellungsmenü im TV-Player

- **Neues Einstellungsmenü im TV-Player (Zahnrad):** Glasfläche rechts am Rand im Telvo-Stil statt des Standardmenüs, das über den Knöpfen lag. Tonspur (mit Sprache und z. B. „Dolby 5.1“), Untertitel, Bildformat (Original, Zoom, Strecken – wird gemerkt) und bei Filmen die Geschwindigkeit. Die Auswahl klappt links daneben auf, die aktive Wahl hat einen violetten Haken. Texte in der App-Sprache statt der Systemsprache des Geräts. Der Untertitel-Knopf öffnet direkt die Untertitel-Auswahl.
- **Sender-Banner ohne „No Data“:** Manche Anbieter füllen fehlende Programmdaten mit Platzhaltern wie „No Data“ – die standen bisher als Sendung im Banner. Jetzt werden sie ausgeblendet (in beiden Playern), das Banner zeigt dann nur Logo, Nummer und Name.
- **LIVE statt Puffer-Zeitleiste im TV-Player:** Bei Live-Sendern zeigte die Bedienleiste eine Zeitleiste wie „00:40 · 01:00“ – das war nur der Puffer des Players und wirkte wie eine Sendung von einer Minute. Jetzt steht dort ein rotes LIVE-Schild; den Fortschritt der Sendung zeigt das Banner darüber.
- **Alle Texte in allen 13 Sprachen:** Eine Prüfung aller 877 Texte der App hat die letzten Lücken gefunden und gefüllt (u. a. „Aus“, „Automatisch“, „Unbekannt“, „Nur bei Filmen“, die Tipps im Bildschirmschoner und der Hinweis bei abgelaufener Playlist).
- **Bauwerkzeuge aktualisiert:** Die GitHub-Bausteine (checkout, setup-node, setup-java, upload/download-artifact) auf Version 5 – die alten liefen auf einem veralteten Node.js und hätten irgendwann ohne Vorwarnung aufgehört zu funktionieren.
- **Meldung bei abgelehnter Anmeldung in allen 13 Sprachen** (bisher nur Deutsch).
- **Mac-Version wird wieder zuverlässig gebaut:** Der Bau lief auf den neuesten Apple-Silicon-Rechnern von GitHub, die seit 1.14.3 oft nicht frei waren – der Mac-Teil brach dann nach 15 Minuten ab. Jetzt auf Intel-Rechnern; die Mac-App bleibt „universal“ (läuft auf Intel und Apple Silicon).

## 1.15.5 – 2026-11-12 · Android-TV-Boxen richtig erkannt

- **Android-TV-Boxen werden als Fernseher erkannt:** Manche Boxen (z. B. R69Q mit Rockchip) melden einen Touchscreen und kein „TV“ im Browser-Kennzeichen – die App zeigte dort das Handy-Layout mit Touch-Bedienung. Jetzt fragt die App Android selbst (TV-Modus bzw. Leanback) und nutzt dann die Fernseher-Oberfläche. Fehlerberichte solcher Boxen laufen damit auch als Android-TV.
- **Klare Meldung bei falschem Zugang:** Lehnt der Server die Anmeldung ab (HTTP 401/403), steht jetzt „Anmeldung abgelehnt – Benutzername oder Passwort falsch oder Zugang abgelaufen“ statt „Server-Fehler“. Die Statusleiste zeigt dann nicht mehr grün „Playlist aktiv“, und der Fehler landet im Fehlerprotokoll.
- **Bis zu 10 Playlists und 8 Benutzer pro Gerät:** Benutzer vorher 6, Playlists jetzt einheitlich höchstens 10 in App und Portal. Die Demo-Playlist zählt nicht mit; ist die Grenze erreicht, sagt die App das beim Anlegen. Zwei neue Farben für die zusätzlichen Benutzer. Die Webseite nennt die neue Zahl.
- **Sender-Banner:** Im schmalen Banner (Sender ohne Programmdaten) steht die Uhrzeit jetzt rechts am Rand statt direkt hinter dem Namen.
- **Demo-Playlist: Live-Sender laufen wieder:** Die alte Testquelle lieferte nur noch Fehler. „Demo Live 1“ und „Demo Live 2“ nutzen jetzt zwei verschiedene, frei zugängliche Live-Quellen.

## 1.15.4 – 2026-11-12 · Sender-Banner im Vollbild

- **Neues Sender-Banner beim Umschalten im TV-Player:** Unten links erscheint sofort ein Banner im Glas-Stil der App – Senderlogo, Nummer, Name und Uhrzeit, dazu (wenn Programmdaten geladen sind) die laufende Sendung mit Fortschrittsbalken und was danach kommt. Beim schnellen Durchschalten wechselt nur der Inhalt, das Banner flackert nicht. Fehlt ein Logo, steht die Sendernummer im Logofeld (helles Glas, damit auch weiße Logos sichtbar sind). Fehlen die Programmdaten, holt der Player sie beim Umschalten selbst beim Anbieter.
- **Dasselbe Banner im Telvo-Player** (Handy, PC, Browser): ersetzt die bisherige Senderanzeige oben links – beide Player sehen beim Öffnen und Umschalten gleich aus.
- **Protokoll „bereit nach … ms“** beim Umschalten im TV-Player – zum Messen der Umschaltzeit.

## 1.15.2 – 2026-11-12 · Protokoll im TV-Player

- **Fehlersuche im TV-Player:** Der Vollbild-Player schreibt jetzt Trennungen durch den Server, Fehler, Neuverbindungen und Formatwechsel ins Android-Protokoll (`adb logcat -s TelvoPlayer`). So lässt sich bei Hängern sofort sehen, ob der Anbieter trennt oder der Player selbst einen Fehler meldet. Am Abspielen ändert sich nichts.

## 1.15.0 – 2026-11-11 · Live-Vorschau doppelt so schnell

- **Live-Vorschau auf Fire TV und Android-Boxen startet etwa doppelt so schnell:** Dort läuft das Vollbild im TV-Player, der Web-Player zeigt nur noch die Vorschau. Die Vorschau nimmt jetzt zuerst den direkten .ts-Stream, der schon mit den ersten Daten ein Bild zeigt. Gemessen vom Vollbild zurück bis zum Vorschaubild: 1,9–2,1 s statt 4,4 s. Klappt das bei einem Sender nicht, nimmt die App den normalen Weg und merkt sich das.

## 1.14.9 – 2026-11-11 · Vorschau nach dem Vollbild schneller

- **Vorschau nach dem Vollbild etwa 2,5 s schneller:** Bei vielen Sendern (z. B. „Das Erste FHD“) scheitert auf Fire TV der eingebaute Android-Player, erst hls.js zeigt das Bild – vorher jedes Mal ein verschenkter Versuch (gemessen 4,4 s bis zum Vorschaubild). Die App merkt sich das jetzt je Sender und startet beim nächsten Mal gleich mit hls.js. Klappt es einmal nicht, wird es vergessen.

## 1.14.8 – 2026-11-11 · Sender mit Dolby-Ton starten schneller

- **Vorschau startet schneller bei Sendern wie „Das Erste“:** Solche Sender laufen nur im anderen Format (.ts). Vorher ging jeder Start erst durch zwei Fehlversuche (etwa 4 s bis zum Bild). Jetzt merkt sich die App je Sender das funktionierende Format und startet beim nächsten Mal gleich damit. Klappt es einmal nicht, nimmt sie wieder den normalen Weg.

## 1.14.7 – 2026-11-11 · Gleitende Glasfläche überall

- **Gleitende Leuchtfläche überall:** Wie im Menü oben gleitet jetzt auch in den Kategorien (Live TV, Filme, Serien), der Senderliste, den Einstellungs-Bereichen, den Knöpfen oben rechts, den Suchtreffern und den Auswahllisten eine Fläche weich zum nächsten Eintrag und schimmert in dessen Farbe.
- **Milchiges Glas statt Weiß:** Der Fokus ist eine halbdurchsichtige, helle Glasfläche mit farbigem Schimmer – die Schrift bleibt hell und gut lesbar (vorher weiße Fläche mit dunkler Schrift).
- **Live-Vorschau startet bei Sendern mit Dolby-Ton viel schneller:** Sender wie „Das Erste HD“ senden den Ton als EC-3 (Dolby Digital Plus), den hls.js nicht entpacken kann. Vorher gab es zwei Rettungsversuche und erst nach 8–13 s Bild; jetzt wechselt die Vorschau beim ersten Hinweis gleich auf das andere Format.
- **Vorschau nach dem Vollbild:** Kommt man aus dem TV-Player zurück, läuft die Vorschau wieder – mit dem zuletzt geschauten Sender (vorher stand dort nur „Zum Abspielen auswählen“). Dabei wartet sie, bis die Fire-TV-Bildebene wieder bereit ist – sonst gab es Ton, aber ein schwarzes Bild.
- **Sender merken auf Fire TV:** Neben „Ausblenden“ steht in Live TV jetzt „Merken“. Der TV-Player hat keinen Herz-Knopf – vorher ließ sich auf Fire TV und Android-Boxen gar kein Sender zu den Favoriten hinzufügen. Gemerkte Sender bekommen in der Liste sofort ein Herz.
- **TV-Programm:** Die ausgewählte Sendung und der ausgewählte Sender haben jetzt auch das milchige Glas statt Weiß. Außerdem sprang die ausgewählte Sendung nach oben und wurde flach, und die Sender-Spalte blieb beim Auswählen nicht mehr links stehen – behoben.
- **Abgelaufene Playlist:** „Letzter Sender beim Start“ startet nicht mehr automatisch, wenn der Zugang abgelaufen oder gesperrt ist – statt der Ablauf-Meldung des Anbieters im Vollbild erscheint ein Hinweis.
- **Suche sortiert besser:** Treffer, deren Name (oder ein Wort darin) mit dem Suchwort beginnt, stehen oben – bei „ard“ kommt „ARD-alpha“ jetzt vor „LeonARDo DiCaprio“.
- **Neue Playlist:** Unter dem Titelbild der Startseite stehen Schnellzugriffe (Live TV, Filme, Serien), solange es noch kein „Weiterschauen“ und keine zuletzt gesehenen Sender gibt – vorher war die Fläche leer.

## 1.14.6 – 2026-11-11 · Filme und Serien sofort da, Menü mit gleitender Leuchtfläche, schlankere Fußleiste

- **Menü oben mit gleitender Leuchtfläche:** Beim Wechseln mit der Fernbedienung gleitet eine Leuchtfläche weich nach links und rechts zum nächsten Reiter und nimmt dessen Farbe an (Live TV violett, Filme gold, Serien blau, Favoriten rosa). Ohne Fokus sitzt sie als farbiges Glas auf dem gewählten Reiter.
- **Start-Knopf wie die anderen Reiter:** kein eigener grauer Kreis mehr.
- **Fußleiste der Startseite schlanker:** niedriger, kleinere Schrift, MAC/KEY/Benutzer, Status, Laufzeit und Uhr gleichmäßig über die ganze Breite verteilt.

- **Film- und Serienliste werden im Gerät gespeichert:** Nach dem Start sind „Filme“ und „Serien“ sofort da, statt erst Sekunden vom Server zu laden (bei 68.000 Filmen auf dem Fire TV ca. 5 s → unter 1 s). Bei „Aktualisieren“ und beim automatischen Neuladen (alle 12 Stunden) wird frisch vom Server geladen und neu gespeichert; gespeicherte Listen gelten höchstens 2 Tage und nur für dieselbe Playlist mit demselben Zugang (Xtream).

## 1.14.5 – 2026-11-11 · Cover laden schneller, TV-Programm übersichtlicher

- **Cover laden schneller:** Film- und Serien-Cover von TMDB werden in der Größe geladen, in der sie angezeigt werden (342 px statt 600×900) – etwa ein Drittel der Daten. Klappt die kleine Fassung nicht, kommt das Original. Der Bildschirmschoner lädt für Hintergrund und Farbe nur ein winziges Bild.
- **TV-Programm:** Läuft eine Vorschau, sitzt sie rechts oben neben dem Raster – sie verdeckt keine Sendungen mehr. Kurze Sendungen („h…“) werden beim Auswählen breit, damit Titel und Zeit lesbar sind.
- **Live-Vorschau nach dem Zurückkommen:** War die App länger als 20 Sekunden im Hintergrund, lädt die Vorschau den Sender neu – vorher lief sie an der alten Stelle weiter, Minuten hinter dem Live-Bild.
- **Suche:** Die Seite darunter wird stärker abgedunkelt – zwischen Suchfeld und Treffern schien kein Titel mehr durch.

## 1.14.4 – 2026-11-11 · Neuer Bildschirmschoner in den Farben des Films

- **Bildschirmschoner neu gestaltet:** große Uhr mit Datum und Wetter links (bleibt an ihrer Stelle), rechts eine Poster-Karte mit leuchtendem Rand, Name, Genre und HD-Hinweis, darunter Punkte für die wechselnden Poster. Ein geschwungenes Lichtband und ein Leuchten am unteren Rand geben die Tiefe.
- **Farbe passend zum Film:** Rand, Linien und Leuchten nehmen den kräftigsten Farbton des gerade gezeigten Posters an (sonst Telvo-Violett) und wechseln weich mit.
- **Logo oben links, Statusanzeigen oben rechts** als Symbole: Internet, Player und Playlist – gelb bei Warnung, rot bei Problem.
- **„Wusstest du schon?“ kleiner und unten links**, daneben ein Auge zum Ein- und Ausblenden (Tippen/Klicken oder Play/Pause-Taste der Fernbedienung). Auch unter Einstellungen → Darstellung → „Tipps im Bildschirmschoner“.
- **Einbrennschutz:** Alles im Bildschirmschoner wandert jede Minute um ein paar Pixel – fürs Auge bleibt die Uhr an ihrer Stelle, OLED-Fernseher werden trotzdem geschont.
- **Titel in deiner Sprache:** Bildschirmschoner und das große Titelbild auf der Startseite nehmen Filme und Serien aus den Kategorien der App-Sprache (z. B. „DE …“) – vorher kamen auch italienische, polnische oder türkische Titel.
- **„HD“/„4K“ nicht mehr doppelt:** Steht es im Kästchen, wird es aus dem Titel genommen.
- **„Letzter Sender“ beim Start klappt jetzt auch mit mehreren Personen:** Der Sender startet nach „Wer schaut?“ – vorher blieb die Startseite stehen.
- **„Weiterschauen“ zeigt die Restzeit verständlich:** „Noch 1 Std. 15 Min.“ statt nur „01:15:42“.
- **TV-Programm ohne Sternchen:** Hervorhebungen wie „\*\*Ein neuer Versuch\*\*“ erscheinen als normaler Text.
- **Live TV:** Mit „Rechts“ aus den Kategorien landet man auf dem laufenden Sender (bzw. dem obersten sichtbaren), nicht auf einem zufälligen.
- **Suche:** Die Seite darunter wird abgedunkelt – vorher schien sie durch und überlappte das Suchfeld.

## 1.14.3 – 2026-11-11 · Live-TV-Vorschau auf Fire TV mit Bild, neuer Schriftzug, „App hat sich plötzlich geschlossen“ wird erkannt

- **Neuer Schriftzug „Telvo Player“** in der Schrift Outfit – im Startbild, oben links in der App, im Fire-TV-Banner und überall, wo der Name steht. Oben links ist das Logo größer, daneben steht jetzt „Telvo Player“.
- **Kein zweiter Ladebildschirm mehr:** Nach dem Startbild von Android kam kurz ein eigener Ladebildschirm mit Ladebalken. Jetzt zeigt die App beim Laden genau dasselbe Bild an derselben Stelle weiter – das Logo bleibt einfach stehen, bis die App da ist.
- **Menü oben:** Start (Haus) steht jetzt ganz links, die Favoriten (Herz) ganz rechts.

- **Live-TV-Vorschau auf Fire TV:** Die Vorschau rechts in Live TV blieb schwarz, nur der Ton lief. Ursache ist die Amazon-WebView: Sie legt das erste Video auf eine eigene Hardware-Ebene, in die der Decoder dann nicht zeichnet. Die App belegt diese Ebene jetzt beim Start mit einem winzigen, unsichtbaren Clip – die Vorschau läuft dadurch auf dem normalen Weg und zeigt ein Bild. Nur auf Fire-TV-Geräten aktiv.
- **Fehlerberichte (Android 11 und neuer):** Hat Android die App beendet, während sie zu sehen war – Speichermangel, Absturz im Browser-Teil oder „App reagiert nicht“ –, steht das beim nächsten Start im Fehlerprotokoll (Stelle „Beendet“). Solche Fälle sah man bisher nicht, weil dabei kein normaler Absturz entsteht; für Nutzer wirkt es so, als hätte sich die App einfach geschlossen. Beenden im Hintergrund (normale Speicherbereinigung) wird nicht gemeldet.

## 1.14.2 – 2026-11-11 · Live-Vorschau bei ausgeschaltetem Fernseher

- **Live-Vorschau / eingebauter Player:** Nimmt das Gerät keinen Ton an (z. B. Fire TV bei ausgeschaltetem Fernseher), blieb das Bild nach wenigen Bildern stehen; nach drei Neuverbindungen kam „Wiedergabe nicht möglich“ (in den Fehlerberichten „Video-Fehler 4“ oder „Stillstand“). Jetzt startet die Wiedergabe in diesem Fall einmal stumm neu und läuft weiter. Die eigene Ton-Einstellung bleibt unverändert, der nächste Sender startet wieder mit Ton.
- **Nach „Wiedergabe nicht möglich“** wird der Stream wirklich beendet – vorher lud er im Hintergrund weiter und belegte beim Anbieter eine Verbindung (bei Zugängen mit nur einer Verbindung scheiterte dann der nächste Sender).
- **Fehlerberichte:** zeigen jetzt alle Versuche nacheinander (z. B. m3u8 → hls.js → ts) statt nur den letzten, kennzeichnen die Vorschau und sagen bei einem Stillstand, ob Daten im Puffer lagen und ob der Ton an war.

## 1.14.1 – 2026-11-11 · Korrekturen aus der Code-Durchsicht

- **Startseite:** Nach einem zu Ende geschauten Film aus „Weiterschauen“ springt der Fokus nicht mehr in die Menüleiste, sondern auf die erste Karte.
- **Startseite:** Die Knöpfe im Titelbild zeigen nach dem Schauen gleich „Weiter bei …“ statt weiter „Jetzt ansehen“.
- **Startseite:** Beim ersten Start erscheinen die Zahlen unter Live TV / Filme / Serien, sobald die Listen geladen sind (vorher blieb „…“ stehen).
- **Startseite:** Die Reihe „Top Sender“ ist weg – „Zuletzt gesehene Sender“ reicht.
- **„App beim Start“** gilt nur noch beim Start der App – nicht mehr nach Personen- oder Playlist-Wechsel oder Sprachwechsel. Bei mehreren Personen erst nach „Wer schaut?“ (vorher wurde alles doppelt geladen).
- **TV-Player:** Klangverbesserung, die ein Gerät nicht einschalten kann, wird sauber wieder freigegeben.
- **TV-Player:** Liefert eine Quelle kein Bild (schwarz, Zeit bleibt bei 00:00 stehen), probiert der Player nach 20 Sekunden das andere Format und zeigt sonst „Wiedergabe nicht möglich“ – statt endlos schwarz.
- **Automatische Fehlerberichte:** Fehler und Abstürze (auch des TV-Players) gehen gesammelt an den Online-Dienst – nur Stelle, bereinigte Meldung, Anzahl, App-Version und Gerätetyp, ohne Links, Namen oder Passwörter. Abschaltbar unter Einstellungen → Erweitert → „Fehlerberichte senden“. Braucht auf dem Server `server/fehler-2026-11.sql`; ohne die Datei schickt die App nichts. Datenschutzerklärung ergänzt.

## 1.14.0 – 2026-11-10 · Neues Design: Startseite, Einstellungen, Filme & Serien

- **Neue Startseite** (nach Entwurf): Menüleiste oben wie überall, darunter ein großes Titelbild mit den bestbewerteten Filmen und Serien (Bewertung · Genre · Jahr, „Jetzt ansehen“ und „Details“, wechselt alle 9 Sekunden, aber nie, während man dort steht). Darunter „Weiterschauen“, „Zuletzt gesehene Sender“ und „Top Sender“ (die meistgeschauten Sender der Person, aufgefüllt mit Favoriten). Die Auswahl fürs Titelbild wird beim Aktualisieren der Listen berechnet und klein gespeichert – die Startseite lädt die großen Film- und Serienlisten nicht selbst. Gesperrte und ausgeblendete Kategorien (Kindersicherung) erscheinen nie im Titelbild oder bei den Sendern. Status (Internet, Player, Laufzeit) steht jetzt unten in der Fußleiste; Radio über Live TV → Radio, Hilfe unter Einstellungen → Hilfe & Support.
- **Einstellungen in acht Bereichen** (nach Entwurf): Allgemein, Wiedergabe, Darstellung, Inhalte & Listen, Benutzer & Sicherheit, Geräte & Verbindungen, Erweitert, Hilfe & Support. Gewählter Bereich leuchtet violett, große Überschrift mit Symbol, kurze Erklärung unter den wichtigsten Zeilen.
- **Neu in den Einstellungen:** „App beim Start“ (Startseite, letzter Sender, Live TV, Filme oder Serien – ersetzt den Schalter „Letzten Sender beim Start“, die bisherige Wahl bleibt erhalten), „Automatisch nach Updates suchen“ (Android-App, einmal am Tag), „Zwischenspeicher leeren“ (Programmführer und Suche) und „Hilfe“. Nicht übernommen aus dem Entwurf: Puffergröße und feste Videoqualität SD/HD/4K – das kann der Player nicht steuern, ein Schalter ohne Wirkung wäre irreführend.
- **Filme & Serien:** kleinere Cover, sechs statt fünf pro Reihe (die Regel für die Größe griff vorher gar nicht – eine allgemeinere Regel weiter hinten gewann). Top 10 nur noch bei „Alle“, in einer Kategorie beginnt das Raster direkt oben. Kategorien links: schmaler, gewählte Kategorie violett hervorgehoben, gewählte Sprache oben wie ein Auswahlfeld (gilt auch für Live TV).
- **Startseite, Navigation:** Hoch aus den Reihen führt erst ins Titelbild, nicht gleich in die Menüleiste; beim Öffnen steht der Fokus auf „Jetzt ansehen“.
- **Übersetzungen:** 31 neue Texte in allen 13 Sprachen.
- **TV-Player (Fire TV, Android-Boxen) im Telvo-Design:** Bisher die Media3-Standardleiste (grauer Schleier über dem ganzen Bild, eckiger grüner Fokusrahmen). Jetzt Verlauf oben und unten, runde Glas-Knöpfe – der gewählte weiß mit dunklem Symbol –, violette Zeitleiste mit weißem Punkt, Abstand zum Bildschirmrand. Die Elemente werden zur Laufzeit über ihren Namen gesucht; fehlt eines in einer anderen Media3-Version, bleibt es Standard, und ein Fehler beim Gestalten hält den Player nie an.
- **Neu: Klang im TV-Player** (Einstellungen → Wiedergabe → Klang, Android-Geräte): „Lautstärke angleichen“ (leise Sender lauter, laute Werbung leiser), „Klare Sprache“ (Stimmen 1–4 kHz angehoben, Bässe etwas zurück) und „Nachtmodus“ (starke Angleichung). Umgesetzt mit der Android-Klangbearbeitung (DynamicsProcessing, ab Android 9) direkt am Ton des Players, mit Begrenzer gegen Übersteuern. Standard bleibt „Original“; ohne Klangbearbeitung auf dem Gerät oder bei Dolby-Ton direkt an die Soundbar bleibt der Ton unverändert. 9 neue Texte in allen 13 Sprachen.
- **Aus Gerätetest und Code-Durchsicht:** Titelbild wechselt nicht mehr hinter Details, Player oder Dialog (der Fokus sprang beim Zurückkommen in die Menüleiste); Fokus auf „Jetzt ansehen“ und auf dem gewählten Einstellungs-Bereich jetzt sichtbar; Ersatzkacheln ohne Titelbild ziehen den Fokus nicht mehr zurück; Titelbild filtert gesperrte Kategorien immer streng (auch direkt nach PIN-Eingabe, ohne Kategorienliste kein Titelbild); „Verlauf löschen“ (Live TV) leert auch „Top Sender“, Löschen von Person oder Playlist räumt „Top Sender“ und die Titelbild-Auswahl mit auf; ein Sender zählt nur einmal in 10 Minuten (der TV-Player meldet Start und Ende); „Zwischenspeicher leeren“ lädt den M3U-Programmführer sofort neu; Cover-Größe „Klein“/„Groß“ greift wieder; Kategorien links nicht mehr abgeschnitten. Zwei neue Tests.

- **Filme/Serien (Fernseher):** Rechts aus der Kategorienliste landete auf „Sortieren“ statt auf der ersten Kachel, sobald „Weiterschauen“ zu sehen war – „Sortieren“ sitzt dann in dessen Überschrift. Jetzt geht es direkt zur ersten Weiterschauen-Kachel.
- **Programmbeschreibungen:** Manche Anbieter liefern Zeilenumbrüche als Text, dann stand z. B. „Stacheldraht.\n\nManch ein …“ in der Live-Vorschau. Jetzt echte Absätze (im Programm-Fenster) bzw. ein Leerzeichen (in der kurzen Vorschau). Gilt für Xtream und XMLTV, auch für schon gespeicherte Programmdaten. Neuer Test.

## 1.13.4 – 2026-11-10 · Gerätetest Fire TV: Weiterschauen, Live-Vorschau, Umschalten, Bedienung

- **TV-Player, Live-TV: Umschalten mit hoch/runter funktionierte nicht.** Beim Start mit dem letzten Sender kannte der Player nur diesen einen Sender – jetzt startet er mit der ganzen Senderliste der Kategorie. Außerdem ging das Loslassen der Taste an die Bedienleiste, die sich dadurch einblendete; danach schaltete hoch/runter nicht mehr um (nur jeder zweite Druck wirkte). Bei Live-TV entfallen die Spulknöpfe ±5/15 s, ⏮/⏭ schalten den Sender.
- **TV-Player: „Nächste Folge“ (⏭) war mit dem Steuerkreuz nicht erreichbar.** Die Bedienleiste blendete sich nach 4 s aus, auch während man darin navigierte; in dieser Phase wurde RECHTS als „+30 s spulen“ abgefangen. Jetzt bleibt sie beim Navigieren offen.
- **Verbindung testen: „Server-Fehler HTTP 404“.** Gleiche Ursache wie bei der Live-Vorschau (Segmente landeten bei `http://localhost`).
- **Hilfe:** Fokus steht beim Öffnen direkt auf dem X (Schließen) statt ganz unten auf dem Webseiten-Link.
- **Sprachmenü:** Die schon gewählte Sprache nochmals wählen schließt das Menü. Die gewählte/fokussierte Sprache ist jetzt Glas statt einer grellen weißen Fläche.
- **Hinweis zu den Nutzungsbedingungen beim ersten Start:** eine kleine Zeile, 5 statt 9 Sekunden, ohne Überschrift „Gut zu wissen“.
- **Feedback:** nach dem Senden 30 Tage gesperrt; danach lässt sich die Bewertung nur mit Begründung ändern.
- **Player wählen:** Bei jeder Option stehen die passenden Geräte (Fire TV, Chromecast mit Google TV, Nvidia Shield, Mi Box, Handys …). Externe Player zusätzlich: Kodi, Nova Video Player, mpv.
- **Ähnliche Titel (Fernseher, Filmseite):** als Glas-Schublade unten – klappt mit dem Fokus hoch und nach oben wieder zu, statt die ganze Seite wie im Browser zu rollen.
- **Startbild:** Logo und „Telvo Player“ mit Ladeleiste, solange die App lädt (vorher leer). Startbildschirm-Grafik mit Namen.
- **Fire-TV-Kachel:** Banner auch an der Start-Activity (Fire TV zeigte sonst nur das kleine Logo); Banner mit „Telvo Player“ und lila Lichtschein.
- **Download-Seite für Downloader (Fernseher):** Größen richten sich nach der Bildschirmhöhe – passt jetzt auf einen Bildschirm.
- **„App beenden?“:** Fokus steht auf „Abbrechen“ – ein versehentliches OK beendet die App nicht mehr.
- **Live TV:** Nach dem Vollbild steht der Fokus in der Senderliste auf dem zuletzt geschauten Sender. Hinweis in der Vorschau passt zum TV-Player („OK öffnet den Sender im Vollbild“).
- **Datenschutz:** Capacitor schreibt keine Protokollzeilen mehr ins System-Log – dort standen vorher vollständige Stream-Adressen mit Benutzername und Token.
- **Übersetzungen:** Die 16 neuen Texte (Feedback-Sperre, Player-Auswahl, Live-Hinweis, Nutzungshinweis) gibt es jetzt in allen 13 Sprachen.

- **„Weiter bei …“ (Filme) und „Weiter: S… E…“ (Serien)** starteten im TV-Player (Fire TV, Android-Boxen) immer bei 00:00. Weil der Neustart dann bei wenigen Sekunden beendet wurde, war anschließend auch die gespeicherte Position weg. Ursache: Das Plugin las die Startposition mit `call.getLong()`. Capacitor gibt dort nur bei echten Long-Werten etwas zurück, Startpositionen unter ~24 Tagen kommen aber als Integer an – Ergebnis war immer 0. Jetzt `optLong()`, das jede Zahl übernimmt (der Schlaf-Timer liest seine Uhrzeit vorsorglich genauso). Gefunden beim Gerätetest auf dem Fire TV Stick 4K Max.
- **Live-Vorschau und eingebauter Player (Android-App) luden bei vielen HLS-Sendern nichts** (Dauer-Ladekreis). Ursache: CapacitorHttp leitet Anfragen über `http://localhost/_capacitor_http_interceptor_?u=…` um, und hls.js löste relative Pfade der Playlist gegen `http://localhost` auf (`Failed to connect to localhost/127.0.0.1:80`). Jetzt bekommt hls.js die echte Adresse zurück, Weiterleitungen werden vorab aufgelöst. Im App-WebView geprüft: vorher `levelLoadError` bei `http://localhost/…`, nachher lädt das Segment.

## 1.13.3 – 2026-11-10 · Layout für ältere Fernseher und Android-Boxen

- **Ältere Geräte ohne CSS-Grid** (Browser-Kern vor Chrome 57: LG-Fernseher bis 2019 / webOS 4.x, Samsung 2018,
  Android-Boxen mit nie aktualisiertem WebView): Bisher fiel dort das Layout zusammen – Startbildschirm mit einer Kachel
  je Zeile, Cover-Raster als eine große Fläche, PIN-Feld unbenutzbar, Menüleiste ohne Logo und Knöpfe. Jetzt steht vor
  jedem Grid ein Flexbox-Ersatz (gleiche Spezifität, Versteck-Regeln wirken weiter), und die App setzt beim Start
  `no-grid` bzw. `no-flexgap`, damit Spalten, Abstände und Zentrierung stimmen.
- Geprüft durch Nachbilden eines alten Browser-Kerns (CSS ohne Grid, gap, place-items, min()/max()/clamp(), inset,
  aspect-ratio, env()): 17 Bildschirme in 1920×1080 und 1280×720, Vorher-/Nachher-Vergleich, und eine automatische
  Überlappungsprüfung zeigt dieselben Ergebnisse wie im modernen Browser.

## 1.13.2 – 2026-11-10 · Ältere Geräte: Programm wird wieder angezeigt, Android-Versionsnummer

- **Ältere Android-Boxen und Fernseher** (Browser-Kern bis Chrome 57, z. B. LG-Fernseher bis 2019, Samsung 2018,
  günstige Boxen mit Android 6/7): Die laufende Sendung in den Senderlisten und das TV-Programm wurden dort nie
  geladen – die App wartete auf eine Angabe („isIntersecting“), die es dort noch nicht gibt. Jetzt mit Ersatzprüfung.
  Nachgestellt im Browser: vorher 0 von 14 Programmzeilen, jetzt 14.
- **Android-Versionsnummer:** In „Einstellungen → Apps“ stand bei jedem Kunden „1.0“, und der versionCode blieb 1.
  Jetzt folgt beides der App-Version (1.13.2 → versionCode 11302) – Voraussetzung für App-Stores und klarer im Support.
- Neuer Test für alte Geräte.

## 1.13.1 – 2026-11-10 · Gründlicher QA-Durchgang: Playlists, Player, Darstellung auf Handy/Tablet, Schutz der Datenbank

**Wichtigste Korrektur – Playlists:** Jede neu hinzugefügte Playlist (von Hand, über die Webseite oder aus einer Sicherung)
bekam bisher die Kennung der gerade aktiven Playlist. Folge: gemeinsame Favoriten, Verlauf und „Weiterschauen“, falsche
Zahlen auf dem Startbildschirm (z. B. „44 Sender“ bei einer M3U mit 3 Sendern), Wechseln/Löschen konnte die falsche
Playlist treffen. Ursache: zwei Funktionen hießen `uid()`. Neue Playlists bekommen jetzt eine eigene Kennung, und auf
betroffenen Geräten werden doppelte Kennungen beim Start automatisch repariert.

- **Zugang:** abgelaufener oder gesperrter Xtream-Zugang heißt „Playlist abgelaufen“ / „Zugang gesperrt“ statt
  „Konto-Status: Expired/Banned“. Erste Ablauf-Erinnerung 7 Tage vorher (vorher schon bei 30 Tagen – bei Monatszugängen
  gleich beim Einrichten). Fußzeile zeigt bei M3U „Playlist: Name“ statt „Benutzername: Name“.
- **Player:** Senderliste im Player schließt beim zweiten Druck, verdeckt nicht mehr Bedienknöpfe und Zurück-Knopf ·
  nicht vorhandener Stream (HTTP 404) wechselt nach unter 3 s aufs andere Format (vorher 18 s „Verbindung wird
  wiederhergestellt“), gibt es beide nicht: „Der Stream ist nicht erreichbar.“ statt Hinweis auf RAW-Sender · Hochformat:
  Senderliste, Favorit, Letzter Sender sind wieder da (vorher ausgeblendet) · hochformatige Senderlogos bleiben im Rahmen ·
  Pause-Bildschirm ohne doppelten Sendernamen.
- **Live TV:** Zähler „Favoriten“/„Zuletzt gesehen“ aktualisieren sich sofort · „Alle Sender“ zählt gesperrte Kategorien
  nicht mit · Senderlogos ohne Bild zeigen die Anfangsbuchstaben auch bei arabischen, kyrillischen, griechischen Namen ·
  Logo-Adressen wie „javascript:“ werden nicht geladen · TV-Programm: letzte Zeilen lassen sich über das Vorschaufenster
  scrollen.
- **Serien:** Folgennamen ohne Seriennamen und „S01E02“ auch, wenn die Serie in der Liste anders heißt („Verloren“ statt
  „DE - Dark (2017) - S02E05 - Verloren“).
- **Handy & Tablet:** Suche im Hochformat erscheint im Bild (vorher außerhalb) · Startbildschirm-Kopfzeile überdeckt das
  Logo nicht mehr · gewählte Kategorie bei Filmen/Serien lesbar · Benutzer-Knopf (Profilbild) auf dem Handy quer wieder
  sichtbar · Tablet: Statusanzeigen, „Favoriten“ und Fußzeile nicht mehr abgeschnitten, Hochformat-Layout bis 900 px.
- **Fernbedienung:** in Filme/Serien springt „Rechts“ aus den Kategorien auf das erste Cover (vorher auf „Sortieren“).
- **Sonstiges:** „App beenden?“ erscheint im Browser nicht mehr (ließ sich dort nicht ausführen) · „Über & Updates“ zeigt
  die Version einmal · kein Ladefehler `webapis.js` mehr außerhalb von Samsung-Fernsehern · „Problem melden“ und Feedback
  nutzen den sicheren App-Schlüssel (gehen auch, wenn jemand den KEY durch Fehlversuche gesperrt hat).
- **Webseite:** „Gerät verbinden“ setzt den Cursor ins MAC-Feld · MAC-Feld: Cursor springt nicht mehr ans Ende,
  Rücktaste hinter „:“ wirkt, „MAC: AA:BB:…“ lässt sich einfügen · leerer Name beim Bearbeiten behält den alten ·
  „Anderes Gerät“ leert das Support-Formular · ohne Internet neu geladen bleibt das Gerät gemerkt · Handy: Editor-Überschrift
  nicht mehr unter der Kopfzeile, Knöpfe mindestens 44 px · Arabisch: lateinische Playlist-Namen vom Anfang her ·
  Dateigröße in der Sprache der Seite (z. B. „МБ“).
- **Verwaltung:** E-Mail-Prüfung lässt keine zusätzlichen Empfänger (`?bcc=`) mehr in Antwort-Links · Fokus nach
  „Gerät löschen“ im Suchfeld · Knöpfe auf dem Handy 44 px.
- **Datenbank – neue Datei `server/schutz-2026-11.sql` (einmal im Supabase SQL-Editor ausführen):** Grenzen je
  Internetverbindung und insgesamt für neue Geräte, Support-Nachrichten und Bewertungen (vorher nur je Gerät – mit
  ausgedachten MACs unbegrenzt), Obergrenze für den Speicher aller Sicherungen, Playlist-Adressen nur mit http(s)://,
  Support mit App-Schlüssel (`app_send_support`), keine Rechte mehr an der Zählfolge des Protokolls. Test:
  `tests/sql/schutz.test.sql`.
- Neue Tests: eigene Kennung je Playlist und Reparatur, Folgennamen, Anfangsbuchstaben in allen Schriften, Kontostatus.

**Ebenfalls in 1.13.1 – Durchsicht vor dem ersten Test:**

- **Korrekturen nach Durchsicht (Player):** schnelles Umschalten meldet nicht mehr fälschlich „Der Sender stockt“ ·
  Hoch/Runter schaltet direkt nach einem Senderwechsel weiter (vorher nur einmal) · Zurück bricht eine angefangene
  Sendernummer ab · die automatische Live-TV-Vorschau zählt erst als „gesehen“, wenn man den Sender wählt (sonst startete
  er beim nächsten App-Start im Vollbild) · ausgeblendete Sender laufen nicht mehr in der Vorschau · kein Fehlereintrag
  mehr bei jedem Schließen · offene Senderliste wird beim Schließen sauber beendet · nach der stummen Film-Vorschau
  wartet der Start kurz (Zugänge mit nur einer Verbindung).
- **Android-TV-Player:** kein Absturz mehr beim Öffnen großer Senderlisten · hängender Sender versucht es nicht endlos,
  sondern wechselt nach 3 Versuchen auf das andere Format bzw. zeigt „Wiedergabe nicht möglich“ · endet ein .ts-Sender,
  wird neu verbunden statt zum nächsten Sender zu springen · Stream wird beim Schließen sofort beendet · Media3-Version
  wird auch bei „android:aktualisieren“ angeglichen.
- **Weitere Korrekturen:** Status-Hinweis bleibt nicht mehr stehen · Zurück schließt das Sortier-Menü (auch Android) und
  aufgeklappte Einstellungen · „Ähnliche Titel“ auch bei arabischen/kyrillischen/griechischen Titeln · abgelaufener
  Zugang heißt „Playlist abgelaufen“ statt „gesperrt“ · abgelehnte Bewertung wird angezeigt statt „geändert“ ·
  Wetter: kein veraltetes oder falsches Wetter nach Ortswechsel, Ort nicht mehr in der Online-Sicherung.
- **Datenbank:** `server/bewertung-2026-11.sql` erneut ausführen – höchstens 10 Änderungen je 24 Stunden (vorher für immer
  gezählt), `app_get_rating` funktioniert. Neuer Test `tests/sql/bewertung.test.sql`.
- **Downloads heißen jetzt Telvo:** `telvo-player.apk`, `telvo-player-setup.exe` und `telvo-player-mac.dmg` statt
  „lumio-player…“ – auf der Webseite, der Downloader-Seite (Code 5619512) und bei „Neue Version laden“ in der App.
  Jeder Bau legt dieselbe Datei zusätzlich unter dem alten Namen ab, damit ältere App-Versionen und alte Links
  weiterhin die neueste Version bekommen. Bis die erste Telvo-Datei auf GitHub liegt, verlinkt die Webseite die alte.

## 1.13.0 – 2026-11-10 · Live-Vorschau, neue Film-/Serienseite, ruhigerer Live-Player, Wetter neben der Uhr

- **Hinweis beim ersten Start** jetzt klein unten statt als Fenster: „Gut zu wissen – Telvo ist nur ein Player ohne eigene
  Sender …“ mit Link zu den Nutzungsbedingungen (auf dem Fernseher die Adresse). Verschwindet nach 9 Sekunden von selbst
  (Balken zeigt die Zeit) oder per Klick, blockiert nichts und erscheint nur einmal je Fassung der Bedingungen.
- **Sprachauswahl** oben rechts kompakt in zwei Spalten – alle 14 Sprachen auf einen Blick, ohne Scrollen; gewählte Sprache
  lavendelfarben. Auf dem Handy als Karte statt Vollbild. (Drei Varianten verglichen: Liste, 2 und 3 Spalten.)
- **Playlist von Hand einrichten:** Knopf „Zurück“ oben in der Karte.
- **Einstellungen neu als Liste:** alles untereinander, Auswahl klappt direkt am Punkt auf, Erklärtext klein daneben;
  An/Aus und Zwei-Wege-Auswahlen (z. B. 24 h / 12 h) schalten direkt in der Zeile. „Verlauf löschen“ als ein Knopf –
  wählbar je Bereich, voreingestellt alles. Kindersicherung am PC ohne überlappende Schrift.
- **Benutzer statt „Personen“**, mit Profilbildern (12 Symbole); Buchstabe im Profilkreis mittig. Sprache oben nur noch
  als Flagge, sobald eine gewählt ist.
- **Startbildschirm & Menü:** Reiter oben mit fester Größe und ohne Zahlen, Hover nur auf dem berührten Reiter (auch
  Home und Favoriten). Kein Knopf-Hinweis mehr beim ersten Abspielen. „Zuletzt angesehen“-Bilder zeigen die Gesichter.
- **Suche** mit „Suchen in: Alle · Filme · Serien · Live TV“, verdeckt den Home-Knopf nicht mehr. Sortieren bei Filmen
  und Serien klappt am Knopf auf. „Daten neu laden“ im neuen Stil.
- **Live TV:** Beim Öffnen läuft der zuletzt gesehene Sender sofort klein im Vorschaufenster (abschaltbar). Im breiten
  PC-Fenster teilen sich Senderliste und Vorschau den Platz. „Radio“ zeigt nur echte Radiosender (TV-Sender in
  gemischten Kategorien fallen raus; Kennzeichnung des Anbieters wird genutzt). „Letzten Sender beim Start“ ist
  voreingestellt an – startet aber nicht nach einem Neustart aus der App heraus (z. B. Sprache gewechselt).
- **Film-/Serienseite:** runder X-Knopf · Jahreszahl nicht mehr im Titel (steht darunter) · Folgen ohne Serienname und
  „S01E02“ davor · Platzhalter-Dauer (überall „01:00:00“) wird ausgeblendet, echte Dauer als „45 Min.“ · Staffeln als
  Glas-Leiste mit Folgenzahl, Folgen mit Nummer, Play-Symbol, „Als Nächstes“ / „Noch 12 Min.“ · „Ähnliche Titel“ ohne
  doppelte 4K/HD-Versionen, mit Kategorie · Vorschau im Kopfbild: nach 2,5 s läuft stumm ein Ausschnitt (MP4/WebM,
  höchstens 1 Minute, stoppt sofort beim Abspielen; abschaltbar).
- **Player:** Zahnrad, Ton & Untertitel und Schlaf-Timer schließen beim zweiten Druck. Stumm schiebt den Regler auf 0,
  Ton an springt zurück auf die eingestellte Lautstärke. Senderwechsel ohne Karte in der Mitte – oben links Logo,
  Nummer, Name und laufende Sendung. Live ohne „Aufholen“ (vorher lief es kurz zu schnell und hakte dann, z. B. bei
  RAW-Sendern); stockt ein Sender öfter, nimmt der Player mehr Puffer. Android-TV-Player: Live nie beschleunigt,
  rohe TV-Signale (.ts) robuster, nach Hängern mehr Vorrat.
- **Status oben/unten** zeigt Probleme (Internet langsam, Wiedergabe gestört, Playlist läuft bald ab / abgelaufen /
  gesperrt). Beim Drüberfahren Grund und Zahlen (Geschwindigkeit, Fehler, Puffer, verlorene Bilder, Laufzeit,
  Verbindungen …); auf dem Fernseher per OK.
- **Bewertung** einmal pro Gerät, später änderbar (Sterne sind vorausgewählt). Neue Datei
  `server/bewertung-2026-11.sql` (einmal im Supabase SQL-Editor ausführen) – bis dahin gehen die Sterne wie bisher als
  Feedback-Nachricht ein.
- **Keine Texte mit „IPTV“ oder „Anbieter“** mehr – weder in der App (14 Texte, alle Sprachen) noch auf der Webseite
  (Startseite, Hilfe, Datenschutz, Nutzungsbedingungen, alle 14 Sprachen) und in den Store-Texten.
- **Neben der Uhr:** Symbol für die Tageszeit (Sonnenaufgang, Sonne, Sonnenuntergang, Mond) – auf Wunsch echtes Wetter
  mit Temperatur (Ort unter Einstellungen → Darstellung wählen; Open-Meteo, ohne Konto). Datenschutzerklärung ergänzt.
- **Bildschirmschoner** mit „Wusstest du schon?“-Tipps.
- Neue Tests (Titel ohne Jahr, Folgennamen, Dauer, Radio-Erkennung).

## 1.12.0 – 2026-11-10 · Neuer Startbildschirm, Profi-Player, Personen und neue Webseite

**App – Willkommensseite neu angeordnet:** QR-Code in der Mitte · rechts MAC, KEY, „Playlist hinzufügen“, „Demo“ und
neuer Knopf „Aktualisieren“ (sieht sofort nach, ob auf der Webseite eine Playlist eingetragen wurde) · Begrüßung über der
Karte · Link zur Webseite als ruhige Schaltfläche statt unterstrichen · eigene kompakte Ansicht für Handys im Querformat
(alles ohne Scrollen sichtbar; die Android-App läuft weiterhin nur quer).

**Sicherheit:** MAC und KEY stehen im QR-Code jetzt hinter „#“ – dieser Teil der Adresse wird nie an einen Server
geschickt. Die Webseite liest beides, QR-Codes älterer App-Versionen funktionieren weiter.

**App – „Problem melden“** (Einstellungen → Darstellung & Gerät): Thema wählen, Nachricht schreiben, freiwillig E-Mail
für eine Antwort. Technische Angaben (Version, Gerät, letzte Fehler) lassen sich abschalten und vorher ansehen – Links,
Benutzernamen und Passwörter werden nie mitgeschickt. Kommt im Verwaltungsbereich unter „Support“ an.

**App – Open-Source-Lizenzen** (Einstellungen → Über & Updates): alle eingebauten Bausteine mit Lizenz, Urheber und
vollständigem Lizenztext (Apache 2.0, MIT, OFL 1.1) – auch mit der Fernbedienung lesbar. Pflicht für die Stores.

**Nutzungsbedingungen:** neue Seite auf der Webseite (Fußzeile, Impressum, Datenschutz verlinkt) und einmaliger Hinweis
beim ersten Start der App („Bevor es losgeht“ → „Verstanden“). Erscheint erneut nur, wenn sich die Bedingungen ändern.

**Neu: „Verpasste Sendungen“ (Catch-up)** für Xtream-Zugänge, wenn der Anbieter aufzeichnet: Sender mit Archiv sind
in der Senderliste markiert. Rechts neben der Liste und im Player öffnet „Verpasste Sendungen“ die vergangenen Sendungen
nach Tagen (Heute, Gestern …), die laufende Sendung lässt sich von Anfang an schauen. Startzeit in Serverzeit, Ersatz-
Adresse als HLS. Vergangene Sendungen landen nicht unter „Weiterschauen“. Im Demo-Modus zum Ausprobieren. Neuer Test.
Auch für **M3U-Playlists** mit Catch-up-Angaben (catchup, catchup-days, catchup-source – Formate default, append, shift,
flussonic, xc; auch als Vorgabe in der Kopfzeile). Der Programmführer behält dafür die vergangenen Tage nur bei diesen
Sendern (Speicher auf schwachen Boxen); ohne Programmdaten erscheinen Stundenblöcke.

**Neu: Programmführer-Zeit** (Einstellungen → Playlist): Zeigt der Anbieter das Programm zu früh oder zu spät, lässt es
sich je Playlist um bis zu ±5 Stunden verschieben – gilt für Senderliste, Vorschau, Player und „Verpasste Sendungen“.

**Neu: Kategorien verwalten** (Einstellungen → Live-/Film-/Serien-Kategorien verwalten): ausblenden wie bisher, dazu
mit dem Stern ganz nach oben anheften und mit dem Stift umbenennen. Umbenennen hebt keine Kindersicherung auf.
**Neu: Sender ausblenden** – bei Live TV rechts neben der Senderliste oder im Player (Auge-Symbol); wieder einblenden
unter Einstellungen → Ausgeblendete Sender. Favoriten und „Zuletzt gesehen“ bleiben unberührt.

**Neu: Sichern & Wiederherstellen** (Einstellungen → Darstellung & Gerät): Einstellungen, Favoriten, Weiterschauen,
Verlauf, Kategorien und ausgeblendete Sender online sichern – ohne Passwörter, Links und PINs (Playlists werden über einen
Prüfwert wiedererkannt). Wiederherstellen auf diesem Gerät (z. B. nach „Alles zurücksetzen“) oder auf einem neuen Gerät mit
MAC + KEY des alten; Playlists von der Webseite kommen mit, andere übernehmen ihre Daten, sobald man sie einträgt.
Optional täglich automatisch. Datenbank: `server/sicherung-2026-11.sql` (mit Tests). Datenschutzerklärung ergänzt
(auch „Problem melden“). „Alles zurücksetzen“ behält jetzt auch den App-Token (gehört wie MAC und KEY zum Gerät).

**Neu: Feedback geben** (Einstellungen → Darstellung & Gerät): 1–5 Sterne (auch mit der Fernbedienung), freiwillig Text und
E-Mail. Kommt im Verwaltungsbereich unter „Support“ mit dem Thema „Feedback“ an; mitgeschickt werden nur App-Version,
Gerätetyp und Sprache. Auf der Webseite im Kontaktformular neues Thema „Feedback oder Idee“.

**Neues Logo:** Der Balken des „T“ biegt rechts in einem Bogen nach unten, darunter das lila Play-Zeichen (#b06cff → #7c3aed);
der gelbe Lichtpunkt entfällt. App-Symbol dunkel mit leichtem Verlauf und feinem hellem Rand. Geändert in der App, auf der
Webseite (Kopf- und Fußzeile, Verwaltungsbereich, Download-Seite), Favicon, iPhone-Symbol, Vorschaubild für geteilte Links
und in `scripts/make-icons.py` (Android, Fire TV, Samsung, LG, Windows/Mac, TV-Banner, Startbildschirm).

**Filme & Serien:**
- **Als gesehen markieren:** jede Folge mit eigenem Häkchen, ganze Staffel mit einem Knopf, Filme in der Detailansicht.
- **Staffel-Fortschritt** direkt auf den Staffel-Knöpfen („Staffel 1 · 5/8“, Häkchen wenn fertig).
- **Nächste Folge unter „Weiterschauen“:** ist eine Folge zu Ende, steht die nächste dort bereit (auch auf dem Startbildschirm).
- **„Neue Folgen“** auf dem Poster, wenn der Anbieter seit dem letzten Schauen Folgen ergänzt hat.
- **Sortieren:** wie beim Anbieter, Neueste, A–Z, Beste Bewertung, Jahr – für Filme und Serien getrennt gemerkt.
- **„Gesehene ausblenden“** im selben Menü.

Die neuen Daten gehören zum Profil, werden mitgesichert und von „Verlauf löschen“ entfernt.

**Webseite im Stil der App** (alle Seiten):
- **Menü als Glas-Leiste** in der Mitte wie die Reiter der App; der gewählte Bereich ist farbig hinterlegt
  (Start Lavendel, Playlists Himmelblau, Download Sand, Hilfe Rosé). Sprachknopf, Knöpfe und Felder im gleichen Glas.
- **Startseite:** Abbild des neuen Startbildschirms (Glas-Kacheln, Radio, Favoriten, „Zuletzt angesehen“) mit dem Player im
  Bild-in-Bild davor; neuer Abschnitt **„Der neue Player“** mit Abbild des Players (Glas-Dock, Auswahl „Bild &
  Wiedergabe“) und den Funktionen als Chips; „Was die App kann“ in Pastellfarben mit neuen Punkten (Verpasste Sendungen,
  Erinnerungen, Personen & Kinderprofil, Sichern & Wiederherstellen). Auf dem Handy kompakt (Symbol neben dem Text).
- **Playlists, Download, Hilfe:** Glas-Karten, Symbole in Pastell, Downloader-Code als lavendelfarbene Tasten, Mini-Fernseher
  mit dem neuen Startbildschirm, Umschalter M3U/Xtream wie in der App.
- **Impressum, Datenschutz, Nutzungsbedingungen:** Inhalt auf einer Glas-Karte, Zurück als Glas-Knopf, Überschriften mit
  Lavendel-Akzent. **404-Seite**, **Download-Seite für Fernseher** und **Verwaltung** im gleichen Stil.
- 29 neue Texte in allen 13 Sprachen (Wörter aus der App übernommen, damit beides gleich heißt); Arabisch gespiegelt geprüft.

**Player – drei neue Feinheiten:**
- **Knopf-Hinweis beim ersten Mal:** Eine Glas-Karte zeigt einmal alle Symbole mit ihrem Namen (nur die Knöpfe, die
  gerade da sind). „Verstanden“, Zurück oder Tippen aufs Bild schließt sie; danach erscheint sie auf dem Gerät nicht mehr.
- **Großes Senderlogo beim Umschalten:** Logo groß in der Mitte, darunter Nummer, Name und laufende Sendung – drei
  Sekunden lang; ohne Logo die Anfangsbuchstaben. Der Lade-Kreis rückt so lange darunter.
- **Pause-Bildschirm:** Steht das Bild 6 Sekunden auf Pause, erscheinen über dem abgedunkelten Bild Titel, Jahr,
  Bewertung, Genre, Restzeit und Beschreibung (Filme laden fehlende Angaben nach; Folgen mit Serie und Folgenname; Live
  mit Sendung, Uhrzeit und Beschreibung aus dem Programm). Jede Taste, Maus oder Tippen blendet ihn aus, Abspielen spielt
  gleich weiter.

**Player im Glas-Stil** (wie Menüleiste, Einstellungen und Live TV), mit deutlich weniger Text:
- **Oben:** rundes Zurück, Senderlogo, Titel (bei Serien: Serie groß, darunter „S1 E1 · Folgenname“), kleine Chips für
  LIVE (mit pulsierendem Punkt) und Bildqualität (720p, 1080p, 4K), rechts die Uhrzeit.
- **Unten:** Sendung mit Uhrzeit-Chip, „Danach“ als Pfeil statt Wort, schmaler lila Balken; die Knöpfe sitzen in zwei
  Glas-Kapseln und zeigen nur Symbole – der Name erscheint beim Auswählen mit der Fernbedienung oder mit der Maus.
  Aktive Knöpfe sind getönt (Schlaf-Timer lila, Favorit rosé).
- **Auswahl** (Bild & Wiedergabe, Ton & Untertitel, Schlaf-Timer) als Glas-Karte mit Chips statt langer Listen:
  kurze Namen (Strecken, Zoom, Auto, +300 ms), eine Wahl wirkt sofort und die Karte bleibt offen; ohne Bedienung blendet
  sie sich nach ein paar Sekunden aus. Tippen aufs Bild schließt sie.
- **Spurnamen kürzer:** steht im Stream nur die Sprache („English“), zeigt die App nur „Englisch“; Zusätze bleiben.
- Senderwechsel-Hinweis, „Nächste Folge“, Senderliste und „Verpasste Sendungen“ im gleichen Glas.

**Player – Profi-Steuerung:** Das Zahnrad im Player („Bild & Wiedergabe“) zeigt nur, was der Stream wirklich kann:
- **Bildformat:** Original, 16:9, 4:3, Vollbild (strecken), Zoom (Bild füllen).
- **Geschwindigkeit** 0,5× bis 2× bei Filmen und Folgen (bei Live TV nicht angeboten).
- **Qualität** (Automatisch, 1080p, 720p …), wenn ein HLS-Stream mehrere Stufen hat.
- **Ton verzögern** (100–800 ms), wenn der Ton dem Bild vorauseilt – nur bei Streams, die die App selbst puffert
  (HLS, MPEG-TS); bleibt beim Umschalten erhalten, „Aus“ stellt den normalen Ton wieder her.
- **Nächste Folge automatisch** an/aus (auch unter Einstellungen → Wiedergabe). Aus: Am Ende fragt die App nur.
- **Tonspur und Untertitel** wie bisher über den eigenen Knopf, der nur bei mehreren Spuren erscheint.
Neu im Player: Knopf **„Nächste Folge“** bei Serien und **Bild-in-Bild** – Film oder Sender läuft klein in der Ecke
weiter, während man durch Telvo geht (auch beim Wechsel der Reiter). Die Knopfleiste passt sich dem Platz an: bei
vielen Knöpfen nur Symbole (Name erscheint beim Auswählen), auf dem Handy hochkant zweizeilig. „Letzter Sender“ hat ein
eigenes Symbol. Android-TV-Player: „Nächste Folge automatisch“ gilt auch dort (aus: am Ende der Folge zurück zur Serie, die nächste
Folge ist markiert). Neuer Test.

**Neue Menüleiste:** in der Mitte eine Glas-Leiste mit Herz (Favoriten) · Live TV · Filme · Serien · Haus (Start).
Der gewählte Reiter ist farbig hinterlegt (Lila, Sand, Himmelblau, Rosé) und zeigt die Anzahl; Einstellungen und Profil
oben rechts im gleichen ruhigen Lila. Auf dem Handy dieselben Farben in der Leiste unten bzw. links.

**Profil neu** (wie die Einstellungen): Bereiche Mein Zugang, Personen (mit einem Druck wechseln), Dieses Gerät
(MAC/KEY, neuer KEY, QR-Code zur Webseite) und bei M3U Programmführer.

**Ruhigere Farben** in Einstellungen und Profil (Lavendel, Rosé, Himmelblau, Sand, Salbei), dezenteres Leuchten.

**Einstellungen neu aufgebaut** (wie Filme, Serien und Live TV): links fünf Bereiche – Playlist, Personen & Kindersicherung,
Wiedergabe, Darstellung, Gerät & Hilfe – jeder mit eigener Farbe; rechts die Kacheln des Bereichs im Glas-Look.
Mit der Fernbedienung genügt es, auf einem Bereich stehen zu bleiben; die App merkt sich den zuletzt offenen Bereich.

**Neu: Personen (Familienprofile):** bis zu 6 Personen pro Gerät, jede mit eigenen Favoriten, Verlauf, „Weiterschauen“,
„Später ansehen“ und Erinnerungen. Beim Start „Wer schaut?“, oben auf dem Startbildschirm der Personen-Knopf, verwalten
unter Einstellungen → Personen. **Kinderprofil:** gesperrte Kategorien (Erwachsene und selbst gesperrte) sind ganz ausgeblendet
und lassen sich nicht entsperren; Wechseln in ein anderes Profil, Einstellungen und Playlists nur mit der PIN der
Kindersicherung. Personen werden mitgesichert (Datenschutzerklärung ergänzt), beim Löschen verschwinden ihre Daten.

**Neu:**
- **Schlaf-Timer** (15 Min. bis 2 Std.) im Player und unter Einstellungen → Wiedergabe – beendet auch den Android-TV-Player.
- **Senderliste im Player:** Pfeil links (oder Knopf „Senderliste“) blendet die Sender mit laufender Sendung ein.
- **„Später ansehen“:** eigene Merkliste für Filme und Serien (Knopf auf der Detailseite, Liste links bei Filme/Serien);
  fertig geschaute Filme verschwinden von selbst.
- **Verbindungstest** (Einstellungen → Darstellung & Gerät): Antwortzeit des Anbieters und Geschwindigkeit mit Einschätzung
  SD/HD/Full HD/4K. Das letzte Ergebnis steht in „Problem melden“.
- **Bildschirmschoner** (Aus/5/10/15/30 Min., voreingestellt 10): Uhr und wechselnde Poster, die Uhr wandert (OLED).
  Die erste Taste beendet ihn nur.
- Sprachauswahl: Überschrift nur noch in der eingestellten Sprache („Sprache“ statt „Sprache / Language / Dil“).
- Filme/Serien: „Sortieren“ steht in der Zeile „Weiterschauen“ – keine leere Zeile mehr über den Covern.
- Serien: Knopf „Trailer“ steht jetzt direkt hinter „Weiter“ (vor „Merken“).
- **„Trailer suchen“:** Liefert der Anbieter keinen Trailer, öffnet der Knopf die YouTube-Suche „Titel Jahr Trailer“
  (Android: YouTube-App, PC: Browser; Anbieter-Zusätze wie „DE -“ oder „4K“ fallen weg). Auf Samsung/LG nicht verfügbar.
- „Alle …“ zählt nur noch sichtbare Kategorien (ausgeblendete und im Kinderprofil gesperrte nicht mehr).

**Live TV:**
- **Lila statt Rot** wie auf dem Startbildschirm, Vorschau und Programm im Glas-Look (die LIVE-Abzeichen bleiben rot).
- **Laufende Sendung bei jedem Sender** mit kleinem Fortschrittsbalken. Bei Xtream wird sie nur für die Sender geholt, die gerade
  zu sehen sind (höchstens 3 Anfragen gleichzeitig).
- **Sendernummer eintippen:** Ziffern auf der Fernbedienung (oder Tastatur) – der passende Sender erscheint sofort oben rechts,
  nach kurzer Pause oder mit OK wird umgeschaltet. Auch im Android-TV-Player.
- **Letzter Sender:** Knopf im Player, Taste „Vorheriger Sender“ (Samsung, Android TV) oder L auf der Tastatur.
- **TV-Programm:** neues Raster (Sender untereinander, Uhrzeit nebeneinander, 12 Stunden, lila Linie = jetzt) für die gerade
  gewählte Liste – oben in der Kategorienliste. OK auf laufender Sendung schaut den Sender, auf kommender Sendung „Erinnern“.
- **Erinnerungen:** auch rechts bei den kommenden Sendungen (Glocke). Eine Minute vor Beginn kommt ein Hinweis mit „Umschalten“.

**Neuer Startbildschirm** (nach Vorlage): oben Logo, Status (Internet, Player, „Playlist aktiv“) und Knöpfe für Suche,
Aktualisieren, Einstellungen, Hilfe und Sprache. Live TV (lila), Filme (orange) und Serien (blau) als große Glas-Kacheln mit
Leuchtwelle, rechts **Radio** (neu) und Favoriten. Unten „Zuletzt angesehen“ als breite Bildkarten mit Restzeit bzw. Staffel/Folge
und Fortschritt, dazu „Alle anzeigen“ – ist nichts angefangen, fehlt der Bereich und die Kacheln werden etwas größer und stehen mittig. Laufzeit der Playlist steht unten in der Fußleiste.
**Neu: Radio** – sammelt alle Sender aus Radio-Kategorien (Radio, Radyo …) in einer eigenen Liste unter Live TV.
Folgen bekommen das Hintergrundbild ihrer Serie (für die breiten Karten).

**Status immer sichtbar:** Internet, Player und Playlist stehen nach dem Einrichten klein unten in der Fußleiste neben
MAC und KEY (grün = in Ordnung, rot = kein Internet) – vorher nur auf der Willkommensseite.

**Sprachauswahl mit Flaggen:** Der Knopf oben rechts zeigt Flagge und gewählte Sprache. Die Liste klappt direkt darunter auf,
Englisch und Deutsch stehen ganz oben, danach die übrigen Sprachen. Gleiche Reihenfolge in den Einstellungen.

**Behoben:** Quadratische Senderlogos wurden in der Senderliste und bei den Favoriten unten abgeschnitten.

**Android-TV-Player:** Media3 (ExoPlayer) von 1.4.1 auf 1.9.4 – gut ein Jahr Fehlerbehebungen, u. a. für HLS-Livestreams.

## 1.11.1 – 2026-11-09 · Neue Willkommensseite

**App – Willkommensseite (noch keine Playlist) neu:** dunkles Premium-Design (#0B0B0F, Karten #17171E, Akzent #9B83D5) ·
Einrichtungshilfe in 3 Schritten (QR-Code scannen → Playlist eintragen → Loslegen) · großer QR-Code · MAC und KEY gut
lesbar mit Kopier-Knopf (nie abgekürzt, Werte immer vom Gerät) · Statusanzeige mit echten Werten (Internet / Online-Dienst,
Player, Playlist; prüft alle 3 Sekunden) · Hilfe-Knopf mit kurzen Antworten · weniger Text · Handy: Seite startet oben.

**App – Startseite:** Kacheln leuchten nicht mehr, Pfeil und Kreis entfernt. **PC:** vorsichtigere Videoqualität beim Start
(weniger Hänger bei schwacher Verbindung).

## 1.11.0 – 2026-11-09 · Telvo: neuer Name, neue Webseite, mehr Sicherheit

**App – behobene Fehler:** endloses Hängen beim Aktualisieren, wenn der Server mitten in der Übertragung stehen blieb ·
Kindersicherung über Favoriten/Zuletzt gesehen/Weiterschauen umgehbar · gelöschte Playlists kamen zurück ·
doppelte Playlists bei langsamer Verbindung · abgelaufener Xtream-Zugang erschien als leere Playlist ·
Zahlen bei falscher Playlist gespeichert · Umlaute in Latin-1-Playlists · zwei Videoplayer gleichzeitig ·
Links unter Windows/Mac doppelt geöffnet · möglicher Absturz des TV-Players bei langen Senderlisten ·
Favoriten rutschten auf Nachbarsender, wenn der Anbieter die M3U-Liste umsortierte (stabile Kennungen, automatische Umstellung).

**App – Datenschutz & Sicherheit:** Zugangsdaten gehen nur noch mit Zustimmung online („Auch auf der Webseite verwalten“,
„Webseite: an/aus“) · eigener App-Schlüssel (Token) für den Online-Abgleich · „Neuen KEY erzeugen“ · Bibliotheken fest
eingebaut mit fester Version und Prüfsumme. Datenbank: `server/sicherheit-2026-11.sql` (am 09.11.2026 eingespielt).

**Tests:** 43 App-Tests, 54 Webseiten-Tests, Datenbank-Tests gegen PostgreSQL.

### Umbenennung in „Telvo“

**Neuer Name: Telvo Player** (vorher „Lumio Player“ – den Namen nutzen bereits andere Apps, u. a. ein
Android-Videoplayer und eine Schul-Software). Geändert ist nur der **sichtbare** Name und das Logo:
- Neues Logo „T mit Play-Zeichen und Lichtpunkt“ (Webseite, App, Favicon, App-Symbole über `scripts/make-icons.py`)
- App-Name in App, Android/Fire TV (Capacitor), Samsung, LG, Windows/Mac (`productName` → Mac-App heißt jetzt
  „Telvo Player.app“), Release-Titel auf GitHub
- **Bewusst unverändert** (damit bestehende Installationen, Updates, QR-Codes und der Downloader-Code 5619512
  weiter funktionieren): Repository und Webadresse `splix66.github.io/lumio-player`, Dateinamen `lumio-player.apk` /
  `lumio-player-setup.exe` / `lumio-player-mac.dmg`, App-Kennung `de.lumio.player`, Datenbankfunktionen `lumio_*`,
  gespeicherte Einstellungen `lumio.*`, Test-Schnittstelle `window.LumioDebug`

Webseite (`docs/`): neues Design, 14 Sprachen mit Sprachauswahl wie in der App, Sicherheitsregel (CSP),
automatischer Webseiten-Test – Details in `WEBSEITE-BESTANDSAUFNAHME.md`.

## 1.10.0 – 2026-11-09 · Automatische Tests

Neue Dateien: `tests/run.html`, `tests/runner.js`, `tests/*.test.js`, `tests/fixtures/*`,
`.github/workflows/tests.yml`. Die App selbst ist unverändert bis auf zusätzliche Einträge in der
Test-Schnittstelle `window.LumioDebug`. Die Tests werden nicht mit in die Apps gepackt (nur `www/` wird ausgeliefert).

### 30 Tests in 4 Bereichen
- **M3U & Zugang (10):** Sendernamen mit Kommas, Ersatzname/-gruppe, `#EXTGRP`, Windows-Zeilenenden,
  EPG-Adressen in der Kopfzeile, Xtream-Links (auch mit kodiertem Passwort und Unterordner), Server-Adressen,
  Einteilung in Live/Filme/Serien inkl. Staffeln und Folgen, verständliche Meldung bei kaputter Playlist.
- **Programmführer (10):** Zeitzonen, Sonderzeichen/CDATA, Namensvergleich, zerteilte Dateien,
  echte Downloads über einen Webserver: ungepackt, gzip, ISO-8859-1, Zwischenspeicher (kein zweiter
  Download), falsche Adresse (Meldung, kein Dauer-Nachladen), Playlist ohne EPG.
- **Sicherheit & Daten (6):** PIN-Sperre (Stufen, Höchstwert, Ablauf, Zurücksetzen), Löschen aller
  9 Datenarten und des gespeicherten Programmführers, Testmodus sendet nichts an den Online-Dienst,
  kaputte Speicher-Einträge.
- **Sprachen (4):** alle Sprachdateien laden, keine leeren Texte, **Platzhalter `{0}`, `{1}` stimmen in
  jeder Übersetzung**, Übersicht über fehlende und nicht mehr genutzte Übersetzungen.

### Dabei gefunden und behoben
- „NEU“ (Abzeichen auf den Startkacheln) und „Neue Serien oder Folgen“ waren in **keiner** Sprache übersetzt
  und erschienen immer auf Deutsch – jetzt in allen 13 Sprachen.

### Hinweise aus den Tests (keine Fehler)
- 50 Übersetzungen werden in der App nicht mehr verwendet (Überbleibsel früherer Versionen, unschädlich).
  Darunter „Demo ansehen“ und „Karte „Demo ansehen“ bei den Playlists.“ – es gab also früher einen
  Demo-Zugang, der entfernt wurde. Falls das **bewusst** war (z. B. wegen einer App-Store-Prüfung),
  sollte der neue Knopf „Demo ausprobieren“ wieder entfernt werden.

### Geprüft
- Im Browser und dreimal hintereinander im unsichtbaren Chrome (genau wie auf GitHub): jeweils alle 30 bestanden.
- Auf GitHub (Workflow „Tests“, Pull Request #1): alle 30 bestanden.

## 1.10.0 – 2026-11-09 · Programmführer (EPG) für M3U-Playlists

Bisher gab es Programmdaten nur für Xtream-Zugänge – M3U-Nutzer sahen nie, was gerade läuft.

### Neu
- **XMLTV-Programmführer für M3U:** Die Adresse wird aus der Playlist-Kopfzeile gelesen
  (`url-tvg`, `x-tvg-url`, `tvg-url`, auch mehrere mit Komma) oder selbst eingetragen.
  Bis zu 3 Quellen werden zusammengeführt (doppelte Sendungen entfallen).
- **Zuordnung der Sender** über `tvg-id` (Groß-/Kleinschreibung egal), sonst über den Namen –
  Vorsilben und Qualitätsangaben werden dabei ignoriert („DE: ZDF HD“ ≈ „ZDF“, „|DE| Das Erste FHD“ ≈ „Das Erste“).
- **Überall sichtbar, wo es auch bei Xtream erscheint:** Seitenpanel in Live TV (Jetzt + Fortschritt +
  nächste Sendungen), „Jetzt / Danach“ im Player. Zusätzlich zeigt die **Senderliste bei M3U für alle
  Sender „läuft gerade“**, sobald der Programmführer geladen ist.
- **Eingabe der EPG-Adresse:** optionales Feld beim Anlegen einer M3U-Playlist; auf der Profilseite
  neuer Bereich „Programmführer (EPG)“ mit Quelle, Stand (Anzahl Sender, Ladezeit), Fehlermeldung,
  „EPG-Adresse ändern“, „Adresse aus der Playlist verwenden“ und „Jetzt neu laden“.
  Die eigene Adresse bleibt beim Abgleich mit dem Kundenportal erhalten.
- Titel und Beschreibung bevorzugt in der App-Sprache, wenn die EPG-Datei mehrere Sprachen enthält.

### Leistung & Speicher (wichtig für TV-Boxen)
- EPG-Dateien (oft 50–200 MB) werden **Stück für Stück gelesen** statt komplett in den Speicher.
  Behalten wird nur, was gebraucht wird: Sender der Playlist, 3 Stunden zurück bis 36 Stunden voraus.
- **gzip-Dateien (.xml.gz)** werden automatisch erkannt und entpackt (an den ersten Bytes, nicht am Namen).
- Zeichensatz aus der XML-Kopfzeile (z. B. ISO-8859-1) wird beachtet.
- Geladen wird erst, wenn der Programmführer gebraucht wird (Live TV, Player) – nicht beim App-Start.
- **Zwischenspeicher im Gerät (IndexedDB), 12 Stunden gültig:** Nach einem Neustart ist das Programm
  sofort da, ohne erneuten Download. „Playlist aktualisieren“ und „Jetzt neu laden“ holen ihn frisch.
- Nach einem Fehler wird 10 Minuten lang nicht erneut geladen – sonst würde die große Datei bei jedem
  Senderwechsel neu angefragt.

### Datenschutz
- Gespeicherter Programmführer wird beim Löschen einer Playlist und bei „Alles zurücksetzen“ mit entfernt.

### Getestet (Browser, eigene Test-Playlist und Test-EPG, keine Kundendaten)
- 19 Einzeltests: Zeitzonen (+0100, -0500, +01:00, ohne Zone), Sonderzeichen/CDATA, Namenszuordnung,
  Kopfzeile mit mehreren Adressen, Zeitfenster, fehlende Endzeit, Datei mitten in Einträgen zerteilt
- Gesamtablauf: Playlist mit gepacktem EPG anlegen → Live TV → Seitenpanel, Senderliste, Player
- Zwischenspeicher: nach Neustart kein erneuter Download
- Profilseite: eigene Adresse (.xml), falsche Adresse (Fehlermeldung, keine Wiederholungs-Downloads),
  zurück zur Playlist-Adresse
- Alle 25 neuen Texte in 13 Sprachen, Platzhalter geprüft; keine Konsolenfehler

**Nicht getestet:** echte große EPG-Dateien von Anbietern sowie das Verhalten in der **Android-App**:
Dort laufen Anfragen über das native HTTP-Modul von Capacitor (`CapacitorHttp`). Ob es große bzw.
gepackte (.gz) Dateien unverändert durchreicht, ist ungeklärt. Falls auf Android kein Programm erscheint:
eine ungepackte `.xml`-Adresse eintragen und mir Bescheid geben.

## 1.10.0 – 2026-11-09 · Neuer Web-Verwaltungsbereich

Neue Dateien: `docs/admin.html`, `docs/admin.css`, `docs/admin.js`, `server/admin.sql`.
Bestehende Tabellen, Funktionen, App und Kundenportal bleiben unverändert (nur Ergänzungen).
Einrichtung: siehe README → „Verwaltungsbereich einrichten“.

### Funktionen
- **Anmeldung** mit Supabase-Konto; Zugriff nur für Konten in der Tabelle `admins`.
  Sitzung gilt nur im Browser-Tab, automatische Abmeldung nach 30 Minuten ohne Aktivität,
  Token werden automatisch erneuert.
- **Übersicht:** Geräte gesamt / neu in 7 Tagen, aktiv heute / 7 Tage, Playlists (Xtream/M3U),
  offene Support-Anfragen, gesperrte Geräte; Diagramm „Neue Geräte pro Tag“ (14 Tage) mit
  Tooltip und Tabellenansicht; die neuesten offenen Anfragen.
- **Support-Postfach:** Filter Offen/Erledigt/Alle, Suche (MAC, Text, Kontakt), interne Notiz,
  „Als erledigt markieren“ / „Wieder öffnen“ (mit Zeitpunkt und bearbeitendem Admin),
  Antwort per E-Mail-Link, Sprung zum Gerät.
- **Geräte:** Liste mit Suche (MAC, auch ohne Doppelpunkte), Filter Aktiv / Inaktiv /
  Fehlversuche, Status-Kennzeichen, seitenweises Laden. Detailansicht mit Playlists,
  Support-Verlauf, „Sperre aufheben“ und „Gerät löschen“ (Bestätigung per Doppelklick).
- **Protokoll:** Jede ändernde Admin-Aktion wird mit Admin, Zeitpunkt und Ziel gespeichert.

### Sicherheit & Datenschutz
- Datenbankfunktionen prüfen bei jedem Aufruf die Admin-Berechtigung (`security definer`,
  nur für angemeldete Benutzer freigegeben). Tabellen bleiben per RLS gesperrt.
- **Keine Kunden-Zugangsdaten im Verwaltungsbereich:** Benutzername, Passwort und vollständige
  M3U-Links werden vom Server gar nicht ausgeliefert – nur Name, Typ und Server-Host
  (auch `benutzer:passwort@` in Adressen wird entfernt).
- Kundentexte werden nur als Text dargestellt (kein HTML) – Support-Nachrichten können keinen
  Code einschleusen. Strenge Content-Security-Policy (Skripte nur aus eigener Datei,
  Verbindungen nur zu Supabase), Schutz vor Einbetten in fremde Seiten, `noindex`.

### Getestet (Demo-Modus `admin.html?demo` auf localhost, erfundene Daten)
- Anmeldung, Wiederherstellen der Sitzung nach Neuladen, Abmelden, automatische Abmeldung nach
  30 Minuten (Daten werden aus der Seite entfernt)
- Kennzahlen, Diagramm inkl. Tooltip, Liste offener Anfragen
- Support: Notiz, erledigt/wieder öffnen inkl. Zähler, Filter, Suche, E-Mail-Link
- Geräte: Seitenweises Laden, Filter, Suche, Detailansicht, Sperre aufheben, Löschen
- Protokoll, Navigation per Adresse (#support, #geraete …) und Zurück-Taste
- Desktop und Handy (375 px): keine waagerechte Scrollleiste, Tabellen werden zu Karten
- Keine Konsolenfehler, keine CSP-Verstöße

**Nicht getestet:** `server/admin.sql` gegen die echte Datenbank und die echte Supabase-Anmeldung –
beides habe ich bewusst nicht an der Produktionsdatenbank ausgeführt. Bitte nach dem Einrichten
einmal anmelden und die Bereiche durchklicken; Fehlermeldungen werden in der Oberfläche angezeigt.

## 1.10.0 – 2026-11-09 · Überarbeitung Sicherheit, Stabilität, Bedienung

Alle Abschnitte mit „1.10.0“ zusammen sind Version 1.10.0 (vorher 1.9.1). Der Demo-Knopf bleibt auf Wunsch
des Nutzers (am 09.11. bestätigt).

Sicherung des Stands vor der Überarbeitung: `../lumio-backup-2026-11-09-vor-Ueberarbeitung.zip`

### Sicherheit
- **Kindersicherung umgehbar (behoben):** Ohne Admin-PIN konnte jeder durch 7× Tippen auf die
  Versionsnummer eine neue Admin-PIN festlegen und über „Alles zurücksetzen“ die Kindersicherung
  löschen. Ist die Kindersicherung aktiv, wird jetzt vorher deren PIN verlangt. (`www/js/app.js`, `Admin.unlock`)
- **PIN-Sperre gegen Durchprobieren (neu):** Kindersicherungs- und Admin-PIN sperren ab dem
  5. Fehlversuch für 30 s, danach jeweils doppelt so lange (max. 30 min). Der Zähler übersteht
  Neustarts; während der Sperre wird auch die richtige PIN abgelehnt. (`PinGuard`)
- **Desktop-App (Electron):** Externe Links werden nur noch mit `http/https` geöffnet
  (vorher jedes Schema, z. B. `file:` oder `ms-…:` → konnte Programme starten). Das App-Fenster
  kann nicht mehr auf fremde Seiten wegnavigieren, Renderer läuft in der Sandbox,
  Kamera/Mikrofon/Standort-Anfragen werden abgelehnt. (`desktop/main.js`)
- **Android-Plugin:** `NativePlayer.openExternal` akzeptiert nur noch Web-/Streaming-Schemata
  (http, https, rtmp, rtsp, rtp, udp, mms) – keine `intent:`, `file:` oder `content:` Links.
  (`platforms/android/java/NativePlayerPlugin.java`)
- **Test-Webserver:** Path-Traversal in Nachbarordner (z. B. `www-alt`) geschlossen, kaputte
  URL-Kodierung lässt den Server nicht mehr abstürzen, Sicherheits-Header ergänzt. (`scripts/serve.js`)

### Fehlerbehebungen
- **Playlist-Abgleich hing dauerhaft:** Eine nie beantwortete Anfrage an den Online-Dienst ließ
  den Abgleich für immer auf „beschäftigt“ stehen – neue Playlists vom Handy kamen bis zum
  Neustart nicht mehr an. Jetzt mit 15-s-Zeitlimit (`CONFIG.cloudTimeout`). Gleiches Zeitlimit
  im Kundenportal (`docs/index.html`), dort blieb sonst der Knopf auf „Verbinde …“ stehen.
- **Speicherleck beim Playlist-Wechsel:** Wurde die Oberfläche ersetzt (Playlist wechseln,
  Playlist übers Portal gelöscht), liefen die Timer des Startbildschirms weiter und luden im
  Hintergrund Listen der alten Playlist. Die Ansicht wird jetzt beim Verlassen aufgeräumt.
- **Datenreste beim Löschen einer Playlist (Datenschutz):** Es wurden nur 5 von 9 gespeicherten
  Datenarten entfernt (beim Löschen über das Portal sogar nur 3). Jetzt werden Favoriten,
  Weiterschauen, Verlauf, Gesehen, Zuletzt, Statistik, Neu-Markierung, Kategorie-Einstellungen
  und Ablauf-Erinnerungen vollständig gelöscht (`Profiles.dropData`).

### Bedienung & Funktionen
- **„Demo ausprobieren“** auf dem Willkommensbildschirm: Der vorhandene Demo-Modus (freie
  Test-Videos) war nirgends erreichbar. Nützlich für neue Nutzer und für die App-Store-Prüfung
  (Apple/Google verlangen eine testbare App ohne eigenen Zugang). Die Demo bleibt lokal.
- **Passwort anzeigen/verbergen** (Auge-Knopf) im Formular „Playlist hinzufügen“.
- **Enter im letzten Feld** (Passwort bzw. M3U-Link) speichert direkt.
- Alle neuen Texte in allen 14 Sprachen übersetzt.

### Leistung
- Schnellsuche: Der normalisierte Name wird pro Eintrag einmal berechnet und gemerkt statt bei
  jedem Tastendruck für jeden Eintrag neu – spürbar bei Playlists mit zehntausenden Einträgen
  auf schwachen TV-Boxen.

### Entwicklung
- `?nocloud` an der Adresse (z. B. `http://localhost:8080/?nocloud`) startet die App ohne
  Online-Dienst – es wird dann kein Testgerät in der Produktionsdatenbank angelegt.

### Getestet (Browser, Demo-Modus, ohne Online-Dienst)
- Willkommensbildschirm inkl. Demo-Knopf (Desktop- und Handy-Breite), Demo-Start
- Passwort-Auge, keine Anfragen an Supabase mit `?nocloud`
- PIN-Sperre: 4 Fehlversuche → Hinweis, 5. → 30 s Sperre, richtige PIN in der Sperre abgelehnt,
  nach Ablauf angenommen und Zähler gelöscht
- Admin-Zugang bei aktiver Kindersicherung verlangt zuerst die Kindersicherungs-PIN
- Timer des Startbildschirms wird beim Ersetzen der Oberfläche beendet
- Löschen einer Playlist entfernt alle 9 Datenarten
- Alle 13 Übersetzungsdateien laden fehlerfrei, Platzhalter `{0}` vorhanden
- Kundenportal lädt fehlerfrei

**Nicht getestet** (auf dem Entwicklungs-PC fehlen Node.js, Android Studio, Electron):
Android-Build (`NativePlayerPlugin.java`), Desktop-Build (`desktop/main.js`), `scripts/serve.js`,
das Zeitlimit gegen einen echt hängenden Server.
