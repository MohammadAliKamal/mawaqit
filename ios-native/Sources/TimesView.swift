// TimesView.swift — native prayer times screen.
// VoiceOver: Arabic swipe-left advances logically (reversed accessibility
// order via voOrder), English swipe-right advances, native list stops at
// the last element without wrapping, no بداية/نهاية الصفحة sentinels.
// Day change: one-finger swipe right-to-left = previous day, left-to-right
// = next day; VoiceOver three-finger scroll uses the same directions.
import SwiftUI
import UIKit

struct TimesView: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var audio: AudioService
    @State private var dayOffset = 0
    @State private var now = Date()
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var s: AppSettings { store.settings }
    private var arabic: Bool { s.isArabic }
    private var loc: ResolvedLocation { Core.resolve(s) }

    /// Same swipe directions as before; only the state change is deferred
    /// out of the accessibility scroll action (mutating the List while
    /// VoiceOver is scrolling it crashed) and clamped to a safe range.
    private func changeDay(by delta: Int) {
        DispatchQueue.main.async {
            setDayOffset(Core.clampedDayOffset(dayOffset + delta))
        }
    }

    /// Sounds only: audible tap (respecting the app-sounds setting) plus a
    /// VoiceOver announcement of the new day, so a three-finger day change
    /// is heard, not silent. Gestures and day logic are unchanged.
    private func setDayOffset(_ newOffset: Int) {
        guard newOffset != dayOffset else { return }
        dayOffset = newOffset
        if s.sfx { audio.playTap(style: s.tapSound, volume: s.vol) }
        let day = Core.day(offset: newOffset, settings: s, loc: loc, now: now)
        let relative: String
        switch newOffset {
        case 0: relative = arabic ? "اليوم" : "Today"
        case 1: relative = arabic ? "غدا" : "Tomorrow"
        case -1: relative = arabic ? "أمس" : "Yesterday"
        default: relative = ""
        }
        let announcement = [relative,
                            Core.gregorianString(day, arabic: arabic),
                            Core.hijriString(day, arabic: arabic, adj: s.hijriAdj)]
            .filter { !$0.isEmpty }.joined(separator: arabic ? "، " : ", ")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
            UIAccessibility.post(notification: .announcement, argument: announcement)
        }
    }

    var body: some View {
        let day = Core.day(offset: dayOffset, settings: s, loc: loc, now: now)
        let prev = Core.day(offset: dayOffset - 1, settings: s, loc: loc, now: now)
        let nextDay = Core.day(offset: dayOffset + 1, settings: s, loc: loc, now: now)
        let events = Self.sortedEvents([prev, day, nextDay])
        let current = events.last { $0.1 <= now }
        let next = events.first { $0.1 > now }
        let total = 5 + Prayer.allCases.count // + back-to-today slot (was duplicate of last row)

        NavigationView {
            List {
                Section {
                    Text(loc.name(arabic: arabic))
                        .font(.headline)
                        .voOrder(0, of: total, arabic: arabic)
                    // One line, one VoiceOver element, only one text:
                    // before adhan «باقي على الأذان»; from the adhan for
                    // 30 minutes only «مضى على الأذان» in its place; after
                    // that back to remaining for the next prayer.
                    let remainingText = next.map {
                        arabic ? "باقي على الأذان \(Core.durationString($0.1.timeIntervalSince(now), arabic: true))"
                               : "Time remaining until adhan \(Core.durationString($0.1.timeIntervalSince(now), arabic: false))"
                    }
                    let elapsedText: String? = {
                        guard let current = current,
                              now.timeIntervalSince(current.1) < 1800 else { return nil }
                        return arabic
                            ? "مضى على الأذان \(Core.durationMMSS(now.timeIntervalSince(current.1), arabic: true))"
                            : "Time since adhan \(Core.durationMMSS(now.timeIntervalSince(current.1), arabic: false))"
                    }()
                    // VoiceOver hears the duration in words («اثنتان
                    // وعشرون دقيقة…»), not colon digits read as a clock
                    // time; the visual text stays digits.
                    let remainingSpoken = next.map {
                        arabic ? "باقي على الأذان \(Core.durationWords($0.1.timeIntervalSince(now), arabic: true))"
                               : "Time remaining until adhan \(Core.durationWords($0.1.timeIntervalSince(now), arabic: false))"
                    }
                    let elapsedSpoken: String? = {
                        guard let current = current,
                              now.timeIntervalSince(current.1) < 1800 else { return nil }
                        return arabic
                            ? "مضى على الأذان \(Core.durationWords(now.timeIntervalSince(current.1), arabic: true))"
                            : "Time since adhan \(Core.durationWords(now.timeIntervalSince(current.1), arabic: false))"
                    }()
                    let countdownText = elapsedText ?? remainingText ?? ""
                    let countdownSpoken = elapsedSpoken ?? remainingSpoken ?? countdownText
                    if !countdownText.isEmpty {
                        Text(countdownText)
                            .font(.headline.monospacedDigit())
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel(countdownSpoken)
                            .voOrder(1, of: total, arabic: arabic)
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(dayLabel(day))
                        Text(Core.gregorianString(day, arabic: arabic))
                        Text(Core.hijriString(day, arabic: arabic, adj: s.hijriAdj))
                    }
                    .font(.subheadline)
                    .accessibilityElement(children: .combine)
                    .voOrder(3, of: total, arabic: arabic)
                }
                Section {
                    ForEach(Array(Prayer.allCases.enumerated()), id: \.element) { idx, prayer in
                        row(prayer: prayer, day: day, current: current, next: next)
                            .voOrder(4 + idx, of: total, arabic: arabic)
                    }
                }
                if dayOffset != 0 {
                    Section {
                        Button(arabic ? "العودة إلى اليوم" : "Back to today") { setDayOffset(0) }
                            .voOrder(total - 1, of: total, arabic: arabic)
                    }
                }
            }
            .navigationTitle(arabic ? "المواقيت" : "Prayer Times")
            .gesture(DragGesture(minimumDistance: 40).onEnded { v in
                if v.translation.width < 0 { changeDay(by: -1) }       // right-to-left: previous day
                else if v.translation.width > 0 { changeDay(by: 1) }  // left-to-right: next day
            })
            .accessibilityScrollAction { edge in
                switch edge {
                case .leading: changeDay(by: 1)
                case .trailing: changeDay(by: -1)
                default: break
                }
            }
        }
        .navigationViewStyle(.stack)
        // While browsing another day, stop the 1-second churn: rebuilding
        // the list/accessibility tree every second during VoiceOver
        // three-finger scrolling is what crashed the app. Countdown/tags
        // only matter on today (dayOffset == 0).
        .onReceive(timer) { if dayOffset == 0 { now = $0 } }
    }

    private static func sortedEvents(_ days: [Core.Day]) -> [(Prayer, Date, Core.Day)] {
        var events: [(Prayer, Date, Core.Day)] = []
        for d in days {
            for p in Prayer.allCases { if let t = d.times[p] { events.append((p, t, d)) } }
        }
        return events.sorted { $0.1 < $1.1 }
    }

    private func tagText(prayer: Prayer, day: Core.Day,
                         current: (Prayer, Date, Core.Day)?,
                         next: (Prayer, Date, Core.Day)?) -> String {
        guard dayOffset == 0 else { return "" }
        if next?.0 == prayer && next?.2.day == day.day { return arabic ? "القادمة" : "Next" }
        if current?.0 == prayer && current?.2.day == day.day { return arabic ? "الحالية" : "Current" }
        return ""
    }

    private func dayLabel(_ day: Core.Day) -> String {
        if dayOffset == 0 { return arabic ? "اليوم" : "Today" }
        if dayOffset == 1 { return arabic ? "غدا" : "Tomorrow" }
        if dayOffset == -1 { return arabic ? "أمس" : "Yesterday" }
        return Core.gregorianString(day, arabic: arabic)
    }

    @ViewBuilder
    private func row(prayer: Prayer, day: Core.Day,
                     current: (Prayer, Date, Core.Day)?, next: (Prayer, Date, Core.Day)?) -> some View {
        let name = Core.prayerName(prayer, arabic: arabic, day: day)
        let timeText = day.times[prayer].map {
            Core.formatTime($0, timeZone: loc.timeZone, arabic: arabic, hour12: s.hour12)
        } ?? "--"
        let tag = tagText(prayer: prayer, day: day, current: current, next: next)
        let label = tag.isEmpty ? "\(name) \(timeText)" : "\(name) \(timeText) \(tag)"
        if prayer == .sunrise {
            HStack {
                Text(name); Spacer()
                if !tag.isEmpty { Text(tag).font(.caption).foregroundColor(.secondary) }
                Text(timeText).monospacedDigit()
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(label)
        } else {
            NavigationLink(destination: MuezzinPickerView(prayer: prayer).hideTabBarOnPush()) {
                HStack {
                    Text(name); Spacer()
                    if !tag.isEmpty { Text(tag).font(.caption).foregroundColor(.secondary) }
                    Text(timeText).monospacedDigit()
                }
            }
            .accessibilityLabel(label)
            .accessibilityHint(arabic ? "لاختيار مؤذن هذه الصلاة" : "Choose the muezzin for this prayer")
        }
    }
}

