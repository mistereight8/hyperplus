/* Nutria Fight Club - scelta dei personaggi e dell'arena (file di Hyper+, non del gioco).
 * Si comporta come il gioco: avanza solo con passo(c1, c2), quindi in rete i due Mac vedono la stessa cosa.
 * Logica con soli numeri interi e generatore con seme; tutto lo stato sta in stato() e si ricarica con carica().
 *
 *   var s = HyperScelta.crea({ nfc, seme, me: 1|2, cpu: null|2, nomi: ["Giulio", "Flavia"],
 *     elenco1: [id...], elenco2: [id...],      // personaggi sbloccati da ciascuno (senza elenco: quelli non segreti)
 *     iniziale1: id, iniziale2: id,            // dove partono i cursori
 *     fisso2: id | null, scena: id | null,     // avversario e arena già decisi (livello del plotter)
 *     livello: 1|2|3,                          // contro il computer: livello proposto, poi si sceglie qui
 *     tempo: 1200,                             // passi per scegliere, 0 = senza limite
 *     come: { id: "batti Flavia in una sfida" } });
 *   s.passo(c1, c2); s.disegna(canvas); s.stato(); s.carica(x); s.finita() -> null | { p1, p2, scena, livello }
 *
 * Tasti: frecce = muovi, PUGNO o CALCIO = conferma, SPECIALE = a caso, PARATA = torna indietro.
 * Contro il computer i tasti del giocatore 1 scelgono il proprio personaggio, poi l'avversario, poi il livello.
 * JavaScript ES2017 (Safari di macOS Mojave).
 */
