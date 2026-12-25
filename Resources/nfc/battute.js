/* Nutria Fight Club - battute prima del round, in dialetto di Treviso (file di Hyper+, non del gioco).
 *   NFC.battute.per(id1, id2, seme) -> [{ chi, testo }, { chi, testo }]   sfida e risposta, sempre uguali con lo stesso seme
 *   NFC.battute.pubblico(evento, seme) -> grido breve ("colpo", "super", "ko", "parata", "noia", "inizio")
 *   NFC.battute.disegna(ctx, voci, t, NFC.battute.posizioni(stato))        ctx in 1920x1080, t in passi, durata .durata
 * {o|a}: finale maschile o femminile di chi ascolta. "*" davanti: si dice solo a un maschio.
 * Dei colleghi non si suppone niente: a loro toccano solo le frasi che vanno bene per tutti.
 */
(function (N) {
  "use strict";
  var DONNE = { nfc19: 1, nfc20: 1, nfc21: 1, nfc22: 1, nfc23: 1, nfc24: 1, nfc28: 1 };
  var SFIDE = {
    "01-nane": ["Aqua turbia, vadagno de pescaori!", "Te ga magnà pesse bauco!"],
    "02-bepi": ["Varda che fasso na cassea de ossi!", "Testa da batipai!"],
    nfc3: ["Te ga na testa da conso!", "Te si macà in testa!"],
    nfc4: ["Omo vivo pagarà, omo morto ga pagà!", "I schei no ga gambe, ma i core!"],
    nfc5: ["A lingua no ga osso, ma a rompe i ossi!", "*Te si un can da pajaro!"],
    nfc6: ["Tasi, che anca mi son imbriago!", "A l'ostaria no vago, ma co ghe so ghe stago!"],
    nfc7: ["Varda che verzo a cassea dee s-ciafe!", "Te ciapi un pugnasso sui denti!"],
    nfc8: ["Te do un peadon che te cresi de diese schei!", "Core come un fuin, che xe mejo!"],
    nfc9: ["Vin rosso tegnuo al fresco fa cantar anca in tedesco!", "Quando l'è finio el vin, va ben anca l'aqua!"],
    nfc10: ["Ogni giorno nasse un cuco, beato chi se o cuca!", "Te poi pianzar anca in greco!"],
    nfc11: ["Te verzo come na canocia!", "Te gai batezà co l'aqua dei folpi?"],
    nfc12: ["A fame xe el mejo aperitivo che ghe sia!", "Te mastego!"],
    nfc13: ["Te ga na man de carte da pianzar!", "Te poi pianzar anca in greco!"],
    nfc14: ["Muso da caendario scaduo!", "Te si fora s-ciapo!"],
    nfc15: ["Quando el gran se incurva, el contadin se indrissa!", "Te ga da magnarghene de poenta!"],
    nfc16: ["Mi a to età desfavo na montagna!", "Desso te deventi tera da bocai!"],
    nfc17: ["Go pelà l'oco sensa farlo pianzar!", "Te go in còtega!"],
    nfc18: ["Testa bassa e para vanti!", "Ghe n'è pì dì che uganeghe!"],
    nfc19: ["Te do na smemena che el muro te ne dà n'altra!", "Te do na s-ciafa che te giri in torno!"],
    nfc20: ["Varda che te cambio i conotati!", "Bruti in fasse, bei in strasse!"],
    nfc21: ["No sta correr, che te vien fame!", "Cambiate e mudande, che te finissi in ospedal!"],
    nfc22: ["Co capita un bon bocon, mona chi no ghe ne profita!", "Co se xe in baeo, bisogna baear!"],
    nfc23: ["Te mando in leto coi calcagni par da drio!", "Cossa vuto, el sangue a fete?"],
    nfc24: ["I schei fa baear i sorzi!", "Te resti in braghe de tea!"],
    nfc25: ["Te speto fora!", "Te verzo a testa e te meto i sarvei in scarsea!"],
    nfc26: ["Chi va de note ga dee bote!", "Te fasso baear sensa musica!"],
    nfc27: ["Movite, che el sol magna e ore!", "*Bocia, gambe in spaea e caminar!"],
    nfc28: ["Te si fora squara!", "Te ga sbaià tuto nea vita!"],
    nfc29: ["Va a messa, che a ciesa no te casca in testa!", "Va farte benedir!"],
    nfc30: ["A robar poco se va in gaera, a robar tanto se fa cariera!", "I curiosi se paga al sabo!"],
    nfc31: ["Te ga ciapà un sacheto ne l'elica!", "Te fasso in quatro, scaea uno a uno!"],
    nfc32: ["Va nuar co a toea!", "A nasser sfortunai, piove sul cueo anca a star sentai!"],
    nfc33: ["Morir xe l'ultima capea che se fa!", "Desso te tiri i sgarleti!"],
    nfc34: ["Te si fortunà come un can che pissa in ciesa!", "Gnaca el can no mena a coa de bando!"],
    nfc35: ["Desso te va co a mona sui copi!", "Te resti in braghe de tea!"],
    nfc36: ["Go do bone massee!", "*Te si nato sol bombaso!"],
    nfc37: ["Desso te indrizo i ossi!", "Moighea, che go da laorar!"],
    nfc38: ["Moighea de scassarme el casso!", "Ma te ga e scarpie nel serveo?"],
    nfc39: ["Te si restà come capeo falà!", "Varda che no te vedo gnaca!"],
    nfc40: ["Desso te pianto come un picheto!", "Te si drit{o|a} come el ganso del becher!"],
    nfc41: ["Te ga un grado più de l'aqua!", "Te si moj{o|a} come un arnato!"],
    nfc42: ["Va via, che go pena lavà par tera!", "Te ga scoverto l'aqua calda!"],
    nfc43: ["Strasse, ossi, fero vecio da vendar!", "Te tajo al vivo!"],
    nfc44: ["Desso taca a giostra!", "Te ligo come un saeado!"],
    nfc45: ["Te schisso in meta co tuta a baea!", "Testa bassa e para vanti!"],
    nfc46: ["Te si restà come capeo falà!", "Sbassa a cresta, che mi also el voeume!"],
    nfc47: ["E scuseme se xe poco!", "Sera a porta, che vien corente!"],
    nfc48: ["Te grato come un pecorin!", "Te si ont{o bisonto|a bisonta}!"]
  };
  var RISPOSTE = ["Parla co pissa e gaine!", "Xe un boto, vado casa!", "Grasso chel dindio!", "No sta scaldar el pissin!", "Te me fa vegner el late ai zenoci!",
    "Vate far vedar!", "Va farte cavar!", "Fate un bronbo!", "Testa da bigoi!", "Te si na lagna!", "Te stagno mi el sangue da naso!",
    "Xe mejo che te scampi co tute e gambe che te ga!", "E ore xe ani par chi speta: movite!", "Te ga finio? Desso parlo mi!", "Tasi, folpo!", "Fa manco ciacoe e vien qua!"];
  var GRIDA = {
    colpo: ["Ciapa!", "Daghe!", "Che bota!", "Daghe de ponta!", "Che s-ciafa!"],
    "super": ["Òstrega!", "Ocio aea vita!", "Scampa, scampa!", "Varda che roba!"],
    ko: ["Xe 'ndà co a mona sui copi!", "Ga tirà i sgarleti!", "Bona note!"],
    parata: ["No passa gnente!", "Gnente da far!", "Serà!"],
    noia: ["Movite!", "E ore xe ani par chi speta!", "Xe un boto, vado casa!", "Ndemo, dai!"],
    inizio: ["Ndemo!", "Daghe!", "Ocio ai corni!", "Desso se baea!"]
  };
  // sorteggio a numeri interi: due Mac con lo stesso seme dicono la stessa cosa
  function caso(testo) {
    var h = 2166136261;
    for (var i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }
  function adatte(l, id) {                              // solo le frasi giuste per chi ascolta
    var n = +id.replace("nfc", "") || 0, tutti = n >= 36, donna = DONNE[id];
    return l.filter(function (f) { return !((tutti || donna) && f[0] === "*") && !(tutti && f.indexOf("{") >= 0) && !((tutti || donna) && /folpo/.test(f)); })
      .map(function (f) { return f.replace("*", "").replace(/\{(.*)\|(.*)\}/, donna ? "$2" : "$1"); });
  }
  function per(id1, id2, seme) {
    var k = [id1, id2, seme >>> 0].join(), primo = caso(k + "chi") % 2, a = primo ? id2 : id1, b = primo ? id1 : id2;
    var s = adatte(SFIDE[a] || RISPOSTE, b), r = adatte(RISPOSTE, a), t = s[caso(k + "sfida") % s.length];
    r = r.filter(function (f) { return f !== t; });
    return [{ chi: primo, testo: t }, { chi: 1 - primo, testo: r[caso(k + "risposta") % r.length] }];
  }
  function pubblico(evento, seme) { var l = GRIDA[evento] || GRIDA.inizio; return l[caso(evento + (seme >>> 0)) % l.length]; }

  // ------------------------------------------------------------------ fumetti
  var DURATA = 200, SECONDA = 84, COL = ["#4fe6dc", "#ff7850"], FONT = "italic 900 52px NFC,'Arial Black',Impact,Arial,sans-serif";
  function posizioni(s) {                               // la bocca dei due, in coordinate dello schermo
    var v = N.regia && N.regia.vista ? N.regia.vista() : { z: 1, x: 960, y: 540 };
    return s.giocatori.map(function (g) {
      var h = (N.dati[g.id].h || 100) / 100;
      return { x: 960 + (g.x + g.verso * 112 - v.x) * v.z, y: 540 + (913 - g.y - 388 * h - v.y) * v.z };
    });
  }
  function righe(c, t, max) {                           // a capo in righe pari: mai una parola sola in fondo
    var tutto = c.measureText(t).width, r = [""];
    if (tutto > max) max = Math.min(max, tutto / Math.ceil(tutto / max) * 1.12);
    t.split(" ").forEach(function (p) { var u = r[r.length - 1]; if (u && c.measureText(u + " " + p).width > max) r.push(p); else r[r.length - 1] = u ? u + " " + p : p; });
    return r;
  }
  function disegna(c, voci, t, pos) {
    if (t < 0 || t > DURATA) return;
    var y0 = 210;
    voci.forEach(function (v, i) {
      c.save(); c.font = FONT; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      var r = righe(c, v.testo, 540), w = 72 + Math.max.apply(null, r.map(function (x) { return c.measureText(x).width; })), h = 46 + r.length * 54, y = y0 + h / 2;
      y0 += h + 34;
      var e = t - i * SECONDA, p = pos[v.chi], lato = v.chi ? 1 : -1, x = Math.max(w / 2 + 30, Math.min(1890 - w / 2, 960 + lato * 50));
      if (e >= 0) {
        var u = Math.min(1, e / 13), k = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2), via = Math.max(0, (t - DURATA + 10) / 10);
        c.globalAlpha = Math.min(1, u * 3) * (1 - via);
        c.translate(p.x, p.y); c.scale(k, k); c.translate(-p.x, -p.y);            // il fumetto esce dalla bocca
        c.translate(x, y); c.rotate(lato * -0.018 + Math.sin(t * 0.05 + i) * 0.004); c.translate(-x, -y);
        var L = x - w / 2, R = x + w / 2, S = y - h / 2, G = y + h / 2, a = 34, b = v.chi ? R : L, cy = Math.min(G - a - 24, Math.max(S + a + 20, p.y - 40));
        var forma = function (dx, dy) {
          c.beginPath(); c.moveTo(L + a + dx, S + dy);
          c.arcTo(R + dx, S + dy, R + dx, G + dy, a);
          if (v.chi) { c.lineTo(b + dx, cy - 20 + dy); c.quadraticCurveTo(b + 36 + dx, cy - 8 + dy, p.x + dx, p.y + dy); c.quadraticCurveTo(b + 20 + dx, cy + 26 + dy, b + dx, cy + 24 + dy); }
          c.arcTo(R + dx, G + dy, L + dx, G + dy, a); c.arcTo(L + dx, G + dy, L + dx, S + dy, a);
          if (!v.chi) { c.lineTo(b + dx, cy + 24 + dy); c.quadraticCurveTo(b - 20 + dx, cy + 26 + dy, p.x + dx, p.y + dy); c.quadraticCurveTo(b - 36 + dx, cy - 8 + dy, b + dx, cy - 20 + dy); }
          c.arcTo(L + dx, S + dy, R + dx, S + dy, a); c.closePath();
        };
        forma(12, 14); c.fillStyle = COL[v.chi]; c.fill(); c.lineWidth = 9; c.strokeStyle = "#120a18"; c.stroke();
        forma(0, 0); c.fillStyle = "#fffaf0"; c.fill(); c.stroke();
        c.fillStyle = "#1c1230";
        r.forEach(function (x1, j) { c.fillText(x1, x, y + (j - (r.length - 1) / 2) * 54 + 2, 560); });
      }
      c.restore();
    });
  }
  N.battute = { per: per, pubblico: pubblico, disegna: disegna, posizioni: posizioni, durata: DURATA, sfide: SFIDE, risposte: RISPOSTE, grida: GRIDA };
})((window.NFC = window.NFC || {}));
