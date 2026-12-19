// SettingsView.swift — skeleton mirroring web settings pages:
// الموقع، طريقة الحساب، تعديل الدقائق، التنبيهات، المؤذن، القبلة، الأصوات، العرض، عن التطبيق.
import SwiftUI

struct SettingsView: View {
    @EnvironmentObject var store: SettingsStore
    private var s: Binding<AppSettings> { $store.settings }
    private var isArabic: Bool { store.settings.lang != "en" }

    var body: some View {
        NavigationStack {
            Form {
                Section(isArabic ? "الموقع" : "Location") {
                    Picker(isArabic ? "الموقع" : "Location", selection: s.locMode) {
                        Text("تلقائي حسب الموقع (GPS)").tag("auto")
                        Text("اختيار مدينة").tag("city")
                        Text("إحداثيات يدوية").tag("coords")
                    }
                    if store.settings.locMode == "city" {
                        Picker(isArabic ? "المدينة" : "City", selection: s.city) {
                            ForEach(allCities) { c in Text(isArabic ? c.nameAr : c.nameEn).tag(c.id) }
                        }
                    }
                    // TODO: GPS refresh (reuse Locator logic), manual lat/lon fields.
                }
                Section(isArabic ? "طريقة الحساب" : "Calculation") {
                    Picker(isArabic ? "طريقة الحساب" : "Method", selection: s.method) {
                        ForEach(CalcMethod.allCases, id: \.self) { m in
                            Text(isArabic ? m.nameAr : m.nameEn).tag(m)
                        }
                    }
                    Picker(isArabic ? "حساب العصر" : "Asr", selection: s.asr) {
                        Text("الجمهور").tag(1)
                        Text("الحنفية").tag(2)
                    }
                    // TODO: custom angles/minutes fields when method == .custom.
                }
                Section(isArabic ? "تعديل الدقائق لكل صلاة" : "Minute adjustments") {
                    ForEach(Prayer.allCases, id: \.self) { p in
                        Stepper("\(p.rawValue): \(store.settings.offsets[p.rawValue] ?? 0)",
                                value: Binding(get: { store.settings.offsets[p.rawValue] ?? 0 },
                                               set: { store.settings.offsets[p.rawValue] = $0 }),
                                in: -60...60)
                    }
                }
                Section(isArabic ? "التنبيهات والمؤذن" : "Alerts & Muezzin") {
                    Toggle(isArabic ? "التنبيهات" : "Alerts", isOn: s.alertsOn)
                    // TODO: per-prayer alert toggles, muezzin picker (15 voices,
                    // preview playback), Fajr muezzin, per-prayer muezzin.
                }
                Section(isArabic ? "العرض" : "Display") {
                    Picker(isArabic ? "اللغة" : "Language", selection: s.lang) {
                        Text("تلقائي").tag("auto"); Text("العربية").tag("ar"); Text("English").tag("en")
                    }
                    Toggle("12 ساعة", isOn: s.hour12)
                    // TODO: Hijri adjustment stepper.
                }
            }
            .navigationTitle(isArabic ? "الإعدادات" : "Settings")
        }
    }
}
