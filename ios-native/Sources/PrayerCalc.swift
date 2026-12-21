// PrayerCalc.swift — native Swift port of calc.js (same formulas, same rounding).
// Pure Foundation, no UI. Times are returned as Date (UTC instant), rounded to the minute
// exactly like the JS: nearest minute, or ceil when roundUp is set (Singapore method,
// or Al Jahra precaution — see CalcParams.forMethod).
import Foundation

public enum Prayer: String, CaseIterable, Codable {
    case fajr, sunrise, dhuhr, asr, maghrib, isha
}

public enum AngleOrMinutes: Equatable {
    case angle(Double)
    case minutes(Double)
}

public struct CalcParams {
    public var fajrAngle: Double
    public var sunriseAngle: Double = 0.833
    public var maghrib: AngleOrMinutes? = nil   // nil = at sunset
    public var isha: AngleOrMinutes
    public var asrFactor: Double = 1            // 1 = Shafi'i, 2 = Hanafi
    public var adjustments: [Prayer: Double] = [:]  // standard minute adjustments per method
    public var roundUp: Bool = false
}

public enum CalcMethod: String, CaseIterable, Codable {
    case kuwait, ummalqura, mwl, egypt, karachi, isna, gulf, uae, qatar, turkey, singapore, tehran, jafari, custom

    public var nameAr: String {
        switch self {
        case .kuwait: return "وزارة الأوقاف الكويتية"
        case .ummalqura: return "أم القرى (مكة المكرمة)"
        case .mwl: return "رابطة العالم الإسلامي"
        case .egypt: return "الهيئة المصرية العامة للمساحة"
        case .karachi: return "جامعة العلوم الإسلامية، كراتشي"
        case .isna: return "أمريكا الشمالية (ISNA)"
        case .gulf: return "منطقة الخليج"
        case .uae: return "الإمارات العربية المتحدة"
        case .qatar: return "قطر"
        case .turkey: return "رئاسة الشؤون الدينية التركية"
        case .singapore: return "سنغافورة وماليزيا"
        case .tehran: return "معهد الجيوفيزياء، طهران"
        case .jafari: return "الجعفري (قم)"
        case .custom: return "يدوي (أضبطها بنفسي)"
        }
    }
    public var nameEn: String {
        switch self {
        case .kuwait: return "Kuwait Ministry of Awqaf"
        case .ummalqura: return "Umm al-Qura (Makkah)"
        case .mwl: return "Muslim World League"
        case .egypt: return "Egyptian General Authority of Survey"
        case .karachi: return "University of Islamic Sciences, Karachi"
        case .isna: return "North America (ISNA)"
        case .gulf: return "Gulf Region"
        case .uae: return "United Arab Emirates"
        case .qatar: return "Qatar"
        case .turkey: return "Turkey Diyanet"
        case .singapore: return "Singapore / Malaysia"
        case .tehran: return "Tehran Institute of Geophysics"
        case .jafari: return "Jafari (Qom)"
        case .custom: return "Manual (set it myself)"
        }
    }
}

public enum PrayerCalc {
    private static let R = Double.pi / 180
    private static func sinD(_ d: Double) -> Double { sin(d * R) }
    private static func cosD(_ d: Double) -> Double { cos(d * R) }
    private static func tanD(_ d: Double) -> Double { tan(d * R) }
    private static func asinD(_ x: Double) -> Double { asin(x) / R }
    private static func acosD(_ x: Double) -> Double { acos(x) / R }
    private static func atan2D(_ y: Double, _ x: Double) -> Double { atan2(y, x) / R }
    private static func acotD(_ x: Double) -> Double { atan(1 / x) / R }
    public static func fix(_ a: Double, _ b: Double) -> Double {
        let r = a - b * floor(a / b)
        return r < 0 ? r + b : r
    }

    /// Al Jahra precaution (build 35): round up only near Jahra, everywhere else exact.
    public static func nearJahra(lat: Double, lon: Double) -> Bool {
        abs(lat - 29.3375) <= 0.15 && abs(lon - 47.6581) <= 0.15
    }

