(function (N) {
  const cache = Object.create(null);
  N.specchio = function (id, img) {
    if (!cache[id]) {
      const a = document.createElement("canvas");
      a.width = img.width;
      a.height = img.height;
      const c = a.getContext("2d");
      c.drawImage(img, 0, 0);
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = "rgba(15,202,255,.42)";
      c.fillRect(0, 0, a.width, a.height);
      cache[id] = a;
    }
    return cache[id];
  };
  N.personaggi = Object.keys(N.dati).map((id) => ({
    id,
    nome: N.dati[id].nome,
    segreto: !!N.dati[id].segreto
  }));
  N.nomiScene = N.scene;
  N.scene = Object.keys(N.nomiScene).map((id) => ({ id, nome: N.nomiScene[id] }));
  N.pronto = N.pronto.then(() => {
    N.caricato = true;
  });
})(window.NFC);
