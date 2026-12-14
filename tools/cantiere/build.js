// Ricostruisce Resources/cantiere.html: il gioco (tools/cantiere/game.js) viene convertito in ES5
// con Babel, così gira anche nel WebKit di macOS 10.14 Mojave. Uso: node tools/cantiere/build.js
const fs = require('fs'), path = require('path'), babel = require('@babel/core');
const root = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
const out = babel.transformSync(src, {
  babelrc: false, configFile: false, sourceType: 'script', comments: false, compact: false,
  presets: [['@babel/preset-env', { targets: { safari: '10' }, forceAllTransforms: true, modules: false }]]
}).code;
const file = path.join(root, 'Resources/cantiere.html');
const html = fs.readFileSync(file, 'utf8');
const a = '<!-- GIOCO:INIZIO (generato da tools/cantiere/build.js, non modificare qui) -->', b = '<!-- GIOCO:FINE -->';
const i = html.indexOf(a), j = html.indexOf(b);
if (i < 0 || j < 0) throw new Error('marcatori GIOCO mancanti in cantiere.html');
fs.writeFileSync(file, html.slice(0, i + a.length) + '\n<script>\n' + out + '\n</script>\n' + html.slice(j));
console.log('cantiere.html aggiornato:', out.length, 'caratteri di gioco ES5');
