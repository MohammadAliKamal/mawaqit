import SwiftUI
import UIKit
import UserNotifications

@main
struct MawaqitApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        // Arabic interface: VoiceOver traverses right-to-left.
        // English interface: left-to-right. The web layer refines this via
        // the setLang bridge message when its internal language differs.
        let lang = Locale.preferredLanguages.first ?? "ar"
        UIView.appearance().semanticContentAttribute =
            lang.lowercased().hasPrefix("ar") ? .forceRightToLeft : .forceLeftToRight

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