(function () {
  "use strict";
  var COL = 8, PRONTI = 40, RUOTA = 185;
  var COLORI = ["#6affef", "#ff9167"], LIVELLI = ["FACILE", "NORMALE", "DIFFICILE"];

  function crea(o) {
    var N = o.nfc, tutti = N.personaggi, quanti = tutti.length, righe = Math.ceil(quanti / COL), arene = N.scene;

    // ================================================================== logica (deterministica, solo interi)
    function indice(id) { for (var i = 0; i < quanti; i++) if (tutti[i].id === id) return i; return -1; }
    function permessi(elenco) {
      var ok = [], q = 0, i;
      for (i = 0; i < quanti; i++) ok.push(false);
      (elenco || []).forEach(function (id) { var j = indice(id); if (j >= 0 && !ok[j]) { ok[j] = true; q++; } });
      if (!q) for (i = 0; i < quanti; i++) ok[i] = !tutti[i].segreto;
      return ok;
    }
    var ammessi = [permessi(o.elenco1), permessi(o.elenco2)];
    function partenza(i, id) {
      var j = indice(id);
      if (j >= 0 && (ammessi[i][j] || (i === 1 && o.fisso2))) return j;
      return Math.max(0, ammessi[i].indexOf(true));
    }
    var S = { tick: 0, fase: 0, att: 0, tempo: o.tempo | 0, rng: ((o.seme ^ 0x5bd1e995) >>> 0) || 1,
      c: [partenza(0, o.iniziale1), partenza(1, o.fisso2 || o.iniziale2)], ok: [0, o.fisso2 ? 1 : 0],
      prec: [0, 0], rip: [0, 0], no: [0, 0], arena: 0, liv: Math.max(1, Math.min(3, o.livello | 0 || 2)) };

    function estrai(m) { var x = S.rng; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; S.rng = x >>> 0; return S.rng % m; }
    function acaso(i) {
      var l = [];
      for (var j = 0; j < quanti; j++) if (ammessi[i][j]) l.push(j);
      return l[estrai(l.length)];
    }
    function direzione(b) { return b & 1 ? 1 : b & 2 ? 2 : b & 4 ? 4 : b & 8 ? 8 : 0; }
    function sposta(i, d) {
      var r = (S.c[i] / COL) | 0, k = S.c[i] % COL;
      if (d === 1) k = (k + COL - 1) % COL; else if (d === 2) k = (k + 1) % COL;
      else if (d === 4) r = (r + righe - 1) % righe; else r = (r + 1) % righe;
      S.c[i] = Math.min(quanti - 1, r * COL + k);
    }
    function annullabile() { return !o.tempo || S.tempo > 0; }
    // i = giocatore di cui si muove il cursore, q = tastiera da cui arrivano i tasti
    function comanda(i, q, tasti) {
      var nuovi = tasti & ~S.prec[q], d = direzione(nuovi);
      if (S.ok[i]) { if ((nuovi & 128) && annullabile()) S.ok[i] = 0; return; }
      if (d) { sposta(i, d); S.rip[i] = 0; }
      else if (tasti & 15) { if (++S.rip[i] >= 18) { sposta(i, direzione(tasti)); S.rip[i] = 12; } }
      else S.rip[i] = 0;
      if (nuovi & 64) S.c[i] = acaso(i);
      if (nuovi & 48) { if (ammessi[i][S.c[i]]) S.ok[i] = 1; else S.no[i] = 24; }
    }
    // fasi: 0 personaggi, 3 livello (solo contro il computer), 1 ruota delle arene, 2 finito
    function avanti() { S.att = 0; if (o.scena) S.fase = 2; else { S.fase = 1; S.arena = estrai(arene.length); } }
    function passo(a, b) {
      S.tick++;
      if (S.fase === 0) {
        if (S.no[0]) S.no[0]--;
        if (S.no[1]) S.no[1]--;
        if (o.cpu) {
          var indietro = (a & ~S.prec[0]) & 128;
          if (!S.ok[0]) comanda(0, 0, a);
          else if (o.fisso2) { if (indietro) S.ok[0] = 0; }
          else if (!S.ok[1]) { if (indietro) S.ok[0] = 0; else comanda(1, 0, a); }
          else if (indietro) S.ok[1] = 0;
        } else { comanda(0, 0, a); comanda(1, 1, b); }
        S.prec = [a, b];
        if (S.ok[0] && S.ok[1]) {
          if (++S.att >= PRONTI) { if (o.cpu) { S.att = 0; S.fase = 3; } else avanti(); }
        } else {
          S.att = 0;
          if (S.tempo > 0 && --S.tempo === 0)
            for (var i = 0; i < 2; i++) if (!S.ok[i]) { if (!ammessi[i][S.c[i]]) S.c[i] = acaso(i); S.ok[i] = 1; }
        }
      } else if (S.fase === 3) {
        var n = a & ~S.prec[0];
        S.prec = [a, b];
        if (n & 5) S.liv = Math.max(1, S.liv - 1);
        else if (n & 10) S.liv = Math.min(3, S.liv + 1);
        if (n & 128) { S.fase = 0; S.ok[o.fisso2 ? 0 : 1] = 0; }
        else if (n & 48) avanti();
      } else if (S.fase === 1) { if (++S.att >= RUOTA) S.fase = 2; }
    }
    function finita() {
      if (S.fase !== 2) return null;
      return { p1: tutti[S.c[0]].id, p2: tutti[S.c[1]].id, scena: o.scena || arene[S.arena].id, livello: S.liv };
    }

    // ================================================================== disegno (non tocca mai la logica)
    // Grafica del gioco: ogni personaggio sta davanti al suo luogo (la sua arena); di quelli bloccati si vede l'ombra.
    var tono = window.HyperIntro.tono, rumore = window.HyperIntro.rumore;
    var W = 1920, H = 1080, LW = 138, LH = 136, PX = 150, PY = 146, X0 = 366, Y0 = 118, FONT = "Arial, Helvetica, sans-serif";
    var ORO = "#ffce42", CREMA = "#fff4d8", FONDO = "#0f0e1c";
    var io = o.cpu ? 0 : (o.me || 1) - 1;                       // i lucchetti sono quelli di chi guarda
    var ritratti = [], viste = {}, grandi = {}, caricati = 0;
    function immagine(src, fatto) { var im = new Image(); im.onload = function () { fatto(im); }; im.src = src; }
    tutti.forEach(function (p, i) { immagine("personaggi/" + p.id + "/ritratto.png", function (im) { ritratti[i] = im; caricati++; }); });
    arene.forEach(function (a) { immagine("scene/" + a.id + "/anteprima.jpg", function (im) { viste[a.id] = im; caricati++; }); });
    function luogo(i) {                                         // arena di casa del personaggio
      var n = N.luoghi && N.luoghi[i] && N.luoghi[i][0];
      for (var j = 0; j < arene.length; j++) if (arene[j].nome === n) return arene[j];
      return null;
    }
    var luoghi = tutti.map(function (p, i) { return luogo(i); });
    function grande(i) {                                        // la stessa in formato grande, solo quando serve
      var a = luoghi[i];
      if (!a) return null;
      if (!grandi[a.id]) { grandi[a.id] = "attesa"; immagine("scene/" + a.id + "/arena.jpg", function (im) { grandi[a.id] = im; }); }
      return grandi[a.id] === "attesa" ? viste[a.id] : grandi[a.id];
    }
    function tela(w, h) { var x = document.createElement("canvas"); x.width = w; x.height = h; return x; }
    function copri(c, im, x, y, w, h) {                         // riempie il riquadro senza deformare
      var k = Math.max(w / im.width, h / im.height), a = w / k, b = h / k;
      c.drawImage(im, (im.width - a) / 2, (im.height - b) / 2, a, b, x, y, w, h);
    }
    function testo(c, t, x, y, corpo, colore, lato, largo, dritto) {
      c.font = (dritto ? "" : "italic ") + "900 " + corpo + "px " + FONT;
      var m = largo ? c.measureText(t).width : 0;
      if (m > largo) c.font = (dritto ? "" : "italic ") + "900 " + Math.max(10, Math.floor(corpo * largo / m)) + "px " + FONT;
      c.textAlign = lato || "center"; c.textBaseline = "middle"; c.fillStyle = colore; c.fillText(t, x, y);
    }
    function titolone(c, t, y, corpo) { testo(c, t, W / 2 + 3, y + 4, corpo, "#a83215", "center", 1100); testo(c, t, W / 2, y, corpo, ORO, "center", 1100); }
    function aCapo(t, max) {
      var r = [""];
      t.split(" ").forEach(function (p) { var u = r[r.length - 1]; if (u && (u + " " + p).length > max) r.push(p); else r[r.length - 1] = u ? u + " " + p : p; });
      return r;
    }
    function lucchetto(c, x, y, k) {
      c.strokeStyle = CREMA; c.lineWidth = 2 * k; c.beginPath(); c.arc(x, y - 2 * k, 3 * k, Math.PI, 0); c.stroke();
      c.fillStyle = CREMA; c.fillRect(x - 5 * k, y - 2 * k, 10 * k, 7 * k); c.fillStyle = FONDO; c.fillRect(x - k, y, 2 * k, 3 * k);
    }

    // nomi sotto le caselle: un corpo solo per tutti, il più grande con cui ogni nome sta in una o due righe
    var corpoNomi = 0, nomi = [];
    function preparaNomi(c) {
      if (corpoNomi) return;
      for (var k = 18; k >= 11; k--) {
        c.font = "italic 900 " + k + "px " + FONT;
        nomi = tutti.map(function (p) {
          var t = p.nome.toUpperCase(), parole = t.split(" "), meglio = [t], largo = c.measureText(t).width;
          if (largo <= LW - 8) return meglio;
          for (var j = 1; j < parole.length; j++) {
            var due = [parole.slice(0, j).join(" "), parole.slice(j).join(" ")], m = Math.max(c.measureText(due[0]).width, c.measureText(due[1]).width);
            if (m < largo) { largo = m; meglio = due; }
          }
          return largo <= LW - 8 ? meglio : null;
        });
        if (nomi.indexOf(null) < 0) break;
      }
      corpoNomi = Math.max(k, 11);
      nomi = nomi.map(function (n, i) { return n || [tutti[i].nome.toUpperCase()]; });
    }

    // griglia: si prepara una volta e si rifà solo quando arriva un'immagine nuova
    var griglia = null, grigliaFatta = -1, sagoma = tela(LW * 2, LH * 2), RIS = 2;
    function preparaGriglia() {
      if (griglia && (grigliaFatta === caricati || (caricati < quanti + arene.length && S.tick % 20))) return;
      if (!griglia) griglia = tela(COL * PX * RIS, righe * PY * RIS);
      grigliaFatta = caricati;
      var c = griglia.getContext("2d");
      c.setTransform(RIS, 0, 0, RIS, 0, 0);
      c.clearRect(0, 0, COL * PX, righe * PY);
      preparaNomi(c);
      for (var i = 0; i < quanti; i++) {
        var x = (i % COL) * PX, y = ((i / COL) | 0) * PY, im = ritratti[i], v = luoghi[i] && viste[luoghi[i].id], chiuso = !ammessi[io][i];
        c.save(); c.beginPath(); c.rect(x, y, LW, LH); c.clip();
        c.fillStyle = "#24203a"; c.fillRect(x, y, LW, LH);
        if (v) copri(c, v, x, y, LW, LH);
        c.fillStyle = chiuso ? "rgba(150,140,205,0.5)" : "rgba(12,8,28,0.22)"; c.fillRect(x, y, LW, LH);
        if (im) {
          var w = chiuso ? 112 : 197, h = w * im.height / im.width, sx = x + (LW - w) / 2;
          if (chiuso) {                                         // l'ombra: si intuisce chi è
            var g = sagoma.getContext("2d");
            g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, LW * 2, LH * 2);
            g.setTransform(2, 0, 0, 2, 0, 0); g.drawImage(im, (LW - w) / 2, 4, w, h);
            g.globalCompositeOperation = "source-atop"; g.fillStyle = "#0b0818"; g.fillRect(0, 0, LW, LH);
            c.drawImage(sagoma, x, y, LW, LH);
          } else c.drawImage(im, sx, y + 2, w, h);
        }
        c.fillStyle = "rgba(10,8,21,0.92)"; c.fillRect(x, y + LH - 42, LW, 42);
        nomi[i].forEach(function (riga, j, r) { testo(c, riga, x + LW / 2, y + LH - 20 + (j - (r.length - 1) / 2) * 18, corpoNomi, chiuso ? "#a7a1c4" : CREMA, "center"); });
        if (chiuso) lucchetto(c, x + LW - 17, y + 17, 1.7);
        c.restore();
        c.strokeStyle = chiuso ? "#4a4468" : "#8d7650"; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, LW - 2, LH - 2);
      }
    }

    // personaggio animato: lo disegna il gioco, a partire da uno stato di comodo
    var base = null, ombra = null;
    function figura(c, i, x, y, scala, festa, nero) {
      if (!N.caricato || !N.figura) return;
      if (!base) base = N.crea({ seme: 1, p1: { personaggio: tutti[0].id }, p2: { personaggio: tutti[1].id }, scena: "00-palestra", modo: "partita", cpu: null }).stato();
      var due = [0, 1].map(function (n) { return Object.assign({}, base.giocatori[n], { id: tutti[S.c[n]].id, x: 0, y: 0, verso: n ? -1 : 1 }); });
      var rem = 100 - Math.abs((S.tick % 160) - 80);            // festeggiamento che si ripete
      var s = Object.assign({}, base, { tick: S.tick, fase: festa ? "esito" : "lotta", attesa: festa ? rem : 0,
        round: festa ? [{ round: 1, vincitore: i + 1, ko: false }] : [], giocatori: due, proiettili: [], effetti: [], gelo: 0, scossa: 0 });
      var t = c;
      if (nero) {                                               // bloccato: solo la sagoma
        if (!ombra) ombra = tela(900, 800);
        t = ombra.getContext("2d"); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, 900, 800);
      }
      t.save();
      if (nero) t.translate(450, 760 - N.terra * scala); else t.translate(x, y - N.terra * scala);
      t.scale(scala, scala);
      try { N.figura(t, s, due[i], i); } catch (e) { /* senza figura */ }
      t.restore();
      if (nero) {
        t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "source-atop"; t.fillStyle = "#0b0818"; t.fillRect(0, 0, 900, 800);
        c.drawImage(ombra, x - 450, y - 760);
      }
    }

    function fascia(c, i, largo) {                              // luogo del personaggio, sfumato verso il centro
      var im = grande(S.c[i]), x = i ? W - largo : 0, chiuso = bloccato(i);
      if (im) copri(c, im, x, 0, largo, H);
      c.fillStyle = chiuso ? "rgba(34,28,70,0.45)" : "rgba(12,8,28,0.15)"; c.fillRect(x, 0, largo, H);
      var g = c.createLinearGradient(i ? W - largo : largo, 0, i ? W - largo * 0.45 : largo * 0.45, 0);
      g.addColorStop(0, "rgba(15,14,28,1)"); g.addColorStop(1, "rgba(15,14,28,0)");
      c.fillStyle = g; c.fillRect(x - 2, 0, largo + 4, H);
      g = c.createLinearGradient(0, 640, 0, H); g.addColorStop(0, "rgba(15,14,28,0)"); g.addColorStop(0.5, "rgba(15,14,28,0.92)");
      c.fillStyle = g; c.fillRect(x, 640, largo, H - 640);
      g = c.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, "rgba(15,14,28,0.9)"); g.addColorStop(1, "rgba(15,14,28,0)");
      c.fillStyle = g; c.fillRect(x, 0, largo, 200);
    }
    function bloccato(i) { return !ammessi[i][S.c[i]] && !(i && o.fisso2); }
    function lato(c, i) {                                       // colonna di un giocatore: luogo, figura, nome, mosse
      var cx = i ? W - 178 : 178, n = S.c[i], p = tutti[n], d = N.dati[p.id], col = COLORI[i], chiuso = bloccato(i);
      var attivo = !(o.cpu && i === 1 && !S.ok[0] && !o.fisso2), scossa = S.no[i] ? ((S.no[i] >> 1) % 2 ? 10 : -10) : 0;
      if (!attivo) c.globalAlpha = 0.3;
      testo(c, i ? "2P" : "1P", cx, 62, 62, col, "center");
      testo(c, String((o.nomi && o.nomi[i]) || ""), cx, 118, 32, CREMA, "center", 330);
      figura(c, i, cx + scossa, 740, 0.92, !!S.ok[i] && !chiuso, chiuso);
      if (S.ok[i] && !(i && o.fisso2 && !S.ok[0])) testo(c, "PRONTO!", cx, 716, 54, Math.floor(S.tick / 8) % 2 ? ORO : "#fff", "center");
      // targa inclinata come nel menu del gioco
      c.save(); c.translate(cx, 0); c.transform(1, 0, -0.12, 1, 95, 0);
      c.fillStyle = "rgba(16,16,30,0.96)"; c.fillRect(-165, 768, 330, 70); c.fillStyle = col; c.fillRect(-165, 836, 330, 6); c.restore();
      testo(c, p.nome.toUpperCase(), cx, 804, 32, "#fff", "center", 285);
      testo(c, N.luoghi && N.luoghi[n] ? N.luoghi[n][0] : "", cx, 868, 21, col, "center", 320);
      if (chiuso) testo(c, "BLOCCATO", cx, 920, 32, "#ff6b5e", "center");
      else if (d && d.mosse) [["L", 2], ["GIÙ + L", 3], ["SUPER", 4]].forEach(function (m, j) {
        testo(c, m[0], cx - 160, 908 + j * 32, 18, col, "left");
        testo(c, d.mosse[m[1]].nome, cx + 160, 908 + j * 32, 20, CREMA, "right", 225);
      });
      c.globalAlpha = 1;
    }

    // suoni della schermata: nascono dai cambiamenti di stato, così in rete li sentono tutti e due
    var prima = null;
    function suoni(vista) {
      var ora = { c: S.c.slice(), ok: S.ok.slice(), no: S.no.slice(), fase: S.fase, liv: S.liv, vista: vista };
      if (prima) {
        for (var i = 0; i < 2; i++) {
          if (ora.c[i] !== prima.c[i]) tono(i ? 620 : 780, 0.045, "square", 0.035);
          if (ora.ok[i] && !prima.ok[i]) { tono(523, 0.08, "square", 0.05); tono(784, 0.08, "square", 0.05, 0.08); tono(1046, 0.2, "square", 0.05, 0.16); }
          if (!ora.ok[i] && prima.ok[i]) tono(330, 0.12, "square", 0.04, 0, 220);
          if (ora.no[i] > prima.no[i]) { tono(140, 0.18, "square", 0.06); rumore(0.12, 0.04, 0, 400); }
        }
        if (ora.liv !== prima.liv) tono(620 + ora.liv * 90, 0.06, "square", 0.045);
        if (prima.fase === 3 && S.fase !== 3 && S.fase !== 0) tono(1046, 0.25, "square", 0.05);
        if (S.fase === 1 && vista !== prima.vista) tono(900, 0.03, "square", 0.04);
        if (S.fase === 1 && S.att >= 140 && !prima.fermata) { tono(392, 0.12, "square", 0.06); tono(784, 0.35, "square", 0.06, 0.12); }
        ora.fermata = S.fase === 1 && S.att >= 140;
      }
      prima = ora;
    }
    function comandi(c, righe) {
      righe.forEach(function (r, j) { testo(c, r, W / 2, H - 42 + j * 28 - (righe.length - 1) * 14, 20, j ? "#a9a3c6" : ORO, "center", 1240); });
    }
    function disegna(cv) {
      var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
      if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
      var c = cv.getContext("2d"), z = Math.min(cv.width / W, cv.height / H), i;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height);
      c.save();
      c.setTransform(z, 0, 0, z, (cv.width - W * z) / 2, (cv.height - H * z) / 2);
      c.beginPath(); c.rect(0, 0, W, H); c.clip();
      c.imageSmoothingEnabled = true;
      c.fillStyle = FONDO; c.fillRect(0, 0, W, H);
      fascia(c, 0, 760); fascia(c, 1, 760);

      var vista = -1;
      if (S.fase === 0) {
        lato(c, 0); lato(c, 1);
        titolone(c, o.cpu && S.ok[0] && !o.fisso2 ? "SCEGLI L’AVVERSARIO" : "SCEGLI LA TUA NUTRIA", 62, 50);
        if (o.tempo) {
          var sec = Math.ceil(S.tempo / 60);
          testo(c, (sec < 10 ? "0" : "") + sec, 1500, 62, 64, sec <= 5 && Math.floor(S.tick / 10) % 2 ? "#ff5a48" : "#fff", "center");
        }
        preparaGriglia();
        c.drawImage(griglia, X0, Y0, COL * PX, righe * PY);
        // cursori: se sono sulla stessa casella il secondo sta dentro il primo
        for (i = 1; i >= 0; i--) {
          if (i === 1 && (o.fisso2 || (o.cpu && !S.ok[0]))) continue;
          var dentro = i === 1 && S.c[0] === S.c[1] ? 8 : 0, x = X0 + (S.c[i] % COL) * PX, y = Y0 + ((S.c[i] / COL) | 0) * PY;
          c.strokeStyle = S.ok[i] || Math.floor(S.tick / 8) % 2 ? COLORI[i] : "#fff"; c.lineWidth = 7;
          c.strokeRect(x + dentro, y + dentro, LW - dentro * 2, LH - dentro * 2);
          c.fillStyle = COLORI[i]; c.fillRect(i ? x + LW - 42 : x, y + (i ? LH - 68 : 0), 42, 26);
          testo(c, i ? "2P" : "1P", (i ? x + LW - 42 : x) + 21, y + (i ? LH - 68 : 0) + 14, 20, FONDO, "center");
        }
        // come si sblocca il personaggio sotto il proprio cursore, altrimenti i tasti
        var mio = o.cpu ? (S.ok[0] ? 1 : 0) : io, sotto = tutti[S.c[mio]];
        if (!ammessi[mio][S.c[mio]]) comandi(c, [sotto.nome.toUpperCase() + " SI SBLOCCA COSÌ", (o.come && o.come[sotto.id]) || "sfidando i colleghi"]);
        else comandi(c, ["FRECCE muovi   •   J o INVIO conferma   •   L a caso   •   SPAZIO indietro", "In combattimento:  J pugno   •   K calcio   •   J+K presa   •   L speciale   •   SPAZIO parata"]);
      } else if (S.fase === 3) {
        lato(c, 0); lato(c, 1);
        titolone(c, "LIVELLO DELLA CPU", 200, 64);
        for (i = 0; i < 3; i++) {
          var qui = S.liv === i + 1, yb = 320 + i * 126, tinta = ["#7df08c", ORO, "#ff6b5e"][i];
          c.save(); c.transform(1, 0, -0.12, 1, W / 2 + 6, yb);
          c.fillStyle = qui ? tinta : "rgba(16,16,30,0.94)"; c.fillRect(-290, 0, 580, 100);
          c.fillStyle = qui ? "#fff" : tinta; c.fillRect(-290, 94, 580, 6); c.restore();
          testo(c, LIVELLI[i], W / 2, yb + 50, 48, qui ? "#191020" : CREMA, "center");
        }
        var premio = o.cpu && !o.fisso2 && indice("nfc32") >= 0 && !ammessi[0][indice("nfc32")] && o.come && o.come.nfc32;
        if (premio) aCapo("Ciccio Nèga: " + premio, 60).forEach(function (riga, j) { testo(c, riga, W / 2, 742 + j * 34, 26, ORO, "center", 900); });
        comandi(c, ["FRECCE cambia   •   J o INVIO conferma   •   SPAZIO indietro"]);
      } else {
        // ruota delle arene: rallenta e si ferma su quella estratta
        var a = o.scena ? null : arene[S.arena], giri = 30, q = Math.min(1, S.att / 140), pos = Math.floor(giri * (1 - Math.pow(1 - q, 3)) + 0.0001);
        lato(c, 0); lato(c, 1);
        titolone(c, "ARENA", 130, 72);
        if (a) {
          vista = (S.arena - giri + pos + arene.length * 2) % arene.length;
          var v = arene[vista], im = viste[v.id], fermo = pos >= giri;
          c.fillStyle = fermo && Math.floor(S.tick / 6) % 2 ? "#fff" : ORO; c.fillRect(472, 222, 976, 552);
          c.fillStyle = "#0b0420"; c.fillRect(480, 230, 960, 536);
          if (im) c.drawImage(im, 480, 230, 960, 536);
          testo(c, v.nome.toUpperCase(), W / 2, 836, 52, CREMA, "center", 940);
        }
      }
      c.restore();
      suoni(vista);
    }

    return {
      passo: passo, disegna: disegna, finita: finita,
      stato: function () { return JSON.parse(JSON.stringify(S)); },
      carica: function (x) { S = JSON.parse(JSON.stringify(x)); },
      suoni: function () { return []; }
    };
  }

  window.HyperScelta = { crea: crea };
})();
