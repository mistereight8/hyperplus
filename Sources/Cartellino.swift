import Foundation

// Il calcolo delle presenze: orario di ciascuno, festività, ore previste e fatte, giorni da chiarire, convalida del mese.
// Qui non si disegna niente: le finestre sono in PresenzeWindow.swift e OrariWindow.swift. Le prove in tools/connect/vetrina/ProvePresenze.swift.

// MARK: - Orario di un giorno

/// Orario previsto di un giorno. "9-13 14-18" ha la pausa al suo posto; "9-18" ha solo i minuti di pausa, tolti oltre le 6 ore.
struct GiornoOrario: Equatable {
    var da: Int, a: Int
    var pDa: Int? = nil, pA: Int? = nil
    var pausa = 0

    init(da: Int, a: Int, pDa: Int? = nil, pA: Int? = nil, pausa: Int = 0) {
        self.da = da; self.a = a; self.pDa = pDa; self.pA = pA; self.pausa = pausa
    }

    enum Lettura: Equatable { case libero, orario(GiornoOrario), errore }

    static func leggi(_ s: String, pausa: Int = 0) -> Lettura {
        var t = s.lowercased()
        for x in ["–", "—", "−"] { t = t.replacingOccurrences(of: x, with: "-") }
        for x in ["/", ";", "+", " e ", "\n", "\t"] { t = t.replacingOccurrences(of: x, with: " ") }
        while t.contains("  ") { t = t.replacingOccurrences(of: "  ", with: " ") }
        t = t.replacingOccurrences(of: " -", with: "-").replacingOccurrences(of: "- ", with: "-").trimmingCharacters(in: .whitespaces)
        if ["", "-", "no", "libero", "riposo"].contains(t) { return .libero }
        var fasce: [(Int, Int)] = []
        for k in t.split(separator: " ") {
            let p = k.split(separator: "-", omittingEmptySubsequences: false).map(String.init)
            guard p.count == 2, let f = Orario.parse(p[0]), let u = Orario.parse(p[1]), u > f else { return .errore }
            fasce.append((f, u))
        }
        if fasce.count == 1 { return .orario(GiornoOrario(da: fasce[0].0, a: fasce[0].1, pausa: max(0, pausa))) }
        guard fasce.count == 2, fasce[1].0 >= fasce[0].1 else { return .errore }
        return .orario(GiornoOrario(da: fasce[0].0, a: fasce[1].1, pDa: fasce[0].1, pA: fasce[1].0, pausa: fasce[1].0 - fasce[0].1))
    }

    /// Scrittura completa, quella che si salva: "09:00-13:00 14:00-18:00".
    var testo: String {
        if let x = pDa, let y = pA { return Orario.hhmm(da) + "-" + Orario.hhmm(x) + " " + Orario.hhmm(y) + "-" + Orario.hhmm(a) }
        return Orario.hhmm(da) + "-" + Orario.hhmm(a)
    }
    /// Scrittura breve per le tabelle: "9-13 14-18", "8:30-12:30".
    static func h(_ m: Int) -> String { return m % 60 == 0 ? String(m / 60) : String(format: "%d:%02d", m / 60, m % 60) }
    var breve: String {
        let h = GiornoOrario.h
        if let x = pDa, let y = pA { return h(da) + "-" + h(x) + " " + h(y) + "-" + h(a) }
        return h(da) + "-" + h(a)
    }

    /// Intervalli uniti: quelli sovrapposti contano una volta sola (punto 41).
    static func unione(_ v: [(Int, Int)]) -> [(Int, Int)] {
        var out: [(Int, Int)] = []
        for i in v.filter({ $0.1 > $0.0 }).sorted(by: { $0.0 < $1.0 }) {
            if let u = out.last, i.0 <= u.1 { out[out.count - 1].1 = max(u.1, i.1) } else { out.append(i) }
        }
        return out
    }
    /// Minuti di `i` che restano tolti gli intervalli dati.
    static func misura(_ i: (Int, Int), senza v: [(Int, Int)]) -> Int {
        guard i.1 > i.0 else { return 0 }
        return unione(v).reduce(i.1 - i.0) { $0 - max(0, min(i.1, $1.1) - max(i.0, $1.0)) }
    }
    /// Minuti di lavoro fra due orari, tolti i permessi e la pausa.
    func lavoro(_ x: Int, _ y: Int, permessi: [(Int, Int)] = []) -> Int {
        if let p0 = pDa, let p1 = pA { return max(0, GiornoOrario.misura((x, y), senza: permessi + [(p0, p1)])) }
        let netto = max(0, GiornoOrario.misura((x, y), senza: permessi))
        return netto > 360 ? max(0, netto - pausa) : netto
    }
    func previste(permessi: [(Int, Int)] = []) -> Int { return lavoro(da, a, permessi: permessi) }
}

// MARK: - Orario di una persona

/// Riga della tabella Orari: i sette giorni di una persona da una certa data. La persona "*" è l'orario di tutti gli altri.
/// Firmata da un Mac abilitato, come le decisioni sulle ferie; i mesi prima di `dal` restano con l'orario che avevano.
struct OrarioPersona: Codable {
    var id: String
    var nome: String
    var dal: String                 // aaaa-mm-gg
    var giorni: [String]            // lunedì…domenica, "" = non lavora
    var pausa: Int                  // minuti, solo per i giorni scritti senza pausa ("9-18")
    var tolleranza: Int
    var passo: Int? = nil           // arrotondamento dei ritardi: solo nella riga "*"
    var comeTutti: Bool? = nil      // segue l'orario di tutti gli altri (società e buoni restano suoi)
    var societa: String? = nil      // chi lo assume da quella data, scelto dall'ufficio; nil = la società indicata sul suo Mac
    var buono: Int? = nil           // buono pasto: minuti di lavoro da cui spetta (240 = 4 ore); nil = non spetta
    var cf: String? = nil           // codice fiscale, solo per il foglio del consulente
    var ritardi: String? = nil      // "exfest": ritardi e uscite anticipate si scalano dalle ex festività (chi non ha ancora ROL)
    var by = ""
    var at = ""
    var deleted: Bool? = nil
    var sig: String? = nil

