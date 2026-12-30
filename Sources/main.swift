import Cocoa
import UserNotifications

final class AppDelegate: NSObject, NSApplicationDelegate, UNUserNotificationCenterDelegate {
    private var status: StatusController?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let crashedAt = StartGuard.begin()
        Guardia.start()
        Aspetto.applica()
        buildMainMenu()
        StartGuard.run("avvio") { AppCore.shared.start() }
        StartGuard.run("icona") { status = StatusController() }
        StartGuard.run("consegne") { _ = Handoff.shared }
        if let step = crashedAt {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
                let a = NSAlert()
                a.messageText = "L'ultima volta Hyper+ si è chiuso da solo"
                a.informativeText = "È successo durante: \"" + step + "\". Da ora quel passaggio viene saltato, così l'app resta aperta. "
                    + "Se lo segnali, si corregge: il dettaglio è in ~/Library/Application Support/Hyperplus."
                a.addButton(withTitle: "OK")
                NSApp.activate(ignoringOtherApps: true)
                a.runModal()
            }
        }

        let center = UNUserNotificationCenter.current()
        center.delegate = self
        center.requestAuthorization(options: [.alert, .sound]) { _, _ in }
        let open = UNNotificationAction(identifier: "open", title: "Apri", options: [.foreground])
        let reveal = UNNotificationAction(identifier: "reveal", title: "Mostra nel Finder", options: [.foreground])
        center.setNotificationCategories([UNNotificationCategory(identifier: "FILE", actions: [open, reveal],
                                                                 intentIdentifiers: [], options: [])])

        // Avvio automatico: attivo di default al primo avvio; il percorso dell'app viene aggiornato a ogni avvio.
        let store = AppCore.shared.store
        if store.settings.loginSetupDone != true {
            LoginItem.setEnabled(true)
            store.settings.loginSetupDone = true
            store.save()
        } else if LoginItem.isEnabled {
            LoginItem.setEnabled(true)
        }
    }

    func applicationWillTerminate(_ notification: Notification) {
        AppCore.shared.store.flushNow()
        Guardia.leaving()
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        ChatWindowController.shared.show(convKey: nil)
        return true
    }

    // Notifiche visibili anche con l'app in primo piano
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                            willPresent notification: UNNotification,
                                            withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.alert, .sound])
    }

    // Clic sulla notifica: apre la conversazione
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                            didReceive response: UNNotificationResponse,
                                            withCompletionHandler completionHandler: @escaping () -> Void) {
        let info = response.notification.request.content.userInfo
        let key = info["conv"] as? String
        let path = info["file"] as? String
        let win = info["window"] as? String
        let action = response.actionIdentifier
        DispatchQueue.main.async {
            if win == "pratiche" {
                RecordWindowController.pratiche.show()
            } else if win == "todo" {
                RecordWindowController.todo.show()
            } else if let p = path, action == "reveal" || action == "open" || action == UNNotificationDefaultActionIdentifier {
                let url = URL(fileURLWithPath: p)
                if action == "open" {
                    NSWorkspace.shared.open(url)
                } else {
                    NSWorkspace.shared.activateFileViewerSelecting([url])
                }
            } else {
                ChatWindowController.shared.show(convKey: key)
            }
        }
        completionHandler()
    }

    /// Menu Modifica: serve per copia/incolla nei campi di testo (l'app non ha icona nel Dock).
    private func buildMainMenu() {
        let main = NSMenu()

        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Chiudi finestra", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        appMenu.addItem(withTitle: "Esci da Hyper+", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu

        let editItem = NSMenuItem()
        main.addItem(editItem)
        let edit = NSMenu(title: "Modifica")
        edit.addItem(withTitle: "Annulla", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Ripeti", action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(NSMenuItem.separator())
        edit.addItem(withTitle: "Taglia", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copia", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Incolla", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Seleziona tutto", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit

        NSApp.mainMenu = main
    }
}

Guardia.runIfAsked()

let app = NSApplication.shared
let appDelegate = AppDelegate()
app.delegate = appDelegate
app.setActivationPolicy(.accessory)
app.run()
