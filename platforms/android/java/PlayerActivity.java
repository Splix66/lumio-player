package de.lumio.player;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.media.AudioManager;
import android.media.audiofx.DynamicsProcessing;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.extractor.ts.DefaultTsPayloadReaderFactory;
import androidx.media3.ui.CaptionStyleCompat;
import androidx.media3.ui.DefaultTimeBar;
import androidx.media3.ui.PlayerView;
import androidx.media3.ui.SubtitleView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Vollbild-Player auf Basis von ExoPlayer (wie bei bekannten IPTV-Apps).
 * - Live: Hoch/Runter (oder Programm +/-) schaltet um, Hänger werden automatisch neu verbunden.
 *   Ziffern 0–9 springen zur Sendernummer, „Vorheriger Sender“ zurück zum zuletzt geschauten Sender.
 * - Filme/Folgen: Links/Rechts spult, Folgen laufen automatisch weiter.
 * - Zurück schließt den Player und meldet die Position an die App.
 */
public class PlayerActivity extends Activity {

    private ExoPlayer player;
    private DynamicsProcessing sound;
    private PlayerView view;
    private View info;               // Sender-Banner (unten links)
    private ImageView bLogo;
    private TextView bLogoNum, bNum, bName, bClock, bNow, bStart, bEnd, bNext;
    private View bBarRow, bFill, bRest;
    private final List<String> names = new ArrayList<>();
    private final List<String> logos = new ArrayList<>();
    private final List<JSONArray> epgs = new ArrayList<>();
    private final List<String> epgUrls = new ArrayList<>();
    private final java.util.Set<Integer> epgLoading = new java.util.HashSet<>();
    private long epgShift;           // Programm-Verschiebung in Sekunden (Einstellung der Playlist)
    private final java.util.Map<String, Bitmap> logoCache = new java.util.HashMap<>();
    private final java.util.concurrent.ExecutorService io = java.util.concurrent.Executors.newSingleThreadExecutor();
    private TextView status;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final List<String> urls = new ArrayList<>();
    private final List<String> alts = new ArrayList<>();
    private final List<String> titles = new ArrayList<>();
    private final List<String> nums = new ArrayList<>();
    private boolean live;
    private boolean ended;
    private boolean closing;
    private int retries;
    private int hangs;               // Neuverbindungen wegen Hänger/Ende beim aktuellen Sender
    private int behindRetries;       // „hinter dem Live-Fenster“ nacheinander
    private boolean triedAlt;
    private long bufferingSince;
    private long readySince;         // seit wann der Stream ohne Unterbrechung läuft
    private long stuckPos = -1;      // Wiedergabeposition beim letzten Blick des Wächters
    private long stuckSince;         // seit wann sich die Position nicht mehr bewegt
    private long zapAt;              // Zeitpunkt des Umschaltens (für das Protokoll „bereit nach … ms“)
    private String lastError;
    private String txtReconnect = "Verbindung wird wiederhergestellt …";
    private String txtFailed = "Wiedergabe nicht möglich.";
    private String txtNoChannel = "Sender {0} nicht gefunden";
    private String txtNext = "Danach";
    private JSONObject menuTexts;    // Texte des Einstellungsmenüs in der App-Sprache
    private java.util.Locale appLocale = java.util.Locale.getDefault();
    private FrameLayout menuLayer;
    private TextView liveTag;        // LIVE-Schild statt Zeitleiste (nur Live, nur bei offener Bedienleiste)
    private android.widget.LinearLayout menuMain, menuSub;
    private int menuSubKind = -1;    // offene Auswahl: 0 Tonspur, 1 Untertitel, 2 Bildformat, 3 Geschwindigkeit
    private String digits = "";      // eingetippte Sendernummer
    private int lastIdx = -1;        // vorher geschauter Sender
    private boolean bySleep;         // vom Schlaf-Timer beendet
    private int earlyEnds;           // vorzeitiges Ende (Server trennt mitten im Film) beim aktuellen Eintrag
    private int earlyIdx = -1;       // … bei welchem Eintrag
    private int seenIdx = -1;        // zuletzt beobachtet (Wächter, alle 2 s): Eintrag, Stelle und Länge –
    private long seenPos, seenDur;   // nötig, weil der Player beim Sprung zur nächsten Folge nur die Länge als „alte Stelle“ nennt
    private boolean keyRepeat;       // aktuelle Taste wird gehalten (Wiederholung)
    private boolean zapHold;         // Hoch/Runter gehalten: nur blättern, geladen wird erst beim Loslassen
    private long osdHidAt;           // wann sich die Bedienung von selbst ausgeblendet hat (0 = per Zurück geschlossen)
    private boolean backHide;

    private final Runnable zapCommit = new Runnable() {
        @Override
        public void run() {
            commitZap();
        }
    };
    private String txtNoAudio = "Kein Ton: Dieses Gerät kann das Tonformat nicht abspielen ({0}).";
    private String audioWarn;        // Hinweis „kein Ton“ für den aktuellen Eintrag
    private boolean audioWarned;     // … schon gezeigt

    /* Fortschritt sichern (seit 1.15.20): Bisher meldete der TV-Player die Stelle nur beim sauberen Schließen an die App.
       Wurde die App hart beendet (Strom weg, Android räumt auf, Absturz), war „Weiterschauen“ für diesen Film verloren.
       Jetzt legt der Player die Stelle alle 15 Sekunden ab; die App holt sie beim nächsten Start ab (takeProgress). */
    static final String PROG_PREFS = "telvo_progress";
    private static int openSeq, openId;   // welcher TV-Player gerade offen ist (0 = keiner)
    private int myId;
    private String progId = "";      // Kennung dieser Wiedergabe (von der App), damit nichts Altes zugeordnet wird

    static boolean isOpen() { return openId != 0; }

    private final Runnable progTick = new Runnable() {
        @Override
        public void run() {
            saveProgress(false);
            handler.postDelayed(this, 15000);
        }
    };

    private void saveProgress(boolean atEnd) {
        if (live || player == null || progId.isEmpty()) return;
        try {
            int st = player.getPlaybackState();
            long d = player.getDuration(), p = player.getCurrentPosition();
            if (d == C.TIME_UNSET || d <= 0) {
                if (!atEnd) return;
                d = 0;
            }
            if (!atEnd && st != Player.STATE_READY && st != Player.STATE_BUFFERING) return;
            JSONObject o = new JSONObject();
            o.put("sid", progId);
            o.put("index", player.getCurrentMediaItemIndex());
            o.put("positionMs", p);
            o.put("durationMs", d);
            o.put("ended", ended);
            getSharedPreferences(PROG_PREFS, MODE_PRIVATE).edit().putString("last", o.toString()).apply();
        } catch (Exception ignored) {
        }
    }

    /* Tonformat lesbar benennen (für den Hinweis „kein Ton“) */
    private static String audioName(Format f) {
        String m = f == null ? null : f.sampleMimeType;
        if (m == null) return f != null && f.codecs != null ? f.codecs : "?";
        if (m.equals(MimeTypes.AUDIO_E_AC3_JOC)) return "Dolby Atmos";
        if (m.equals(MimeTypes.AUDIO_E_AC3)) return "Dolby Digital Plus";
        if (m.equals(MimeTypes.AUDIO_AC3)) return "Dolby Digital";
        if (m.equals(MimeTypes.AUDIO_AC4)) return "Dolby AC-4";
        if (m.equals(MimeTypes.AUDIO_TRUEHD)) return "Dolby TrueHD";
        if (m.equals(MimeTypes.AUDIO_DTS)) return "DTS";
        if (m.equals(MimeTypes.AUDIO_DTS_HD) || m.equals(MimeTypes.AUDIO_DTS_EXPRESS)) return "DTS-HD";
        if (m.equals(MimeTypes.AUDIO_AAC)) return "AAC";
        if (m.equals(MimeTypes.AUDIO_MPEG_L2)) return "MP2";
        return m.startsWith("audio/") ? m.substring(6).toUpperCase(java.util.Locale.ROOT) : m;
    }

    /* Der Stream hat Ton, aber dieses Gerät kann keine der Tonspuren abspielen (häufig Dolby/DTS auf günstigen Boxen):
       Bisher lief das Bild einfach stumm. Jetzt steht kurz da, woran es liegt. Gezeigt wird erst, wenn das Bild läuft. */
    private void showAudioWarn() {
        if (audioWarn == null || audioWarned || player == null || player.getPlaybackState() != Player.STATE_READY) return;
        audioWarned = true;
        showStatus(audioWarn);
        handler.removeCallbacks(hideStatus);
        handler.postDelayed(hideStatus, 8000);
    }

    private final Runnable sleepEnd = new Runnable() {
        @Override
        public void run() {
            bySleep = true;
            finishWith();
        }
    };

    private final Runnable commitDigits = new Runnable() {
        @Override
        public void run() {
            jumpToNumber();
        }
    };

    /* Protokoll (adb logcat -s TelvoPlayer): Trennungen, Fehler und Neuverbindungen – für die Fehlersuche auf echten Geräten */
    private static final String TAG = "TelvoPlayer";

    private final Runnable hideStatus = new Runnable() {
        @Override
        public void run() {
            if (status != null) status.setVisibility(View.GONE);
        }
    };

    private final Runnable hideInfo = new Runnable() {
        @Override
        public void run() {
            if (info != null && (view == null || !view.isControllerFullyVisible())) info.setVisibility(View.GONE);
        }
    };

    /* Wächter: hängt der Stream zu lange im Laden fest, wird neu verbunden */
    private final Runnable watchdog = new Runnable() {
        @Override
        public void run() {
            if (player != null && !closing) {
                long now = System.currentTimeMillis();
                if (!live && player.getPlaybackState() == Player.STATE_READY && player.getDuration() != C.TIME_UNSET) {
                    seenIdx = player.getCurrentMediaItemIndex();
                    seenPos = player.getCurrentPosition();
                    seenDur = player.getDuration();
                }
                if (player.getPlaybackState() == Player.STATE_BUFFERING && player.getPlayWhenReady()) {
                    if (bufferingSince == 0) bufferingSince = now;
                    else if (now - bufferingSince > (live ? 10000 : 20000)) {
                        bufferingSince = 0;
                        // nicht endlos: nach 3 Hängern anderes Format probieren bzw. Fehler zeigen
                        if (++hangs > 3) failOver("hang");
                        else reconnect();
                    }
                } else {
                    bufferingSince = 0;
                    // eine Minute flüssig gelaufen: frühere Hänger zählen nicht mehr
                    if (readySince > 0 && now - readySince > 60000) hangs = 0;
                    // Bereit und soll laufen, aber die Zeit steht (Quelle liefert kein Bild – schwarz bei 00:00):
                    // anderes Format probieren bzw. „Wiedergabe nicht möglich“ zeigen statt endlos schwarz
                    if (player.getPlaybackState() == Player.STATE_READY && player.getPlayWhenReady()) {
                        long pos = player.getCurrentPosition();
                        if (pos != stuckPos) { stuckPos = pos; stuckSince = now; }
                        else if (now - stuckSince > (live ? 15000 : 20000)) { stuckPos = -1; failOver("stuck"); }
                    } else {
                        stuckPos = -1;
                    }
                }
            }
            handler.postDelayed(this, 2000);
        }
    };

    /** Untertitel wie in den App-Einstellungen: Größe, Schriftfarbe, Hintergrund (mit dunklem Rand für Lesbarkeit). */
    private void applySubtitleStyle(Intent in) {
        try {
            SubtitleView sv = view.getSubtitleView();
            if (sv == null) return;
            int fg = parseColor(in.getStringExtra("subColor"), Color.WHITE);
            int bg = parseColor(in.getStringExtra("subBg"), Color.TRANSPARENT);
            sv.setStyle(new CaptionStyleCompat(fg, bg, Color.TRANSPARENT,
                    bg == Color.TRANSPARENT ? CaptionStyleCompat.EDGE_TYPE_OUTLINE : CaptionStyleCompat.EDGE_TYPE_NONE,
                    Color.BLACK, null));
            float scale = in.getFloatExtra("subScale", 1f);
            if (scale > 0.3f && scale < 3f) sv.setFractionalTextSize(SubtitleView.DEFAULT_TEXT_SIZE_FRACTION * scale);
        } catch (Exception ignored) {
        }
    }

    private static int parseColor(String s, int def) {
        if (s == null || s.isEmpty()) return def;
        try {
            return Color.parseColor(s);
        } catch (Exception e) {
            return def;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        myId = ++openSeq;
        openId = myId;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        Intent in = getIntent();
        live = in.getBooleanExtra("live", false);
        int index = in.getIntExtra("index", 0);
        long startMs = in.getLongExtra("startMs", 0L);
        String t1 = in.getStringExtra("txtReconnect");
        String t2 = in.getStringExtra("txtFailed");
        if (t1 != null) txtReconnect = t1;
        if (t2 != null) txtFailed = t2;
        String t3 = in.getStringExtra("txtNoChannel");
        if (t3 != null) txtNoChannel = t3;
        String t4 = in.getStringExtra("txtNext");
        if (t4 != null) txtNext = t4;
        String t5 = in.getStringExtra("txtNoAudio");
        if (t5 != null && !t5.isEmpty()) txtNoAudio = t5;
        String pg = in.getStringExtra("progId");
        if (pg != null) progId = pg;
        epgShift = in.getLongExtra("epgShift", 0L);
        try { String mt = in.getStringExtra("menuTexts"); if (mt != null) menuTexts = new JSONObject(mt); } catch (Exception ignored) { }
        String al = in.getStringExtra("lang");
        if (al != null && al.length() >= 2) appLocale = new java.util.Locale(al);
        long sleepAt = in.getLongExtra("sleepAt", 0L);
        if (sleepAt > System.currentTimeMillis()) handler.postDelayed(sleepEnd, sleepAt - System.currentTimeMillis());
        try {
            JSONArray arr = new JSONArray(in.getStringExtra("items"));
            itemsArr = arr;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                urls.add(o.optString("url", ""));
                alts.add(o.optString("alt", ""));
                titles.add(o.optString("title", ""));
                nums.add(o.optString("num", ""));
                names.add(o.optString("name", ""));
                logos.add(o.optString("logo", ""));
                epgs.add(o.optJSONArray("epg"));
                epgUrls.add(o.optString("epgUrl", ""));
            }
        } catch (Exception e) {
            lastError = "items";
        }
        if (urls.isEmpty()) {
            finishWith();
            return;
        }
        if (index < 0 || index >= urls.size()) index = 0;

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        view = new PlayerView(this);
        view.setKeepScreenOn(true);
        view.setShowSubtitleButton(true);
        view.setControllerShowTimeoutMs(4000);
        view.setControllerAutoShow(false);
        // Live: kein Spulen um 5/15 s (ergibt bei Sendern keinen Sinn) – ⏮/⏭ schalten den Sender um
        if (live) {
            view.setShowRewindButton(false);
            view.setShowFastForwardButton(false);
        }
        root.addView(view, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        styleControls();
        applySubtitleStyle(in);

        info = buildBanner();
        info.setVisibility(View.GONE);
        FrameLayout.LayoutParams lpInfo = new FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.START);
        lpInfo.setMargins(dp(40), 0, dp(40), dp(32));
        root.addView(info, lpInfo);

        // Live: statt Puffer-Zeitleiste („00:40 · 01:00“ – wirkte wie eine Sendung von einer Minute) ein LIVE-Schild.
        // Den Fortschritt der laufenden Sendung zeigt das Banner, das bei offener Bedienleiste darüber steht.
        if (live) {
            for (String n : new String[] { "exo_progress", "exo_time", "exo_position", "exo_duration" }) {
                View x = exo(n);
                if (x != null) x.setVisibility(View.INVISIBLE);
            }
            liveTag = text(13, Color.WHITE, true);
            liveTag.setText("LIVE");
            liveTag.setLetterSpacing(0.08f);
            liveTag.setPadding(dp(10), dp(4), dp(10), dp(4));
            // Neues Aussehen (1.15.10): dunkles Glas-Schild mit rotem Punkt – wie das Schild LIVE in der Vorschau der App
            GradientDrawable lt = new GradientDrawable();
            lt.setColor(0x8C0C0A16);
            lt.setCornerRadius(dp(100));
            lt.setStroke(dp(1), 0x40FFFFFF);
            liveTag.setBackground(lt);
            GradientDrawable ld = new GradientDrawable();
            ld.setShape(GradientDrawable.OVAL);
            ld.setColor(0xFFFF4D6D);
            ld.setSize(dp(8), dp(8));
            liveTag.setCompoundDrawablesRelativeWithIntrinsicBounds(ld, null, null, null);
            liveTag.setCompoundDrawablePadding(dp(7));
            liveTag.setVisibility(View.GONE);
            FrameLayout.LayoutParams lpl = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START);
            lpl.setMargins(dp(40), 0, 0, dp(30));
            root.addView(liveTag, lpl);
        }
        buildMenu(root);
        // Bedienung im Stil A (1.15.12): eigene Ebene statt der Media3-Leiste (die bleibt unsichtbar und steuert nur das Ein-/Ausblenden)
        try {
            JSONArray ri = menuTexts != null ? menuTexts.optJSONArray("recentIdx") : null;
            if (ri != null) for (int k = 0; k < ri.length(); k++) { int v = ri.optInt(k, -1); if (v >= 0 && v < urls.size() && !recentIdx.contains(v)) recentIdx.add(v); }
            // Herz: welche Einträge in der App schon gemerkt sind (nicht bei Folgen)
            favOk = menuTexts != null && menuTexts.optBoolean("favOk", false);
            JSONArray fi = menuTexts != null ? menuTexts.optJSONArray("favIdx") : null;
            if (fi != null) for (int k = 0; k < fi.length(); k++) { int v = fi.optInt(k, -1); if (v >= 0 && v < urls.size()) favs.add(v); }
            favs0.addAll(favs);
        } catch (Exception ignored) { }
        buildOsdA(root);
        buildList(root);
        // Bildformat wie zuletzt gewählt (Original, Zoom, Strecken)
        view.setResizeMode(getSharedPreferences("telvo_player", MODE_PRIVATE).getInt("resize", AspectRatioFrameLayout.RESIZE_MODE_FIT));

        // Live: Auflösung und Bilder pro Sekunde oben links, immer sichtbar (Erays Wunsch 12.12.2026)
        aTech = text(12, 0xFFE8E6F0, true);
        aTech.setPadding(dp(10), dp(4), dp(10), dp(4));
        GradientDrawable tbg = new GradientDrawable();
        tbg.setColor(0x990A0912);
        tbg.setCornerRadius(dp(7));
        aTech.setBackground(tbg);
        aTech.setVisibility(View.GONE);
        FrameLayout.LayoutParams ltech = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
        ltech.setMargins(dp(32), dp(20), 0, 0);
        root.addView(aTech, ltech);
        handler.postDelayed(techTick, 1000);

