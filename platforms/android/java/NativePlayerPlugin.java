package de.lumio.player;

import android.content.Intent;
import android.net.Uri;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * TV-Player für die Telvo-App: startet den eigenen Android-Videoplayer (ExoPlayer)
 * und meldet beim Schließen Position und Länge zurück (für „Weiterschauen“).
 */
@CapacitorPlugin(name = "NativePlayer")
public class NativePlayerPlugin extends Plugin {

    private static final String CRASH_PREFS = "telvo_crash";

    /**
     * Absturz merken: Stürzt der Android-Teil ab (TV-Player, Plugins), wird Art, Meldung und Stelle kurz gespeichert.
     * Beim nächsten Start holt die App das mit takeCrash() ab und schreibt es ins Fehlerprotokoll
     * (Links und Zugangsdaten entfernt die App dort). Danach läuft der normale Absturz von Android weiter.
     */
    @Override
    public void load() {
        markTv();
        Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        if (prev instanceof CrashSaver) return;
        Thread.setDefaultUncaughtExceptionHandler(new CrashSaver(getContext().getApplicationContext(), prev));
    }

    /**
     * Fernseher erkennen und der App mitteilen: Viele Android-TV-Boxen (z. B. R69Q, Rockchip) melden weder „Android TV“
     * im User-Agent noch „kein Touchscreen“ – die App hielt sie für ein Handy (Handy-Layout, Touch-Bedienung).
     * Android selbst weiß es (TV-Modus bzw. Leanback): dann „TelvoTV“ an den User-Agent hängen. load() läuft vor dem
     * Laden der Seite, navigator.userAgent enthält den Zusatz also schon beim Start.
     */
    private void markTv() {
        try {
            android.content.Context c = getContext();
            android.content.pm.PackageManager pm = c.getPackageManager();
            android.app.UiModeManager um = (android.app.UiModeManager) c.getSystemService(android.content.Context.UI_MODE_SERVICE);
            boolean tv = (um != null && um.getCurrentModeType() == android.content.res.Configuration.UI_MODE_TYPE_TELEVISION)
                    || pm.hasSystemFeature(android.content.pm.PackageManager.FEATURE_LEANBACK)
                    || pm.hasSystemFeature("android.software.leanback_only");
            if (!tv || getBridge() == null || getBridge().getWebView() == null) return;
            android.webkit.WebSettings s = getBridge().getWebView().getSettings();
            String ua = s.getUserAgentString();
            if (ua != null && !ua.contains("TelvoTV")) s.setUserAgentString(ua + " TelvoTV");
        } catch (Throwable ignored) {
            // Erkennung ist Zusatz – die App startet in jedem Fall
        }
    }

    static class CrashSaver implements Thread.UncaughtExceptionHandler {
        private final android.content.Context ctx;
        private final Thread.UncaughtExceptionHandler prev;

        CrashSaver(android.content.Context ctx, Thread.UncaughtExceptionHandler prev) {
            this.ctx = ctx;
            this.prev = prev;
        }

        @Override
        public void uncaughtException(Thread t, Throwable e) {
            try {
                Throwable root = e;
                while (root.getCause() != null && root.getCause() != root) root = root.getCause();
                StringBuilder sb = new StringBuilder();
                sb.append(root.getClass().getSimpleName());
                if (root.getMessage() != null) sb.append(": ").append(root.getMessage());
                // die ersten Stellen im eigenen Code (sonst die oberste) – reicht, um den Fehler zu finden
                StackTraceElement[] st = root.getStackTrace();
                int shown = 0;
                for (StackTraceElement el : st) {
                    if (shown >= 2) break;
                    if (el.getClassName().startsWith("de.lumio")) {
                        sb.append(" @").append(el.getClassName().replace("de.lumio.player.", "")).append('.').append(el.getMethodName()).append(':').append(el.getLineNumber());
                        shown++;
                    }
                }
                if (shown == 0 && st.length > 0) sb.append(" @").append(st[0].getClassName()).append('.').append(st[0].getMethodName());
                String s = sb.length() > 400 ? sb.substring(0, 400) : sb.toString();
                ctx.getSharedPreferences(CRASH_PREFS, android.content.Context.MODE_PRIVATE).edit().putString("last", s).commit();
            } catch (Throwable ignored) {
            }
            if (prev != null) prev.uncaughtException(t, e);
            else {
                android.os.Process.killProcess(android.os.Process.myPid());
                System.exit(10);
            }
        }
    }

