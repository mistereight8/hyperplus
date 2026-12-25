/* Ultimo passaggio sul fotogramma, fatto dalla scheda video (WebGL): bagliori, onde d'urto che piegano l'immagine, luce
   dei colpi, sfocatura delle super e colore da pellicola. Non tocca la partita: legge solo il disegno gia' pronto.
   Se la scheda video non c'e' o il browser non lo permette, si resta sul disegno normale. */
(function (N) {
  "use strict";
  const S = (N.schermo = { attivo: false, motivo: "" });
  let gl = null, tela = null, P = {}, tex = null, A = null, B = null, spento = false, W = 0, H = 0;
  const VS = "attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  const testa = "precision highp float;varying vec2 u;";
  const chiaro = testa + `uniform sampler2D t;uniform vec2 p;
    void main(){vec3 c=vec3(0.);
      for(int i=0;i<4;i++){vec2 d=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*p*2.;vec3 q=texture2D(t,u+d).rgb;
        float l=max(q.r,max(q.g,q.b));c+=q*smoothstep(.72,1.,l)*(.35+.65*smoothstep(.1,.7,l-min(q.r,min(q.g,q.b))));}
      gl_FragColor=vec4(c*.25,1.);}`;
  const sfoca = testa + `uniform sampler2D t;uniform vec2 p;
    void main(){vec2 v=vec2(u.x,1.-u.y);vec3 c=texture2D(t,v).rgb*.1964;
      c+=(texture2D(t,v+p*1.41).rgb+texture2D(t,v-p*1.41).rgb)*.2969;
      c+=(texture2D(t,v+p*3.29).rgb+texture2D(t,v-p*3.29).rgb)*.0945;
      c+=(texture2D(t,v+p*5.18).rgb+texture2D(t,v-p*5.18).rgb)*.0104;
      gl_FragColor=vec4(c,1.);}`;
  const finale = testa + `uniform sampler2D t,b;uniform vec3 q;uniform vec2 r;uniform vec4 o[4];uniform vec4 k[4];uniform vec4 f;
    vec3 lum(vec3 c){return vec3(dot(c,vec3(.299,.587,.114)));}
    void main(){
      vec2 g=(u*r-q.xy)/q.z;                                     // punto sul palco 1920x1080
      float m=smoothstep(150.,240.,g.y)*(1.-smoothstep(955.,1010.,g.y));  // barre e scritte restano ferme
      vec2 s=vec2(0.);float ab=0.;vec3 l=vec3(0.);
      for(int i=0;i<4;i++){
        if(o[i].w<=0.)continue;
        vec2 d=g-o[i].xy;float D=length(d)+.001,e=o[i].z,R=30.+e*(15.+16.*o[i].w),L=38.+60.*o[i].w,
          a=(D-R)/L,v=exp(-a*a)*exp(-e*.11)*o[i].w,B=150.+260.*o[i].w;
        s-=d/D*v*46.;ab+=v;
        l+=k[i].rgb*exp(-D*D/(2.*B*B))*exp(-e*.24)*o[i].w;
      }
      vec2 h=u+s*m*q.z/r;float ca=(ab*5.+f.w)*m*q.z;vec2 cd=normalize(g-vec2(960.,560.)+.01)*ca/r;
      vec3 c=vec3(texture2D(t,h+cd).r,texture2D(t,h).g,texture2D(t,h-cd).b);
      if(f.z>0.){vec2 w=(g-f.xy);float D=length(w);float z=f.z*m*smoothstep(330.,1000.,D);vec3 a=c;
        for(int i=1;i<9;i++)a+=texture2D(t,h-w*q.z/r*z*.012*float(i)).rgb;c=mix(c,a/9.,min(1.,z*3.));}
      vec2 w0=(g-vec2(960.,560.))/vec2(1200.,1200.);           // vignetta
      c*=1.-.5*smoothstep(.4,1.,length(w0))-.16*(1.-smoothstep(0.,240.,g.y))*step(0.,m);
      vec3 bl=texture2D(b,vec2(h.x,1.-h.y)).rgb;
      c+=bl*(.42+.3*f.z);
      c+=c*l*.75+l*.07;
      c=mix(lum(c),c,1.10);                                       // colore: ombre viola, luci calde, contrasto morbido
      float y=lum(c).r;c+=mix(vec3(.012,.0,.03),vec3(.022,.010,-.014),smoothstep(0.,.8,y));
      c=clamp(c,0.,1.6);c=c/(1.+max(vec3(0.),c-.82)*.55);
      c=mix(c,c*c*(3.-2.*c),.20*step(c,vec3(1.)));
      gl_FragColor=vec4(c,1.);}`;

  function programma(fs, nomi) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader: " + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("programma: " + gl.getProgramInfoLog(p));
    const o = { prog: p };
    nomi.forEach((n) => (o[n] = gl.getUniformLocation(p, n)));
    return o;
  }
  function trama(w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    if (!w) return t;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  function prepara(cv) {
    tela = document.createElement("canvas");
    tela.id = "schermo";
    tela.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none";
    const o = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: !!S.prova };
    gl = tela.getContext("webgl", o) || tela.getContext("experimental-webgl", o);
    if (!gl) throw new Error("WebGL non disponibile");
    tela.addEventListener("webglcontextlost", () => { if (tela) spegni("scheda video persa"); });
    P = { chiaro: programma(chiaro, ["t", "p"]), sfoca: programma(sfoca, ["t", "p"]), finale: programma(finale, ["t", "b", "q", "r", "o", "k", "f"]) };
    const v = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, v);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex = trama();
    A = trama(480, 270);
    B = trama(480, 270);
    cv.parentNode.insertBefore(tela, cv.nextSibling);
  }
  function spegni(perche) {
    spento = true;
    S.attivo = false;
    S.motivo = perche;
    if (!tela) return;
    // si libera la memoria della scheda video: serve proprio ai Mac piu' lenti
    const x = gl && gl.getExtension && !gl.isContextLost() && gl.getExtension("WEBGL_lose_context");
    if (tela.parentNode) tela.parentNode.removeChild(tela);
    tela.width = tela.height = 1;
    gl = tela = null;
    if (x) x.loseContext();
  }
  function passo(p, t, dove) {
    gl.useProgram(p.prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dove ? dove.f : null);
    gl.viewport(0, 0, dove ? dove.w : tela.width, dove ? dove.h : tela.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(p.t, 0);
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255);
  const o4 = new Float32Array(16), k4 = new Float32Array(16);

  // Dopo ogni disegno della partita. Se la partita non e' stata disegnata (scelta, sigla) il passaggio si toglie.
  S.passa = function (cv) {
    const s = N.regia && N.regia.scena;
    if (N.regia) N.regia.scena = null;
    if (spento) return;
    if (!s || N.regia.dettaglio < 3) {
      if (N.regia && N.regia.dettaglio < 3) return gl ? spegni("dettaglio ridotto") : undefined;
      if (S.attivo) { tela.style.display = "none"; S.attivo = false; }
      return;
    }
    try {
      if (!gl) prepara(cv);
      W = cv.width; H = cv.height;
      if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);      // se le immagini sono "estranee" qui si esce
      passo(P.chiaro, tex, A); gl.uniform2f(P.chiaro.p, 1 / 480, 1 / 270); gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (let i = 0; i < 2; i++) {
        const g = 1 + i * 1.7;
        passo(P.sfoca, A.t, B); gl.uniform2f(P.sfoca.p, g / 480, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        passo(P.sfoca, B.t, A); gl.uniform2f(P.sfoca.p, 0, g / 270); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const F = P.finale;
      passo(F, tex, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, A.t);
      gl.uniform1i(F.b, 1);
      gl.uniform3f(F.q, s.ox, s.oy, s.z);
      gl.uniform2f(F.r, W, H);
      o4.fill(0);
      s.onde.slice(-4).forEach((q, i) => { o4.set([q.x, q.y, q.eta, q.forza], i * 4); k4.set(rgb(q.col), i * 4); });
      gl.uniform4fv(F.o, o4);
      gl.uniform4fv(F.k, k4);
      gl.uniform4f(F.f, s.sx, s.sy, s.sup, s.scossa);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!S.attivo) { tela.style.display = "block"; S.attivo = true; }
    } catch (e) {
      spegni(String((e && e.message) || e));
    }
  };
})(window.NFC);
