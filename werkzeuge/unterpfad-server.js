// Kleiner Testserver: liefert die App nur unter /Gleitschirmtrak/ aus (wie GitHub Pages), alles andere ist 404.
// Ausführen:  node werkzeuge/unterpfad-server.js [Port]
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const WURZEL = path.join(__dirname, "..");
const BASIS = "/Gleitschirmtrak/";
const PORT = Number(process.argv[2] || process.env.PORT || 8770);
const TYPEN = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json",
                ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp" };

http.createServer((req, res) => {
  let p = null;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { /* 404 */ }
  const rel = p && p.startsWith(BASIS) ? p.slice(BASIS.length) || "index.html" : null;
  const datei = rel === null ? null : path.resolve(WURZEL, rel);
  if (!datei || !datei.startsWith(WURZEL + path.sep) || rel.split("/").some((t) => t.startsWith("."))) { res.writeHead(404); res.end("404"); return; }
  fs.readFile(datei, (err, daten) => {
    if (err) { res.writeHead(404); res.end("404"); return; }
    res.writeHead(200, { "Content-Type": TYPEN[path.extname(datei)] || "application/octet-stream" });
    res.end(daten);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`http://127.0.0.1:${PORT}${BASIS}`));
