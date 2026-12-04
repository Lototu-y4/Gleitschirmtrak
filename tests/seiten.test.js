// Tests für die Flugseiten (Block zwischen /*SEITEN-BEGIN*/ und /*SEITEN-END*/ in index.html).
// Ausführen:  node --test tests/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const m = /\/\*SEITEN-BEGIN\*\/([\s\S]*?)\/\*SEITEN-END\*\//.exec(html);
assert.ok(m, "SEITEN-Block in index.html nicht gefunden");
const S = vm.runInNewContext(m[1] + "\n;Seiten");
const roh = (x) => JSON.parse(JSON.stringify(x));   // Objekte aus dem vm-Kontext vergleichbar machen
// kurz: "instrument x y w h"
const kurz = (s) => roh(s.tiles).map((t) => `${t.i} ${t.x} ${t.y} ${t.w} ${t.h}`);
const seite = (cols, rows, tiles) => ({ id: "p1", name: "T", cols, rows, rolle: "", phase: false,
  tiles: tiles.map((z) => { const [i, x, y, w, h] = z.split(" "); return { i, x: +x, y: +y, w: +w, h: +h }; }) });

test("Standard: gleiche Seiten und Plätze wie die früheren festen Raster", () => {
  const d = S.standard();
  assert.deepEqual(roh(d).map((s) => [s.id, s.name, s.cols, s.rows, s.rolle, s.phase]), [
    ["gleiten", "Gleiten", 2, 3, "gleiten", false], ["thermik", "Thermik", 2, 4, "thermik", false],
    ["karte", "Karte", 2, 5, "", false], ["luftraum", "Luftraum", 2, 4, "", false], ["info", "Info", 2, 3, "", true]]);
  assert.deepEqual(kurz(d[0]), ["climb 0 0 1 1", "climbAvg 1 0 1 1", "agl 0 1 1 1", "glide 1 1 1 1", "speedAvg 0 2 1 1", "recTime 1 2 1 1"]);
  assert.deepEqual(kurz(d[1]), ["climb 0 0 2 1", "climbAvg 0 1 1 1", "altGps 1 1 1 1", "agl 0 2 1 1", "thermGain 1 2 1 1", "wind 0 3 1 1", "recTime 1 3 1 1"]);
  assert.deepEqual(kurz(d[2]), ["karte 0 0 2 3", "altGps 0 3 1 1", "climb 1 3 1 1", "climbAvg 0 4 1 1", "agl 1 4 1 1"]);
  assert.deepEqual(kurz(d[3]), ["luftraum 0 0 2 3", "altGps 0 3 1 1", "clock 1 3 1 1"]);
  assert.deepEqual(kurz(d[4]), ["agl 0 0 1 1", "gpsQual 1 0 1 1", "altMax 0 1 1 1", "recTime 1 1 1 1", "clock 0 2 1 1", "conn 1 2 1 1"]);
});

test("Übernahme eigener alter Einstellungen", () => {
  const d = S.ausAlt({ gleiten: { grid: "1x4", boxes: ["wind", "climb", "agl", "clock"] }, luftraum: { grid: "k2x2", boxes: ["luftraum", "climb"] },
                       info: { grid: "quatsch" } });
  assert.deepEqual(kurz(d[0]), ["wind 0 0 1 1", "climb 0 1 1 1", "agl 0 2 1 1", "clock 0 3 1 1"]);
  assert.equal(d[3].rows, 5);
  assert.equal(kurz(d[3])[0], "luftraum 0 0 2 3");
  assert.equal(d[3].tiles.length, 5);          // fehlende Kästen werden aufgefüllt
  assert.deepEqual(kurz(d[4]), kurz(S.standard()[4]));
});

test("Prüfen: Unsinn wird verworfen oder repariert", () => {
  assert.equal(S.normalisiere(null), null);
  assert.equal(S.normalisiere([]), null);
  assert.equal(S.normalisiere([{ id: "x" }]), null);
  const d = S.normalisiere([
    { id: "start", name: "   ", cols: 99, rows: 0, rolle: "thermik", phase: true, tiles: [{ i: "climb", x: 0, y: 0, w: 1, h: 1 }, { i: "agl", x: 0, y: 0, w: 1, h: 1 },
      { i: "gibtsnicht", x: 1, y: 0 }, { i: "clock", x: 50, y: 50, w: 50, h: 50 }] },
    { id: "p1", rolle: "thermik", phase: true, tiles: [] }, { id: "p1", tiles: [] },
  ], (i) => i !== "gibtsnicht");
  assert.match(d[0].id, /^p\d+$/);
  assert.equal(new Set(d.map((s) => s.id)).size, 3);
  assert.deepEqual([d[0].name, d[0].cols, d[0].rows], ["Seite", 4, 1]);
  assert.deepEqual(kurz(d[0]), ["climb 0 0 1 1", "agl 1 0 1 1", "clock 2 0 1 1"]);   // Überlappung rückt weiter, zu Grosses wird verkleinert
  assert.deepEqual(roh(d).map((s) => [s.rolle, s.phase]), [["thermik", true], ["", false], ["", false]]);
  assert.equal(S.normalisiere(Array.from({ length: 20 }, () => ({ tiles: [] }))).length, S.MAX_SEITEN);
});

