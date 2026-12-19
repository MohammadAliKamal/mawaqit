// Services.swift — native location, heading, audio preview, notifications,
// and one-time settings migration from the web version's localStorage.
import Foundation
import Combine
import CoreLocation
import AVFoundation
import UserNotifications
import WebKit
import UIKit

// MARK: - Location

public final class LocationService: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published public var statusText: String = ""
    @Published public var busy = false
    private let manager = CLLocationManager()
    private var pending = false
    public var onLocation: ((Double, Double) -> Void)?

    public override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    public func request() {
        let status = manager.authorizationStatus
        if status == .notDetermined {
            pending = true; busy = true
            manager.requestWhenInUseAuthorization()
            return
        }
        guard status == .authorizedWhenInUse || status == .authorizedAlways else {
            statusText = "denied"; return
        }
        pending = true; busy = true
        manager.requestLocation()
    }

    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard pending else { return }
        let status = manager.authorizationStatus
        if status == .authorizedWhenInUse || status == .authorizedAlways {
            manager.requestLocation()
        } else if status != .notDetermined {
            pending = false; busy = false; statusText = "denied"
        }
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard pending, let loc = locations.last else { return }
        pending = false; busy = false; statusText = "ok"
        onLocation?(loc.coordinate.latitude, loc.coordinate.longitude)
    }

    public func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard pending else { return }
        pending = false; busy = false; statusText = "failed"
    }
}

// MARK: - Heading (qibla compass)

public final class HeadingService: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published public var heading: Double? = nil
    @Published public var running = false
    private let manager = CLLocationManager()

    public override init() {
        super.init()
        manager.delegate = self
    }

    public func start() {
        let status = manager.authorizationStatus
        if status == .notDetermined { manager.requestWhenInUseAuthorization() }
        manager.headingFilter = 1
        manager.startUpdatingHeading()
        running = true
    }

    public func stop() {
        manager.stopUpdatingHeading()
        running = false
        heading = nil
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        heading = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
    }

    public func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool { false }
}

// MARK: - Audio preview

public final class AudioService: NSObject, ObservableObject, AVAudioPlayerDelegate {
    @Published public var playingID: String? = nil
    private var player: AVAudioPlayer?

    public func toggle(muezzinID: String, kind: String = "t2") {
        if playingID == muezzinID { stop(); return }
        var k = kind
        if k == "t4" && Muezzins.noT4.contains(muezzinID) { k = "t2" }
        let name = "\(muezzinID)_\(k)_v3"
        // Preview MP3s ship inside the Web folder resources (audio/m).
        let url = Bundle.main.url(forResource: name, withExtension: "mp3", subdirectory: "Web/audio/m")
            ?? Bundle.main.url(forResource: name, withExtension: "mp3")
        guard let url = url else { return }
        play(url: url, id: muezzinID)
    }

    public func playBundledCAF(_ name: String) {
        if let url = Bundle.main.url(forResource: name, withExtension: "caf") {
            play(url: url, id: name)
        }
    }

    private func play(url: URL, id: String) {
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
            try AVAudioSession.sharedInstance().setActive(true)
            player = try AVAudioPlayer(contentsOf: url)
            player?.delegate = self
            player?.play()
            playingID = id
        } catch {
            playingID = nil
        }
    }

    public func stop() {
        player?.stop()
        player = nil
        playingID = nil
    }

    public func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        playingID = nil
    }
}

// MARK: - Notifications (takbir only, existing CAF sounds)

public enum NotificationScheduler {
    private static let maxScheduled = 60