    /** Gemerkten Absturz einmal abholen (und löschen). */
    @PluginMethod
    public void takeCrash(PluginCall call) {
        JSObject r = new JSObject();
        try {
            android.content.SharedPreferences p = getContext().getSharedPreferences(CRASH_PREFS, android.content.Context.MODE_PRIVATE);
            String s = p.getString("last", null);
            if (s != null) {
                r.put("crash", s);
                p.edit().remove("last").apply();
            }
            String ex = takeExitReason(p);
            if (ex != null) r.put("exit", ex);
        } catch (Exception ignored) {
        }
        call.resolve(r);
    }

    /**
     * Hat Android die App beim letzten Mal selbst beendet, während sie zu sehen war (Speichermangel, Absturz im
     * Browser-Teil, App reagierte nicht)? Das fängt CrashSaver nicht ab, weil dabei keine Java-Ausnahme entsteht –
     * für Nutzer sieht es aus wie „App hat sich plötzlich geschlossen“. Android merkt sich den Grund (ab Android 11).
     * Jeder Eintrag wird nur einmal gemeldet; Beenden im Hintergrund (normale Speicherbereinigung) zählt nicht.
     */
    private String takeExitReason(android.content.SharedPreferences p) {
        if (android.os.Build.VERSION.SDK_INT < 30) return null;
        try {
            android.app.ActivityManager am = (android.app.ActivityManager) getContext().getSystemService(android.content.Context.ACTIVITY_SERVICE);
            if (am == null) return null;
            java.util.List<android.app.ApplicationExitInfo> list = am.getHistoricalProcessExitReasons(getContext().getPackageName(), 0, 16);
            long seen = p.getLong("exitSeen", 0L), newest = seen;
            String found = null;
            for (android.app.ApplicationExitInfo e : list) {   // neueste zuerst
                long ts = e.getTimestamp();
                if (ts > newest) newest = ts;
                if (ts <= seen || found != null) continue;
                int why = e.getReason();
                boolean shown = e.getImportance() <= android.app.ActivityManager.RunningAppProcessInfo.IMPORTANCE_VISIBLE;
                String what = null;
                if (why == android.app.ApplicationExitInfo.REASON_CRASH_NATIVE) what = "Absturz (nativ)";
                else if (why == android.app.ApplicationExitInfo.REASON_ANR) what = "App reagierte nicht (ANR)";
                else if (why == android.app.ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE) what = "zu hoher Verbrauch";
                else if (why == android.app.ApplicationExitInfo.REASON_LOW_MEMORY && shown) what = "Speichermangel im Vordergrund";
                else if (why == android.app.ApplicationExitInfo.REASON_SIGNALED && shown) what = "vom System beendet (Signal " + e.getStatus() + ")";
                if (what != null) {
                    String proc = e.getProcessName();
                    found = what + " · " + (e.getPss() / 1024) + " MB" + (proc != null && proc.indexOf(':') >= 0 ? " · " + proc.substring(proc.indexOf(':')) : "");
                }
            }
            if (newest > seen) p.edit().putLong("exitSeen", newest).apply();
            return found;
        } catch (Throwable t) {
            return null;
        }
    }

    /**
     * Fortschritt abholen, den der TV-Player zuletzt gesichert hat (alle 15 Sekunden und beim Schließen) – und löschen.
     * Gebraucht, wenn das Ergebnis des Players die App nicht erreicht hat: App hart beendet, Strom weg, Absturz.
     * Solange der TV-Player offen ist, kommt nur „open“ zurück (die Stelle ändert sich ja noch).
     */
    @PluginMethod
    public void takeProgress(PluginCall call) {
        JSObject r = new JSObject();
        try {
            if (PlayerActivity.isOpen()) {
                r.put("open", true);
            } else {
                android.content.SharedPreferences p = getContext().getSharedPreferences(PlayerActivity.PROG_PREFS, android.content.Context.MODE_PRIVATE);
                String s = p.getString("last", null);
                if (s != null) {
                    r = new JSObject(s);
                    p.edit().remove("last").apply();
                }
            }
        } catch (Exception ignored) {
        }
        call.resolve(r);
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", true);
        call.resolve(r);
    }

