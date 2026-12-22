# CLAUDE.md – Belege (Kaufbelege & Garantien)

## Kurzbeschreibung
- **Zweck:** Kaufbelege mit Fotos erfassen, Garantieende überwachen, Belege exportieren.
- **Zielgerät:** iPhone des Nutzers (iOS 27.2.1, Stand 12.2026), als Homescreen-App (PWA, `display: standalone`, Hochformat).
- **Hosting:** GitHub Pages aus dem öffentlichen Repository `MOTDF2/Belege` (Branch `main`, Root): https://motdf2.github.io/Belege/
- **Daten:** nur lokal auf dem Gerät (IndexedDB), offline nutzbar, kein Login, keine Cloud, kein Server.
- **Aktuelle Version:** 1.5.1 (Service-Worker-Cache `belege-v10`).

## Sprache und Stil
- Deutsch, Schweizer Schreibweise (ss statt ß), D-A-CH-Sprachgebrauch.
- Beträge in CHF, nur metrische Einheiten, Datum in der App als TT.MM.JJJJ.
- Sachlich und direkt, keine Floskeln, Antworten in Stichpunkten.
- Bei Unsicherheit nachfragen statt raten.
- Logikfehler oder Widersprüche in einer Anforderung zuerst melden und Optionen zeigen, erst dann umsetzen.
- Mehrdeutige Anweisung: plausibelste Lesart wählen, in einem Satz nennen, weiterarbeiten.
- Nach jeder Änderung kurz zusammenfassen:
  - was geändert wurde,
  - wie es getestet wurde,
  - was der Nutzer tun muss: in der Regel nur 1–2 Minuten warten, App ganz schliessen und neu öffnen, Version unter «Export» prüfen.

## Arbeitsablauf
- **Änderungen direkt ins Repository schreiben:** Commit auf `main` und pushen. GitHub Pages veröffentlicht automatisch.
- **Commit-Nachrichten:** auf Deutsch, kurz, mit Versionsnummer, z. B. «1.1.1: Teilen ohne title/text, Cache no-store».
- **Falls der Push nicht möglich ist:**
  - dem Nutzer nur die geänderten Dateien liefern, kein ZIP, keine unveränderten Dateien,
  - mit kurzer Anleitung: Dateien auf GitHub hochladen (überschreiben), Commit.

## Dateien
| Datei | Zweck |
|---|---|
| `index.html` | gesamte App: HTML, CSS und JavaScript inline |
| `sw.js` | Service Worker (Offline-Cache, Updates) |
| `manifest.json` | PWA-Manifest: Name «Belege & Garantien», Kurzname «Belege», Icons, Farben |
| `icon-192.png`, `icon-512.png` | App-Icon: weisser Kassenbon mit grünem Häkchen auf #1D5C86 (512 auch als `maskable`) |
| `pdfjs/pdf.min.js`, `pdfjs/pdf.worker.min.js` | pdf.js 4.10.38 (Mozilla, Apache-2.0, Lizenz in `pdfjs/LICENSE`) für die PDF-Ansicht. Original-Endung `.mjs` in `.js` umbenannt, damit GitHub Pages sicher einen JavaScript-MIME-Typ liefert. Unverändert, nicht bearbeiten. |
| `CLAUDE.md` | diese Datei |

Es gibt keinen Build-Schritt und keine Tests im Repository. Einzige Bibliothek ist pdf.js (lokal, siehe oben).

## Pflicht bei jeder Änderung
1. **Version erhöhen:** `const APP_VERSION` in `index.html`. Sie wird unten in der Ansicht «Export» angezeigt.
   - Bisheriges Schema: Fehlerbehebung → Patch (1.0.0 → 1.0.1), neue Funktion → Minor (1.0.1 → 1.1.0).
2. **Cache-Namen erhöhen:** `const CACHE_NAME = 'belege-vN'` in `sw.js`, bei jeder Auslieferung N + 1. Sonst kommen Updates nicht auf dem Gerät an.
3. **Syntax prüfen:** Inline-Script aus `index.html` extrahieren und mit `node --check` prüfen, ebenso `sw.js`.
   - Jede ID, die mit `$('…')` angesprochen wird, muss im HTML existieren. Ein fehlendes Element bricht die ganze App, weil `bind()` beim Start alle Handler bindet.
   - `manifest.json` muss gültiges JSON sein.
