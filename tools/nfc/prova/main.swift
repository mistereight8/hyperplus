// Prova di Nutria Fight Club su un Mac vero, senza il resto di Hyper+: due finestre WebKit con i file locali, collegate
// dal collegamento Bonjour/UDP dell'app (NFCLink), giocano da sole una partita intera. Alla fine i due lati devono avere
// lo stesso risultato. Controlla anche la sigla, il riquadro della sfida e lo scherzo per chi rifiuta.
//
//   swiftc -O -swift-version 5 Sources/NFCLink.swift tools/nfc/prova/main.swift -o /tmp/prova-nfc && /tmp/prova-nfc Resources/nfc
import Cocoa
import WebKit

setbuf(stdout, nil)
let dir = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "Resources/nfc", isDirectory: true).standardizedFileURL
let nato = Date()
func di(_ s: String) { print(String(format: "[%5.1f] ", Date().timeIntervalSince(nato)) + s) }
func json(_ o: Any) -> String { return (try? JSONSerialization.data(withJSONObject: o, options: [.sortedKeys])).flatMap { String(data: $0, encoding: .utf8) } ?? "{}" }
func fra(_ s: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + s, execute: f) }
var errori: [String] = []

final class Pagina: NSObject, WKScriptMessageHandler {
    let web: WKWebView, win: NSWindow, nome: String
    var ricevi: ([String: Any]) -> Void = { _ in }
    init(_ nome: String, _ file: String, _ frame: NSRect, _ script: String) {
        self.nome = nome
        let conf = WKWebViewConfiguration()
        conf.mediaTypesRequiringUserActionForPlayback = []
        if conf.preferences.responds(to: NSSelectorFromString("_setAllowFileAccessFromFileURLs:")) { conf.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs") }   // come NFCGame.localImages
        let sorveglia = "window.__q=0;(function g(){window.__q++;requestAnimationFrame(g)})();window.onerror=function(m,u,l){webkit.messageHandlers.nfc.postMessage({t:'errore',m:m+' '+String(u).split('/').pop()+':'+l})};"
        conf.userContentController.addUserScript(WKUserScript(source: sorveglia + script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: NSRect(origin: .zero, size: frame.size), configuration: conf)
        win = NSWindow(contentRect: frame, styleMask: [.titled], backing: .buffered, defer: false)
        super.init()
        for n in ["nfc", "nfcInvito"] { conf.userContentController.add(self, name: n) }
        win.isReleasedWhenClosed = false
        win.contentView = web
        win.orderFrontRegardless()
        web.loadFileURL(dir.appendingPathComponent(file), allowingReadAccessTo: dir)
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let o = m.body as? [String: Any] else { return }
        if o["t"] as? String == "errore" { errori.append(nome + " " + (o["m"] as? String ?? "")); di("ERRORE " + errori.last!) }
        ricevi(o)
    }
    func js(_ s: String, _ f: @escaping (Any?) -> Void = { _ in }) { web.evaluateJavaScript(s) { r, _ in f(r) } }
    func chiudi() { web.loadHTMLString("", baseURL: nil); win.close() }      // come fa l'app: la pagina si svuota e libera la memoria
    func foto(_ n: String) {
        let c = WKSnapshotConfiguration(); c.snapshotWidth = 480
        web.takeSnapshot(with: c) { img, e in
            guard let t = img?.tiffRepresentation, let b = NSBitmapImageRep(data: t), let d = b.representation(using: .jpeg, properties: [.compressionFactor: 0.45]) else {
                di("foto " + n + " non riuscita: " + String(describing: e)); return }
            var s = Substring(d.base64EncodedString())
            while !s.isEmpty { print("IMG:" + n + ":" + s.prefix(4000)); s = s.dropFirst(4000) }
        }
    }
}

// ---- 1. solo il collegamento: 300 messaggi avanti e indietro
var collegato = false
func provaCollegamento(_ poi: @escaping () -> Void) {
    let a = NFCLink(), b = NFCLink(), id = "prova" + String(UInt32.random(in: 0...UInt32.max), radix: 16)
    var tornati = 0, tempi: [Double] = [], finito = false
    b.onMessage = { o in b.send(["eco": o["n"] ?? 0, "t": o["t"] ?? 0]) }
    a.onMessage = { o in if let t = o["t"] as? Double { tornati += 1; tempi.append((Date().timeIntervalSince1970 - t) * 1000) } }
    a.onFail = { di("collegamento, lato 1: " + $0) }; b.onFail = { di("collegamento, lato 2: " + $0) }
    b.listen(id); a.connect(id)
    var n = 0
    let t = Timer.scheduledTimer(withTimeInterval: 0.02, repeats: true) { t in
        n += 1; a.send(["n": n, "t": Date().timeIntervalSince1970])
        if (tornati >= 300 || n > 1000) && !finito {
            finito = true; t.invalidate(); collegato = tornati >= 100; tempi.sort()
            di("collegamento Bonjour/UDP: \(collegato ? "OK" : "NON RIUSCITO"), \(tornati) risposte su \(n)" + (tempi.isEmpty ? "" : String(format: ", andata e ritorno %.1f ms", tempi[tempi.count / 2])))
            a.close(); b.close(); poi()
        }
    }
    RunLoop.main.add(t, forMode: .common)
}

// ---- 2. partita intera
let bot = """
(function () { var m = window.NFC_MATCH, sd = 1000 + m.me * 77, c = 0, n = 0, q = 0;
function r() { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return sd >>> 0; }
window.__bot = function () { q++; var i = NFCHost.info(); if (!i.incontro) { var s = i.stato && i.stato.c; if (!s || s.fase || q % 24 > 5) return 0; var g = Math.floor(q / 24); return m.me === 1 ? (g < 5 ? 2 : g === 5 ? 8 : g === 9 ? 16 : 0) : (g === 1 ? 8 : g === 2 ? 1 : g === 8 ? 16 : 0); }
  if (n-- > 0) return c; n = 4 + r() % 12; var k = r() % 100; return c = k < 34 ? (m.me === 1 ? 2 : 1) : k < 55 ? 16 : k < 72 ? 32 : k < 82 ? 64 : k < 88 ? 80 : k < 95 ? 128 : 4; };
var t = setInterval(function () { if (window.NFCHost) { clearInterval(t); NFCHost.leggi(window.__bot); } }, 20); })();
"""
var pagine: [Pagina] = [], fine: [Int: String] = [:]
func partita(_ poi: @escaping () -> Void) {
    let script = ((try? String(contentsOf: dir.appendingPathComponent("hyper-scripts.txt"), encoding: .utf8)) ?? "").split(separator: "\n").map(String.init).filter { !$0.hasPrefix("#") }
    let nomi = ((try? FileManager.default.contentsOfDirectory(atPath: dir.appendingPathComponent("personaggi").path)) ?? []).filter { !$0.hasPrefix(".") }.sorted()
    di("personaggi \(nomi.count), script \(script.count)")
    let id = "partita" + String(UInt32.random(in: 0...UInt32.max), radix: 16), links = [NFCLink(), NFCLink()]
    var visto: Set<String> = [], chiuso = false
    for me in [1, 2] {
        let m: [String: Any] = ["seme": 20261225, "me": me, "online": true, "ritardo": 2, "modo": "partita", "scelta": ["p1": nomi, "p2": nomi],
                                "p1": ["personaggio": "nfc46", "nome": "Giulio"], "p2": ["personaggio": "nfc44", "nome": "Flavia"]]
        let p = Pagina("P\(me)", "hyper-host.html", NSRect(x: me == 1 ? 20 : 680, y: 200, width: 640, height: 360),
                       "window.NFC_MATCH=\(json(m));window.NFC_SCRIPTS=\(json(script));" + bot)
        pagine.append(p)
        p.ricevi = { o in
            switch o["t"] as? String {
            case "rete":
                guard let d = o["d"] as? [String: Any] else { return }
                if collegato { links[me - 1].send(d) } else { pagine[2 - me].js("window.NFCHost&&NFCHost.recv(\(json(d)))") }
            case "fine": fine[me] = json([o["r"] ?? 0, o["f"] ?? 0, o["chi"] ?? 0]); di("P\(me) fine " + fine[me]!)
            case "errore": break
            default: di("P\(me) " + json(o))
            }
        }
        links[me - 1].onMessage = { d in p.js("window.NFCHost&&NFCHost.recv(\(json(d)))") }
        links[me - 1].onFail = { di("P\(me) collegamento: " + $0) }
    }
    if collegato { links[1].listen(id); links[0].connect(id) }
    var q0: [Int] = [0, 0], t0 = Date()
    let t = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { t in
        if fine.count == 2 || Date().timeIntervalSince(nato) > 420 {
            if chiuso { return }; chiuso = true; t.invalidate()
            pagine[0].js("window.__q") { q in di(String(format: "fotogrammi al secondo nell'incontro: %.0f", Double((q as? Int ?? 0) - q0[0]) / max(1, Date().timeIntervalSince(t0)))) }
            fra(1.5) { links.forEach { $0.close() }; pagine.forEach { $0.chiudi() }; poi() }
            return
        }
        pagine[0].js("(function(){var i=window.NFCHost&&NFCHost.info(),v=document.getElementById('sigla');return i?{f:i.f,intro:i.intro,sigla:i.sigla,inc:i.incontro,fase:i.stato&&i.stato.c?i.stato.c.fase:-1,video:v.currentTime,vw:v.videoWidth,ria:i.riallineamenti,tela:i.tela.join('x'),q:window.__q}:null})()") { r in
            guard let i = r as? [String: Any] else { return }
            func una(_ k: String, _ f: () -> Void) { if visto.insert(k).inserted { f() } }
            let f = i["f"] as? Int ?? 0
            if i["sigla"] as? Bool == true, (i["video"] as? Double ?? 0) > 2 {
                una("sigla") { di("sigla: video \(i["vw"] ?? 0) punti, a \(i["video"] ?? 0) s"); pagine[0].foto("sigla")
                    fra(0.6) { pagine[0].js("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))") } }
            } else if i["intro"] as? Bool != true { una("intro") { fra(5) { pagine[0].foto("apertura") } } }
            if i["intro"] as? Bool == true, i["fase"] as? Int == 0, f > 40 { una("scelta") { di("scelta dei personaggi, tela \(i["tela"] ?? "")"); pagine[0].foto("scelta") } }
            if i["inc"] as? Bool == true { una("incontro") { q0[0] = i["q"] as? Int ?? 0; t0 = Date()
                for s in [4.0, 7, 11, 16] { fra(s) { pagine[0].foto("incontro\(Int(s))")
                    pagine[0].js("[NFC.schermo.attivo,NFC.schermo.motivo,NFC.regia.dettaglio].join(' / ')") { r in di("a \(Int(s)) s, scheda video / motivo / dettaglio: \(r ?? "?")") } } } } }
        }
    }
    RunLoop.main.add(t, forMode: .common)
}

// ---- 2b. quanto costa ogni parte del disegno su questo Mac (millisecondi, mediana)
let profilo = """
(function () { var N = window.NFC, cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; document.body.appendChild(cv); var c = cv.getContext('2d');
var g = N.crea({ seme: 3, modo: 'partita', scena: 'c30', p1: { personaggio: 'nfc46', nome: 'A' }, p2: { personaggio: 'nfc16', nome: 'B' } }), s = g.stato(); s.fase = 'lotta'; s.tempo = 4000; s.giocatori[0].x = 760; s.giocatori[1].x = 1100; g.carica(s);
var S = g.stato(), out = [], prima = N.regia.dettaglio; [2, 1, 0].forEach(function (d) { N.regia.dettaglio = d; var l = {}, u = 0, i; N.regia.misura = null; for (i = 0; i < 30; i++) { S.tick++; N.disegna(cv, S); } c.getImageData(0, 0, 1, 1);
var t0 = performance.now(); for (i = 0; i < 20; i++) { S.tick++; N.disegna(cv, S); c.getImageData(0, 0, 1, 1); } var tutto = (performance.now() - t0) / 20;
N.regia.misura = function (n, k) { k.getImageData(0, 0, 1, 1); c.getImageData(0, 0, 1, 1); var a = performance.now(); (l[n] = l[n] || []).push(a - u); u = a; }; for (i = 0; i < 16; i++) { S.tick++; N.disegna(cv, S); }
out.push('dettaglio ' + d + ': ' + tutto.toFixed(1) + ' = ' + Object.keys(l).map(function (n) { l[n].sort(function (a, b) { return a - b; }); return n + ' ' + l[n][l[n].length >> 1].toFixed(1); }).join(', ')); }); N.regia.misura = null; var P = CanvasRenderingContext2D.prototype, O = {}; ['drawImage', 'transform', 'scale', 'rotate', 'fill', 'stroke', 'save', 'restore'].forEach(function (k) { O[k] = P[k]; });
function fig(nome, id, cambia) { if (cambia) cambia(); var q = Object.assign({}, S.giocatori[0], { id: id }), b = 99, z, i; for (z = 0; z < 3; z++) { for (i = 0; i < 2; i++) N.figura(c, S, q, 0); c.getImageData(0, 0, 1, 1); var a = performance.now(); for (i = 0; i < 20; i++) N.figura(c, S, q, 0); c.getImageData(0, 0, 1, 1); b = Math.min(b, (performance.now() - a) / 20); } Object.keys(O).forEach(function (k) { P[k] = O[k]; }); N.senzaFette = false; N.fetteImmagini = false; out.push(nome + ' ' + b.toFixed(2)); }
function solo(n) { return function () { var k = 0; P.drawImage = function () { if (k++ % 30 < n) O.drawImage.apply(this, arguments); }; }; }
fig('nane', '01-nane'); fig('nfc46', 'nfc46'); fig('nfc16', 'nfc16'); fig('senza fette', 'nfc46', function () { N.senzaFette = true; }); fig('fette immagini', 'nfc46', function () { N.fetteImmagini = true; });
fig('niente immagini', 'nfc46', function () { P.drawImage = function () {}; }); fig('niente fill', 'nfc46', function () { P.fill = function () {}; }); fig('niente fill e stroke', 'nfc46', function () { P.fill = P.stroke = function () {}; });
fig('senza obliquo', 'nfc46', function () { P.transform = function (a, b, x, y, e, f) { O.transform.call(this, a, b, -b, a, e, f); }; }); fig('solo spostamenti', 'nfc46', function () { P.transform = function (a, b, x, y, e, f) { this.translate(e, f); }; P.rotate = function () {}; });
fig('scala uguale', 'nfc46', function () { P.scale = function (x, y) { O.scale.call(this, x < 0 ? -Math.abs(y) : Math.abs(y), y); }; }); fig('senza specchio', 'nfc46', function () { P.scale = function (x, y) { O.scale.call(this, Math.abs(x), Math.abs(y)); }; });
fig('prime 10', 'nfc46', solo(10)); fig('prime 20', 'nfc46', solo(20));
var im = N.immagini.nfc46.posa, cc = im.getContext ? im : (function () { var q = document.createElement('canvas'); q.width = im.width; q.height = im.height; q.getContext('2d').drawImage(im, 0, 0); return q; })(), ii = window.__posa || cc, fc = [], fi = window.__fette || [], j;
for (j = 0; j < 24; j++) { var q = document.createElement('canvas'); q.width = 128; q.height = 13; q.getContext('2d').drawImage(cc, 0, j * 13, 128, 13, 0, 0, 128, 13); fc.push(q); }
function prova(nome, f) { var k, best = 99, z; for (z = 0; z < 3; z++) { c.getImageData(0, 0, 1, 1); var a = performance.now(); for (k = 0; k < 600; k++) { c.save(); c.translate(500 + k % 7, 300 + (k % 24) * 20); c.rotate(0.01 * (k % 9)); f(k % 24); c.restore(); } c.getImageData(0, 0, 1, 1); best = Math.min(best, (performance.now() - a) / 20); } out.push('30x ' + nome + ' ' + best.toFixed(2)); }
prova('canvas porzione', function (k) { c.drawImage(cc, 0, k * 13, 128, 13, 0, 0, 200, 20); }); prova('immagine porzione', function (k) { c.drawImage(ii, 0, k * 13, 128, 13, 0, 0, 200, 20); }); prova('canvas fetta', function (k) { c.drawImage(fc[k], 0, 0, 200, 20); }); prova('immagine fetta', function (k) { c.drawImage(fi[k] || fc[k], 0, 0, 200, 20); }); prova('canvas intero', function () { c.drawImage(cc, 0, 0, 200, 250); }); prova('immagine intera', function () { c.drawImage(ii, 0, 0, 200, 250); });
c.imageSmoothingEnabled = false; prova('canvas porzione senza sfumo', function (k) { c.drawImage(cc, 0, k * 13, 128, 13, 0, 0, 200, 20); }); c.imageSmoothingEnabled = true; out.push('tipi ' + (ii === cc ? 'NO immagine' : 'ok') + ' ' + fi.length);
N.regia.dettaglio = prima; document.body.removeChild(cv); return out.join(' | '); })()
"""
// quanto pesano le parti dello sfondo a dettaglio 2: fotogramma intero, mediana, togliendone una alla volta (il primo giro carica le immagini)
let sfondiJS = """
(function (misura) { var N = window.NFC, cv = window.__cvm; if (!cv) { cv = window.__cvm = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%'; document.body.appendChild(cv); } var c = cv.getContext('2d'), out = [], prima = N.regia.dettaglio, V = ['', 'mezzi', 'cielo', 'fronde', 'bagnato', 'pubblico', 'vita']; N.regia.dettaglio = 2;
['c1', 'c22', '01-restera', 'c3', 'c30', 'tv5'].forEach(function (sc) { var g = N.crea({ seme: 3, modo: 'partita', scena: sc, p1: { personaggio: 'nfc46', nome: 'A' }, p2: { personaggio: 'nfc16', nome: 'B' } }), s = g.stato(), r = {}, k, i, j; s.fase = 'lotta'; g.carica(s); s = g.stato(); s.fase = 'lotta';
function giro(n, m) { for (var q = 0; q < n; q++) { s.tick++; var t = performance.now(); N.disegna(cv, s); c.getImageData(0, 0, 1, 1); if (m) m.push(performance.now() - t); } }
giro(6); if (misura) { for (k = 0; k < 3; k++) V.forEach(function (v) { var f = N[v]; if (v) { N[v] = function () {}; if (v === 'pubblico') N[v].voci = f.voci; } giro(2); giro(7, r[v] = r[v] || []); if (v) N[v] = f; });
out.push(sc + ' ' + V.map(function (v) { r[v].sort(function (a, b) { return a - b; }); return (v ? '-' + v + ' ' : '') + r[v][r[v].length >> 1].toFixed(1); }).join(', ')); } });
N.regia.dettaglio = prima; cv.style.display = 'none'; return out.join(' | '); })
"""
func misura(_ poi: @escaping () -> Void) {
    let script = ((try? String(contentsOf: dir.appendingPathComponent("hyper-scripts.txt"), encoding: .utf8)) ?? "").split(separator: "\n").map(String.init).filter { !$0.hasPrefix("#") }
    let m: [String: Any] = ["seme": 1, "me": 1, "online": false, "sigla": false, "modo": "partita", "muto": true, "p1": ["personaggio": "nfc46", "nome": "A"], "p2": ["personaggio": "nfc16", "nome": "B"]]
    let p = Pagina("profilo", "hyper-host.html", NSRect(x: 20, y: 200, width: 640, height: 360), "window.NFC_MATCH=\(json(m));window.NFC_SCRIPTS=\(json(script));")
    pagine.append(p)
    var via = false
    let parti = { () -> Void in
    if via { return }; via = true
    fra(2) { p.js("(function(){var N=window.NFC;['nfc46','nfc16','01-nane'].forEach(function(id){N.prepara(N.crea({seme:3,modo:'partita',scena:'c30',p1:{personaggio:id,nome:'A'},p2:{personaggio:'nfc16',nome:'B'}}).stato())});var im=N.immagini.nfc46.posa,q=document.createElement('canvas');q.width=im.width;q.height=im.height;q.getContext('2d').drawImage(im,0,0);var v=new Image();v.onload=function(){window.__posa=v};v.src=q.toDataURL();window.__fette=[];for(var j=0;j<24;j++){(function(j){var r=document.createElement('canvas');r.width=128;r.height=13;r.getContext('2d').drawImage(q,0,j*13,128,13,0,0,128,13);var w=new Image();w.onload=function(){window.__fette[j]=w};w.src=r.toDataURL()})(j)}})()") }
    fra(4) { p.js(sfondiJS + "(false)") }
    fra(8) { p.js(profilo) { r in di("profilo: \(r ?? "non riuscito")")
        p.js(sfondiJS + "(true)") { m in di("sfondi, ms a fotogramma: \(m ?? "non riuscito")"); p.chiudi(); poi() } } }
    }
    p.ricevi = { o in if o["t"] as? String == "caricato" { parti() } }
    fra(60) { parti() }
}

// ---- 3. le altre due pagine
func resto(_ poi: @escaping () -> Void) {
    let a = Pagina("invito", "hyper-invito.html", NSRect(x: 20, y: 200, width: 520, height: 324), "window.INVITO={modo:'invito',da:'Flavia',palio:1,secondi:40};")
    let b = Pagina("rifiuto", "hyper-rifiuto.html", NSRect(x: 560, y: 200, width: 640, height: 360), "window.RIFIUTO={da:'Flavia'};")
    // da soli: senza sigla si apre subito il menu; si sceglie Plotterone e deve arrivare la scelta dei personaggi
    let script = ((try? String(contentsOf: dir.appendingPathComponent("hyper-scripts.txt"), encoding: .utf8)) ?? "").split(separator: "\n").map(String.init).filter { !$0.hasPrefix("#") }
    let io = ["personaggio": "nfc46", "nome": "Giulio"], bonus: [String: Any] = ["modo": "bonus-plotter", "p1": io, "p2": ["personaggio": "nfc31", "nome": "CPU"], "scelta": ["p1": ["nfc46", "nfc3"]]]
    let m: [String: Any] = ["seme": 1, "me": 1, "online": false, "sigla": false, "muto": true, "cpu": 2, "modo": "partita", "p1": io, "p2": io, "menu": ["cpu": bonus, "plotter": bonus]]
    let c = Pagina("menu", "hyper-host.html", NSRect(x: 300, y: 100, width: 640, height: 360), "window.NFC_MATCH=\(json(m));window.NFC_SCRIPTS=\(json(script));")
    pagine += [a, b, c]
    fra(3.5) { a.foto("invito"); b.foto("rifiuto"); c.foto("menu") }
    fra(5) { c.js("document.querySelector('[data-modo=plotter]').click()") }
    fra(12) { c.foto("dopo-menu"); c.js("(function(){var i=NFCHost.info();return [i.menu,i.intro,!!(i.stato&&i.stato.c)].join()})()") { r in
        di("menu: \(r ?? "?")"); if r as? String != "false,true,true" { errori.append("menu") } } }
    fra(14) { poi() }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
app.activate(ignoringOtherApps: true)
di(ProcessInfo.processInfo.operatingSystemVersionString + ", " + dir.path)
// battito: ogni 10 secondi memoria e processore dei processi WebKit, da un filo a parte. Dice se si ferma il gioco, la prova o tutto il Mac
var vivo = 0
Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in vivo += 1 }
Thread.detachNewThread {
    while true {
        let t = Process(), o = Pipe()
        t.executableURL = URL(fileURLWithPath: "/bin/sh")
        t.arguments = ["-c", "ps -axo rss=,pcpu=,comm= | awk '/WebKit|prova-nfc|WindowServer/ {n=$3; sub(/.*\\//,\"\",n); sub(/com.apple.WebKit./,\"\",n); printf \"%s %dMB %s%%; \", n, $1/1024, $2}'; sysctl -n vm.swapusage | awk '{print \"swap \" $6}'"]
        t.standardOutput = o
        try? t.run()
        let d = o.fileHandleForReading.readDataToEndOfFile()
        di("battito \(vivo): " + (String(data: d, encoding: .utf8) ?? "").trimmingCharacters(in: .whitespacesAndNewlines))
        Thread.sleep(forTimeInterval: 10)
    }
}
provaCollegamento { partita { misura { resto {
    let uguali = fine.count == 2 && fine[1] == fine[2]
    di("RISULTATO: collegamento \(collegato ? "OK" : "NO"), partita \(uguali ? "OK, identica sui due lati" : "NON OK"), errori \(errori.count)")
    exit(uguali && errori.isEmpty ? 0 : 1)
} } } }
app.run()