    @PluginMethod
    public void play(PluginCall call) {
        JSArray items = call.getArray("items");
        if (items == null || items.length() == 0) {
            call.reject("Keine Einträge");
            return;
        }
        Integer index = call.getInt("index", 0);
        long startMs = call.getData().optLong("startMs", 0L); // nicht getLong(): liefert bei Integer-Werten immer 0
        Boolean live = call.getBoolean("live", false);
        Intent intent = new Intent(getContext(), PlayerActivity.class);
        intent.putExtra("items", items.toString());
        intent.putExtra("index", index == null ? 0 : index.intValue());
        intent.putExtra("startMs", Math.max(0L, startMs));
        intent.putExtra("live", live != null && live.booleanValue());
        intent.putExtra("txtReconnect", call.getString("txtReconnect", "Verbindung wird wiederhergestellt …"));
        intent.putExtra("txtFailed", call.getString("txtFailed", "Wiedergabe nicht möglich."));
        intent.putExtra("txtNoChannel", call.getString("txtNoChannel", "Sender {0} nicht gefunden"));
        intent.putExtra("txtNext", call.getString("txtNext", "Danach"));
        intent.putExtra("txtNoAudio", call.getString("txtNoAudio", ""));
        // Kennung dieser Wiedergabe: Damit ordnet die App einen später abgeholten Fortschritt (takeProgress) richtig zu
        intent.putExtra("progId", call.getString("progId", ""));
        intent.putExtra("epgShift", call.getData().optLong("epgShift", 0L));
        // Einstellungsmenü des TV-Players: Texte und Sprache der App (nicht die Systemsprache des Geräts)
        org.json.JSONObject mt = call.getData().optJSONObject("menuTexts");
        if (mt != null) intent.putExtra("menuTexts", mt.toString());
        intent.putExtra("lang", call.getString("lang", ""));
        // Schlaf-Timer: Uhrzeit (ms seit 1970), zu der sich der Player schließt – 0 = aus
        long sleepAt = call.getData().optLong("sleepAt", 0L);
        intent.putExtra("sleepAt", sleepAt);
        // Serien: nächste Folge automatisch (aus = am Ende der Folge anhalten)
        Boolean autoNext = call.getBoolean("autoNext", true);
        intent.putExtra("autoNext", autoNext == null || autoNext.booleanValue());
        // Untertitel: Größe (Faktor), Schriftfarbe und Hintergrund aus den App-Einstellungen
        Float subScale = call.getFloat("subScale", 1f);
        intent.putExtra("subScale", subScale == null ? 1f : subScale.floatValue());
        intent.putExtra("subColor", call.getString("subColor", "#FFFFFFFF"));
        intent.putExtra("subBg", call.getString("subBg", "#00000000"));
        // Klang: off | balance (Lautstärke angleichen) | voice (klare Sprache) | night (Nachtmodus)
        intent.putExtra("sound", call.getString("sound", "off"));
        startBeat(call.getData().optJSONObject("ping"));
        startActivityForResult(call, intent, "onPlayerResult");
    }

    /**
     * „Online“-Zeichen während der Wiedergabe: Solange der TV-Player vorne ist, ist die Seite verdeckt und ihre
     * Zeitgeber stehen nach etwa einer Minute still (Gerätetest Fire TV Stick, 16.11.2026: 5 von 36 Takten).
     * Dann schickt der Android-Teil das Lebenszeichen selbst – dieselbe Anfrage, die die App sonst schickt
     * (nur Abruf, ändert nichts). Die Anfrage liegt nur im Arbeitsspeicher und endet mit dem TV-Player.
     */
    private java.util.concurrent.ScheduledExecutorService beat;

    private synchronized void startBeat(org.json.JSONObject p) {
        stopBeat();
        if (p == null) return;
        final String url = p.optString("url", ""), key = p.optString("key", ""), body = p.optString("body", "");
        if (!url.startsWith("https://") || body.isEmpty()) return;
        long every = Math.max(60000L, p.optLong("every", 120000L));
        beat = java.util.concurrent.Executors.newSingleThreadScheduledExecutor();
        // erstes Zeichen nach 1 Minute (bis dahin meldet sich noch die Seite selbst), dann im festen Abstand
        beat.scheduleWithFixedDelay(new Runnable() {
            @Override
            public void run() {
                sendBeat(url, key, body);
            }
        }, 60000L, every, java.util.concurrent.TimeUnit.MILLISECONDS);
    }

