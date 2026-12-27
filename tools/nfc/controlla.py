#!/usr/bin/env python3
"""Controlla che nel pacchetto di Hyper+ il gioco sia completo: python3 tools/nfc/controlla.py "Hyper+.app/Contents/Resources/nfc"."""
import json, os, re, sys

d = sys.argv[1]
qui = os.path.dirname(os.path.abspath(__file__))
manca = [f for f in ("hyper-host.html", "hyper-menu.js", "hyper-tasti.js", "hyper-premio.js", "hyper-codice.js", "demo/copertina.jpg", "hyper-intro.js", "hyper-scelta.js", "hyper-invito.html", "hyper-rifiuto.html", "demo/Sile.mp4",
                     "demo/suoni/AlBanco.mp3", "demo/suoni/RissaSulSile.mp3", "demo/suoni/Passegiada.mp3", "demo/suoni/PolkaDeFero.mp3", "demo/suoni/SurfDeJeso.mp3", "demo/suoni/NoteSulSile.mp3", "demo/suoni/DiscoNeon.mp3", "demo/suoni/Lanterne.mp3", "demo/suoni/TangoDeLeBote.mp3",
                     "demo/suoni/ValzerDeLaVitoria.mp3", "demo/suoni/MarciaDeiCampioni.mp3") if not os.path.isfile(os.path.join(d, f))]
script = [r.strip() for r in open(os.path.join(d, "hyper-scripts.txt"), encoding="utf-8") if r.strip() and not r.startswith("#")]
manca += [f for f in script if not os.path.isfile(os.path.join(d, f))]
ids = []
for n in sorted(os.listdir(os.path.join(d, "personaggi"))):
    o = json.load(open(os.path.join(d, "personaggi", n, "personaggio.json"), encoding="utf-8"))
    ids.append(o["id"])
    # le forme del boss finale non hanno pezzi: le figure stanno in dio/
    manca += ["personaggi/%s/%s" % (n, f) for f in (("ritratto.png", "parti") if "posa" in o else ("ritratto.png",)) if not os.path.exists(os.path.join(d, "personaggi", n, f))]
arene = sorted(os.listdir(os.path.join(d, "scene")))
manca += ["scene/%s/anteprima.jpg" % n for n in arene if not os.path.isfile(os.path.join(d, "scene", n, "anteprima.jpg"))]
swift = open(os.path.join(qui, "..", "..", "Sources", "NFC.swift"), encoding="utf-8").read()
manca += ["personaggio " + x for x in sorted(set(re.findall(r'"(nfc\d+)"', swift))) if x not in ids]
if manca:
    sys.exit("Nutria Fight Club incompleto, mancano: " + ", ".join(manca[:12]))
print("Nutria Fight Club OK: %d script, %d personaggi, %d arene" % (len(script), len(ids), len(arene)))
