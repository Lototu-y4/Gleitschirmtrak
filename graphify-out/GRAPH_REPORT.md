# Graph Report - Gleitschirmtrak  (2026-12-04)

## Corpus Check
- 76 files · ~118,185 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 978 nodes · 2291 edges · 41 communities (36 shown, 5 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 202 edges (avg confidence: 0.88)
- Token cost: 380,125 input · 0 output

## Community Hubs (Navigation)
- Flugbuch und Logbuch
- Karte und Kartencache
- Aufzeichnung und Speicher
- Instrumente, NMEA und Gelände
- IGC-Parser und Analyse (Python)
- Geländeberichte und Abfrage-CLI
- Kreiserkennung und Phasenwahl
- Wind und Auswertung
- Start- und Landeerkennung
- Design-Varianten der Oberfläche
- Kachelbau Gelände
- App-Start und Einstellungen
- Flugseiten-Modell (Seiten)
- Gelände lesen (Python)
- Download Rohdaten
- Terrain-Klasse
- Verifikation und Icons
- Wind- und Kreistests, Simulator
- Core-Tests und Gleitzahl
- PWA-Tests
- Flugseiten-Editor
- Node-Testgerüst
- XContest-Distanzwertung
- Flugseiten-Tests
- Gelände-Tests (Python)
- ZIP-Sicherung
- Rohraster
- Flugseiten-Kacheln
- Unterpfad-Testserver
- App-Icons
- Flugseiten und Autowechsel
- Flugbuch-Tests
- XContest-Tests
- XContest-Prüfwerkzeug
- Starterkennung-Tests
- Einstellungs-Navigation
- JS-Paketmetadaten
- Startbild Aletschgletscher
- Editor-Zustand
- Starterkennung-Einstellfelder
- Wind-Einstellfelder

## God Nodes (most connected - your core abstractions)
1. `Top-level wiring: event handlers, timers, startup sequence` - 103 edges
2. `log()` - 39 edges
3. `Core (pure functions module)` - 35 edges
4. `errText()` - 33 edges
5. `Grid` - 30 edges
6. `Seiten (free-grid flight page model, pure functions)` - 27 edges
7. `rec (recording state)` - 25 edges
8. `fb (logbook state)` - 25 edges
9. `createKreisDetektor()` - 22 edges
10. `render() main display loop` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Graph-Abfragen (query, path, explain, affected)` --references--> `Gelaende`  [INFERRED]
  CLAUDE.md → agl-terrain/js/terrain.js
- `Verwenden` --references--> `Gelaende`  [INFERRED]
  CLAUDE.md → agl-terrain/js/terrain.js
- `A JS=Python Parität (10 m)` --references--> `Terrain`  [INFERRED]
  agl-terrain/output/verifikation/verifikation_10m.md → agl-terrain/scripts/agl/terrain.py
- `A JS=Python Parität (25 m)` --references--> `Terrain`  [INFERRED]
  agl-terrain/output/verifikation/verifikation_25m.md → agl-terrain/scripts/agl/terrain.py
- `ende()` --indirect_call--> `pos()`  [INFERRED]
  zip.js → tests/xcontest.test.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Fünf Bedienkonzepte zum Anordnen der Flugseiten** — design_flugseiten_varianten_liste_mit_griffen, design_flugseiten_varianten_wackelmodus, design_flugseiten_varianten_baukasten, design_flugseiten_varianten_seitenuebersicht, design_flugseiten_varianten_alles_auf_einen_blick [EXTRACTED 1.00]
- **Drei Fluganzeige-Vorschläge nach Wingman** — design_varianten_variante_a, design_varianten_variante_b, design_varianten_variante_c [EXTRACTED 1.00]
- **Verifikationsprüfungen A bis D (25 m)** — agl_terrain_output_verifikation_verifikation_25m_js_python_paritaet, agl_terrain_output_verifikation_verifikation_25m_gipfel_seen, agl_terrain_output_verifikation_verifikation_25m_naehte, agl_terrain_output_verifikation_verifikation_25m_gitter_minus_roh [EXTRACTED 1.00]
- **Liquid-Glass-Entwürfe G1 bis G3** — design_startseite_varianten_g1, design_startseite_varianten_g2, design_startseite_varianten_g3 [EXTRACTED 1.00]
- **Vom erkannten Start bis zu Logbuch und Sicherung** — readme_start_landeerkennung, readme_logbuch, readme_xcontest_distanz, readme_sicherung [EXTRACTED 1.00]
- **Kreise, Seitenwechsel und Windschätzung** — readme_nmea_datenquellen, readme_kreiserkennung, readme_phasenwahl, readme_windschaetzung, readme_kachel_wind [EXTRACTED 1.00]
- **Memory, IndexedDB, network tile caching** — index_terrainload, index_terraingetbytes, index_kartenladen, index_kartenkachel, index_indexeddb_flugapp_terrain, index_indexeddb_flugapp_karte [INFERRED 0.85]
- **BLE data to instrument pipeline** — index_ondata, index_handleline, index_ingestline, index_parsesentence, index_computeinstrument, index_renderinstrumentpage [INFERRED 0.95]
- **Takeoff to recording to logbook flow** — index_slstart, index_recstart, index_recflush, index_sllandung, index_recstop, index_fbnachaufzeichnung [INFERRED 0.95]
- **Geländekachel-Pipeline von swisstopo bis AGL** — agl_terrain_readme_swissaltiregio, agl_terrain_readme_max_resampling, agl_terrain_readme_kachelformat, agl_terrain_readme_terrain_js, readme_hoehe_ueber_grund [INFERRED 0.95]

## Communities (41 total, 5 thin omitted)

### Community 0 - "Flugbuch und Logbuch"
Cohesion: 0.07
Nodes (82): analysiere(), aufzeichnungLesen(), bereinigen(), distanz(), einstellungenLesen(), einstellungenVerzeichnis(), einstellungWertOk(), flugAbschnitt() (+74 more)

### Community 1 - "Karte und Kartencache"
Cohesion: 0.05
Nodes (71): buildKarteSettingsUI(), cacheVersionZeigen(), checkOffline() service worker registration, computeZiel(), fbAnsicht(), fbKarteSchieben(), fbKarteZeichnen(), fbKarteZoom() (+63 more)

### Community 2 - "Aufzeichnung und Speicher"
Cohesion: 0.07
Nodes (64): buildDiagReport(), closeInterrupted(), connectGatt(), decodePreview(), deleteSession(), deliverFile() share or download, detectInterrupted(), diag (diagnosis journal) (+56 more)

### Community 3 - "Instrumente, NMEA und Gelände"
Cohesion: 0.06
Nodes (65): aglOf(), buildIgc(), checkLine(), compass8(), computeInstrument(), computeThermGain(), computeWind(), Core (pure functions module) (+57 more)

### Community 4 - "IGC-Parser und Analyse (Python)"
Cohesion: 0.07
Nodes (31): Analyse, analysiere(), auffaelligkeiten(), bodengeschwindigkeit(), lade_fluege(), main(), md_tabelle(), phasen() (+23 more)

### Community 5 - "Geländeberichte und Abfrage-CLI"
Cohesion: 0.07
Nodes (33): Kurzbericht Geländedaten und Flugvergleich, Kachelsätze 25 m (1140) und 10 m Testgebiet (51), Negative AGL im Steilfels (Mythen) als Rasterartefakt, Nicht geprüft: iPhone/Bluefy, Offline-Speicher, Download-Hash, Vergleich 25 m / 10 m, bilinear / nächster Punkt gegen Rohdaten, aus, basis, g (+25 more)

### Community 6 - "Kreiserkennung und Phasenwahl"
Cohesion: 0.07
Nodes (41): Aktualisieren, Graph-Abfragen (query, path, explain, affected), Graph aktualisieren (graphify update vs. /graphify --update), Wissensgraph des Projekts (graphify-out), graphify: Wissensgraph des Projekts, Verwenden, geschwVektoren(), kopfWert() (+33 more)

### Community 7 - "Wind und Auswertung"
Cohesion: 0.07
Nodes (36): kwNotiz(), windFenster(), Auswertung aufgezeichneter Flüge zur Prüfung (werkzeuge/auswertung.js), Anzeige Kachel Wind mit Pfeil, Windschätzung aus Kreisen (wind.js), alle, analysiere(), dateien (+28 more)

### Community 8 - "Start- und Landeerkennung"
Cohesion: 0.07
Nodes (31): Entwurfsgalerie Flugseiten mit Drag and Drop, Standardseiten Gleiten, Thermik, Karte, Luftraum, Info, Gemeinsame Ziehregeln (Tauschen, Karten nur im grossen Kasten, Standard bleibt), README Flug-Anzeige XCTracer, Bedienung (Start, Fluganzeige, Einstellungen, Debug), Einstellungen in der Sicherung, Berechnungen über gleitende Zeitfenster, Flugseiten bearbeiten (Wackelmodus) (+23 more)

### Community 9 - "Design-Varianten der Oberfläche"
Cohesion: 0.06
Nodes (33): Startseite Varianten (10 Entwürfe), Aletsch-Foto als durchgehender Hintergrund (startbild.webp), Entwurf 4 Avionik (Glascockpit), build() Galerie der Startseiten-Entwürfe, Einstellungen oberste Ebene (SET), Reiter im Flug: Gleiten, Thermik, Karte, Luftraum, Info, Menü (FTABS), ftabs() Flugreiter-Baustein, G1 Glas: Schwebende Kapsel (+25 more)

### Community 10 - "Kachelbau Gelände"
Cohesion: 0.12
Nodes (16): Grid, baue_vrt(), formatiere_groessen(), groessenuebersicht(), _init_worker(), kachel_kandidaten(), kandidaten_aus_igc(), main() (+8 more)

### Community 11 - "App-Start und Einstellungen"
Cohesion: 0.10
Nodes (22): Top-level wiring: event handlers, timers, startup sequence, applyWindSettings(), bindNumber(), buildSeitenListe(), buildSettingsUI(), buildSlSettingsUI(), buildWindSettingsUI(), clampInt() (+14 more)

### Community 12 - "Flugseiten-Modell (Seiten)"
Cohesion: 0.22
Nodes (24): Seiten.ausAlt(), Seiten.ausAltSeite(), Seiten.entferne(), Seiten.frei(), Seiten.ganz(), Seiten.groesse(), Seiten.hatKarte(), Seiten.istKarte() (+16 more)

### Community 13 - "Gelände lesen (Python)"
Cohesion: 0.18
Nodes (10): kachel_pfad(), lese_kachel(), schreibe_kachel(), _job(), _max_ohne_nodata(), naehte_angleichen(), _to_dm(), kachelordner() (+2 more)

### Community 14 - "Download Rohdaten"
Cohesion: 0.16
Nodes (4): _lade_streifen(), main(), stac_cog_info(), streifen_plan()

### Community 15 - "Terrain-Klasse"
Cohesion: 0.18
Nodes (4): Terrain, berechne_kachel(), test_nearest(), test_nodata_fehlende_kachel_ausserhalb_geben_none()

### Community 16 - "Verifikation und Icons"
Cohesion: 0.22
Nodes (7): js_hoehen(), main(), pruefe(), schreibe_bericht(), zufallspunkte(), browser(), main()

### Community 17 - "Wind- und Kreistests, Simulator"
Cohesion: 0.16
Nodes (12): assert, test, assert, lauf(), test, simuliere(), windVektor(), assert (+4 more)

### Community 18 - "Core-Tests und Gleitzahl"
Cohesion: 0.12
Nodes (14): assert, Core, fs, glideFor(), haveTerrain, html, m, path (+6 more)

### Community 19 - "PWA-Tests"
Cohesion: 0.12
Nodes (11): assert, ASSETS, fs, html, kopf, manifest, path, swText (+3 more)

### Community 20 - "Flugseiten-Editor"
Cohesion: 0.21
Nodes (16): edAendern(), edBauen(), edFeld(), edGeheZu(), edHeben(), edHinweis(), edKopie(), edLeisten() (+8 more)

### Community 21 - "Node-Testgerüst"
Cohesion: 0.15
Nodes (7): assert, test, assert, test, assert, test, zlib

### Community 22 - "XContest-Distanzwertung"
Cohesion: 0.30
Nodes (14): abschnitte(), ausduennen(), bewerte(), bewerteDreieck(), bewerteFrei(), dreieckFein(), dreieckGrob(), freiExakt() (+6 more)

### Community 23 - "Flugseiten-Tests"
Cohesion: 0.17
Nodes (10): assert, fs, html, kurz(), m, path, roh(), S (+2 more)

### Community 24 - "Gelände-Tests (Python)"
Cohesion: 0.23
Nodes (4): hoehe_modell(), test_bilinear_trifft_lineare_flaeche_ueber_kachelgrenzen(), test_python_und_javascript_stimmen_ueberein(), zufallspunkte()

### Community 25 - "ZIP-Sicherung"
Cohesion: 0.29
Nodes (11): crc32(), dosZeit(), durchStrom(), entpacken(), oeffnen(), liesEintrag(), packen(), packer() (+3 more)

### Community 27 - "Flugseiten-Kacheln"
Cohesion: 0.36
Nodes (9): buildInstrumentPage(), edKachel(), edRasterFuellen(), edWaehlen(), iconSvg(), instrumentGueltig(), INSTRUMENTS catalogue, lage() (+1 more)

### Community 28 - "Unterpfad-Testserver"
Cohesion: 0.22
Nodes (6): fs, http, path, PORT, TYPEN, WURZEL

### Community 29 - "App-Icons"
Cohesion: 0.25
Nodes (8): Apple Touch Icon PNG, App Icon PNG 192px, App Icon PNG 512px, App Icon Source (icon.svg): Paraglider Front View, Maskable Icon PNG 192px, Maskable Icon PNG 512px, Maskable Icon Source (icon-maskable.svg), Paraglider Motif (canopy, lines, pilot on dark sky gradient)

### Community 30 - "Flugseiten und Autowechsel"
Cohesion: 0.29
Nodes (7): Automatic Gleiten/Thermik page switch, buildFlugSeiten(), FlugPhase (subscribable flight phase), Free-grid flight pages with wiggle-mode editor, goFlyPage(), markFlyTab(), seitenIndex()

### Community 32 - "XContest-Tests"
Cohesion: 0.29
Nodes (4): assert, pos(), strecke(), test

### Community 33 - "XContest-Prüfwerkzeug"
Cohesion: 0.29
Nodes (4): dateien, EXAKT, fs, path

### Community 34 - "Starterkennung-Tests"
Cohesion: 0.33
Nodes (5): zufall(), assert, daten(), FLUG, test

### Community 35 - "Einstellungs-Navigation"
Cohesion: 0.40
Nodes (6): iOS-style settings navigation, setNavInit(), setPop(), setPush(), setRoot(), updateSettingsSummary()

### Community 36 - "JS-Paketmetadaten"
Cohesion: 0.40
Nodes (4): description, name, private, type

### Community 37 - "Startbild Aletschgletscher"
Cohesion: 0.40
Nodes (3): Startbild: Painterly Aerial Alpine Photo (portrait, start screen background), Airborne Pilot Perspective over Alpine Terrain, Aletsch Glacier (S-shaped valley glacier with medial moraines)

## Knowledge Gaps
- **39 isolated node(s):** `Graph aktualisieren (graphify update vs. /graphify --update)`, `Paraglider Motif (canopy, lines, pilot on dark sky gradient)`, `Apple Touch Icon PNG`, `App Icon PNG 192px`, `App Icon PNG 512px` (+34 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 240 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Top-level wiring: event handlers, timers, startup sequence` connect `App-Start und Einstellungen` to `Flugbuch und Logbuch`, `Karte und Kartencache`, `Aufzeichnung und Speicher`, `Instrumente, NMEA und Gelände`, `Einstellungs-Navigation`, `Kreiserkennung und Phasenwahl`, `Wind und Auswertung`, `Start- und Landeerkennung`, `Flugseiten-Modell (Seiten)`, `Flugseiten-Editor`, `Flugseiten-Kacheln`, `Flugseiten und Autowechsel`?**
  _High betweenness centrality (0.278) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `Top-level wiring: event handlers, timers, startup sequence` (e.g. with `edZugBewegen()` and `edZugEnde()`) actually correct?**
  _`Top-level wiring: event handlers, timers, startup sequence` has 9 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Graph aktualisieren (graphify update vs. /graphify --update)`, `Paraglider Motif (canopy, lines, pilot on dark sky gradient)`, `Apple Touch Icon PNG` to the rest of the system?**
  _39 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Flugbuch und Logbuch` be split into smaller, more focused modules?**
  _Cohesion score 0.06798623063683305 - nodes in this community are weakly interconnected._
- **Why does `Flug-Anzeige XCTracer (paragliding flight instrument web app)` connect `Aufzeichnung und Speicher` to `Flugbuch und Logbuch`, `Karte und Kartencache`, `Instrumente, NMEA und Gelände`, `Einstellungs-Navigation`, `Kreiserkennung und Phasenwahl`, `Wind und Auswertung`, `Start- und Landeerkennung`, `App-Start und Einstellungen`, `Flugseiten-Modell (Seiten)`, `XContest-Distanzwertung`, `ZIP-Sicherung`, `Flugseiten und Autowechsel`?**
  _High betweenness centrality (0.229) - this node is a cross-community bridge._
- **Should `Karte und Kartencache` be split into smaller, more focused modules?**
  _Cohesion score 0.054414414414414414 - nodes in this community are weakly interconnected._
- **Why does `Auf den Home-Bildschirm (Manifest, Icons, relative Pfade)` connect `Start- und Landeerkennung` to `Verifikation und Icons`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._