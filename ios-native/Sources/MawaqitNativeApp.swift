// MawaqitNativeApp.swift — native SwiftUI entry point (build 39 wiring).
// Same bundle ID/version as the web shell; web assets stay bundled only for
// the one-time settings migration and muezzin preview MP3s.
import SwiftUI
import UIKit
import UserNotifications

@main
struct MawaqitNativeApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @StateObject private var store = SettingsStore()
    @StateObject private var location = LocationService()
    @StateObject private var heading = HeadingService()
    @StateObject private var audio = AudioService()
    @State private var migration: SettingsMigration?
    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            TabView {
                TimesView()
                    .tabItem { Label(store.settings.isArabic ? "المواقيت" : "Prayer times", systemImage: "clock") }
                QiblaView()
                    .tabItem { Label(store.settings.isArabic ? "القبلة" : "Qibla", systemImage: "location.north.line") }
                SettingsView()
                    .tabItem { Label(store.settings.isArabic ? "الإعدادات" : "Settings", systemImage: "gearshape") }
            }
            .environmentObject(store)
            .environmentObject(location)
            .environmentObject(heading)
            .environmentObject(audio)
            .environment(\.layoutDirection, store.settings.isArabic ? .rightToLeft : .leftToRight)
            .environment(\.locale, Locale(identifier: store.settings.isArabic ? "ar" : "en"))
            .onAppear { startup() }
            .onChange(of: store.settings) { newValue in
                NotificationScheduler.reschedule(settings: newValue)
            }
            .onChange(of: scenePhase) { phase in
                if phase == .active {
                    NotificationScheduler.reschedule(settings: store.settings)
                    refreshLocationIfStale()
                }
            }
        }
    }

    private func startup() {
        location.onLocation = { lat, lon in
            var last = LastLocation()
            last.lat = lat; last.lon = lon
            last.ts = Date().timeIntervalSince1970 * 1000
            let nearest = allCities.min {
                PrayerCalc.distanceKm(lat: lat, lon: lon, lat2: $0.lat, lon2: $0.lon) <
                PrayerCalc.distanceKm(lat: lat, lon: lon, lat2: $1.lat, lon2: $1.lon)
            }
            if let nearest = nearest,
               PrayerCalc.distanceKm(lat: lat, lon: lon, lat2: nearest.lat, lon2: nearest.lon) < 35 {
                last.nameAr = nearest.nameAr; last.nameEn = nearest.nameEn
            } else {
                last.nameAr = String(format: "%.2f، %.2f", lat, lon)
                last.nameEn = String(format: "%.2f, %.2f", lat, lon)
            }
            store.settings.lastLoc = last
        }
        NotificationScheduler.requestPermission()
        if !UserDefaults.standard.bool(forKey: SettingsStore.migratedKey) {
            let m = SettingsMigration()
            migration = m
            m.run { migrated in
                DispatchQueue.main.async {
                    if let migrated = migrated {
                        store.settings = migrated
                    }
                    UserDefaults.standard.set(true, forKey: SettingsStore.migratedKey)
                    migration = nil
                    NotificationScheduler.reschedule(settings: store.settings)
                    refreshLocationIfStale()
                }
            }
        } else {
            NotificationScheduler.reschedule(settings: store.settings)
            refreshLocationIfStale()
        }
    }

    private func refreshLocationIfStale() {
        guard store.settings.locMode == "auto" else { return }
        let ts = store.settings.lastLoc?.ts ?? 0
        if Date().timeIntervalSince1970 * 1000 - ts > 15 * 60 * 1000 {
            location.request()
        }
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }
}

extension View {
    /// Inner (pushed) pages hide the bottom tab bar; only the top back
    /// button returns. Root tabs keep the tab bar.
    @ViewBuilder func hideTabBarOnPush() -> some View {
        if #available(iOS 16.0, *) {
            self.toolbar(.hidden, for: .tabBar)
        } else {
            self
        }
    }
}
