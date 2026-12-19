// QiblaView.swift — live native compass.
import SwiftUI
import UIKit

struct QiblaView: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var headingService: HeadingService
    @EnvironmentObject var audio: AudioService
    @State private var wasAligned = false
    @State private var lastTick = Date.distantPast
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }

    var body: some View {
        let loc = Core.resolve(store.settings)
        let bearing = PrayerCalc.qiblaBearing(lat: loc.lat, lon: loc.lon)
        let km = PrayerCalc.distanceKm(lat: loc.lat, lon: loc.lon,
                                       lat2: PrayerCalc.kaaba.lat, lon2: PrayerCalc.kaaba.lon)
        let heading = headingService.heading.map { PrayerCalc.fix($0 + store.settings.compassAdj, 360) }
        let diff = heading.map { signedDiff(bearing - $0) }
        let aligned = diff.map { abs($0) <= 3 } ?? false

        NavigationView {
            VStack(spacing: 20) {
                Image(systemName: "location.north.line.fill")
                    .font(.system(size: 72))
                    .rotationEffect(.degrees(diff ?? 0))
                    .foregroundColor(aligned ? .green : .primary)
                    .accessibilityHidden(true)
                Text(t("اتجاه القبلة من موقعك: \(Int(bearing.rounded())) درجة من الشمال. المسافة إلى الكعبة \(Int(km.rounded())) كم.",
                       "Qibla from your location: \(Int(bearing.rounded())) degrees from north. Distance to the Kaaba \(Int(km.rounded())) km."))
                    .multilineTextAlignment(.center)
                    .voOrder(0, of: 3, arabic: arabic)
                if headingService.running {
                    Text(statusText(diff: diff, aligned: aligned))
                        .font(.headline)
                        .voOrder(1, of: 3, arabic: arabic)
                }
                Button(headingService.running ? t("إيقاف البوصلة", "Stop compass")
                                              : t("تشغيل البوصلة", "Start compass")) {
                    if headingService.running { headingService.stop() } else { headingService.start() }
                }
                .voOrder(2, of: 3, arabic: arabic)
                Text(t("أمسك الجهاز مستويا وأبعده عن المعادن والمغناطيس. عند التوجه الصحيح يهتز الجهاز ويصدر الصوت الذي اخترته.",
                       "Hold the device flat and away from metal and magnets. When you face the right direction the device vibrates and plays your chosen sound."))
                    .font(.footnote).foregroundColor(.secondary)
                    .multilineTextAlignment(.center)
            }
            .padding()
            .navigationTitle(t("القبلة", "Qibla"))
            .onChange(of: aligned) { isAligned in
                if isAligned && !wasAligned {
                    if store.settings.vibrate {
                        UINotificationFeedbackGenerator().notificationOccurred(.success)
                    }
                    let align = store.settings.alignSound
                    if align == "takbeer" { audio.playBundledCAF("takbeer") }
                    else if align == "adhan" { audio.playBundledCAF("adhan_short") }
                    else if align.hasPrefix("muezzin:") {
                        audio.toggle(muezzinID: String(align.dropFirst("muezzin:".count)), kind: "t2")
                    }
                    UIAccessibility.post(notification: .announcement,
                                         argument: t("أنت باتجاه القبلة", "You are facing the Qibla"))
                }
                wasAligned = isAligned
            }
            .onChange(of: heading ?? -1) { _ in
                guard headingService.running, store.settings.guide, let diff = diff, !aligned else { return }
                let interval = max(0.15, min(1.2, abs(diff) / 90))
                if Date().timeIntervalSince(lastTick) >= interval {
                    lastTick = Date()
                    // Tick SOUND always (when guide on), independent of vibration setting.
                    audio.playTick(volume: store.settings.vol)
                    if store.settings.vibrate {
                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    }
                }
            }
            .onDisappear { headingService.stop() }
        }
        .navigationViewStyle(.stack)
    }

    private func signedDiff(_ d: Double) -> Double {
        var x = PrayerCalc.fix(d, 360)
        if x > 180 { x -= 360 }
        return x
    }

    private func statusText(diff: Double?, aligned: Bool) -> String {
        guard let diff = diff else { return t("جاري قراءة الاتجاه…", "Reading direction…") }
        if aligned { return t("أنت باتجاه القبلة", "You are facing the Qibla") }
        let deg = Int(abs(diff).rounded())
        return diff > 0 ? t("لفّ يمينا \(deg) درجة", "Turn right \(deg) degrees")
                        : t("لفّ يسارا \(deg) درجة", "Turn left \(deg) degrees")
    }
}