    static let tutti = "*"
    var chiave: String { return id + "|" + dal }
    var signedText: Data {
        var t: [String] = ["orario", id, dal]
        t += giorni
        t += [String(pausa), String(tolleranza), String(passo ?? 0)]
        t.append(comeTutti == true ? "1" : "0")
        t += [societa ?? "", String(buono ?? 0), cf ?? "", ritardi ?? "", by, at]
        t.append(deleted == true ? "1" : "0")
        return t.joined(separator: "|").data(using: .utf8) ?? Data()
    }
    var verified: Bool {
        guard giorni.count == 7, let s = sig, let d = Data(base64Encoded: s) else { return false }
        return PresenzeCrypto.verify(signedText, signature: d)
    }

    func giorno(_ i: Int) -> GiornoOrario? {
        guard giorni.indices.contains(i), case .orario(let g) = GiornoOrario.leggi(giorni[i], pausa: pausa) else { return nil }
        return g
    }
    var minutiSettimana: Int { return (0..<7).reduce(0) { $0 + (giorno($1)?.previste() ?? 0) } }

    static let nomiGiorni = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"]
    /// "lun-ven 9-13 14-18", "lun-gio 9-13, ven 9-12".
    var descrizione: String {
        var out: [String] = []
        var i = 0
        while i < 7 {
            guard let g = giorno(i) else { i += 1; continue }
            var j = i
            while j + 1 < 7, giorno(j + 1) == g { j += 1 }
            out.append((i == j ? OrarioPersona.nomiGiorni[i] : OrarioPersona.nomiGiorni[i] + "-" + OrarioPersona.nomiGiorni[j]) + " " + g.breve)
            i = j + 1
        }
        return out.isEmpty ? "nessun giorno di lavoro" : out.joined(separator: ", ")
    }

    // MARK: pausa pranzo fissa. Nessuno la timbra: si scrive una volta per persona e vale in tutti i suoi giorni.

    /// La pausa uguale in tutti i giorni che ne hanno una: (13:00, 14:00). nil se non c'è o se cambia da un giorno all'altro.
    var pausaFissa: (Int, Int)? {
        let p = (0..<7).compactMap { i -> (Int, Int)? in
            guard let g = giorno(i), let x = g.pDa, let y = g.pA else { return nil }
            return (x, y)
        }
        guard let u = p.first, p.allSatisfy({ $0 == u }) else { return nil }
        return u
    }
    var pausaDiversa: Bool { return pausaFissa == nil && (0..<7).contains { giorno($0)?.pDa != nil } }
    /// Come si legge nella colonna Pausa: "13-14", "12:30-13", i soli minuti se non ha un'ora, "varia" se cambia da un giorno all'altro.
    var pausaScritta: String {
        if let p = pausaFissa { return GiornoOrario.h(p.0) + "-" + GiornoOrario.h(p.1) }
        return pausaDiversa ? "varia" : String(pausa)
    }
    /// Il giorno come si legge nella tabella: con la pausa nella sua colonna bastano l'inizio e la fine.
    func giornoScritto(_ i: Int) -> String {
        guard let g = giorno(i) else { return "" }
        return pausaFissa != nil && g.pDa != nil && g.a - g.da > 360 ? GiornoOrario.h(g.da) + "-" + GiornoOrario.h(g.a) : g.breve
    }
    /// Mette la pausa in un giorno, se ci cade dentro. Nelle mezze giornate (fino a 6 ore) solo se c'era già.
    static func conPausa(_ g: GiornoOrario, _ p: (Int, Int)?) -> String {
        var o = GiornoOrario(da: g.da, a: g.a)
        if let p = p, g.da < p.0, p.1 < g.a, g.pDa != nil || g.a - g.da > 360 { o.pDa = p.0; o.pA = p.1 }
        return o.testo
    }
    /// Pausa a un'ora precisa, oppure solo minuti (se un'ora c'era già resta l'inizio, 0 la toglie).
    mutating func fissaPausa(_ p: (Int, Int)?, minuti: Int) {
        var x = p
        if x == nil, minuti > 0, let prima = pausaFissa { x = (prima.0, prima.0 + minuti) }
        for i in giorni.indices { if let g = giorno(i) { giorni[i] = OrarioPersona.conPausa(g, x) } }
        pausa = x.map { $0.1 - $0.0 } ?? minuti
    }

    /// L'orario unico di prima della tabella (impostato su questo Mac): vale finché non se ne scrive uno.
    static var diPrima: OrarioPersona {
        let g = Orario.hhmm(Orario.inizio) + "-" + Orario.hhmm(Orario.fine)
        return OrarioPersona(id: tutti, nome: "", dal: "", giorni: [g, g, g, g, g, "", ""], pausa: Orario.pausa, tolleranza: Orario.tolleranza, passo: Orario.passo)
    }
}

/// Quale orario vale per una persona in un giorno.
struct Regole {
    private var per: [String: [OrarioPersona]] = [:]

    init(_ list: [OrarioPersona] = []) {
        for o in list where o.deleted != true && o.giorni.count == 7 { per[o.id, default: []].append(o) }
        for (k, v) in per { per[k] = v.sorted { $0.dal > $1.dal } }
    }
    func diTutti(_ giorno: String) -> OrarioPersona { return per[OrarioPersona.tutti]?.first { $0.dal <= giorno } ?? OrarioPersona.diPrima }
    /// La riga scritta per quella persona, se ce n'è una in vigore quel giorno.
    func propria(_ persona: String, _ giorno: String) -> OrarioPersona? {
        guard let o = per[persona]?.first(where: { $0.dal <= giorno }), o.comeTutti != true else { return nil }
        return o
    }
    /// Società e buoni pasto della persona quel giorno, anche se per l'orario segue tutti gli altri.
    func dati(_ persona: String, _ giorno: String) -> OrarioPersona? { return per[persona]?.first { $0.dal <= giorno } }
    func codiceFiscale(_ persona: String) -> String { return per[persona]?.first { $0.cf != nil }?.cf ?? "" }
    func scheda(_ persona: String, _ giorno: String) -> OrarioPersona { return propria(persona, giorno) ?? diTutti(giorno) }
    func orario(_ persona: String, _ giorno: String) -> GiornoOrario? {
        return Regole.indice(giorno).flatMap { scheda(persona, giorno).giorno($0) }
    }
    func passo(_ giorno: String) -> Int { return max(1, diTutti(giorno).passo ?? Orario.passo) }

