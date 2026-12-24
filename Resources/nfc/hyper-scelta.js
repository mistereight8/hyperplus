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
  var COLORI = ["#38e8ff", "#ff8a3d"], LIVELLI = ["FACILE", "NORMALE", "DIFFICILE"];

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
    var P = window.HyperIntro.pixel, tono = window.HyperIntro.tono, rumore = window.HyperIntro.rumore;
    var W = 1920, H = 1080, LATO = 94, PASSO = 100, X0 = (W - COL * PASSO + (PASSO - LATO)) / 2, Y0 = 196;
    var io = o.cpu ? 0 : (o.me || 1) - 1;                       // i lucchetti sono quelli di chi guarda
    var ritratti = [], viste = {}, caricati = 0;
    tutti.forEach(function (p, i) {
      var im = new Image();
      im.onload = function () { ritratti[i] = im; caricati++; };
      im.src = "personaggi/" + p.id + "/ritratto.png";
    });
    if (!o.scena) arene.forEach(function (a) { var im = new Image(); im.onload = function () { viste[a.id] = im; }; im.src = "scene/" + a.id + "/anteprima.jpg"; });

    function tela(w, h) { var x = document.createElement("canvas"); x.width = w; x.height = h; return x; }

    // sfondo a bassa risoluzione, come l'apertura: griglia al neon che scorre e orizzonte
    var lo = tela(480, 270), l = lo.getContext("2d");
    var fasce = ["#05000f", "#0a0119", "#120428", "#1c0638", "#2a0848", "#3d0b57"];
    function sfondo(t) {
      var oy = 172, j, x;
      for (j = 0; j < fasce.length; j++) { l.fillStyle = fasce[j]; l.fillRect(0, j * 29, 480, 29); }
      for (j = 0; j < 40; j++) if ((j * 7 + ((t * 3) | 0)) % 11 > 2) { l.fillStyle = j % 4 ? "#7f6cc0" : "#fff"; l.fillRect((j * 97) % 480, (j * 53) % 150, 1, 1); }
      l.fillStyle = "#0a0016"; l.fillRect(0, oy, 480, 270 - oy);
      l.fillStyle = "rgba(255,43,214,0.5)";
      for (j = -14; j <= 14; j++) for (var y = oy; y < 270; y++) l.fillRect(Math.round(240 + j * 8 + j * 52 * (y - oy) / (270 - oy)), y, 1, 1);
      for (j = 0; j < 11; j++) { var z = (j + (t * 0.8) % 1) / 11; l.fillStyle = "rgba(56,232,255," + (0.2 + z * 0.5) + ")"; l.fillRect(0, Math.round(oy + (270 - oy) * z * z), 480, 1); }
      l.fillStyle = "#ff2bd6"; l.fillRect(0, oy, 480, 1);
      for (x = 0; x < 2; x++) {                                 // alone dietro ai due combattenti
        var g = l.createRadialGradient(x ? 406 : 74, 130, 4, x ? 406 : 74, 130, 90);
        g.addColorStop(0, x ? "rgba(255,138,61,0.35)" : "rgba(56,232,255,0.35)"); g.addColorStop(1, "rgba(0,0,0,0)");
        l.fillStyle = g; l.fillRect(x ? 316 : -16, 40, 180, 180);
      }
    }

    // griglia dei ritratti: si prepara una volta e si ridisegna solo quando arriva un'immagine nuova
    var griglia = null, grigliaFatta = -1;
    function lucchetto(c, x, y, k, col) {
      c.fillStyle = "#000"; c.fillRect(x - 6 * k, y - 8 * k, 12 * k, 16 * k);
      c.fillStyle = col;
      c.fillRect(x - 5 * k, y - k, 10 * k, 8 * k); c.fillRect(x - 4 * k, y - 7 * k, 2 * k, 6 * k); c.fillRect(x + 2 * k, y - 7 * k, 2 * k, 6 * k); c.fillRect(x - 3 * k, y - 7 * k, 6 * k, 2 * k);
      c.fillStyle = "#000"; c.fillRect(x - k, y + k, 2 * k, 4 * k);
    }
    function preparaGriglia() {
      if (griglia && grigliaFatta === caricati) return;
      if (!griglia) griglia = tela(COL * PASSO, righe * PASSO);
      grigliaFatta = caricati;
      var c = griglia.getContext("2d");
      c.clearRect(0, 0, griglia.width, griglia.height);
      for (var i = 0; i < quanti; i++) {
        var x = (i % COL) * PASSO, y = ((i / COL) | 0) * PASSO, im = ritratti[i], d = N.dati[tutti[i].id];
        c.fillStyle = "#1b1036"; c.fillRect(x, y, LATO, LATO);
        c.save(); c.beginPath(); c.rect(x + 3, y + 3, LATO - 6, LATO - 6); c.clip();
        c.fillStyle = (d && d.col) || "#4a3a80"; c.globalAlpha = 0.35; c.fillRect(x, y, LATO, LATO); c.globalAlpha = 1;
        if (im) { var q = LATO / im.width; c.imageSmoothingEnabled = true; c.drawImage(im, x, y, LATO, im.height * q); }
        if (!ammessi[io][i]) { c.fillStyle = "rgba(6,0,18,0.8)"; c.fillRect(x, y, LATO, LATO); lucchetto(c, x + LATO / 2, y + LATO / 2, 2, "#8f83b8"); }
        c.restore();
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
        t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "source-atop"; t.fillStyle = "#160a2e"; t.fillRect(0, 0, 900, 800);
        c.drawImage(ombra, x - 450, y - 760);
      }
    }

    function adatta(testo, voluto, largo) { return Math.max(2, Math.min(voluto, Math.floor(largo / Math.max(1, testo.length * 6)))); }
    function aCapo(testo, max) {
      var r = [""];
      testo.split(" ").forEach(function (p) { var u = r[r.length - 1]; if (u && (u + " " + p).length > max) r.push(p); else r[r.length - 1] = u ? u + " " + p : p; });
      return r;
    }
    function cornice(c, i, colore, spesso, dentro) {
      var x = X0 + (i % COL) * PASSO + dentro, y = Y0 + ((i / COL) | 0) * PASSO + dentro, w = LATO - dentro * 2;
      c.fillStyle = colore;
      c.fillRect(x - spesso, y - spesso, w + spesso * 2, spesso); c.fillRect(x - spesso, y + w, w + spesso * 2, spesso);
      c.fillRect(x - spesso, y, spesso, w); c.fillRect(x + w, y, spesso, w);
    }
    function lato(c, i) {                                       // colonna di un giocatore: figura, nome, mosse
      var cx = i ? W - 285 : 285, p = tutti[S.c[i]], d = N.dati[p.id], col = COLORI[i], chiuso = !ammessi[i][S.c[i]] && !(i && o.fisso2);
      var attivo = !(o.cpu && i === 1 && !S.ok[0] && !o.fisso2);
      var nome = (i ? "2P " : "1P ") + String((o.nomi && o.nomi[i]) || ""), scossa = S.no[i] ? ((S.no[i] >> 1) % 2 ? 10 : -10) : 0;
      if (!attivo) c.globalAlpha = 0.25;
      P.scriviOmbra(c, nome, cx, 128, adatta(nome, 5, 480), col, "#000", "centro");
      figura(c, i, cx + scossa, 742, 1.08, !!S.ok[i] && !chiuso, chiuso);
      c.fillStyle = "rgba(5,0,18,0.82)"; c.fillRect(cx - 262, 776, 524, 196);
      c.fillStyle = col; c.fillRect(cx - 262, 776, 524, 4);
      var t = p.nome, k = adatta(t, 5, 500);
      P.scriviOmbra(c, t, cx, 796 + (5 - k) * 3, k, "#fff", "#000", "centro");
      if (chiuso) P.scrivi(c, "BLOCCATO", cx, 868, 5, "#ff3d6e", "centro");
      else if (d && d.mosse) [["SPEC", 2], ["GIU+SPEC", 3], ["SUPER", 4]].forEach(function (m, j) {
        P.scrivi(c, m[0], cx - 246, 852 + j * 38, 3, col);
        var tm = d.mosse[m[1]].nome;
        P.scrivi(c, tm, cx + 246, 852 + j * 38, adatta(tm, 3, 330), "#fff", "destra");
      });
      if (S.ok[i] && !(i && o.fisso2 && !S.ok[0])) P.scriviOmbra(c, "PRONTO!", cx, 690, 8, Math.floor(S.tick / 8) % 2 ? "#fff36b" : "#fff", "#14002e", "centro");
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

    function disegna(cv) {
      var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
      if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
      var c = cv.getContext("2d"), z = Math.min(cv.width / W, cv.height / H), t = S.tick / 60, i;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height);
      c.save();
      c.setTransform(z, 0, 0, z, (cv.width - W * z) / 2, (cv.height - H * z) / 2);
      c.beginPath(); c.rect(0, 0, W, H); c.clip();
      sfondo(t);
      c.imageSmoothingEnabled = false; c.drawImage(lo, 0, 0, W, H); c.imageSmoothingEnabled = true;
      if (S.fase !== 1) { c.fillStyle = "rgba(5,0,18,0.8)"; c.fillRect(0, 984, W, 96); }
      lato(c, 0); lato(c, 1);

      var vista = -1;
      if (S.fase === 0) {
        var titolo = o.cpu && S.ok[0] && !o.fisso2 ? "SCEGLI L'AVVERSARIO" : "SCEGLI IL COMBATTENTE";
        P.scriviOmbra(c, titolo, W / 2, 40, 7, "#fff36b", "#ff2d95", "centro");
        if (o.tempo) {
          var sec = Math.ceil(S.tempo / 60);
          P.scriviOmbra(c, (sec < 10 ? "0" : "") + sec, W / 2, 110, 9, sec <= 5 && Math.floor(S.tick / 10) % 2 ? "#ff3d3d" : "#fff", "#14002e", "centro");
        } else P.scrivi(c, o.fisso2 ? "LIVELLO BONUS DEL PLOTTER" : "ALLENAMENTO", W / 2, 122, 4, "#c9a8ff", "centro");
        preparaGriglia();
        c.drawImage(griglia, X0, Y0);
        // cursori: se sono sulla stessa casella il secondo sta dentro il primo
        var stessa = S.c[0] === S.c[1];
        for (i = 1; i >= 0; i--) {
          if (i === 1 && (o.fisso2 || (o.cpu && !S.ok[0]))) continue;
          var acceso = S.ok[i] || Math.floor(S.tick / 8) % 2, dentro = stessa && i === 1 ? 9 : 0;
          cornice(c, S.c[i], acceso ? COLORI[i] : "#fff", 7, dentro);
          var ex = X0 + (S.c[i] % COL) * PASSO + (i ? LATO - 34 : 0), ey = Y0 + ((S.c[i] / COL) | 0) * PASSO + (i ? LATO - 22 : 0);
          c.fillStyle = COLORI[i]; c.fillRect(ex, ey, 34, 22); P.scrivi(c, i ? "2P" : "1P", ex + 17, ey + 4, 2, "#14002e", "centro");
        }
        // come si sblocca il personaggio sotto il proprio cursore, e tasti
        var mio = o.cpu ? (S.ok[0] ? 1 : 0) : io, sotto = tutti[S.c[mio]].id;
        if (!ammessi[mio][S.c[mio]]) aCapo("SI SBLOCCA COSI': " + ((o.come && o.come[sotto]) || "sfidando i colleghi"), 44).slice(0, 3).forEach(function (riga, j) {
          P.scriviOmbra(c, riga, W / 2, 826 + j * 30, 3, "#ffb347", "#000", "centro");
        });
        P.scrivi(c, "FRECCE MUOVI    J O INVIO CONFERMA    L A CASO    SPAZIO INDIETRO", W / 2, 1002, 3, "#c9bfff", "centro");
        P.scrivi(c, "IN COMBATTIMENTO: J PUGNO    K CALCIO    L SPECIALE    SPAZIO PARATA", W / 2, 1040, 3, "#8f83d0", "centro");
      } else if (S.fase === 3) {
        P.scriviOmbra(c, "LIVELLO DELLA CPU", W / 2, 40, 7, "#fff36b", "#ff2d95", "centro");
        for (i = 0; i < 3; i++) {
          var qui = S.liv === i + 1, yb = 300 + i * 130, tinta = ["#39ff6a", "#fff36b", "#ff3d3d"][i];
          c.fillStyle = qui ? tinta : "rgba(20,8,44,0.9)"; c.fillRect(W / 2 - 330, yb, 660, 100);
          c.fillStyle = qui && Math.floor(S.tick / 8) % 2 ? "#fff" : tinta;
          c.fillRect(W / 2 - 330, yb, 660, 5); c.fillRect(W / 2 - 330, yb + 95, 660, 5); c.fillRect(W / 2 - 330, yb, 5, 100); c.fillRect(W / 2 + 325, yb, 5, 100);
          P.scrivi(c, LIVELLI[i], W / 2, yb + 27, 7, qui ? "#14002e" : tinta, "centro");
        }
        var premio = o.cpu && !o.fisso2 && indice("nfc32") >= 0 && !ammessi[0][indice("nfc32")] && o.come && o.come.nfc32;
        if (premio) aCapo("CICCIO NEGA: " + premio, 44).slice(0, 3).forEach(function (riga, j) { P.scriviOmbra(c, riga, W / 2, 720 + j * 30, 3, "#ffb347", "#000", "centro"); });
        P.scrivi(c, "FRECCE CAMBIA    J O INVIO CONFERMA    SPAZIO INDIETRO", W / 2, 1020, 3, "#c9bfff", "centro");
      } else {
        // ruota delle arene: rallenta e si ferma su quella estratta
        var a = o.scena ? null : arene[S.arena], giri = 30, q = Math.min(1, S.att / 140), pos = Math.floor(giri * (1 - Math.pow(1 - q, 3)) + 0.0001);
        P.scriviOmbra(c, "ARENA", W / 2, 40, 7, "#fff36b", "#ff2d95", "centro");
        if (a) {
          vista = (S.arena - giri + pos + arene.length * 2) % arene.length;
          var v = arene[vista], im = viste[v.id], fermo = pos >= giri, x = 540, y = 210, ww = 840, hh = 472;
          c.fillStyle = fermo && Math.floor(S.tick / 6) % 2 ? "#fff36b" : "#ff2d95"; c.fillRect(x - 8, y - 8, ww + 16, hh + 16);
          c.fillStyle = "#0b0420"; c.fillRect(x, y, ww, hh);
          if (im) c.drawImage(im, x, y, ww, hh);
          P.scriviOmbra(c, v.nome, W / 2, 716, adatta(v.nome, 6, 820), "#fff", "#14002e", "centro");
        }
      }
      // righe leggere da sala giochi
      c.fillStyle = "rgba(0,0,0,0.12)";
      for (i = 0; i < H; i += 6) c.fillRect(0, i, W, 2);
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
