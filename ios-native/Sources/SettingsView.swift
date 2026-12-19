// SettingsView.swift — every section is a button (NavigationLink row with
// icon, title, current value) opening a page containing its content.
// Option rows are buttons; selecting announces «تم الاختيار» / "Selected".
import SwiftUI
import UIKit

struct SettingsView: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var audio: AudioService
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }

    var body: some View {
        NavigationView {
            List {
                sectionLink("location.fill", t("الموقع", "Location"),
                            Core.resolve(store.settings).name(arabic: arabic)) { LocationPage() }
                sectionLink("function", t("طريقة الحساب", "Calculation method"),
                            arabic ? store.settings.method.nameAr : store.settings.method.nameEn) { CalcPage() }
                sectionLink("plusminus.circle", t("تعديل الدقائق لكل صلاة", "Minute adjustment per prayer"), "") { OffsetsPage() }
                sectionLink("bell.fill", t("الأذان والتنبيهات", "Adhan and alerts"),
                            store.settings.alertsOn ? t("مفعّلة", "On") : t("موقوفة", "Off")) { AlertsPage() }
                sectionLink("person.wave.2.fill", t("صوت المؤذن", "Muezzin voice"),
                            Muezzins.all.first { $0.id == store.settings.muezzin }?.name(arabic: arabic) ?? "") { MuezzinPage() }
                sectionLink("location.north.line.fill", t("القبلة", "Qibla"), "") { QiblaSettingsPage() }
                sectionLink("speaker.wave.2.fill", t("أصوات التطبيق", "App sounds"),
                            store.settings.sfx ? t("مفعّلة", "On") : t("موقوفة", "Off")) { SoundsPage() }
                sectionLink("textformat", t("العرض واللغة", "Display and language"),
                            arabic ? "العربية" : "English") { DisplayPage() }
                sectionLink("info.circle.fill", t("عن التطبيق", "About"), "") { AboutPage() }
                HStack {
                    Text(t("الإصدار", "Version"))
                    Spacer()
                    Text("\(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "") (\(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? ""))")
                        .foregroundColor(.secondary)
                }
                .accessibilityElement(children: .combine)
            }
            .navigationTitle(t("الإعدادات", "Settings"))
        }
        .navigationViewStyle(.stack)
    }

    private func sectionLink<D: View>(_ icon: String, _ title: String, _ value: String,
                                      @ViewBuilder destination: () -> D) -> some View {
        NavigationLink(destination: destination().hideTabBarOnPush()) {
            HStack(spacing: 12) {
                Image(systemName: icon).foregroundColor(.accentColor).frame(width: 28)
                Text(title)
                Spacer()
                if !value.isEmpty {
                    Text(value).foregroundColor(.secondary).lineLimit(1)
                }
            }
            .padding(.vertical, 4)
        }
        .simultaneousGesture(TapGesture().onEnded {
            if store.settings.sfx { audio.playTap(style: store.settings.tapSound, volume: store.settings.vol) }
        })
        .accessibilityLabel(value.isEmpty ? title : "\(title)، \(value)")
    }
}

/// Generic option-picker page: each option is a button; tapping selects,
/// plays the button sound and announces «تم الاختيار» / "Selected".
struct OptionListPage<Value: Hashable>: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var audio: AudioService
    let title: String
    let options: [(Value, String)]
    @Binding var selection: Value
    private var arabic: Bool { store.settings.isArabic }

    var body: some View {
        List {
            ForEach(Array(options.enumerated()), id: \.offset) { _, option in
                Button {
                    selection = option.0
                    if store.settings.sfx { audio.playTap(style: store.settings.tapSound, volume: store.settings.vol) }
                    UIAccessibility.post(notification: .announcement,
                                         argument: arabic ? "تم الاختيار" : "Selected")
                } label: {
                    HStack {
                        Text(option.1).foregroundColor(.primary)
                        Spacer()
                        if selection == option.0 {
                            Image(systemName: "checkmark").foregroundColor(.accentColor)
                        }
                    }
                    .padding(.vertical, 4)
                    .contentShape(Rectangle())
                }
                .accessibilityLabel(option.1 + (selection == option.0
                    ? (arabic ? "، تم الاختيار" : ", selected") : ""))
                .accessibilityAddTraits(selection == option.0 ? [.isSelected] : [])
            }
        }
        .navigationTitle(title)
    }
}

private struct PickerRow<Value: Hashable>: View {
    @EnvironmentObject var store: SettingsStore
    let title: String
    let options: [(Value, String)]
    @Binding var selection: Value
    var body: some View {
        NavigationLink(destination: OptionListPage(title: title, options: options, selection: $selection).hideTabBarOnPush()) {
            HStack {
                Text(title)
                Spacer()
                Text(options.first { $0.0 == selection }?.1 ?? "")
                    .foregroundColor(.secondary).lineLimit(1)
            }
        }
        .accessibilityLabel("\(title)، \(options.first { $0.0 == selection }?.1 ?? "")")
    }
}

// MARK: - Pages

