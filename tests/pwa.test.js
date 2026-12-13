// Tests für die Installation als Home-Bildschirm-App: Manifest, Icons, relative Pfade, Service Worker, Sicherung der Einstellungen.
// Ausführen:  node --test tests/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Flugbuch = require("../flugbuch.js");
const Zip = require("../zip.js");

const WURZEL = path.join(__dirname, "..");
const lies = (f) => fs.readFileSync(path.join(WURZEL, f), "utf8");
const manifest = JSON.parse(lies("manifest.webmanifest"));
const html = lies("index.html");
const swText = lies("sw.js");
const kopf = html.slice(0, html.indexOf("<style>"));
const ASSETS = vm.runInNewContext(swText + "\n;ASSETS", { self: { addEventListener() {} } });
const ohnePunkt = (u) => u.replace(/^\.\//, "");

// alle lokalen Dateien, die index.html lädt: src/href in Tags und url(...) im Stil
function verweise() {
  const markup = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/g, "<script$1></script>");
  const tags = [...markup.matchAll(/<(?:script|link|img|source)\b[^>]*?\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
  const stil = [...markup.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]);
  return [...tags, ...stil].filter((u) => !/^(data:|#)/.test(u));
}

// Breite, Höhe und Farbtyp aus dem IHDR-Block
function png(datei) {
  const b = fs.readFileSync(path.join(WURZEL, datei));
  assert.equal(b.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", datei + " ist kein PNG");
  return { breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20), farbtyp: b[25] };
}

test("Manifest: Felder vollständig", () => {
  for (const k of ["name", "short_name", "lang", "start_url", "scope", "display", "orientation", "background_color", "theme_color"])
    assert.ok(typeof manifest[k] === "string" && manifest[k], k + " fehlt");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "portrait");
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
  const dunkel = html.match(/:root\[data-theme="dark"\] \{\s*color-scheme: dark;\s*--bg: (#[0-9a-f]+);/)[1];
  assert.equal(manifest.background_color, "#000000"); assert.equal(dunkel, "#000");
  assert.equal(manifest.theme_color, kopf.match(/<meta name="theme-color" content="([^"]+)"/)[1]);
  for (const [px, zweck] of [[192, "any"], [512, "any"], [192, "maskable"], [512, "maskable"]])
    assert.ok(manifest.icons.some((i) => i.sizes === px + "x" + px && i.purpose === zweck && i.type === "image/png"), `Icon ${px} ${zweck} fehlt`);
});

test("Icons: Dateien vorhanden, Grössen stimmen, apple-touch-icon deckend", () => {
  for (const i of manifest.icons) {
    const p = png(i.src);
    assert.equal(p.breite + "x" + p.hoehe, i.sizes, i.src);
  }
  const apple = kopf.match(/<link rel="apple-touch-icon"[^>]*href="([^"]+)"/)[1];
  assert.deepEqual(png(apple), { breite: 180, hoehe: 180, farbtyp: 2 });   // 2 = RGB ohne Alphakanal (iOS füllt Durchsicht schwarz)
  for (const f of ["icons/icon.svg", "icons/icon-maskable.svg"]) assert.match(lies(f), /^<svg [^>]*viewBox="0 0 512 512"/);
});

test("index.html: Angaben für den Home-Bildschirm", () => {
  assert.match(kopf, /<link rel="manifest" href="\.\/manifest\.webmanifest">/);
  for (const [name, wert] of [["apple-mobile-web-app-capable", "yes"], ["mobile-web-app-capable", "yes"],
                              ["apple-mobile-web-app-status-bar-style", "black-translucent"]])
    assert.ok(kopf.includes(`<meta name="${name}" content="${wert}">`), name);
  assert.match(kopf, /<meta name="apple-mobile-web-app-title" content="[^"]+">/);
  assert.match(kopf, /<meta name="viewport" content="[^"]*viewport-fit=cover[^"]*">/);
  // die einzelnen Regeln: Statusleiste oben, Reiter über dem Home-Indikator, seitlich Seite und Fehlerleiste
  for (const [regel, seiten] of [["#sbar", ["top"]], [".tabbar", ["bottom"]], ["#tabs", ["bottom"]], ["body", ["left", "right"]], ["#errbar", ["left", "right"]]]) {
    // alle Blöcke dieser Regel (body kommt mehrfach vor)
    const bloecke = html.split("\n").map((z) => z.trim()).join("\n").split("\n" + regel + " {").slice(1).map((t) => t.slice(0, t.indexOf("}"))).join(" ");
    for (const seite of seiten) assert.ok(bloecke.includes(`env(safe-area-inset-${seite})`), regel + " " + seite);
  }
});

test("Alle Pfade relativ (Seite liegt unter einem Unterpfad)", () => {
  const pfade = [...verweise(), ...ASSETS, manifest.start_url, manifest.scope, ...manifest.icons.map((i) => i.src)];
  assert.ok(pfade.length > 20);
  for (const p of pfade) assert.doesNotMatch(p, /^(\/|[a-z]+:)/i, p);
  assert.match(html, /serviceWorker\.register\("\.\/sw\.js"\)/);
  assert.doesNotMatch(html, /fetch\(\s*["'`]\//);
});

test("Cache-Liste: jeder Eintrag existiert, nichts Benötigtes fehlt", () => {
  for (const a of ASSETS) assert.ok(fs.existsSync(path.join(WURZEL, ohnePunkt(a) || "index.html")), a + " gibt es nicht");
  const drin = new Set(ASSETS.map(ohnePunkt));
  const noetig = [...verweise(), ...manifest.icons.map((i) => i.src),
    ...fs.readdirSync(WURZEL).filter((f) => /\.(js|webp|webmanifest|html)$/.test(f) && f !== "sw.js"),
    ...fs.readdirSync(path.join(WURZEL, "icons")).map((f) => "icons/" + f)];
  for (const n of noetig) assert.ok(drin.has(ohnePunkt(n)), n + " fehlt in ASSETS (sw.js)");
  assert.equal(new Set(ASSETS).size, ASSETS.length, "doppelte Einträge");
});

// Service Worker mit nachgebautem Cache Storage unter dem Unterpfad ausführen
function swUmgebung(alteCaches) {
  const BASIS = "https://beispiel.github.io/Gleitschirmtrak/";
  const lager = new Map(alteCaches.map((n) => [n, new Map()]));
  const url = (r) => new URL(typeof r === "string" ? r : r.url, BASIS).href.split("?")[0];
  let netz = true;
  const antwort = (u) => ({ ok: true, url: u, clone() { return this; } });
  const cache = (m) => ({
    async addAll(l) { for (const r of l) m.set(url(r), antwort(url(r))); },
    async put(r, a) { m.set(url(r), a); },
    async match(r) { return m.get(url(r)); },
  });
  const hoerer = {};
  const ctx = {
    URL, setTimeout, clearTimeout,
    Request: class { constructor(u) { this.url = new URL(u, BASIS).href; } },
    caches: { async open(n) { if (!lager.has(n)) lager.set(n, new Map()); return cache(lager.get(n)); },
              async keys() { return [...lager.keys()]; }, async delete(n) { return lager.delete(n); } },
    fetch: async (r) => { if (!netz) throw new TypeError("offline"); return antwort(url(r)); },
    self: { addEventListener: (n, f) => { hoerer[n] = f; }, skipWaiting() {}, clients: { claim() {} }, location: new URL(BASIS + "sw.js") },
  };
  vm.runInNewContext(swText, ctx);
  const ereignis = async (n, extra) => {
    let p = null;
    hoerer[n](Object.assign({ waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } }, extra));
    return p;
  };
  return { BASIS, lager, ereignis, offline: () => { netz = false; } };
}

test("Service Worker: räumt nur eigene alte Caches auf und startet danach ohne Netz", async () => {
  const u = swUmgebung(["flugapp-v10", "flugapp-v9", "anderes-projekt-v1"]);
  await u.ereignis("install");
  await u.ereignis("activate");
  const jetzt = swText.match(/CACHE_PREFIX \+ "(v\d+)"/)[1];
  assert.deepEqual([...u.lager.keys()].sort(), ["anderes-projekt-v1", "flugapp-" + jetzt]);
  assert.ok(Number(jetzt.slice(1)) > 10, "Cache-Version erhöht");
  u.offline();
  const holen = (pfad, mode) => u.ereignis("fetch", { request: { method: "GET", mode, url: new URL(pfad, u.BASIS).href } });
  for (const a of ASSETS) assert.ok((await holen(a, "no-cors")).ok, a);
  assert.ok((await holen("./", "navigate")).ok);
  assert.ok((await holen("./?quelle=homescreen", "navigate")).ok);
});

test("Sicherung der Einstellungen: durch die ZIP-Datei und zurück", async () => {
  const speicher = {
    "flugapp.settings.v1": JSON.stringify({ intWin: 20, pilot: "Test Pilot", theme: "light" }),
    "flugapp.karte.v1": JSON.stringify({ wegpunkte: [{ name: "Höhematte", lat: 46.686, lon: 7.858 }] }),
    "flugapp.starterkennung": "1",
    "bletest.uuids": "0xFFE0  # HM-10",
    "flugapp.tab": "logbuch",             // nur Zustand der Oberfläche
    "fremd.geheim": "x",
  };
  const v = Flugbuch.einstellungenVerzeichnis((k) => (k in speicher ? speicher[k] : null), "test", 0);
  const zip = await Zip.packen([{ name: Flugbuch.EINSTELLUNGEN_DATEI, daten: JSON.stringify(v) }]);
  const [e] = await Zip.entpacken(zip);
  const r = Flugbuch.einstellungenLesen(new TextDecoder().decode(e.daten));
  assert.deepEqual(r.fehler, []);
  const erwartet = Object.assign({}, speicher); delete erwartet["flugapp.tab"]; delete erwartet["fremd.geheim"];
  assert.deepEqual(r.werte, erwartet);
});

test("Sicherung der Einstellungen: fremde, neuere und unbrauchbare Daten", () => {
  const datei = (werte, version = 1, format = "flugapp-einstellungen") => JSON.stringify({ format, version, werte });
  const r = Flugbuch.einstellungenLesen(datei({ "flugapp.wind.v1": "kein JSON", "flugapp.starterkennung": "ja", "fremd": "1", "flugapp.settings.v1": "{}" }));
  assert.deepEqual(r.werte, { "flugapp.settings.v1": "{}" });
  assert.deepEqual(r.fehler.sort(), ["flugapp.starterkennung", "flugapp.wind.v1"]);
  assert.throws(() => Flugbuch.einstellungenLesen(datei({}, 2)), /neueren App-Version/);
  assert.throws(() => Flugbuch.einstellungenLesen(datei({}, 1, "anderes")), /keine Einstellungen/);
  assert.throws(() => Flugbuch.einstellungenLesen("{"), /nicht lesbar/);
});

test("Sicherung: alle Einstellungs-Schlüssel der App sind erfasst", () => {
  const benutzt = new Set([...html.matchAll(/["']((?:flugapp|bletest)\.[a-zA-Z0-9.]+)["']/g)].map((m) => m[1]));
  // Zustand, der nicht mitkommen soll
  const ohne = ["flugapp.tab", "flugapp.logbuch.v1", "flugapp.logbuch.sicherung", "flugapp.einstellungenGeladen",
                "flugapp.diag.aufzeichnungen", "flugapp.xct.dateien", "flugapp.xct.offen", "flugapp.xct.konfig"];
  assert.deepEqual([...benutzt].filter((k) => !ohne.includes(k)).sort(), [...Flugbuch.EINSTELLUNGEN_SCHLUESSEL].sort());
});
