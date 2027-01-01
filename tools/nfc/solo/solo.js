/* Nutria Fight Club da solo (senza Hyper+, e sul telefono dentro Hyper+ Connect): prepara la partita e tiene gli sblocchi. Stesse regole di NFCUnlocks in Sources/NFC.swift,
 * meno quello che si fa coi colleghi: Babbo Nutria (gettoni regalati) e la Gran Nutria (colleghi battuti) qui ci sono da subito. */
(function () {
  "use strict";
  var S = window.NFC_SOLO, PERS = S.pers, NOMI = {}, SEGRETI = {}, p, mostrato = "";
  function serie(a, b) { var l = []; for (var i = a; i <= b; i++) l.push("nfc" + i); return l; }
  function dentro(l, x) { return !!l && l.indexOf(x) >= 0; }
  PERS.forEach(function (x) { NOMI[x[0]] = x[1]; SEGRETI[x[0]] = !!x[2]; });
  var TUTTI = PERS.map(function (x) { return x[0]; }), LIBERI = TUTTI.filter(function (i) { return !SEGRETI[i]; });
  var COLLEGHI = serie(36, 49), DOPPI = serie(50, 53), DEI = serie(68, 71), NUOVI = serie(72, 260).filter(function (i) { return SEGRETI[i]; });
  var NASCOSTI = ["nfc67"].concat(DEI, NUOVI), CODICE = serie(54, 63).concat(NASCOSTI), CYBORG = ["nfc64", "nfc65"];
  try { p = JSON.parse(S.salvato[0]) || {}; } catch (e) { p = {}; }
  try { p = JSON.parse(sessionStorage.getItem("nfc-solo")) || p; } catch (e) { /* vale quello dell'app */ }      // pagina ricaricata cambiando modo: quello dell'app e' di quando si e' aperta
  if (!S.salva && p.dotrina === undefined && Object.keys(p).length) p.dotrina = 1;      // chi aveva gia' l'installabile di prima, che era per bambini, resta in Dotrina
  function salva() { try { sessionStorage.setItem("nfc-solo", JSON.stringify(p)); } catch (e) { /* vale quello dell'app */ } if (S.salva) return S.salva(JSON.stringify(p)); try { window.webkit.messageHandlers.solo.postMessage({ t: "salva", v: JSON.stringify(p) }); } catch (e) { /* prova nel browser */ } }

  function aperti() {
    var s = {}, piu = function (l) { (l || []).forEach(function (i) { if (NOMI[i]) s[i] = 1; }); }, via = function (l, tranne) { l.forEach(function (i) { if (!dentro(tranne, i)) delete s[i]; }); };
    if (p.tutti) { piu(TUTTI); via(NUOVI); piu(p.codici); return TUTTI.filter(function (i) { return s[i]; }); }
    piu(LIBERI); piu(["nfc34", "nfc35"]); piu(p.torneo); piu(p.codici); if (p.omaggio) piu([p.omaggio]);
    if (p.plotter) piu(["nfc31"]); if (p.magnificator) piu(["nfc64"]); if (p.amplificator) piu(["nfc65"]);
    if ((p.difficile || 0) >= 10) piu(["nfc32"]); if (p.perfette) piu(["nfc33"]);
    via(DOPPI, p.codici); via(CODICE, p.codici); piu(DEI.slice(0, Math.min(4, p.dio || 0)));
    if (TUTTI.every(function (i) { return s[i] || dentro(DOPPI, i) || dentro(CODICE, i) || dentro(CYBORG, i); })) piu(DOPPI);
    return TUTTI.filter(function (i) { return s[i]; });
  }
  function come(id) {
    if (dentro(COLLEGHI, id)) return "battilo in torneo";
    if (dentro(DOPPI, id)) return "sblocca tutte le altre nutrie";
    if (dentro(CODICE, id)) return "serve un codice";
    return { nfc31: "battilo nel livello bonus del plotter", nfc64: p.plotter ? "rifai la sfida di Plotterone: ghe xe na sorpresa" : "prima batti Plotterone, po' rifai la sfida", nfc65: "rifai la sfida di Plotterone con uno della band",
      nfc32: "vinci 10 partite contro il computer a livello difficile (" + Math.min(10, p.difficile || 0) + "/10)", nfc33: "vinci una partita senza subire danni (contro il computer almeno a livello normale)" }[id] || "segreto";
  }
  function indizi(a) { var o = {}; TUTTI.forEach(function (i) { if (!dentro(a, i) && !dentro(NASCOSTI, i)) o[i] = come(i); }); return o; }
  function premio() { return p.omaggio ? "" : p.diploma ? "attesa" : "si"; }
  function manda() { var a = aperti(); setTimeout(function () { NFCHost.recv({ t: "sbloccati", miei: a, come: indizi(a), premio: premio() }); }, 0); }

  // quello che in Hyper+ arriva al Mac: qui si ferma in pagina. Il gioco ci passa quando non trova il "postino" di Hyper+
  var gioco = "";
  window.NFC_TEST_SEND = function (o) {
    if (o.t === "chiudi") { if (S.chiudi) return S.chiudi(); try { window.webkit.messageHandlers.solo.postMessage({ t: "chiudi" }); } catch (e) { /* prova nel browser */ } }
    else if (o.t === "modo") gioco = o.m;
    else if (o.t === "inizio") { p.ultimo = o.p1; if (o.livello) p.livello = o.livello; salva(); }
    else if (o.t === "tasti") { p.tasti = o.v || ""; salva(); }
    else if (o.t === "diploma") { if (!p.diploma) { p.diploma = 1; salva(); } }
    else if (o.t === "omaggio") { if (premio() === "attesa" && NOMI[o.id] && !dentro(aperti(), o.id) && !dentro(DOPPI, o.id) && !dentro(CODICE, o.id) && !dentro(CYBORG, o.id)) { p.omaggio = o.id; salva(); } manda(); }
    else if (o.t === "codice") { if (o.v === "tutti") p.tutti = 1; else { p.codici = p.codici || []; [].concat(o.v || []).forEach(function (i) { if (NOMI[i] && !dentro(p.codici, i)) p.codici.push(i); }); } salva(); manda(); }
    else if (o.t === "dotrina") { p.dotrina = o.v ? 1 : 0; salva(); }
    else if (o.t === "elenco") manda();
    else if (o.t === "fine" && o.r && o.r.vincitore === 1) {
      var chi = o.chi || [], lui = chi[1], liv = +chi[chi.length - 1] || 2, danni = o.r.danni ? o.r.danni.p2 : -1;
      if (gioco === "plotter") p[lui === "nfc64" ? "magnificator" : lui === "nfc65" ? "amplificator" : "plotter"] = 1;
      else if (o.dio) p.dio = (p.dio || 0) + 1;
      else if (liv === 3) p.difficile = (p.difficile || 0) + 1;
      if (danni === 0 && liv >= 2) p.perfette = (p.perfette || 0) + 1;
      if (gioco === "torneo" && dentro(COLLEGHI, lui) && !dentro(p.torneo, lui)) p.torneo = (p.torneo || []).concat(lui);
      salva(); manda();
    }
  };

  var miei = aperti(), io = { personaggio: dentro(miei, p.ultimo) ? p.ultimo : "01-nane", nome: S.nome[0] }, caso = function (l) { return l[Math.floor(Math.random() * l.length)]; };
  var rivali = TUTTI.filter(function (i) { return !SEGRETI[i] || dentro(miei, i); }), cpu = { personaggio: caso(rivali.filter(function (i) { return i !== io.personaggio; })), nome: "CPU" };
  var tutti = { p1: miei, p2: rivali }, soli = { p1: miei };
  window.NFC_SCRIPTS = S.script;
  window.NFC_MATCH = { seme: 1 + Math.floor(Math.random() * 2e9), me: 1, online: false, cpu: 2, difficolta: Math.min(3, Math.max(1, p.livello || 2)), modo: "partita", p1: io, p2: cpu, scelta: tutti,
    tasti: p.tasti || "", come: indizi(miei), colleghi: COLLEGHI, premio: premio(), dotrina: !!p.dotrina,
    menu: { cpu: { modo: "partita", p1: io, p2: cpu, scelta: tutti },
      torneo: { modo: "partita", p1: io, p2: cpu, scelta: soli, torneo: true, avversari: LIBERI },
      plotter: { modo: "bonus-plotter", p1: io, p2: { personaggio: "nfc31", nome: "CPU" }, scelta: soli },
      scuola: { modo: "partita", p1: io, p2: { personaggio: io.personaggio === "nfc12" ? "nfc3" : "nfc12", nome: "Manichino" }, scuola: true, dopo: tutti, scena: "00-palestra" } } };

  // Mac con due soli nuclei: niente effetti sulla scheda video e niente luci fin dal primo incontro. Se non basta il gioco toglie altro da solo (hyper-host.html)
  try { if (S.lento) { var v = (localStorage.getItem("nfc-dettaglio") || "").split(","); if (!(v[1] && Date.now() - v[1] < 6048e5 && +v[0] < 1)) localStorage.setItem("nfc-dettaglio", "1," + Date.now()); } } catch (e) { /* si regola da solo */ }
  if (S.lento) {
    try { window.devicePixelRatio = (window.devicePixelRatio || 1) * 0.8; } catch (e) { /* resta piena */ }      // tela un po' piu' piccola, ingrandita dallo schermo
    var tetto = setInterval(function () {                    // il gioco, se togliere effetti non basta, prova a rimetterli: qui no, su queste macchine sono sempre di troppo
      var R = window.NFC && window.NFC.regia; if (!R) return; clearInterval(tetto);
      var d = Math.min(1, R.dettaglio); Object.defineProperty(R, "dettaglio", { get: function () { return d; }, set: function (v) { d = Math.min(1, v); } });
    }, 50);
  }

  // per la compilazione su GitHub: va avanti da solo fino a un incontro vero
  if (S.prova) {
    var err = [], quadri = 0, visti = 0; addEventListener("error", function (e) { err.push(e.message ? e.message + " " + String(e.filename).split("/").pop() + ":" + e.lineno : "file " + (e.target && e.target.src)); }, true);
    (function conta() { quadri++; requestAnimationFrame(conta); })();
    S.passo = function () {
      if (err.length) return "ERRORE " + err.slice(0, 3).join(" | ");
      if (!window.NFCHost || !window.NFC || !NFC.personaggi) return "carico";
      var i = NFCHost.info();
      if (i.incontro && ++visti > 8) return "OK " + NFC.personaggi.length + " personaggi, fotogrammi " + quadri + ", avanzati " + i.f + ", " + JSON.stringify(i.chi);
      if (!i.incontro) ["keydown", "keyup"].forEach(function (t) { dispatchEvent(new KeyboardEvent(t, { code: "Enter", cancelable: true })); });
      return (i.incontro ? "incontro " : i.menu ? "menu " : i.sigla ? "sigla " : "scelta ") + i.f + " quadri " + quadri;
    };
  }
})();