    /// 0 = lunedì … 6 = domenica.
    static func indice(_ giorno: String) -> Int? {
        return DateText.iso.date(from: giorno).map { (Calendar.current.component(.weekday, from: $0) + 5) % 7 }
    }
}

// MARK: - Festività

/// Festività nazionali e patrono di Treviso. San Francesco (4 ottobre) è festa nazionale dal 2026: legge 8 ottobre 2025, n. 151.
enum Feste {
    static func nome(_ giorno: String) -> String? {
        let p = giorno.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        let (y, m, d) = (p[0], p[1], p[2])
        switch (m, d) {
        case (1, 1): return "Capodanno"
        case (1, 6): return "Epifania"
        case (4, 25): return "Liberazione"
        case (4, 27): return "San Liberale"
        case (5, 1): return "Festa del lavoro"
        case (6, 2): return "Festa della Repubblica"
        case (8, 15): return "Ferragosto"
        case (10, 4): return y >= 2026 ? "San Francesco" : nil
        case (11, 1): return "Ognissanti"
        case (12, 8): return "Immacolata"
        case (12, 25): return "Natale"
        case (12, 26): return "Santo Stefano"
        default: break
        }
        guard m == 3 || m == 4 else { return nil }
        let e = HTDates.easter(y)
        let lunedi = e.0 == 3 && e.1 == 31 ? (4, 1) : (e.0, e.1 + 1)
        if (m, d) == e { return "Pasqua" }
        return (m, d) == lunedi ? "Lunedì dell'Angelo" : nil
    }
}

// MARK: - Convalida

/// Mese di una persona controllato e chiuso da un Mac abilitato. Se poi un dato cambia, l'impronta non torna e la convalida decade.
struct Convalida: Codable {
    var persona: String
    var mese: String                // aaaa-mm
    var impronta: String
    var by: String
    var at: String
    var deleted: Bool? = nil
    var sig: String? = nil

    var chiave: String { return persona + "|" + mese }
    var signedText: Data {
        return ["convalida", persona, mese, impronta, by, at, deleted == true ? "1" : "0"].joined(separator: "|").data(using: .utf8) ?? Data()
    }
    var verified: Bool {
        guard let s = sig, let d = Data(base64Encoded: s) else { return false }
        return PresenzeCrypto.verify(signedText, signature: d)
    }
}

/// Orari e convalide: solo sui Mac abilitati, firmati e scambiati cifrati fra loro.
final class Orari {
    static let shared = Orari()
    struct Pacco: Codable { var orari: [OrarioPersona]; var convalide: [Convalida] }

    private let url: URL
    private(set) var orari: [String: OrarioPersona] = [:]
    private(set) var convalide: [String: Convalida] = [:]

    private init() {
        url = Store.shared.dir.appendingPathComponent("orari-resoconto.json")
        if case .letto(let p) = Archivio.load(url, as: Pacco.self) { accogli(p) }
    }

    var regole: Regole { return Regole(Array(orari.values)) }
    var pacco: Pacco { return Pacco(orari: Array(orari.values), convalide: Array(convalide.values)) }
    var vuoto: Bool { return orari.isEmpty && convalide.isEmpty }

    /// Vince la più recente; a parità la firma fa da spareggio, così il risultato è lo stesso su ogni Mac.
    @discardableResult
    private func accogli(_ p: Pacco) -> Bool {
        var cambiato = false
        for o in p.orari where o.verified {
            if let c = orari[o.chiave], (c.at, c.sig ?? "") >= (o.at, o.sig ?? "") { continue }
            orari[o.chiave] = o; cambiato = true
        }
        for v in p.convalide where v.verified {
            if let c = convalide[v.chiave], (c.at, c.sig ?? "") >= (v.at, v.sig ?? "") { continue }
            convalide[v.chiave] = v; cambiato = true
        }
        return cambiato
    }

    private func save() {
        if PresenzeAdmin.shared.isAdmin { Archivio.write(pacco, to: url, privateFile: true) }
        NotificationCenter.default.post(name: .assenzeChanged, object: nil)
    }

    /// Da un altro Mac abilitato: contano solo le righe con la firma valida.
    func ricevi(_ p: Pacco) {
        guard PresenzeAdmin.shared.isAdmin else { return }
        if accogli(p) { save() }
    }

    @discardableResult
    func scrivi(_ list: [OrarioPersona], by: String) -> Bool {
        guard let k = PresenzeAdmin.shared.key else { return false }
        for var o in list {
            o.by = by
            o.at = DateText.isoStamp.string(from: Date())
            guard let s = PresenzeCrypto.sign(o.signedText, with: k) else { return false }
            o.sig = s.base64EncodedString()
            orari[o.chiave] = o
        }
        save()
        return true
    }

    @discardableResult
    func convalida(_ persona: String, _ mese: String, impronta: String, by: String, togli: Bool = false) -> Bool {
        guard let k = PresenzeAdmin.shared.key else { return false }
        var c = Convalida(persona: persona, mese: mese, impronta: impronta, by: by, at: DateText.isoStamp.string(from: Date()), deleted: togli ? true : nil)
        guard let s = PresenzeCrypto.sign(c.signedText, with: k) else { return false }
        c.sig = s.base64EncodedString()
        convalide[c.chiave] = c
        save()
        return true
    }

