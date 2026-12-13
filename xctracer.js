/* Flüge direkt vom XC Tracer über Bluetooth laden. Ohne Abhängigkeiten; läuft im Browser
   (globales Objekt "XcTracer") und in Node (require("./xctracer.js"), für Tests).

   Protokoll, wie es die Web-App des Herstellers (my.xctracer.online) verwendet, hier eigenständig umgesetzt:
   - Service 0xFFE0, Characteristic 0xFFE1: Notifications und Schreiben (auf iOS dieselbe Characteristic).
   - Text-Befehle:  "$XC,R,<schlüssel>\r" lesen, "$XC,W,<schlüssel>,<wert>\r" schreiben,
                    Antwort "$XC,V,<schlüssel>,<wert>". Vor Dateizugriffen: configurationMode = 1, danach 0.
                    "lastRecordedIGC" lesen → bis zu 5 Antworten mit Dateinamen.
   - Binär-Befehle an das Gerät (ohne Prüfsumme): [102, Name…] Download starten,
                    [110, id (4 Byte LE), Anzahl] Empfang bestätigen, [200] abbrechen.
   - Binär-Pakete vom Gerät: Byte 0–1 Fletcher-16 (LE) über alles ab Byte 2, Byte 2 = Befehl.
       102 Download-Start: Byte 4–7 Grösse (LE), Byte 8 Status, ab Byte 9 Dateiname
       103 Daten:          Byte 3 Fortschritt (250 = letztes Paket), Byte 4–7 Paket-Nr. (LE), ab Byte 8 Daten
   - Die Daten sind mit heatshrink komprimiert. Der Mini V (R11) packt mit Fenster 2^6, Vorschau 2^3 (im Feld bestätigt);
     passt das nicht, probiert entpackenAuto andere Werte und meldet, welche passten.

   Ohne Token des Herstellers (das diese App nie sendet) beantwortet der Mini V R11 weder logFileIsOpen noch
   lastRecordedIGC, schickt aber eine Datei, deren Namen man kennt (im Feld bestätigt, 13.12.2026).
   Dateinamen: "JJJJ-MM-TT-XTR-<Seriennummer>-NN.IGC" (Datum UTC, NN = laufende Nummer pro Tag ab 01). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.XcTracer = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SERVICE = 0xffe0, CHAR = 0xffe1;
  const CMD = { DOWNLOAD_START: 102, DOWNLOAD_DATA: 103, ACK: 110, NACK: 111, ABORT: 200, UPLOAD_START: 100, UPLOAD_DATA: 101 };
  const LETZTES = 250;   // Fortschritt im letzten Datenpaket

  function fletcher16(bytes) {
    let lo = 0, hi = 0;
    for (const b of bytes) { lo = (lo + b) % 255; hi = (hi + lo) % 255; }
    return (hi << 8) | lo;
  }

  const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);
  const u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
  const text = (b) => String.fromCharCode(...b);

  function textBefehl(schluessel, wert) {
    return ascii(wert === undefined || wert === null ? "$XC,R," + schluessel + "\r" : "$XC,W," + schluessel + "," + wert + "\r");
  }
  function downloadBefehl(name) { return Uint8Array.from([CMD.DOWNLOAD_START, ...ascii(name)]); }
  function ackBefehl(id, anzahl) {
    return Uint8Array.from([CMD.ACK, id & 0xff, (id >>> 8) & 0xff, (id >>> 16) & 0xff, (id >>> 24) & 0xff, anzahl & 0xff]);
  }
  function abbruchBefehl() { return Uint8Array.from([CMD.ABORT]); }

  // "$XC,V,schluessel,wert" → {schluessel, wert}
  function antwortLesen(t) {
    const m = /^\$XC,V,(\w+),([^\r\n]*)/.exec(t);
    return m ? { schluessel: m[1], wert: m[2] } : null;
  }

  // Ein Notification-Paket einordnen.
  function paketLesen(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    // Binärpaket mit gültiger Prüfsumme hat Vorrang (die Prüfsumme kann zufällig mit "$" beginnen)
    const binaer = b.length >= 4 && fletcher16(b.subarray(2)) === (b[0] | (b[1] << 8)) && Object.values(CMD).includes(b[2]);
    if (!binaer && b.length >= 4 && b[0] === 0x24 /* $ */) {
      const t = text(b);
      if (t.startsWith("$XC,") || t.startsWith("$PFLAC,")) return { typ: "text", text: t, antwort: antwortLesen(t) };
      return { typ: "nmea", text: t };
    }
    const druckbar = b.every((x) => (x >= 0x20 && x < 0x7f) || x === 0x0d || x === 0x0a);
    if (b.length < 4) return druckbar ? { typ: "textstueck", text: text(b) } : { typ: "kurz", laenge: b.length };
    const pruef = b[0] | (b[1] << 8), ok = fletcher16(b.subarray(2)) === pruef, befehl = b[2];
    if (!ok) return druckbar ? { typ: "textstueck", text: text(b) } : { typ: "pruefsumme", befehl, laenge: b.length };
    if (befehl === CMD.DOWNLOAD_START && b.length >= 9)
      return { typ: "start", groesse: u32(b, 4), status: b[8], name: text(b.subarray(9)).replace(/\0+$/, "") };
    if (befehl === CMD.DOWNLOAD_DATA && b.length >= 8)
      return { typ: "daten", fortschritt: b[3], id: u32(b, 4), daten: b.slice(8) };
    if (befehl === CMD.ACK && b.length >= 10) return { typ: "ack", hoch: b[4] | (b[5] << 8), anzahl: b[8], platz: b[9] };
    if (befehl === CMD.ABORT) return { typ: "abbruch" };
    return { typ: "unbekannt", befehl, laenge: b.length };
  }

  /* Datenpakete sammeln und bestätigen. Bestätigt wird wie beim Hersteller: der zusammenhängende Block
     neu empfangener Pakete, der vor der ersten Lücke danach endet. */
  function empfang() {
    const pakete = [];   // nach Paket-Nr., Lücken = undefined
    let doppelt = 0;
    return {
      pakete,
      dazu(p) { if (pakete[p.id]) doppelt++; pakete[p.id] = { daten: p.daten, fortschritt: p.fortschritt, bestaetigt: !!(pakete[p.id] && pakete[p.id].bestaetigt) }; },
      // → {id, anzahl} oder null; markiert die Pakete als bestätigt
      naechsteBestaetigung() {
        let erst = -1, n = 0;
        for (let i = 0; i < pakete.length; i++) {
          const p = pakete[i];
          if (p && !p.bestaetigt) { if (erst < 0) erst = i; n++; p.bestaetigt = true; if (n === 255) break; }
          else if (!p && n > 0) break;
          else if (p && n > 0) break;   // schon bestätigtes Paket beendet den Block
        }
        return n ? { id: erst, anzahl: n } : null;
      },
      empfangen() { return pakete.filter(Boolean).length; },
      fertig() {
        if (!pakete.length) return false;
        for (let i = 0; i < pakete.length; i++) if (!pakete[i]) return false;
        return pakete[pakete.length - 1].fortschritt === LETZTES;
      },
      luecken() { const l = []; for (let i = 0; i < pakete.length; i++) if (!pakete[i]) l.push(i); return l; },
      doppelt() { return doppelt; },
      bytes() {
        const teile = pakete.filter(Boolean).map((p) => p.daten), n = teile.reduce((s, t) => s + t.length, 0);
        const out = new Uint8Array(n); let o = 0;
        for (const t of teile) { out.set(t, o); o += t.length; }
        return out;
      },
    };
  }

  /* heatshrink entpacken. Bitstrom, höchstwertiges Bit zuerst: 1 + 8 Bit = Zeichen;
     0 + Index (fensterBits) + Anzahl (vorschauBits) = Rückverweis um Index+1, Länge Anzahl+1.
     Füllbits am Ende (weniger als ein ganzes Token) werden ignoriert. */
  function heatshrinkEntpacken(eingabe, fensterBits = 8, vorschauBits = 4, maxLaenge = 50e6) {
    const ein = eingabe instanceof Uint8Array ? eingabe : new Uint8Array(eingabe);
    let pos = 0, bit = 0, out = new Uint8Array(Math.max(256, ein.length * 4)), n = 0;
    const bits = (k) => {
      let v = 0;
      for (let i = 0; i < k; i++) {
        if (pos >= ein.length) return -1;
        v = (v << 1) | ((ein[pos] >> (7 - bit)) & 1);
        if (++bit === 8) { bit = 0; pos++; }
      }
      return v;
    };
    const schreib = (c) => {
      if (n === out.length) { if (n >= maxLaenge) throw new Error("entpackt zu gross"); const neu = new Uint8Array(n * 2); neu.set(out); out = neu; }
      out[n++] = c;
    };
    for (;;) {
      const tag = bits(1);
      if (tag < 0) break;
      if (tag === 1) { const c = bits(8); if (c < 0) break; schreib(c); }
      else {
        const idx = bits(fensterBits); if (idx < 0) break;
        const anz = bits(vorschauBits); if (anz < 0) break;
        for (let k = 0; k <= anz; k++) { const j = n - (idx + 1); schreib(j >= 0 ? out[j] : 0); }
      }
    }
    return out.slice(0, n);
  }

  // Sieht der Text wie eine IGC-Datei aus?
  function igcPruefen(t) {
    const zeilen = String(t).split(/\r?\n/);
    const b = zeilen.filter((z) => /^B\d{6}\d{7}[NS]\d{8}[EW][AV]/.test(z));
    return {
      igc: /^A/.test(zeilen[0] || "") && b.length > 0,
      aZeile: (zeilen[0] || "").slice(0, 40),
      bAnzahl: b.length,
      ersteB: b.length ? b[0].slice(1, 7) : null,
      letzteB: b.length ? b[b.length - 1].slice(1, 7) : null,
      gZeilen: zeilen.filter((z) => /^G/.test(z)).length,
      zeilen: zeilen.length,
    };
  }

  // Entpacken mit 6/3 (so packt der Mini V R11, im Feld bestätigt), sonst andere Parameter probieren. → {daten, text, fensterBits, vorschauBits, pruefung} oder null
  function entpackenAuto(bytes) {
    const versuche = [[6, 3], [8, 4]];
    for (let w = 4; w <= 14; w++) for (let l = 3; l < w; l++) if (!versuche.some(([a, b]) => a === w && b === l)) versuche.push([w, l]);
    for (const [w, l] of versuche) {
      let d;
      try { d = heatshrinkEntpacken(bytes, w, l, 20e6); } catch (e) { continue; }
      const t = text8(d), p = igcPruefen(t);
      if (p.igc) return { daten: d, text: t, fensterBits: w, vorschauBits: l, pruefung: p };
    }
    // vielleicht gar nicht komprimiert
    const t = text8(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)), p = igcPruefen(t);
    if (p.igc) return { daten: bytes, text: t, fensterBits: 0, vorschauBits: 0, pruefung: p };
    return null;
  }
  function text8(b) { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; }

  /* Dateinamen auf dem XC Tracer: "2026-12-12-XTR-<Seriennummer>-04.IGC" (Datum UTC, laufende Nummer pro Tag).
     Die Seriennummer steht auch in der A-Zeile jeder Datei: "AXTR<Seriennummer>". */
  function kennungAusIgc(t) {
    const m = /^AXTR([0-9A-Z]{6,16})[ \t]*(\r?\n|$)/i.exec(String(t || ""));
    return m ? m[1].toUpperCase() : null;
  }
  const kennungOk = (k) => /^[0-9A-Z]{6,16}$/i.test(String(k || ""));
  function dateiName(datum, kennung, nr) {
    return datum + "-XTR-" + String(kennung).toUpperCase() + "-" + String(nr).padStart(2, "0") + ".IGC";
  }
  // Sekunden (UTC) → "JJJJ-MM-TT" (UTC), wie im Dateinamen
  function datumUtc(sek) { return new Date(sek * 1000).toISOString().slice(0, 10); }
  // IGC-Text Byte für Byte (Latin-1), damit die Signatur beim Speichern und Weitergeben gültig bleibt
  function latin1Bytes(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }

  function hex(b, max = 24) {
    const a = Array.from(b instanceof Uint8Array ? b.subarray(0, max) : b.slice(0, max), (x) => x.toString(16).padStart(2, "0")).join(" ");
    return b.length > max ? a + " …" : a;
  }

  return { SERVICE, CHAR, CMD, LETZTES, fletcher16, textBefehl, downloadBefehl, ackBefehl, abbruchBefehl, antwortLesen,
           paketLesen, empfang, heatshrinkEntpacken, entpackenAuto, igcPruefen, hex,
           kennungAusIgc, kennungOk, dateiName, datumUtc, latin1Bytes, latin1Text: text8 };
});
