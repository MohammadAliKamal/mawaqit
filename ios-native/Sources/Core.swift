// Core.swift — shared model helpers: resolved location, day times,
// muezzin catalogue, localized names/formatting, VoiceOver order helper.
import Foundation
import SwiftUI

public struct ResolvedLocation {
    public var lat: Double; public var lon: Double
    public var timeZone: TimeZone; public var nameAr: String; public var nameEn: String
    public func name(arabic: Bool) -> String { arabic ? nameAr : nameEn }
}

public enum Core {
    public static func resolve(_ s: AppSettings) -> ResolvedLocation {
        switch s.locMode {
        case "city":
            let c = allCities.first { $0.id == s.city } ?? allCities[0]
            return ResolvedLocation(lat: c.lat, lon: c.lon, timeZone: c.timeZone, nameAr: c.nameAr, nameEn: c.nameEn)
        case "coords":
            let fallback = String(format: "%.2f, %.2f", s.lat, s.lon)
            let name = s.place.isEmpty ? fallback : s.place
            return ResolvedLocation(lat: s.lat, lon: s.lon, timeZone: .current, nameAr: name, nameEn: name)
        default:
            if let last = s.lastLoc {
                return ResolvedLocation(lat: last.lat, lon: last.lon, timeZone: .current,
                                        nameAr: last.nameAr.isEmpty ? "موقعي" : last.nameAr,
                                        nameEn: last.nameEn.isEmpty ? "My location" : last.nameEn)
            }
            let c = allCities[0]
            return ResolvedLocation(lat: c.lat, lon: c.lon, timeZone: c.timeZone, nameAr: c.nameAr, nameEn: c.nameEn)
        }
    }

    public struct Day {
        public var year: Int; public var month: Int; public var day: Int
        public var times: [Prayer: Date]; public var timeZone: TimeZone
        public var date: Date {
            var cal = Calendar(identifier: .gregorian); cal.timeZone = timeZone
            return cal.date(from: DateComponents(year: year, month: month, day: day)) ?? Date()
        }
    }

    /// Safe browsing range for day swipes (about a year each way).
    public static func clampedDayOffset(_ offset: Int) -> Int {
        max(-366, min(366, offset))
    }

    public static func day(offset: Int, settings s: AppSettings, loc: ResolvedLocation, now: Date = Date()) -> Day {
        var cal = Calendar(identifier: .gregorian); cal.timeZone = loc.timeZone
        let base = cal.date(byAdding: .day, value: clampedDayOffset(offset), to: now) ?? now
        let c = cal.dateComponents([.year, .month, .day], from: base)
        let y = c.year ?? 2026, m = c.month ?? 1, d = c.day ?? 1
        var utc = Calendar(identifier: .gregorian); utc.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
        let noonUTC = utc.date(from: DateComponents(year: y, month: m, day: d, hour: 12)) ?? base
        let hijri = Calendar(identifier: .islamicUmmAlQura)
        let isRamadan = hijri.component(.month, from: noonUTC) == 9
        let p = PrayerCalc.params(method: s.method, asrFactor: s.asr == 2 ? 2 : 1,
                                  lat: loc.lat, lon: loc.lon, isRamadan: isRamadan, custom: s.custom)
        let times = PrayerCalc.compute(year: y, month: m, day: d, lat: loc.lat, lon: loc.lon,
                                       params: p, offsets: s.offsetMap)
        return Day(year: y, month: m, day: d, times: times, timeZone: loc.timeZone)
    }

    public static func prayerName(_ p: Prayer, arabic: Bool, day: Day? = nil) -> String {
        if p == .dhuhr, let day = day {
            var utc = Calendar(identifier: .gregorian); utc.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
            let date = utc.date(from: DateComponents(year: day.year, month: day.month, day: day.day, hour: 12)) ?? day.date
            if utc.component(.weekday, from: date) == 6 { return arabic ? "الجمعة" : "Jumu'ah" }
        }
        switch p {
        case .fajr: return arabic ? "الفجر" : "Fajr"
        case .sunrise: return arabic ? "الشروق" : "Shurooq (sunrise)"
        case .dhuhr: return arabic ? "الظهر" : "Dhuhr"
        case .asr: return arabic ? "العصر" : "Asr"
        case .maghrib: return arabic ? "المغرب" : "Maghrib"
        case .isha: return arabic ? "العشاء" : "Isha"
        }
    }