    /// Mac disabilitato: qui non resta niente.
    func clear() {
        orari = [:]; convalide = [:]
        try? FileManager.default.removeItem(at: url)
        NotificationCenter.default.post(name: .assenzeChanged, object: nil)
    }
}

// MARK: - Cartellino

/// Un giorno di una persona nel resoconto.
struct RigaAccessi {
    var team: String
    var persona: String
    var nome: String
    var day: String
    var entrata: String
    var uscita: String
    var minutes: Int?
    var ritardo: Int?        // solo dipendenti
    var anticipata: Int?     // solo dipendenti
    var note: String
    var collab: Bool
    var ids: [String]
    var assenza: String = ""     // ferie, permesso, malattia, smart working, festività, chiusura collettiva
    var permesso: Int? = nil     // minuti di permesso approvato nel giorno
    var giorniTipi: [String] = [] // causali dell'intera giornata, non ricavate dal testo mostrato (punto 45)
    var orario: GiornoOrario? = nil   // orario previsto quel giorno
    var previste: Int? = nil     // minuti previsti, tolti ferie e permessi
    var saldo: Int? = nil        // fatti − previsti; nil se il giorno non è completo o è in smart working
    var smart = false
    var daChiarire = false       // giorno passato senza spiegazione o con una timbratura sola
    var vuoto = false            // riga messa solo per completare il mese sullo schermo
    var assenze: [String] = []   // id delle assenze che coprono il giorno
    var societa = ""             // chi lo fa lavorare quel giorno, anche per gli esterni
    var voci: [(String, Int)] = [] // giustificativi con la sigla del cedolino e i minuti: ("FE", 480), ("RO", 21)
    var buono = false            // spetta il buono pasto

    var daExFestivita = false    // i suoi ritardi si scalano dalle ex festività, non dai ROL

    /// Ritardo e uscita anticipata non giustificati: si contano come ore di permesso (ROL o ex festività), al minuto.
    var aPermesso: Int { return collab || smart ? 0 : (ritardo ?? 0) + (anticipata ?? 0) }
    /// Le ore che si contano: quelle previste meno ritardi e uscite anticipate. I minuti dentro la tolleranza non pesano,
    /// chi resta di più non accumula ore e non recupera un ritardo. Entrata e uscita restano quelle vere. Agli esterni si contano tutte.
    var contate: Int? {
        guard let m = minutes else { return nil }
        if collab { return m }
        if smart { return min(m, orario?.previste() ?? 0) }
        return max(0, (previste ?? 0) - aPermesso)
    }
    /// Lavoro in un giorno in cui non era tenuto a esserci: si segna tutto, in un conto separato da quello delle ore dovute.
    var fuori: Int { return !collab && !smart && previste == 0 ? (minutes ?? 0) : 0 }
    /// Festività, patrono o domenica. Il resto è sabato, giorno libero, ferie o chiusura.
    var festivo: Int { return Feste.nome(day) != nil || Regole.indice(day) == 6 ? fuori : 0 }
}

