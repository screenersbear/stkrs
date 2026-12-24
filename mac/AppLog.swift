// WHAT HAPPENED TO STKRS, kept in Application Support/stkrs/logs (Dec 23: it had closed overnight twice and nothing
// said when or why). app.log: each time it opens and each time it quits, and why. engine.log is kept across restarts too.
import AppKit

enum AppLog {
    static let dir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/stkrs/logs").path
    static let most = 1_000_000 // a log over this many bytes starts again, the old one kept as <name>.old.log

    // The log at path, opened at its end to write to (started again when it grew too big).
    static func keep(_ path: String) -> FileHandle? {
        try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
        let size = (try? FileManager.default.attributesOfItem(atPath: path)[.size] as? Int) ?? 0
        if size > most {
            let old = path.replacingOccurrences(of: ".log", with: ".old.log")
            try? FileManager.default.removeItem(atPath: old)
            try? FileManager.default.moveItem(atPath: path, toPath: old)
        }
        if !FileManager.default.fileExists(atPath: path) { FileManager.default.createFile(atPath: path, contents: nil) }
        let handle = FileHandle(forWritingAtPath: path)
        handle?.seekToEndOfFile()
        return handle
    }

    static func line(_ words: String) {
        guard let handle = keep("\(dir)/app.log") else { return }
        handle.write(Data("\(ISO8601DateFormatter().string(from: Date())) \(words)\n".utf8))
        try? handle.close()
    }

    // A stop signal (Setup stops the app this way to update it; so would another program) is noted, then STKRS quits as
    // it always does, so the engine stops with it.
    static var signals: [DispatchSourceSignal] = []
    static func noteSignals() {
        for (number, name) in [(SIGTERM, "SIGTERM"), (SIGINT, "SIGINT"), (SIGHUP, "SIGHUP")] {
            signal(number, SIG_IGN)
            let source = DispatchSource.makeSignalSource(signal: number, queue: .main)
            source.setEventHandler {
                quitWhy = "stopped by \(name) (Setup does this to update it; otherwise another program)"
                MenuBar.quitting = true
                NSApp.terminate(nil)
                DispatchQueue.global().asyncAfter(deadline: .now() + 5) { exit(0) } // never left running half stopped
            }
            source.resume()
            signals.append(source)
        }
    }
    static var quitWhy = ""
}
