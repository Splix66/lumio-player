// Signiert die Windows-Dateien des Telvo Players über SSL.com eSigner (CodeSignTool).
// electron-builder ruft dieses Skript für jede Datei auf (App, DLLs, ffmpeg, Deinstaller, Installer).
//
// Ohne Zugangsdaten wird nichts signiert: Der Bau läuft dann wie bisher unsigniert durch.
// Benötigte Umgebungsvariablen (kommen im GitHub-Workflow aus den Secrets):
//   ES_USERNAME, ES_PASSWORD, ES_CREDENTIAL_ID, ES_TOTP_SECRET, CODESIGNTOOL_DIR
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const NOETIG = ['ES_USERNAME', 'ES_PASSWORD', 'ES_CREDENTIAL_ID', 'ES_TOTP_SECRET', 'CODESIGNTOOL_DIR'];

// Immer nur eine Datei auf einmal signieren: eSigner lehnt denselben Einmal-Code bei gleichzeitigen Anfragen ab.
let warteschlange = Promise.resolve();

module.exports = async function sign(configuration) {
  const datei = configuration.path;
  const fehlt = NOETIG.filter((n) => !process.env[n]);
  if (fehlt.length) {
    console.log(`  Signieren übersprungen (fehlt: ${fehlt.join(', ')}): ${path.basename(datei)}`);
    return;
  }
  const auftrag = warteschlange.then(() => signieren(datei));
  warteschlange = auftrag.catch(() => {});
  return auftrag;
};

function signieren(datei) {
  const dir = process.env.CODESIGNTOOL_DIR;
  const jarDir = path.join(dir, 'jar');
  const jar = fs.readdirSync(jarDir).find((f) => /^code_sign_tool-.*\.jar$/.test(f));
  if (!jar) throw new Error(`CodeSignTool-Jar nicht gefunden in ${jarDir}`);

  console.log(`  Signiere: ${path.basename(datei)}`);
  for (let versuch = 1; versuch <= 3; versuch++) {
    const r = spawnSync(
      'java',
      [
        '-Xmx1024M',
        '-jar', path.join(jarDir, jar),
        'sign',
        `-username=${process.env.ES_USERNAME}`,
        `-password=${process.env.ES_PASSWORD}`,
        `-credential_id=${process.env.ES_CREDENTIAL_ID}`,
        `-totp_secret=${process.env.ES_TOTP_SECRET}`,
        `-input_file_path=${datei}`,
        '-override=true',
      ],
      { cwd: dir, encoding: 'utf8' }
    );
    const ausgabe = `${r.stdout || ''}${r.stderr || ''}`.trim();
    // CodeSignTool meldet Fehler manchmal mit Exit-Code 0 – deshalb auf die Erfolgsmeldung prüfen.
    if (r.status === 0 && /Code signed successfully/i.test(ausgabe)) return;
    console.log(`  Versuch ${versuch} fehlgeschlagen: ${ausgabe || r.error?.message || 'keine Ausgabe'}`);
    // Neuer Einmal-Code kommt alle 30 Sekunden
    if (versuch < 3) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 31000);
  }
  // Bewusst ohne Befehlszeile in der Meldung, damit kein Passwort im Protokoll landet
  throw new Error(`Signieren fehlgeschlagen: ${path.basename(datei)}`);
}