enum Cartellino {
    /// Righe del mese: una per persona e giorno (accessi, assenze, festività, chiusure, giorni da chiarire).
    /// Ore = prima entrata → ultima uscita, meno permessi e pausa secondo l'orario della persona. Un permesso approvato copre
    /// il ritardo o l'uscita anticipata nelle stesse ore.
    static func rows(_ all: [Punch], monthPrefix: String, absences: [Absence] = [], closures: [Closure] = [],
                     regole: Regole = Regole(), oggi: String = DateText.iso.string(from: Date())) -> [RigaAccessi] {
        let punches = all.filter { $0.deleted != true }
        let inMonth = punches.filter { $0.giorno.hasPrefix(monthPrefix) }
        // profilo di riferimento: il più recente entro la fine del mese del rapporto, non uno successivo (punto 43)
        var info: [String: (nome: String, team: String, collab: Bool)] = [:]
        var latestTs: [String: String] = [:]
        let upTo = punches.filter { String($0.giorno.prefix(7)) <= monthPrefix }
        for p in (upTo.isEmpty ? punches : upTo) where (latestTs[p.persona] ?? "") < p.ts {
            latestTs[p.persona] = p.ts
            info[p.persona] = (p.nome, p.team, p.ruolo == "collaboratore")
        }
        for a in absences where info[a.persona] == nil {
            info[a.persona] = (a.nome, a.team, a.ruolo == "collaboratore")
        }
        let abs = absences.filter { $0.valid }
        let chiuse = closures.filter { $0.deleted != true }
        func esterno(_ persona: String) -> Bool { return info[persona]?.collab == true }
        func chiusura(_ persona: String, _ day: String) -> Closure? {
            return esterno(persona) ? nil : chiuse.first { day >= $0.dal && day <= $0.al }
        }
        func festa(_ persona: String, _ day: String) -> String? { return esterno(persona) ? nil : Feste.nome(day) }
        func orario(_ persona: String, _ day: String) -> GiornoOrario? { return esterno(persona) ? nil : regole.orario(persona, day) }
        func coprono(_ persona: String, _ day: String) -> [Absence] { return abs.filter { $0.persona == persona && $0.covers(day) } }

        func etichette(_ persona: String, _ day: String) -> [String] {
            var out = coprono(persona, day).map { $0.label }
            if let f = festa(persona, day) { out.append(f) } else if let c = chiusura(persona, day) { out.append("Chiusura: " + c.nome) }
            return out
        }
        func permessi(_ persona: String, _ day: String) -> [(Int, Int)] {
            return GiornoOrario.unione(abs.filter { $0.persona == persona && $0.tipo == "permesso" && $0.dal == day }.compactMap { a -> (Int, Int)? in
                guard let f = a.oraDa.flatMap({ Orario.parse($0) }), let t = a.oraA.flatMap({ Orario.parse($0) }), t > f else { return nil }
                return (f, t)
            })
        }
        func societa(_ persona: String, _ day: String, _ team: String) -> String { return AppCore.teamTitle(regole.dati(persona, day)?.societa ?? team) }
        /// Giustificativi del giorno con la sigla usata nei cedolini e i minuti che coprono dell'orario previsto.
        func voci(_ persona: String, _ day: String, _ g: GiornoOrario?) -> [(String, Int)] {
            guard let g = g, !esterno(persona) else { return [] }
            if festa(persona, day) != nil { return [("F", 0)] }
            for a in coprono(persona, day) where a.tipo != "permesso" && a.tipo != "smart" {
                return [(["ferie": "FE", "malattia": "MA"][a.tipo] ?? "AS", g.previste())]
            }
            if chiusura(persona, day) != nil { return [("CH", g.previste())] }
            var out: [(String, Int)] = [], tolti: [(Int, Int)] = []
            if let p0 = g.pDa, let p1 = g.pA { tolti = [(p0, p1)] }
            for a in abs.filter({ $0.persona == persona && $0.tipo == "permesso" && $0.dal == day }).sorted(by: { ($0.oraDa ?? "") < ($1.oraDa ?? "") }) {
                guard let f = a.oraDa.flatMap({ Orario.parse($0) }), let t = a.oraA.flatMap({ Orario.parse($0) }), t > f else { continue }
                let m = GiornoOrario.misura((g.da, g.a), senza: tolti) - GiornoOrario.misura((g.da, g.a), senza: tolti + [(f, t)])
                tolti.append((f, t))
                if m > 0 { out.append((a.causale == "rol" ? "RO" : (a.causale == "exfest" ? "EO" : "PE"), m)) }
            }
            return out
        }
        /// Causali strutturate della giornata intera.
        func causali(_ persona: String, _ day: String) -> [String] {
            var out: [String] = []
            for a in coprono(persona, day) where a.tipo != "permesso" {
                let k = ["ferie": "Ferie", "malattia": "Malattia", "smart": "Smart working"][a.tipo] ?? "Assenza"
                if !out.contains(k) { out.append(k) }
            }
            if festa(persona, day) != nil { out.append("Festività") } else if chiusura(persona, day) != nil { out.append("Chiusura") }
            return out
        }
        /// Giorni di un periodo che cadono nel mese del rapporto (niente tetto fisso: punto 45).
        func giorniMese(_ from: String, _ to: String) -> [String] {
            guard var d = DateText.iso.date(from: max(from, monthPrefix + "-01")) else { return [] }
            var out: [String] = []
            while out.count < 40 {
                let s = DateText.iso.string(from: d)
                guard s.hasPrefix(monthPrefix), s <= to else { break }
                out.append(s)
                guard let n = Calendar.current.date(byAdding: .day, value: 1, to: d) else { break }
                d = n
            }
            return out
        }

        var groups: [String: [Punch]] = [:]
        for p in inMonth { groups[p.persona + "|" + p.giorno, default: []].append(p) }
        var out: [RigaAccessi] = []
        for (_, list) in groups {
            let stamps = list.sorted { $0.ts < $1.ts }
            guard let first = stamps.first else { continue }
            let persona = first.persona, day = first.giorno
            // reparto e ruolo registrati quel giorno (ultima timbratura del giorno), non quelli attuali
            let nome = info[persona]?.nome ?? first.nome
            let dayCtx = stamps.last ?? first
            let collab = dayCtx.ruolo == "collaboratore"
            let inP = stamps.first { $0.kind == "entrata" }
            let outP = stamps.last { $0.kind == "uscita" }
            let perm = permessi(persona, day)
            let permMin = perm.reduce(0) { $0 + ($1.1 - $1.0) }
            let tipi = causali(persona, day)
            let smart = tipi.contains("Smart working")
            let g = collab ? nil : regole.orario(persona, day)
            let scheda = regole.scheda(persona, day)
            // giorno in cui non era tenuto a lavorare: quello che ha fatto è tutto in più
            let libero = g == nil || tipi.contains { $0 != "Smart working" }

            var mins: Int? = nil
            if let a = inP, let b = outP, b.ts > a.ts {
                if let x = Orario.minuteOfDay(a.ts), let y = Orario.minuteOfDay(b.ts), y > x {
                    let modello = g ?? GiornoOrario(da: x, a: y, pausa: collab ? Orario.pausa : scheda.pausa)
                    // chi arriva prima non guadagna minuti: si parte dall'inizio dell'orario (lo smart working non ha un'ora d'inizio)
                    let da = smart ? x : min(y, max(x, modello.da))
                    mins = modello.lavoro(da, y, permessi: perm)
                } else { mins = 0 }
            }
            var rit: Int? = nil, ant: Int? = nil, previste: Int? = nil, saldo: Int? = nil
            if !collab {
                if let o = g, !libero, !smart {
                    var coperto = perm
                    if let p0 = o.pDa, let p1 = o.pA { coperto.append((p0, p1)) }   // la pausa non è ritardo
                    if let a = inP, let m = Orario.minuteOfDay(a.ts) {
                        rit = Orario.count(GiornoOrario.misura((o.da, m), senza: coperto), tolleranza: scheda.tolleranza, passo: regole.passo(day))
                    }
                    if let b = outP, let m = Orario.minuteOfDay(b.ts) {
                        ant = Orario.count(GiornoOrario.misura((m, o.a), senza: coperto), tolleranza: scheda.tolleranza, passo: regole.passo(day))
                    }
                }
                if !smart {
                    // orario senza pausa scritta ("9-18"): chi fa mezza giornata non perde come assenza anche la pausa che non ha fatto
                    if let o = g, !libero, o.pDa == nil, let x = inP.flatMap({ Orario.minuteOfDay($0.ts) }), let y = outP.flatMap({ Orario.minuteOfDay($0.ts) }), y > x {
                        let da = rit == 0 ? o.da : max(x, o.da), a = ant == 0 ? o.a : min(y, o.a), p = max(1, regole.passo(day))
                        let manca = max(0, o.previste(permessi: perm) - o.lavoro(da, a, permessi: perm))
                        var troppo = (rit ?? 0) + (ant ?? 0) - (manca + p - 1) / p * p
                        if troppo > 0, let v = ant { let t = min(v, troppo); ant = v - t; troppo -= t }
                        if troppo > 0, let v = rit { rit = max(0, v - troppo) }
                    }
                    previste = libero ? 0 : (g?.previste(permessi: perm) ?? 0)
                    if let m = mins { saldo = m - (previste ?? 0) }
                }
            }
            var notes: [String] = []
            if inP == nil { notes.append("manca entrata") }
            if outP == nil { notes.append(day == oggi ? "uscita non ancora timbrata" : "manca uscita") }
            if !collab, tipi.contains(where: { ["Ferie", "Malattia", "Assenza"].contains($0) }) { notes.append("ha timbrato in un giorno di assenza: da verificare") }
            for p in stamps {
                if let m = p.manuale, p.officeVerified {
                    notes.append(p.kind + " " + m)    // aggiunta da un Mac abilitato (firma valida)
                    continue
                }
                if p.manuale != nil {
                    notes.append(p.kind + " dichiarata dal dipendente" + (p.arrivo.map { ", ricevuta " + ResocontoWindowController.when($0) } ?? ""))
                    continue
                }
                guard let arr = p.arrivo, let t = DateText.isoStamp.date(from: p.ts),
                      let a = DateText.isoStamp.date(from: arr) else { continue }
                let delta = Int(a.timeIntervalSince(t) / 60)   // arrivo − ora dichiarata
                if delta < -2 {
                    notes.append(p.kind + ": orologio del Mac avanti di \(-delta) min")
                } else if delta > 15 {
                    notes.append(p.kind + ": ricevuta " + ResocontoWindowController.when(arr))
                }
            }
            var r = RigaAccessi(team: collab ? "Collaboratore esterno" : societa(persona, day, dayCtx.team),
                                persona: persona, nome: nome, day: day,
                                entrata: inP.map { DateText.hhmm($0.ts) } ?? "", uscita: outP.map { DateText.hhmm($0.ts) } ?? "",
                                minutes: mins, ritardo: rit, anticipata: ant,
                                note: notes.joined(separator: "; "), collab: collab, ids: stamps.map { $0.id })
            r.societa = societa(persona, day, dayCtx.team)
            r.voci = voci(persona, day, g)
            r.daExFestivita = regole.dati(persona, day)?.ritardi == "exfest"
            if r.aPermesso > 0 {
                let k = r.daExFestivita ? "EO" : "RO"
                if let j = r.voci.firstIndex(where: { $0.0 == k }) { r.voci[j].1 += r.aPermesso } else { r.voci.append((k, r.aPermesso)) }
            }
            // il buono spetta nei giorni di lavoro dal lunedì al venerdì, se ha lavorato almeno le ore richieste (non in ferie, festa o chiusura)
            if let soglia = regole.dati(persona, day)?.buono, soglia > 0, !collab, !libero, !Assenze.isWeekend(day), let m = mins, m >= soglia { r.buono = true }
            r.assenza = etichette(persona, day).joined(separator: ", ")
            r.permesso = permMin > 0 ? permMin : nil
            r.giorniTipi = smart ? ["Smart working"] : []
            r.orario = g; r.previste = previste; r.saldo = saldo; r.smart = smart
            r.daChiarire = !collab && day < oggi && (inP == nil || outP == nil)
            r.assenze = coprono(persona, day).map { $0.id }
            out.append(r)
        }

        // giorni senza accessi: assenze, festività, chiusure, e quelli che nessuno ha spiegato
        var have = Set(out.map { $0.persona + "|" + $0.day })
        func aggiungi(_ persona: String, _ day: String, _ prepara: (inout RigaAccessi) -> Void = { _ in }) {
            guard !have.contains(persona + "|" + day), let who = info[persona] else { return }
            have.insert(persona + "|" + day)
            let perm = permessi(persona, day), cats = causali(persona, day), g = orario(persona, day)
            let permMin = perm.reduce(0) { $0 + ($1.1 - $1.0) }
            var r = RigaAccessi(team: who.collab ? "Collaboratore esterno" : societa(persona, day, who.team), persona: persona, nome: who.nome, day: day,
                                entrata: "", uscita: "", minutes: nil, ritardo: nil, anticipata: nil, note: "", collab: who.collab, ids: [])
            if cats.count > 1 { r.note = "più causali nello stesso giorno (" + cats.joined(separator: " + ") + "): da verificare" }
            r.societa = societa(persona, day, who.team)
            r.voci = voci(persona, day, g)
            r.assenza = etichette(persona, day).joined(separator: ", ")
            r.permesso = permMin > 0 ? permMin : nil
            r.giorniTipi = cats
            r.orario = g
            r.smart = cats.contains("Smart working")
            r.assenze = coprono(persona, day).map { $0.id }
            if !who.collab {
                r.previste = cats.isEmpty ? (g?.previste(permessi: perm) ?? 0) : (r.smart ? nil : 0)
                if day < oggi, r.smart, cats.count == 1 {
                    r.daChiarire = true; r.note = "smart working senza timbrature"
                } else if day < oggi, cats.isEmpty, (r.previste ?? 0) > 0 {
                    r.daChiarire = true
                    if r.permesso != nil { r.note = "permesso solo per una parte del giorno, nessuna timbratura" }
                }
            }
            prepara(&r)
            out.append(r)
        }
        /// Giorni in cui la persona deve lavorare: gli altri non sono né ferie né malattia. Per gli esterni resta fuori solo il fine settimana.
        func feriale(_ persona: String, _ day: String) -> Bool { return esterno(persona) ? !Assenze.isWeekend(day) : orario(persona, day) != nil }
        for a in abs { for d in giorniMese(a.dal, a.al) where feriale(a.persona, d) { aggiungi(a.persona, d) } }

        // chi è attivo: almeno un accesso o un'assenza in questo mese o in quello prima
        let primo = monthPrefix + "-01"
        let prima = DateText.iso.date(from: primo).flatMap { Calendar.current.date(byAdding: .month, value: -1, to: $0) }.map { DateText.iso.string(from: $0) } ?? primo
        let fine = monthPrefix + "-31"
        var inizio: [String: String] = [:]   // primo giorno conosciuto di ogni persona
        var attivi = Set<String>()
        for p in punches {
            inizio[p.persona] = min(inizio[p.persona] ?? p.giorno, p.giorno)
            if p.giorno >= prima && p.giorno <= fine { attivi.insert(p.persona) }
        }
        for a in abs {
            inizio[a.persona] = min(inizio[a.persona] ?? a.dal, a.dal)
            if a.al >= prima && a.dal <= fine { attivi.insert(a.persona) }
        }
        for persona in attivi where !esterno(persona) {
            for d in giorniMese(max(primo, inizio[persona] ?? primo), fine) where orario(persona, d) != nil {
                if festa(persona, d) != nil || chiusura(persona, d) != nil { aggiungi(persona, d); continue }
                guard d < oggi else { continue }
                aggiungi(persona, d) { r in
                    if r.note.isEmpty {
                        r.note = absences.first { $0.persona == persona && $0.deleted != true && $0.stato == "in attesa" && $0.covers(d) }
                            .map { "richiesta da decidere: " + $0.label } ?? "nessuna timbratura e nessuna assenza"
                    }
                }
            }
        }

        return out.sorted {
            if $0.collab != $1.collab { return !$0.collab }   // esterni in fondo
            if $0.team != $1.team { return $0.team < $1.team }
            if $0.nome != $1.nome { return $0.nome.localizedCaseInsensitiveCompare($1.nome) == .orderedAscending }
            if $0.persona != $1.persona { return $0.persona < $1.persona }
            return $0.day < $1.day
        }
    }