    public static func formatTime(_ date: Date, timeZone: TimeZone, arabic: Bool, hour12: Bool) -> String {
        // Manual formatting: DateFormatter with ar-u-nu-arab returned empty
        // strings on device (build 40), hiding Arabic times entirely.
        var cal = Calendar(identifier: .gregorian); cal.timeZone = timeZone
        let c = cal.dateComponents([.hour, .minute], from: date)
        let h24 = c.hour ?? 0, m = c.minute ?? 0
        let mm = m < 10 ? "0\(m)" : "\(m)"
        if hour12 {
            let h = h24 % 12 == 0 ? 12 : h24 % 12
            let period = arabic ? (h24 < 12 ? "ص" : "م") : (h24 < 12 ? "AM" : "PM")
            let raw = "\(h):\(mm) \(period)"
            return arabic ? arabicDigits(raw) : raw
        }
        let hh = h24 < 10 ? "0\(h24)" : "\(h24)"
        let raw = "\(hh):\(mm)"
        return arabic ? arabicDigits(raw) : raw
    }

    public static func gregorianString(_ day: Day, arabic: Bool) -> String {
        var cal = Calendar(identifier: .gregorian); cal.timeZone = day.timeZone
        let c = cal.dateComponents([.weekday, .day, .month, .year], from: day.date)
        let wdAr = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"]
        let wdEn = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]
        let moAr = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"]
        let moEn = ["January","February","March","April","May","June","July","August","September","October","November","December"]
        let wd = max(0, min(6, (c.weekday ?? 1) - 1)), mo = max(0, min(11, (c.month ?? 1) - 1))
        if arabic { return arabicDigits("\(wdAr[wd])، \(c.day ?? 1) \(moAr[mo]) \(c.year ?? 0)") }
        return "\(wdEn[wd]), \(c.day ?? 1) \(moEn[mo]) \(c.year ?? 0)"
    }

    public static func hijriString(_ day: Day, arabic: Bool, adj: Int) -> String {
        let date = Calendar.current.date(byAdding: .day, value: adj, to: day.date) ?? day.date
        var cal = Calendar(identifier: .islamicUmmAlQura); cal.timeZone = day.timeZone
        let c = cal.dateComponents([.day, .month, .year], from: date)
        let moAr = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"]
        let moEn = ["Muharram","Safar","Rabi al-Awwal","Rabi al-Thani","Jumada al-Ula","Jumada al-Akhirah","Rajab","Shaban","Ramadan","Shawwal","Dhu al-Qadah","Dhu al-Hijjah"]
        let mo = max(0, min(11, (c.month ?? 1) - 1))
        if arabic { return arabicDigits("\(c.day ?? 1) \(moAr[mo]) \(c.year ?? 0) هـ") }
        return "\(c.day ?? 1) \(moEn[mo]) \(c.year ?? 0) AH"
    }

    /// Whole seconds, clamped so non-finite or absurd intervals (e.g. a
    /// prayer days away while browsing) can never trap on Int conversion.
    private static func safeTotalSeconds(_ seconds: TimeInterval) -> Int {
        guard seconds.isFinite else { return 0 }
        return Int(min(max(seconds.rounded(), 0), 400 * 24 * 3600))
    }

    /// h:mm:ss when there are hours, otherwise mm:ss with no leading
    /// zero hour (e.g. ١٥:٢٣) so VoiceOver does not read ٠ as midnight.
    public static func durationString(_ seconds: TimeInterval, arabic: Bool) -> String {
        let total = safeTotalSeconds(seconds)
        let h = total / 3600, m = (total % 3600) / 60, s = total % 60
        let raw = h > 0 ? String(format: "%d:%02d:%02d", h, m, s)
                        : String(format: "%d:%02d", m, s)
        return arabic ? arabicDigits(raw) : raw
    }

    /// Minutes:seconds, e.g. 13:51 (Arabic digits when arabic).
    public static func durationMMSS(_ seconds: TimeInterval, arabic: Bool) -> String {
        let total = safeTotalSeconds(seconds)
        let raw = String(format: "%d:%02d", total / 60, total % 60)
        return arabic ? arabicDigits(raw) : raw
    }

    /// Spoken duration in words for VoiceOver, so ٢٢:٥٣ is read as
    /// «اثنتان وعشرون دقيقة وثلاث وخمسون ثانية», not as a clock time.
    /// Zero parts are omitted.
    public static func durationWords(_ seconds: TimeInterval, arabic: Bool) -> String {
        // Browsing future days makes the next adhan days away, so split
        // out whole days first: hours then stay under 24 (build 47 passed
        // e.g. 240 hours into the 1...59 word tables and crashed).
        let total = safeTotalSeconds(seconds)
        let d = total / 86400, h = (total % 86400) / 3600
        let m = (total % 3600) / 60, s = total % 60
        if arabic {
            var parts: [String] = []
            if d > 0 { parts.append(arabicDays(d)) }
            if h > 0 { parts.append(arabicUnit(h, one: "ساعة واحدة", two: "ساعتان", few: "ساعات", many: "ساعة")) }
            if m > 0 { parts.append(arabicUnit(m, one: "دقيقة واحدة", two: "دقيقتان", few: "دقائق", many: "دقيقة")) }
            if s > 0 { parts.append(arabicUnit(s, one: "ثانية واحدة", two: "ثانيتان", few: "ثوانٍ", many: "ثانية")) }
            return parts.isEmpty ? "صفر ثانية" : parts.joined(separator: " و")
        }
        var parts: [String] = []
        if d > 0 { parts.append("\(englishNumber(d)) \(d == 1 ? "day" : "days")") }
        if h > 0 { parts.append("\(englishNumber(h)) \(h == 1 ? "hour" : "hours")") }
        if m > 0 { parts.append("\(englishNumber(m)) \(m == 1 ? "minute" : "minutes")") }
        if s > 0 { parts.append("\(englishNumber(s)) \(s == 1 ? "second" : "seconds")") }
        return parts.isEmpty ? "zero seconds" : parts.joined(separator: " and ")
    }

    /// «يوم واحد» / «يومان» / «٣ أيام» / «١١ يومًا» / «١٠٠ يوم».
    /// Digits beyond two: VoiceOver reads the number itself, and the
    /// browsing clamp keeps this within about a year.
    private static func arabicDays(_ d: Int) -> String {
        switch d {
        case 1: return "يوم واحد"
        case 2: return "يومان"
        case 3...10: return "\(arabicDigits("\(d)")) أيام"
        case 11...99: return "\(arabicDigits("\(d)")) يومًا"
        default: return "\(arabicDigits("\(d)")) يوم"
        }
    }

    private static func arabicUnit(_ n: Int, one: String, two: String, few: String, many: String) -> String {
        switch n {
        case 1: return one
        case 2: return two
        case 3...10: return "\(arabicNumberFeminine(n)) \(few)"
        default: return "\(arabicNumberFeminine(n)) \(many)"
        }
    }

    /// Feminine Arabic number words (ساعة/دقيقة/ثانية are feminine), 1...99.
    /// Anything outside falls back to digits instead of indexing past the
    /// tables (the build-47 crash: tens[n / 10] with n >= 60).
    private static func arabicNumberFeminine(_ n: Int) -> String {
        let ones = ["", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست", "سبع", "ثماني", "تسع"]
        let tens = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون",
                    "ستون", "سبعون", "ثمانون", "تسعون"]
        switch n {
        case ..<1, 100...: return arabicDigits("\(n)")
        case 1...9: return ones[n]
        case 10: return "عشر"
        case 11: return "إحدى عشرة"
        case 12: return "اثنتا عشرة"
        case 13...19: return "\(ones[n - 10]) عشرة"
        default:
            let t = tens[n / 10], o = n % 10
            if o == 0 { return t }
            let oneWord = o == 1 ? "إحدى" : ones[o]
            return "\(oneWord) و\(t)"
        }
    }

    private static func englishNumber(_ n: Int) -> String {
        let ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
                    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
                    "seventeen", "eighteen", "nineteen"]
        let tens = ["", "", "twenty", "thirty", "forty", "fifty",
                    "sixty", "seventy", "eighty", "ninety"]
        // Out-of-table values (days can exceed 99 while browsing) fall
        // back to digits rather than indexing past the arrays.
        if n < 0 || n >= 100 { return "\(n)" }
        if n < 20 { return ones[n] }
        let o = n % 10
        return o == 0 ? tens[n / 10] : "\(tens[n / 10])-\(ones[o])"
    }

    public static func arabicDigits(_ s: String) -> String {
        let map: [Character: Character] = ["0": "٠", "1": "١", "2": "٢", "3": "٣", "4": "٤",
                                           "5": "٥", "6": "٦", "7": "٧", "8": "٨", "9": "٩", ".": "٫"]
        return String(s.map { map[$0] ?? $0 })
    }
}