    public static func requestPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in }
    }

    public static func authorizationStatus(_ completion: @escaping (Bool) -> Void) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral: completion(true)
            default: completion(false)
            }
        }
    }

    /// Reschedule from settings: 30 days ahead, capped at 60 pending
    /// requests (iOS limit), same as the web version's native bridge.
    public static func reschedule(settings s: AppSettings) {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { existing in
            let ours = existing.filter { $0.identifier.hasPrefix("mq-") }.map { $0.identifier }
            center.removePendingNotificationRequests(withIdentifiers: ours)
            guard s.alertsOn else { return }
            let loc = Core.resolve(s)
            let now = Date()
            var items: [(Date, Prayer, Core.Day)] = []
            for offset in 0..<30 {
                let day = Core.day(offset: offset, settings: s, loc: loc, now: now)
                for p in Prayer.allCases {
                    guard s.alertFor[p.rawValue] == true, let t = day.times[p], t > now else { continue }
                    items.append((t, p, day))
                }
            }
            items.sort { $0.0 < $1.0 }
            for (date, prayer, day) in items.prefix(maxScheduled) {
                let content = UNMutableNotificationContent()
                content.title = s.isArabic ? "مواقيت" : "Mawaqit"
                let name = Core.prayerName(prayer, arabic: s.isArabic, day: day)
                content.body = s.isArabic ? "حان الآن موعد صلاة \(name)" : "It is time for \(name)"
                if let sound = Muezzins.notificationSound(prayer: prayer, settings: s) {
                    content.sound = notificationSound(for: sound)
                }
                content.interruptionLevel = .timeSensitive
                let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: date)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                let id = "mq-\(Int(date.timeIntervalSince1970))-\(prayer.rawValue)"
                center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger),
                           withCompletionHandler: nil)
            }
        }
    }

    public static func testAlarm(settings s: AppSettings) {
        requestPermission()
        let content = UNMutableNotificationContent()
        content.title = s.isArabic ? "مواقيت" : "Mawaqit"
        content.body = s.isArabic ? "اختبار التنبيه" : "Test alert"
        if let sound = Muezzins.notificationSound(prayer: .dhuhr, settings: s) {
            content.sound = notificationSound(for: sound)
        }
        content.interruptionLevel = .timeSensitive
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)
        let id = "mq-test-\(Int(Date().timeIntervalSince1970))"
        UNUserNotificationCenter.current().add(
            UNNotificationRequest(identifier: id, content: content, trigger: trigger),
            withCompletionHandler: nil)
    }

    private static func notificationSound(for key: String) -> UNNotificationSound {
        if key == "beep" { return .default }
        if Bundle.main.path(forResource: key, ofType: "caf") != nil {
            return UNNotificationSound(named: UNNotificationSoundName("\(key).caf"))
        }
        if Bundle.main.path(forResource: "\(key)_v3", ofType: "caf") != nil {
            return UNNotificationSound(named: UNNotificationSoundName("\(key)_v3.caf"))
        }
        return .default
    }
}

// MARK: - Settings migration from web localStorage

/// One-time migration: load the bundled web app in a hidden WKWebView (same
/// file:// origin the web shell used, so localStorage is the same store),
/// read mq.settings, decode it into AppSettings, then discard the web view.
/// Preserves e.g. the user's +15 Maghrib offset, muezzin and method choices.
public final class SettingsMigration: NSObject, WKNavigationDelegate {
    private var webView: WKWebView?
    private var completion: ((AppSettings?) -> Void)?
    private var finished = false

    public func run(completion: @escaping (AppSettings?) -> Void) {
        self.completion = completion
        guard let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            finish(nil); return
        }
        let wv = WKWebView(frame: .zero)
        wv.navigationDelegate = self
        webView = wv
        wv.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in self?.finish(nil) }
    }

    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript("localStorage.getItem('mq.settings')") { [weak self] result, _ in
            guard let self = self else { return }
            if let json = result as? String, let data = json.data(using: .utf8),
               let settings = try? JSONDecoder().decode(AppSettings.self, from: data) {
                self.finish(settings)
            } else {
                self.finish(nil)
            }
        }
    }

    public func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        finish(nil)
    }

    private func finish(_ settings: AppSettings?) {
        guard !finished else { return }
        finished = true
        webView = nil
        completion?(settings)
        completion = nil
    }
}