    /// Il mese intero di una persona, dal primo all'ultimo giorno: dove non c'è niente da dire resta una riga vuota.
    static func mese(_ rows: [RigaAccessi], persona: String, monthPrefix: String, regole: Regole) -> [RigaAccessi] {
        let mie = rows.filter { $0.persona == persona }.sorted { $0.day < $1.day }
        guard let una = mie.last, let d0 = DateText.iso.date(from: monthPrefix + "-01"),
              let n = Calendar.current.range(of: .day, in: .month, for: d0)?.count else { return mie }
        if una.collab { return mie }
        let per = Dictionary(mie.map { ($0.day, $0) }, uniquingKeysWith: { a, _ in a })
        return (1...n).map { k in
            let day = monthPrefix + String(format: "-%02d", k)
            if let r = per[day] { return r }
            var r = RigaAccessi(team: una.team, persona: persona, nome: una.nome, day: day, entrata: "", uscita: "", minutes: nil, ritardo: nil, anticipata: nil,
                                note: "", collab: false, ids: [])
            r.vuoto = true
            r.orario = regole.orario(persona, day)
            r.assenza = Feste.nome(day) ?? ""
            return r
        }
    }

    /// Totali di un gruppo di righe (una persona, o tutti i dipendenti).
    struct Totali { var fatte = 0, previste = 0, fuori = 0, festivo = 0, ritardi = 0, anticipate = 0, daChiarire = 0, smart = 0, buoni = 0, buoniSmart = 0 }
    static func totali(_ rows: [RigaAccessi]) -> Totali {
        var t = Totali()
        for r in rows where !r.vuoto {
            t.fatte += r.contate ?? 0
            t.fuori += r.fuori
            t.festivo += r.festivo
            t.ritardi += r.ritardo ?? 0
            t.anticipate += r.anticipata ?? 0
            if r.saldo != nil { t.previste += r.previste ?? 0 }
            if r.smart { t.previste += r.contate ?? 0 }   // lo smart working è in pari: così previste − fatte fa i minuti a permesso
            if r.daChiarire { t.daChiarire += 1 }
            if r.smart { t.smart += 1 }
            if r.buono { t.buoni += 1; if r.smart { t.buoniSmart += 1 } }
        }
        return t
    }

