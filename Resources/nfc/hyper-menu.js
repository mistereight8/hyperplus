/* Menu del gioco, sopra alla copertina: arriva dopo la sigla (hyper-host.html) e ci si torna a fine partita.
   La copertina e' l'ultimo fotogramma della sigla: dal video al menu non c'e' stacco, si sposta il titolo ed entrano i tasti.
   HyperMenu.crea({ dove, copertina, voci: [[id, titolo, sotto]], scegli: function (id) {} }) */
(function () {
  "use strict";
  var CSS = "" +
    ".hm { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: 20; overflow: hidden; background: #0a0714; display: none; }" +
    ".hm .dietro { position: absolute; left: -5%; top: -5%; width: 110%; height: 110%; background-position: center; background-size: cover; -webkit-filter: blur(16px) brightness(.45); filter: blur(16px) brightness(.45); }" +
    ".hm .cop { position: absolute; background-size: 100% 100%; -webkit-mask-image: linear-gradient(transparent 5%, #000 16%, #000 87%, transparent 95%); mask-image: linear-gradient(transparent 5%, #000 16%, #000 87%, transparent 95%); }" +
    ".hm.moto .cop { transition: left .45s ease-out, top .45s ease-out, width .45s ease-out, height .45s ease-out; }" +
    ".hm .giu { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 1.3em 1em; text-align: center; }" +
    ".hm .fila { display: flex; max-width: 58em; margin: 0 auto; }" +
    ".hm button { position: relative; flex: 1 1 0; min-width: 0; margin: 0 .3em; padding: .42em .25em .36em; cursor: pointer; color: #fff4d8; border: .12em solid #ffb545; border-radius: .18em; outline: none;" +
    " background: linear-gradient(#3b2a63, #1a1233); box-shadow: 0 .24em 0 #0a0616, 0 .5em 1.1em rgba(0,0,0,.45); font: 900 1em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .035em; text-transform: uppercase;" +
    " transform: skewX(-9deg); transition: transform .16s ease-out, opacity .3s; -webkit-appearance: none; }" +
    ".hm button b { display: block; font-weight: 900; transform: skewX(3deg); line-height: 1.15; white-space: nowrap; }" +
    ".hm button small { display: block; transform: skewX(9deg); font: 600 .62em Arial, Helvetica, sans-serif; letter-spacing: 0; text-transform: none; color: #b9aee0; white-space: nowrap; margin-top: .1em; }" +
    ".hm button.qui { color: #2a0f12; border-color: #fff1c4; background: linear-gradient(#fff0b8, #ffc24a 48%, #ff9a35 52%, #ff7a30); box-shadow: 0 .24em 0 #8c2414, 0 .5em 1.1em rgba(0,0,0,.45); transform: skewX(-9deg) translateY(-.12em); }" +
    ".hm button.qui small { color: #6a2413; }" +
    ".hm button:active { transform: skewX(-9deg) translateY(.18em); box-shadow: 0 .06em 0 #0a0616; }" +
    ".hm.entra button { opacity: 0; transform: skewX(-9deg) translateY(2.6em); }" +
    ".hm .fila.strette b { font-size: .84em; line-height: 1.37; } .hm .fila.fitte { flex-wrap: wrap; justify-content: center; } .hm .fila.fitte button { flex: 0 0 calc(25% - .95em); margin: .28em .45em; padding: .26em .25em .22em; } .hm .tasti { position: absolute; right: .9em; top: .8em; z-index: 2; flex: none; margin: 0; padding: .38em .8em .3em; font-size: .8em; border-color: rgba(255,181,69,.6); } .hm .cod { right: 5.7em; } .hm .cod.solo { right: .9em; } .hm .modo { right: 11.4em; } .hm .modo.stretto { right: 6.6em; } .hm .modo.dotrina { color: #0d3b2b; border-color: #e8ffd8; background: linear-gradient(#d8ffc9, #55c98a); } .hm .modo.ostaria { border-color: #ff6b57; background: linear-gradient(#8a1f2e, #4a0e1c); }" +
    ".hm .invito { margin: 0; padding: .75em 0 .4em; color: #fff4d8; font: 900 1.25em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .09em; text-transform: uppercase; text-shadow: 0 .1em 0 #0a0616, 0 0 .6em #0a0616; }" +
    ".hm .invito.batte { -webkit-animation: hmbatte 1.1s infinite alternate; animation: hmbatte 1.1s infinite alternate; }" +
    "@-webkit-keyframes hmbatte { from { opacity: 1; } to { opacity: .35; } } @keyframes hmbatte { from { opacity: 1; } to { opacity: .35; } }";
  function crea(o) {
    if (!document.getElementById("hm-stile")) { var st = document.createElement("style"); st.id = "hm-stile"; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.createElement("div"), voci = o.voci || [], qui = 0, tasti = [], aperto = false;
    el.className = "hm";
    el.innerHTML = '<div class="dietro"></div><div class="cop"></div><div class="giu">' + (voci.length ? '<div class="fila' + (voci.length > 6 ? ' fitte' : voci.length > 4 ? ' strette' : '') + '"></div>' : '<p class="invito"></p>') + "</div>";
    var cop = el.querySelector(".cop"), giu = el.querySelector(".giu"), fila = el.querySelector(".fila"), invito = el.querySelector(".invito");
    cop.style.backgroundImage = el.querySelector(".dietro").style.backgroundImage = "url(" + (o.copertina || "demo/copertina.jpg") + ")";
    voci.forEach(function (v, i) {
      var b = document.createElement("button"), t = document.createElement("b"), s = document.createElement("small");
      t.textContent = v[1]; s.textContent = v[2]; b.appendChild(t); b.appendChild(s); b.type = "button"; b.setAttribute("data-modo", v[0]);
      b.addEventListener("click", function () { if (aperto) { punta(i); prendi(); } });
      b.addEventListener("mouseenter", function () { punta(i); });
      fila.appendChild(b); tasti.push(b);
    });
    if (o.tasti) {                                          // in alto a destra: schermata dei comandi
      var bt = document.createElement("button"), bb = document.createElement("b"); bb.textContent = "Tasti"; bt.appendChild(bb); bt.type = "button"; bt.className = "tasti";
      bt.addEventListener("click", function () { bt.blur(); if (aperto) o.tasti(); }); el.appendChild(bt);
    }
    if (o.codice) {
      var bc = document.createElement("button"), cb = document.createElement("b"); cb.textContent = "Codice"; bc.appendChild(cb); bc.type = "button"; bc.className = "tasti cod" + (o.tasti ? "" : " solo");
      bc.addEventListener("click", function () { bc.blur(); if (aperto) o.codice(); }); el.appendChild(bc);
    }
    if (o.modo) {                                           // Ostaria o Dotrina: il tasto dice dove si e' adesso
      var bo = document.createElement("button"), ob = document.createElement("b"); ob.textContent = o.modo.nome; bo.appendChild(ob); bo.type = "button"; bo.className = "tasti modo " + (o.tasti ? "" : "stretto ") + o.modo.nome.toLowerCase();
      bo.setAttribute("aria-label", "Modo " + o.modo.nome + ": cambia"); bo.addEventListener("click", function () { bo.blur(); if (aperto) o.modo.cambia(); }); el.appendChild(bo);
    }
    function punta(i) { qui = (i + tasti.length) % tasti.length; tasti.forEach(function (b, j) { b.className = j === qui ? "qui" : ""; }); }
    function prendi() { if (aperto && voci[qui]) { aperto = false; o.scegli(voci[qui][0]); } }
    // le scritte stanno sempre dentro al loro pulsante, su qualunque schermo: se una non ci sta si stringono tutte insieme
    function stringi() {
      ["b", "small"].forEach(function (che) {
        var l = [].slice.call(giu.querySelectorAll("button " + che)), f = 1;
        l.forEach(function (e) { e.style.fontSize = ""; });
        l.forEach(function (e) { if (e.scrollWidth > 0) f = Math.min(f, e.clientWidth * 0.95 / e.scrollWidth); });
        if (f < 1) l.map(function (e) { return parseFloat(getComputedStyle(e).fontSize); }).forEach(function (p, i) { l[i].style.fontSize = p * f + "px"; });
      });
    }
    // nutrie, titolo e nome dello studio (1230 x 510 punti dell'immagine da 1280) stanno nello spazio sopra ai tasti
    function sistema(comeVideo) {
      var L = el.offsetWidth, A = el.offsetHeight, k, alto;
      if (!L || !A) return;
      el.style.fontSize = Math.max(14, Math.min(34, A * 0.0436, L * 0.0229)) + "px"; stringi();
      if (comeVideo) { k = Math.min(L / 1280, A / 720); metti(1280 * k, 720 * k, (L - 1280 * k) / 2, (A - 720 * k) / 2); return; }
      alto = A - giu.offsetHeight - Math.max(14, A * 0.04);
      k = Math.min(L / 1230, (alto + 2) / 510);
      metti(1280 * k, 720 * k, (L - 1280 * k) / 2, (alto - 505 * k) / 2 - 126 * k);
    }
    function metti(w, h, x, y) { cop.style.width = w + "px"; cop.style.height = h + "px"; cop.style.left = x + "px"; cop.style.top = y + "px"; }
    function risistema() { if (el.style.display === "block") sistema(); }
    addEventListener("resize", risistema);
    (o.dove || document.body).appendChild(el);
    if (tasti.length) punta(0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(risistema);      // col carattere del gioco le misure cambiano
    return {
      el: el,
      sistema: risistema,
      mostra: function (dalVideo) {
        el.style.display = "block"; aperto = true;
        if (!dalVideo) { el.className = "hm"; sistema(); return; }
        el.className = "hm entra"; sistema(true); void el.offsetWidth;
        el.className = "hm entra moto"; sistema();
        tasti.forEach(function (b, i) { b.style.transitionDelay = 0.12 + i * 0.07 + "s"; });
        setTimeout(function () { el.className = "hm moto"; }, 30);
        setTimeout(function () { el.className = "hm"; tasti.forEach(function (b) { b.style.transitionDelay = ""; }); }, 900);
      },
      nascondi: function () { aperto = false; el.style.display = "none"; },
      invito: function (t, batte) { if (invito) { invito.textContent = t; invito.className = "invito" + (batte ? " batte" : ""); } },
      tasto: function (k) {
        if (!aperto || !tasti.length) return;
        if (k === "ArrowLeft" || k === "KeyA") punta(qui - 1);
        else if (k === "ArrowRight" || k === "KeyD") punta(qui + 1);
        else if (k === "Enter" || k === "NumpadEnter" || k === "Space" || k === "KeyJ") { prendi(); return "preso"; }
        else return;
        return "mosso";
      }
    };
  }
  window.HyperMenu = { crea: crea, VOCI: [["cpu", "Contro la CPU", "scegli chi e dove"], ["torneo", "Torneo", "sette avversari"], ["plotter", "Plotterone", "livello bonus"], ["scuola", "Scuola di rissa", "si impara giocando"]] };
})();
