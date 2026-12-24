(function (N) {
  "use strict";
  const files = { sigla: "Treviso", menu: "AlBanco", lotta: "RissaSulSile" };
  let player = null,
    track = "",
    level = 0.5,
    muted = false;
  function gain() {
    if (player) player.volume = muted ? 0 : level * (track === "lotta" ? 0.58 : track === "menu" ? 0.8 : 1);
  }
  function play(key) {
    if (!files[key]) return;
    if (!player) player = new Audio();
    if (track !== key) {
      player.pause();
      track = key;
      player.src = "demo/suoni/" + files[key] + ".mp3";
      player.loop = key !== "sigla";
    }
    gain();
    if (player.paused) {
      let ready = player.play();
      if (ready) ready.catch(function () {});
    }
  }
  N.musica = {
    suona: play,
    pausa: () => {
      if (player) player.pause();
    },
    volume: (v) => {
      level = Math.min(1, Math.max(0, v));
      gain();
    },
    muta: (b) => {
      muted = !!b;
      gain();
    }
  };
})(window.NFC);