    /// Impronta dei dati di un mese: cambia se cambia un orario, un'assenza o il conto di un giorno. Le note di servizio non contano.
    static func impronta(_ rows: [RigaAccessi]) -> String {
        let t = rows.filter { !$0.vuoto }.sorted { $0.day < $1.day }.map { r -> String in
            let n: [Int?] = [r.minutes, r.previste, r.saldo, r.ritardo, r.anticipata, r.permesso]
            return ([r.day, r.entrata, r.uscita, r.assenza, r.daChiarire ? "!" : ""] + n.map { $0.map { String($0) } ?? "" }).joined(separator: "·")
        }.joined(separator: "\n")
        return AppCore.fnv(t.data(using: .utf8) ?? Data())
    }

    /// "+0:30", "−2:15", "0:00".
    static func segno(_ m: Int) -> String {
        return (m > 0 ? "+" : (m < 0 ? "−" : "")) + "\(Swift.abs(m) / 60):" + String(format: "%02d", Swift.abs(m) % 60)
    }
    /// "36" oppure "37:30".
    static func oreTonde(_ m: Int) -> String { return m % 60 == 0 ? String(m / 60) : ore(m) }
    static func ore(_ m: Int) -> String { return "\(m / 60):" + String(format: "%02d", m % 60) }
}

/// Codice fiscale: 16 caratteri con la lettera di controllo giusta, oppure quello provvisorio di 11 cifre.
enum CodiceFiscale {
    static func pulito(_ s: String) -> String { return s.uppercased().filter { !$0.isWhitespace } }
    static func valido(_ s: String) -> Bool {
        let c = Array(s.utf8)
        func cifra(_ x: UInt8) -> Bool { return x >= 48 && x <= 57 }
        func lettera(_ x: UInt8) -> Bool { return x >= 65 && x <= 90 }
        if c.count == 11 { return c.allSatisfy(cifra) }
        guard c.count == 16, c.allSatisfy({ cifra($0) || lettera($0) }), lettera(c[15]), c[0..<6].allSatisfy(lettera) else { return false }
        let dispari = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23]
        var t = 0
        for i in 0..<15 {
            let v = Int(cifra(c[i]) ? c[i] - 48 : c[i] - 65)
            t += i % 2 == 0 ? dispari[v] : v
        }
        return UInt8(t % 26) + 65 == c[15]
    }
}

