import SwiftUI
import UIKit
import UserNotifications

@main
struct MawaqitApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            MawaqitRoot()
                .ignoresSafeArea()
        }
    }
}

@MainActor
struct MawaqitRoot: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> MawaqitRootController {
        MawaqitRootController()
    }

    func updateUIViewController(_ controller: MawaqitRootController, context: Context) {}
}

enum MawaqitLanguage: String {
    case ar, en

    static var device: Self {
        let preferred = Bundle.preferredLocalizations(from: ["ar", "en"],
                                                       forPreferences: Locale.preferredLanguages).first
        return preferred == "en" ? .en : .ar
    }

    var semanticDirection: UISemanticContentAttribute {
        self == .ar ? .forceRightToLeft : .forceLeftToRight
    }

    var swiftUIDirection: LayoutDirection { self == .ar ? .rightToLeft : .leftToRight }
}

@MainActor
final class MawaqitRootController: UIViewController {
    private var content: UIHostingController<LanguageRoot>?
    private var appliedLanguage: MawaqitLanguage?
    private lazy var session = WebViewSession { [weak self] language in
        // Wait until the WebKit message has returned before moving its view.
        DispatchQueue.main.async { [weak self] in self?.applyLanguage(language) }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        // The existing web settings report the effective language after the first load.
        applyLanguage(.device)
    }

    private func applyLanguage(_ language: MawaqitLanguage) {
        guard appliedLanguage != language else { return }
        appliedLanguage = language
        let direction = language.semanticDirection
        UIView.appearance().semanticContentAttribute = direction
        view.semanticContentAttribute = direction

        // Replace the app's content controller, not the scene or window. Reuse the
        // same WKWebView to keep its page and native bridges alive during the swap.
        if let previous = content {
            previous.willMove(toParent: nil)
            session.webView.removeFromSuperview()
            previous.view.removeFromSuperview()
            previous.removeFromParent()
        }
        let webView = session.webView
        webView.semanticContentAttribute = direction
        webView.scrollView.semanticContentAttribute = direction

        let next = UIHostingController(rootView: LanguageRoot(language: language, webView: webView))
        addChild(next)
        let nextView = next.view!
        nextView.semanticContentAttribute = direction
        nextView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(nextView)
        NSLayoutConstraint.activate([
            nextView.topAnchor.constraint(equalTo: view.topAnchor),
            nextView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            nextView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            nextView.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
        next.didMove(toParent: self)
        content = next
    }
}

private struct LanguageRoot: View {
    let language: MawaqitLanguage
    let webView: MqWebView

    var body: some View {
        ContentView(webView: webView)
            .environment(\.locale, Locale(identifier: language.rawValue))
            .environment(\.layoutDirection, language.swiftUIDirection)
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        Notify.requestPermission()
        return true
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        Notify.pushStatus()
    }

    // Show the banner and play the adhan sound even while the app is open.
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }
}