    private synchronized void stopBeat() {
        if (beat != null) {
            beat.shutdownNow();
            beat = null;
        }
    }

    private static void sendBeat(String url, String key, String body) {
        java.net.HttpURLConnection c = null;
        try {
            c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
            c.setRequestMethod("POST");
            c.setConnectTimeout(10000);
            c.setReadTimeout(10000);
            c.setDoOutput(true);
            c.setRequestProperty("apikey", key);
            c.setRequestProperty("Content-Type", "application/json");
            java.io.OutputStream o = c.getOutputStream();
            o.write(body.getBytes("UTF-8"));
            o.close();
            c.getResponseCode();
        } catch (Throwable ignored) {
            // kein Netz: beim nächsten Mal wieder versuchen
        } finally {
            if (c != null) c.disconnect();
        }
    }

    @Override
    protected void handleOnDestroy() {
        stopBeat();
        super.handleOnDestroy();
    }

    /**
     * Stream in einer anderen App öffnen (z. B. VLC oder MX Player) oder einen Link im Browser.
     * Mit "pkg" direkt in dieser App, sonst erscheint die Android-Auswahl.
     */
    @PluginMethod
    public void openExternal(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("url");
            return;
        }
        String type = call.getString("type", null);
        String pkg = call.getString("pkg", null);
        String title = call.getString("title", null);
        Uri u = Uri.parse(url);
        // Sicherheit: nur Web- und Streaming-Adressen öffnen – keine intent:, file: oder content: Links,
        // mit denen sich sonst beliebige App-Bildschirme oder Dateien ansteuern ließen.
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(java.util.Locale.ROOT);
        if (!(scheme.equals("http") || scheme.equals("https") || scheme.equals("rtmp") || scheme.equals("rtsp")
                || scheme.equals("rtp") || scheme.equals("udp") || scheme.equals("mms"))) {
            call.reject("scheme");
            return;
        }
        Intent i = new Intent(Intent.ACTION_VIEW);
        if (type != null && !type.isEmpty()) i.setDataAndType(u, type); else i.setData(u);
        if (title != null) {
            i.putExtra("title", title);
            i.putExtra(Intent.EXTRA_TITLE, title);
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            if (pkg != null && !pkg.isEmpty()) {
                i.setPackage(pkg);
                getContext().startActivity(i);
            } else if (type != null && !type.isEmpty()) {
                Intent chooser = Intent.createChooser(i, title != null ? title : "Telvo Player");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);
            } else {
                getContext().startActivity(i);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("not_installed");
        }
    }

    /**
     * Nichts im gesicherten Zustand ablegen: Capacitor würde sonst die komplette Senderliste des play()-Aufrufs
     * (bis zu einige 100 KB) zweimal in den Zustand der App schreiben, sobald der Player sie verdeckt.
     * Das sprengt bei großen Listen die Größengrenze von Android (TransactionTooLargeException) und beendet die App.
     */
    @Override
    protected android.os.Bundle saveInstanceState() {
        return null;
    }

    @ActivityCallback
    private void onPlayerResult(PluginCall call, ActivityResult result) {
        stopBeat();
        if (call == null) return;   // App wurde inzwischen neu aufgebaut: Der gesicherte Fortschritt bleibt liegen (takeProgress)
        try {
            getContext().getSharedPreferences(PlayerActivity.PROG_PREFS, android.content.Context.MODE_PRIVATE).edit().remove("last").apply();
        } catch (Exception ignored) {
        }
        JSObject r = new JSObject();
        Intent data = result.getData();
        if (data != null) {
            r.put("index", data.getIntExtra("index", 0));
            r.put("positionMs", data.getLongExtra("positionMs", 0L));
            r.put("durationMs", data.getLongExtra("durationMs", 0L));
            r.put("ended", data.getBooleanExtra("ended", false));
            r.put("sleep", data.getBooleanExtra("sleep", false));
            String err = data.getStringExtra("error");
            if (err != null) r.put("error", err);
            // Live: im TV-Player geschaute Sender (älteste zuerst) für „Zuletzt gesehen“ der App
            // und per Herz gemerkte bzw. entfernte Einträge
            for (String key : new String[] { "visited", "favAdd", "favDel" }) {
                int[] v = data.getIntArrayExtra(key);
                if (v == null) continue;
                JSArray a = new JSArray();
                for (int x : v) a.put(x);
                r.put(key, a);
            }
        }
        call.resolve(r);
    }
}
