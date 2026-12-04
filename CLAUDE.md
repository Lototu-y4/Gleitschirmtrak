# CLAUDE.md

## graphify: Wissensgraph des Projekts

Für dieses Projekt liegt ein Wissensgraph in `graphify-out/` (`graph.json`, `GRAPH_REPORT.md`, `graph.html`).

### Verwenden

Bei Fragen zum Code oder zur Architektur und vor grösseren Änderungen zuerst den Graphen befragen, danach gezielt die genannten Dateien lesen:

```powershell
graphify query "<Frage>"
graphify path "<A>" "<B>"
graphify explain "<Begriff>"
graphify affected "<Symbol>"
```

- `query` sucht nach Stichwörtern. Bei schwachen Treffern die Frage mit Namen aus dem Code stellen (z. B. `createKreisDetektor`, `Gelaende`, `parseIgc`).
- Kanten mit `INFERRED` oder `AMBIGUOUS` sind Vermutungen und werden im Quelltext geprüft, bevor man sich darauf verlässt.
- Der Graph kann veraltet sein. Bei Widersprüchen gilt der Quelltext.
- Für den Überblick (zentrale Knoten, Communities) `graphify-out/GRAPH_REPORT.md` lesen.

### Aktualisieren

**Nach Änderungen an Code** (`.js`, `.mjs`, `.py`, `.json`) am Ende der Aufgabe ohne Rückfrage ausführen (lokal, ohne LLM-Kosten):

```powershell
graphify update .
```

**Nach Änderungen an Dokumenten und Bildern** erfasst dieser Befehl den Inhalt nicht vollständig. Dazu gehören `index.html` (mit dem grössten Teil der App-Logik), die Dateien in `design/`, alle `.md`-Dateien und `startbild.webp`. Dafür ist der Skill nötig:

```
/graphify . --update
```

Er verbraucht LLM-Tokens (allein `index.html` beim ersten Lauf rund 250 000). Deshalb vorher nachfragen und bei kleinen Änderungen nur darauf hinweisen, dass der Graph für diese Dateien veraltet ist.

- Meldet `graphify update .`, dass der Graph schrumpfen würde, `--force` nur verwenden, wenn wirklich Code gelöscht wurde.
- `flugdaten/` enthält private Flugdaten, ist per `.gitignore` ausgeschlossen und gehört nicht in den Graphen.
