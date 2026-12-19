// Settings.swift — mirrors app.js DEF (mq.settings) field-for-field so a
// one-time migration from the web version can map 1:1. Stored in UserDefaults
// as JSON under "mq.settings.native". NOTE: UserDefaults cannot read the
// WKWebView localStorage copy; see PLAN.md "Settings migration".
import Foundation

public struct AppSettings: Codable, Equatable {
    public var lang: String = "auto"            // auto | ar | en
    public var method: CalcMethod = .kuwait
    public var asr: Int = 1                     // 1 Shafi'i, 2 Hanafi
    public var custom = CustomParams()
    public var offsets: [String: Int] = ["fajr": 0, "sunrise": 0, "dhuhr": 0, "asr": 0, "maghrib": 0, "isha": 0]
    public var locMode: String = "auto"         // auto | city | coords
    public var city: String = "kuwait"
    public var lat: Double = 29.3759
    public var lon: Double = 47.9774
    public var place: String = ""
    public var hour12: Bool = true
    public var hijriAdj: Int = 0
    public var alertsOn: Bool = true
    public var alertSound: String = "t4"        // t4 | t2 | (takbir only in notifications)
    public var alertFor: [String: Bool] = ["fajr": true, "sunrise": false, "dhuhr": true,
                                           "asr": true, "maghrib": true, "isha": true]
    public var muezzin: String = "afasy"
    public var muezzinFajr: String = "same"
    public var muezzinBy: [String: String] = ["fajr": "default", "dhuhr": "default", "asr": "default",
                                               "maghrib": "default", "isha": "default"]
    public var alignSound: String = "takbeer"
    public var vibrate: Bool = true
    public var guide: Bool = true
    public var compassAdj: Double = 0
    public var sfx: Bool = true
    public var vol: Double = 0.6
    public var tapSound: String = "soft"
    public init() {}

    public var offsetMap: [Prayer: Int] {
        Dictionary(uniqueKeysWithValues: Prayer.allCases.map { ($0, offsets[$0.rawValue] ?? 0) })
    }
}

public final class SettingsStore: ObservableObject {
    @Published public var settings: AppSettings {
        didSet { save() }
    }
    private static let key = "mq.settings.native"
    public init() {
        if let data = UserDefaults.standard.data(forKey: Self.key),
           let decoded = try? JSONDecoder().decode(AppSettings.self, from: data) {
            settings = decoded
        } else {
            settings = AppSettings()
        }
    }
    private func save() {
        if let data = try? JSONEncoder().encode(settings) {
            UserDefaults.standard.set(data, forKey: Self.key)
        }
    }
}