/// Per-prayer muezzin picker (also reused for general/Fajr selection).
struct MuezzinPickerView: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var audio: AudioService
    var prayer: Prayer? = nil       // nil = general muezzin
    var fajrOnly: Bool = false
    private var arabic: Bool { store.settings.isArabic }

    private var selectedID: String {
        if let prayer = prayer {
            return store.settings.muezzinBy[prayer.rawValue] ?? "default"
        }
        return fajrOnly ? store.settings.muezzinFajr : store.settings.muezzin
    }

    private func select(_ id: String) {
        if let prayer = prayer {
            store.settings.muezzinBy[prayer.rawValue] = id
        } else if fajrOnly {
            store.settings.muezzinFajr = id
        } else {
            store.settings.muezzin = id
        }
    }

    var body: some View {
        let options: [(String, String)] =
            (prayer != nil ? [("default", arabic ? "المؤذن العام (الافتراضي)" : "General muezzin (default)")]
             : fajrOnly ? [("same", arabic ? "نفس المؤذن" : "Same muezzin")] : [])
            + Muezzins.all.map { ($0.id, $0.name(arabic: arabic)) }
        List {
            ForEach(Array(options.enumerated()), id: \.element.0) { idx, option in
                HStack {
                    Button {
                        select(option.0)
                        if store.settings.sfx { audio.playTap(style: store.settings.tapSound, volume: store.settings.vol) }
                        UIAccessibility.post(notification: .announcement, argument: arabic ? "تم الاختيار" : "Selected")
                    } label: {
                        HStack {
                            Text(option.1)
                            Spacer()
                            if selectedID == option.0 {
                                Image(systemName: "checkmark")
                                    .accessibilityLabel(arabic ? "تم الاختيار" : "Selected")
                            }
                        }
                    }
                    .accessibilityLabel(option.1 + (selectedID == option.0 ? (arabic ? "، تم الاختيار" : ", selected") : ""))
                    if option.0 != "default" && option.0 != "same" {
                        Button {
                            audio.toggle(muezzinID: option.0, kind: store.settings.alertSound == "t2" ? "t2" : "t4")
                        } label: {
                            Image(systemName: audio.playingID == option.0 ? "stop.fill" : "play.fill")
                        }
                        .buttonStyle(.borderless)
                        .accessibilityLabel((audio.playingID == option.0
                                             ? (arabic ? "إيقاف" : "Stop")
                                             : (arabic ? "تشغيل" : "Play")) + " \(option.1)")
                    }
                }
                .voOrder(idx, of: options.count, arabic: arabic)
            }
        }
        .navigationTitle(title)
        .onDisappear { audio.stop() }
    }

    private var title: String {
        if let prayer = prayer {
            let name = Core.prayerName(prayer, arabic: arabic)
            return arabic ? "مؤذن \(name)" : "Muezzin for \(name)"
        }
        if fajrOnly { return arabic ? "مؤذن الفجر" : "Fajr muezzin" }
        return arabic ? "صوت المؤذن" : "Muezzin voice"
    }
}