4. **Im Browser testen, wenn möglich:** Playwright/Chromium mit 390 × 844 px (iPhone), mobil und Touch.
   - Mindestens prüfen: Erfassen, Bearbeiten, Neustart (Daten bleiben), betroffene Ansicht, keine Fehler in der Konsole.
   - Prüfen, dass nichts horizontal über den Rand ragt (`scrollWidth` ≤ `clientWidth`).
5. **Offen sagen, was nicht getestet werden konnte:** echtes iOS-Standalone-Verhalten, Tastatur, Teilen-Menü, Druckdialog.
6. **Nur nötige Dateien ändern.**
7. **Nach dem Entfernen einer Funktion alle Reste aufräumen:**
   - HTML-Elemente, CSS-Klassen, JS-Funktionen und Event-Bindings,
   - Export-Spalten (CSV, PDF), Backup-Felder, Hinweistexte.

## Datenmodell
- **Datenbank:** IndexedDB `belege-db`, Version `DB_VER = 1`.
- **Object-Store `kv`:** Schlüssel-Wert-Speicher, Zugriff über `Storage.get` / `Storage.set`.
- **Object-Store `fotos`:** `keyPath: 'id'`, Zugriff über `Fotos.get` / `put` / `del` (bewusst kein Lesen aller Fotos auf einmal).
- Eine Schemaänderung erfordert `DB_VER + 1` und eine Ergänzung in `onupgradeneeded`, ohne bestehende Stores zu löschen.

### Schlüssel im Store `kv`
| Schlüssel | Inhalt |
|---|---|
| `belege` | Array von Beleg-Objekten |
| `settings` | `{ vorlauf, backupTage }` |
| `meta` | `{ lastBackup, lastOpen, lastNotice }` |
| `listen` | `{ haendler: [String], kategorie: [String] }` |
| `aufraeumen` | `true` während eines Imports, sonst `false` oder nicht vorhanden |

### Beleg
| Feld | Typ / Einheit | Bemerkung |
|---|---|---|
| `id` | String | `crypto.randomUUID()`, Fallback: Zeitstempel + Zufall |
| `name` | String | Pflicht |
| `haendler` | String | `''` wenn leer |
| `kategorie` | String | `''` wenn leer |
| `preis` | Number in CHF oder `null` | auf 2 Nachkommastellen gerundet |
| `serien` | String | Seriennummer |
| `notizen` | String | |
| `kauf` | String `YYYY-MM-DD` | Pflicht |
| `ende` | String `YYYY-MM-DD` | Pflicht, ≥ `kauf` |
| `rueckgabe` | String `YYYY-MM-DD` oder `''` | Rückgabefrist (ab 1.3.0), ≥ `kauf` |
| `vorlauf` | Number 0–365 oder `null` | Hinweis-Tage pro Beleg (ab 1.3.0), `null` = Standard aus `settings.vorlauf` |
| `fotos` | Array von Foto-IDs | Reihenfolge = Anzeige, erstes Foto = Vorschaubild |
| `dokumente` | Array von `{ id, name, groesse }` | PDF-Dokumente (ab 1.3.0), Daten im Store `fotos`, `groesse` in Byte |
| `erstellt`, `geaendert` | ISO-Zeitstempel | |

### settings
- `vorlauf`: Tage, 0–365, Standard 30.
- `backupTage`: Tage, 7–365, Standard 30.
- Leeres Eingabefeld = Standard 30.
- Beim Laden und beim Backup-Import über `normSettings()` auf diese Bereiche begrenzt.

### meta
- `lastBackup`, `lastOpen`, `lastNotice`: Datum `YYYY-MM-DD` oder `null`.
- `meta` ist **nicht** im Backup enthalten.