private struct LocationPage: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var location: LocationService
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            PickerRow(title: t("الموقع", "Location"), options: [
                ("auto", t("تلقائي حسب الموقع (GPS)", "Automatic (GPS)")),
                ("city", t("اختيار مدينة", "Choose a city")),
                ("coords", t("إحداثيات يدوية", "Manual coordinates")),
            ], selection: s.locMode)
            if store.settings.locMode == "city" {
                PickerRow(title: t("المدينة", "City"),
                          options: allCities.map { ($0.id, arabic ? $0.nameAr : $0.nameEn) },
                          selection: s.city)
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
                    Text(t("خط العرض", "Latitude")); Spacer()
                    TextField("29.3759", value: s.lat, format: .number)
                        .keyboardType(.decimalPad).multilineTextAlignment(.trailing)
                }
                HStack {
                    Text(t("خط الطول", "Longitude")); Spacer()
                    TextField("47.9774", value: s.lon, format: .number)
                        .keyboardType(.decimalPad).multilineTextAlignment(.trailing)
                }
                TextField(t("اسم المكان (اختياري)", "Place name (optional)"), text: s.place)
            }
        }
        .navigationTitle(t("الموقع", "Location"))
    }
}

private struct CalcPage: View {
    @EnvironmentObject var store: SettingsStore
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            PickerRow(title: t("طريقة الحساب", "Calculation method"),
                      options: CalcMethod.allCases.map { ($0, arabic ? $0.nameAr : $0.nameEn) },
                      selection: s.method)
            PickerRow(title: t("حساب العصر", "Asr calculation"), options: [
                (1, t("الجمهور (شافعي ومالكي وحنبلي)", "Standard (Shafi, Maliki, Hanbali)")),
                (2, t("الحنفي", "Hanafi")),
            ], selection: s.asr)
            if store.settings.method == .custom {
                Stepper("\(t("زاوية الفجر", "Fajr angle")): \(store.settings.custom.fajr, specifier: "%.1f")",
                        value: s.custom.fajr, in: 5...25, step: 0.5)
                Stepper("\(t("زاوية الشروق والغروب", "Sunrise/sunset angle")): \(store.settings.custom.shurooq, specifier: "%.3f")",
                        value: s.custom.shurooq, in: 0...2, step: 0.05)
                PickerRow(title: t("المغرب", "Maghrib"), options: [
                    (CustomParams.Mode.minutes, t("دقائق بعد الغروب", "Minutes after sunset")),
                    (CustomParams.Mode.angle, t("زاوية تحت الأفق", "Angle below horizon")),
                ], selection: s.custom.maghribMode)
                Stepper("\(t("قيمة المغرب", "Maghrib value")): \(store.settings.custom.maghribVal, specifier: "%.1f")",
                        value: s.custom.maghribVal, in: 0...30, step: 0.5)
                PickerRow(title: t("العشاء", "Isha"), options: [
                    (CustomParams.Mode.minutes, t("دقائق بعد المغرب", "Minutes after Maghrib")),
                    (CustomParams.Mode.angle, t("زاوية تحت الأفق", "Angle below horizon")),
                ], selection: s.custom.ishaMode)
                Stepper("\(t("قيمة العشاء", "Isha value")): \(store.settings.custom.ishaVal, specifier: "%.1f")",
                        value: s.custom.ishaVal, in: 0...180, step: 0.5)
            }
        }
        .navigationTitle(t("طريقة الحساب", "Calculation method"))
    }
}

private struct OffsetsPage: View {
    @EnvironmentObject var store: SettingsStore
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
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
        .navigationTitle(t("تعديل الدقائق لكل صلاة", "Minute adjustment per prayer"))
    }
}

private struct AlertsPage: View {
    @EnvironmentObject var store: SettingsStore
    @State private var notifAllowed: Bool? = nil
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            Toggle(t("تشغيل التنبيهات", "Alerts on"), isOn: s.alertsOn)
            PickerRow(title: t("صوت تنبيه الصلوات", "Prayer alert sound"), options: [
                ("t4", t("أربع تكبيرات", "Four takbeers")),
                ("t2", t("تكبيرتان", "Two takbeers")),
                ("takbeer", t("تكبير فقط", "Takbeer only")),
                ("beep", t("نغمة هادئة", "Soft tone")),
                ("none", t("بدون صوت", "Silent")),
            ], selection: s.alertSound)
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
        .navigationTitle(t("الأذان والتنبيهات", "Adhan and alerts"))
        .onAppear {
            NotificationScheduler.authorizationStatus { ok in
                DispatchQueue.main.async { notifAllowed = ok }
            }
        }
    }
}