test("Ziehen: tauschen, in freie Felder rücken, Karten nicht in kleine Felder", () => {
  const d = S.standard();
  const t = S.ziehe(d[0], 0, 1, 2);
  assert.deepEqual(kurz(t.seite).filter((z) => /^(climb|recTime) /.test(z)), ["recTime 0 0 1 1", "climb 1 2 1 1"]);
  assert.equal(d[0].tiles[0].i, "climb", "Eingabe unverändert");
  assert.equal(S.ziehe(d[2], 0, 0, 3).ok, false);
  assert.equal(S.ziehe(d[2], 1, 0, 0).ok, false);
  const frei = seite(2, 3, ["climb 0 0 2 1"]);
  assert.equal(kurz(S.ziehe(frei, 0, 1, 2, 1, 0).seite)[0], "climb 0 2 2 1");
  assert.equal(S.ziehe(seite(2, 2, ["climb 0 0 2 1", "agl 0 1 1 1"]), 0, 1, 1).ok, false);
});

test("Grösse: rastet ein, hält an Nachbarn, bleibt im Raster", () => {
  const s = seite(2, 4, ["climb 0 0 1 1", "agl 0 3 1 1"]);
  assert.equal(kurz(S.groesse(s, 0, "r", 9, 0).seite)[0], "climb 0 0 2 1");
  const u = S.groesse(s, 0, "u", 0, 3);
  assert.equal(kurz(u.seite)[0], "climb 0 0 1 3");
  assert.equal(u.belegt, true);
  assert.equal(kurz(u.seite)[1], "agl 0 3 1 1");
  assert.equal(kurz(S.groesse(u.seite, 0, "u", 0, -5).seite)[0], "climb 0 0 1 1");
  assert.equal(kurz(S.groesse(s, 1, "o", 0, 1).seite)[1], "agl 0 1 1 3");
  const karte = S.standard()[2];
  assert.equal(kurz(S.groesse(karte, 0, "u", 0, 0).seite)[0], "karte 0 0 2 2", "Karte bleibt mindestens 2 × 2");
  assert.equal(kurz(S.groesse(karte, 0, "r", 0, 0).seite)[0], "karte 0 0 2 3");
});

test("Instrument setzen und neue Kachel", () => {
  const s = seite(2, 3, ["climb 0 0 1 1"]);
  assert.equal(kurz(S.setze(s, 0, "agl").seite)[0], "agl 0 0 1 1");
  assert.equal(kurz(S.setze(s, -1, "wind", 1, 2).seite)[1], "wind 1 2 1 1");
  assert.equal(kurz(S.setze(s, -1, "karte", 1, 2).seite)[1], "karte 0 1 2 2");
  assert.equal(kurz(S.setze(s, 0, "karte").seite)[0], "karte 0 0 2 2");
  assert.equal(S.setze(S.standard()[0], 0, "karte").ok, false);
  assert.equal(S.setze(S.standard()[2], 1, "karte").ok, false, "dieselbe Karte nicht zweimal");
});

test("Raster ändern", () => {
  const th = S.standard()[1];
  const breiter = S.raster(th, 3, 4);
  assert.equal(kurz(breiter.seite)[0], "climb 0 0 3 1");
  assert.equal(breiter.entfernt.length, 0);
  const kleiner = S.raster(th, 2, 3);
  assert.deepEqual(roh(kleiner.entfernt), ["wind", "recTime"]);
  assert.equal(S.leereFelder(S.raster(th, 2, 5).seite).length, 2);
});

test("Neue Seite: eigene Kennung und Name", () => {
  const d = S.standard();
  d.push(S.neueSeite(d));
  d.push(S.neueSeite(d));
  assert.deepEqual(roh(d.slice(5)).map((s) => [s.id, s.name, s.tiles.length]), [["p1", "Seite 6", 6], ["p2", "Seite 7", 6]]);
  assert.deepEqual(roh(S.normalisiere(roh(d))), roh(d), "Gespeichertes bleibt beim Laden gleich");
});
