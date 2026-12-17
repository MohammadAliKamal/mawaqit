import Foundation
import UIKit
import UserNotifications
import WebKit

/// Native alarm scheduling for the web app. Mirrors the Android bridge:
/// the page posts {cmd: "schedule", json: "[{ms,t,b,s}]"} and the app
/// registers real local notifications so the adhan rings while closed.
enum Notify {
    struct Alarm: Codable {
        let ms: Double
        let t: String
        let b: String
        let s: String
    }

    static weak var webView: WKWebView?

    /// iOS allows 64 pending requests per app; keep headroom.
    private static let maxScheduled = 60
    private static var scheduleRevision = 0

    static func requestPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in
            pushStatus()
        }
    }

    /// The page reads this synchronously through the bridge's status() call.
    static func pushStatus() {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let ok: Bool
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral: ok = true
            default: ok = false
            }
            DispatchQueue.main.async {
                let js = "window.__mqStatus = {\"notif\": \(ok), \"battery\": true};"
                webView?.evaluateJavaScript(js, completionHandler: nil)
            }
        }
    }

    static func handle(_ body: [String: Any]) {
        switch body["cmd"] as? String {
        case "schedule":
            guard let json = body["json"] as? String,
                  let data = json.data(using: .utf8),
                  let alarms = try? JSONDecoder().decode([Alarm].self, from: data) else { return }
            schedule(alarms)
        case "testAlarm":
            testAlarm(sound: body["s"] as? String ?? "adhan_short",
                      title: body["t"] as? String ?? "Mawaqit",
                      body: body["b"] as? String ?? "")
        case "gpsStart", "gpsStop":
            guard let id = body["id"] as? String else { return }
            let start = body["cmd"] as? String == "gpsStart"
            let lastFixMs = (body["lastFixMs"] as? NSNumber)?.doubleValue ?? 0
            DispatchQueue.main.async {
                if start { Locator.shared.start(id, lastFixMs: lastFixMs) } else { Locator.shared.stop(id) }
            }
        case "headingStart":
            DispatchQueue.main.async { Heading.shared.start() }
        case "headingStop":
            DispatchQueue.main.async { Heading.shared.stop() }
        case "openSettings":
            DispatchQueue.main.async {
                if let url = URL(string: UIApplication.openSettingsURLString) {
                    UIApplication.shared.open(url)
                }
            }
        default:
            break
        }
    }

    private static func schedule(_ alarms: [Alarm]) {
        // Only the latest schedule may replace notifications, even when the OS reads
        // pending requests out of order during consecutive location updates.
        DispatchQueue.main.async {
            scheduleRevision += 1
            let revision = scheduleRevision
            let center = UNUserNotificationCenter.current()
            center.getPendingNotificationRequests { existing in
                DispatchQueue.main.async {
                    guard revision == scheduleRevision else { return }
                    let ours = existing.map(\.identifier).filter { $0.hasPrefix("mq-") && !$0.hasPrefix("mq-test-") }
                    center.removePendingNotificationRequests(withIdentifiers: ours)

                    let nowMs = Date().timeIntervalSince1970 * 1000
                    let upcoming = alarms.filter { $0.ms > nowMs }.sorted { $0.ms < $1.ms }.prefix(maxScheduled)
                    for alarm in upcoming {
                        let content = UNMutableNotificationContent()
                        content.title = alarm.t
                        content.body = alarm.b
                        if alarm.s != "none" {
                            content.sound = sound(for: alarm.s)
                        }
                        content.interruptionLevel = .timeSensitive

                        let date = Date(timeIntervalSince1970: alarm.ms / 1000)
                        let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: date)
                        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                        let request = UNNotificationRequest(identifier: "mq-\(Int(alarm.ms))", content: content, trigger: trigger)
                        center.add(request, withCompletionHandler: nil)
                    }
                }
            }
        }
    }

    private static func testAlarm(sound key: String, title: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        if key != "none" {
            content.sound = sound(for: key)
        }
        content.interruptionLevel = .timeSensitive
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)
        let id = "mq-test-\(Int(Date().timeIntervalSince1970))"
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: trigger), withCompletionHandler: nil)
    }

    private static func sound(for key: String) -> UNNotificationSound {
        if key == "beep" { return .default }
        // v3 files: rebuilt clips (build 11); key already carries kind+version (e.g. afasy_t2_v3).
        if Bundle.main.path(forResource: key, ofType: "caf") != nil {
            return UNNotificationSound(named: UNNotificationSoundName("\(key).caf"))
        }
        if Bundle.main.path(forResource: "\(key)_v3", ofType: "caf") != nil {
            return UNNotificationSound(named: UNNotificationSoundName("\(key)_v3.caf"))
        }
        if Bundle.main.path(forResource: "afasy_t2_v3", ofType: "caf") != nil {
            return UNNotificationSound(named: UNNotificationSoundName("afasy_t2_v3.caf"))
        }
        return .default
    }
}
