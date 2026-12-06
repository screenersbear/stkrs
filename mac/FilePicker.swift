// The Mac's file picker for the page (Starky, 2026-12-05: pressing "Google Keep notes" opened nothing). A web view
// only shows a picker for <input type="file"> when the app answers WebKit's ask, so this answers it with the Mac's own
// Open panel: several files at once where the page allows it (Cmd-A picks every note in the Keep folder).
import AppKit
import WebKit

extension AppDelegate: WKUIDelegate {
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.message = parameters.allowsMultipleSelection
            ? "Open the Keep folder from Google Takeout, press Command-A to pick every note, then Open."
            : "Pick a file."
        panel.prompt = "Open"
        guard let window = webView.window else {
            completionHandler(panel.runModal() == .OK ? panel.urls : nil)
            return
        }
        panel.beginSheetModal(for: window) { answer in
            completionHandler(answer == .OK ? panel.urls : nil)
        }
    }
}
