#!/usr/bin/env python3
"""Importa in Hyper+ uno ZIP di Nutria Fight Club.

    python3 tools/nfc/importa.py NFC-qualcosa.zip

Copia in Resources/nfc solo quello che serve alla partita (codice, personaggi, arene, sigla e musica), scrive
hyper-scripts.txt con l'ordine di caricamento letto dall'index.html del gioco e comprime sigla e musica (serve ffmpeg;
senza, le copia come sono). Non tocca i file di Hyper+ (hyper-*). Restano fuori: demo, rapporti, prove e CSV.
"""
import json, os, re, shutil, subprocess, sys, tempfile, zipfile

QUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.normpath(os.path.join(QUI, "..", "..", "Resources", "nfc"))


def comprimi(da, a, opzioni):
    os.makedirs(os.path.dirname(a), exist_ok=True)
    if shutil.which("ffmpeg"):
        r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", da, "-map_metadata", "-1"] + opzioni + [a])
        if r.returncode == 0 and 0 < os.path.getsize(a) < os.path.getsize(da):
            return
    shutil.copyfile(da, a)


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--sovrascrivi":
        del sys.argv[1]
    elif os.path.exists(os.path.join(DEST, "regia.js")):
        sys.exit("Fermo: dal 25/12/2026 il gioco si sviluppa in Resources/nfc (regia, oggetti, spettacolo, schermo e modifiche\n"
                 "a cast, motore, interfaccia). Importare uno ZIP le cancellerebbe. Se e' proprio quello che vuoi: --sovrascrivi file.zip")
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with tempfile.TemporaryDirectory() as tmp:
        with zipfile.ZipFile(sys.argv[1]) as z:
            for n in z.namelist():
                if n.startswith("/") or ".." in n.split("/"):
                    sys.exit("Percorso non valido nello ZIP: " + n)
            z.extractall(tmp)
        base = next((r for r, _, f in os.walk(tmp) if "motore.js" in f and "index.html" in f), None)
        if not base:
            sys.exit("Nello ZIP non trovo motore.js e index.html.")
        with open(os.path.join(base, "index.html"), encoding="utf-8") as fh:
            script = re.findall(r'<script[^>]*\ssrc=["\']([^"\']+)["\']', fh.read())
        mancano = [s for s in script if not os.path.isfile(os.path.join(base, s))]
        if not script or mancano:
            sys.exit("Script mancanti: " + ", ".join(mancano or ["nessuno in index.html"]))

        # via il gioco precedente, restano i file di Hyper+
        for n in os.listdir(DEST):
            if not n.startswith("hyper-"):
                p = os.path.join(DEST, n)
                shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)

        for s in script:
            os.makedirs(os.path.dirname(os.path.join(DEST, s)) or DEST, exist_ok=True)
            shutil.copyfile(os.path.join(base, s), os.path.join(DEST, s))
        with open(os.path.join(DEST, "hyper-scripts.txt"), "w", encoding="utf-8") as fh:
            fh.write("# File del gioco nell'ordine di caricamento (scritto da tools/nfc/importa.py)\n" + "\n".join(script) + "\n")
        for d in ("personaggi", "scene"):
            shutil.copytree(os.path.join(base, d), os.path.join(DEST, d),
                            ignore=lambda _, f: [x for x in f if x.startswith(".") or x in ("pezzi.png", "atlas.json")])
        for r, _, files in os.walk(base):
            for n in files:
                da = os.path.join(r, n)
                a = os.path.join(DEST, os.path.relpath(da, base))
                if n.lower().endswith(".mp4"):
                    comprimi(da, a, ["-c:v", "libx264", "-preset", "slow", "-crf", "29", "-profile:v", "high", "-level", "3.1",
                                     "-vf", "scale=in_range=auto:out_range=tv,format=yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"])
                elif n.lower().endswith(".mp3"):
                    comprimi(da, a, ["-c:a", "libmp3lame", "-b:a", "128k"])

    # controlli: i personaggi e le arene che Hyper+ si aspetta
    with open(os.path.join(QUI, "..", "..", "Sources", "NFC.swift"), encoding="utf-8") as fh:
        attesi = set(re.findall(r'"(nfc\d+)"', fh.read()))
    ids = {}
    for n in sorted(os.listdir(os.path.join(DEST, "personaggi"))):
        with open(os.path.join(DEST, "personaggi", n, "personaggio.json"), encoding="utf-8") as fh:
            o = json.load(fh)
        ids[o["id"]] = o
        if o["id"] != n or not os.path.isfile(os.path.join(DEST, "personaggi", n, "ritratto.png")):
            sys.exit("Personaggio non valido: " + n)
    senza = sorted(attesi - set(ids))
    if senza:
        sys.exit("Hyper+ usa personaggi che il gioco non ha: " + ", ".join(senza))
    arene = os.listdir(os.path.join(DEST, "scene"))
    byte = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DEST) for f in fs)
    print("Importato: %d script, %d personaggi (%d segreti), %d arene, %.1f MB in tutto" %
          (len(script), len(ids), sum(1 for o in ids.values() if o.get("segreto")), len(arene), byte / 1e6))


if __name__ == "__main__":
    main()
