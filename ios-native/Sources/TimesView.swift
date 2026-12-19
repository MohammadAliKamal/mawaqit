// TimesView.swift — core screen skeleton: city, countdown, day list.
// VoiceOver notes (user requirements carried from the web version):
//  * Arabic: swipe LEFT advances to next element, swipe RIGHT goes back.
//    In native SwiftUI, VoiceOver order follows view order and the system
//    gesture mapping cannot be inverted per-app. Strategy in PLAN.md:
//    keep logical order; validate on device whether native RTL behaviour
//    already matches the user's expectation, else apply
//    .accessibilitySortPriority reversal in Arabic only (same tradeoff as
//    web: read-all then starts from the end).
//  * End of page must stop like a wall (no wrap to first element):
//    native lists already stop; verify on device, no sentinel needed.
//  * Day change: one-finger swipe RTL = previous day, LTR = next day;
//    VoiceOver three-finger same directions (.accessibilityScrollAction).
import SwiftUI

struct TimesView: View {
    @EnvironmentObject var store: SettingsStore
    @State private var dayOffset = 0
    @State private var now = Date()
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var city: City { allCities.first { $0.id == store.settings.city } ?? allCities[0] }
    private var isArabic: Bool { store.settings.lang == "ar" || (store.settings.lang == "auto" && Locale.current.language.languageCode?.identifier == "ar") }

    private func times(for offset: Int) -> [Prayer: Date] {
        let s = store.settings
        let date = Calendar.current.date(byAdding: .day, value: offset, to: now)!
        let hijri = Calendar(identifier: .islamicUmmAlQura)
        let isRamadan = hijri.component(.month, from: date) == 9
        let p = PrayerCalc.params(method: s.method, asrFactor: Double(s.asr),
                                  lat: city.lat, lon: city.lon, isRamadan: isRamadan, custom: s.custom)
        return PrayerCalc.compute(date: date, timeZone: city.timeZone,
                                  lat: city.lat, lon: city.lon, params: p, offsets: s.offsetMap)
    }

    private func name(_ prayer: Prayer) -> String {
        let ar: [Prayer: String] = [.fajr: "الفجر", .sunrise: "الشروق", .dhuhr: "الظهر",
                                    .asr: "العصر", .maghrib: "المغرب", .isha: "العشاء"]
        let en: [Prayer: String] = [.fajr: "Fajr", .sunrise: "Sunrise", .dhuhr: "Dhuhr",
                                    .asr: "Asr", .maghrib: "Maghrib", .isha: "Isha"]
        // TODO: Friday Dhuhr -> Jumu'ah label, as in web pName().
        return (isArabic ? ar : en)[prayer]!
    }

    var body: some View {
        let today = times(for: dayOffset)
        let next = Prayer.allCases.compactMap { p in today[p].map { (p, $0) } }
            .first { $0.1 > now }
        NavigationStack {
            List {
                Section {
                    Text(isArabic ? city.nameAr : city.nameEn)
                        .font(.headline)
                    if let next {
                        Text("\(name(next.0)) — \(next.1, style: .time)")
                        Text(next.1, style: .relative) // countdown placeholder; format h:mm:ss next pass
                            .font(.largeTitle.monospacedDigit())
                    }
                }
                Section {
                    ForEach(Prayer.allCases, id: \.self) { prayer in
                        HStack {
                            Text(name(prayer))
                            Spacer()
                            if let t = today[prayer] {
                                Text(t, format: .dateTime.hour().minute())
                                    .monospacedDigit()
                            }
                        }
                        .accessibilityElement(children: .combine)
                        // TODO: tap row -> per-prayer muezzin picker (web openMzPage).
                    }
                }
            }
            .navigationTitle(isArabic ? "المواقيت" : "Prayer Times")
            .gesture(DragGesture(minimumDistance: 40).onEnded { v in
                // Arabic: right-to-left = previous day, left-to-right = next day.
                let rtl = isArabic
                if v.translation.width < 0 { dayOffset += rtl ? -1 : 1 }
                else if v.translation.width > 0 { dayOffset += rtl ? 1 : -1 }
            })
            .accessibilityScrollAction { edge in
                // Three-finger VoiceOver swipe, same directions as one finger.
                switch edge {
                case .leading: dayOffset += isArabic ? 1 : -1
                case .trailing: dayOffset += isArabic ? -1 : 1
                default: break
                }
            }
        }
        .onReceive(timer) { now = $0 }
    }
}
