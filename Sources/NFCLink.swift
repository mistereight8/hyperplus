import Foundation
import Network

/// Collegamento della partita di Nutria Fight Club tra due Mac: UDP su rete locale, trovato con Bonjour.
/// Il giocatore 2 pubblica il servizio della partita, il giocatore 1 si collega. Non dipende dal resto di Hyper+.
final class NFCLink {
    static let serviceType = "_hpnfc._udp"
    var onMessage: (([String: Any]) -> Void)?
    var onFail: ((String) -> Void)?
    private let q = DispatchQueue(label: "hp.nfc.link")
    private var listener: NWListener?
    private var conn: NWConnection?
    private var name = ""
    private var closed = false
    private var connectTries = 0

    /// Giocatore 2: pubblica il servizio della partita e aspetta il primo pacchetto del giocatore 1.
    func listen(_ match: String) {
        name = match
        guard let l = try? NWListener(using: .udp) else { onFail?("Non riesco ad aprire la partita su questo Mac."); return }
        l.service = NWListener.Service(name: "nfc-" + match, type: NFCLink.serviceType)
        l.newConnectionHandler = { [weak self] c in
            guard let self = self, !self.closed else { c.cancel(); return }
            c.start(queue: self.q)
            self.receive(c)                       // diventa il collegamento buono al primo messaggio valido
        }
        l.stateUpdateHandler = { [weak self] st in
            if case .failed(let e) = st { self?.onFail?("Partita non avviata: " + e.localizedDescription) }
        }
        listener = l
        l.start(queue: q)
    }

    /// Giocatore 1: si collega al servizio della partita; riprova finché il giocatore 2 non è pronto (al massimo 30 s).
    func connect(_ match: String) {
        name = match
        q.async { self.attempt() }
    }
    private func attempt() {
        guard !closed else { return }
        connectTries += 1
        let c = NWConnection(to: .service(name: "nfc-" + name, type: NFCLink.serviceType, domain: "local.", interface: nil), using: .udp)
        c.stateUpdateHandler = { [weak self, weak c] st in
            guard let self = self, let c = c, self.conn === c else { return }
            switch st {
            case .failed, .waiting:
                self.conn = nil
                c.cancel()
                if self.connectTries < 30 { self.q.asyncAfter(deadline: .now() + 1) { self.attempt() } }
                else { self.onFail?("Non riesco a collegarmi al Mac dell'avversario.") }
            default: break
            }
        }
        conn = c
        c.start(queue: q)
        receive(c)
    }
    private func receive(_ c: NWConnection) {
        c.receiveMessage { [weak self, weak c] data, _, _, err in
            guard let self = self, let c = c, !self.closed else { return }
            if let d = data, let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] {
                // il giocatore 1 può aver riaperto il collegamento: vale sempre l'ultimo da cui arriva qualcosa
                if self.listener != nil, self.conn !== c { let old = self.conn; self.conn = c; old?.cancel() }
                DispatchQueue.main.async { self.onMessage?(o) }
            }
            if err == nil { self.receive(c) }
        }
    }

    func send(_ o: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: o) else { return }
        q.async { self.conn?.send(content: d, completion: .contentProcessed { _ in }) }
    }

    func close() {
        q.async {
            self.closed = true
            self.conn?.cancel(); self.conn = nil
            self.listener?.cancel(); self.listener = nil
        }
    }
}
