// Starts STKRS' engine (bin/stkrs-engine.mjs, run with Node, on this Mac only) and keeps it running: if it ever stops
// by itself it is started again a few seconds later, so the window never stays empty.
import Foundation

final class Engine {
    private var process: Process?
    private var stopping = false
    private(set) var address: URL?
    private(set) var token = ""
    var onReady: ((URL) -> Void)?

    private let home = FileManager.default.homeDirectoryForCurrentUser.path

    // Node: the first of these that exists.
    private func node() -> String? {
        ["\(home)/.local/node/bin", "/opt/homebrew/bin", "/usr/local/bin"].map { "\($0)/node" }
            .first { FileManager.default.isExecutableFile(atPath: $0) }
    }

    // The engine and the screens live in Application Support, not in the app, so updates never change the app itself
    // (and macOS keeps what it allowed it).
    var script: String { "\(home)/Library/Application Support/stkrs/app/bin/stkrs-engine.mjs" }
    var ready: Bool { node() != nil && FileManager.default.fileExists(atPath: script) }

    func start() {
        guard let node = node(), FileManager.default.fileExists(atPath: script) else { return }
        let process = Process()
        process.executableURL = URL(fileURLWithPath: node)
        process.arguments = [script, "--app"]
        let logDir = "\(home)/Library/Application Support/stkrs/logs"
        try? FileManager.default.createDirectory(atPath: logDir, withIntermediateDirectories: true)
        process.standardError = AppLog.keep("\(logDir)/engine.log") // kept across restarts (Dec 23: each start wiped it)
        let out = Pipe()
        process.standardOutput = out
        var buffer = ""
        out.fileHandleForReading.readabilityHandler = { [weak self] handle in
            guard let text = String(data: handle.availableData, encoding: .utf8) else { return }
            buffer += text
            guard let line = buffer.split(separator: "\n").first(where: { $0.hasPrefix("READY ") }),
                  let url = URL(string: String(line.dropFirst(6))) else { return }
            handle.readabilityHandler = nil
            let key = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first { $0.name == "k" }?.value ?? ""
            DispatchQueue.main.async {
                self?.address = url
                self?.token = key
                self?.onReady?(url)
            }
        }
        process.terminationHandler = { [weak self] _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                guard let self, !self.stopping else { return }
                self.start()
            }
        }
        do { try process.run(); self.process = process } catch {}
    }

    // Asks the engine one of its answers, with the key.
    func get(_ path: String, done: @escaping ([String: Any]) -> Void) {
        call("GET", path, nil, done: done)
    }

    func post(_ path: String, _ body: [String: Any], done: @escaping ([String: Any]) -> Void = { _ in }) {
        call("POST", path, body, done: done)
    }

    private func call(_ method: String, _ path: String, _ body: [String: Any]?, done: @escaping ([String: Any]) -> Void) {
        guard let address, let url = URL(string: path, relativeTo: address) else { return }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 120
        request.setValue(token, forHTTPHeaderField: "x-bw-token")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "content-type")
            request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        }
        URLSession.shared.dataTask(with: request) { data, _, _ in
            let answer = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any] ?? [:]
            DispatchQueue.main.async { done(answer) }
        }.resume()
    }

    func stop() {
        stopping = true
        process?.terminate()
    }
}
