// SettingsView.swift — native settings mirroring the web sections:
// الموقع، طريقة الحساب، تعديل الدقائق، التنبيهات، المؤذن، القبلة، الأصوات،
// العرض، عن التطبيق.
import SwiftUI
import UIKit

struct SettingsView: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var location: LocationService
    @EnvironmentObject var audio: AudioService
    @State private var notifAllowed: Bool? = nil
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }

    var body: some View {
        NavigationView {
            Form {
                locationSection
                calcSection
                offsetsSection
                alertsSection
                muezzinSection
                qiblaSection
                soundsSection
                displaySection
                aboutSection
            }
            .navigationTitle(t("الإعدادات", "Settings"))
            .onAppear {
                NotificationScheduler.authorizationStatus { ok in
                    DispatchQueue.main.async { notifAllowed = ok }
                }
            }
        }
        .navigationViewStyle(.stack)
    }

    private var locationSection: some View {
        Section(t("الموقع", "Location")) {
            Picker(t("الموقع", "Location"), selection: s.locMode) {
                Text(t("تلقائي حسب الموقع (GPS)", "Automatic (GPS)")).tag("auto")
                Text(t("اختيار مدينة", "Choose a city")).tag("city")
                Text(t("إحداثيات يدوية", "Manual coordinates")).tag("coords")
            }
            if store.settings.locMode == "city" {
                Picker(t("المدينة", "City"), selection: s.city) {
                    ForEach(allCities) { c in Text(arabic ? c.nameAr : c.nameEn).tag(c.id) }
                }
            }
            if store.settings.locMode == "auto" {
                Text(Core.resolve(store.settings).name(arabic: arabic))
                Button(t("تحديث الموقع الآن", "Update location now")) { location.request() }
                if location.statusText == "denied" || location.statusText == "failed" {
                    Text(t("تعذر تحديد الموقع. تأكد من السماح للموقع في إعدادات الجهاز.",
                           "Could not get your location. Allow location in device settings."))
                        .font(.footnote).foregroundColor(.secondary)
                }
            }
            if store.settings.locMode == "coords" {
                HStack {
                    Text(t("خط العرض", "Latitude"))
                    Spacer()
                    TextField("29.3759", value: s.lat, format: .number)
                        .keyboardType(.decimalPad).multilineTextAlignment(.trailing)
                }
                HStack {
                    Text(t("خط الطول", "Longitude"))
                    Spacer()
                    TextField("47.9774", value: s.lon, format: .number)
                        .keyboardType(.decimalPad).multilineTextAlignment(.trailing)
                }
                TextField(t("اسم المكان (اختياري)", "Place name (optional)"), text: s.place)
            }
        }
    }

    private var calcSection: some View {
        Section(t("طريقة الحساب", "Calculation method")) {
            Picker(t("طريقة الحساب", "Method"), selection: s.method) {
                ForEach(CalcMethod.allCases, id: \.self) { m in
                    Text(arabic ? m.nameAr : m.nameEn).tag(m)
                }
            }
            Picker(t("حساب العصر", "Asr calculation"), selection: s.asr) {
                Text(t("الجمهور (شافعي ومالكي وحنبلي)", "Standard (Shafi, Maliki, Hanbali)")).tag(1)
                Text(t("الحنفي", "Hanafi")).tag(2)
            }
            if store.settings.method == .custom {
                Stepper("\(t("زاوية الفجر", "Fajr angle")): \(store.settings.custom.fajr, specifier: "%.1f")",
                        value: s.custom.fajr, in: 5...25, step: 0.5)
                Stepper("\(t("زاوية الشروق والغروب", "Sunrise/sunset angle")): \(store.settings.custom.shurooq, specifier: "%.3f")",
                        value: s.custom.shurooq, in: 0...2, step: 0.05)
                Picker(t("المغرب", "Maghrib"), selection: s.custom.maghribMode) {
                    Text(t("دقائق بعد الغروب", "Minutes after sunset")).tag(CustomParams.Mode.minutes)
                    Text(t("زاوية تحت الأفق", "Angle below horizon")).tag(CustomParams.Mode.angle)
                }
                Stepper("\(t("قيمة المغرب", "Maghrib value")): \(store.settings.custom.maghribVal, specifier: "%.1f")",
                        value: s.custom.maghribVal, in: 0...30, step: 0.5)
                Picker(t("العشاء", "Isha"), selection: s.custom.ishaMode) {
                    Text(t("دقائق بعد المغرب", "Minutes after Maghrib")).tag(CustomParams.Mode.minutes)
                    Text(t("زاوية تحت الأفق", "Angle below horizon")).tag(CustomParams.Mode.angle)
                }
                Stepper("\(t("قيمة العشاء", "Isha value")): \(store.settings.custom.ishaVal, specifier: "%.1f")",
                        value: s.custom.ishaVal, in: 0...180, step: 0.5)
            }
        }
    }

    private var offsetsSection: some View {
        Section(t("تعديل الدقائق لكل صلاة", "Minute adjustment per prayer")) {
            ForEach(Prayer.allCases, id: \.self) { p in
                Stepper("\(Core.prayerName(p, arabic: arabic)): \(store.settings.offsets[p.rawValue] ?? 0)",
                        value: Binding(get: { store.settings.offsets[p.rawValue] ?? 0 },
                                       set: { store.settings.offsets[p.rawValue] = $0 }),
                        in: -60...60)
            }
            Button(t("إعادة كل التعديلات إلى صفر", "Reset all adjustments to zero")) {
                for p in Prayer.allCases { store.settings.offsets[p.rawValue] = 0 }
            }
        }
    }

    private var alertsSection: some View {
        Section(t("الأذان والتنبيهات", "Adhan and alerts")) {
            Toggle(t("تشغيل التنبيهات", "Alerts on"), isOn: s.alertsOn)
            Picker(t("صوت تنبيه الصلوات", "Prayer alert sound"), selection: s.alertSound) {
                Text(t("أربع تكبيرات", "Four takbeers")).tag("t4")
                Text(t("تكبيرتان", "Two takbeers")).tag("t2")
                Text(t("تكبير فقط", "Takbeer only")).tag("takbeer")
                Text(t("نغمة هادئة", "Soft tone")).tag("beep")
                Text(t("بدون صوت", "Silent")).tag("none")
            }
            ForEach(Prayer.allCases, id: \.self) { p in
                Toggle(Core.prayerName(p, arabic: arabic),
                       isOn: Binding(get: { store.settings.alertFor[p.rawValue] ?? false },
                                     set: { store.settings.alertFor[p.rawValue] = $0 }))
            }
            if let ok = notifAllowed {
                Text(ok ? t("إشعارات النظام مسموحة", "System notifications allowed")
                        : t("إشعارات النظام ممنوعة من إعدادات الجهاز", "System notifications are blocked in device settings"))
                    .font(.footnote).foregroundColor(.secondary)
            }
            Button(t("السماح بالإشعارات", "Allow notifications")) {
                NotificationScheduler.requestPermission()
                DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
                    NotificationScheduler.authorizationStatus { ok in
                        DispatchQueue.main.async { notifAllowed = ok }
                    }
                }
            }
            Button(t("اختبار التنبيه (يرن بعد دقيقة)", "Test alert (rings in 1 minute)")) {
                NotificationScheduler.testAlarm(settings: store.settings)
            }
        }
    }

    private var muezzinSection: some View {
        Section(t("صوت المؤذن", "Muezzin voice")) {
            NavigationLink(destination: MuezzinPickerView()) {
                HStack {
                    Text(t("اختر المؤذن", "Choose the muezzin"))
                    Spacer()
                    Text(Muezzins.all.first { $0.id == store.settings.muezzin }?.name(arabic: arabic) ?? "")
                        .foregroundColor(.secondary)
                }
            }
            NavigationLink(destination: MuezzinPickerView(fajrOnly: true)) {
                HStack {
                    Text(t("مؤذن الفجر", "Fajr muezzin"))
                    Spacer()
                    Text(store.settings.muezzinFajr == "same"
                         ? t("نفس المؤذن", "Same muezzin")
                         : (Muezzins.all.first { $0.id == store.settings.muezzinFajr }?.name(arabic: arabic) ?? ""))
                        .foregroundColor(.secondary)
                }
            }
            Text(t("لاختيار مؤذن لصلاة معينة، افتح الصلاة من صفحة المواقيت.",
                   "To choose a muezzin for one prayer, open that prayer from the times page."))
                .font(.footnote).foregroundColor(.secondary)
        }
    }

    private var qiblaSection: some View {
        Section(t("القبلة", "Qibla")) {
            Picker(t("صوت عند الوصول لاتجاه القبلة", "Sound when facing the Qibla"), selection: s.alignSound) {
                Text(t("تكبير", "Takbeer")).tag("takbeer")
                Text(t("أذان قصير", "Short adhan")).tag("adhan")
                Text(t("بدون صوت", "Silent")).tag("none")
            }
            Toggle(t("اهتزاز عند الوصول", "Vibrate when facing the Qibla"), isOn: s.vibrate)
            Toggle(t("نقرات توجيه صوتية أثناء الدوران", "Audio ticks while turning"), isOn: s.guide)
            Stepper("\(t("تصحيح البوصلة (درجات)", "Compass correction (degrees)")): \(Int(store.settings.compassAdj))",
                    value: s.compassAdj, in: -30...30, step: 1)
        }
    }

    private var soundsSection: some View {
        Section(t("أصوات التطبيق", "App sounds")) {
            Toggle(t("أصوات الأزرار والتنقل", "Button and navigation sounds"), isOn: s.sfx)
            HStack {
                Text(t("مستوى الصوت", "Volume"))
                Slider(value: s.vol, in: 0...1)
            }
            Picker(t("نغمة الأزرار", "Button tone"), selection: s.tapSound) {
                Text(t("ناعمة", "Soft")).tag("soft")
                Text(t("قطرة", "Drop")).tag("drop")
                Text(t("جرس خفيف", "Light bell")).tag("bell")
            }
        }
    }

    private var displaySection: some View {
        Section(t("العرض واللغة", "Display and language")) {
            Picker(t("اللغة", "Language"), selection: s.lang) {
                Text(t("حسب الجهاز", "Follow device")).tag("auto")
                Text("العربية").tag("ar")
                Text("English").tag("en")
            }
            Picker(t("نظام الساعة", "Clock"), selection: s.hour12) {
                Text(t("١٢ ساعة", "12 hour")).tag(true)
                Text(t("٢٤ ساعة", "24 hour")).tag(false)
            }
            Stepper("\(t("تعديل التاريخ الهجري (أيام)", "Hijri date adjustment (days)")): \(store.settings.hijriAdj)",
                    value: s.hijriAdj, in: -3...3)
        }
    }

    private var aboutSection: some View {
        Section(t("عن التطبيق", "About")) {
            Text(t("مواقيت: مواقيت الصلاة واتجاه القبلة. تُحسب كل المواقيت داخل جهازك بدون إنترنت.",
                   "Mawaqit: prayer times and Qibla direction. All times are calculated on your device with no internet."))
                .font(.footnote)
            Text(t("المطوّر: محمد علي كمال", "Developer: Mohammad Ali Kamal"))
            Text("\(t("الإصدار", "Version")) \(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "") (\(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? ""))")
                .foregroundColor(.secondary)
        }
    }
}
