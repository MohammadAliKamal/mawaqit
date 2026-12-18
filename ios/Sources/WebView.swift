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
    // VoiceOver three-finger swipe. UIAccessibilityScrollDirection is the
    // scroll direction, opposite to the way the fingers moved (three-finger
    // swipe left = scroll right). The web layer expects the finger direction
    // ('left' = fingers moved right-to-left), same as its one-finger touch
    // handler, and decides which day that means from the app language:
    // Arabic fingers right-to-left = previous day, left-to-right = next day.
    override func accessibilityScroll(_ direction: UIAccessibilityScrollDirection) -> Bool {
        var d: String?
        switch direction {
        case .left: d = "right"
        case .right: d = "left"
        case .next: d = "next"
        case .previous: d = "prev"
        default: d = nil
        }
        guard let dir = d else { return false }
        evaluateJavaScript("window.__mqSwipe ? window.__mqSwipe('\(dir)') : false") { _, _ in }
        return true
    }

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
        // Prefer the device language for the Arabic-device layout, not the
        // WebKit navigator locale, which may reflect a different preference.
        let deviceLanguage = Locale.preferredLanguages.first ?? ""
        let isArabicDevice = deviceLanguage.split(separator: "-").first?.lowercased() == "ar"
        let layoutScript = "window.__mqArabicDevice = \(isArabicDevice);"
        config.userContentController.addUserScript(WKUserScript(
            source: layoutScript, injectionTime: .atDocumentStart, forMainFrameOnly: true
        ))

        let webView = MqWebView(frame: .zero, configuration: config)
        // Match the native shell direction to the device language from the
        // first frame, before the web layer reports its internal language
        // via setLang. Build 29 only set semanticContentAttribute on the
        // web view after load, which left VoiceOver sorting web elements
        // by the shell's original direction.
        Coordinator.applyDirection(lang: isArabicDevice ? "ar" : "en", to: webView)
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

        // Keep UIKit/VoiceOver direction in sync with the language shown in
        // the web interface: Arabic traverses right-to-left, English
        // left-to-right. Applied to the whole hierarchy, not just the web
        // view, and VoiceOver is told the layout changed so it rebuilds
        // its accessibility tree in the new direction.
        static func applyDirection(lang: String, to webView: WKWebView?) {
            let rtl = lang.lowercased().hasPrefix("ar")
            let attr: UISemanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
            UIView.appearance().semanticContentAttribute = attr
            webView?.semanticContentAttribute = attr
            webView?.scrollView.semanticContentAttribute = attr
            webView?.accessibilityLanguage = rtl ? "ar" : "en"
            webView?.superview?.semanticContentAttribute = attr
            webView?.window?.semanticContentAttribute = attr
            webView?.window?.rootViewController?.view.semanticContentAttribute = attr
            UIAccessibility.post(notification: .layoutChanged, argument: nil)
        }

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard message.name == "MQA", let body = message.body as? [String: Any] else { return }
            if body["cmd"] as? String == "setLang" {
                guard message.frameInfo.isMainFrame,
                      let lang = body["lang"] as? String, lang == "ar" || lang == "en" else { return }
                Coordinator.applyDirection(lang: lang, to: webView)
                return
            }
            Notify.handle(body)
        }
    }
}
