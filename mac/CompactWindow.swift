// The small form: the same page in a small window of its own (the jot box and the newest scraps), for
// catching a thought without the full window. The web view moves over and back, so nothing reloads.
import AppKit
import WebKit

final class CompactWindow: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

final class CompactMode: NSObject, NSWindowDelegate {
    static let placeKey = "STKRSSmallForm"
    static let size = NSSize(width: 380, height: 620)
    private(set) var on = false
    private(set) var panel: CompactWindow?
    var corner: NSPoint? // the window was shrunk into it: its top left goes here
    var onClose: (() -> Void)?

    func windowDidMove(_ notification: Notification) { remember() }
    func windowDidResize(_ notification: Notification) { remember() }
    private func remember() {
        guard let panel, panel.isVisible else { return }
        UserDefaults.standard.set(NSStringFromRect(panel.frame), forKey: CompactMode.placeKey)
    }

    private func make() -> CompactWindow {
        let made = CompactWindow(contentRect: NSRect(origin: .zero, size: CompactMode.size),
                                 styleMask: [.borderless, .resizable], backing: .buffered, defer: false)
        made.title = "STKRS"
        made.isOpaque = false
        made.backgroundColor = .clear
        made.hasShadow = true
        made.minSize = NSSize(width: 320, height: 380)
        // An ordinary window, not one that floats over other apps (Starky, 2026-12-14: only the REF app and Mother's
        // floating head stay on top in their small form). It goes behind other apps like any window.
        made.isFloatingPanel = false
        made.level = .normal
        made.hidesOnDeactivate = false
        made.isReleasedWhenClosed = false
        made.delegate = self
        return made
    }

    // Its saved place when it is still on a screen and small, else at the window's top left.
    private func place(_ panel: CompactWindow, near main: NSWindow) {
        let saved = UserDefaults.standard.string(forKey: CompactMode.placeKey).map(NSRectFromString)
        var frame = NSRect(origin: .zero, size: CompactMode.size)
        if let saved, saved.width > 0, saved.width < WindowForm.shrink.width { frame.size = saved.size }
        let top = corner ?? saved.map { NSPoint(x: $0.minX, y: $0.maxY) } ?? NSPoint(x: main.frame.minX, y: main.frame.maxY)
        frame.origin = NSPoint(x: top.x, y: top.y - frame.height)
        panel.setFrame(frame, display: false)
        WindowPlace.pullOn(panel)
        corner = nil
    }

    func enter(main: NSWindow, web: WKWebView) {
        guard !on else { panel?.orderFrontRegardless(); return }
        if main.styleMask.contains(.fullScreen) { main.toggleFullScreen(nil) }
        on = true
        let panel = self.panel ?? make()
        self.panel = panel
        place(panel, near: main)
        main.contentView = NSView()
        panel.contentView = web
        WindowForm.round(web, full: false)
        panel.orderFrontRegardless()
        if NSApp.isActive { panel.makeKey() }
        main.orderOut(nil)
    }

    func leave(main: NSWindow, web: WKWebView) {
        guard on, let panel else { return }
        on = false
        remember()
        panel.contentView = NSView()
        main.contentView = web
        NSApp.setActivationPolicy(.regular)
        main.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        panel.orderOut(nil)
    }

    func windowShouldClose(_ sender: NSWindow) -> Bool { onClose?(); return false }
}
