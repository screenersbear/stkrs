// STKRS COMES BACK AS IT WAS after it updates itself (Starky, 2026-12-17). Setup stops the app, so where its window is
// is noted as he leaves it; the new copy, opened with --updated, reads it and never takes the screen from another app.
import AppKit

enum AfterUpdate {
    static let key = "STKRSWindowWas"
    static var updated: Bool { CommandLine.arguments.contains("--updated") }
    static let before = UserDefaults.standard.dictionary(forKey: key) ?? [:] // read once, before anything is noted again

    static var back = false // the small form was put back once

    static func note(open: Bool, front: Bool, small: Bool) {
        UserDefaults.standard.set(["open": open, "front": open && front, "small": small], forKey: key)
    }
}

extension AppDelegate {
    var anyWindowOpen: Bool { window.isVisible || window.isMiniaturized || (compact.panel?.isVisible ?? false) }

    // Every 15 seconds (mac/main.swift); an update waits for two quiet minutes, so this is how he left it.
    func noteWindow() { AfterUpdate.note(open: anyWindowOpen, front: NSApp.isActive, small: compact.on) }

    // The window as it was before the update.
    func comeBack() {
        guard AfterUpdate.before["open"] as? Bool == true else { NSApp.setActivationPolicy(.accessory); return }
        if AfterUpdate.before["front"] as? Bool == true { return showWindow() }
        NSApp.setActivationPolicy(.regular)
        window.orderBack(nil)
    }

    // The small form again, once the page is there.
    func smallAgain() {
        guard AfterUpdate.updated, !AfterUpdate.back, AfterUpdate.before["small"] as? Bool == true else { return }
        AfterUpdate.back = true
        let open = AfterUpdate.before["open"] as? Bool == true
        web.evaluateJavaScript("window.bwCompact && window.bwCompact(true)", completionHandler: nil)
        compact.enter(main: window, web: web)
        if !open { compact.panel?.orderOut(nil) } else if !NSApp.isActive { compact.panel?.orderBack(nil) }
        tellFull()
    }
}
