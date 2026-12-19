// Settings.swift — mirrors app.js DEF (mq.settings) field-for-field so the
// one-time migration from the web version maps 1:1. Stored in UserDefaults
// as JSON under "mq.settings.native". Decoding is tolerant: missing keys
// fall back to defaults (web settings may predate newer fields).
import Foundation
import Combine

public struct LastLocation: Codable, Equatable {
    public var lat: Double = 29.3759
    public var lon: Double = 47.9774
    public var nameAr: String = ""
    public var nameEn: String = ""
    public var ts: Double = 0
    public init() {}
    enum CodingKeys: String, CodingKey { case lat, lon, ts, name }
    struct Names: Codable { var ar: String?; var en: String? }
    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        lat = try c.decodeIfPresent(Double.self, forKey: .lat) ?? 29.3759
        lon = try c.decodeIfPresent(Double.self, forKey: .lon) ?? 47.9774
        ts = try c.decodeIfPresent(Double.self, forKey: .ts) ?? 0
        if let n = try c.decodeIfPresent(Names.self, forKey: .name) {
            nameAr = n.ar ?? ""; nameEn = n.en ?? ""
        }
    }
    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(lat, forKey: .lat); try c.encode(lon, forKey: .lon); try c.encode(ts, forKey: .ts)
        try c.encode(Names(ar: nameAr, en: nameEn), forKey: .name)
    }
}

public struct AppSettings: Codable, Equatable {
    public var lang: String = "auto"
    public var method: CalcMethod = .kuwait
    public var asr: Int = 1
    public var custom = CustomParams()
    public var offsets: [String: Int] = ["fajr": 0, "sunrise": 0, "dhuhr": 0, "asr": 0, "maghrib": 0, "isha": 0]
    public var locMode: String = "auto"
    public var city: String = "kuwait"
    public var lat: Double = 29.3759
    public var lon: Double = 47.9774
    public var place: String = ""
    public var lastLoc: LastLocation? = nil
    public var hour12: Bool = true
    public var hijriAdj: Int = 0
    public var alertsOn: Bool = true
    public var alertSound: String = "t4"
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

    enum CodingKeys: String, CodingKey {
        case lang, method, asr, custom, offsets, locMode, city, lat, lon, place, lastLoc
        case hour12, hijriAdj, alertsOn, alertSound, alertFor, muezzin, muezzinFajr, muezzinBy
        case alignSound, vibrate, guide, compassAdj, sfx, vol, tapSound
    }
    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        let d = AppSettings()
        lang = try c.decodeIfPresent(String.self, forKey: .lang) ?? d.lang
        if let m = try c.decodeIfPresent(String.self, forKey: .method) { method = CalcMethod(rawValue: m) ?? .kuwait }
        asr = try c.decodeIfPresent(Int.self, forKey: .asr) ?? d.asr
        custom = try c.decodeIfPresent(CustomParams.self, forKey: .custom) ?? d.custom
        if let o = try c.decodeIfPresent([String: Int].self, forKey: .offsets) {
            for (k, v) in o { offsets[k] = v }
        }
        locMode = try c.decodeIfPresent(String.self, forKey: .locMode) ?? d.locMode
        city = try c.decodeIfPresent(String.self, forKey: .city) ?? d.city
        lat = try c.decodeIfPresent(Double.self, forKey: .lat) ?? d.lat
        lon = try c.decodeIfPresent(Double.self, forKey: .lon) ?? d.lon
        place = try c.decodeIfPresent(String.self, forKey: .place) ?? d.place
        lastLoc = try c.decodeIfPresent(LastLocation.self, forKey: .lastLoc)
        hour12 = try c.decodeIfPresent(Bool.self, forKey: .hour12) ?? d.hour12
        hijriAdj = try c.decodeIfPresent(Int.self, forKey: .hijriAdj) ?? d.hijriAdj
        alertsOn = try c.decodeIfPresent(Bool.self, forKey: .alertsOn) ?? d.alertsOn
        alertSound = try c.decodeIfPresent(String.self, forKey: .alertSound) ?? d.alertSound
        if alertSound == "adhan" { alertSound = "t4" } else if alertSound == "short" { alertSound = "t2" }
        if let a = try c.decodeIfPresent([String: Bool].self, forKey: .alertFor) {
            for (k, v) in a { alertFor[k] = v }
        }
        muezzin = try c.decodeIfPresent(String.self, forKey: .muezzin) ?? d.muezzin
        muezzinFajr = try c.decodeIfPresent(String.self, forKey: .muezzinFajr) ?? d.muezzinFajr
        if let m = try c.decodeIfPresent([String: String].self, forKey: .muezzinBy) {
            for (k, v) in m { muezzinBy[k] = v }
        }
        alignSound = try c.decodeIfPresent(String.self, forKey: .alignSound) ?? d.alignSound
        vibrate = try c.decodeIfPresent(Bool.self, forKey: .vibrate) ?? d.vibrate
        guide = try c.decodeIfPresent(Bool.self, forKey: .guide) ?? d.guide
        compassAdj = try c.decodeIfPresent(Double.self, forKey: .compassAdj) ?? d.compassAdj
        sfx = try c.decodeIfPresent(Bool.self, forKey: .sfx) ?? d.sfx
        vol = try c.decodeIfPresent(Double.self, forKey: .vol) ?? d.vol
        tapSound = try c.decodeIfPresent(String.self, forKey: .tapSound) ?? d.tapSound
        if !Muezzins.all.contains(where: { $0.id == muezzin }) { muezzin = "afasy" }
        if muezzinFajr != "same" && !Muezzins.all.contains(where: { $0.id == muezzinFajr }) { muezzinFajr = "same" }
        for k in Array(muezzinBy.keys) {
            let v = muezzinBy[k]!
            if v != "default" && !Muezzins.all.contains(where: { $0.id == v }) { muezzinBy[k] = "default" }
        }
    }

    public var offsetMap: [Prayer: Int] {
        Dictionary(uniqueKeysWithValues: Prayer.allCases.map { ($0, offsets[$0.rawValue] ?? 0) })
    }
    public var isArabic: Bool {
        if lang == "ar" { return true }
        if lang == "en" { return false }
        return (Locale.preferredLanguages.first ?? "ar").lowercased().hasPrefix("ar")
    }
}

public final class SettingsStore: ObservableObject {
    @Published public var settings: AppSettings { didSet { save() } }
    private static let key = "mq.settings.native"
    public static let migratedKey = "mq.settings.migratedFromWeb"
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
