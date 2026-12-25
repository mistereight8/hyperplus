(function (N) {
  // Il costume segue le stesse articolazioni delle gambe.
  function vesti(sprite, menu) {
    const a = document.createElement("canvas");
    const den = Math.max(1, sprite.width / 256);
    a.width = 256 * den;
    a.height = 320 * den;
    a.lw = 256;
    a.lh = 320;
    const c = a.getContext("2d");
    c.scale(den, den);
    c.drawImage(sprite, 0, 0, 256, 320);
    const gambe = menu
      ? [
          [
            "M90 187 Q73 195 61 218 L36 247 19 286 36 291 Q42 275 58 266 L92 229 Q97 214 90 187Z",
            85,
            195,
            26,
            288
          ],
          ["M174 193 Q213 221 231 274 L214 279 Q195 257 173 250 Q177 216 174 193Z", 180, 206, 222, 277]
        ]
      : [
          [
            "M71 196 Q52 205 52 222 L55 239 Q34 244 11 277 L21 286 Q49 275 78 258 Q91 249 86 228 Q87 208 71 196Z",
            66,
            209,
            15,
            282
          ],
          [
            "M147 195 Q182 211 190 232 L206 279 190 282 166 258 163 245 154 241 Q155 212 147 195Z",
            156,
            206,
            198,
            280
          ]
        ];
    c.globalCompositeOperation = "source-atop";
    for (const [path, x, y, u, v] of gambe) {
      c.save();
      let p = new Path2D(path);
      c.clip(p);
      let f = c.createLinearGradient(x - 18, y, x + 19, y + ((x - u) * 37) / (v - y));
      ["#100d17", "#242033", "#40394d", "#191422", "#0e0b15"].forEach((col, i) =>
        f.addColorStop(i / 4, col)
      );
      c.fillStyle = f;
      c.fillRect(0, 0, 256, 320);
      c.strokeStyle = "#a86c37";
      c.lineWidth = 2;
      c.stroke(p);
      c.translate(u, v);
      c.rotate(Math.atan2(v - y, u - x) - Math.PI / 2);
      for (let z of [-3, -6]) {
        c.fillStyle = "#dca54d";
        c.fillRect(-18, z, 36, 1);
      }
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.ellipse(0, -14, 1.45, 3.8, 0, 0, 7);
        c.fill();
        c.translate(0, -10);
        c.rotate((2 * Math.PI) / 5);
        c.translate(0, 10);
      }
      c.restore();
    }
    return a;
  }
  const base = N.ritratto,
    im = new Image();
  let src;
  const pronto = new Promise((ok, no) => {
    im.onload = () => {
      try {
        src = vesti(im, true).toDataURL();
      } catch (e) {
        src = base(46);
      }
      ok();
    };
    im.onerror = no;
    im.src = base(46);
  });
  N.ritratto = (i) => (i === 46 && src ? src : base(i));
  N.pronto = Promise.all([N.pronto, pronto]).then(() => {
    let d = N.immagini.nfc47;
    d.posa = vesti(d.posa, false);
  });
})(NFC);
