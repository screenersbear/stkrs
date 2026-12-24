// The menu bar icon and its short list: how sync is doing on top, then New scrap (also Control-Option-N from any app),
// Open STKRS, Small window, Open at login and Quit. Quit is here too (and Cmd-Q, Option-Q, the Dock): closing the window keeps STKRS
// running, so the phone's scraps keep landing in the notes folder and the shortcut always works.
import AppKit
import ServiceManagement

final class MenuBar: NSObject, NSMenuDelegate {
    private let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
    private let menu = NSMenu()
    private var open = false
    private var line = "Starting"
    private var update = "" // what there is to say about updates (engine/logic/update.mjs), usually nothing

    var onOpen: (() -> Void)?
    var onCapture: (() -> Void)?
    var onCompact: (() -> Void)?

    override init() {
        super.init()
        item.button?.image = Glyph.menuBar(trouble: false)
        item.button?.toolTip = "STKRS"
        menu.delegate = self
        menu.autoenablesItems = false
        item.menu = menu
        build()
    }

    // status: { line, error } from /api/status.
    func update(_ status: [String: Any]) {
        line = status["line"] as? String ?? line
        update = status["update"] as? String ?? ""
        let trouble = !((status["error"] as? String) ?? "").isEmpty
        item.button?.image = Glyph.menuBar(trouble: trouble)
        if !open { build() } // never change the list under his pointer
    }

    func menuWillOpen(_ menu: NSMenu) { open = true }
    func menuDidClose(_ menu: NSMenu) { open = false; build() }

    private func action(_ title: String, _ selector: Selector, key: String = "") -> NSMenuItem {
        let row = NSMenuItem(title: title, action: selector, keyEquivalent: key)
        row.target = self
        return row
    }

    private func build() {
        menu.removeAllItems()
        let top = NSMenuItem(title: line, action: nil, keyEquivalent: "")
        top.isEnabled = false
        menu.addItem(top)
        if !update.isEmpty {
            let row = NSMenuItem(title: update, action: nil, keyEquivalent: "")
            row.isEnabled = false
            menu.addItem(row)
        }
        menu.addItem(.separator())
        let jot = action("New scrap", #selector(capture), key: "n")
        jot.keyEquivalentModifierMask = [.control, .option]
        menu.addItem(jot)
        menu.addItem(action("Open STKRS", #selector(showApp)))
        menu.addItem(action("Small window", #selector(toggleCompact)))
        menu.addItem(.separator())
        let login = action("Open at login", #selector(toggleLogin))
        login.state = MenuBar.loginOn ? .on : .off
        menu.addItem(login)
        menu.addItem(action("Quit STKRS", #selector(quitNow), key: "q"))
    }

    static var quitting = false
    @objc private func quitNow() { AppLog.quitWhy = "he chose Quit in the menu bar"; MenuBar.quitting = true; NSApp.terminate(nil) }
    @objc private func showApp() { onOpen?() }
    @objc private func capture() { onCapture?() }
    @objc private func toggleCompact() { onCompact?() }

    // The very first run adds STKRS to the login items; after that this menu line turns it on and off. The key changed
    // with the rename to STKRS (2026-12-02), so the renamed app asks once more and the login item points at STKRS.app.
    func firstRunLogin() {
        guard !UserDefaults.standard.bool(forKey: "askedLoginSTKRS") else { return }
        UserDefaults.standard.set(true, forKey: "askedLoginSTKRS")
        try? SMAppService.mainApp.register()
        build()
    }

    static var loginOn: Bool { SMAppService.mainApp.status == .enabled }
    @objc private func toggleLogin() {
        if MenuBar.loginOn { try? SMAppService.mainApp.unregister() } else { try? SMAppService.mainApp.register() }
        build()
    }
}