private struct MuezzinPage: View {
    @EnvironmentObject var store: SettingsStore
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            NavigationLink(destination: MuezzinPickerView().hideTabBarOnPush()) {
                HStack {
                    Text(t("اختر المؤذن", "Choose the muezzin")); Spacer()
                    Text(Muezzins.all.first { $0.id == store.settings.muezzin }?.name(arabic: arabic) ?? "")
                        .foregroundColor(.secondary).lineLimit(1)
                }
            }
            NavigationLink(destination: MuezzinPickerView(fajrOnly: true).hideTabBarOnPush()) {
                HStack {
                    Text(t("مؤذن الفجر", "Fajr muezzin")); Spacer()
                    Text(store.settings.muezzinFajr == "same"
                         ? t("نفس المؤذن", "Same muezzin")
                         : (Muezzins.all.first { $0.id == store.settings.muezzinFajr }?.name(arabic: arabic) ?? ""))
                        .foregroundColor(.secondary).lineLimit(1)
                }
            }
            Text(t("لاختيار مؤذن لصلاة معينة، افتح الصلاة من صفحة المواقيت.",
                   "To choose a muezzin for one prayer, open that prayer from the times page."))
                .font(.footnote).foregroundColor(.secondary)
        }
        .navigationTitle(t("صوت المؤذن", "Muezzin voice"))
    }
}

private struct QiblaSettingsPage: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var audio: AudioService
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            PickerRow(title: t("صوت التكبير عند التوجه للقبلة", "Takbir sound when facing the Qibla"),
                      options: [("takbeer", t("تكبير", "Takbeer")),
                                ("adhan", t("أذان قصير", "Short adhan"))]
                        + Muezzins.all.map { ("muezzin:\($0.id)", t("تكبير بصوت ", "Takbir by ") + $0.name(arabic: arabic)) }
                        + [("none", t("بدون صوت", "Silent"))],
                      selection: s.alignSound)
            Button(t("تجربة الصوت", "Preview sound")) {
                let align = store.settings.alignSound
                if align == "takbeer" { audio.playBundledCAF("takbeer") }
                else if align == "adhan" { audio.playBundledCAF("adhan_short") }
                else if align.hasPrefix("muezzin:") {
                    audio.toggle(muezzinID: String(align.dropFirst("muezzin:".count)), kind: "t2")
                }
            }
            Toggle(t("اهتزاز عند الوصول", "Vibrate when facing the Qibla"), isOn: s.vibrate)
            Toggle(t("نقرات توجيه صوتية أثناء الدوران", "Audio ticks while turning"), isOn: s.guide)
            Stepper("\(t("تصحيح البوصلة (درجات)", "Compass correction (degrees)")): \(Int(store.settings.compassAdj))",
                    value: s.compassAdj, in: -30...30, step: 1)
        }
        .navigationTitle(t("القبلة", "Qibla"))
    }
}

private struct SoundsPage: View {
    @EnvironmentObject var store: SettingsStore
    @EnvironmentObject var audio: AudioService
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            Toggle(t("أصوات الأزرار والتنقل", "Button and navigation sounds"), isOn: s.sfx)
            HStack {
                Text(t("مستوى الصوت", "Volume"))
                Slider(value: s.vol, in: 0...1)
            }
            PickerRow(title: t("نغمة الأزرار", "Button tone"), options: [
                ("soft", t("ناعمة", "Soft")),
                ("drop", t("قطرة", "Drop")),
                ("bell", t("جرس خفيف", "Light bell")),
            ], selection: s.tapSound)
            Button(t("تجربة نغمة الأزرار", "Preview button tone")) {
                audio.playTap(style: store.settings.tapSound, volume: store.settings.vol)
            }
        }
        .navigationTitle(t("أصوات التطبيق", "App sounds"))
    }
}

private struct DisplayPage: View {
    @EnvironmentObject var store: SettingsStore
    private var s: Binding<AppSettings> { $store.settings }
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            PickerRow(title: t("اللغة", "Language"), options: [
                ("auto", t("حسب الجهاز", "Follow device")),
                ("ar", "العربية"),
                ("en", "English"),
            ], selection: s.lang)
            PickerRow(title: t("نظام الساعة", "Clock"), options: [
                (true, t("١٢ ساعة", "12 hour")),
                (false, t("٢٤ ساعة", "24 hour")),
            ], selection: s.hour12)
            Stepper("\(t("تعديل التاريخ الهجري (أيام)", "Hijri date adjustment (days)")): \(store.settings.hijriAdj)",
                    value: s.hijriAdj, in: -3...3)
        }
        .navigationTitle(t("العرض واللغة", "Display and language"))
    }
}

private struct AboutPage: View {
    @EnvironmentObject var store: SettingsStore
    private var arabic: Bool { store.settings.isArabic }
    private func t(_ ar: String, _ en: String) -> String { arabic ? ar : en }
    var body: some View {
        Form {
            Text(t("مواقيت: مواقيت الصلاة واتجاه القبلة. تُحسب كل المواقيت داخل جهازك بدون إنترنت.",
                   "Mawaqit: prayer times and Qibla direction. All times are calculated on your device with no internet."))
                .font(.footnote)
            Text(t("المطوّر: محمد علي كمال", "Developer: Mohammad Ali Kamal"))
            HStack {
                Text(t("الإصدار", "Version")); Spacer()
                Text("\(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "") (\(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? ""))")
                    .foregroundColor(.secondary)
            }
            .accessibilityElement(children: .combine)
        }
        .navigationTitle(t("عن التطبيق", "About"))
    }
}
