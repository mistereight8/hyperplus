/* Prima tappa. Un fondale pittorico di prova e una palestra metrica. */
(function (N) {
  "use strict";
  N.scene = {
    "02-notte": "Restera di notte",
    "03-tempesta": "Temporale",
    "01-restera": "Restera del Sile",
    "00-palestra": "Palestra"
  };
  N.terra = 913;
  N.fondale = function (c, s, immagini) {
    const scarto = (s.giocatori[0].x + s.giocatori[1].x - 1920) / 2;
    if (s.scena !== "00-palestra") {
      c.drawImage(immagini.fiume, -120 - scarto * 0.14, 0, 2160, 1080);
      if (s.scena === "02-notte" || s.scena === "03-tempesta") {
        const dark = s.scena === "03-tempesta";
        c.fillStyle = dark ? "#0c143ea8" : "#15104a99";
        c.fillRect(0, 0, 1920, 1080);
        if (dark) {
          c.beginPath();
          c.strokeStyle = "#afedff62";
          c.lineWidth = 2;
          for (let i = 0; i < 180; i++) {
            let x = (i * 397 + 2100 - ((s.tick * 7) % 2100)) % 2100,
              y = (i * 79 + s.tick * 23) % 1080;
            c.moveTo(x, y);
            c.lineTo(x - 8, y + 27);
          }
          c.stroke();
        } else
          for (let i = 1; i <= 50; i++) {
            c.fillStyle = "#ffe796bb";
            c.beginPath();
            c.arc(
              (i * 379 + 120 * Math.sin(i + s.tick * 0.013) + 1920) % 1920,
              580 + 220 * Math.cos(i * 32 + s.tick * 0.021),
              1 + (i % 4),
              0,
              7
            );
            c.fill();
          }
      }
      // Riflessi sulla corrente
      c.save();
      c.globalCompositeOperation = "screen";
      for (let i = 0; i < 48; i++) {
        const a = s.tick * 0.026 + i * 2.7;
        c.fillStyle = "rgba(255,215,124," + (0.25 + 0.21 * Math.sin(a)) + ")";
        c.fillRect(
          615 + ((i * 263) % 475) + Math.cos(a) * 13 - scarto * 0.14,
          595 + ((i * 79) % 181),
          13 + (i % 28),
          2
        );
      }
      c.restore();
    } else {
      const luce = c.createLinearGradient(0, 0, 0, 1080);
      luce.addColorStop(0, "#071021");
      luce.addColorStop(0.71, "#325364");
      luce.addColorStop(1, "#111a2b");
      c.fillStyle = luce;
      c.fillRect(0, 0, 1920, 1080);
      c.lineWidth = 2;
      c.strokeStyle = "#a5d6ef38";
      c.beginPath();
      for (let i = -18; i < 19; i++) {
        const x = 960 + i * 82 - scarto * 0.24;
        c.moveTo(x, 0);
        c.lineTo(x, 760);
        c.lineTo(960 + (x - 960) * 1.7, 1080);
      }
      for (let y = 24; y <= 760; y += 82) {
        c.moveTo(0, y);
        c.lineTo(1920, y);
      }
      [760, 789, 835, 913, 1040].forEach((y) => {
        c.moveTo(0, y);
        c.lineTo(1920, y);
      });
      c.stroke();
      c.fillStyle = "#fe7945";
      c.fillRect(955 - scarto * 0.24, 0, 8, 760);
    }
    const ombra = c.createLinearGradient(0, 0, 0, 1080);
    ombra.addColorStop(0, "rgba(5,8,21,.85)");
    ombra.addColorStop(0.32, "rgba(5,8,21,.04)");
    ombra.addColorStop(0.76, "rgba(5,8,21,.09)");
    ombra.addColorStop(1, "rgba(5,8,21,.8)");
    c.fillStyle = ombra;
    c.fillRect(0, 0, 1920, 1080);
  };
})((window.NFC = window.NFC || {}));
