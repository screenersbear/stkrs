// STKRS, the Mac app: a window with the wall (every loose scrap, stuck up by shelf), a menu bar icon that is always there, and
// Control-Option-N from any app to jot. Closing the window keeps it running in the menu bar, so the phone's scraps keep
// arriving; Cmd-Q, Option-Q, the Dock's Quit and the menu bar's Quit all quit it. Built by Setup.command with swiftc (no Xcode project).
import AppKit
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate {
    let engine = Engine()
    let menuBar = MenuBar()
    let bridge = Bridge()
    let compact = CompactMode()
    var window: NSWindow!
    var web: WKWebView!
    var timer: Timer?
    var hotkey: Hotkey?

    func applicationDidFinishLaunching(_ note: Notification) {
        if CommandLine.arguments.count > 2, CommandLine.arguments[1] == "--make-icon" {
            Glyph.writeIconset(to: CommandLine.arguments[2])
            exit(0)
        }
        AppLog.line(AfterUpdate.updated ? "opened after an update" : "opened")
        AppLog.noteSignals()
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.willPowerOffNotification, object: nil, queue: .main) { _ in
            AppDelegate.poweringOff = true
        }
        makeWindow()
        makeMainMenu()
        watchOptionQ()
        menuBar.firstRunLogin()
        menuBar.onOpen = { [weak self] in self?.showWindow() }
        menuBar.onCapture = { [weak self] in self?.capture() }
        menuBar.onCompact = { [weak self] in self?.pageCompact(!(self?.compact.on ?? false)) }
        hotkey = Hotkey { [weak self] in self?.capture() }
        engine.onReady = { [weak self] url in
            guard let self else { return }
            self.web.load(URLRequest(url: url))
            self.refresh()
        }
        guard engine.ready else { return missing() }
        engine.start()
        timer = Timer.scheduledTimer(withTimeInterval: 15, repeats: true) { [weak self] _ in self?.refresh(); self?.noteWindow() }
        // Started by the Mac at login: only the menu bar icon (scraps sync quietly). Opened by hand: the window.
        let event = NSAppleEventManager.shared().currentAppleEvent
        let atLogin = event?.paramDescriptor(forKeyword: keyAEPropData)?.enumCodeValue == keyAELaunchedAsLogInItem
        _ = AfterUpdate.before
        if AfterUpdate.updated { comeBack() } else if atLogin { NSApp.setActivationPolicy(.accessory) } else { showWindow() }
    }

    func makeWindow() {
        window = MainWindow(size: NSSize(width: 1180, height: 820))
        window.title = "STKRS"
        window.minSize = NSSize(width: 340, height: 380)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.center()
        window.setFrameAutosaveName("STKRSWindow")
        WindowPlace.pullOn(window)
        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [weak self] _ in
            if let window = self?.window { WindowPlace.pullOn(window) }
        }
        let config = WKWebViewConfiguration()
        config.userContentController.add(bridge, name: "stkrs")
        bridge.onWindow = { [weak self] what, pressed in self?.windowAction(what, in: pressed) }
        bridge.onCompact = { [weak self] on in
            guard let self else { return }
            if on { self.compact.enter(main: self.window, web: self.web) } else { self.compact.leave(main: self.window, web: self.web) }
            self.tellFull()
        }
        compact.onClose = { [weak self] in self?.closeSmall() }
        let framed = FramedWeb(frame: .zero, configuration: config)
        framed.onResized = { [weak self] resized, before in self?.resized(resized, from: before) }
        framed.navigationDelegate = self
        framed.uiDelegate = self // the file picker (mac/FilePicker.swift)
        web = framed
        web.setValue(false, forKey: "drawsBackground")
        WindowForm.round(web, full: false)
        window.contentView = web
        TextSize.apply(TextSize.start(for: window.screen ?? NSScreen.main), to: web, keep: false)
    }

    // The menu bar item and the shortcut: the page switches (it keeps its own record), then tells the app.
    func pageCompact(_ on: Bool) {
        showWindow()
        web.evaluateJavaScript("window.bwCompact && window.bwCompact(\(on))", completionHandler: nil)
        if on { compact.enter(main: window, web: web) } else { compact.leave(main: window, web: web) }
        tellFull()
    }

    @objc func showWindow() {
        NSApp.setActivationPolicy(.regular)
        if compact.on { compact.panel?.orderFrontRegardless(); NSApp.activate(ignoringOtherApps: true); return }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    // The shortcut and New scrap: the window (or the small form) comes forward with the jot box ready.
    func capture() {
        showWindow()
        web.evaluateJavaScript("window.bwCapture && window.bwCapture()", completionHandler: nil)
    }

    func refresh() { engine.get("/api/status") { [weak self] status in if !status.isEmpty { self?.menuBar.update(status) } } }

    // Closing the window leaves only the menu bar icon (no Dock icon).
    func windowWillClose(_ note: Notification) { NSApp.setActivationPolicy(.accessory) }
    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { false }
    func applicationShouldHandleReopen(_ app: NSApplication, hasVisibleWindows: Bool) -> Bool { showWindow(); return true }
    func applicationWillTerminate(_ note: Notification) { AppLog.line("quit: \(quitWhy())"); engine.stop() }

    func quitWhy() -> String {
        if !AppLog.quitWhy.isEmpty { return AppLog.quitWhy }
        if AppDelegate.poweringOff { return "the Mac is restarting, shutting down or logging out" }
        if MenuBar.quitting { return "he chose Quit" }
        return "Quit from the Dock"
    }

    // He can always quit: Cmd-Q, Option-Q, the Dock's Quit and the menu bar's Quit all quit STKRS (Starky,
    // 2026-12-02). Closing the window (Cmd-W or its red button) is what keeps STKRS in the menu bar. Only another
    // program asking it to quit closes the window instead; a restart, shut down or log out still quits, and so does
    // Setup when it updates STKRS (it stops the app directly).
    func applicationShouldTerminate(_ app: NSApplication) -> NSApplication.TerminateReply {
        if MenuBar.quitting || AppDelegate.poweringOff || askedByHimOrTheDock() { return .terminateNow }
        noteQuitAsk()
        window?.close()
        return .terminateCancel
    }
    static var poweringOff = false

    // True when the quit comes from him: a key in STKRS itself (no Apple Event behind it) or the Dock's Quit.
    func askedByHimOrTheDock() -> Bool {
        let pid = NSAppleEventManager.shared().currentAppleEvent?.attributeDescriptor(forKeyword: keySenderPIDAttr)?.int32Value ?? 0
        if pid <= 0 || pid == ProcessInfo.processInfo.processIdentifier { return true }
        return NSRunningApplication(processIdentifier: pid)?.bundleIdentifier == "com.apple.dock"
    }

    // Option-Q quits too (Cmd-Q is the menu's). Only while STKRS is the app in front, like any shortcut.
    func watchOptionQ() {
        _ = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { event in
            let mods = event.modifierFlags.intersection(.deviceIndependentFlagsMask).subtracting([.capsLock, .numericPad, .function])
            if mods == [.option] && event.keyCode == 12 { AppLog.quitWhy = "he pressed Option-Q"; MenuBar.quitting = true; NSApp.terminate(nil); return nil } // 12: the Q key
            return event
        }
    }

    // Who asked STKRS to quit (another program's Apple Event), kept in logs/quit-asks.log.
    func noteQuitAsk() {
        let pid = NSAppleEventManager.shared().currentAppleEvent?.attributeDescriptor(forKeyword: keySenderPIDAttr)?.int32Value ?? 0
        let who = NSRunningApplication(processIdentifier: pid)?.localizedName ?? "process \(pid)"
        let line = "\(ISO8601DateFormatter().string(from: Date())) asked to quit by \(who); kept running in the menu bar\n"
        let file = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/stkrs/logs/quit-asks.log")
        if let handle = try? FileHandle(forWritingTo: file) { handle.seekToEndOfFile(); handle.write(Data(line.utf8)); try? handle.close() }
        else { try? line.write(to: file, atomically: true, encoding: .utf8) }
    }

    func missing() {
        let alert = NSAlert()
        alert.messageText = "STKRS needs Node and its engine"
        alert.informativeText = "Double-click Setup in the stkrs folder, then open STKRS again."
        alert.runModal()
        NSApp.terminate(nil)
    }

    @objc func quitApp() { AppLog.quitWhy = "he pressed Cmd-Q or chose Quit in the STKRS menu"; MenuBar.quitting = true; NSApp.terminate(nil) }

    func makeMainMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Close Window (STKRS stays in the menu bar)", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Quit STKRS", action: #selector(quitApp), keyEquivalent: "q").target = self
        appItem.submenu = appMenu
        let editItem = NSMenuItem()
        main.addItem(editItem)
        let edit = NSMenu(title: "Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit
        main.addItem(TextSize.menu(target: self, bigger: #selector(biggerText), smaller: #selector(smallerText), usual: #selector(usualText)))
        let windowItem = NSMenuItem()
        main.addItem(windowItem)
        let windowMenu = NSMenu(title: "Window")
        windowMenu.addItem(withTitle: "Close", action: #selector(closeFront), keyEquivalent: "w").target = self
        windowMenu.addItem(withTitle: "Minimize", action: #selector(minimizeFront), keyEquivalent: "m").target = self
        let full = windowMenu.addItem(withTitle: "Enter Full Screen", action: #selector(fullFront), keyEquivalent: "f")
        full.keyEquivalentModifierMask = [.control, .command]
        full.target = self
        windowItem.submenu = windowMenu
        NSApp.windowsMenu = windowMenu
        NSApp.mainMenu = main
    }
    @objc func closeFront() { windowAction("close", in: NSApp.keyWindow) }
    @objc func minimizeFront() { windowAction("hide", in: NSApp.keyWindow) }
    @objc func fullFront() { fullScreen() }
}

// The page finished loading: tell it whether it is full screen.
extension AppDelegate: WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { tellFull(); smallAgain() }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