public struct Muezzin: Identifiable, Hashable {
    public let id: String; public let nameAr: String; public let nameEn: String
    public func name(arabic: Bool) -> String { arabic ? nameAr : nameEn }
}

public enum Muezzins {
    public static let all: [Muezzin] = [
        Muezzin(id: "haram", nameAr: "أذان الحرم المكي", nameEn: "Masjid al-Haram adhan (Makkah)"),
        Muezzin(id: "haram_fajr", nameAr: "أذان الحرم المكي (الفجر)", nameEn: "Masjid al-Haram adhan (Fajr)"),
        Muezzin(id: "madani", nameAr: "أذان المسجد النبوي", nameEn: "Masjid an-Nabawi adhan (Madinah)"),
        Muezzin(id: "madani_fajr", nameAr: "أذان المسجد النبوي (الفجر)", nameEn: "Masjid an-Nabawi adhan (Fajr)"),
        Muezzin(id: "abdulbasit", nameAr: "عبد الباسط عبد الصمد", nameEn: "Abdul Basit Abdus Samad"),
        Muezzin(id: "abdulbasit_fajr", nameAr: "عبد الباسط عبد الصمد (أذان الفجر)", nameEn: "Abdul Basit Abdus Samad (Fajr)"),
        Muezzin(id: "ali_mulla", nameAr: "علي ملا (أذان مكة)", nameEn: "Ali Mulla (Makkah adhan)"),
        Muezzin(id: "minshawi", nameAr: "محمد صديق المنشاوي", nameEn: "Mohamed Siddiq El-Minshawi"),
        Muezzin(id: "afasy", nameAr: "مشاري العفاسي", nameEn: "Mishary Alafasy"),
        Muezzin(id: "afasy_fajr", nameAr: "مشاري العفاسي (أذان الفجر)", nameEn: "Mishary Alafasy (Fajr adhan)"),
        Muezzin(id: "zahrani", nameAr: "منصور الزهراني", nameEn: "Mansour Al-Zahrani"),
        Muezzin(id: "qatami", nameAr: "ناصر القطامي", nameEn: "Nasser Al-Qatami"),
        Muezzin(id: "filkawi", nameAr: "ياسر الفيلكاوي", nameEn: "Yasser Al-Filkawi"),
        Muezzin(id: "azeez", nameAr: "عاقب عزيز", nameEn: "Aaqib Azeez"),
        Muezzin(id: "cc0adhan", nameAr: "أذان هادئ (تسجيل حر)", nameEn: "Calm adhan (free recording)"),
    ]
    public static let noT4: Set<String> = ["afasy", "afasy_fajr"]