### Foto (Store `fotos`)
- `{ id, type: 'image/jpeg', data: ArrayBuffer, thumb: ArrayBuffer }`
- `data` (`FOTO_GR`): lange Seite max. 2400 px, JPEG-Qualität 0,82 (bis 1.4.1: 1600 px).
- `thumb` (`THUMB_GR`): lange Seite max. 240 px, JPEG-Qualität 0,72.
- **Lange, schmale Bilder (Kassenbons):** Die kurze Seite bleibt mindestens 1000 px (`thumb`: 160 px), solange die lange Seite 8000 px (`thumb`: 960 px) nicht überschreitet (`bildFaktor()`). Nie vergrössern.
- Vor 1.5.0 erfasste Fotos bleiben, wie sie sind; das Original wird nicht gespeichert.
- Transparente Bereiche werden weiss gefüllt.
- **PDF-Dokumente** liegen im selben Store: `{ id, type: 'application/pdf', name, data: ArrayBuffer, thumb: null }`. Max. 25 MB pro Datei, Prüfung auf `%PDF-` im Dateikopf. Kein Vorschaubild (seit 1.4.0 mit pdf.js machbar, nicht umgesetzt); in der Liste steht «PDF» als Platzhalter, wenn ein Beleg Dokumente, aber keine Fotos hat.

### Backup-Datei (JSON)
- **Struktur:** `{ app: 'belege', format: 1, version, exportiert (ISO), settings, listen, belege, fotos: [{ id, type, data (Base64), thumb (Base64 oder null), name? }] }`. PDF-Dokumente sind in `fotos` enthalten (`type: 'application/pdf'`, `thumb: null`, mit `name`).
- **Gültig nur mit:** `app === 'belege'` und Arrays `belege` und `fotos`.
- **Unvollständige Belege** (ohne `id`, `name`, `kauf` oder `ende` im Format `YYYY-MM-DD`) werden beim Import übersprungen; die Rückfrage nennt ihre Anzahl. Enthält das Backup Belege, aber keinen gültigen, bricht der Import ab.
- **Erstellen (ab 1.5.1):** `backupBlob()` liest Foto für Foto und baut die Datei als Blob aus Teilstücken. Nur Fotos und PDFs, die zu einem Beleg gehören. `fotos` steht am Schluss, das Format ist unverändert.
- **Lesen (ab 1.5.1):** `backupLesen()` geht die Datei in Stücken von 4 MB durch und merkt sich pro Foto nur die Position. Nie die ganze Datei mit `text()`/`JSON.parse` laden. Abgeschnittene Dateien werden vor der Rückfrage abgelehnt.
- **Import ersetzt alles,** nach einer Rückfrage, in dieser Reihenfolge:
  1. Markierung `aufraeumen` setzen, neue Fotos einzeln unter **neuen IDs** dazulegen.
  2. belege, settings und listen in einer Transaktion umschalten.
  3. `aufraeumen()` löscht Fotos ohne Beleg: bei Erfolg die alten, bei einem Fehler die neuen. Nach einem Absturz läuft es beim nächsten Start.
  - Bei einem Fehler bleiben die bisherigen Daten unverändert. Während des Imports braucht es kurz Platz für beide Bestände.

### Abwärtskompatibilität (Pflicht)
- Bestehende Daten und alle früheren Backups müssen weiter laden.
- Beim Laden und beim Import läuft jeder Beleg durch `normBeleg()`: Standardwerte `fotos: []`, `dokumente: []`, `rueckgabe: ''`, `vorlauf: null`, ungültige Werte werden korrigiert.
- **Backup ohne `listen` (vor 1.1.0):** Die Listen werden aus den Belegen plus `KAT_VORSCHLAEGE` aufgebaut.
- **Erster Start ohne `listen` im Speicher:** Die Listen werden aus den bestehenden Belegen aufgebaut (Kategorien zusätzlich mit den Vorschlägen) und gespeichert.
- **Neue Felder:** immer mit Standardwert ergänzen, nie voraussetzen.
- **Format:** `format: 1` nur erhöhen, wenn alte Backups nicht mehr direkt lesbar sind. Dann einen Import-Pfad für das alte Format einbauen.

