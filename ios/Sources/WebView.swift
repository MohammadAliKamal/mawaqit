import SwiftUI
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
    override func accessibilityPerformEscape() -> Bool {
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
        weak var webView: WKWebView?

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard message.name == "MQA", let body = message.body as? [String: Any] else { return }
            Notify.handle(body)
        }
    }
}
