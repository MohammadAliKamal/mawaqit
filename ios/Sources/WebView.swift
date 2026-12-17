import SwiftUI
import UIKit
import WebKit

struct ContentView: View {
    var body: some View {
        WebView()
            .ignoresSafeArea(edges: .bottom)
    }
}

// WKWebView subclass that forwards the VoiceOver two-finger scrub (escape/Z)
// gesture into the web app, so it can navigate back one level.
final class MqWebView: WKWebView {
    var handlesDatePaging = true
    var handlesInnerBack = false
    // VoiceOver three-finger swipe. The direction is the way the fingers moved;
    // the page decides which day that means from the app language.
    override func accessibilityScroll(_ direction: UIAccessibilityScrollDirection) -> Bool {
        guard handlesDatePaging else { return super.accessibilityScroll(direction) }
        var d: String?
        switch direction {
        case .left: d = "left"
        case .right: d = "right"
        case .next: d = "next"
        case .previous: d = "prev"
        default: d = nil
        }
        guard let dir = d else { return super.accessibilityScroll(direction) }
        evaluateJavaScript("window.__mqSwipe ? window.__mqSwipe('\(dir)') : false") { _, _ in }
        return true
    }

    override func accessibilityPerformEscape() -> Bool {
        guard handlesInnerBack else { return super.accessibilityPerformEscape() }
        evaluateJavaScript("window.__mqBack ? window.__mqBack() : false") { _, _ in }
        return true
    }
}

struct WebView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        // Let the web app play the adhan without a tap when it is open at prayer time.
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "MQA")
        // Prefer the device language for the Arabic-device layout, not the
        // WebKit navigator locale, which may reflect a different preference.
        let deviceLanguage = Locale.preferredLanguages.first ?? ""
        let isArabicDevice = deviceLanguage.split(separator: "-").first?.lowercased() == "ar"
        let layoutScript = "window.__mqArabicDevice = \(isArabicDevice);"
        config.userContentController.addUserScript(WKUserScript(
            source: layoutScript, injectionTime: .atDocumentStart, forMainFrameOnly: true
        ))
        // Read the app's preferred language (including iOS Settings > App > Language), not just the device language.
        let preferred = Bundle.main.preferredLocalizations.first == "en" ? "en" : "ar"
        config.userContentController.addUserScript(WKUserScript(source: "window.__mqAppLanguage = '\(preferred)';",
                                                                 injectionTime: .atDocumentStart, forMainFrameOnly: true))

        if let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String,
           let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String,
           let data = try? JSONSerialization.data(withJSONObject: ["version": version, "build": build]),
           let json = String(data: data, encoding: .utf8) {
            config.userContentController.addUserScript(WKUserScript(source: "window.__mqBuildInfo = \(json);",
                                                                     injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }

        let webView = MqWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 11.0 / 255.0, green: 61.0 / 255.0, blue: 46.0 / 255.0, alpha: 1)
        webView.scrollView.bounces = false
        context.coordinator.webView = webView
        Notify.webView = webView

        if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") {
            webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler {
        weak var webView: MqWebView?

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard message.name == "MQA", message.frameInfo.isMainFrame,
                  let body = message.body as? [String: Any] else { return }
            // Mirror the native container with the HTML. The system owns one-finger VoiceOver gestures.
            if body["cmd"] as? String == "language", let language = body["lang"] as? String {
                let direction: UISemanticContentAttribute = language == "ar" ? .forceRightToLeft : .forceLeftToRight
                if webView?.semanticContentAttribute != direction {
                    webView?.semanticContentAttribute = direction
                    webView?.scrollView.semanticContentAttribute = direction
                }
                return
            }
            if body["cmd"] as? String == "accessibilityScreen",
               let paging = body["paging"] as? Bool, let back = body["back"] as? Bool {
                webView?.handlesDatePaging = paging
                webView?.handlesInnerBack = back
                return
            }
            Notify.handle(body)
        }
    }
}