## Fachregeln
### Garantiestatus
- **Resttage:** `ende − heute` in Kalendertagen, lokale Zeit, jeweils Mitternacht.
- **Status:**

  | Resttage | Status |
  |---|---|
  | < 0 | abgelaufen |
  | 0 bis Vorlauf | läuft bald ab |
  | > Vorlauf | gültig |

- **Vorlauf:** `b.vorlauf`, falls gesetzt, sonst `settings.vorlauf` (`vorlaufVon(b)`).

- Der Tag des Garantieendes zählt noch als gültig («läuft heute ab»).
- **Ansichten:**
  - «Mit Garantie» enthält alle Belege mit Resttage ≥ 0, also inkl. «läuft bald ab».
  - «Läuft bald ab» enthält 0 bis Vorlauf des Belegs.
  - «Abgelaufen» enthält < 0.
- **Restzeit-Text:**
  - bis 60 Tage in Tagen,
  - darüber in Monaten (1 Monat = 30,44 Tage),
  - ab 24 Monaten als «J. + Mt.».
  - Sonderfälle: «läuft heute ab», «noch 1 Tag», «seit gestern abgelaufen».
- **Fortschrittsbalken:** zeigt den verbleibenden Anteil `(ende − heute) / (ende − kauf)`, begrenzt auf 0–1.

### Rückgabefrist (ab 1.3.0)
- Optionales Datum `rueckgabe`. Offen, solange heute ≤ `rueckgabe` (der letzte Tag zählt noch).
- Beeinflusst den Garantiestatus nicht.
- **Anzeige:** in der Liste «Rückgabe noch N Tage», solange offen; in der Detailansicht als Zeile «Rückgabe bis».
- **Hinweis:** Endet die Frist in höchstens `RUECK_TAGE = 7` Tagen, erscheint sie im Start-Hinweis und als Banner in «Mit Garantie».

### Erfassen und Bearbeiten
- **Pflichtfelder:** Bezeichnung, Kaufdatum, Garantieende.
  - Garantieende vor dem Kaufdatum ist ein Fehler.
  - Fehler werden oben im Formular angezeigt.
- **Neuer Beleg:** Kaufdatum = heute, Garantieende = heute + 2 Jahre, Schnellwahl «2 Jahre» aktiv.
- **Schnellwahl 1, 2, 3 oder 5 Jahre:** Ende = Kaufdatum + n Jahre, gleiches Datum. 29.02. wird in einem Nicht-Schaltjahr zu 28.02.
  - Bei aktiver Schnellwahl rechnet eine Änderung des Kaufdatums das Ende neu.
  - Ein manuell geändertes Ende aktiviert die passende Schnellwahl oder keine.
- **Rückgabefrist:** Schnellwahl «keine», 14 oder 30 Tage ab Kaufdatum; gleiche Logik wie bei der Garantie-Schnellwahl. Rückgabe vor dem Kaufdatum ist ein Fehler.
- **Hinweis Tage vor Garantieende:** leer = Standard (Platzhalter zeigt ihn), sonst ganze Zahl 0–365.
- **PDF-Dokumente:** mehrere pro Beleg, gleiche Regeln wie bei Fotos (erst beim Sichern speichern, entfernte erst nach erfolgreichem Sichern löschen, beim Löschen des Belegs mitlöschen).
- **Preis:** Eingabe mit Komma oder Punkt. Apostroph und Leerzeichen werden entfernt. Erlaubt ist nur eine Zahl ≥ 0.
- **Fotos:** mehrere pro Beleg.
  - Neue Fotos werden erst beim Sichern gespeichert.
  - Entfernte Fotos werden erst nach erfolgreichem Sichern gelöscht.
  - Beim Löschen eines Belegs werden seine Fotos mitgelöscht, nach einer Bestätigung.
- **Abbrechen** fragt nach, wenn Eingaben geändert wurden (`formStand()`), sonst schliesst das Formular direkt.
- Nach dem Bearbeiten öffnet sich wieder die Detailansicht, nach einem neuen Beleg die Liste.

