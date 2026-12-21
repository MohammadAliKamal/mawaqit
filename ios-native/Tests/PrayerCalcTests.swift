// PrayerCalcTests.swift — golden values produced by the current JS calc
// (calc.js + app.js params) and cross-checked against published Awqaf tables
// and the build-34/35 device screenshots. All dates 2026-12-19.
import XCTest
@testable import MawaqitNative

final class PrayerCalcTests: XCTestCase {
    private func hhmm(_ times: [Prayer: Date], tz: String) -> [String] {
        let f = DateFormatter()
        f.timeZone = TimeZone(identifier: tz)
        f.dateFormat = "HH:mm"
        f.locale = Locale(identifier: "en_US_POSIX")
        return Prayer.allCases.map { f.string(from: times[$0]!) }
    }
    private func run(method: CalcMethod, lat: Double, lon: Double) -> [Prayer: Date] {
        let p = PrayerCalc.params(method: method, asrFactor: 1, lat: lat, lon: lon,
                                  isRamadan: false, custom: CustomParams())
        return PrayerCalc.compute(year: 2026, month: 12, day: 19, lat: lat, lon: lon, params: p)
    }

    func testKuwaitCityMatchesAwqafTable() {
        XCTAssertEqual(hhmm(run(method: .kuwait, lat: 29.3759, lon: 47.9774), tz: "Asia/Kuwait"),
                       ["05:12", "06:37", "11:45", "14:34", "16:53", "18:16"])
    }
    func testJahraRoundsUpOnly() {
        // Build 35 precaution: Jahra ceil; capital above stays exact.
        XCTAssertEqual(hhmm(run(method: .kuwait, lat: 29.3375, lon: 47.6581), tz: "Asia/Kuwait"),
                       ["05:14", "06:39", "11:47", "14:36", "16:55", "18:17"])
    }
    func testAhmadiAndWafraExact() {
        XCTAssertEqual(hhmm(run(method: .kuwait, lat: 29.0769, lon: 48.0838), tz: "Asia/Kuwait"),
                       ["05:11", "06:36", "11:45", "14:35", "16:53", "18:16"])
        XCTAssertEqual(hhmm(run(method: .kuwait, lat: 28.567, lon: 48.083), tz: "Asia/Kuwait"),
                       ["05:11", "06:35", "11:45", "14:36", "16:54", "18:16"])
    }
    func testRiyadhUmmAlQura() {
        XCTAssertEqual(hhmm(run(method: .ummalqura, lat: 24.7136, lon: 46.6753), tz: "Asia/Riyadh"),
                       ["05:08", "06:32", "11:50", "14:49", "17:09", "18:39"])
    }
    func testTurkeyAdjustments() {
        XCTAssertEqual(hhmm(run(method: .turkey, lat: 41.0082, lon: 28.9784), tz: "Europe/Istanbul"),
                       ["06:45", "08:17", "13:06", "15:24", "17:45", "19:12"])
    }
    func testUAEAdjustments() {
        XCTAssertEqual(hhmm(run(method: .uae, lat: 25.2048, lon: 55.2708), tz: "Asia/Dubai"),
                       ["05:36", "06:56", "12:19", "15:17", "17:36", "18:56"])
    }
    func testUserOffsetAddedAfterRounding() {
        let p = PrayerCalc.params(method: .kuwait, asrFactor: 1, lat: 29.3375, lon: 47.6581,
                                  isRamadan: false, custom: CustomParams())
        let t = PrayerCalc.compute(year: 2026, month: 12, day: 19, lat: 29.3375, lon: 47.6581,
                                   params: p, offsets: [.maghrib: 15])
        XCTAssertEqual(hhmm(t, tz: "Asia/Kuwait")[4], "17:10") // user's +15 Maghrib
    }
    func testDurationNoLeadingZeroHour() {
        // Under an hour: mm:ss only, no ٠: prefix (VoiceOver: midnight).
        XCTAssertEqual(Core.durationString(15 * 60 + 23, arabic: true), "١٥:٢٣")
        XCTAssertEqual(Core.durationString(15 * 60 + 23, arabic: false), "15:23")
        XCTAssertEqual(Core.durationString(5 * 60 + 3, arabic: false), "5:03")
        // An hour or more: h:mm:ss, hour without leading zero.
        XCTAssertEqual(Core.durationString(3600 + 15 * 60 + 23, arabic: true), "١:١٥:٢٣")
        XCTAssertEqual(Core.durationString(10 * 3600 + 43 * 60 + 45, arabic: false), "10:43:45")
        XCTAssertEqual(Core.durationMMSS(13 * 60 + 51, arabic: true), "١٣:٥١")
    }
    func testDurationWordsForVoiceOver() {
        // ٢٢:٥٣ spoken as words, not a clock time.
        XCTAssertEqual(Core.durationWords(22 * 60 + 53, arabic: true),
                       "اثنتان وعشرون دقيقة وثلاث وخمسون ثانية")
        XCTAssertEqual(Core.durationWords(22 * 60 + 53, arabic: false),
                       "twenty-two minutes and fifty-three seconds")
        // Singular / dual / few / zero parts omitted.
        XCTAssertEqual(Core.durationWords(3600, arabic: true), "ساعة واحدة")
        XCTAssertEqual(Core.durationWords(2 * 3600 + 2 * 60 + 2, arabic: true),
                       "ساعتان ودقيقتان وثانيتان")
        XCTAssertEqual(Core.durationWords(3 * 60 + 5, arabic: true), "ثلاث دقائق وخمس ثوانٍ")
        XCTAssertEqual(Core.durationWords(10 * 3600 + 43 * 60 + 45, arabic: true),
                       "عشر ساعات وثلاث وأربعون دقيقة وخمس وأربعون ثانية")
        XCTAssertEqual(Core.durationWords(60, arabic: false), "one minute")
        XCTAssertEqual(Core.durationWords(0, arabic: true), "صفر ثانية")
    }
    func testDurationWordsLargeHoursWhileBrowsingDays() {
        // Build 47 crash: browsing future days put 60+ hours into the
        // 1...59 word tables (Core.swift arabicNumberFeminine index).
        // 3 days exactly, and 10 days + 5 hours, Arabic and English.
        XCTAssertEqual(Core.durationWords(3 * 86400, arabic: true), "٣ أيام")
        XCTAssertEqual(Core.durationWords(10 * 86400 + 5 * 3600, arabic: true),
                       "١٠ أيام وخمس ساعات")
        XCTAssertEqual(Core.durationWords(10 * 86400 + 5 * 3600, arabic: false),
                       "ten days and five hours")
        // One/two days and 11+ / 100+ day forms.
        XCTAssertEqual(Core.durationWords(86400, arabic: true), "يوم واحد")
        XCTAssertEqual(Core.durationWords(2 * 86400 + 3600, arabic: true),
                       "يومان وساعة واحدة")
        XCTAssertEqual(Core.durationWords(11 * 86400, arabic: true), "١١ يومًا")
        XCTAssertEqual(Core.durationWords(366 * 86400, arabic: true), "٣٦٦ يوم")
        XCTAssertEqual(Core.durationWords(366 * 86400, arabic: false), "366 days")
        // 60...99 hours no longer overflow even before day splitting
        // would apply, and absurd/non-finite input cannot trap.
        XCTAssertEqual(Core.durationWords(60 * 3600, arabic: true),
                       "يومان واثنتا عشرة ساعة")
        XCTAssertEqual(Core.durationWords(-5000, arabic: true), "صفر ثانية")
        XCTAssertEqual(Core.durationWords(.nan, arabic: false), "zero seconds")
        XCTAssertEqual(Core.durationWords(.infinity, arabic: true), "صفر ثانية")
        XCTAssertFalse(Core.durationWords(1e12, arabic: true).isEmpty)
        XCTAssertFalse(Core.durationString(1e12, arabic: true).isEmpty)
    }
    func testDayOffsetClampForSwipeBrowsing() {
        XCTAssertEqual(Core.clampedDayOffset(0), 0)
        XCTAssertEqual(Core.clampedDayOffset(366), 366)
        XCTAssertEqual(Core.clampedDayOffset(100000), 366)
        XCTAssertEqual(Core.clampedDayOffset(-100000), -366)
    }
    func testQiblaFromKuwaitCity() {
        XCTAssertEqual(PrayerCalc.qiblaBearing(lat: 29.3759, lon: 47.9774), 224.7, accuracy: 0.5)
    }
}
