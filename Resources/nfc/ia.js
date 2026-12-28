/* La CPU non legge gli input dell'altro giocatore. Memoria e seme fanno parte
   dello stato, così anche una replica senza grafica produce gli stessi comandi. */
(function (N) {
  "use strict";
  function estrai(s, limite) {
    s.seme = (Math.imul(s.seme, 1664525) + 1013904223) >>> 0;
    return s.seme % limite;
  }
  N.decidi = function (s, i) {
    const a = s.giocatori[i],
      b = s.giocatori[1 - i],
      l = s.difficolta;
    const ai = s.ia,
      avanti = a.verso > 0 ? 2 : 1;
    if (s.lancio) {
      if (s.lancio.i !== i && s.lancio.t === 10-l*2 &&
          estrai(s,100)<[0,8,24,44][l]) return 48;
      return 0;
    }
    if (
      l >= 2 &&
      ai.attesa > 0 &&
      a.azione < 0 &&
      !a.stordito &&
      !a.y &&
      s.proiettili.some((p) => p.da !== i && !p.hit && Math.abs(p.x - a.x) < 210) &&
      estrai(s, 100) < l * 12
    ) {
      ai.tieni = 128;
      ai.attesa = 7;
    }
    if (
      l === 3 &&
      ai.attesa > 0 &&
      a.azione < 0 &&
      !a.stordito &&
      !a.y &&
      b.azione >= 0 &&
      b.t >= 3 &&
      b.t <= 6 &&
      Math.abs(a.x - b.x) < 422 + (N.dio ? N.dio.scarto(s) : 0) &&
      estrai(s, 100) < 32
    ) {
      ai.tieni = b.pose === 1 || (N.colpoBasso && N.colpoBasso(b, b.azione)) ? 136 : 128;
      ai.attesa = 8;
    }
    if (ai.attesa > 0) {
      ai.attesa--;
      return ai.tieni;
    }
    const distanza = Math.abs(b.x - a.x) - (N.dio ? N.dio.scarto(s) : 0);      // contro chi e' grosso si misura dal suo fianco
    ai.attesa = [0, 22, 12, 6][l] + estrai(s, 6);
    ai.tieni = 0;
    const scelta = estrai(s, 100);
    if (distanza<=270 && !a.y && !b.y && !a.stordito && a.azione<0 &&
        !b.stordito && scelta < (b.difesa ? 18*l : 5*l))
      return 48 | (a.x<410?1:a.x>1510?2:avanti);
    const pericolo =
      (b.azione >= 0 && distanza < 560) ||
      s.proiettili.some(function (p) {
        return p.da !== i && Math.abs(p.x - a.x) < 450;
      });
    if (a.azione === 0 && a.preso && l > 1) return 32;
    const contra = N.contrattacca ? N.contrattacca(a) : 0, uno = contra === 64 ? 72 : 64, due = contra === 72 ? 64 : 72;      // chi ha la contromossa la tiene per quando arriva un colpo
    if (contra && pericolo && a.super === 100 && l > 1 && scelta < l * 20 && a.azione < 0 && !a.stordito) return contra;
    if (pericolo && scelta < l * 22) return (ai.tieni = (b.pose === 1 || (N.colpoBasso && N.colpoBasso(b, b.azione))) && l > 1 ? 136 : 128);
    if (scelta < 26 - l * 7) return 0;
    if (a.super === 100 && distanza < 405 && scelta > 23) return scelta > 64 ? 80 : scelta > 43 ? due : uno;
    if (l > 1 && b.difesa && distanza < 320 && scelta > 62) return 40;
    if (distanza > 365) {
      if (a.super === 100 && scelta > 76) return N.tempi[a.id][2].lancio ? uno : due;
      ai.tieni = avanti;
      return avanti | (scelta < 24 ? 4 : 0);
    }
    if (distanza > 285 && scelta < 55) return (ai.tieni = avanti);
    if (a.super === 100 && scelta > 78) return N.tempi[a.id][2].lancio ? due : uno;
    return scelta > 43 ? 32 : 16;
  };
})((window.NFC = window.NFC || {}));
