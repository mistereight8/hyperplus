/* Premio del diploma: chi e' promosso alla Scuola di rissa sceglie una nutria da sbloccare, una volta sola. Il conto lo tiene Hyper+ (NFC.swift).
   HyperPremio.apri({ dove, ids, nome: function (id) {}, scelto: function (id) {}, fine: function () {} }) - .tasto("sx" | "dx" | "su" | "giu" | "ok" | "esc") - .aperta() */
(function () {
  "use strict";
  var CSS = ".hp { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: 28; display: flex; align-items: center; justify-content: center; background: rgba(8,5,20,.93); color: #fff4d8; font: 700 1em Arial, Helvetica, sans-serif; text-align: center; }" +
    ".hp h1 { margin: 0; font: italic 900 2.7em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .03em; color: #ffce42; } .hp p { margin: .25em 0 1em; color: #cfc6ea; font-size: 1.05em; }" +
    ".hp .hp-g { display: flex; flex-wrap: wrap; justify-content: center; margin: 0 auto; }" +
    ".hp .hp-c { width: 6em; margin: .32em; cursor: pointer; } .hp .hp-c div { height: 6em; border: .18em solid #4d4378; border-radius: .3em; background: #1f1840 center / cover; }" +
    ".hp .hp-c span { display: block; margin-top: .3em; height: 2.2em; font-size: .78em; line-height: 1.1em; color: #cfc6ea; }" +
    ".hp .hp-c.qui div { border-color: #ffce42; box-shadow: 0 0 0 .2em #ff7a30, 0 0 1.4em rgba(255,150,40,.7); } .hp .hp-c.qui span { color: #ffce42; }" +
    ".hp button { margin: .9em .4em 0; padding: .45em 1.2em .4em; cursor: pointer; color: #fff4d8; border: .12em solid #ffb545; border-radius: .2em; outline: none; background: linear-gradient(#3b2a63, #1a1233); font: 900 1.15em NFC, 'Arial Narrow', Impact, Arial, sans-serif; letter-spacing: .04em; text-transform: uppercase; -webkit-appearance: none; }" +
    ".hp-finale .hp-c { width: 12em; cursor: default; } .hp-finale .hp-c div { height: 14em; border-color: #ffce42; background-size: contain; background-position: center bottom; background-repeat: no-repeat; box-shadow: 0 0 2em rgba(255,170,50,.45); } .hp-finale .hp-c span { height: 1.4em; font-size: 1.1em; color: #ffce42; }" +
    ".hp button.si { color: #2a0f12; border-color: #fff1c4; background: linear-gradient(#fff0b8, #ff9a35); }";
  var el = null, o = null, unico = false, qui = 0, celle = [], COL = 9;
  function mostra() {
    celle.forEach(function (c, i) { c.className = "hp-c" + (i === qui ? " qui" : ""); });
    el.querySelector(".si").textContent = "Sblocca " + o.nome(o.ids[qui]);
  }
  function misura() { if (el) el.style.fontSize = Math.max(10, Math.min(24, el.offsetHeight * 0.0245, el.offsetWidth * 0.0142)) + "px"; }
  function chiudi(id) { var q = o; if (!el) return; el.parentNode.removeChild(el); el = o = null; celle = []; if (id) q.scelto(id); q.fine(); }
  function apri(op) {
    if (el || !op.ids.length) return false;
    if (!document.getElementById("hp-stile")) { var st = document.createElement("style"); st.id = "hp-stile"; st.textContent = CSS; document.head.appendChild(st); addEventListener("resize", misura); }
    o = op; qui = 0; unico = false;
    el = document.createElement("div"); el.className = "hp";
    el.innerHTML = '<div><h1>DIPLOMA PRESO: SCEGLI IL PREMIO</h1><p>Una nutria da sbloccare, quella che vuoi tu. Si sceglie una volta sola.</p><div class="hp-g" style="max-width:' + COL * 6.8 + 'em"></div><button type="button" class="si"></button><button type="button" class="poi">Più tardi</button></div>';
    var g = el.querySelector(".hp-g");
    celle = op.ids.map(function (id, i) {
      var c = document.createElement("div"), r = document.createElement("div"), n = document.createElement("span");
      r.style.backgroundImage = "url(personaggi/" + id + "/ritratto.png)"; n.textContent = op.nome(id); c.appendChild(r); c.appendChild(n);
      c.addEventListener("click", function () { if (unico) return; qui = i; mostra(); }); c.addEventListener("dblclick", function () { if (!unico) chiudi(id); });
      g.appendChild(c); return c;
    });
    el.addEventListener("click", function (e) { e.stopPropagation(); if (e.target.className === "si") chiudi(unico ? "" : o.ids[qui]); else if (e.target.className === "poi") chiudi(""); });
    (op.dove || document.body).appendChild(el); misura(); mostra();
    return true;
  }
  // premio finale: le quattro col doppio lucchetto si presentano tutte insieme
  function svela(op) {
    if (!apri(op)) return false;
    el.className = "hp hp-finale"; unico = true;
    el.querySelector("h1").textContent = "PREMIO FINALE!";
    el.querySelector("p").textContent = "Le hai sbloccate tutte. Restavano loro quattro: adesso sono tue.";
    el.querySelector(".poi").style.display = "none"; el.querySelector(".si").textContent = "Avanti";
    return true;
  }
  function tasto(k) {
    var n = o.ids.length;
    if (unico) return k === "ok" || k === "esc" ? chiudi("") : undefined;
    if (k === "ok") return chiudi(o.ids[qui]);
    if (k === "esc") return chiudi("");
    if (k === "sx") qui = (qui + n - 1) % n; else if (k === "dx") qui = (qui + 1) % n;
    else if (k === "su") { if (qui >= COL) qui -= COL; } else if (k === "giu") { if (qui + COL < n) qui += COL; } else return;
    mostra();
  }
  window.HyperPremio = { apri: apri, svela: svela, tasto: tasto, aperta: function () { return !!el; } };
})();