### Händler- und Kategorienliste
- Einträge sind eindeutig ohne Rücksicht auf Gross-/Kleinschreibung und alphabetisch sortiert (`localeCompare 'de-CH'`, `sensitivity: 'base'`).
- **Eingabe im Formular:** Die Liste filtert beim Tippen (enthält-Suche). Treffer mit gleichem Anfang stehen oben, der Treffer ist fett markiert. Der Pfeil zeigt die ganze Liste.
- **Vorhandener Eintrag:** Er wird mit der gespeicherten Schreibweise übernommen («digitec» → «Digitec»).
- **Neuer Eintrag:** Er erscheint als «Neu: …» und kommt erst **beim Sichern des Belegs** in die Liste, nicht schon beim Tippen. Das ist ein Entscheid gegen Tippfehler-Einträge.
- **Bearbeiten in der Ansicht «Export»:** Hinzufügen, Umbenennen, Löschen. Bei jedem Eintrag steht die Anzahl Belege, die ihn verwenden.
  - **Umbenennen:** Der neue Name wird in allen Belegen übernommen. Gibt es den Namen schon, wird nach einer Rückfrage zusammengeführt.
  - **Löschen eines verwendeten Eintrags:** Eine zweite Rückfrage entscheidet, ob er auch aus den Belegen entfernt wird.
  - Bleibt der Eintrag in einem Beleg stehen, kommt er beim nächsten Sichern dieses Belegs wieder in die Liste.
- **Kategorie-Filter in der Liste:** zeigt nur Kategorien, die in Belegen verwendet werden, nicht die ganze Liste. Vergleich ohne Rücksicht auf Gross-/Kleinschreibung («küche» = «Küche»).
- **Kategorie-Vorschläge** (`KAT_VORSCHLAEGE`): Elektronik, Computer & Handy, Haushalt, Küche, Werkzeug, Garten, Möbel, Sport & Freizeit, Kleidung, Fahrzeug, Sonstiges.

### Liste, Suche, Sortierung
- **Suche:** enthält-Suche ohne Rücksicht auf Gross-/Kleinschreibung in Bezeichnung, Händler, Kategorie, Seriennummer, Notizen und Namen der PDF-Dokumente.
- **Sortierung:** wird pro Ansicht gemerkt, nur während der Sitzung.
  - Standard: Garantieende aufsteigend, bei «Abgelaufen» absteigend.
  - «Teuerste zuerst»: Belege ohne Preis stehen am Schluss.
- **Zusammenfassung über der Liste:** Anzahl Belege und Warenwert (Summe der Preise der gefilterten Liste in CHF).
- **Fusszeile:** Zähler je Ansicht. «Läuft bald ab» ist orange, wenn der Zähler > 0 ist.

### Hinweise (keine Push-Benachrichtigung)
- **Start-Hinweis:** höchstens einmal pro Tag (`meta.lastNotice`).
  - Er listet Rückgabefristen, die in höchstens 7 Tagen enden, die Belege, die innerhalb ihres Vorlaufs ablaufen, und die seit dem letzten Öffnen abgelaufenen: `ende ≥ lastOpen` und `ende < heute`.
  - Er erscheint beim Start und beim Zurückkehren in die App, wenn ein neuer Tag begonnen hat (`tagesCheck()`, Vergleich mit `meta.lastOpen`). Ist ein Formular, die Detailansicht oder ein Dialog offen, wartet er bis zum Schliessen des Sheets.
  - Beim allerersten Start gibt es keine «seit letztem Öffnen»-Liste.
- **Banner in «Mit Garantie»:**
  - Rückgabefristen, die in höchstens 7 Tagen enden (mit Namen und Datum).
  - Anzahl Belege, die bald ablaufen.
  - Backup-Erinnerung, wenn Belege vorhanden sind und noch kein Backup existiert oder das letzte Backup ≥ `backupTage` alt ist.
- `lastBackup` wird erst gesetzt, wenn die Datei erfolgreich geteilt oder heruntergeladen wurde (nicht bei Abbruch).