    /// Method parameters, mirroring calc.js METHODS + app.js params().
    /// `isRamadan` only affects Umm al-Qura Isha (90 -> 120 min).
    public static func params(method: CalcMethod, asrFactor: Double, lat: Double, lon: Double,
                              isRamadan: Bool, custom: CustomParams) -> CalcParams {
        let jahra = nearJahra(lat: lat, lon: lon)
        if method == .custom {
            return CalcParams(
                fajrAngle: custom.fajr, sunriseAngle: custom.shurooq,
                maghrib: custom.maghribMode == .minutes ? .minutes(custom.maghribVal) : .angle(custom.maghribVal),
                isha: custom.ishaMode == .minutes ? .minutes(custom.ishaVal) : .angle(custom.ishaVal),
                asrFactor: asrFactor, roundUp: jahra)
        }
        var p: CalcParams
        switch method {
        case .kuwait:    p = CalcParams(fajrAngle: 18, isha: .angle(17.5))
        case .ummalqura: p = CalcParams(fajrAngle: 18.5, isha: .minutes(isRamadan ? 120 : 90))
        case .mwl:       p = CalcParams(fajrAngle: 18, isha: .angle(17), adjustments: [.dhuhr: 1])
        case .egypt:     p = CalcParams(fajrAngle: 19.5, isha: .angle(17.5), adjustments: [.dhuhr: 1])
        case .karachi:   p = CalcParams(fajrAngle: 18, isha: .angle(18), adjustments: [.dhuhr: 1])
        case .isna:      p = CalcParams(fajrAngle: 15, isha: .angle(15), adjustments: [.dhuhr: 1])
        case .gulf:      p = CalcParams(fajrAngle: 19.5, isha: .minutes(90))
        case .uae:       p = CalcParams(fajrAngle: 18.2, isha: .angle(18.2),
                                        adjustments: [.sunrise: -3, .dhuhr: 3, .asr: 3, .maghrib: 3])
        case .qatar:     p = CalcParams(fajrAngle: 18, isha: .minutes(90))
        case .turkey:    p = CalcParams(fajrAngle: 18, isha: .angle(17),
                                        adjustments: [.sunrise: -7, .dhuhr: 5, .asr: 4, .maghrib: 7])
        case .singapore: p = CalcParams(fajrAngle: 20, isha: .angle(18), adjustments: [.dhuhr: 1], roundUp: true)
        case .tehran:    p = CalcParams(fajrAngle: 17.7, maghrib: .angle(4.5), isha: .angle(14))
        case .jafari:    p = CalcParams(fajrAngle: 16, maghrib: .angle(4), isha: .angle(14))
        case .custom:    p = CalcParams(fajrAngle: 18, isha: .angle(17.5)) // unreachable
        }
        p.asrFactor = asrFactor
        p.roundUp = p.roundUp || jahra
        return p
    }

    private static func sunPos(jd: Double) -> (decl: Double, eqt: Double) {
        let D = jd - 2451545.0
        let g = fix(357.529 + 0.98560028 * D, 360)
        let q = fix(280.459 + 0.98564736 * D, 360)
        let L = fix(q + 1.915 * sinD(g) + 0.020 * sinD(2 * g), 360)
        let e = 23.439 - 0.00000036 * D
        let RA = fix(atan2D(cosD(e) * sinD(L), cosD(L)) / 15, 24)
        let eqt = fix(q / 15 - RA + 12, 24) - 12
        return (asinD(sinD(e) * sinD(L)), eqt)
    }

    /// Compute one day. `date` is the civil date in the location's timezone;
    /// year/month/day are taken from it using `timeZone`.
    public static func compute(date: Date, timeZone: TimeZone, lat: Double, lon: Double,
                               params p: CalcParams, offsets: [Prayer: Int] = [:]) -> [Prayer: Date] {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = timeZone
        let c = cal.dateComponents([.year, .month, .day], from: date)
        return compute(year: c.year ?? 2026, month: c.month ?? 1, day: c.day ?? 1, lat: lat, lon: lon, params: p, offsets: offsets)
    }