        status = makeLabel(20);
        status.setVisibility(View.GONE);
        root.addView(status, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        setContentView(root);
        hideSystemUi();

        view.setControllerVisibilityListener((PlayerView.ControllerVisibilityListener) visibility -> {
            osd = visibility == View.VISIBLE;
            // Stil A (1.15.12): Die Media3-Leiste ist unsichtbar; mit ihr erscheint und verschwindet die eigene Bedienung.
            // Das kleine Sender-Banner (beim Umschalten) wird dann nicht gebraucht.
            if (liveTag != null) liveTag.setVisibility(View.GONE);
            if (visibility == View.VISIBLE) {
                handler.removeCallbacks(hideInfo);
                info.setVisibility(View.GONE);
                showOsdA();
                paintFab();
            } else {
                osdHidAt = backHide ? 0 : android.os.SystemClock.uptimeMillis();
                backHide = false;
                // Gerade erst umgeschaltet (kurze Anzeige ohne Knöpfe): die läuft selbst ab
                if (osdA != null && !peek) osdA.setVisibility(View.GONE);
                if (peek && aRow != null) aRow.setVisibility(View.INVISIBLE);
                handler.removeCallbacks(osdTick);
                hideSystemUi();
                paintFab();
            }
        });

        String ua;
        try {
            ua = WebSettings.getDefaultUserAgent(this);
        } catch (Exception e) {
            ua = "Mozilla/5.0 (Linux; Android) LumioPlayer";
        }
        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                .setUserAgent(ua)
                .setAllowCrossProtocolRedirects(true)
                .setConnectTimeoutMs(15000)
                .setReadTimeoutMs(20000);
        // Nach einem Hänger etwas mehr Vorrat sammeln (6 s statt 4 s), bevor es weitergeht – sonst stockt es gleich wieder.
        // (1 s statt 2 s beim Start wurde gemessen: kein Gewinn – der Player ist schon vor dem ersten Bild bereit.)
        DefaultLoadControl load = new DefaultLoadControl.Builder()
                .setBufferDurationsMs(15000, 50000, 2000, 6000)
                .build();
        // Rohe TV-Signale (.ts, „RAW“-Sender): auch ohne IDR-Schlüsselbild einsteigen und Einzelbilder selbst erkennen –
        // sonst ruckelt oder stockt das Bild bei manchen Satelliten-Sendern
        DefaultExtractorsFactory extractors = new DefaultExtractorsFactory()
                .setTsExtractorFlags(DefaultTsPayloadReaderFactory.FLAG_ALLOW_NON_IDR_KEYFRAMES | DefaultTsPayloadReaderFactory.FLAG_DETECT_ACCESS_UNITS);
        // Ersatz-Decoder erlauben: Scheitert der bevorzugte Decoder des Geräts (Bild oder Ton), nimmt der Player den nächsten
        // passenden (z. B. den Software-Decoder von Android) statt mit einem Fehler aufzugeben.
        player = new ExoPlayer.Builder(this, new DefaultRenderersFactory(this).setEnableDecoderFallback(true))
                .setMediaSourceFactory(new DefaultMediaSourceFactory(http, extractors))
                .setLoadControl(load)
                .build();
        view.setPlayer(player);

        List<MediaItem> items = new ArrayList<>();
        for (int i = 0; i < urls.size(); i++) items.add(item(urls.get(i), titles.get(i)));
        player.setMediaItems(items, index, live ? C.TIME_UNSET : startMs);
        // „Nächste Folge automatisch“ aus: am Ende der Folge anhalten und zurück zur Serie (dort ist die nächste markiert)
        final boolean stopAtEnd = !live && urls.size() > 1 && !in.getBooleanExtra("autoNext", true);
        if (stopAtEnd) player.setPauseAtEndOfMediaItems(true);
        // Live: beendet der Server die Verbindung (rohes .ts), denselben Sender neu verbinden
        // statt von selbst zum nächsten Sender der Liste zu springen bzw. beim letzten stehen zu bleiben
        if (live) player.setRepeatMode(Player.REPEAT_MODE_ONE);
        player.addListener(new Player.Listener() {
            @Override
            public void onPlaybackStateChanged(int state) {
                if (state != Player.STATE_READY) readySince = 0;
                if (state == Player.STATE_READY) {
                    if (readySince == 0) readySince = System.currentTimeMillis();
                    if (zapAt > 0) { Log.i(TAG, "bereit nach " + (System.currentTimeMillis() - zapAt) + " ms"); zapAt = 0; }
                    status.setVisibility(View.GONE);
                    retries = 0;
                    behindRetries = 0;
                    showAudioWarn();
                } else if (state == Player.STATE_ENDED && !live && !closing) {
                    // Server trennt mitten im Film: Das meldet der Player als „zu Ende“ – bisher galt der Film dann als gesehen
                    // und die Stelle war weg. Jetzt an derselben Stelle neu verbinden (höchstens 2-mal); klappt das nicht,
                    // schließt der Player und merkt sich die Stelle für „Weiterschauen“.
                    long d = player.getDuration(), p = player.getCurrentPosition();
                    boolean early = d != C.TIME_UNSET && d > 120000 && p < d - 90000 && p < d / 100 * 95;
                    if (early) earlyIdx = player.getCurrentMediaItemIndex();
                    if (early && earlyEnds < 2) {
                        earlyEnds++;
                        Log.i(TAG, "vorzeitiges Ende bei " + (p / 1000) + " von " + (d / 1000) + " s – neu verbinden (" + earlyEnds + ")");
                        showStatus(txtReconnect);
                        player.seekTo(p);
                        player.prepare();
                        player.play();
                        return;
                    }
                    ended = !early;
                    finishWith();
                }
            }

            /* Folge bricht mitten drin ab (Server trennt): Der Player hielt das für das Ende und sprang zur nächsten Folge –
               die abgebrochene galt als gesehen. Jetzt: zurück an die Stelle und neu verbinden (höchstens 2-mal); klappt das
               nicht, schließt der Player und merkt sich die Stelle. Die echte Stelle kommt vom Wächter (seenPos). */
            @Override
            public void onPositionDiscontinuity(Player.PositionInfo oldP, Player.PositionInfo newP, int reason) {
                if (live || closing || player == null) return;
                if (reason != Player.DISCONTINUITY_REASON_AUTO_TRANSITION) {
                    // gespult oder Folge gewählt: beobachtete Stelle sofort nachziehen
                    seenIdx = newP.mediaItemIndex;
                    seenPos = newP.positionMs;
                    seenDur = newP.mediaItemIndex == oldP.mediaItemIndex ? seenDur : 0;
                    return;
                }
                int oi = oldP.mediaItemIndex;
                long p = seenPos, d = seenDur;
                if (oi != seenIdx || d <= 120000 || p >= d - 90000 || p >= d / 100 * 95) return;
                earlyIdx = oi;
                player.seekTo(oi, p);
                if (earlyEnds < 2) {
                    earlyEnds++;
                    Log.i(TAG, "Folge bricht ab bei " + (p / 1000) + " von " + (d / 1000) + " s – neu verbinden (" + earlyEnds + ")");
                    showStatus(txtReconnect);
                    player.prepare();
                    player.play();
                    return;
                }
                ended = false;
                finishWith();
            }

            @Override
            public void onTracksChanged(Tracks tracks) {
                audioWarn = null;
                try {
                    if (tracks.containsType(C.TRACK_TYPE_AUDIO) && !tracks.isTypeSupported(C.TRACK_TYPE_AUDIO)) {
                        String codec = "?";
                        for (Tracks.Group g : tracks.getGroups()) {
                            if (g.getType() == C.TRACK_TYPE_AUDIO && g.length > 0) { codec = audioName(g.getTrackFormat(0)); break; }
                        }
                        Log.i(TAG, "Ton nicht abspielbar: " + codec);
                        audioWarn = txtNoAudio.replace("{0}", codec);
                        showAudioWarn();
                    }
                } catch (Throwable ignored) {
                }
            }

            @Override
            public void onPlayWhenReadyChanged(boolean playWhenReady, int reason) {
                if (stopAtEnd && !playWhenReady && reason == Player.PLAY_WHEN_READY_CHANGE_REASON_END_OF_MEDIA_ITEM && !closing) {
                    ended = true;
                    finishWith();
                }
            }

            @Override
            public void onPlayerError(PlaybackException error) {
                handleError(error);
            }

            @Override
            public void onIsPlayingChanged(boolean isPlaying) {
                // Pause: Bedienung bleibt stehen (Stil A); läuft es wieder, blendet sie sich nach 4 s aus
                if (view == null) return;
                boolean paused = !isPlaying && !player.getPlayWhenReady();
                view.setControllerShowTimeoutMs(paused ? 0 : 4000);
                if (paused && !menuOpen() && !listOpen()) view.showController();
                paintPause();
            }

            @Override
            public void onMediaItemTransition(MediaItem mediaItem, int reason) {
                if (reason == Player.MEDIA_ITEM_TRANSITION_REASON_REPEAT) {
                    // Live-Stream ist zu Ende gegangen und wird neu verbunden – zählt wie ein Hänger
                    if (live) Log.i(TAG, "live: Server hat getrennt, neu verbinden (" + (hangs + 1) + ")");
                    if (live && ++hangs > 3) failOver("ended");
                    else if (live) showStatus(txtReconnect);
                    return;
                }
                // Austausch gegen das andere Format (PLAYLIST_CHANGED) ist kein neuer Sender – Zähler behalten
                if (reason == Player.MEDIA_ITEM_TRANSITION_REASON_PLAYLIST_CHANGED) return;
                retries = 0;
                hangs = 0;
                behindRetries = 0;
                triedAlt = false;
                if (player == null || player.getCurrentMediaItemIndex() != earlyIdx) { earlyEnds = 0; earlyIdx = -1; }
                audioWarned = false;
                // Wächter neu ansetzen: Die Zeit des vorigen Senders zählt nicht für den neuen (sonst verband er zu früh neu)
                bufferingSince = 0;
                stuckPos = -1;
                // „Zuletzt gesehen“: der neue Sender steht vorn (für die Liste im Player)
                if (!zapHold) noteVisited();   // beim Blättern (Taste gehalten) erst der Sender, bei dem man loslässt
                showInfo();
            }
        });
        applySound(in.getStringExtra("sound"));
        player.setPlayWhenReady(true);
        player.prepare();
        showInfo();
        handler.postDelayed(watchdog, 2000);
        if (!live) handler.postDelayed(progTick, 15000);
    }

    /* Klang (Einstellungen → Wiedergabe → Klang): Android-Klangbearbeitung am Ton dieses Players (ab Android 9).
       balance: Lautstärke angleichen – leise Sender lauter, laute Werbung und Spitzen leiser
       voice:   klare Sprache – Stimmen (1–4 kHz) anheben, Bässe etwas zurück, dazu leichte Angleichung
       night:   Nachtmodus – starke Angleichung, Explosionen leiser, Flüstern lauter
       Geht etwas nicht (Gerät ohne Klangbearbeitung, Dolby-Ton direkt an die Soundbar), bleibt der Ton einfach original. */
    private void applySound(String mode) {
        if (mode == null || "off".equals(mode) || player == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return;
        try {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            int sid = am.generateAudioSessionId();
            if (sid == AudioManager.ERROR) return;
            player.setAudioSessionId(sid);
            boolean voice = "voice".equals(mode), night = "night".equals(mode);
            DynamicsProcessing.Config.Builder b = new DynamicsProcessing.Config.Builder(
                    DynamicsProcessing.VARIANT_FAVOR_FREQUENCY_RESOLUTION, 2,
                    voice, voice ? 4 : 1, true, 1, false, 1, true);
            if (voice) {
                DynamicsProcessing.Eq eq = new DynamicsProcessing.Eq(true, true, 4);
                eq.setBand(0, new DynamicsProcessing.EqBand(true, 160f, -3f));     // Bässe etwas zurück
                eq.setBand(1, new DynamicsProcessing.EqBand(true, 1000f, 0f));
                eq.setBand(2, new DynamicsProcessing.EqBand(true, 4000f, 5f));     // Sprachverständlichkeit
                eq.setBand(3, new DynamicsProcessing.EqBand(true, 20000f, 1.5f));
                b.setPreEqAllChannelsTo(eq);
            }
            DynamicsProcessing.Mbc mbc = new DynamicsProcessing.Mbc(true, true, 1);
            // ein Band über alles: Angriff, Abklingen (ms), Verhältnis, Schwelle (dB), Knie, Rauschsperre, Expander, Vor-/Nachverstärkung
            mbc.setBand(0, new DynamicsProcessing.MbcBand(true, 20000f,
                    night ? 5f : 10f, night ? 250f : 300f, night ? 6f : 3f, night ? -34f : -26f,
                    6f, -90f, 1f, 0f, night ? 12f : 7f));
            b.setMbcAllChannelsTo(mbc);
            // Begrenzer am Ende: durch die Anhebung nie übersteuern
            b.setLimiterAllChannelsTo(new DynamicsProcessing.Limiter(true, true, 0, 1f, 60f, 10f, -2f, 0f));
            sound = new DynamicsProcessing(0, sid, b.build());
            if (sound.setEnabled(true) != android.media.audiofx.AudioEffect.SUCCESS) throw new IllegalStateException("sound");
        } catch (Throwable t) {
            // Effekt erzeugt, aber nicht nutzbar (z. B. Fire OS): wieder freigeben, sonst hängt er an der Audio-Session
            if (sound != null) { try { sound.release(); } catch (Throwable ignored) { } }
            sound = null;
        }
    }

    private TextView makeLabel(int sp) {
        TextView t = new TextView(this);
        t.setTextColor(Color.WHITE);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(dp(18), dp(10), dp(18), dp(10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xD9221E34);          // lila getöntes Glas (neues Aussehen 1.15.10), vorher neutrales Schwarz
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(1), 0x47C4A7FF);
        t.setBackground(bg);
        return t;
    }

    /* Bedienleiste im Telvo-Design statt der Media3-Standardoptik (grauer Schleier, eckiger grüner Fokusrahmen):
       Verlauf oben/unten, runde Glas-Knöpfe – gewählt weiß mit dunklem Symbol –, violette Zeitleiste.
       Die Elemente werden über ihren Namen gesucht: fehlt eines in einer anderen Media3-Version, bleibt es einfach Standard. */
    private View exo(String name) {
        int id = getResources().getIdentifier(name, "id", getPackageName());
        return id == 0 || view == null ? null : view.findViewById(id);
    }

    /* Ein Player-Stil für Live und Film (Erays Wahl 2, 12.12.2026): runde Glasknöpfe, der Hauptknopf (Pause) weiß,
       eine Zeitleiste in einem Lila, Zeiten darunter. Markierung wie in der App (Wahl B): kräftige lila Fläche, weiße Schrift. */
    static final int P_STRONG = 0xFF7C3AED, P_ACCENT = 0xFF8B5CF6, P_LIGHT = 0xFFA78BFA, INK_DARK = 0xFF15141F;

    private StateListDrawable glassBg(boolean main, int radiusDp) {
        StateListDrawable s = new StateListDrawable();
        GradientDrawable on = new GradientDrawable();
        on.setColor(P_STRONG);
        on.setCornerRadius(dp(radiusDp));
        GradientDrawable off = new GradientDrawable();
        off.setCornerRadius(dp(radiusDp));
        if (main) off.setColor(Color.WHITE);
        else { off.setColor(0x24FFFFFF); off.setStroke(dp(1), 0x33FFFFFF); }
        s.addState(new int[] { android.R.attr.state_focused }, on);
        s.addState(new int[] { android.R.attr.state_pressed }, on);
        s.addState(new int[] {}, off);
        return s;
    }

    /* Farbe für Symbol und Schrift: auf dem weißen Hauptknopf dunkel, sonst (und markiert) weiß */
    private static int glassInk(boolean main, boolean focused) { return focused || !main ? Color.WHITE : INK_DARK; }

    private StateListDrawable roundBg(boolean big) {
        StateListDrawable s = new StateListDrawable();
        GradientDrawable on = new GradientDrawable();
        on.setShape(GradientDrawable.OVAL);
        on.setColor(P_STRONG);            // gewählt: kräftige lila Fläche – dieselbe Markierung wie in der App (Wahl B, 12.12.2026)
        GradientDrawable off = new GradientDrawable();
        off.setShape(GradientDrawable.OVAL);
        off.setColor(big ? 0x40FFFFFF : 0x24FFFFFF);
        off.setStroke(dp(1), 0x3DFFFFFF);
        s.addState(new int[] { android.R.attr.state_focused }, on);
        s.addState(new int[] { android.R.attr.state_pressed }, on);
        s.addState(new int[] {}, off);
        return s;
    }

    private void styleButton(View v, boolean big) {
        if (v == null) return;
        if (!v.isFocusable() && v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) styleButton(g.getChildAt(i), big);
            return;
        }
        if (!v.isFocusable()) return;
        ColorStateList ink = new ColorStateList(
                new int[][] { new int[] { android.R.attr.state_focused }, new int[] { android.R.attr.state_pressed }, new int[] {} },
                new int[] { Color.WHITE, Color.WHITE, Color.WHITE });
        v.setBackground(roundBg(big));
        if (v instanceof ImageView) ((ImageView) v).setImageTintList(ink);
        if (v instanceof TextView) {
            ((TextView) v).setTextColor(ink);
            ((TextView) v).setCompoundDrawableTintList(ink);
        }
    }