### Export
- **Auswahl:** alle, mit Garantie, läuft bald ab, abgelaufen. Immer sortiert nach Garantieende aufsteigend.
- **PDF-Datei** (Knopf «PDF erstellen», ab 1.2.0): eigener Generator ohne Bibliothek (`makePdf()` → `pdfFile()`), Ausgabe über `deliver`.
  - A4, Rand 14 mm, Fusszeile mit Titel, Stand und «Seite x von y».
  - Inhalt: Titel, Tabelle (Kopf wiederholt sich pro Seite; Zusatzzeile unter der Bezeichnung über `subZeile()`: Seriennummer, Rückgabe bis, Anzahl PDF), optional pro Beleg ein Abschnitt mit Fotos (Häkchen «Fotos ins PDF übernehmen»), Fotos max. 85 × 120 mm, zwei pro Reihe.
  - Schrift: PDF-Standardschriften Helvetica/Helvetica-Bold mit WinAnsi-Codierung, Breitentabelle `PDF_W`. Nicht darstellbare Zeichen (z. B. Emoji, ✓) werden zu «?».
  - Fotos werden als JPEG direkt eingebettet (`DCTDecode`), Grösse aus dem JPEG-Kopf (`jpegInfo()`).
  - Dateiname: `belege-<auswahl>-<YYYY-MM-DD>.pdf`.
- **Druckdialog** (Knopf «Über Druckdialog drucken», Alternative für Computer): `window.print()`, Bereich `#printArea`, gleicher Inhalt per CSS `@media print`.
- **CSV:**
  - Format: Semikolon, BOM `﻿`, CRLF, Datum TT.MM.JJJJ, Preis mit Punkt und 2 Nachkommastellen.
  - Spalten: Bezeichnung, Händler, Kategorie, Preis CHF, Kaufdatum, Garantieende, Resttage, Status, Seriennummer, Notizen, Anzahl Fotos, Rückgabe bis, Anzahl PDF (die letzten zwei ab 1.3.0, hinten angehängt).
  - Dateiname: `belege-<auswahl>-<YYYY-MM-DD>.csv`.
- **Backup:** `belege-backup-<YYYY-MM-DD>.json`.
- **Datei ausgeben** (`deliver`): Teilen-Menü mit Datei, wenn `navigator.canShare({files})` es erlaubt, sonst Download.
  - Bei `NotAllowedError` (Tipp-Geste abgelaufen) erscheint der Dialog «Datei bereit» mit einem zweiten Tipp. Scheitert auch dieser, wird die Datei heruntergeladen.
- **Einzelbeleg teilen:** Fotos als JPEG, PDF-Dokumente plus eine Datei `<Name>.txt` mit allen Feldern (`belegText()`).
  - Fallback 1: Fotos und PDF, nur Fotos oder nur die `.txt`-Datei, je nachdem, was `canShare` erlaubt.
  - Fallback 2: Ohne Teilen-Funktion werden die Daten in die Zwischenablage kopiert.
  - «Teilen» ist gesperrt, bis alle Dateien geladen sind. `detailLauf` bricht veraltete Ladevorgänge ab (sonst fehlende oder doppelte Dateien).
- **PDF-Dokument ansehen** (ab 1.4.0, Detailansicht, «Öffnen»): Vollbild-Ansicht `#pdfView` in der App mit pdf.js (`openDoc()`).
  - pdf.js wird erst beim ersten Öffnen per `import()` geladen (`loadPdfjs()`), Worker `pdfjs/pdf.worker.min.js`, `isEvalSupported: false`.
  - Alle Seiten untereinander, Breite = Bildschirmbreite; Zoom über −/+ (100, 150, 200, 300 %), keine Fingerzoom-Geste (global gesperrt).
  - Nur sichtbare Seiten (± 600 px) werden gerendert, weit entfernte wieder freigegeben (`IntersectionObserver`). Pixel pro Seite max. 12 Mio., Pixeldichte max. 3 (bei Zoom max. 2), wegen der Canvas-Grenzen auf dem iPhone.
  - Passwortgeschützte oder defekte PDFs: Meldung in der Ansicht, «Teilen» bleibt möglich.
  - «Teilen» in der Ansicht (`shareDoc()`): Teilen-Menü mit der Datei, sonst neues Fenster bzw. Download. Die Dateien werden beim Öffnen der Detailansicht vorgeladen (`detailDocs`), damit `share()` direkt im Tipp-Handler läuft.
  - Ohne mitgelieferte Standardschriften/CMaps von pdf.js: Nicht eingebettete Schriften werden durch Systemschriften ersetzt; asiatische Schriften ohne Einbettung können fehlen.