    public static func forPrayer(_ p: Prayer, settings s: AppSettings) -> String {
        var id = s.muezzinBy[p.rawValue]
        if id == nil || id == "default" {
            id = (p == .fajr && s.muezzinFajr != "same") ? s.muezzinFajr : s.muezzin
        }
        if !all.contains(where: { $0.id == id }) { id = "afasy" }
        return id!
    }

    /// Notification sound file key (takbir only), mirroring web nativeSound().
    public static func notificationSound(prayer p: Prayer, settings s: AppSettings) -> String? {
        switch s.alertSound {
        case "t4", "t2":
            if p == .sunrise { return "adhan_short" }
            var kind = s.alertSound
            let id = forPrayer(p, settings: s)
            if kind == "t4" && noT4.contains(id) { kind = "t2" }
            return "\(id)_\(kind)_v3"
        case "takbeer": return "takbeer"
        case "beep": return "beep"
        default: return nil
        }
    }
}

/// VoiceOver order helper.
///
/// User criteria: Arabic swipe-left (right-to-left gesture) advances to the
/// next logical element, English swipe-right advances, two-finger read-all
/// logical top-down, stop at the last element with no wrap, no sentinels.
///
/// iOS gives one accessibility order for swipe navigation and read-all, and
/// the swipe-right gesture always means "next in accessibility order".
/// In Arabic we therefore reverse the accessibility order with
/// accessibilitySortPriority: swipe-left then moves to the next *logical*
/// element and swipe-right goes back. The known tradeoff (same as the web
/// build) is that two-finger read-all may start from the end in Arabic;
/// whether native read-all follows sortPriority or visual order must be
/// validated on the user's device — it cannot be verified off-device.
/// English keeps natural logical order (swipe-right advances, read-all
/// top-down). Native lists stop at the last element without wrapping.
public extension View {
    /// Logical position `index` of `total` on the screen. In Arabic the
    /// accessibility sequence is reversed so swipe-left advances logically;
    /// in English the sequence is logical so swipe-right advances. Both use
    /// descending priority for earlier logical items within their sequence:
    /// Arabic sequence is reverse-logical, so priority is ascending index.
    func voOrder(_ index: Int, of total: Int, arabic: Bool) -> some View {
        accessibilitySortPriority(arabic ? Double(index + 1) : Double(total - index))
    }
}