    private void styleControls() {
        try {
            View bg = exo("exo_controls_background");
            if (bg != null) bg.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                    new int[] { 0xB30E0C18, 0x1A0E0C18, 0x000E0C18, 0x590E0C18, 0xF20E0C18 }));   // dunkles Lila der App statt Schwarz
            View bottom = exo("exo_bottom_bar");
            if (bottom != null) bottom.setBackgroundColor(Color.TRANSPARENT);
            // Abstand zum Bildschirmrand – sonst wird der runde Knopf ganz rechts (Einstellungen) angeschnitten.
            // Padding am Balken setzt Media3 selbst zurück, darum die Knopfgruppen verschieben (wirkt nur auf die Darstellung).
            for (String n : new String[] { "exo_basic_controls", "exo_extra_controls", "exo_overflow_show" }) {
                View g = exo(n);
                if (g != null) { g.setTranslationX(-dp(28)); g.setTranslationY(-dp(10)); }
            }
            View time = exo("exo_time");
            if (time != null) { time.setTranslationX(dp(12)); time.setTranslationY(-dp(10)); }
            View tb = exo("exo_progress");
            if (tb instanceof DefaultTimeBar) {
                DefaultTimeBar t = (DefaultTimeBar) tb;
                t.setPlayedColor(P_ACCENT);
                t.setScrubberColor(Color.WHITE);
                t.setBufferedColor(0x59FFFFFF);
                t.setUnplayedColor(0x2EFFFFFF);
            }
            View pos = exo("exo_position");
            if (pos instanceof TextView) { ((TextView) pos).setTextColor(Color.WHITE); ((TextView) pos).setTypeface(Typeface.DEFAULT_BOLD); }
            View dur = exo("exo_duration");
            if (dur instanceof TextView) ((TextView) dur).setTextColor(0xB3FFFFFF);
            // Zahnrad und Untertitel-Knopf öffnen das eigene Menü (statt des Media3-Menüs: lag über den Knöpfen,
            // Standard-Optik, Texte in der Systemsprache statt der App-Sprache)
            View gear = exo("exo_settings");
            if (gear != null) gear.setOnClickListener(v -> openMenu(-1));
            View cc = exo("exo_subtitle");
            if (cc != null) cc.setOnClickListener(v -> openMenu(1));
            styleButton(exo("exo_play_pause"), true);
            // Stil A (1.15.12): Die Media3-Leiste bleibt unsichtbar und nicht anwählbar – sie liefert nur Ein-/Ausblenden
            // und die Wartezeit. Bedient wird über die eigene Ebene (buildOsdA).
            View ctl = exo("exo_controller");
            if (ctl != null) { ctl.setAlpha(0f); noFocus(ctl); }
            for (String n : new String[] { "exo_prev", "exo_rew_with_amount", "exo_ffwd_with_amount", "exo_next",
                    "exo_subtitle", "exo_settings", "exo_overflow_show", "exo_overflow_hide", "exo_fullscreen" }) {
                styleButton(exo(n), false);
            }
        } catch (Exception e) {
            // Optik ist Nebensache – der Player muss in jedem Fall laufen
        }
    }

    /* ==========================================================
       Bedienung im Stil A (1.15.12) – wie der Player in der App (Erays Entwürfe „Player A4“ / „Stil A für alle Player“):
       oben links LIVE, oben rechts die Uhr; unten Sender bzw. FILM, großer Titel, Zeit, Zeitleiste und wenige Knöpfe
       (Pause, Senderliste, Zuletzt gesehen, Herz, Rad). Rechts unten nur Text „ALS NÄCHSTES“. Das Herz meldet beim
       Schließen an die App zurück, was gemerkt bzw. entfernt wurde (favAdd/favDel). Das alte kleine Sender-Banner wird
       nicht mehr gezeigt: Beim Öffnen und Umschalten erscheint kurz dieselbe Ebene ohne Knöpfe („peek“).
       ========================================================== */
    private FrameLayout osdA, listLayer, aLogoBox;
    private ImageView aLogo;
    private android.widget.LinearLayout aFavBtn;
    private Ico aFavIco;
    private boolean favOk = false, peek = false;
    private final java.util.HashSet<Integer> favs = new java.util.HashSet<>(), favs0 = new java.util.HashSet<>();
    // „this.“ – osd ist weiter unten deklariert (sonst unzulässiger Vorwärtsbezug im Feld-Initialisierer)
    private final Runnable hidePeek = () -> {
        if (this.peek && !this.osd && this.osdA != null) this.osdA.setVisibility(View.GONE);
        this.peek = false;
    };
    private TextView aLive, aClock, aKick, aTitle, aMeta, aStart, aEnd, aNextLbl, aNextVal, aTech;
    private View aTrack, aKnob;
    private JSONArray itemsArr;
    private TextView aSub, aFps, aQ, aSpeedTxt, aFabTxt;
    private android.widget.LinearLayout aNextFab, aToolAudio, aToolSubs, aToolFmt, aToolSpeed;
    private boolean fabBig = false, fabNo = false;
    private int fabLeft = -1;
    private android.widget.LinearLayout aAudioBtn, aSubsBtn, aFmtBtn;
    private boolean menuDirect = false;
    private View aFill, aRest;
    private android.widget.LinearLayout aRecentBtn;
    private android.widget.LinearLayout aBarRow, aRow, aRight, aPause, listPanel;
    private Ico aPauseIco;
    private TextView aPauseTxt;
    private ScrollView listScroll;
    private final ArrayList<Integer> recentIdx = new ArrayList<>();
    // In diesem Player geschaute Sender (älteste zuerst) – gehen beim Schließen an „Zuletzt gesehen“ der App
    private final ArrayList<Integer> visited = new ArrayList<>();
    private View listFocus, subSel;
    private final Runnable focusPanelRun = this::focusPanel;
    private final Runnable osdTick = new Runnable() {
        @Override
        public void run() {
            if (!osd || osdA == null) return;
            if (aClock != null) aClock.setText(hhmm(System.currentTimeMillis() / 1000L));
            if (!live) paintBar();
            handler.postDelayed(this, 1000);
        }
    };

    /* Einfache Symbole, selbst gezeichnet (keine Bilddateien nötig) */
    static class Ico extends View {
        static final int PLAY = 0, PAUSE = 1, LIST = 2, RECENT = 3, GEAR = 4, HEART = 5, HEART_FILL = 6, REW10 = 7, FWD10 = 8, SPEAKER = 9, CC = 10, FRAME = 11, SKIP = 12, INFO = 13;
        static final int RED = 0xFFFF4D6D;   // gemerkt – dasselbe Rot wie in der App
        int kind;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Path path = new Path();
        final RectF r = new RectF();
        Ico(Context c, int kind) { super(c); this.kind = kind; p.setColor(Color.WHITE); }
        void setKind(int k) { if (kind != k) { kind = k; invalidate(); } }
        void setColor(int c) { p.setColor(c); invalidate(); }
        @Override
        protected void onDraw(Canvas cv) {
            float w = getWidth(), h = getHeight(), s = Math.min(w, h), x = (w - s) / 2f, y = (h - s) / 2f, cx = w / 2f, cy = h / 2f;
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            path.reset();
            if (kind == PLAY) {
                p.setStyle(Paint.Style.FILL);
                path.moveTo(x + s * .24f, y + s * .12f); path.lineTo(x + s * .88f, y + s * .5f); path.lineTo(x + s * .24f, y + s * .88f); path.close();
                cv.drawPath(path, p);
            } else if (kind == PAUSE) {
                p.setStyle(Paint.Style.FILL);
                r.set(x + s * .18f, y + s * .12f, x + s * .4f, y + s * .88f); cv.drawRoundRect(r, s * .06f, s * .06f, p);
                r.set(x + s * .6f, y + s * .12f, x + s * .82f, y + s * .88f); cv.drawRoundRect(r, s * .06f, s * .06f, p);
            } else if (kind == LIST) {
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .11f);
                for (int i = 0; i < 3; i++) { float ly = y + s * (.22f + i * .28f); cv.drawLine(x + s * .36f, ly, x + s * .9f, ly, p); cv.drawPoint(x + s * .12f, ly, p); }
            } else if (kind == RECENT) {
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .1f);
                r.set(x + s * .12f, y + s * .12f, x + s * .88f, y + s * .88f);
                cv.drawArc(r, 215, 290, false, p);
                cv.drawLine(cx, y + s * .3f, cx, cy, p);
                cv.drawLine(cx, cy, x + s * .66f, y + s * .62f, p);
                p.setStyle(Paint.Style.FILL);
                path.moveTo(x + s * .02f, y + s * .2f); path.lineTo(x + s * .32f, y + s * .26f); path.lineTo(x + s * .1f, y + s * .48f); path.close();
                cv.drawPath(path, p);
            } else if (kind == SKIP) {
                p.setStyle(Paint.Style.FILL);
                path.moveTo(x + s * .14f, y + s * .14f); path.lineTo(x + s * .7f, y + s * .5f); path.lineTo(x + s * .14f, y + s * .86f); path.close();
                cv.drawPath(path, p);
                r.set(x + s * .74f, y + s * .14f, x + s * .88f, y + s * .86f); cv.drawRoundRect(r, s * .04f, s * .04f, p);
            } else if (kind == INFO) {
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .09f);
                cv.drawCircle(cx, cy, s * .42f, p);
                p.setStyle(Paint.Style.FILL);
                cv.drawCircle(cx, y + s * .3f, s * .06f, p);
                r.set(cx - s * .05f, y + s * .42f, cx + s * .05f, y + s * .74f); cv.drawRoundRect(r, s * .03f, s * .03f, p);
            } else if (kind == SPEAKER) {
                // Lautsprecher mit zwei Schallbögen
                p.setStyle(Paint.Style.FILL);
                path.moveTo(x + s * .08f, y + s * .38f); path.lineTo(x + s * .28f, y + s * .38f); path.lineTo(x + s * .5f, y + s * .16f);
                path.lineTo(x + s * .5f, y + s * .84f); path.lineTo(x + s * .28f, y + s * .62f); path.lineTo(x + s * .08f, y + s * .62f); path.close();
                cv.drawPath(path, p);
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .08f);
                r.set(x + s * .42f, y + s * .3f, x + s * .74f, y + s * .7f); cv.drawArc(r, -50, 100, false, p);
                r.set(x + s * .4f, y + s * .14f, x + s * .94f, y + s * .86f); cv.drawArc(r, -50, 100, false, p);
            } else if (kind == CC) {
                // Kasten mit „CC“
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .08f);
                r.set(x + s * .06f, y + s * .2f, x + s * .94f, y + s * .8f); cv.drawRoundRect(r, s * .12f, s * .12f, p);
                p.setStyle(Paint.Style.FILL); p.setTextSize(s * .34f); p.setTextAlign(Paint.Align.CENTER); p.setFakeBoldText(true);
                cv.drawText("CC", cx, y + s * .62f, p);
            } else if (kind == FRAME) {
                // Bildformat: Rahmen mit Ecken-Pfeilen
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .08f);
                r.set(x + s * .08f, y + s * .2f, x + s * .92f, y + s * .8f); cv.drawRoundRect(r, s * .08f, s * .08f, p);
                cv.drawLine(x + s * .26f, y + s * .36f, x + s * .26f, y + s * .5f, p); cv.drawLine(x + s * .26f, y + s * .36f, x + s * .4f, y + s * .36f, p);
                cv.drawLine(x + s * .74f, y + s * .64f, x + s * .74f, y + s * .5f, p); cv.drawLine(x + s * .74f, y + s * .64f, x + s * .6f, y + s * .64f, p);
            } else if (kind == REW10 || kind == FWD10) {
                // runder Pfeil mit „10“ (wie in der App): zurück = Pfeil oben links, vor = oben rechts
                boolean fwd = kind == FWD10;
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .085f);
                r.set(x + s * .08f, y + s * .1f, x + s * .92f, y + s * .94f);
                if (fwd) cv.drawArc(r, -60, 300, false, p); else cv.drawArc(r, -120, -300, false, p);
                p.setStyle(Paint.Style.FILL);
                float ax = fwd ? x + s * .72f : x + s * .28f, ay = y + s * .14f, d = fwd ? -1f : 1f;
                path.moveTo(ax + d * s * .2f, ay); path.lineTo(ax - d * s * .02f, ay - s * .14f); path.lineTo(ax - d * s * .02f, ay + s * .14f); path.close();
                cv.drawPath(path, p);
                p.setTextSize(s * .36f); p.setTextAlign(Paint.Align.CENTER); p.setFakeBoldText(true);
                cv.drawText("10", cx, y + s * .52f + s * .13f, p);
            } else if (kind == HEART || kind == HEART_FILL) {
                // Herz: leer (nur Umriss) = nicht gemerkt, rot gefüllt = gemerkt
                path.moveTo(x + s * .5f, y + s * .86f);
                path.cubicTo(x + s * .14f, y + s * .62f, x + s * .04f, y + s * .44f, x + s * .1f, y + s * .28f);
                path.cubicTo(x + s * .18f, y + s * .1f, x + s * .42f, y + s * .1f, x + s * .5f, y + s * .3f);
                path.cubicTo(x + s * .58f, y + s * .1f, x + s * .82f, y + s * .1f, x + s * .9f, y + s * .28f);
                path.cubicTo(x + s * .96f, y + s * .44f, x + s * .86f, y + s * .62f, x + s * .5f, y + s * .86f);
                path.close();
                if (kind == HEART_FILL) {
                    int c = p.getColor();
                    p.setStyle(Paint.Style.FILL);
                    p.setColor(RED);
                    cv.drawPath(path, p);
                    p.setColor(c);
                } else {
                    p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .1f);
                    cv.drawPath(path, p);
                }
            } else {
                // Rad: Ring mit acht Zähnen
                p.setStyle(Paint.Style.FILL);
                for (int i = 0; i < 8; i++) {
                    cv.save(); cv.rotate(i * 45f, cx, cy);
                    r.set(cx - s * .09f, y + s * .04f, cx + s * .09f, y + s * .24f); cv.drawRoundRect(r, s * .03f, s * .03f, p);
                    cv.restore();
                }
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * .14f);
                cv.drawCircle(cx, cy, s * .27f, p);
            }
        }
    }

    private static void noFocus(View v) {
        v.setFocusable(false);
        v.setFocusableInTouchMode(false);
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            g.setDescendantFocusability(ViewGroup.FOCUS_BLOCK_DESCENDANTS);
            for (int i = 0; i < g.getChildCount(); i++) noFocus(g.getChildAt(i));
        }
    }

    /* Knopf im Stil A: Glas, gewählt weiß mit lila Ring; mit Schrift (Pause, Senderliste …) oder rund nur mit Symbol */
    private android.widget.LinearLayout pillA(int ico, String label, boolean round, final Runnable onClick) {
        final android.widget.LinearLayout b = new android.widget.LinearLayout(this);
        b.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        b.setGravity(Gravity.CENTER);
        b.setFocusable(true);
        b.setClickable(true);
        b.setContentDescription(label);
        final boolean main = ico == Ico.PAUSE || ico == Ico.PLAY;
        b.setBackground(glassBg(main, 100));
        final Ico ic = new Ico(this, ico);
        ic.setColor(glassInk(main, false));
        int isz = ico == Ico.REW10 || ico == Ico.FWD10 ? dp(22) : dp(15);
        b.addView(ic, new android.widget.LinearLayout.LayoutParams(isz, isz));
        final TextView t = round ? null : text(13, glassInk(main, false), true);
        if (t != null) {
            t.setText(label);
            android.widget.LinearLayout.LayoutParams lt = new android.widget.LinearLayout.LayoutParams(-2, -2);
            lt.setMarginStart(dp(8));
            b.addView(t, lt);
            b.setPadding(dp(14), 0, dp(18), 0);
        }
        b.setOnFocusChangeListener((v, f) -> {
            int c = glassInk(main, f);
            ic.setColor(c);
            if (t != null) t.setTextColor(c);
        });
        b.setOnClickListener(v -> { onClick.run(); });
        if (ico == Ico.PAUSE || ico == Ico.PLAY) { aPauseIco = ic; aPauseTxt = t; }
        if (ico == Ico.HEART || ico == Ico.HEART_FILL) aFavIco = ic;
        return b;
    }

    private void buildOsdA(FrameLayout root) {
        int sh = getResources().getDisplayMetrics().heightPixels;
        osdA = new FrameLayout(this);
        osdA.setVisibility(View.GONE);
        View top = new View(this);
        top.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { 0xB3080710, 0x00080710 }));
        osdA.addView(top, new FrameLayout.LayoutParams(-1, dp(110), Gravity.TOP));
        View bot = new View(this);
        bot.setBackground(new GradientDrawable(GradientDrawable.Orientation.BOTTOM_TOP, new int[] { 0xF2080710, 0xC7080710, 0x00080710 }));
        osdA.addView(bot, new FrameLayout.LayoutParams(-1, sh * 62 / 100, Gravity.BOTTOM));

        if (false) {   // kein „LIVE“ oben links mehr (Erays Wunsch 12.12.2026) – dort steht jetzt Auflösung und fps
            aLive = text(12, Color.WHITE, true);
            aLive.setText("LIVE");
            aLive.setLetterSpacing(0.08f);
            aLive.setPadding(dp(10), dp(4), dp(11), dp(4));
            GradientDrawable lt = new GradientDrawable();
            lt.setColor(0x990B0B0F);
            lt.setCornerRadius(dp(100));
            lt.setStroke(dp(1), 0x40FFFFFF);
            aLive.setBackground(lt);
            GradientDrawable ld = new GradientDrawable();
            ld.setShape(GradientDrawable.OVAL);
            ld.setColor(0xFFFF4D6D);
            ld.setSize(dp(7), dp(7));
            aLive.setCompoundDrawablesRelativeWithIntrinsicBounds(ld, null, null, null);
            aLive.setCompoundDrawablePadding(dp(7));
            FrameLayout.LayoutParams ll = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
            ll.setMargins(dp(48), dp(26), 0, 0);
            osdA.addView(aLive, ll);
        }
        aClock = text(19, Color.WHITE, true);
        FrameLayout.LayoutParams lc = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.END);
        lc.setMargins(0, dp(22), dp(48), 0);
        osdA.addView(aClock, lc);

        android.widget.LinearLayout col = new android.widget.LinearLayout(this);
        col.setOrientation(android.widget.LinearLayout.VERTICAL);
        FrameLayout.LayoutParams lcol = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM);
        lcol.setMargins(dp(48), 0, dp(48), dp(30));
        osdA.addView(col, lcol);

        // Senderlogo vor „Nr · Sender“ (wie im eingebauten Player der App)
        android.widget.LinearLayout kickRow = new android.widget.LinearLayout(this);
        kickRow.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        kickRow.setGravity(Gravity.CENTER_VERTICAL);
        aLogoBox = new FrameLayout(this);
        GradientDrawable lgb = new GradientDrawable();
        lgb.setColor(0x24FFFFFF);
        lgb.setCornerRadius(dp(6));
        lgb.setStroke(dp(1), 0x26FFFFFF);
        aLogoBox.setBackground(lgb);
        aLogoBox.setPadding(dp(4), dp(3), dp(4), dp(3));
        aLogo = new ImageView(this);
        aLogo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        aLogoBox.addView(aLogo, new FrameLayout.LayoutParams(-1, -1));
        aLogoBox.setVisibility(View.GONE);
        android.widget.LinearLayout.LayoutParams llg = new android.widget.LinearLayout.LayoutParams(dp(44), dp(28));
        llg.setMarginEnd(dp(10));
        kickRow.addView(aLogoBox, llg);
        aKick = text(13, Color.WHITE, true);
        kickRow.addView(aKick, new android.widget.LinearLayout.LayoutParams(-2, -2));
        aTitle = text(34, Color.WHITE, true);
        aTitle.setSingleLine(false);
        aTitle.setMaxLines(2);
        aTitle.setLetterSpacing(-0.02f);
        android.widget.LinearLayout.LayoutParams lt2 = new android.widget.LinearLayout.LayoutParams(-1, -2);
        lt2.topMargin = dp(6);
        if (live) {
            col.addView(kickRow, new android.widget.LinearLayout.LayoutParams(-1, -2));
            col.addView(aTitle, lt2);
        } else {
            // Filme/Folgen: Titel oben links (Erays Wunsch 12.12.2026) – unten Platz für Tonspur, Untertitel, Bildformat
            android.widget.LinearLayout topCol = new android.widget.LinearLayout(this);
            topCol.setOrientation(android.widget.LinearLayout.VERTICAL);
            FrameLayout.LayoutParams ltc = new FrameLayout.LayoutParams(getResources().getDisplayMetrics().widthPixels * 6 / 10, -2, Gravity.TOP | Gravity.START);
            ltc.setMargins(dp(48), dp(24), 0, 0);
            osdA.addView(topCol, ltc);
            aTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 30);
            aTitle.setMaxLines(1);
            aTitle.setEllipsize(android.text.TextUtils.TruncateAt.END);
            topCol.addView(aTitle, new android.widget.LinearLayout.LayoutParams(-1, -2));
            // darunter „S3 E1“ in Lila (Erays Entwurf 12.12.2026), daneben die Bilder pro Sekunde
            android.widget.LinearLayout subRow = new android.widget.LinearLayout(this);
            subRow.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            subRow.setGravity(Gravity.CENTER_VERTICAL);
            aSub = text(17, P_LIGHT, true);
            aSub.setSingleLine(true);
            aSub.setEllipsize(android.text.TextUtils.TruncateAt.END);
            subRow.addView(aSub, new android.widget.LinearLayout.LayoutParams(-2, -2));
            aFps = text(11, 0xFFD9D5E6, true);
            aFps.setPadding(dp(7), dp(2), dp(7), dp(2));
            GradientDrawable fb = new GradientDrawable();
            fb.setColor(0x8C0A0912);
            fb.setCornerRadius(dp(6));
            aFps.setBackground(fb);
            aFps.setVisibility(View.GONE);
            android.widget.LinearLayout.LayoutParams lfp = new android.widget.LinearLayout.LayoutParams(-2, -2);
            lfp.setMarginStart(dp(12));
            subRow.addView(aFps, lfp);
            android.widget.LinearLayout.LayoutParams lsr = new android.widget.LinearLayout.LayoutParams(-1, -2);
            lsr.topMargin = dp(4);
            topCol.addView(subRow, lsr);
            // oben rechts: Untertitel · Tonspur · Tempo · Bildformat · Rad
            android.widget.LinearLayout tools = new android.widget.LinearLayout(this);
            tools.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            FrameLayout.LayoutParams lto = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.END);
            lto.setMargins(0, dp(24), dp(48), 0);
            osdA.addView(tools, lto);
            aToolSubs = vodBtn(Ico.CC, mt("subs", "Untertitel"), 0, 46, 22, () -> openMenuDirect(1));
            aToolAudio = vodBtn(Ico.SPEAKER, mt("audio", "Tonspur"), 0, 46, 22, () -> openMenuDirect(0));
            aToolSpeed = vodBtn(-1, mt("speed", "Geschwindigkeit"), 0, 46, 0, () -> openMenuDirect(3));
            aSpeedTxt = text(15, Color.WHITE, true);
            aSpeedTxt.setText("1,0x");
            aToolSpeed.addView(aSpeedTxt);
            aToolFmt = vodBtn(Ico.FRAME, mt("format", "Bildformat"), 0, 46, 22, () -> openMenuDirect(2));
            android.widget.LinearLayout gear = vodBtn(Ico.GEAR, mt("settingsA", "Einstellungen"), 0, 46, 22, () -> openMenu(-1));
            for (android.widget.LinearLayout b : new android.widget.LinearLayout[] { aToolSubs, aToolAudio, aToolSpeed, aToolFmt, gear }) {
                android.widget.LinearLayout.LayoutParams lpb = new android.widget.LinearLayout.LayoutParams(dp(46), dp(46));
                if (tools.getChildCount() > 0) lpb.setMarginStart(dp(12));
                tools.addView(b, lpb);
            }
        }
        aMeta = text(13, 0xFFD6D6DE, false);
        android.widget.LinearLayout.LayoutParams lm = new android.widget.LinearLayout.LayoutParams(-1, -2);
        lm.topMargin = dp(6);
        col.addView(aMeta, lm);

        if (live) {
            // Zeitleiste wie im Film-Player: ein Lila, weißer Punkt, Beginn und Ende darunter (Erays Wahl 2, 12.12.2026)
            aBarRow = new android.widget.LinearLayout(this);
            aBarRow.setOrientation(android.widget.LinearLayout.VERTICAL);
            android.widget.LinearLayout track = new android.widget.LinearLayout(this);
            track.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            track.setGravity(Gravity.CENTER_VERTICAL);
            aFill = new View(this);
            GradientDrawable fl = new GradientDrawable();
            fl.setColor(P_ACCENT);
            fl.setCornerRadius(dp(3));
            aFill.setBackground(fl);
            View knob = new View(this);
            GradientDrawable kn = new GradientDrawable();
            kn.setShape(GradientDrawable.OVAL);
            kn.setColor(Color.WHITE);
            kn.setStroke(dp(1), 0x33000000);
            knob.setBackground(kn);
            aRest = new View(this);
            GradientDrawable rs = new GradientDrawable();
            rs.setColor(0x38FFFFFF);
            rs.setCornerRadius(dp(3));
            aRest.setBackground(rs);
            track.addView(aFill, new android.widget.LinearLayout.LayoutParams(0, dp(6), 0f));
            android.widget.LinearLayout.LayoutParams lk = new android.widget.LinearLayout.LayoutParams(dp(16), dp(16));
            lk.setMargins(-dp(8), 0, -dp(8), 0);
            track.addView(knob, lk);
            track.addView(aRest, new android.widget.LinearLayout.LayoutParams(0, dp(6), 1f));
            aBarRow.addView(track, new android.widget.LinearLayout.LayoutParams(-1, dp(20)));
            FrameLayout times = new FrameLayout(this);
            aStart = text(14, Color.WHITE, true);
            aEnd = text(14, Color.WHITE, true);
            times.addView(aStart, new FrameLayout.LayoutParams(-2, -2, Gravity.START | Gravity.CENTER_VERTICAL));
            times.addView(aEnd, new FrameLayout.LayoutParams(-2, -2, Gravity.END | Gravity.CENTER_VERTICAL));
            android.widget.LinearLayout.LayoutParams ltm = new android.widget.LinearLayout.LayoutParams(-1, -2);
            ltm.topMargin = dp(4);
            aBarRow.addView(times, ltm);
            android.widget.LinearLayout.LayoutParams lb = new android.widget.LinearLayout.LayoutParams(-1, -2);
            lb.topMargin = dp(14);
            col.addView(aBarRow, lb);
            aTrack = track;
            if (!live) {
                // Zeitleiste mit der Fernbedienung anwählbar (Erays Wunsch 12.12.2026): Hoch aus den Knöpfen → Leiste,
                // dann Links/Rechts = Stelle wählen, OK = springen. Gewählt: heller Rahmen, dickere weiße Leiste.
                aBarRow.setFocusable(true);
                aBarRow.setPadding(dp(10), dp(8), dp(10), dp(8));
                StateListDrawable bst = new StateListDrawable();
                GradientDrawable bon = new GradientDrawable();
                bon.setColor(0x26FFFFFF);
                bon.setCornerRadius(dp(100));
                bon.setStroke(dp(2), P_LIGHT);
                bst.addState(new int[] { android.R.attr.state_focused }, bon);
                bst.addState(new int[] {}, new GradientDrawable());
                aBarRow.setBackground(bst);
                aBarRow.setOnFocusChangeListener((v, f) -> {
                    android.view.ViewGroup.LayoutParams tl = aTrack.getLayoutParams();
                    tl.height = dp(f ? 8 : 4);
                    aTrack.setLayoutParams(tl);
                });
            }

            android.widget.LinearLayout bottom = new android.widget.LinearLayout(this);
            bottom.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            bottom.setGravity(Gravity.BOTTOM);
            android.widget.LinearLayout.LayoutParams lbo = new android.widget.LinearLayout.LayoutParams(-1, -2);
            lbo.topMargin = dp(16);
            col.addView(bottom, lbo);
            aRow = new android.widget.LinearLayout(this);
            aRow.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            aRow.setGravity(Gravity.CENTER_VERTICAL);
            bottom.addView(aRow, new android.widget.LinearLayout.LayoutParams(-2, -2));
            bottom.addView(new View(this), new android.widget.LinearLayout.LayoutParams(0, 1, 1f));
            aRight = new android.widget.LinearLayout(this);
            aRight.setOrientation(android.widget.LinearLayout.VERTICAL);
            aRight.setGravity(Gravity.END);
            aNextLbl = text(9, 0xFFB9B9C4, true);
            aNextLbl.setLetterSpacing(0.1f);
            aNextVal = text(13, 0xFFE8E8EE, true);
            aNextVal.setMaxWidth(getResources().getDisplayMetrics().widthPixels * 28 / 100);
            aRight.addView(aNextLbl);
            aRight.addView(aNextVal);
            bottom.addView(aRight, new android.widget.LinearLayout.LayoutParams(-2, -2));

            aPause = pillA(Ico.PAUSE, mt("pause", "Pause"), false, () -> {
                if (player == null) return;
                if (player.getPlayWhenReady()) player.pause(); else player.play();
                paintPause();
                view.showController();
            });
            // Filme/Folgen: 10 Sek. zurück · Pause · 10 Sek. vor (Erays Wunsch 11.12.2026: „10 Sek. vor und zurück unten, zum Drücken“)
            if (!live) addToRow(roundA(Ico.REW10, mt("rew10", "10 Sekunden zurück"), () -> seekNow(-10000)));
            addToRow(aPause);
            if (!live) addToRow(roundA(Ico.FWD10, mt("fwd10", "10 Sekunden vor"), () -> seekNow(10000)));
            // Filme/Folgen: Tonspur, Untertitel und Bildformat direkt als Knöpfe mit aktuellem Wert (Erays Wunsch 12.12.2026)
            if (!live) {
                aAudioBtn = pillA(Ico.SPEAKER, mt("audio", "Tonspur"), false, () -> openMenuDirect(0)); addToRow(aAudioBtn);
                aSubsBtn = pillA(Ico.CC, mt("subs", "Untertitel"), false, () -> openMenuDirect(1)); addToRow(aSubsBtn);
                aFmtBtn = pillA(Ico.FRAME, mt("format", "Bildformat"), false, () -> openMenuDirect(2)); addToRow(aFmtBtn);
            }
            if (live && urls.size() > 1) addToRow(pillA(Ico.LIST, mt("channels", "Senderliste"), false, () -> openList(0)));
            if (live) { aRecentBtn = pillA(Ico.RECENT, mt("recent", "Zuletzt gesehen"), false, () -> openList(1)); addToRow(aRecentBtn); }
            if (favOk) { aFavBtn = roundA(Ico.HEART, mt("fav", "Merken"), this::toggleFav); addToRow(aFavBtn); }
            addToRow(roundA(Ico.GEAR, mt("settingsA", "Einstellungen"), () -> openMenu(-1)));
        } else {
            // ---- Filme/Folgen im neuen Aussehen (Erays Entwurf 12.12.2026) ----
            // Zeitleiste über die ganze Breite mit weißem Punkt; darunter links die Stelle, Mitte Auflösung, rechts die Länge
            aBarRow = new android.widget.LinearLayout(this);
            aBarRow.setOrientation(android.widget.LinearLayout.VERTICAL);
            android.widget.LinearLayout track = new android.widget.LinearLayout(this);
            track.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            track.setGravity(Gravity.CENTER_VERTICAL);
            aFill = new View(this);
            GradientDrawable fl = new GradientDrawable();
            fl.setColor(P_ACCENT);
            fl.setCornerRadius(dp(4));
            aFill.setBackground(fl);
            aKnob = new View(this);
            GradientDrawable kn = new GradientDrawable();
            kn.setShape(GradientDrawable.OVAL);
            kn.setColor(Color.WHITE);
            kn.setStroke(dp(1), 0x33000000);
            aKnob.setBackground(kn);
            aRest = new View(this);
            GradientDrawable rs = new GradientDrawable();
            rs.setColor(0x38FFFFFF);
            rs.setCornerRadius(dp(4));
            aRest.setBackground(rs);
            track.addView(aFill, new android.widget.LinearLayout.LayoutParams(0, dp(5), 0f));
            android.widget.LinearLayout.LayoutParams lk = new android.widget.LinearLayout.LayoutParams(dp(18), dp(18));
            lk.setMargins(-dp(9), 0, -dp(9), 0);
            track.addView(aKnob, lk);
            track.addView(aRest, new android.widget.LinearLayout.LayoutParams(0, dp(5), 1f));
            aBarRow.addView(track, new android.widget.LinearLayout.LayoutParams(-1, dp(24)));
            FrameLayout times = new FrameLayout(this);
            aStart = text(14, Color.WHITE, true);
            aEnd = text(14, Color.WHITE, true);
            aQ = text(12, 0x8CFFFFFF, true);
            times.addView(aStart, new FrameLayout.LayoutParams(-2, -2, Gravity.START | Gravity.CENTER_VERTICAL));
            times.addView(aQ, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
            times.addView(aEnd, new FrameLayout.LayoutParams(-2, -2, Gravity.END | Gravity.CENTER_VERTICAL));
            android.widget.LinearLayout.LayoutParams ltm = new android.widget.LinearLayout.LayoutParams(-1, -2);
            ltm.topMargin = dp(4);
            aBarRow.addView(times, ltm);
            android.widget.LinearLayout.LayoutParams lb = new android.widget.LinearLayout.LayoutParams(-1, -2);
            lb.topMargin = dp(14);
            col.addView(aBarRow, lb);
            aTrack = track;
            // Zeitleiste mit der Fernbedienung anwählbar: Rahmen, Punkt größer; Links/Rechts wählt die Stelle, OK springt
            aBarRow.setFocusable(true);
            aBarRow.setPadding(dp(10), dp(4), dp(10), dp(4));
            StateListDrawable bst = new StateListDrawable();
            GradientDrawable bon = new GradientDrawable();
            bon.setColor(0x1FFFFFFF);
            bon.setCornerRadius(dp(14));
            bon.setStroke(dp(2), P_LIGHT);
            bst.addState(new int[] { android.R.attr.state_focused }, bon);
            bst.addState(new int[] {}, new GradientDrawable());
            aBarRow.setBackground(bst);
            aBarRow.setOnFocusChangeListener((v, f) -> { aKnob.setScaleX(f ? 1.35f : 1f); aKnob.setScaleY(f ? 1.35f : 1f); });

            // unten: links Folgen (Serien) und Details · Mitte ⟲10 · Pause · 10⟳ · rechts frei (dort sitzt „Nächste Folge“)
            aRow = new android.widget.LinearLayout(this);
            aRow.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            aRow.setGravity(Gravity.CENTER_VERTICAL);
            android.widget.LinearLayout left = new android.widget.LinearLayout(this);
            left.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
            android.widget.LinearLayout mid = new android.widget.LinearLayout(this);
            mid.setGravity(Gravity.CENTER);
            aRow.addView(left, new android.widget.LinearLayout.LayoutParams(0, -2, 1f));
            aRow.addView(mid, new android.widget.LinearLayout.LayoutParams(-2, -2));
            aRow.addView(new View(this), new android.widget.LinearLayout.LayoutParams(0, 1, 1f));
            android.widget.LinearLayout.LayoutParams lro = new android.widget.LinearLayout.LayoutParams(-1, -2);
            lro.topMargin = dp(14);
            col.addView(aRow, lro);
            aRight = new android.widget.LinearLayout(this);   // bei Filmen ohne Inhalt (nur damit paintOsdA nichts anders machen muss)
            aRight.setVisibility(View.GONE);
            if (urls.size() > 1) {
                android.widget.LinearLayout eps = pillA(Ico.LIST, mt("episodes", "Folgen"), false, () -> openList(0));
                left.addView(eps, new android.widget.LinearLayout.LayoutParams(-2, dp(40)));
            }
            android.widget.LinearLayout det = pillA(Ico.INFO, mt("details", "Details"), false, this::openDetails);
            android.widget.LinearLayout.LayoutParams ldt = new android.widget.LinearLayout.LayoutParams(-2, dp(40));
            if (left.getChildCount() > 0) ldt.setMarginStart(dp(12));
            left.addView(det, ldt);
            android.widget.LinearLayout rew = vodBtn(Ico.REW10, mt("rew10", "10 Sekunden zurück"), 1, 52, 32, () -> seekNow(-10000));
            aPause = vodBtn(Ico.PAUSE, mt("pause", "Pause"), 2, 70, 28, () -> {
                if (player == null) return;
                if (player.getPlayWhenReady()) player.pause(); else player.play();
                paintPause();
                view.showController();
            });
            android.widget.LinearLayout fwd = vodBtn(Ico.FWD10, mt("fwd10", "10 Sekunden vor"), 1, 52, 32, () -> seekNow(10000));
            android.widget.LinearLayout.LayoutParams lmr = new android.widget.LinearLayout.LayoutParams(dp(52), dp(52));
            mid.addView(rew, lmr);
            android.widget.LinearLayout.LayoutParams lmp = new android.widget.LinearLayout.LayoutParams(dp(70), dp(70));
            lmp.setMargins(dp(30), 0, dp(30), 0);
            mid.addView(aPause, lmp);
            mid.addView(fwd, new android.widget.LinearLayout.LayoutParams(dp(52), dp(52)));

            // „Nächste Folge“ unten rechts – liegt auf der Grundebene, damit es kurz vor Ende auch ohne Bedienung sichtbar ist
            if (urls.size() > 1) {
                aNextFab = vodBtn(Ico.SKIP, mt("nextEp", "Nächste Folge"), 2, 60, 22, this::playNextEp);
                aFabTxt = text(16, Color.WHITE, true);
                aFabTxt.setVisibility(View.GONE);
                android.widget.LinearLayout.LayoutParams lft = new android.widget.LinearLayout.LayoutParams(-2, -2);
                lft.setMarginStart(dp(10));
                aNextFab.addView(aFabTxt, lft);
                aNextFab.setVisibility(View.GONE);
                FrameLayout.LayoutParams lnf = new FrameLayout.LayoutParams(-2, dp(60), Gravity.BOTTOM | Gravity.END);
                lnf.setMargins(0, 0, dp(48), dp(36));
                root.addView(aNextFab, lnf);
            }
            handler.postDelayed(vodTick, 1000);
        }
        root.addView(osdA, new FrameLayout.LayoutParams(-1, -1));
    }

    /* Knöpfe im Film-/Folgen-Player: rund aus Glas, Pause weiß, markiert lila (Erays Wahl 2 und B, 12.12.2026).
       style 1 = ⟲10 / 10⟳ (Symbol etwas kleiner), 0 und 2 = übrige Knöpfe. */
    private android.widget.LinearLayout vodBtn(int ico, String label, int style, int sizeDp, int iconDp, final Runnable onClick) {
        final android.widget.LinearLayout b = new android.widget.LinearLayout(this);
        b.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        b.setGravity(Gravity.CENTER);
        b.setFocusable(true);
        b.setClickable(true);
        b.setContentDescription(label);
        // seit Erays Wahl 2 (12.12.2026) alle rund aus Glas; der Hauptknopf (Pause) weiß
        final boolean main = ico == Ico.PAUSE || ico == Ico.PLAY;
        b.setBackground(glassBg(main, 100));
        final Ico ic = ico >= 0 ? new Ico(this, ico) : null;
        if (ic != null) {
            ic.setColor(glassInk(main, false));
            int isz = style == 1 ? Math.min(iconDp, 26) : iconDp;
            b.addView(ic, new android.widget.LinearLayout.LayoutParams(dp(isz), dp(isz)));
        }
        if (style == 2 && ico == Ico.SKIP) b.setPadding(dp(19), 0, dp(19), 0);
        b.setOnFocusChangeListener((v, f) -> {
            int c = glassInk(main, f);
            if (ic != null) ic.setColor(c);
            for (int i = 0; i < b.getChildCount(); i++) if (b.getChildAt(i) instanceof TextView) ((TextView) b.getChildAt(i)).setTextColor(c);
        });
        b.setOnClickListener(v -> onClick.run());
        if (ico == Ico.PAUSE || ico == Ico.PLAY) { aPauseIco = ic; aPauseTxt = null; }
        return b;
    }

    /* Details zum Film bzw. zur Folge (Erays Entwurf 12.12.2026): im Fenster rechts – Titel, Jahr · Genre · Bewertung,
       Inhalt, Regie, Darsteller. Die Daten gibt die App mit (head, se, meta, plot, director, cast). */
    private void openDetails() {
        if (player == null || listLayer == null) return;
        view.hideController();
        listPanel.removeAllViews();
        int i = player.getCurrentMediaItemIndex();
        JSONObject o = itemsArr != null ? itemsArr.optJSONObject(i) : null;
        String head = o != null ? o.optString("head", "") : "";
        listPanel.addView(menuHead(head.length() > 0 ? head : (i < titles.size() ? titles.get(i) : "")));
        if (o != null) {
            String ep = o.optString("ep", ""), se = o.optString("se", "");
            if (ep.length() > 0 || se.length() > 0) detailText((se.length() > 0 ? se + (ep.length() > 0 ? " · " : "") : "") + ep, 18, Color.WHITE, true);
            String meta = o.optString("meta", "");
            if (meta.length() > 0) detailText(meta, 13, 0xB3FFFFFF, false);
            String plot = o.optString("plot", "");
            if (plot.length() > 0) detailText(plot, 14, 0xD9FFFFFF, false);
            String dir = o.optString("director", "");
            if (dir.length() > 0) detailText(mt("director", "Regie") + ": " + dir, 13, 0xCCFFFFFF, false);
            String cast = o.optString("cast", "");
            if (cast.length() > 0) {
                detailText(mt("cast", "Darsteller").toUpperCase(appLocale), 11, 0xFFC4B5FD, true);
                detailText(cast, 14, Color.WHITE, false);
            }
            if (plot.length() == 0 && cast.length() == 0 && meta.length() == 0) detailText(mt("noDetails", "Keine weiteren Angaben vom Anbieter."), 13, 0xB3FFFFFF, false);
        }
        View close = menuRow(mt("close", "Schließen"), null, true, null, () -> { closeList(); if (view != null) view.showController(); });
        listPanel.addView(close);
        int w = getResources().getDisplayMetrics().widthPixels;
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(w * 36 / 100, -2, Gravity.END | Gravity.CENTER_VERTICAL);
        lp.setMargins(0, dp(28), dp(40), dp(28));
        listScroll.setLayoutParams(lp);
        listLayer.setVisibility(View.VISIBLE);
        listLayer.bringToFront();
        listFocus = close;
        close.requestFocus();
        focusPanelSoon();
    }
    private void detailText(String t, int sp, int color, boolean bold) {
        TextView v = text(sp, color, bold);
        v.setText(t);
        v.setSingleLine(false);
        v.setLineSpacing(0, 1.15f);
        android.widget.LinearLayout.LayoutParams l = new android.widget.LinearLayout.LayoutParams(-1, -2);
        l.setMargins(dp(16), dp(8), dp(16), 0);
        listPanel.addView(v, l);
    }

    /* Nächste Folge: sofort (Knopf) */
    private void playNextEp() {
        fabReset();
        if (player != null && player.hasNextMediaItem()) { player.seekToNextMediaItem(); player.play(); }
    }
    private void fabReset() {
        fabBig = false; fabLeft = -1; fabNo = false;
        paintFab();
    }
    private void paintFab() {
        if (aNextFab == null) return;
        boolean has = player != null && player.hasNextMediaItem();
        boolean show = has && (osd || fabBig);
        aNextFab.setVisibility(show ? View.VISIBLE : View.GONE);
        if (!show) return;
        String nx = "";
        if (player != null) {
            int ni = player.getCurrentMediaItemIndex() + 1;
            JSONObject o = itemsArr != null ? itemsArr.optJSONObject(ni) : null;
            if (o != null) nx = o.optString("se", "");
        }
        if (fabBig) {
            aFabTxt.setText((fabLeft >= 0 ? mt("nextIn", "Nächste Folge in {0}").replace("{0}", String.valueOf(fabLeft)) : mt("nextEp", "Nächste Folge")) + (nx.length() > 0 ? " · " + nx : ""));
            aFabTxt.setVisibility(View.VISIBLE);
        } else {
            aFabTxt.setVisibility(View.GONE);
        }
        if (fabBgBig != fabBig) { fabBgBig = fabBig; aNextFab.setBackground(fabBg(fabBig)); }
        aNextFab.bringToFront();
    }
    /* Film/Folge: jede Sekunde – kurz vor Ende „Nächste Folge“ groß mit Countdown (10 Sek.), dann weiter */
    private final Runnable vodTick = new Runnable() {
        @Override
        public void run() {
            if (isFinishing() || live) return;
            try {
                if (player != null && aNextFab != null && player.hasNextMediaItem()) {
                    long d = player.getDuration(), pos = player.getCurrentPosition();
                    if (d != C.TIME_UNSET && d > 0) {
                        long rem = (d - pos) / 1000;
                        if (rem > 45) { if (fabBig || fabNo) { fabBig = false; fabNo = false; fabLeft = -1; restoreFabBg(); } }
                        else if (rem <= 40 && !fabBig && !fabNo) {
                            fabBig = true;
                            boolean auto = getIntent().getBooleanExtra("autoNext", true);
                            fabLeft = auto ? 10 : -1;
                            if (!osd) aNextFab.post(() -> aNextFab.requestFocus());
                        } else if (fabBig && fabLeft > 0 && player.getPlayWhenReady()) {
                            fabLeft--;
                            if (fabLeft == 0) { playNextEp(); restoreFabBg(); }
                        }
                    }
                }
                paintFab();
            } catch (Throwable ignored) { }
            handler.postDelayed(this, 1000);
        }
    };
    private boolean fabBgBig = false;
    private void restoreFabBg() { paintFab(); }
    /* klein: lila Ring; groß (kurz vor Ende): lila gefüllt; gewählt jeweils weiß */
    private StateListDrawable fabBg(boolean big) {
        StateListDrawable st = new StateListDrawable();
        GradientDrawable on = new GradientDrawable(); on.setColor(P_STRONG); on.setCornerRadius(dp(100)); if (big) on.setStroke(dp(3), Color.WHITE);
        GradientDrawable off = new GradientDrawable(); off.setCornerRadius(dp(100));
        if (big) off.setColor(P_STRONG); else { off.setColor(0x24FFFFFF); off.setStroke(dp(1), 0x33FFFFFF); }
        st.addState(new int[] { android.R.attr.state_focused }, on);
        st.addState(new int[] { android.R.attr.state_pressed }, on);
        st.addState(new int[] {}, off);
        return st;
    }

    private android.widget.LinearLayout roundA(int ico, String label, Runnable onClick) {
        return pillA(ico, label, true, onClick);
    }

    private void addToRow(android.widget.LinearLayout b) {
        boolean round = b.getChildCount() == 1;
        android.widget.LinearLayout.LayoutParams lp = new android.widget.LinearLayout.LayoutParams(round ? dp(34) : -2, dp(34));
        if (aRow.getChildCount() > 0) lp.setMarginStart(dp(9));
        aRow.addView(b, lp);
    }

    private void showOsdA() {
        if (osdA == null) return;
        handler.removeCallbacks(hidePeek);
        peek = false;
        aRow.setVisibility(View.VISIBLE);
        paintOsdA();
        osdA.setVisibility(View.VISIBLE);
        osdA.bringToFront();
        if (menuLayer != null && menuOpen()) menuLayer.bringToFront();
        View f = getCurrentFocus();
        // Rad oder Liste offen: die Markierung bleibt dort
        if (!menuOpen() && !listOpen() && (f == null || !isInside(f, osdA))) aPause.requestFocus();
        handler.removeCallbacks(osdTick);
        handler.postDelayed(osdTick, 1000);
    }

    /* Beim Öffnen und Umschalten (statt des alten Sender-Banners, Erays Wunsch 17.11.2026): dieselbe Ebene kurz ohne
       Knöpfe. Die Bedienleiste bleibt zu – Hoch/Runter schaltet also weiter um, OK oder ein Pfeil holt die Knöpfe. */
    private void showPeek() {
        if (osdA == null || isFinishing()) return;
        if (osd) { paintOsdA(); return; }
        if (menuOpen() || listOpen()) return;
        aRow.setVisibility(View.INVISIBLE);
        paintOsdA();
        osdA.setVisibility(View.VISIBLE);
        osdA.bringToFront();
        peek = true;
        handler.removeCallbacks(hidePeek);
        handler.postDelayed(hidePeek, 4000);
    }

    /* Herz: merken bzw. entfernen; die App erfährt es beim Schließen (favAdd/favDel) */
    private void toggleFav() {
        if (player == null) return;
        Integer i = player.getCurrentMediaItemIndex();
        if (!favs.remove(i)) favs.add(i);
        paintFav();
        if (view != null) view.showController();   // Ausblende-Zeit neu starten
    }

    private void paintFav() {
        if (aFavIco == null || aFavBtn == null || player == null) return;
        boolean on = favs.contains(player.getCurrentMediaItemIndex());
        aFavIco.setKind(on ? Ico.HEART_FILL : Ico.HEART);
        aFavBtn.setContentDescription(on ? mt("faved", "Gemerkt") : mt("fav", "Merken"));
    }

    private static boolean isInside(View v, View parent) {
        for (Object p = v; p instanceof View; p = ((View) p).getParent()) if (p == parent) return true;
        return false;
    }

    /* Laufende und nächste Sendung eines Senders aus den mitgegebenen Programmdaten */
    private JSONArray[] curNext(int i, long now) {
        JSONArray ep = live && i >= 0 && i < epgs.size() ? epgs.get(i) : null;
        JSONArray cur = null, next = null;
        if (ep != null) {
            for (int k = 0; k < ep.length(); k++) {
                JSONArray e = ep.optJSONArray(k);
                if (e == null) continue;
                long s = e.optLong(1), en = e.optLong(2);
                if (cur == null && s <= now && en > now) cur = e;
                else if (cur != null && s >= cur.optLong(2) - 1) { next = e; break; }
            }
        }
        return new JSONArray[] { cur, next };
    }

    private void setBarA(float pct) {
        pct = Math.max(0f, Math.min(1f, pct));
        ((android.widget.LinearLayout.LayoutParams) aFill.getLayoutParams()).weight = pct;
        ((android.widget.LinearLayout.LayoutParams) aRest.getLayoutParams()).weight = 1f - pct;
        aFill.requestLayout();
    }

    private static String clockTime(long ms) {
        long t = Math.max(0, ms / 1000L), h = t / 3600, m = (t % 3600) / 60, s = t % 60;
        return h > 0 ? String.format(java.util.Locale.ROOT, "%d:%02d:%02d", h, m, s) : String.format(java.util.Locale.ROOT, "%d:%02d", m, s);
    }

    private void paintOsdA() {
        if (osdA == null || player == null) return;
        int i = player.getCurrentMediaItemIndex();
        if (i < 0 || i >= titles.size()) return;
        long now = System.currentTimeMillis() / 1000L;
        aClock.setText(hhmm(now));
        String name = i < names.size() && names.get(i).length() > 0 ? names.get(i) : titles.get(i);
        if (live) {
            String num = i < nums.size() ? nums.get(i) : "";
            aKick.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            aKick.setLetterSpacing(0f);
            aKick.setTextColor(Color.WHITE);
            aKick.setText(num.length() > 0 ? num + " · " + name : name);
            // Senderlogo: aus dem Zwischenspeicher oder im Hintergrund laden (ohne Logo: kein leerer Kasten)
            String logo = i < logos.size() ? logos.get(i) : "";
            Bitmap lb = logo.length() > 0 ? logoCache.get(logo) : null;
            aLogo.setTag(logo);
            aLogo.setImageBitmap(lb);
            aLogoBox.setVisibility(lb != null ? View.VISIBLE : View.GONE);
            if (lb == null && logo.startsWith("http")) loadLogo(logo);
            JSONArray[] cn = curNext(i, now);
            JSONArray cur = cn[0], next = cn[1];
            if (cur != null) {
                long s = cur.optLong(1), en = cur.optLong(2);
                aKick.setVisibility(View.VISIBLE);
                aTitle.setText(cur.optString(0));
                String left = en > now ? "  ·  " + mt("left", "noch {0} Min.").replace("{0}", String.valueOf(Math.max(1, Math.round((en - now) / 60f)))) : "";
                aMeta.setText(hhmm(s) + " – " + hhmm(en) + left);
                aMeta.setVisibility(View.VISIBLE);
                aStart.setText(hhmm(s));
                aEnd.setText(hhmm(en));
                setBarA(en > s ? (now - s) / (float) (en - s) : 0f);
                aBarRow.setVisibility(View.VISIBLE);
            } else {
                // ohne Programmdaten: nur der Sendername groß
                aKick.setVisibility(View.GONE);
                aTitle.setText(num.length() > 0 ? num + " · " + name : name);
                aMeta.setVisibility(View.GONE);
                aBarRow.setVisibility(View.GONE);
            }
            if (next != null) {
                String lbl = mt("nextUp", "Als Nächstes").toUpperCase(appLocale);
                android.text.SpannableString sp = new android.text.SpannableString(lbl + "  ·  " + hhmm(next.optLong(1)));
                sp.setSpan(new android.text.style.ForegroundColorSpan(0xFFC4B5FD), 0, lbl.length(), android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                aNextLbl.setText(sp);
                aNextVal.setText(next.optString(0));
                aRight.setVisibility(View.VISIBLE);
            } else aRight.setVisibility(View.GONE);
            if (aRecentBtn != null) {
                boolean any = false;
                for (Integer r : recentIdx) if (r != i) { any = true; break; }
                aRecentBtn.setVisibility(any ? View.VISIBLE : View.GONE);
            }
        } else {
            aKick.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
            aKick.setLetterSpacing(0.1f);
            aKick.setTextColor(0xFFC9C9D3);
            aKick.setText((urls.size() > 1 ? mt("series", "Serie") : mt("film", "Film")).toUpperCase(appLocale));
            aKick.setVisibility(View.VISIBLE);
            // Titel groß (Serie bzw. Film), darunter „S3 E1 · Name der Folge“ (Erays Entwurf 12.12.2026)
            JSONObject io = itemsArr != null ? itemsArr.optJSONObject(i) : null;
            String head = io != null ? io.optString("head", "") : "";
            aTitle.setText(head.length() > 0 ? head : name);
            if (aSub != null) {
                String se = io != null ? io.optString("se", "") : "", ep = io != null ? io.optString("ep", "") : "";
                String sub = se + (ep.length() > 0 ? (se.length() > 0 ? "  ·  " : "") + ep : "");
                aSub.setText(sub);
                aSub.setVisibility(sub.length() > 0 ? View.VISIBLE : View.GONE);
            }
            if (aSpeedTxt != null && player != null) aSpeedTxt.setText(String.valueOf(player.getPlaybackParameters().speed).replace(".", ",") + "x");
            aMeta.setVisibility(View.GONE);
            aRight.setVisibility(View.GONE);
            aLogoBox.setVisibility(View.GONE);
            paintBar();
            paintSetBtns();
        }
        paintPause();
        paintFav();
    }

    /* Knöpfe Tonspur / Untertitel / Bildformat mit dem, was gerade gewählt ist; ohne Auswahl ausgeblendet */
    private void paintSetBtns() {
        if (aAudioBtn == null || player == null) return;
        boolean subsOff = player.getTrackSelectionParameters().disabledTrackTypes.contains(C.TRACK_TYPE_TEXT);
        setPillText(aAudioBtn, mt("audio", "Tonspur") + "  ·  " + selectedName(C.TRACK_TYPE_AUDIO, mt("auto", "Automatisch")));
        aAudioBtn.setVisibility(tracksOf(C.TRACK_TYPE_AUDIO).size() > 1 ? View.VISIBLE : View.GONE);
        setPillText(aSubsBtn, mt("subs", "Untertitel") + "  ·  " + (subsOff ? mt("off", "Aus") : selectedName(C.TRACK_TYPE_TEXT, mt("off", "Aus"))));
        aSubsBtn.setVisibility(tracksOf(C.TRACK_TYPE_TEXT).isEmpty() ? View.GONE : View.VISIBLE);
        int rm = view.getResizeMode(), ri = 0;
        for (int i = 0; i < RESIZE.length; i++) if (RESIZE[i] == rm) ri = i;
        setPillText(aFmtBtn, mt("format", "Bildformat") + "  ·  " + resizeNames()[ri]);
    }
    private static void setPillText(android.widget.LinearLayout b, String t) {
        if (b != null && b.getChildCount() > 1 && b.getChildAt(1) instanceof TextView) ((TextView) b.getChildAt(1)).setText(t);
    }
    /* Knopf unten öffnet gleich die passende Auswahl; nach der Wahl geht es zurück zum Knopf (nicht ins Menü) */
    private void openMenuDirect(int kind) {
        menuDirect = true;
        openMenu(kind);
    }
    private void backToSetBtn(int kind) {
        menuDirect = false;
        closeMenu();
        if (view != null) view.showController();
        paintSetBtns();
        android.widget.LinearLayout b = kind == 0 ? (aToolAudio != null ? aToolAudio : aAudioBtn) : kind == 1 ? (aToolSubs != null ? aToolSubs : aSubsBtn)
            : kind == 3 ? aToolSpeed : (aToolFmt != null ? aToolFmt : aFmtBtn);
        if (aSpeedTxt != null && player != null) aSpeedTxt.setText(String.valueOf(player.getPlaybackParameters().speed).replace(".", ",") + "x");
        if (b != null && b.getVisibility() == View.VISIBLE) b.requestFocus();
    }

    private void paintBar() {
        if (player == null || live || aBarRow == null) return;
        long d = player.getDuration(), pos = scrubTo >= 0 ? scrubTo : player.getCurrentPosition();
        if (d == C.TIME_UNSET || d <= 0) { aBarRow.setVisibility(View.INVISIBLE); return; }
        aBarRow.setVisibility(View.VISIBLE);
        aStart.setText(clockTime(pos));
        // neues Aussehen: rechts die ganze Länge, in der Mitte die Auflösung
        aEnd.setText(aQ != null ? clockTime(d) : "−" + clockTime(d - pos));
        if (aQ != null) {
            Format vf = player.getVideoFormat();
            if (vf != null && vf.height > 0) {
                int hh = vf.height;
                aQ.setText((hh >= 2000 ? "4K" : hh >= 1400 ? "1440p" : hh >= 1000 ? "1080p" : hh >= 700 ? "720p" : hh + "p") + "  ·  " + vf.width + "×" + hh);
            } else aQ.setText("");
        }
        setBarA(pos / (float) d);
    }

    private void paintPause() {
        if (aPauseIco == null || player == null) return;
        boolean playing = player.getPlayWhenReady();
        aPauseIco.setKind(playing ? Ico.PAUSE : Ico.PLAY);
        if (aPauseTxt != null) aPauseTxt.setText(playing ? mt("pause", "Pause") : mt("play", "Abspielen"));
        if (aPause != null) aPause.setContentDescription(playing ? mt("pause", "Pause") : mt("play", "Abspielen"));
    }

    /* Senderliste (alle mitgegebenen Sender, links) und „Zuletzt gesehen“ (höchstens 5, rechts in der Mitte) */
    private boolean listOpen() { return listLayer != null && listLayer.getVisibility() == View.VISIBLE; }

    private void buildList(FrameLayout root) {
        listLayer = new FrameLayout(this);
        listLayer.setVisibility(View.GONE);
        listScroll = new ScrollView(this);
        listScroll.setVerticalScrollBarEnabled(false);
        listScroll.setClipToPadding(false);
        listPanel = menuPanel();
        listScroll.addView(listPanel, new FrameLayout.LayoutParams(-1, -2));
        listLayer.addView(listScroll, new FrameLayout.LayoutParams(-2, -2));
        root.addView(listLayer, new FrameLayout.LayoutParams(-1, -1));
    }

    private void openList(int kind) {
        if (player == null || listLayer == null) return;
        view.hideController();
        listPanel.removeAllViews();
        int cur = player.getCurrentMediaItemIndex();
        listPanel.addView(menuHead(kind == 0 ? (live ? mt("channels", "Senderliste") : mt("episodes", "Folgen")) : mt("recent", "Zuletzt gesehen")));
        List<Integer> idx = new ArrayList<>();
        if (kind == 0) { for (int i = 0; i < urls.size(); i++) idx.add(i); }
        else { idx.add(cur); for (Integer r : recentIdx) if (r != cur && !idx.contains(r) && idx.size() < 5) idx.add(r); }
        long now = System.currentTimeMillis() / 1000L;
        View focus = null;
        for (final Integer i : idx) {
            String nm = i < names.size() && names.get(i).length() > 0 ? names.get(i) : titles.get(i);
            String num = i < nums.size() ? nums.get(i) : "";
            JSONArray c = curNext(i, now)[0];
            String sub = c != null ? c.optString(0) : "";
            if (i == cur) sub = mt("now", "Jetzt") + (sub.length() > 0 ? " · " + sub : "");
            View row = menuRow((num.length() > 0 ? num + " · " : "") + nm, sub, true, null, () -> { closeList(); jumpTo(i); });
            listPanel.addView(row);
            if (i == cur) focus = row;
        }
        int w = getResources().getDisplayMetrics().widthPixels;
        FrameLayout.LayoutParams lp;
        if (kind == 0) { lp = new FrameLayout.LayoutParams(w * 30 / 100, -1, Gravity.START); lp.setMargins(dp(40), dp(28), 0, dp(28)); }
        else { lp = new FrameLayout.LayoutParams(w * 30 / 100, -2, Gravity.END | Gravity.CENTER_VERTICAL); lp.setMargins(0, 0, dp(40), 0); }
        listScroll.setLayoutParams(lp);
        listLayer.setVisibility(View.VISIBLE);
        listLayer.bringToFront();
        final View f = focus != null ? focus : (listPanel.getChildCount() > 1 ? listPanel.getChildAt(1) : null);
        listFocus = f;
        if (f != null) {
            f.requestFocus();
            f.post(() -> listScroll.smoothScrollTo(0, Math.max(0, f.getTop() - dp(120))));
        }
        focusPanelSoon();
    }

    /* Rad bzw. Liste offen: die Markierung sicher hineinsetzen. Beim ersten Öffnen ging sie verloren (Gerätetest
       17.11.2026, Fire TV Stick): Die Bedienleiste blendet sich gerade aus und gab den Fokus an die Bildfläche ab –
       das Fenster war dann offen, aber nicht bedienbar, und Hoch/Runter holte die Bedienleiste zurück. */
    private void focusPanel() {
        View f = getCurrentFocus();
        if (menuOpen()) {
            if (f != null && isInside(f, menuLayer)) return;
            if (menuSub.getVisibility() == View.VISIBLE) {
                View s = subSel != null && subSel.getParent() == menuSub ? subSel : null;
                for (int k = 1; s == null && k < menuSub.getChildCount(); k++) if (menuSub.getChildAt(k).isFocusable()) s = menuSub.getChildAt(k);
                if (s != null) s.requestFocus();
            } else focusMain(-1);
        } else if (listOpen()) {
            if (f != null && isInside(f, listLayer)) return;
            View s = listFocus != null && listFocus.getParent() == listPanel ? listFocus : (listPanel.getChildCount() > 1 ? listPanel.getChildAt(1) : null);
            if (s != null) s.requestFocus();
        }
    }

    /* gleich und noch einmal, wenn die Bedienleiste fertig ausgeblendet ist */
    private void focusPanelSoon() {
        handler.removeCallbacks(focusPanelRun);
        handler.post(focusPanelRun);
        handler.postDelayed(focusPanelRun, 400);
    }

    private void closeList() {
        if (listLayer != null) listLayer.setVisibility(View.GONE);
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private MediaItem item(String url, String title) {
        MediaItem.Builder b = new MediaItem.Builder()
                .setUri(Uri.parse(url))
                .setMediaMetadata(new MediaMetadata.Builder().setTitle(title).build());
        if (url.toLowerCase().contains(".m3u8")) b.setMimeType(MimeTypes.APPLICATION_M3U8);
        // Live: immer in normaler Geschwindigkeit – kein Beschleunigen, um zum Live-Rand aufzuholen (wirkt wie „läuft zu schnell, dann hakt es“)
        if (live) b.setLiveConfiguration(new MediaItem.LiveConfiguration.Builder().setMinPlaybackSpeed(1f).setMaxPlaybackSpeed(1f).build());
        return b.build();
    }

    /* Sender-Banner: Logo, Nummer, Name, Uhrzeit – bei Live mit Programmdaten dazu laufende Sendung, Fortschritt und
       „Danach“. Glas wie in der App (dunkel, leicht durchscheinend, feiner heller Rand), Fortschritt violett. */
    private TextView text(int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setTextColor(color);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setSingleLine(true);
        t.setEllipsize(android.text.TextUtils.TruncateAt.END);
        return t;
    }

    private View buildBanner() {
        final int dim = 0x99FFFFFF;
        android.widget.LinearLayout box = new android.widget.LinearLayout(this);
        box.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        box.setGravity(Gravity.CENTER_VERTICAL);
        box.setPadding(dp(16), dp(14), dp(20), dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xD9221E34);
        bg.setCornerRadius(dp(18));
        bg.setStroke(dp(1), 0x47C4A7FF);
        box.setBackground(bg);

        FrameLayout logoBox = new FrameLayout(this);
        GradientDrawable lb = new GradientDrawable();
        // helles Glas statt Weiß: viele Senderlogos sind weiß auf durchsichtigem Grund und wären auf Weiß unsichtbar
        lb.setColor(0x24FFFFFF);
        lb.setStroke(dp(1), 0x1FFFFFFF);
        lb.setCornerRadius(dp(12));
        logoBox.setBackground(lb);
        bLogo = new ImageView(this);
        bLogo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        bLogo.setPadding(dp(7), dp(7), dp(7), dp(7));
        logoBox.addView(bLogo, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        bLogoNum = text(17, Color.WHITE, true);
        bLogoNum.setGravity(Gravity.CENTER);
        logoBox.addView(bLogoNum, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        android.widget.LinearLayout.LayoutParams lpLogo = new android.widget.LinearLayout.LayoutParams(dp(64), dp(64));
        lpLogo.setMarginEnd(dp(16));
        box.addView(logoBox, lpLogo);

        android.widget.LinearLayout col = new android.widget.LinearLayout(this);
        col.setOrientation(android.widget.LinearLayout.VERTICAL);
        // Spalte füllt die feste Bannerbreite – so steht die Uhrzeit auch im schmalen Banner rechts am Rand
        box.addView(col, new android.widget.LinearLayout.LayoutParams(0, android.widget.LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        android.widget.LinearLayout top = new android.widget.LinearLayout(this);
        top.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        bNum = text(14, dim, false);
        bName = text(20, Color.WHITE, true);
        bName.setMaxWidth(getResources().getDisplayMetrics().widthPixels * 2 / 5);
        bClock = text(13, dim, false);
        android.widget.LinearLayout.LayoutParams lpNum = new android.widget.LinearLayout.LayoutParams(-2, -2);
        lpNum.setMarginEnd(dp(10));
        top.addView(bNum, lpNum);
        top.addView(bName, new android.widget.LinearLayout.LayoutParams(0, -2, 1f));
        android.widget.LinearLayout.LayoutParams lpClock = new android.widget.LinearLayout.LayoutParams(-2, -2);
        lpClock.setMarginStart(dp(16));
        top.addView(bClock, lpClock);
        col.addView(top, new android.widget.LinearLayout.LayoutParams(-1, -2));

        bNow = text(15, Color.WHITE, false);
        android.widget.LinearLayout.LayoutParams lpNow = new android.widget.LinearLayout.LayoutParams(-1, -2);
        lpNow.topMargin = dp(4);
        col.addView(bNow, lpNow);

        android.widget.LinearLayout bar = new android.widget.LinearLayout(this);
        bar.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bStart = text(13, dim, false);
        bEnd = text(13, dim, false);
        // Leiste: violett gelaufen, Rest deutlich hell (auch auf dunklen Fernsehern gut sichtbar)
        android.widget.LinearLayout track = new android.widget.LinearLayout(this);
        track.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        GradientDrawable tr = new GradientDrawable();
        tr.setColor(0x52FFFFFF);
        tr.setCornerRadius(dp(3));
        track.setBackground(tr);
        bFill = new View(this);
        GradientDrawable fl = new GradientDrawable();
        fl.setColor(P_ACCENT);
        fl.setCornerRadius(dp(3));
        bFill.setBackground(fl);
        bRest = new View(this);
        track.addView(bFill, new android.widget.LinearLayout.LayoutParams(0, -1, 0f));
        track.addView(bRest, new android.widget.LinearLayout.LayoutParams(0, -1, 1f));
        android.widget.LinearLayout.LayoutParams lpS = new android.widget.LinearLayout.LayoutParams(-2, -2);
        lpS.setMarginEnd(dp(10));
        bar.addView(bStart, lpS);
        bar.addView(track, new android.widget.LinearLayout.LayoutParams(0, dp(5), 1f));
        android.widget.LinearLayout.LayoutParams lpE = new android.widget.LinearLayout.LayoutParams(-2, -2);
        lpE.setMarginStart(dp(10));
        bar.addView(bEnd, lpE);
        bBarRow = bar;
        android.widget.LinearLayout.LayoutParams lpBar = new android.widget.LinearLayout.LayoutParams(-1, -2);
        lpBar.topMargin = dp(6);
        col.addView(bar, lpBar);

        bNext = text(13, dim, false);
        android.widget.LinearLayout.LayoutParams lpNext = new android.widget.LinearLayout.LayoutParams(-1, -2);
        lpNext.topMargin = dp(6);
        col.addView(bNext, lpNext);
        return box;
    }

    private static String hhmm(long sec) {
        return new java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(new java.util.Date(sec * 1000L));
    }

    private void showInfo() {
        if (player == null || info == null) return;
        int i = player.getCurrentMediaItemIndex();
        if (i < 0 || i >= titles.size()) return;
        String name = i < names.size() && names.get(i).length() > 0 ? names.get(i) : titles.get(i);
        String num = live ? nums.get(i) : "";
        bNum.setText(num);
        bNum.setVisibility(num.length() > 0 ? View.VISIBLE : View.GONE);
        bName.setText(name);
        bClock.setText(hhmm(System.currentTimeMillis() / 1000L));

        // Programmdaten (nur Live): [[Titel, Start, Ende], …] in Sekunden
        JSONArray ep = live && i < epgs.size() ? epgs.get(i) : null;
        long now = System.currentTimeMillis() / 1000L;
        JSONArray cur = null, next = null;
        if (ep != null) {
            for (int k = 0; k < ep.length(); k++) {
                JSONArray e = ep.optJSONArray(k);
                if (e == null) continue;
                long s = e.optLong(1), en = e.optLong(2);
                if (cur == null && s <= now && en > now) cur = e;
                else if (cur != null && s >= cur.optLong(2) - 1) { next = e; break; }
            }
        }
        if (cur != null) {
            long s = cur.optLong(1), en = cur.optLong(2);
            bNow.setText(cur.optString(0));
            bStart.setText(hhmm(s));
            bEnd.setText(hhmm(en));
            float pct = en > s ? Math.max(0f, Math.min(1f, (now - s) / (float) (en - s))) : 0f;
            ((android.widget.LinearLayout.LayoutParams) bFill.getLayoutParams()).weight = pct;
            ((android.widget.LinearLayout.LayoutParams) bRest.getLayoutParams()).weight = 1f - pct;
            bFill.requestLayout();
            bNow.setVisibility(View.VISIBLE);
            bBarRow.setVisibility(View.VISIBLE);
            bNext.setText(next != null ? txtNext + "  " + hhmm(next.optLong(1)) + "  " + next.optString(0) : "");
            bNext.setVisibility(next != null ? View.VISIBLE : View.GONE);
        } else {
            bNow.setVisibility(View.GONE);
            bBarRow.setVisibility(View.GONE);
            bNext.setVisibility(View.GONE);
            if (live) loadEpg(i);   // fehlt bzw. veraltet: beim Anbieter holen, Banner wird dann ergänzt
        }
        // Feste Breite wie im Entwurf: mit Programmdaten gut die Hälfte des Bildes, ohne schmal (nur Logo, Nummer, Name)
        int w = getResources().getDisplayMetrics().widthPixels * (cur != null ? 50 : 34) / 100;
        if (info.getLayoutParams() != null && info.getLayoutParams().width != w) {
            info.getLayoutParams().width = w;
            info.requestLayout();
        }

        // Logo: sofort Platzhalter (Nummer bzw. Anfangsbuchstaben), Bild lädt im Hintergrund nach
        View logoBox = (View) bLogo.getParent();
        String logo = i < logos.size() ? logos.get(i) : "";
        if (!live) {
            logoBox.setVisibility(View.GONE);
        } else {
            logoBox.setVisibility(View.VISIBLE);
            String ph = num.length() > 0 ? num : (name.length() > 3 ? name.substring(0, 3) : name);
            bLogoNum.setText(ph);
            Bitmap b = logo.length() > 0 ? logoCache.get(logo) : null;
            bLogo.setTag(logo);
            bLogo.setImageBitmap(b);
            bLogoNum.setVisibility(b == null ? View.VISIBLE : View.GONE);
            if (b == null && logo.startsWith("http")) loadLogo(logo);
        }

        // Das alte kleine Sender-Banner wird nicht mehr gezeigt (Erays Wunsch 17.11.2026) – statt dessen die Stil-A-Ebene
        info.setVisibility(View.GONE);
        showPeek();
    }

    /* Programmdaten eines Senders beim Anbieter holen (Xtream: get_short_epg) – einmal je Sender und Sitzung,
       erneut nur wenn die geholten Sendungen schon vorbei sind. Titel kommen Base64-kodiert. */
    private void loadEpg(final int idx) {
        if (idx < 0 || idx >= epgUrls.size()) return;
        final String url = epgUrls.get(idx);
        if (url.length() == 0 || epgLoading.contains(idx)) return;
        epgLoading.add(idx);
        try {
            io.execute(() -> {
                JSONArray out = new JSONArray();
                try {
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                    c.setConnectTimeout(5000);
                    c.setReadTimeout(8000);
                    java.io.InputStream s = c.getInputStream();
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = s.read(buf)) > 0 && bo.size() < 2_000_000) bo.write(buf, 0, n);
                    s.close();
                    c.disconnect();
                    JSONArray l = new JSONObject(bo.toString("UTF-8")).optJSONArray("epg_listings");
                    long now = System.currentTimeMillis() / 1000L;
                    for (int k = 0; l != null && k < l.length() && out.length() < 4; k++) {
                        JSONObject e = l.optJSONObject(k);
                        if (e == null) continue;
                        long st = e.optLong("start_timestamp") + epgShift, en = e.optLong("stop_timestamp") + epgShift;
                        if (en <= now) continue;
                        String t = e.optString("title", "");
                        try { t = new String(android.util.Base64.decode(t, android.util.Base64.DEFAULT), "UTF-8"); } catch (Throwable ignored) { }
                        if (isPlaceholder(t)) continue;
                        out.put(new JSONArray().put(t.trim()).put(st).put(en));
                    }
                } catch (Throwable ignored) { }
                final JSONArray res = out;
                handler.post(() -> {
                    if (closing) return;
                    // nichts gefunden: nicht sofort erneut fragen; gefunden: nach Ablauf der Sendungen darf neu geholt werden
                    if (res.length() > 0) {
                        if (idx < epgs.size()) epgs.set(idx, res);
                        epgLoading.remove(idx);
                        if (player != null && player.getCurrentMediaItemIndex() == idx && osdA != null && osdA.getVisibility() == View.VISIBLE) paintOsdA();
                    }
                });
            });
        } catch (Throwable ignored) { epgLoading.remove(idx); }
    }

    /* Wie weit das Banner bei offener Bedienleiste nach oben rutscht: über die Leiste unten, aber nie in die runden
       Knöpfe in der Mitte (⏮ ⏸ ⏭) – auf kleinen Bildschirmen (z. B. Boxen mit 960×540) stieß es sonst an sie. */
    private float bannerLift() {
        float ty = -dp(96);
        try {
            View cc = exo("exo_center_controls");
            if (cc != null && cc.getHeight() > 0 && info != null && info.getHeight() > 0) {
                int[] a = new int[2], b = new int[2];
                cc.getLocationOnScreen(a);
                info.getLocationOnScreen(b);
                float top = b[1] - info.getTranslationY();          // Oberkante ohne bisherige Verschiebung
                float min = a[1] + cc.getHeight() + dp(12) - top;    // so weit darf es höchstens hoch
                if (ty < min) ty = Math.min(0f, min);
            }
        } catch (Throwable ignored) { }
        return ty;
    }

    /* Platzhalter statt Sendung („No Data“ u. Ä.) – nicht anzeigen (gleiche Regel in app.js: epgReal) */
    private static final java.util.regex.Pattern PLACEHOLDER = java.util.regex.Pattern.compile(
            "^(no\\s*(data|info(rmation)?|epg|programm?e?|program)|n/a|keine\\s+(daten|informationen|sendungsinformationen)|kein\\s+programm|tba|to be announced)\\.?$",
            java.util.regex.Pattern.CASE_INSENSITIVE);

    private static boolean isPlaceholder(String t) {
        String s = t == null ? "" : t.trim();
        return s.isEmpty() || PLACEHOLDER.matcher(s).matches();
    }

    /* Banner neu befüllen, ohne die Anzeigedauer zu verlängern */
    private void refreshInfo() {
        boolean vis = info.getVisibility() == View.VISIBLE;
        showInfo();
        if (vis && (view == null || !view.isControllerFullyVisible())) {
            handler.removeCallbacks(hideInfo);
            handler.postDelayed(hideInfo, 3000);
        }
    }

    /* ---------- Einstellungsmenü (Zahnrad): Tonspur, Untertitel, Bildformat, Geschwindigkeit ----------
       Glasfläche rechts am Rand; eine Auswahl klappt links daneben auf. Gewählt = weiß mit dunkler Schrift wie die
       Knöpfe, aktive Wahl mit violettem Haken. Texte kommen aus der App (menuTexts), nicht aus der Systemsprache. */
    private String mt(String k, String def) { return menuTexts != null ? menuTexts.optString(k, def) : def; }

    private boolean menuOpen() { return menuLayer != null && menuLayer.getVisibility() == View.VISIBLE; }

    private android.widget.LinearLayout menuPanel() {
        android.widget.LinearLayout p = new android.widget.LinearLayout(this);
        p.setOrientation(android.widget.LinearLayout.VERTICAL);
        p.setPadding(dp(12), dp(12), dp(12), dp(12));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xEB221E34);
        bg.setCornerRadius(dp(18));
        bg.setStroke(dp(1), 0x47C4A7FF);
        p.setBackground(bg);
        return p;
    }

    private void buildMenu(FrameLayout root) {
        int w = getResources().getDisplayMetrics().widthPixels;
        menuLayer = new FrameLayout(this);
        menuLayer.setVisibility(View.GONE);
        menuMain = menuPanel();
        FrameLayout.LayoutParams lm = new FrameLayout.LayoutParams(w * 30 / 100, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.END | Gravity.CENTER_VERTICAL);
        lm.setMargins(0, 0, dp(40), 0);
        menuLayer.addView(menuMain, lm);
        menuSub = menuPanel();
        menuSub.setVisibility(View.GONE);
        FrameLayout.LayoutParams ls = new FrameLayout.LayoutParams(w * 24 / 100, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.END | Gravity.CENTER_VERTICAL);
        ls.setMargins(0, 0, dp(40) + w * 30 / 100 + dp(14), 0);
        menuLayer.addView(menuSub, ls);
        root.addView(menuLayer, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
    }

    private TextView menuHead(String t) {
        TextView h = text(13, 0x8CFFFFFF, false);
        h.setText(t);
        h.setPadding(dp(10), dp(2), dp(10), dp(8));
        return h;
    }

    /* Eine Zeile: Titel, darunter der aktuelle Wert (Hauptmenü) bzw. Haken + Name (Auswahl) */
    private View menuRow(String title, String value, boolean enabled, Boolean checked, final Runnable onClick) {
        android.widget.LinearLayout r = new android.widget.LinearLayout(this);
        r.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(dp(12), dp(10), dp(12), dp(10));
        StateListDrawable s = new StateListDrawable();
        GradientDrawable on = new GradientDrawable();
        on.setColor(P_STRONG);
        on.setCornerRadius(dp(10));
        s.addState(new int[] { android.R.attr.state_focused }, on);
        s.addState(new int[] {}, new GradientDrawable());
        r.setBackground(s);
        r.setFocusable(enabled);
        r.setClickable(enabled);
        if (checked != null) {
            TextView ck = text(16, P_LIGHT, true);
            ck.setText(checked ? "✓" : "");
            ck.setDuplicateParentStateEnabled(true);
            ck.setTextColor(new ColorStateList(new int[][] { new int[] { android.R.attr.state_focused }, new int[] {} }, new int[] { Color.WHITE, P_LIGHT }));
            r.addView(ck, new android.widget.LinearLayout.LayoutParams(dp(24), -2));
        }
        android.widget.LinearLayout col = new android.widget.LinearLayout(this);
        col.setOrientation(android.widget.LinearLayout.VERTICAL);
        col.setDuplicateParentStateEnabled(true);
        TextView t = text(16, Color.WHITE, checked == null);
        t.setText(title);
        t.setDuplicateParentStateEnabled(true);
        t.setTextColor(new ColorStateList(new int[][] { new int[] { android.R.attr.state_focused }, new int[] {} },
                new int[] { Color.WHITE, enabled ? Color.WHITE : 0x66FFFFFF }));
        col.addView(t);
        if (value != null && value.length() > 0) {
            TextView v = text(13, 0x99FFFFFF, false);
            v.setText(value);
            v.setDuplicateParentStateEnabled(true);
            v.setTextColor(new ColorStateList(new int[][] { new int[] { android.R.attr.state_focused }, new int[] {} },
                    new int[] { 0xCCFFFFFF, enabled ? 0x99FFFFFF : 0x59FFFFFF }));
            col.addView(v);
        }
        r.addView(col, new android.widget.LinearLayout.LayoutParams(0, -2, 1f));
        if (checked == null && enabled) {
            TextView ar = text(18, Color.WHITE, false);
            ar.setText("›");
            ar.setDuplicateParentStateEnabled(true);
            ar.setTextColor(new ColorStateList(new int[][] { new int[] { android.R.attr.state_focused }, new int[] {} }, new int[] { Color.WHITE, 0x99FFFFFF }));
            r.addView(ar);
        }
        if (enabled) r.setOnClickListener(v -> onClick.run());
        return r;
    }

    private String trackName(Format f, boolean audio) {
        String name = f.label;
        if (name == null || name.trim().length() == 0) {
            String l = f.language;
            if (l != null && l.length() > 0 && !"und".equals(l)) {
                name = new java.util.Locale(l).getDisplayLanguage(appLocale);
                if (name.length() > 0) name = name.substring(0, 1).toUpperCase(appLocale) + name.substring(1);
            } else name = mt("unknown", "Unbekannt");
        }
        if (!audio) return name;
        String ch = f.channelCount == 1 ? "Mono" : f.channelCount == 2 ? "Stereo" : f.channelCount == 6 ? "5.1" : f.channelCount == 8 ? "7.1" : "";
        String mime = f.sampleMimeType != null ? f.sampleMimeType : "";
        String extra = (mime.contains("ac3") || mime.contains("eac3") || mime.contains("ac4")) ? ("Dolby" + (ch.length() > 0 ? " " + ch : "")) : ch;
        return extra.length() > 0 ? name + " · " + extra : name;
    }

    /* Spuren eines Typs: [Gruppe, Index, Name, gewählt?] */
    private List<Object[]> tracksOf(int type) {
        List<Object[]> out = new ArrayList<>();
        if (player == null) return out;
        for (Tracks.Group g : player.getCurrentTracks().getGroups()) {
            if (g.getType() != type) continue;
            for (int i = 0; i < g.length; i++) {
                if (!g.isTrackSupported(i)) continue;
                out.add(new Object[] { g, i, trackName(g.getTrackFormat(i), type == C.TRACK_TYPE_AUDIO), g.isTrackSelected(i) });
            }
        }
        return out;
    }

    private String selectedName(int type, String none) {
        for (Object[] t : tracksOf(type)) if ((Boolean) t[3]) return (String) t[2];
        return none;
    }

    private static final int[] RESIZE = { AspectRatioFrameLayout.RESIZE_MODE_FIT, AspectRatioFrameLayout.RESIZE_MODE_ZOOM, AspectRatioFrameLayout.RESIZE_MODE_FILL };
    private String[] resizeNames() { return new String[] { mt("fit", "Original"), mt("zoom", "Zoom"), mt("fill", "Strecken") }; }
    private static final float[] SPEEDS = { 0.75f, 1f, 1.25f, 1.5f, 2f };
    private String speedName(float s) { return s == 1f ? mt("normal", "Normal") : (String.valueOf(s).replace(".0", "").replace('.', ',') + "×"); }

    private void fillMain() {
        menuMain.removeAllViews();
        menuMain.addView(menuHead(mt("title", "Wiedergabe")));
        menuMain.addView(menuRow(mt("audio", "Tonspur"), selectedName(C.TRACK_TYPE_AUDIO, mt("auto", "Automatisch")), !tracksOf(C.TRACK_TYPE_AUDIO).isEmpty(), null, () -> openSub(0)));
        boolean subsOff = player != null && player.getTrackSelectionParameters().disabledTrackTypes.contains(C.TRACK_TYPE_TEXT);
        menuMain.addView(menuRow(mt("subs", "Untertitel"), subsOff ? mt("off", "Aus") : selectedName(C.TRACK_TYPE_TEXT, mt("off", "Aus")), !tracksOf(C.TRACK_TYPE_TEXT).isEmpty(), null, () -> openSub(1)));
        int rm = view.getResizeMode(), ri = 0;
        for (int i = 0; i < RESIZE.length; i++) if (RESIZE[i] == rm) ri = i;
        menuMain.addView(menuRow(mt("format", "Bildformat"), resizeNames()[ri], true, null, () -> openSub(2)));
        menuMain.addView(menuRow(mt("speed", "Geschwindigkeit"), live ? mt("onlyMovies", "Nur bei Filmen") : speedName(player != null ? player.getPlaybackParameters().speed : 1f), !live, null, () -> openSub(3)));
    }

    private void focusMain(int kind) {
        // Zeile 0 ist die Überschrift
        int i = kind >= 0 ? kind + 1 : 1;
        View v = i < menuMain.getChildCount() ? menuMain.getChildAt(i) : null;
        if (v == null || !v.isFocusable()) for (int k = 1; k < menuMain.getChildCount(); k++) if (menuMain.getChildAt(k).isFocusable()) { v = menuMain.getChildAt(k); break; }
        if (v != null) v.requestFocus();
    }

    private void openMenu(int kind) {
        if (menuLayer == null || player == null) { menuDirect = false; return; }
        if (kind < 0) menuDirect = false;
        view.hideController();
        fillMain();
        menuSub.setVisibility(View.GONE);
        menuSubKind = -1;
        menuLayer.setVisibility(View.VISIBLE);
        menuLayer.bringToFront();
        if (kind >= 0 && menuMain.getChildAt(kind + 1) != null && menuMain.getChildAt(kind + 1).isFocusable()) openSub(kind);
        else focusMain(-1);
        focusPanelSoon();
    }

    private void closeMenu() {
        if (menuLayer == null) return;
        menuLayer.setVisibility(View.GONE);
        menuSub.setVisibility(View.GONE);
        menuSubKind = -1;
    }

    /* Nach einer Wahl: Auswahl schließen, Hauptmenü mit neuem Wert, Fokus zurück auf die Zeile */
    private void chosen(int kind) {
        if (menuDirect) { backToSetBtn(kind); return; }
        menuSub.setVisibility(View.GONE);
        menuSubKind = -1;
        fillMain();
        focusMain(kind);
    }

    private void openSub(final int kind) {
        menuSub.removeAllViews();
        menuSubKind = kind;
        View sel = null;
        if (kind == 0 || kind == 1) {
            final int type = kind == 0 ? C.TRACK_TYPE_AUDIO : C.TRACK_TYPE_TEXT;
            menuSub.addView(menuHead(kind == 0 ? mt("audio", "Tonspur") : mt("subs", "Untertitel")));
            boolean off = player.getTrackSelectionParameters().disabledTrackTypes.contains(type);
            if (kind == 1) {
                View r = menuRow(mt("off", "Aus"), null, true, off, () -> {
                    player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                            .clearOverridesOfType(C.TRACK_TYPE_TEXT).setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build());
                    chosen(1);
                });
                menuSub.addView(r);
                if (off) sel = r;
            }
            for (Object[] t : tracksOf(type)) {
                final Tracks.Group g = (Tracks.Group) t[0];
                final int idx = (Integer) t[1];
                boolean on = !off && (Boolean) t[3];
                View r = menuRow((String) t[2], null, true, on, () -> {
                    player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                            .setTrackTypeDisabled(type, false)
                            .setOverrideForType(new TrackSelectionOverride(g.getMediaTrackGroup(), idx)).build());
                    chosen(kind);
                });
                menuSub.addView(r);
                if (on && sel == null) sel = r;
            }
        } else if (kind == 2) {
            menuSub.addView(menuHead(mt("format", "Bildformat")));
            String[] names = resizeNames();
            for (int i = 0; i < RESIZE.length; i++) {
                final int m = RESIZE[i];
                boolean on = view.getResizeMode() == m;
                View r = menuRow(names[i], null, true, on, () -> {
                    view.setResizeMode(m);
                    getSharedPreferences("telvo_player", MODE_PRIVATE).edit().putInt("resize", m).apply();
                    chosen(2);
                });
                menuSub.addView(r);
                if (on) sel = r;
            }
        } else if (kind == 3) {
            menuSub.addView(menuHead(mt("speed", "Geschwindigkeit")));
            float cur = player.getPlaybackParameters().speed;
            for (final float s : SPEEDS) {
                boolean on = Math.abs(cur - s) < 0.01f;
                View r = menuRow(speedName(s), null, true, on, () -> { player.setPlaybackSpeed(s); chosen(3); });
                menuSub.addView(r);
                if (on) sel = r;
            }
        }
        menuSub.setVisibility(View.VISIBLE);
        if (sel == null && menuSub.getChildCount() > 1) sel = menuSub.getChildAt(1);
        subSel = sel;
        if (sel != null) sel.requestFocus();
    }

    private void loadLogo(final String url) {
        try {
            io.execute(() -> {
                Bitmap b = null;
                try {
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                    c.setConnectTimeout(4000);
                    c.setReadTimeout(6000);
                    c.setInstanceFollowRedirects(true);
                    java.io.InputStream s = c.getInputStream();
                    b = android.graphics.BitmapFactory.decodeStream(s);
                    s.close();
                    c.disconnect();
                    if (b != null && (b.getWidth() > 256 || b.getHeight() > 256)) {
                        float f = 256f / Math.max(b.getWidth(), b.getHeight());
                        b = Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * f)), Math.max(1, Math.round(b.getHeight() * f)), true);
                    }
                } catch (Throwable ignored) { }
                final Bitmap bm = b;
                handler.post(() -> {
                    if (bm == null || closing) return;
                    if (logoCache.size() > 80) logoCache.clear();
                    logoCache.put(url, bm);
                    if (bLogo != null && url.equals(bLogo.getTag())) {
                        bLogo.setImageBitmap(bm);
                        bLogoNum.setVisibility(View.GONE);
                    }
                    if (aLogo != null && url.equals(aLogo.getTag())) {
                        aLogo.setImageBitmap(bm);
                        aLogoBox.setVisibility(View.VISIBLE);
                    }
                });
            });
        } catch (Throwable ignored) { }
    }

    private void showStatus(String text) {
        if (status == null) return;
        status.setText(text);
        status.setVisibility(View.VISIBLE);
    }

    private void reconnect() {
        if (player == null) return;
        Log.i(TAG, "Wächter: hängt im Laden – neu verbinden (" + hangs + ")");
        showStatus(txtReconnect);
        player.stop();
        if (live) player.seekToDefaultPosition();
        player.prepare();
        player.play();
    }

    private void handleError(PlaybackException e) {
        if (player == null || closing) return;
        Log.i(TAG, "Fehler: " + e.getErrorCodeName() + " (Versuch " + retries + ")");
        if (e.errorCode == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW && behindRetries++ < 5) {
            player.seekToDefaultPosition();
            player.prepare();
            return;
        }
        final int idx = player.getCurrentMediaItemIndex();
        if (retries < 3) {
            retries++;
            showStatus(txtReconnect);
            handler.postDelayed(() -> {
                if (player != null && !closing) {
                    if (live) player.seekToDefaultPosition();
                    player.prepare();
                    player.play();
                }
            }, 1500L * retries);
            return;
        }
        failOver(e.getErrorCodeName());
    }

    /* Aufgeben beim aktuellen Sender: einmal das andere Format probieren (HLS ↔ MPEG-TS), sonst Fehler zeigen */
    private void failOver(String why) {
        if (player == null || closing) return;
        Log.i(TAG, "failOver: " + why + (triedAlt ? " (aufgegeben)" : " (anderes Format)"));
        final int idx = player.getCurrentMediaItemIndex();
        if (!triedAlt && idx >= 0 && idx < alts.size() && alts.get(idx).length() > 0) {
            triedAlt = true;
            retries = 0;
            hangs = 0;
            long pos = live ? C.TIME_UNSET : player.getCurrentPosition();
            showStatus(txtReconnect);
            player.replaceMediaItem(idx, item(alts.get(idx), titles.get(idx)));
            player.seekTo(idx, pos);
            player.prepare();
            player.play();
            return;
        }
        lastError = why;
        player.stop();   // nicht weiter versuchen – Umschalten oder Zurück bleibt möglich
        showStatus(txtFailed);
    }

    private void noteVisited() {
        if (!live || player == null) return;
        Integer ci = player.getCurrentMediaItemIndex();
        recentIdx.remove(ci); recentIdx.add(0, ci);
        visited.remove(ci); visited.add(ci);
    }

    /* Hoch/Runter (oder P+/P−) gedrückt halten: Bisher wurde jeder Sender auf dem Weg angeladen – viele Verbindungen in
       kurzer Zeit (manche Anbieter sperren dann kurz), träges Blättern. Jetzt schaltet der erste Druck sofort um; solange
       die Taste gehalten wird, läuft nur die Anzeige weiter (Player angehalten), geladen wird der Sender, bei dem man
       loslässt. Sicherung: 0,7 s ohne weitere Wiederholung gilt als losgelassen. */
    private void zap(int d) {
        if (player == null) return;
        int n = player.getMediaItemCount();
        if (n < 2) return;
        int to = (player.getCurrentMediaItemIndex() + d + n) % n;
        if (!keyRepeat || !live) { commitZap(); jumpTo(to); return; }
        if (!zapHold) {
            zapHold = true;
            lastIdx = player.getCurrentMediaItemIndex();   // „Vorheriger Sender“ = der vor dem Blättern
            player.stop();
        }
        status.setVisibility(View.GONE);
        player.seekTo(to, C.TIME_UNSET);
        showInfo();
        handler.removeCallbacks(zapCommit);
        handler.postDelayed(zapCommit, 700);
    }

    private void commitZap() {
        handler.removeCallbacks(zapCommit);
        if (!zapHold) return;
        zapHold = false;
        if (player == null || closing) return;
        noteVisited();
        zapAt = System.currentTimeMillis();
        player.prepare();
        player.play();
        showInfo();
    }

    private void jumpTo(int i) {
        commitZap();
        if (player == null || i < 0 || i >= player.getMediaItemCount()) return;
        int cur = player.getCurrentMediaItemIndex();
        if (i == cur) {
            showInfo();
            return;
        }
        lastIdx = cur;
        status.setVisibility(View.GONE);
        zapAt = System.currentTimeMillis();
        player.seekTo(i, C.TIME_UNSET);
        player.prepare();
        player.play();
        showInfo();
    }

    /* Sendernummer eintippen: Treffer gleich anzeigen, nach kurzer Pause (oder OK) umschalten */
    private void typeDigit(int d) {
        if (digits.length() >= 4) digits = "";
        digits += d;
        int i = nums.indexOf(String.valueOf(Integer.parseInt(digits)));
        handler.removeCallbacks(hideStatus);
        showStatus(i >= 0 && i < titles.size() ? titles.get(i) : digits);
        handler.removeCallbacks(commitDigits);
        handler.postDelayed(commitDigits, 1800);
    }

    private void jumpToNumber() {
        handler.removeCallbacks(commitDigits);
        if (digits.isEmpty()) return;
        String n = String.valueOf(Integer.parseInt(digits));
        digits = "";
        int i = nums.indexOf(n);
        if (i < 0) {
            showStatus(txtNoChannel.replace("{0}", n));
            handler.postDelayed(hideStatus, 1600);
            return;
        }
        status.setVisibility(View.GONE);
        jumpTo(i);
    }

    /* Spulen mit Links/Rechts (Erays Frage 11.12.2026: „warum kann man nicht vor- und zurückspulen?“): Vorher blendete der
       erste Sprung die Bedienleiste ein – danach wanderte Links/Rechts durch die Knöpfe, statt weiter zu spulen. Jetzt
       bleibt die Leiste zu; eine kurze Anzeige zeigt die neue Zeit. Gedrückt halten wird schneller (wie in der App). */
    /* Erays Wunsch 11.12.2026: „mit Fernbedienung links rechts spulen und dann bestätigen“. Links/Rechts wählt nur die
       Stelle (Zeitleiste unten zeigt sie, mehrmals drücken = schneller), OK springt hin, Zurück bricht ab. Ohne Eingabe
       bricht es nach 10 Sek. ab. Die Knöpfe ±10 in der Leiste und die Spul-Tasten springen dagegen sofort. */
    private int techFrames = -1;
    private long techAt = 0;
    private final Runnable techTick = new Runnable() {
        @Override
        public void run() {
            if (isFinishing() || aTech == null) return;
            try {
                Format f = player != null ? player.getVideoFormat() : null;
                if (f == null || f.height <= 0) aTech.setVisibility(View.GONE);
                else {
                    int hh = f.height;
                    String q = hh >= 2000 ? "4K" : hh >= 1400 ? "1440p" : hh >= 1000 ? "1080p" : hh >= 700 ? "720p" : hh + "p";
                    String fps = "";
                    androidx.media3.exoplayer.DecoderCounters dc = player.getVideoDecoderCounters();
                    long now = android.os.SystemClock.uptimeMillis();
                    if (dc != null) {
                        dc.ensureUpdated();
                        int n = dc.renderedOutputBufferCount;
                        if (techFrames >= 0 && now > techAt && n >= techFrames) fps = "  ·  " + Math.round((n - techFrames) * 1000f / (now - techAt)) + " fps";
                        techFrames = n;
                        techAt = now;
                    }
                    if (fps.isEmpty() && f.frameRate > 0) fps = "  ·  " + Math.round(f.frameRate) + " fps";
                    if (!live) {
                        // Film/Folge: fps oben neben „S3 E1“, die Auflösung steht unten (paintBar)
                        if (aFps != null) { aFps.setText(fps.replace("  ·  ", "")); aFps.setVisibility(fps.length() > 0 ? View.VISIBLE : View.GONE); }
                    } else {
                        aTech.setText(q + "  ·  " + f.width + "×" + hh + fps);
                        aTech.setVisibility(View.VISIBLE);
                        aTech.bringToFront();
                    }
                }
            } catch (Throwable ignored) { }
            handler.postDelayed(this, 1000);
        }
    };
    private int seekN = 0;
    private long seekLastAt = 0;
    private long scrubTo = -1;
    private final Runnable scrubGiveUp = () -> cancelScrub();
    private void seekBy(long ms) {
        if (player == null || live) return;
        long now = android.os.SystemClock.uptimeMillis();
        seekN = now - seekLastAt < 1200 ? seekN + 1 : 0;
        seekLastAt = now;
        long mult = seekN >= 14 ? 6 : seekN >= 6 ? 3 : 1;
        long dur = player.getDuration();
        if (dur == C.TIME_UNSET || dur <= 0) return;
        long base = scrubTo >= 0 ? scrubTo : player.getCurrentPosition();
        scrubTo = Math.max(0, Math.min(base + ms * mult, dur - 1000));
        showScrub(scrubTo - player.getCurrentPosition());
    }
    /* Gewählte Stelle zeigen: dieselbe Ebene wie beim Öffnen, ohne Knöpfe; darüber der Abstand und der Hinweis */
    private void showScrub(long diff) {
        if (osdA == null) return;
        handler.removeCallbacks(hidePeek);
        handler.removeCallbacks(scrubGiveUp);
        handler.postDelayed(scrubGiveUp, 10000);
        if (status != null) status.setVisibility(View.GONE);
        if (!osd) { aRow.setVisibility(View.INVISIBLE); peek = true; }
        else if (view != null) view.showController();   // Leiste offen (Zeitleiste gewählt): nicht mitten im Wählen ausblenden
        paintOsdA();
        aMeta.setText((diff < 0 ? "\u2212" : "+") + clockOf(Math.abs(diff)) + "   \u00B7   " + mt("seekOk", "OK = springen \u00B7 Zurück = abbrechen"));
        aMeta.setTextColor(0xFFD8C8FF);
        aMeta.setVisibility(View.VISIBLE);
        osdA.setVisibility(View.VISIBLE);
        osdA.bringToFront();
    }
    private void endScrubUi() {
        handler.removeCallbacks(scrubGiveUp);
        if (aMeta != null) aMeta.setTextColor(0xFFD6D6DE);
        if (peek && !osd && osdA != null) { osdA.setVisibility(View.GONE); peek = false; }
        else paintOsdA();
    }
    private void commitScrub() {
        long to = scrubTo;
        scrubTo = -1;
        if (player != null && to >= 0) player.seekTo(to);
        endScrubUi();
    }
    private void cancelScrub() {
        if (scrubTo < 0) return;
        scrubTo = -1;
        endScrubUi();
    }
    /* Knopf ±10 Sek. oder Spul-Taste: sofort springen */
    private void seekNow(long ms) {
        if (player == null || live) return;
        cancelScrub();
        long dur = player.getDuration();
        long to = Math.max(0, player.getCurrentPosition() + ms);
        if (dur != C.TIME_UNSET && dur > 0) to = Math.min(to, dur - 1000);
        player.seekTo(to);
        paintBar();
        if (osd && view != null) view.showController();
    }
    private static String clockOf(long ms) {
        long s = Math.max(0, ms / 1000), h = s / 3600, m = (s % 3600) / 60, sec = s % 60;
        return h > 0 ? String.format(java.util.Locale.ROOT, "%d:%02d:%02d", h, m, sec) : String.format(java.util.Locale.ROOT, "%d:%02d", m, sec);
    }

    /* Taste, deren Drücken der Player selbst verarbeitet hat (Umschalten, Spulen, Ziffern). Auch das Loslassen
       wird dann geschluckt: Der PlayerView blendet sonst bei jedem Steuerkreuz-Ereignis die Bedienleiste ein,
       und solange sie sichtbar ist, schaltet hoch/runter nicht mehr um (nur jeder zweite Druck wirkte). */
    private int consumedKey = -1;
    /* Bedienleiste sichtbar (auch während sie sich gerade aus- oder einblendet). isControllerFullyVisible() ist in
       dieser Phase false – dann wurde RECHTS als „+30 s spulen“ abgefangen statt zum nächsten Knopf (⏭) zu springen. */
    private boolean osd = false;
    /* Wann eine Taste die Bedienleiste zuletzt eingeblendet hat (Zeit wie KeyEvent.getEventTime()). Box-Test 19.11.2026:
       Der erste Druck holt nur die Leiste (Markierung auf „Pause“), ein schnelles zweites OK pausierte dann ungewollt. */
    private long osdKeyAt = -1;
    private static final long OSD_OK_GUARD_MS = 500;

    @Override
    public boolean dispatchKeyEvent(KeyEvent ev) {
        int k = ev.getKeyCode();
        // Einstellungsmenü offen: Tasten gehen nur ans Menü (kein Umschalten, keine Bedienleiste)
        if ((menuOpen() || listOpen()) && k != KeyEvent.KEYCODE_BACK) {
            // Markierung nicht im Fenster (z. B. auf der Bildfläche): die Taste setzt sie hinein, statt die Bedienleiste zu holen
            View f = getCurrentFocus();
            if (isNavKey(k) && (f == null || !isInside(f, menuOpen() ? menuLayer : listLayer))) {
                if (ev.getAction() == KeyEvent.ACTION_DOWN) focusPanel();
                return true;
            }
            return super.dispatchKeyEvent(ev);
        }
        if (ev.getAction() == KeyEvent.ACTION_UP && k == consumedKey) {
            consumedKey = -1;
            commitZap();   // gehaltene Umschalt-Taste losgelassen: jetzt den Sender laden
            return true;
        }
        keyRepeat = ev.getAction() == KeyEvent.ACTION_DOWN && ev.getRepeatCount() > 0;
        // Gehaltenes OK, dessen erster Druck schon verarbeitet wurde (z. B. die Leiste geholt hat): die Wiederholungen
        // schlucken – sonst drückt das weiter gehaltene OK sofort „Pause“. Nur OK: Gehaltenes Hoch/Runter schaltet weiter
        // schnell um, gehaltenes Rechts/Links spult weiter.
        if (ev.getAction() == KeyEvent.ACTION_DOWN && ev.getRepeatCount() > 0 && k == consumedKey
                && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER)) return true;
        // Leiste gerade erst per Taste eingeblendet: ein schnelles zweites OK löst noch nichts aus (kein ungewolltes Pausieren)
        if (ev.getAction() == KeyEvent.ACTION_DOWN && osd && osdKeyAt >= 0
                && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER)
                && ev.getEventTime() - osdKeyAt < OSD_OK_GUARD_MS) {
            consumedKey = k;
            return true;
        }
        // Gehaltene Play/Pause/Stop/Weiter-Taste: nur der erste Druck zählt (sonst wechselt Pause/Abspielen im Takt)
        if (ev.getAction() == KeyEvent.ACTION_DOWN && ev.getRepeatCount() > 0 && isMediaKey(k)) return true;
        if (ev.getAction() == KeyEvent.ACTION_DOWN && view != null && handleKey(k)) {
            consumedKey = k;
            return true;
        }
        // Stil A: Bedienung zu – OK oder ein Pfeil blendet sie ein (die Media3-Leiste hat keine anwählbaren Knöpfe mehr,
        // darum kommt die Taste sonst nirgends an)
        if (ev.getAction() == KeyEvent.ACTION_DOWN && view != null && !osd && isNavKey(k)) {
            view.showController();
            osdKeyAt = ev.getEventTime();
            consumedKey = k;
            return true;
        }
        // In der Leiste navigieren: Ausblende-Zeit neu starten, sonst verschwindet sie mitten im Wählen (nach 4 s)
        if (ev.getAction() == KeyEvent.ACTION_DOWN && view != null && osd && isNavKey(k)) view.showController();
        return super.dispatchKeyEvent(ev);
    }

    private static boolean isNavKey(int k) {
        return k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_DPAD_RIGHT || k == KeyEvent.KEYCODE_DPAD_UP
                || k == KeyEvent.KEYCODE_DPAD_DOWN || k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER;
    }

    private static boolean isMediaKey(int k) {
        return k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || k == KeyEvent.KEYCODE_MEDIA_PLAY || k == KeyEvent.KEYCODE_MEDIA_PAUSE
                || k == KeyEvent.KEYCODE_MEDIA_STOP || k == KeyEvent.KEYCODE_MEDIA_NEXT || k == KeyEvent.KEYCODE_MEDIA_PREVIOUS;
    }

    private boolean handleKey(int k) {
        boolean controls = osd || view.isControllerFullyVisible();
        // Medientasten der Fernbedienung (seit 1.15.20): Play/Pause, Play, Pause, Stop – vorher ohne Wirkung
        if (k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || k == KeyEvent.KEYCODE_MEDIA_PLAY || k == KeyEvent.KEYCODE_MEDIA_PAUSE) {
            if (player == null) return true;
            boolean want = k == KeyEvent.KEYCODE_MEDIA_PLAY || (k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE && !player.getPlayWhenReady());
            if (want) player.play(); else player.pause();
            paintPause();
            return true;
        }
        if (k == KeyEvent.KEYCODE_MEDIA_STOP) { finishWith(); return true; }
        if (live) {
            // Weiter/Zurück-Taste: nächster/voriger Sender
            if (k == KeyEvent.KEYCODE_MEDIA_NEXT) { zap(1); return true; }
            if (k == KeyEvent.KEYCODE_MEDIA_PREVIOUS) { zap(-1); return true; }
            if (k >= KeyEvent.KEYCODE_0 && k <= KeyEvent.KEYCODE_9) { typeDigit(k - KeyEvent.KEYCODE_0); return true; }
            if (k >= KeyEvent.KEYCODE_NUMPAD_0 && k <= KeyEvent.KEYCODE_NUMPAD_9) { typeDigit(k - KeyEvent.KEYCODE_NUMPAD_0); return true; }
            if (!digits.isEmpty() && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER)) { jumpToNumber(); return true; }
            if (k == KeyEvent.KEYCODE_LAST_CHANNEL) { if (lastIdx >= 0) jumpTo(lastIdx); return true; }
            // Bedienung hat sich eben erst von selbst ausgeblendet (unter 1,2 s): Hoch/Runter war noch für die Knöpfe gedacht –
            // Bedienung wieder zeigen statt versehentlich den Sender zu wechseln
            if (!controls && !keyRepeat && (k == KeyEvent.KEYCODE_DPAD_UP || k == KeyEvent.KEYCODE_DPAD_DOWN)
                    && osdHidAt > 0 && android.os.SystemClock.uptimeMillis() - osdHidAt < 1200) {
                osdHidAt = 0;
                view.showController();
                return true;
            }
            // P+/P−: Viele günstige Fernbedienungen (Android-Boxen) senden dafür „Bild auf/ab“ statt „Programm +/−“
            if (k == KeyEvent.KEYCODE_CHANNEL_UP || k == KeyEvent.KEYCODE_PAGE_UP || (!controls && k == KeyEvent.KEYCODE_DPAD_UP)) { zap(-1); return true; }
            if (k == KeyEvent.KEYCODE_CHANNEL_DOWN || k == KeyEvent.KEYCODE_PAGE_DOWN || (!controls && k == KeyEvent.KEYCODE_DPAD_DOWN)) { zap(1); return true; }
        } else {
            // „Nächste Folge“ groß (kurz vor Ende): OK startet sie gleich – auch ohne offene Bedienung
            if (fabBig && aNextFab != null && (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER) && (!controls || aNextFab.hasFocus())) { playNextEp(); return true; }
            // Weiter/Zurück-Taste: nächste/vorige Folge (bei einem einzelnen Film ohne Wirkung)
            if (k == KeyEvent.KEYCODE_MEDIA_NEXT) { playNextEp(); return true; }
            if (k == KeyEvent.KEYCODE_MEDIA_PREVIOUS) {
                if (player != null && player.hasPreviousMediaItem()) { fabReset(); player.seekToPreviousMediaItem(); player.play(); }
                return true;
            }
            if (k == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) { seekNow(30000); return true; }
            if (k == KeyEvent.KEYCODE_MEDIA_REWIND) { seekNow(-15000); return true; }
            if (scrubTo >= 0) {
                if (k == KeyEvent.KEYCODE_DPAD_RIGHT) { seekBy(10000); return true; }
                if (k == KeyEvent.KEYCODE_DPAD_LEFT) { seekBy(-10000); return true; }
                if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER) { commitScrub(); return true; }
                if (k != KeyEvent.KEYCODE_BACK) cancelScrub();
            } else if (controls && aBarRow != null && aBarRow.hasFocus() && (k == KeyEvent.KEYCODE_DPAD_RIGHT || k == KeyEvent.KEYCODE_DPAD_LEFT)) {
                seekBy(k == KeyEvent.KEYCODE_DPAD_RIGHT ? 10000 : -10000);   // Zeitleiste gewählt: Stelle wählen, OK springt
                return true;
            } else if (!controls) {
                if (k == KeyEvent.KEYCODE_DPAD_RIGHT) { seekBy(10000); return true; }   // erst Stelle wählen, OK springt
                if (k == KeyEvent.KEYCODE_DPAD_LEFT) { seekBy(-10000); return true; }
            }
        }
        if (k == KeyEvent.KEYCODE_INFO || k == KeyEvent.KEYCODE_GUIDE) { showInfo(); return true; }
        return false;
    }

    @Override
    public void onBackPressed() {
        if (scrubTo >= 0) { cancelScrub(); return; }
        if (fabBig && !listOpen() && !menuOpen()) { fabBig = false; fabNo = true; fabLeft = -1; paintFab(); return; }   // „Nächste Folge“ ausblenden
        if (listOpen()) { closeList(); if (view != null) view.showController(); return; }
        if (menuOpen()) {
            if (menuDirect) { backToSetBtn(menuSubKind); return; }
            // erst die Auswahl schließen, dann das Menü
            if (menuSub.getVisibility() == View.VISIBLE) { int k = menuSubKind; menuSub.setVisibility(View.GONE); menuSubKind = -1; focusMain(k); }
            else closeMenu();
            return;
        }
        if (view != null && view.isControllerFullyVisible()) {
            backHide = true;   // bewusst geschlossen: Hoch/Runter schaltet danach sofort wieder um
            view.hideController();
            return;
        }
        finishWith();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onPause() {
        super.onPause();
        saveProgress(false);
    }

    /* App in den Hintergrund (z. B. Home-Taste): Player schließen, damit der Zugang frei wird */
    @Override
    protected void onStop() {
        super.onStop();
        if (!isFinishing()) finishWith();
    }

    private void finishWith() {
        if (closing) return;
        if (zapHold) { zapHold = false; noteVisited(); }
        closing = true;
        if (openId == myId) openId = 0;
        Intent data = new Intent();
        if (player != null) {
            saveProgress(true);   // kommt das Ergebnis nicht mehr bei der App an, holt sie die Stelle später ab
            data.putExtra("index", player.getCurrentMediaItemIndex());
            data.putExtra("positionMs", player.getCurrentPosition());
            long d = player.getDuration();
            data.putExtra("durationMs", d == C.TIME_UNSET ? 0L : d);
            // Verbindung sofort freigeben (release folgt erst in onDestroy, das kann Sekunden dauern) –
            // sonst lehnen Zugänge mit nur einer Verbindung die Vorschau in der App ab
            player.stop();
        }
        if (live && !visited.isEmpty()) {
            int[] v = new int[visited.size()];
            for (int k = 0; k < v.length; k++) v[k] = visited.get(k);
            data.putExtra("visited", v);
        }
        // Herz: was in diesem Player gemerkt bzw. entfernt wurde
        ArrayList<Integer> add = new ArrayList<>(), del = new ArrayList<>();
        for (Integer f : favs) if (!favs0.contains(f)) add.add(f);
        for (Integer f : favs0) if (!favs.contains(f)) del.add(f);
        if (!add.isEmpty()) { int[] a = new int[add.size()]; for (int k = 0; k < a.length; k++) a[k] = add.get(k); data.putExtra("favAdd", a); }
        if (!del.isEmpty()) { int[] a = new int[del.size()]; for (int k = 0; k < a.length; k++) a[k] = del.get(k); data.putExtra("favDel", a); }
        data.putExtra("ended", ended);
        data.putExtra("sleep", bySleep);
        if (lastError != null) data.putExtra("error", lastError);
        setResult(RESULT_OK, data);
        finish();
    }

    @Override
    protected void onDestroy() {
        if (openId == myId) openId = 0;
        handler.removeCallbacksAndMessages(null);
        io.shutdownNow();
        if (sound != null) {
            try { sound.release(); } catch (Exception ignored) { }
            sound = null;
        }
        if (player != null) {
            player.release();
            player = null;
        }
        super.onDestroy();
    }
}
