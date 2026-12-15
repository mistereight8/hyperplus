import Cocoa
import Quartz

// Peek: barra spaziatrice (con il campo di scrittura vuoto) = anteprima Quick Look di tutti gli allegati
// della conversazione, anche di settimane prima; frecce per scorrerli, spazio o Esc per chiudere.

final class PeekController: NSObject, QLPreviewPanelDataSource, QLPreviewPanelDelegate {
    static let shared = PeekController()
    private(set) var items: [URL] = []

    /// Apre (o chiude, se è già aperta) l'anteprima a partire dall'allegato indicato.
    func toggle(_ urls: [URL], at i: Int) {
        guard let p = QLPreviewPanel.shared() else { return }
        if p.isVisible { p.orderOut(nil); return }
        guard !urls.isEmpty else { NSSound.beep(); return }
        items = urls
        p.makeKeyAndOrderFront(nil)
        p.reloadData()
        p.currentPreviewItemIndex = max(0, min(i, urls.count - 1))
    }

    func numberOfPreviewItems(in panel: QLPreviewPanel!) -> Int { return items.count }

    func previewPanel(_ panel: QLPreviewPanel!, previewItemAt index: Int) -> QLPreviewItem! {
        return items[index] as NSURL
    }
}
