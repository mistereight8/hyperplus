import Foundation

// Prove del calcolo delle presenze, con date fisse e persone inventate. Scrive "ok" o "FAIL"; il lavoro di CI si ferma se c'è un FAIL.
func provePresenze() {
    func ok(_ c: Bool, _ t: String) { print((c ? "ok   presenze: " : "FAIL presenze: ") + t); fflush(stdout) }
    func eq<T: Equatable>(_ a: T, _ b: T, _ t: String) { ok(a == b, t + (a == b ? "" : " (è \(a), doveva essere \(b))")) }
    func o(_ id: String, _ g: [String], dal: String = "2026-01-01", toll: Int = 0, pausa: Int = 60, passo: Int? = nil) -> OrarioPersona {
        return OrarioPersona(id: id, nome: id, dal: dal, giorni: g, pausa: pausa, tolleranza: toll, passo: passo)
    }
    func t(_ p: String, _ d: String, _ e: String?, _ u: String?, _ ruolo: String? = nil) -> [Punch] {
        return [("entrata", e), ("uscita", u)].compactMap { (k, h) -> Punch? in
            guard let h = h else { return nil }
            var x = Punch(id: p + d + k, persona: p, nome: p, team: "signorotto", kind: k, ts: d + "T" + h + ":00", giorno: d); x.ruolo = ruolo; return x
        }
    }
    func a(_ p: String, _ tipo: String, _ d0: String, _ d1: String, _ h0: String? = nil, _ h1: String? = nil, stato: String = "approvata") -> Absence {
        return Absence(id: tipo + d0 + p, persona: p, nome: p, team: "signorotto", ruolo: nil, tipo: tipo, dal: d0, al: d1, oraDa: h0, oraA: h1, motivo: nil, creata: "2026-01-01T09:00:00", stato: stato)
    }
    let P = "9-13 14-18", piena = [P, P, P, P, P, "", ""]
    /// Un solo giorno: lunedì 2 novembre 2026, se non è detto altro.
    func giorno(_ e: String?, _ u: String?, _ g: [String] = piena, toll: Int = 0, ass: [Absence] = [], d: String = "2026-11-02", passo: Int = 1) -> RigaAccessi? {
        let r = Cartellino.rows(t("p", d, e, u) + t("p", "2026-10-01", "09:00", "18:00"), monthPrefix: String(d.prefix(7)), absences: ass,
                                regole: Regole([o("*", piena, passo: passo), o("p", g, toll: toll)]), oggi: "2026-12-30")
        return r.first { $0.day == d }
    }

    // lettura delle celle
    eq(GiornoOrario.leggi("9-13 14-18"), .orario(GiornoOrario(da: 540, a: 1080, pDa: 780, pA: 840, pausa: 60)), "9-13 14-18")
    eq(GiornoOrario.leggi("9:00–13:00 / 14.00 – 18.00"), GiornoOrario.leggi("9-13 14-18"), "la stessa cosa scritta in un altro modo")
    eq(GiornoOrario.leggi("8:30-12:30"), .orario(GiornoOrario(da: 510, a: 750)), "8:30-12:30")
    for s in ["", "-", "—", "no"] { eq(GiornoOrario.leggi(s), .libero, "«\(s)» vuol dire che non lavora") }
    for s in ["9", "18-9", "9-13 12-18", "9-13 14-18 19-20", "ciao", "9-25", "-9-13"] { eq(GiornoOrario.leggi(s), .errore, "«\(s)» non passa") }
    if case .orario(let g) = GiornoOrario.leggi("8:30-12:30 13:30-17:30") {
        eq(GiornoOrario.leggi(g.testo), .orario(g), "scrivere e rileggere dà lo stesso orario"); eq(g.breve, "8:30-12:30 13:30-17:30", "scrittura breve")
    } else { ok(false, "orario spezzato con le mezz'ore") }
    eq(o("p", ["9-13 14-18", "9-13 14-18", "", "9-13", "9-13", "", ""]).descrizione, "lun-mar 9-13 14-18, gio-ven 9-13", "descrizione dell'orario")
    eq(o("p", piena).minutiSettimana, 2400, "40 ore a settimana")

    // pausa pranzo fissa, persona per persona
    var pp = o("p", ["9-18", "9-18", "9-18", "9-18", "9-13", "", ""])
    eq(pp.pausaScritta, "60", "solo minuti"); pp.fissaPausa((780, 840), minuti: 60)
    eq(pp.pausaScritta, "13-14", "pausa a un'ora fissa"); eq(pp.giornoScritto(0), "9-18", "nel giorno bastano inizio e fine"); eq(pp.giornoScritto(4), "9-13", "la mezza giornata non ha pausa"); eq(pp.minutiSettimana, 2160, "36 ore")
    pp.fissaPausa((780, 810), minuti: 30); eq(pp.pausaScritta, "13-13:30", "mezz'ora"); eq(pp.minutiSettimana, 2280, "38 ore")
    pp.fissaPausa(nil, minuti: 60); eq(pp.pausaScritta, "13-14", "solo i minuti: resta l'inizio")
    pp.fissaPausa(nil, minuti: 0); eq(pp.pausaScritta, "0", "senza pausa"); eq(pp.minutiSettimana, 2400, "40 ore di fila")
    eq(o("p", ["9-13 14-18", "9-13 13:30-17:30", "", "", "", "", ""]).pausaScritta, "varia", "pause diverse nei giorni"); eq(o("p", ["9-13 14-18", "9-13 13:30-17:30", "", "", "", "", ""]).giornoScritto(1), "9-13 13:30-17:30", "e si leggono intere")
    let corto = giorno("08:40", "17:30", ["9-13 13:30-17:30", "", "", "", "", "", ""]); eq(corto?.contate, 480, "mezz'ora di pausa: 9-17:30 sono 8 ore"); eq(corto?.aPermesso, 0, "arrivare prima non cambia niente")

    // giornata piena
    var r = giorno("09:00", "18:00")
    eq(r?.minutes, 480, "9-18 sono 8 ore"); eq(r?.saldo, 0, "saldo zero"); eq(r?.ritardo, 0, "nessun ritardo"); eq(r?.anticipata, 0, "nessuna uscita anticipata"); eq(r?.daChiarire, false, "niente da chiarire")
    r = giorno("09:10", "17:50")
    eq(r?.ritardo, 10, "ritardo di 10"); eq(r?.anticipata, 10, "uscita anticipata di 10"); eq(r?.saldo, -20, "saldo meno 20")
    r = giorno("09:10", "17:50", toll: 15)
    eq(r?.ritardo, 0, "dentro la tolleranza"); eq(r?.saldo, -20, "la tolleranza non regala ore")
    eq(giorno("09:10", "18:00", passo: 15)?.ritardo, 15, "ritardo per quarti d'ora")
    r = giorno("08:45", "18:30")
    eq(r?.ritardo, 0, "in anticipo non è ritardo"); eq(r?.saldo, 30, "i minuti prima dell'orario non contano"); eq(r?.minutes, 510, "si parte dalle 9"); eq(r?.contate, 480, "8 ore")
    r = giorno("09:00", "13:30")
    eq(r?.minutes, 240, "esce a metà pausa: 4 ore"); eq(r?.anticipata, 240, "mancano le 4 del pomeriggio"); eq(r?.saldo, -240, "saldo meno 4 ore")

    // part-time
    r = giorno("09:00", "13:00", ["9-13", "9-13", "", "9-13", "9-13", "", ""])
    eq(r?.minutes, 240, "part-time di 4 ore"); eq(r?.saldo, 0, "part-time in pari"); eq(r?.anticipata, 0, "alle 13 ha finito")
    r = giorno("09:00", "13:00", ["9-13", "9-13", "", "9-13", "9-13", "", ""], d: "2026-11-04")
    eq(r?.previste, 0, "mercoledì non lavora"); eq(r?.saldo, 240, "se viene sono ore in più"); eq(r?.ritardo, nil, "senza ritardi")
    eq(giorno(nil, nil, ["9-13", "9-13", "", "9-13", "9-13", "", ""], d: "2026-11-04") == nil, true, "il giorno libero non è da chiarire")
    eq(giorno("09:00", "13:00", d: "2026-11-07")?.saldo, 240, "sabato: tutto in più")

    // permessi
    r = giorno("11:00", "18:00", ass: [a("p", "permesso", "2026-11-02", "2026-11-02", "09:00", "11:00")])
    eq(r?.ritardo, 0, "il permesso copre il ritardo"); eq(r?.previste, 360, "previste 6 ore"); eq(r?.saldo, 0, "permesso in pari")
    r = giorno("14:00", "18:00", ass: [a("p", "permesso", "2026-11-02", "2026-11-02", "09:00", "13:00")])
    eq(r?.ritardo, 0, "permesso della mattina: la pausa non è ritardo"); eq(r?.saldo, 0, "mezza giornata in pari")
    r = giorno("09:00", "18:00", ass: [a("p", "permesso", "2026-11-02", "2026-11-02", "15:00", "16:00"), a("p", "permesso", "2026-11-02", "2026-11-02", "15:30", "16:30")])
    eq(r?.previste, 390, "permessi sovrapposti contati una volta"); eq(r?.saldo, 0, "permesso a metà giornata in pari")

    // smart working, assenze, giorni vuoti
    r = giorno("08:30", "17:00", ass: [a("p", "smart", "2026-11-02", "2026-11-02")])
    eq(r?.minutes, 450, "smart working: ore timbrate"); eq(r?.saldo, nil, "senza saldo"); eq(r?.ritardo, nil, "senza ritardi"); eq(r?.daChiarire, false, "in regola")
    eq(giorno(nil, nil, ass: [a("p", "smart", "2026-11-02", "2026-11-02")])?.daChiarire, true, "smart working senza timbrature: da chiarire")
    eq(giorno(nil, nil)?.daChiarire, true, "giorno vuoto: da chiarire")
    eq(giorno(nil, nil, ass: [a("p", "ferie", "2026-11-02", "2026-11-06")])?.daChiarire, false, "ferie: spiegato")
    eq(giorno(nil, nil, ass: [a("p", "ferie", "2026-11-02", "2026-11-06", stato: "in attesa")])?.note, "richiesta da decidere: Ferie", "ferie non ancora decise")
    r = giorno("09:00", nil)
    eq(r?.daChiarire, true, "manca l'uscita: da chiarire"); eq(r?.saldo, nil, "giorno incompleto: niente saldo")
    r = giorno("09:00", "18:00", ass: [a("p", "ferie", "2026-11-02", "2026-11-02")])
    eq(r?.saldo, 480, "ha lavorato in ferie: ore in più"); ok(r?.note.contains("da verificare") == true, "e lo segnala")

    // il mese
    let verticale = ["9-13", "9-13", "", "9-13", "9-13", "", ""]
    func mese(_ p: [Punch], _ ass: [Absence] = [], _ m: String, _ reg: [OrarioPersona], oggi: String = "2027-06-30", chiusure: [Closure] = []) -> [RigaAccessi] {
        return Cartellino.rows(p, monthPrefix: m, absences: ass, closures: chiusure, regole: Regole(reg), oggi: oggi)
    }
    let nov = mese(t("p", "2026-11-02", "09:00", "13:00"), [a("p", "ferie", "2026-11-09", "2026-11-15")], "2026-11", [o("p", verticale)])
    eq(nov.filter { $0.giorniTipi == ["Ferie"] }.count, 4, "una settimana di ferie di un part-time sono 4 giorni")
    let dic = mese(t("p", "2026-12-01", "09:00", "18:00"), [], "2026-12", [o("*", piena)], oggi: "2026-12-30")
    eq(dic.filter { $0.assenza == "Immacolata" }.count, 1, "8 dicembre riconosciuto"); eq(dic.first { $0.day == "2026-12-25" }?.daChiarire, false, "Natale non è da chiarire")
    eq(dic.contains { $0.day == "2026-12-30" }, false, "oggi non è ancora da chiarire"); eq(dic.first { $0.day == "2026-12-29" }?.daChiarire, true, "ieri sì")
    eq(dic.first { $0.day == "2026-12-26" } == nil, true, "Santo Stefano di sabato non toglie niente")
    let c = Closure(id: "c", nome: "Ponte", dal: "2026-12-07", al: "2026-12-07", by: "x", at: "2026-01-01T00:00:00")
    eq(mese(t("p", "2026-12-01", "09:00", "18:00"), [], "2026-12", [o("*", piena)], chiusure: [c]).first { $0.day == "2026-12-07" }?.giorniTipi ?? [], ["Chiusura"], "chiusura collettiva")
    eq(mese(t("p", "2026-12-10", "09:00", "18:00"), [], "2026-12", [o("*", piena)]).contains { $0.day < "2026-12-08" }, false, "prima del primo accesso non c'è niente da chiarire")
    eq(mese(t("p", "2026-08-03", "09:00", "18:00"), [], "2026-12", [o("*", piena)]).isEmpty, true, "chi non c'è più da mesi non compare")
    eq(mese(t("x", "2026-12-01", "10:00", "16:00", "collaboratore"), [], "2026-12", [o("*", piena)]).count, 1, "gli esterni non hanno giorni da chiarire")
    let intero = Cartellino.mese(dic, persona: "p", monthPrefix: "2026-12", regole: Regole([o("*", piena)]))
    eq(intero.count, 31, "il mese sullo schermo ha tutti i giorni")
    eq(Cartellino.impronta(intero), Cartellino.impronta(dic), "le righe vuote non cambiano l'impronta")

    let misto = Cartellino.totali(mese(t("p", "2026-11-02", "09:00", "19:00") + t("p", "2026-11-03", "08:00", "17:00"), [a("p", "smart", "2026-11-03", "2026-11-03")], "2026-11", [o("*", piena)]))
    eq(misto.previste - misto.fatte, misto.ritardi + misto.anticipate, "previste meno fatte sono i minuti a permesso, anche con lo smart working"); eq(misto.fatte, 960, "oltre l'orario non si conta"); eq(misto.fuori, 0, "e non compare")
    let sep = Cartellino.totali(mese(t("p", "2026-11-02", "09:00", "19:00") + t("p", "2026-11-03", "09:00", "17:40"), [], "2026-11", [o("*", piena)]).filter { $0.day < "2026-11-04" })
    eq(sep.fatte, 940, "ore contate"); eq(sep.anticipate, 20, "le ore oltre l'orario non coprono quelle che mancano")
    r = giorno("09:20", "18:50")
    eq(r?.ritardo, 20, "ritardo di 20"); eq(r?.contate, 460, "chi si ferma mezz'ora non recupera il ritardo"); eq(giorno("09:10", "17:50", toll: 15)?.contate, 480, "dentro la tolleranza la giornata è piena"); ok(r?.voci.first.map { $0.0 == "RO" && $0.1 == 20 } == true, "contati come permesso")
    r = giorno("09:00", "18:30"); eq(r?.contate, 480, "la mezz'ora in più non si conta"); eq(r?.voci.isEmpty, true, "e non compare")
    eq(giorno("09:00", "13:00", d: "2026-11-07")?.fuori, 240, "il sabato si segna"); eq(giorno("09:00", "13:00", d: "2026-11-07")?.festivo, 0, "ma non è festivo"); eq(giorno("09:00", "13:00", d: "2026-11-07")?.contate, 0, "e non copre le ore dovute")
    eq(giorno("09:00", "18:00", d: "2026-12-08")?.festivo, 480, "festività lavorata: 8 ore di festivo"); eq(giorno("09:00", "18:00", d: "2026-11-08")?.festivo, 480, "domenica lavorata"); eq(giorno("09:00", "18:30", d: "2026-04-27")?.festivo, 510, "patrono: conta tutto")

    // società, buoni pasto, sigle del cedolino
    var con = o("p", ["9-13 14-16", "9-13 14-16", "9-13 14-16", "9-13 14-16", "9-13 14-16", "", ""], dal: "2026-11-01"); con.societa = "superconnective"; con.buono = 240
    var pre = con; pre.dal = "2026-10-01"; pre.societa = nil
    func perm(_ d: String, _ c: String?, _ h0: String, _ h1: String) -> Absence { var x = a("p", "permesso", d, d, h0, h1); x.causale = c; return x }
    let ott = t("p", "2026-10-30", "09:00", "16:00")
    let cal = mese(ott + t("p", "2026-11-02", "09:00", "16:00") + t("p", "2026-11-03", "09:21", "16:00") + t("p", "2026-11-04", "09:00", "14:00") + t("p", "2026-11-05", "09:00", "12:30") + t("p", "2026-11-06", "09:00", "17:00") + t("p", "2026-11-07", "09:00", "14:00") + t("p", "2026-11-09", "09:00", "16:00"),
                   [perm("2026-11-03", "rol", "09:00", "09:21"), perm("2026-11-04", "exfest", "14:00", "16:00"), a("p", "ferie", "2026-11-10", "2026-11-10"), a("p", "smart", "2026-11-09", "2026-11-09")], "2026-11", [o("*", piena), con, pre], oggi: "2026-11-11")
    func g(_ d: Int) -> RigaAccessi? { return cal.first { $0.day == String(format: "2026-11-%02d", d) } }
    eq(g(2)?.previste, 360, "part-time al 75%: 6 ore"); eq(g(2)?.buono, true, "buono con 6 ore"); eq(g(4)?.buono, true, "buono con 4 ore giuste"); eq(g(5)?.buono, false, "3 ore e mezza: niente buono")
    eq(g(7)?.buono, false, "sabato niente buono"); eq(g(10)?.buono, false, "in ferie niente buono"); eq(g(9)?.buono, true, "smart working contato a parte")
    let tb = Cartellino.totali(cal); eq(tb.buoni, 5, "buoni del mese"); eq(tb.buoniSmart, 1, "di cui in smart working")
    eq(g(3)?.voci.first?.0 ?? "", "RO", "ritardo coperto da ROL"); eq(g(3)?.voci.first?.1, 21, "21 minuti"); eq(g(3)?.ritardo, 0, "e non è più ritardo"); eq(g(3)?.saldo, 0, "giorno in pari")
    eq(Foglio.cento(21), "0,35", "21 minuti sono 0,35 ore"); eq(g(4)?.voci.first?.0 ?? "", "EO", "ex festività"); eq(g(10)?.voci.first?.1, 360, "un giorno di ferie sono 6 ore")
    eq(g(2)?.societa ?? "", "Super Connective", "società scelta dall'ufficio")
    eq(mese(ott, [], "2026-10", [o("*", piena), con, pre], oggi: "2026-10-31").first?.societa ?? "", "Signorotto + Partners", "prima della data vale quella di prima")
    let f1 = Foglio.csv(cal, mese: "2026-11", regole: Regole([o("*", piena), con, pre]), convalide: [:], societa: "Super Connective"), rf = f1.components(separatedBy: "\r\n")
    ok(rf.contains { $0.hasPrefix(";Giustificativi;R F;;RO 0,35;EO 2,00;") }, "foglio: sigle come nel cedolino")
    ok(rf.contains { $0.hasPrefix("p;Ore lavorate;;6,00;5,65;4,00;3,50;6,00;;") }, "foglio: ore in centesimi"); ok(rf.contains { $0.hasPrefix(";Lavoro in altri giorni non previsti;;;;;;;5,00;") }, "foglio: il sabato lavorato si segna"); ok(!f1.contains("Lavoro festivo"), "foglio: niente riga se non serve")
    ok(rf.contains { $0.hasPrefix(";Buoni pasto;") && $0.hasSuffix(";5 (di cui 1 in smart working)") }, "foglio: buoni pasto")
    ok(rf.filter { $0.hasPrefix(";") || $0.hasPrefix("p;") }.filter { !$0.contains("onvalidato") }.allSatisfy { $0.components(separatedBy: ";").count == 33 }, "foglio: una colonna per giorno")
    ok(!Foglio.csv(cal, mese: "2026-11", regole: Regole([o("*", piena), con, pre]), convalide: [:], societa: "Altro").contains("Ore lavorate"), "foglio di un'altra società: non c'è")
    var segue = o("z", piena); segue.comeTutti = true; segue.societa = "eightoclock"
    let rs = Regole([o("*", ["8-12", "", "", "", "", "", ""]), segue]); eq(rs.orario("z", "2026-11-02")?.a, 720, "segue l'orario di tutti"); eq(rs.dati("z", "2026-11-02")?.societa ?? "", "eightoclock", "ma la società è la sua")

    // codice fiscale (inventato: è quello d'esempio di Mario Rossi)
    eq(CodiceFiscale.valido("RSSMRA80A01H501U"), true, "codice fiscale giusto"); eq(CodiceFiscale.valido("RSSMRA80A01H501X"), false, "lettera di controllo sbagliata")
    eq(CodiceFiscale.valido(CodiceFiscale.pulito(" rssmra80a01 h501u ")), true, "minuscole e spazi"); eq(CodiceFiscale.valido("RSSMRA80A01"), false, "troppo corto"); eq(CodiceFiscale.valido("àààààà80A01H501U"), false, "lettere accentate")
    let unico = ["9-18", "9-18", "9-18", "9-18", "9-18", "", ""]
    r = giorno("09:00", "14:00", unico); eq(r?.contate, 300, "orario senza pausa scritta: 5 ore fatte sono 5 ore"); eq(r?.aPermesso, 180, "ne mancano 3, la pausa non è assenza")
    r = giorno("14:00", "18:00", unico); eq(r?.contate, 240, "solo pomeriggio: 4 ore"); eq(r?.aPermesso, 240, "ne mancano 4")
    r = giorno("09:10", "18:30", unico); eq(r?.contate, 470, "con dieci minuti di ritardo"); eq(r?.aPermesso, 10, "dieci minuti a permesso")
    var senzaRol = o("p", piena); senzaRol.ritardi = "exfest"
    let eo = mese(t("p", "2026-11-02", "09:15", "18:00"), [], "2026-11", [o("*", piena), senzaRol]).first { $0.day == "2026-11-02" }
    eq(eo?.voci.first?.0 ?? "", "EO", "chi non ha ROL: il ritardo va sulle ex festività"); eq(eo?.voci.first?.1, 15, "15 minuti")
    var conCf = con; conCf.cf = "RSSMRA80A01H501U"
    ok(Foglio.csv(cal, mese: "2026-11", regole: Regole([o("*", piena), conCf, pre]), convalide: [:], societa: "Super Connective").contains("RSSMRA80A01H501U;Giustificativi;"), "foglio: codice fiscale")

    // vale dal
    let cambio = [o("*", piena), o("p", ["9-13", "9-13", "9-13", "9-13", "9-13", "", ""], dal: "2026-11-16")]
    let mezzi = mese(t("p", "2026-11-09", "09:00", "13:00") + t("p", "2026-11-16", "09:00", "13:00"), [], "2026-11", cambio)
    eq(mezzi.first { $0.day == "2026-11-09" }?.saldo, -240, "prima del cambio vale l'orario pieno"); eq(mezzi.first { $0.day == "2026-11-16" }?.saldo, 0, "dopo quello nuovo")
    var torna = o("p", piena, dal: "2026-11-23"); torna.comeTutti = true
    eq(Regole(cambio + [torna]).propria("p", "2026-11-24") == nil, true, "torna all'orario di tutti")
    ok(Cartellino.impronta(mezzi) != Cartellino.impronta(mese(t("p", "2026-11-09", "09:00", "13:00") + t("p", "2026-11-16", "09:05", "13:00"), [], "2026-11", cambio)), "se cambia un orario la convalida decade")

    // senza tabella resta il conto di prima
    let v = mese(t("p", "2026-11-02", "09:00", "18:00") + t("p", "2026-11-03", "09:00", "14:00"), [], "2026-11", [])
    eq(v.first { $0.day == "2026-11-02" }?.minutes, 480, "orario di prima: 8 ore"); eq(v.first { $0.day == "2026-11-03" }?.minutes, 300, "fino a 6 ore la pausa non si toglie")

    // festività
    for (d, n) in [("2026-10-04", "San Francesco"), ("2027-04-27", "San Liberale"), ("2026-04-06", "Lunedì dell'Angelo"), ("2027-03-29", "Lunedì dell'Angelo"), ("2024-04-01", "Lunedì dell'Angelo"), ("2026-06-02", "Festa della Repubblica")] { eq(Feste.nome(d) ?? "", n, d + " è " + n) }
    eq(Feste.nome("2025-10-04") == nil, true, "nel 2025 il 4 ottobre non era festa"); eq(Feste.nome("2026-11-04") == nil, true, "il 4 novembre si lavora")
    eq(HTDates.holidays(2027, extra: []).contains("2027-04-10"), true, "lo strumento Date conosce il 4 ottobre")

    // Excel e firme
    let csv = ResocontoWindowController.csv(nov, mese: "2026-11", regole: Regole([o("p", verticale)]), convalide: [:])
    ok(csv.contains("Ferie 4 gg") && csv.contains("Totale p") && csv.contains("non convalidato") && csv.contains("DA CHIARIRE"), "Excel: totali, ferie, da chiarire")
    let righeCsv = csv.components(separatedBy: "\r\n"), testa = righeCsv.first { $0.hasPrefix("Società;") } ?? ""
    ok(righeCsv.filter { $0.contains(";p;") || $0.contains("Totale p") }.allSatisfy { $0.components(separatedBy: ";").count == testa.components(separatedBy: ";").count }, "Excel: ogni riga ha tutte le colonne")
    var due = mese(t("p", "2026-11-02", "09:00", "18:00") + t("q", "2026-11-02", "09:00", "18:00").map { (x: Punch) -> Punch in var y = x; y.team = "altro"; return y }, [], "2026-11", [o("*", piena)])
    eq(Set(due.map { $0.societa }).count, 2, "ogni riga sa di quale società è")
    due = due.filter { $0.persona == "q" }
    let sola = ResocontoWindowController.csv(due, mese: "2026-11", regole: Regole([o("*", piena)]), convalide: [:], societa: "Altro")
    ok(sola.contains("Altro, accessi 2026-11") && sola.contains("Totale q") && !sola.contains("Totale p"), "Excel di una società: solo le sue persone")
    eq(ResocontoWindowController.nomeFile("Eight o’clock + Co."), "Eight o clock Co", "nome di file pulito")
    eq(o("p", piena).verified, false, "un orario senza firma non è accettato")
    let falsa = OrarioPersona(id: "p", nome: "p", dal: "2026-01-01", giorni: piena, pausa: 60, tolleranza: 0, by: "io", at: "2026-01-01T00:00:00", sig: Data(repeating: 7, count: 70).base64EncodedString())
    eq(falsa.verified, false, "né uno con la firma inventata")
    eq(Cartellino.segno(-135), "−2:15", "saldo scritto bene")
}
