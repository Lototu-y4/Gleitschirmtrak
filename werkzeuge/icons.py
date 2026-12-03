"""PNG-Icons aus icons/*.svg erzeugen.  Ausführen:  python werkzeuge/icons.py
Braucht Chrome oder Edge (zeichnet das SVG) und Pillow (verkleinert, entfernt den Alphakanal)."""
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ICONS = Path(__file__).resolve().parent.parent / "icons"
ZIELE = {
    "icon.svg": {"apple-touch-icon.png": 180, "icon-192.png": 192, "icon-512.png": 512},
    "icon-maskable.svg": {"icon-maskable-192.png": 192, "icon-maskable-512.png": 512},
}
GROSS = 1024  # gross zeichnen, dann verkleinern (Headless-Fenster haben eine Mindestbreite)


def browser():
    kandidaten = [os.environ.get("CHROME", ""), shutil.which("chrome") or "", shutil.which("chromium") or ""]
    for basis in (os.environ.get("ProgramFiles", ""), os.environ.get("ProgramFiles(x86)", "")):
        if basis:
            kandidaten += [basis + r"\Google\Chrome\Application\chrome.exe", basis + r"\Microsoft\Edge\Application\msedge.exe"]
    for k in kandidaten:
        if k and os.path.isfile(k):
            return k
    sys.exit("Weder Chrome noch Edge gefunden (Pfad in der Umgebungsvariable CHROME angeben).")


def main():
    exe = browser()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        for quelle, ziele in ZIELE.items():
            svg = (ICONS / quelle).read_text(encoding="utf-8").replace('width="512" height="512">', f'width="{GROSS}" height="{GROSS}">', 1)
            seite = Path(tmp) / (quelle + ".html")
            seite.write_text('<!DOCTYPE html><meta charset="utf-8"><style>html,body{margin:0}svg{display:block}</style>' + svg, encoding="utf-8")
            bild = Path(tmp) / (quelle + ".png")
            subprocess.run([exe, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                            f"--user-data-dir={Path(tmp) / 'profil'}", f"--window-size={GROSS},{GROSS}",
                            f"--screenshot={bild}", seite.as_uri()], check=True, capture_output=True, timeout=60)
            gross = Image.open(bild).convert("RGB")
            if gross.size != (GROSS, GROSS):
                sys.exit(f"Unerwartete Bildgrösse {gross.size}")
            for name, px in ziele.items():
                gross.resize((px, px), Image.LANCZOS).save(ICONS / name, optimize=True)
                print(name, px)


if __name__ == "__main__":
    main()