## Technische Grundregeln
- **Keine externen Abhängigkeiten über CDN:** keine Schriften, Bibliotheken oder Bilder von fremden Servern. Voraussetzung für den Offline-Betrieb.
  - Falls je eine Bibliothek nötig ist: lokal ins Repository legen und in `CORE` in `sw.js` aufnehmen (so umgesetzt für pdf.js in `pdfjs/`).
  - Ersatzlösungen: PDF über eigenen Generator (`makePdf()`), Diagramme als eigenes SVG/CSS, CSV statt Excel-Bibliothek.
- Keine Schlüssel, Passwörter oder persönlichen Daten im Repository, denn es ist öffentlich.
- **Speicher:** nur IndexedDB über die bestehenden Schichten `Storage` und `Fotos`. Kein `localStorage`.
- **Teilen auf iOS:** `navigator.share({ files })` **ohne** `title`/`text`.
  - Text, der mitgehen soll, wird als `.txt`-Datei angehängt.
- **Service Worker:**
  - `index.html` und `manifest.json` network-first mit `cache: 'no-store'` (Timeout 4 s, danach Cache).
  - Umsetzung über `freshFetch(url)`: Holen per URL, weil sich Navigations-Requests nicht mit Optionen kopieren lassen.
  - Umgeleitete Antworten werden in eine saubere `Response` kopiert, weil Safari sie sonst verweigert.
  - Icons und `pdfjs/` cache-first (ändern sich nur mit neuem `CACHE_NAME`); beide sind in `CORE` vorgeladen, damit die PDF-Ansicht offline funktioniert.
  - **Installation nur vollständig:** Fehlt eine Datei aus `CORE`, schlägt sie fehl und der alte Cache bleibt aktiv. Den Fehler nie abfangen (Fehler bis 1.4.0: App startete danach offline nicht mehr).
  - `skipWaiting()` erst nach erfolgreichem Vorladen, danach `clients.claim()`.
- **Schrift:** Systemschrift-Stack `'Aptos','Segoe UI',system-ui,-apple-system,sans-serif`.
- **Farben:** CSS-Variablen in `:root`, Dunkelmodus über `prefers-color-scheme: dark`.
  - Statusfarben: `--ok` (gültig), `--soon` (läuft bald ab), `--exp` (abgelaufen).
- Benutzertexte immer mit `esc()` escapen, bevor sie in `innerHTML` kommen.

## iOS-Erkenntnisse
- `apple-mobile-web-app-status-bar-style` = `default`. `black-translucent` ist seit iOS 26.1 fehlerhaft.
- **Höhen per JS statt `100vh`/`100dvh`:** Keine `vh`/`dvh`/`svh`-Einheiten für Höhen verwenden.
  - Kopf- und Fusszeile sind `position: fixed`, ihre Höhe wird per JS gemessen (`measure()` → `--hh`, `--fh`) und als Body-Padding verwendet.
  - Die Seite selbst scrollt, die Toolbar ist `position: sticky`.
  - Die Safe-Area steht im Padding (`env(safe-area-inset-*)`).
  - **Foto-Vollbild und Dialoge:** `max-height: 100 %` des `position: fixed`-Elements mit `top: 0` / `bottom: 0`.
- **Formulare und Detailansicht (`.sheet`):** Sie werden per `fitSheets()` auf `visualViewport` gelegt (top und height), damit sie bei offener Tastatur ganz nach oben und unten scrollen.
  - `keepFocusVisible()` schiebt das aktive Feld in den sichtbaren Bereich.
  - Sheets scrollen nur vertikal (`overflow-x` gesperrt, `touch-action: pan-y`).
