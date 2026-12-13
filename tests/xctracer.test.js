// Tests für xctracer.js: Protokoll-Bausteine und heatshrink (mit eigenem Test-Packer, synthetische IGC-Daten).
const test = require("node:test");
const assert = require("node:assert/strict");
const X = require("../xctracer.js");

// Einfacher heatshrink-Packer (gierig) für die Tests: 1+8 Bit Zeichen, 0+W+L Bit Rückverweis
function packen(daten, W = 8, L = 4) {
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  const maxOff = 1 << W, maxLen = (1 << L);
  for (let i = 0; i < daten.length;) {
    let bestLen = 0, bestOff = 0;
    for (let off = 1; off <= maxOff && off <= i; off++) {
      let n = 0;
      while (n < maxLen && i + n < daten.length && daten[i + n - off] === daten[i + n]) n++;
      if (n > bestLen) { bestLen = n; bestOff = off; }
    }
    if (bestLen >= 2) { put(0, 1); put(bestOff - 1, W); put(bestLen - 1, L); i += bestLen; }
    else { put(1, 1); put(daten[i], 8); i++; }
  }
  const out = new Uint8Array(Math.ceil(bits.length / 8));
  bits.forEach((b, i) => { if (b) out[i >> 3] |= 0x80 >> (i & 7); });
  return out;
}

function igcBeispiel(n = 200) {
  let s = "AXTR123456\r\nHFDTE010126\r\nHFPLTPILOTINCHARGE:Test Pilot\r\n";
  for (let i = 0; i < n; i++) {
    const t = 120000 + i, lat = 4600000 + i * 3;
    s += "B" + String(t).padStart(6, "0") + String(lat).padStart(7, "0") + "N00800000EA0" + String(1000 + i).padStart(4, "0") + "0" + String(1100 + i).padStart(4, "0") + "\r\n";
  }
  return s + "G0123456789ABCDEF\r\n";
}
const bytesVon = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const textVon = (b) => String.fromCharCode(...b);

// Paket so bauen, wie es das Gerät schickt: Prüfsumme (LE) über alles ab Byte 2
function geraetePaket(rest) {
  const r = Uint8Array.from(rest), c = X.fletcher16(r);
  return Uint8Array.from([c & 0xff, c >> 8, ...r]);
}

test("Fletcher-16", () => {
  assert.equal(X.fletcher16(bytesVon("abcde")), 0xC8F0);
  assert.equal(X.fletcher16(bytesVon("abcdef")), 0x2057);
  assert.equal(X.fletcher16(new Uint8Array(0)), 0);
});

test("Befehle an das Gerät", () => {
  assert.equal(textVon(X.textBefehl("configurationMode", "1")), "$XC,W,configurationMode,1\r");
  assert.equal(textVon(X.textBefehl("lastRecordedIGC")), "$XC,R,lastRecordedIGC\r");
  assert.deepEqual([...X.downloadBefehl("a.IGC")], [102, 97, 46, 73, 71, 67]);
  assert.deepEqual([...X.ackBefehl(0x01020304, 7)], [110, 4, 3, 2, 1, 7]);
  assert.deepEqual([...X.abbruchBefehl()], [200]);
});

test("Antworten und Pakete lesen", () => {
  assert.deepEqual(X.antwortLesen("$XC,V,varioFWV,XC_Tracer_Mini_V_R11\r\n"), { schluessel: "varioFWV", wert: "XC_Tracer_Mini_V_R11" });
  assert.equal(X.antwortLesen("$LXWP0,Y,1,2"), null);
  assert.equal(X.paketLesen(bytesVon("$XC,V,device,Mini V\r\n")).antwort.wert, "Mini V");
  assert.equal(X.paketLesen(bytesVon("$LXWP0,Y,,1234.5,0.12,,,,,,,,*5A\r\n")).typ, "nmea");
  assert.equal(X.paketLesen(bytesVon("1234.5,0.12,,*5A")).typ, "textstueck");

  const start = X.paketLesen(geraetePaket([102, 0, 0x10, 0x27, 0, 0, 1, ...bytesVon("x.IGC")]));
  assert.deepEqual(start, { typ: "start", groesse: 10000, status: 1, name: "x.IGC" });

  const d = X.paketLesen(geraetePaket([103, 250, 5, 0, 0, 0, 9, 8, 7]));
  assert.equal(d.typ, "daten"); assert.equal(d.id, 5); assert.equal(d.fortschritt, 250); assert.deepEqual([...d.daten], [9, 8, 7]);

  const kaputt = geraetePaket([103, 1, 0, 0, 0, 0, 1]); kaputt[8] ^= 0x01;   // (0x00↔0xFF fiele bei Fletcher mod 255 nicht auf)
  assert.equal(X.paketLesen(kaputt).typ, "pruefsumme");
});

test("Binärpaket, dessen Prüfsumme mit „$“ beginnt, bleibt binär", () => {
  // Inhalt so wählen, dass das niederwertige Prüfsummen-Byte 0x24 ist
  for (let x = 0; x < 256; x++) {
    const p = geraetePaket([103, 10, 0, 0, 0, 0, x]);
    if (p[0] === 0x24) { assert.equal(X.paketLesen(p).typ, "daten"); return; }
  }
  assert.fail("kein passendes Beispiel gefunden");
});

