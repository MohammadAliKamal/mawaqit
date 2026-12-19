// MawaqitNativeApp.swift — entry point for the native rewrite.
// NOT wired into ios/project.yml yet: the shipping target still builds the
// WKWebView version. Switch-over plan is in PLAN.md.
import SwiftUI

@main
struct MawaqitNativeApp: App {
    @StateObject private var store = SettingsStore()
    var body: some Scene {
        WindowGroup {
            TabView {
                TimesView()
                    .tabItem { Label("المواقيت", systemImage: "clock") }
                QiblaView()
                    .tabItem { Label("القبلة", systemImage: "location.north.line") }
                SettingsView()
                    .tabItem { Label("الإعدادات", systemImage: "gearshape") }
            }
            .environmentObject(store)
            .environment(\.layoutDirection, store.settings.lang == "en" ? .leftToRight : .rightToLeft)
        }
    }
}

struct QiblaView: View {
    @EnvironmentObject var store: SettingsStore
    var body: some View {
        let city = allCities.first { $0.id == store.settings.city } ?? allCities[0]
        let bearing = PrayerCalc.qiblaBearing(lat: city.lat, lon: city.lon)
        let km = PrayerCalc.distanceKm(lat: city.lat, lon: city.lon,
                                       lat2: PrayerCalc.kaaba.lat, lon2: PrayerCalc.kaaba.lon)
        return VStack(spacing: 16) {
            Image(systemName: "location.north.line.fill").font(.system(size: 64))
            Text("اتجاه القبلة: \(Int(bearing.rounded()))°")
            Text("المسافة إلى الكعبة: \(Int(km.rounded())) كم")
            // TODO: live compass (CLLocationManager heading, reuse Heading.swift),
            // alignment sound/vibration/guide ticks, compassAdj — see PLAN.md.
        }
        .accessibilityElement(children: .combine)
    }
}