- **Unsichtbare Datei-Inputs (`.vh`):** mit `top:0; left:0` verankern. Sonst ragen sie über den Rand, und der Bildschirm lässt sich seitlich verschieben (Fehler in 1.0.0).
- **Eingabefelder:** mindestens 16 px Schrift. Formularfelder sind weiss (`--surface`) hinterlegt.
- **Kein Zoom:** `maximum-scale=1` im Viewport, `touch-action: manipulation` global über `*`. `.sheet` überschreibt mit `pan-y`.
- **Fokus synchron im Tipp-Handler setzen,** nicht in `setTimeout` oder nach `await`. Sonst öffnet iOS die Tastatur nicht.
- **Bei Layoutproblemen:** nach Screenshot und iOS-Version fragen, statt blind zu korrigieren.
- **Getrennte Speicher:** Safari und Homescreen-App haben getrennte Daten. Backup und Wiederherstellung immer in der Homescreen-App.
- **Updates:** erscheinen erst nach dem vollständigen Schliessen und Neuöffnen der App.

## Bekannte offene Punkte und Einschränkungen
- **Druckdialog (`window.print()`) funktioniert in der Homescreen-App auf dem iPhone nicht** (Rückmeldung 01.12.2026, iOS 27.2.1). Ursache nicht geklärt. Seit 1.2.0 erzeugt die App die PDF-Datei selbst; der Druckdialog bleibt als Alternative.
- **Keine echte Benachrichtigung bei geschlossener App:** Entscheid «nur In-App-Hinweis». Push braucht einen Server, Kalender-Export (.ics) wurde abgelehnt.
- Keine Synchronisation zwischen Geräten. Datensicherung nur über das JSON-Backup.
- Rückfragen nutzen native `confirm()`-Dialoge.
- **Auf dem iPhone bestätigt** (bis 1.1.1): Tastatur- und Breiten-Fix, Auswahlliste bei offener Tastatur, Teilen nur mit Dateien inkl. `.txt`, Service Worker mit `no-store`, Foto-Vollbild, Zoom-Sperre.
- **In 1.2.0 geänderte Punkte, auf dem iPhone noch nicht geprüft:**
  - PDF-Datei über das Teilen-Menü (inkl. Fotos, Anzeige in «Dateien»),
  - Backup-Import mit Prüfung und begrenzten Einstellungen,
  - Kategorie-Filter ohne Gross-/Kleinschreibung.
- **In 1.3.0 neu, auf dem iPhone noch nicht geprüft:**
  - PDF auswählen (Dateiauswahl aus «Dateien»/Mail-Anhängen),
  - «Teilen» eines PDF-Dokuments,
  - Datumsfeld «Rückgabe möglich bis» leer lassen bzw. leeren.
- **In 1.4.0 neu, auf dem iPhone noch nicht geprüft:** PDF-Ansicht in der App (Laden von pdf.js als Modul und Worker in der Homescreen-App, Darstellung, Zoom, Speicherverhalten bei grossen PDFs, offline).
- **In 1.4.1 behoben, auf dem iPhone noch nicht geprüft:** Hinweis bei neuem Tag ohne Neustart, Rückfrage beim Abbrechen, Teilen erst nach dem Laden, Update bei schlechtem Netz.
- **In 1.5.0 neu, auf dem iPhone noch nicht geprüft:** höhere Fotoauflösung (Lesbarkeit, Verarbeitungszeit, Dateigrösse).
- **In 1.5.1 geändert, auf dem iPhone noch nicht geprüft:** grosses Backup erstellen, teilen und laden.
- **Offen aus der Prüfung (22.12.2026):** lange Bons bleiben im Export-PDF klein (max. 85 × 120 mm), PDF-Vorschaubild, Sortierung nach Rückgabefrist.
- **Offen aus dem App-Vergleich (06.12.2026):** Foto drehen/zuschneiden, Standort/Raum mit Versicherungs-PDF. Abgelehnt bzw. nicht empfohlen: OCR, Erinnerung bei geschlossener App, Sync.