test("Empfang: Bestätigungen in Blöcken, fertig erst ohne Lücken und mit Fortschritt 250", () => {
  const e = X.empfang();
  e.dazu({ id: 0, daten: Uint8Array.of(1), fortschritt: 10 });
  e.dazu({ id: 1, daten: Uint8Array.of(2), fortschritt: 20 });
  assert.deepEqual(e.naechsteBestaetigung(), { id: 0, anzahl: 2 });
  assert.equal(e.naechsteBestaetigung(), null);
  e.dazu({ id: 3, daten: Uint8Array.of(4), fortschritt: 250 });
  assert.equal(e.fertig(), false);
  assert.deepEqual(e.luecken(), [2]);
  assert.deepEqual(e.naechsteBestaetigung(), { id: 3, anzahl: 1 });
  e.dazu({ id: 2, daten: Uint8Array.of(3), fortschritt: 30 });
  assert.deepEqual(e.naechsteBestaetigung(), { id: 2, anzahl: 1 });
  e.dazu({ id: 2, daten: Uint8Array.of(3), fortschritt: 30 });   // doppelt
  assert.equal(e.doppelt(), 1);
  assert.equal(e.naechsteBestaetigung(), null, "doppelt empfangenes Paket bleibt bestätigt");
  assert.equal(e.fertig(), true);
  assert.deepEqual([...e.bytes()], [1, 2, 3, 4]);
});

test("heatshrink: entpackt, was der Test-Packer mit 8/4 packt", () => {
  const igc = igcBeispiel();
  const roh = bytesVon(igc), gepackt = packen(roh);
  assert.ok(gepackt.length < roh.length * 0.8, "Beispiel soll sich packen lassen");
  assert.equal(textVon(X.heatshrinkEntpacken(gepackt)), igc);
});

test("heatshrink: Rückverweis vor den Anfang liefert Nullen (wie das Original-Fenster)", () => {
  // 0-Tag, Index 0 (Abstand 1), Länge 2 → drei Nullen; dann Zeichen 'A'
  const bits = "0" + "00000000" + "0010" + "1" + "01000001";
  const out = new Uint8Array(Math.ceil(bits.length / 8));
  [...bits].forEach((b, i) => { if (b === "1") out[i >> 3] |= 0x80 >> (i & 7); });
  assert.deepEqual([...X.heatshrinkEntpacken(out)], [0, 0, 0, 65]);
});

test("entpackenAuto: findet 6/3 (Mini V R11), 8/4, andere Parameter und ungepackte Daten", () => {
  const igc = igcBeispiel(120);
  let r = X.entpackenAuto(packen(bytesVon(igc), 6, 3));
  assert.equal(r.text, igc); assert.equal(r.fensterBits, 6); assert.equal(r.vorschauBits, 3);

  r = X.entpackenAuto(packen(bytesVon(igc)));
  assert.equal(r.text, igc); assert.equal(r.fensterBits, 8); assert.equal(r.vorschauBits, 4);
  assert.equal(r.pruefung.bAnzahl, 120); assert.equal(r.pruefung.gZeilen, 1);
  assert.equal(r.pruefung.ersteB, "120000");

  r = X.entpackenAuto(packen(bytesVon(igc), 10, 5));
  assert.equal(r.text, igc); assert.equal(r.fensterBits, 10); assert.equal(r.vorschauBits, 5);

  r = X.entpackenAuto(bytesVon(igc));
  assert.equal(r.text, igc);

  assert.equal(X.entpackenAuto(Uint8Array.of(1, 2, 3, 4, 5)), null);
});

test("Ganzer Download: Pakete zu 160 Byte zusammensetzen und entpacken", () => {
  const igc = igcBeispiel(400), gepackt = packen(bytesVon(igc));
  const e = X.empfang(), n = Math.ceil(gepackt.length / 160);
  const reihenfolge = [...Array(n).keys()].reverse();   // absichtlich rückwärts
  for (const i of reihenfolge) {
    const teil = gepackt.slice(i * 160, (i + 1) * 160);
    const p = X.paketLesen(geraetePaket([103, i === n - 1 ? 250 : Math.round(250 * i / n), i & 0xff, (i >> 8) & 0xff, 0, 0, ...teil]));
    e.dazu(p);
  }
  assert.equal(e.fertig(), true);
  assert.equal(X.entpackenAuto(e.bytes()).text, igc);
});

test("Dateinamen und Seriennummer des XC Tracers", () => {
  assert.equal(X.dateiName("2026-07-01", "1a2b3c4d5e6f", 4), "2026-07-01-XTR-1A2B3C4D5E6F-04.IGC");
  assert.equal(X.dateiName("2026-07-01", "1A2B3C4D5E6F", 12), "2026-07-01-XTR-1A2B3C4D5E6F-12.IGC");
  assert.equal(X.kennungAusIgc("AXTR1A2B3C4D5E6F\r\nHFDTE010726\r\n"), "1A2B3C4D5E6F");
  assert.equal(X.kennungAusIgc("AXEBBLEAPP-NICHT-SIGNIERT\r\n"), null);
  assert.equal(X.kennungAusIgc(""), null);
  assert.equal(X.kennungOk("1A2B3C4D5E6F"), true);
  assert.equal(X.kennungOk("XTR-1A2B"), false);
  assert.equal(X.datumUtc(Date.UTC(2026, 6, 1, 23, 30) / 1000), "2026-07-01");
});

test("Latin-1: Bytes bleiben beim Speichern gleich (Signatur)", () => {
  const roh = Uint8Array.from([0x41, 0xe4, 0xfc, 0x0d, 0x0a, 0xff, 0x80]);
  const t = X.latin1Text(roh);
  assert.deepEqual([...X.latin1Bytes(t)], [...roh]);
});