    public static func compute(year y: Int, month m: Int, day d: Int, lat: Double, lon: Double,
                               params p: CalcParams, offsets: [Prayer: Int] = [:]) -> [Prayer: Date] {
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
        guard let base = utc.date(from: DateComponents(year: y, month: m, day: d)) else { return [:] }
        let J = base.timeIntervalSince1970 / 86400 + 2440587.5

        func noon(_ t: Double) -> Double { 12 - sunPos(jd: J + t / 24).eqt - lon / 15 }
        func angleT(_ angle: Double, _ t: Double, _ dir: Double) -> Double {
            let s = sunPos(jd: J + t / 24)
            let tn = 12 - s.eqt - lon / 15
            let v = (-sinD(angle) - sinD(lat) * sinD(s.decl)) / (cosD(lat) * cosD(s.decl))
            if v > 1 || v < -1 { return .nan }
            return tn + dir * acosD(v) / 15
        }
        func asrT(_ f: Double, _ t: Double) -> Double {
            let s = sunPos(jd: J + t / 24)
            let a = -acotD(f + tanD(abs(lat - s.decl)))
            return angleT(a, t, 1)
        }

        let off = lon / 15
        var T: [String: Double] = ["fajr": 5 - off, "sunrise": 6 - off, "dhuhr": 12 - off,
                                   "asr": 13 - off, "sunset": 18 - off, "maghrib": 18 - off, "isha": 18 - off]
        var n: [String: Double] = [:]
        for _ in 0..<4 {
            n["fajr"] = angleT(p.fajrAngle, T["fajr"]!, -1)
            n["sunrise"] = angleT(p.sunriseAngle, T["sunrise"]!, -1)
            n["dhuhr"] = noon(T["dhuhr"]!)
            n["asr"] = asrT(p.asrFactor, T["asr"]!)
            n["sunset"] = angleT(p.sunriseAngle, T["sunset"]!, 1)
            if case .angle(let a)? = p.maghrib {
                n["maghrib"] = angleT(a, T["maghrib"]!, 1)
            } else if case .minutes(let mins)? = p.maghrib {
                n["maghrib"] = n["sunset"]! + mins / 60
            } else {
                n["maghrib"] = n["sunset"]!
            }
            if case .minutes(let mins) = p.isha {
                n["isha"] = n["maghrib"]! + mins / 60
            } else if case .angle(let a) = p.isha {
                n["isha"] = angleT(a, T["isha"]!, 1)
            }
            for (k, v) in n where !v.isNaN { T[k] = v }
        }
        // High-latitude fallback: angle-based night portion (same as calc.js).
        var night = fix(n["sunrise"]! - n["sunset"]!, 24)
        if night.isNaN || night == 0 { night = 12 }
        let fp = p.fajrAngle / 60 * night
        if n["fajr"]!.isNaN || fix(n["sunrise"]! - n["fajr"]!, 24) > fp { n["fajr"] = n["sunrise"]! - fp }
        if case .angle(let a) = p.isha {
            let ip = a / 60 * night
            if n["isha"]!.isNaN || fix(n["isha"]! - n["sunset"]!, 24) > ip { n["isha"] = n["sunset"]! + ip }
        }

        var out: [Prayer: Date] = [:]
        for prayer in Prayer.allCases {
            guard let hours = n[prayer.rawValue], !hours.isNaN else { continue }
            var ms = base.timeIntervalSince1970 * 1000 + hours * 3600000
            ms += (p.adjustments[prayer] ?? 0) * 60000
            let rounded = (p.roundUp ? ceil(ms / 60000) : (ms / 60000).rounded()) * 60000
            // User minute offsets are added after rounding (same as app.js dayTimes).
            out[prayer] = Date(timeIntervalSince1970: rounded / 1000 + Double(offsets[prayer] ?? 0) * 60)
        }
        return out
    }

    public static let kaaba = (lat: 21.422487, lon: 39.826206)
    public static func qiblaBearing(lat: Double, lon: Double) -> Double {
        let dl = (kaaba.lon - lon) * R, p1 = lat * R, p2 = kaaba.lat * R
        let y = sin(dl), x = cos(p1) * tan(p2) - sin(p1) * cos(dl)
        return fix(atan2(y, x) / R, 360)
    }
    public static func distanceKm(lat: Double, lon: Double, lat2: Double, lon2: Double) -> Double {
        let a = sin((lat2 - lat) * R / 2), b = sin((lon2 - lon) * R / 2)
        let h = a * a + cos(lat * R) * cos(lat2 * R) * b * b
        return 6371 * 2 * asin(sqrt(h))
    }
}

public struct CustomParams: Codable, Equatable {
    public enum Mode: String, Codable { case minutes = "min", angle }
    public var fajr: Double = 18
    public var shurooq: Double = 0.833
    public var maghribMode: Mode = .minutes
    public var maghribVal: Double = 0
    public var ishaMode: Mode = .angle
    public var ishaVal: Double = 17.5
    public init() {}
    enum CodingKeys: String, CodingKey { case fajr, shurooq, maghribMode, maghribVal, ishaMode, ishaVal }
    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        fajr = try c.decodeIfPresent(Double.self, forKey: .fajr) ?? 18
        shurooq = try c.decodeIfPresent(Double.self, forKey: .shurooq) ?? 0.833
        maghribMode = try c.decodeIfPresent(Mode.self, forKey: .maghribMode) ?? .minutes
        maghribVal = try c.decodeIfPresent(Double.self, forKey: .maghribVal) ?? 0
        ishaMode = try c.decodeIfPresent(Mode.self, forKey: .ishaMode) ?? .angle
        ishaVal = try c.decodeIfPresent(Double.self, forKey: .ishaVal) ?? 17.5
    }
}
