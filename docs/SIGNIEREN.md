# Windows-Version signieren (gegen Smart App Control)

Ohne digitale Signatur blockiert Windows 11 (Smart App Control) den Installer und die `Telvo Player.exe`.
Der Bau (`.github/workflows/desktop.yml`) signiert automatisch, sobald die Zugangsdaten als GitHub-Secrets
hinterlegt sind. Ohne Secrets wird wie bisher unsigniert gebaut.

## 1. Zertifikat kaufen (einmalig, macht Eray selbst)

1. Bei **SSL.com** ein **Code-Signing-Zertifikat für Einzelpersonen** kaufen (OV / „Individual Validation“).
   Als Lieferart **eSigner (Cloud-Signieren)** wählen, keinen USB-Token.
2. Identität bestätigen (Ausweis, ggf. Video-Anruf). Das dauert meist einige Tage.
3. Prüfen, welcher **eSigner-Tarif** dazugehört: Abgerechnet wird pro Signatur.
   Ein Windows-Bau braucht etwa **10 Signaturen** (App, DLLs, ffmpeg, Deinstaller, Installer),
   und jeder Push auf `main` baut neu.

## 2. Zugangsdaten holen

Im SSL.com-Konto beim ausgestellten Zertifikat:

- **eSigner einrichten** (PIN festlegen). Dabei den **QR-Code als Text anzeigen lassen**:
  Das ist das **TOTP-Secret** für automatisches Signieren.
- Die **Credential ID** des Zertifikats notieren (steht bei eSigner im Konto).

## 3. Als GitHub-Secrets eintragen

GitHub → `Splix66/lumio-player` → **Settings → Secrets and variables → Actions → New repository secret**:

| Name               | Inhalt                         |
|--------------------|--------------------------------|
| `ES_USERNAME`      | SSL.com-Benutzername           |
| `ES_PASSWORD`      | SSL.com-Passwort               |
| `ES_CREDENTIAL_ID` | Credential ID des Zertifikats  |
| `ES_TOTP_SECRET`   | TOTP-Secret aus Schritt 2      |

Danach signiert jeder Windows-Bau automatisch. Der Schritt **„Signatur prüfen“** im Bau bricht ab,
wenn eine Datei nicht gültig signiert ist.

## Technik

- `desktop/sign.js` wird von electron-builder für jede Datei aufgerufen und nutzt SSL.com CodeSignTool.
- `desktop/package.json` → `win.signtoolOptions.sign` und `win.signExts` (DLLs mitsignieren).
- Gilt nur für Windows. Mac ist nicht betroffen.
- Hinweis: SmartScreen kann bei einem neuen Zertifikat anfangs noch warnen, bis es genug Downloads gesehen hat.
  Smart App Control lässt signierte Dateien aber sofort durch.
