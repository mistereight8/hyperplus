// Motore del gioco in Node, senza grafica: basta per provare la logica
import fs from 'fs'; import vm from 'vm';
export const D = '/home/claude/hyperplus/Resources/nfc/';
export function gioco(extra = []) {
  const niente = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : niente(), apply: () => niente(), set: () => true });
  const w = { console, Math, JSON, Object, Array, Promise, setTimeout: () => 0, performance: { now: () => 0 }, Image: function () { this.addEventListener = () => {}; }, document: { createElement: () => ({ getContext: () => niente(), style: {} }) }, addEventListener() {}, Audio: function () {} };
  w.window = w; vm.createContext(w);
  const lista = ['dati', 'curve', 'ia', 'motore', 'personaggi', 'scene', 'interfaccia', 'cast', 'sblocchi', 'luoghi', 'duello', 'stili', 'costume', 'treviso', 'fondali', 'taratura'];
  for (const f of [...lista.map(x => x + '.js'), ...extra]) vm.runInContext(fs.readFileSync(D + f, 'utf8'), w, { filename: f });
  return w;
}