// MARK: - Foglio per il consulente

/// Il mese come nel calendario del cedolino: una colonna per giorno, ore in centesimi e sigle.
enum Foglio {
    static let legenda = "Sigle: R riposo, Z giorno senza ore, F festivo, FE ferie, RO ROL, EO ex festività, MA malattia, SW smart working, CH chiusura collettiva, PE permesso da attribuire, AS altra assenza, ?? da chiarire"

    /// 21 minuti = "0,35", come nei cedolini.
    static func cento(_ m: Int) -> String { return String(format: "%.2f", Double(m) / 60).replacingOccurrences(of: ".", with: ",") }

    struct Giorno { var ore = 0, sigle = "", festivo = 0, altri = 0, buono = false }
    static func giorno(_ r: RigaAccessi) -> Giorno {
        var g = Giorno()
        let dom = Regole.indice(r.day) == 6
        g.ore = r.contate ?? 0
        g.festivo = r.festivo
        g.altri = r.fuori - r.festivo
        var v = r.voci.map { $0.1 > 0 ? $0.0 + " " + cento($0.1) : $0.0 }
        if Feste.nome(r.day) != nil, !v.contains("F") { v.append("F") }
        if r.smart { v.insert("SW", at: 0) }
        if r.orario == nil, r.ids.isEmpty { v.insert(dom ? "R" : "Z", at: 0) }
        if r.daChiarire { v.append("??") }
        g.sigle = v.joined(separator: " ")
        g.buono = r.buono
        return g
    }

    static func csv(_ tutte: [RigaAccessi], mese: String, regole: Regole, convalide: [String: Convalida], societa: String?) -> String {
        let mie = tutte.filter { !$0.collab && (societa == nil || $0.societa == societa) }
        var ordine: [String] = []
        for r in mie.sorted(by: { $0.nome.localizedCaseInsensitiveCompare($1.nome) == .orderedAscending }) where !ordine.contains(r.persona) { ordine.append(r.persona) }
        guard let d0 = DateText.iso.date(from: mese + "-01"), let n = Calendar.current.range(of: .day, in: .month, for: d0)?.count else { return "" }
        let giorni = (1...n).map { mese + String(format: "-%02d", $0) }
        let esc = ResocontoWindowController.esc
        func riga(_ a: String, _ b: String, _ c: [String], _ t: String) -> String { return ([esc(a), b] + c + [esc(t)]).joined(separator: ";") }
        var out = [esc("Foglio presenze " + mese + (societa.map { ", " + $0 } ?? "")), "",
                   riga("Persona", "Voce", (1...n).map { String($0) }, "Totale"),
                   riga("", "", giorni.map { Regole.indice($0).map { OrarioPersona.nomiGiorni[$0] } ?? "" }, "")]
        for id in ordine {
            let intero = Cartellino.mese(tutte.filter { !$0.collab }, persona: id, monthPrefix: mese, regole: regole)
            // nei giorni in cui lavorava per un'altra società qui non si scrive niente
            let g = intero.map { r -> Giorno in !r.vuoto && societa != nil && r.societa != societa ? Giorno() : Foglio.giorno(r) }
            guard let nome = intero.first(where: { !$0.vuoto })?.nome, g.count == n else { continue }
            func somma(_ f: (Giorno) -> Int) -> String { let t = g.reduce(0) { $0 + f($1) }; return t > 0 ? cento(t) : "" }
            func celle(_ f: (Giorno) -> Int) -> [String] { return g.map { f($0) > 0 ? cento(f($0)) : "" } }
            var tot: [(String, Int)] = []
            for (i, r) in intero.enumerated() where !g[i].sigle.isEmpty {
                for (k, m) in r.voci where m > 0 { if let j = tot.firstIndex(where: { $0.0 == k }) { tot[j].1 += m } else { tot.append((k, m)) } }
            }
            let v = convalide[id + "|" + mese]
            let vale = v != nil && v?.deleted != true && v?.impronta == Cartellino.impronta(intero)
            out.append(riga(nome, "Ore lavorate", celle { $0.ore }, somma { $0.ore }))
            out.append(riga(regole.codiceFiscale(id), "Giustificativi", g.map { $0.sigle }, tot.map { $0.0 + " " + cento($0.1) }.joined(separator: " ")))
            if g.contains(where: { $0.festivo > 0 }) { out.append(riga("", "Lavoro festivo", celle { $0.festivo }, somma { $0.festivo })) }
            if g.contains(where: { $0.altri > 0 }) { out.append(riga("", "Lavoro in altri giorni non previsti", celle { $0.altri }, somma { $0.altri })) }
            let b = g.filter { $0.buono }.count, bs = zip(g, intero).filter { $0.0.buono && $0.1.smart }.count
            if b > 0 { out.append(riga("", "Buoni pasto", g.map { $0.buono ? "1" : "" }, String(b) + (bs > 0 ? " (di cui \(bs) in smart working)" : ""))) }
            out.append(riga("", vale ? "Convalidato da " + (v?.by ?? "") : "Non convalidato", [], ""))
            out.append("")
        }
        out.append(esc(legenda))
        out.append(esc("Le ore sono contate entro l'orario previsto, con i minuti in tolleranza: entrate e uscite effettive sono nel file Accessi. RO (o EO, per chi non ha ancora ROL) comprende ritardi e uscite anticipate, al minuto. MA, SW, CH, PE e AS sono sigle di Hyper+, da confermare col consulente."))
        return "\u{FEFF}" + out.joined(separator: "\r\n") + "\r\n"
    }
}
