/* Livelli della partita. Tutti gli effetti visuali sono funzioni dello stato.
   Il disegno è ripetibile anche a gioco in pausa. */
(function (N) {
  "use strict";
  function testo(c, stringa, x, y, size, colore, align, max) {
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.12, 1, 0, 0);
    c.font = "900 " + size + 'px "Arial Black",Arial,sans-serif';
    c.textAlign = align || "center";
    c.textBaseline = "middle";
    c.strokeStyle = "#100f1a";
    c.lineWidth = Math.max(5, size * 0.105);
    c.lineJoin = "round";
    c.strokeText(stringa, 0, 2, max || 1820);
    c.fillStyle = colore;
    c.fillText(stringa, 0, 0, max || 1820);
    c.restore();
  }
  function barra(c, x, y, w, h, t, col) {
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.2, 1, 0, 0);
    c.fillStyle = "#11111d";
    c.fillRect(-6, -6, w + 12, h + 12);
    c.fillStyle = "#502331";
    c.fillRect(0, 0, w, h);
    c.fillStyle = col;
    c.fillRect(w * (1 - t), 0, w * t, h);
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(w * (1 - t), 0, w * t, h * 0.24);
    c.fillStyle = "rgba(0,0,0,.22)";
    for (let i = 1; i < 10; i++) c.fillRect((w * i) / 10, 0, 3, h);
    c.restore();
  }
  function hud(c, s) {
    s.giocatori.forEach(function (g, i) {
      const colore = i ? "#ff7850" : "#59f2e7",
        d = N.dati[g.id];
      const lato = i ? "right" : "left",
        x = i ? 1723 : 197;
      c.save();
      if (i) {
        c.translate(1920, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = "#10101b";
      c.beginPath();
      c.arc(107, 108, 80, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 7;
      c.strokeStyle = colore;
      c.stroke();
      c.clip();
      c.drawImage(N.immagini[g.id].parti[1], 28, 30, 166, 156);
      c.restore();
      c.save();
      if (i) {
        c.translate(1920, 0);
        c.scale(-1, 1);
      }
      barra(c, 205, 88, 632, 41, g.vita / 1000, g.vita > 280 ? "#ffe56c" : "#ff5537");
      barra(c, 205, 991, 415, 21, g.super / 100, g.super === 100 ? "#fff589" : colore);
      for (let j = 0; j < 2; j++) {
        c.fillStyle = s.punti[i] > j ? "#ffd437" : "#343244";
        c.beginPath();
        c.arc(814 - j * 36, 161, 13, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 5;
        c.strokeStyle = "#120f1b";
        c.stroke();
      }
      c.restore();
      testo(c, d.nome.toUpperCase(), x, 52, 43, "#fff8df", lato, 627);
      testo(c, (i ? "P2   " : "P1   ") + g.nome.toUpperCase(), x, 161, 28, colore, lato, 516);
      testo(
        c,
        "SP " + Math.round((g.super * 7) / 100) + "/7",
        i ? 1864 : 56,
        1003,
        28,
        g.super === 100 ? "#ffed68" : colore,
        lato
      );
      if (g.combo > 1) testo(c, g.combo + " COLPI", i ? 1854 : 66, 242, 52, "#ffec99", lato);
      if (g.azione >= 2)
        testo(c, d.mosse[g.azione].nome.toUpperCase(), i ? 1864 : 56, 943, 35, "#fff5d0", lato, 670);
    });
    c.fillStyle = "#11101c";
    c.beginPath();
    c.moveTo(840, 0);
    c.lineTo(1080, 0);
    c.lineTo(1030, 165);
    c.lineTo(890, 165);
    c.fill();
    testo(c, s.modo === "allenamento" ? "∞" : String(Math.ceil(s.tempo / 60)), 960, 84, 95, "#fff8df");
    if (s.fase === "round") {
      const via = s.attesa <= 32;
      testo(
        c,
        via ? "COMBATTI!" : "ROUND " + (s.round.length + 1),
        960,
        478,
        162,
        via ? "#ffce37" : "#fff6dc"
      );
    }
    if (s.fase === "esito") {
      testo(
        c,
        s.round[s.round.length - 1].ko ? "K.O." : "TEMPO!",
        960,
        s.attesa > 110 ? 438 : 248,
        s.attesa > 110 ? 191 : 94,
        "#ffbe31"
      );
    }
    if (s.fase === "fine") {
      const v = s.risultato.vincitore,
        g = s.giocatori[v - 1];
      c.fillStyle = "#070718ac";
      c.fillRect(0, 0, 1920, 1080);
      testo(
        c,
        v ? N.dati[g.id].nome.toUpperCase() + " VINCE" : "PAREGGIO",
        960,
        408,
        119,
        "#ffcc42",
        "center",
        1630
      );
      testo(c, v ? N.dati[g.id].frasi[s.seme % 2] : "Nessun vincitore", 960, 538, 58, "#fff4d8");
      testo(c, s.punti.join("   –   "), 960, 640, 72, "#fff");
    }
  }
  function effetti(c, s) {
    s.proiettili.forEach(function (p) {
      if (p.pedal) return N.pedale(c, p, s);
      const origin = s.giocatori[p.da],
        tag = N.dati[p.originale || origin.id].key;
      if (tag === "laser" && !p.originale) {
        c.save();
        c.globalAlpha = Math.max(0.15, 1 - p.eta / 28);
        c.strokeStyle = "#ff174b";
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(origin.x + 100 * p.dir, N.terra - p.y);
        c.lineTo(p.x, N.terra - p.y);
        c.stroke();
        c.strokeStyle = "#fff8cf";
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }
      if (["cheese", "drop", "cotton", "steam", "mist"].includes(tag)) {
        c.save();
        for (let j = 1; j <= 6; j++) {
          let h = tag === "cheese" ? 0 : tag === "drop" ? 4 * j : -8 * j;
          c.globalAlpha = 0.43 - j * 0.061;
          c.fillStyle = tag === "cheese" ? "#ffc35a" : N.dati[p.originale || origin.id].col;
          c.beginPath();
          c.ellipse(
            p.x - j * 17 * p.dir,
            N.terra - p.y + h + Math.sin(p.eta * 0.19 + j) * 6,
            24 - j,
            tag === "cheese" ? 8 : 19 - j,
            0,
            0,
            7
          );
          c.fill();
        }
        c.restore();
      }
      const id = p.originale || s.giocatori[p.da].id,
        im = N.immagini[id].extra[p.k];
      c.save();
      c.translate(p.x, N.terra - p.y);
      c.scale(p.dir, 1);
      if (N.dati[id].num) N.sparo(c, N.dati[id], p.eta, p.j, p.k === 4);
      else if (p.k === 2) {
        c.rotate(Math.sin(p.x * 0.018) * 0.3);
        c.drawImage(im, -180, -95, 350, 196);
      } else if (id === "01-nane") c.drawImage(im, -362, -311, 594, 476);
      else c.drawImage(im, -507, -137, 678, 279);
      c.restore();
    });
    s.effetti.forEach(function (e) {
      const t = e.eta / e.vita;
      c.save();
      c.translate(e.x, N.terra - e.y);
      c.globalAlpha = 1 - t;
      for (let i = 0; i < 14; i++) {
        c.save();
        if (e.tipo === "polvere") {
          c.fillStyle = "rgba(255,216,150,.5)";
          c.beginPath();
          c.arc((i - 7) * (14 + t * 22), -t * (16 + (i % 4) * 18), 12 + 22 * t, 0, Math.PI * 2);
          c.fill();
        } else {
          c.rotate(i * 2.39);
          c.fillStyle = e.tipo === "blocco" ? "#65ecff" : i % 2 ? "#fffbd9" : "#ffac1f";
          const r = t * (85 + (i % 4) * 24);
          c.beginPath();
          c.moveTo(r, 0);
          c.lineTo(r + 26, -8);
          c.lineTo(r + 51 + (i % 3) * 31, 0);
          c.lineTo(r + 26, 7);
          c.fill();
        }
        c.restore();
      }
      c.restore();
    });
  }
  N.disegna = function (canvas, s) {
    const c = canvas.getContext("2d");
    const z = Math.min(canvas.width / 1920, canvas.height / 1080);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#000";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.translate((canvas.width - 1920 * z) / 2, (canvas.height - 1080 * z) / 2);
    c.scale(z, z);
    c.beginPath();
    c.rect(0, 0, 1920, 1080);
    c.clip();
    c.save();
    if (s.scossa) c.translate(Math.sin(s.tick * 2) * s.scossa, Math.cos(s.tick * 4) * s.scossa * 0.57);
    N.fondale(c, s, N.immagini);
    const cine = s.giocatori.find((g) => g.azione === 4 && g.t < 34);
    if (cine) {
      const col = N.dati[cine.id].col || "#ffbf39";
      c.save();
      c.globalAlpha = Math.min(1, (34 - cine.t) / 10);
      c.fillStyle = "#0d06227d";
      c.fillRect(0, 0, 1920, 1080);
      c.translate(cine.x, 675 - cine.y);
      for (let i = 0; i < 28; i++) {
        c.rotate(Math.PI / 14);
        const r = 245 + ((s.tick * 12 + 47 * i) % 260);
        c.fillStyle = col + "79";
        c.beginPath();
        c.moveTo(r, 0);
        c.lineTo(1850, -9);
        c.lineTo(1850, 12);
        c.fill();
      }
      c.restore();
    }
    const lancio = s.lancio;
    // finché lo tiene, la mano di chi afferra sta davanti all'avversario
    const fronte = lancio ? (lancio.t < 20 ? lancio.i : 1-lancio.i) : s.giocatori[1].tenta ? 1 : s.giocatori[0].tenta ? 0 : s.giocatori[0].azione >= 0 || s.giocatori[0].y ? 0 : 1;
    function mostra(n) {
      const g = s.giocatori[n];
      const rialzo = s.fase === "lotta" && g.rialzo;
      if (!lancio && !g.tenta && !rialzo) return N.figura(c,s,g,n);
      const preso = lancio && n !== lancio.i;
      const u = lancio ? Math.max(0,lancio.t-10)/24 : 0;
      const curva = v => v*v*(3-2*v);
      const piega = rialzo ? curva(Math.min(1,rialzo/17)) : 0;
      const rotazione = preso ? -lancio.verso * 1.5*Math.PI*curva(u) :
        rialzo ? -g.latoCaduta*Math.PI/2*piega :
        g.verso * (g.tenta ? 0.045*(6-g.tenta) : 0.16 - Math.sin(Math.PI*u)*0.46);
      const corpo = Object.assign({},g,{senzaOmbra:true});
      if (preso) corpo.verso=-lancio.verso;
      if (rialzo && rialzo>3) corpo.verso=g.latoCaduta;
      if (preso || rialzo) {
        corpo.piega=Math.round(preso ? 5*Math.sin(Math.PI*u) : 4*piega);
        corpo.colpito=0;
      }
      c.save();
      const centro = preso || rialzo ? 210 : 20;
      const y=N.terra-g.y-centro;
      const discesa = preso ? curva(Math.max(0,(u-0.8)*5)) : piega;
      c.translate(g.x,y+discesa*28);
      c.rotate(rotazione);
      if (rialzo && g.latoCaduta!==g.verso && rialzo<=6)
        c.scale(0.55+0.45*Math.abs(rialzo-3)/3,1);
      if (lancio && !preso && lancio.dir!==lancio.verso)
        c.scale(0.62+0.38*Math.min(1,Math.abs(lancio.t-22)/4),1);
      c.translate(-g.x,-y);
      N.figura(c,s,corpo,n);
      c.restore();
    }
    for (const g of s.giocatori) {
      if (!lancio && !g.tenta && !(g.rialzo && s.fase === "lotta")) continue;
      c.save();
      c.fillStyle="rgba(16,7,18,.33)";
      c.beginPath();
      c.ellipse(g.x,N.terra,160-g.y*0.16,22,0,0,Math.PI*2);
      c.fill();
      c.restore();
    }
    mostra(1-fronte);
    mostra(fronte);
    if (lancio) {
      const g=s.giocatori[1-lancio.i];
      c.save();
      c.textAlign="center";
      c.font="italic bold 34px sans-serif";
      c.lineWidth=7;
      c.strokeStyle="#170e23";
      c.fillStyle=lancio.t<=10?"#7af5ff":"#ffdc77";
      const titolo=lancio.t<=10?"LIBERATI!  P + K":lancio.dir===lancio.verso?"LANCIO!":"ROVESCIATA!";
      const x=Math.min(1670,Math.max(250,g.x));
      c.strokeText(titolo,x,194);
      c.fillText(titolo,x,194);
      c.restore();
    }
    N.intreccio(c, s);
    effetti(c, s);
    if (cine) {
      const d = N.dati[cine.id],
        col = d.col || "#ffbf39";
      c.save();
      c.globalAlpha = Math.min(1, (34 - cine.t) / 10);
      c.translate(960, 231);
      c.transform(1, 0, -0.25, 1, 0, 0);
      c.fillStyle = "#100d21ef";
      c.fillRect(-397, -41, 794, 82);
      c.fillStyle = col;
      c.fillRect(-397, 36, 794, 6);
      testo(c, d.mosse[4].nome.toUpperCase(), 0, -3, 46, "#fff1c6", "center", 745);
      c.restore();
    }
    c.restore();
    hud(c, s);
    c.restore();
  };
})(window.NFC);
