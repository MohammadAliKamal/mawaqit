(function () {
'use strict';
var VERSION = '28';
var $ = function (s) { return document.querySelector(s); };
var PN = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

/* ---------- data ---------- */
var CITIES = [
  ['kuwait', 'مدينة الكويت', 'Kuwait City', 29.3759, 47.9774, 'Asia/Kuwait'],
  ['farwaniya', 'الفروانية', 'Al Farwaniyah', 29.2775, 47.9585, 'Asia/Kuwait'],
  ['hawalli', 'حولي', 'Hawalli', 29.3328, 48.0286, 'Asia/Kuwait'],
  ['salmiya', 'السالمية', 'Salmiya', 29.3339, 48.0764, 'Asia/Kuwait'],
  ['ahmadi', 'الأحمدي', 'Al Ahmadi', 29.0769, 48.0838, 'Asia/Kuwait'],
  ['jahra', 'الجهراء', 'Al Jahra', 29.3375, 47.6581, 'Asia/Kuwait'],
  ['mubarakalkabeer', 'مبارك الكبير', 'Mubarak Al-Kabeer', 29.213, 48.083, 'Asia/Kuwait'],
  ['wafra', 'الوفرة', 'Al Wafra', 28.567, 48.083, 'Asia/Kuwait'],
  ['sabahalahmad', 'صباح الأحمد', 'Sabah Al-Ahmad', 28.85, 48.09, 'Asia/Kuwait'],
  ['khairan', 'الخيران', 'Al Khairan', 28.65, 48.37, 'Asia/Kuwait'],
  ['abdali', 'العبدلي', 'Al Abdali', 30.0, 47.7, 'Asia/Kuwait'],
  ['makkah', 'مكة المكرمة', 'Makkah', 21.4225, 39.8262, 'Asia/Riyadh'],
  ['madinah', 'المدينة المنورة', 'Madinah', 24.4672, 39.6111, 'Asia/Riyadh'],
  ['riyadh', 'الرياض', 'Riyadh', 24.7136, 46.6753, 'Asia/Riyadh'],
  ['jeddah', 'جدة', 'Jeddah', 21.4858, 39.1925, 'Asia/Riyadh'],
  ['dammam', 'الدمام', 'Dammam', 26.4207, 50.0888, 'Asia/Riyadh'],
  ['dubai', 'دبي', 'Dubai', 25.2048, 55.2708, 'Asia/Dubai'],
  ['abudhabi', 'أبوظبي', 'Abu Dhabi', 24.4539, 54.3773, 'Asia/Dubai'],
  ['doha', 'الدوحة', 'Doha', 25.2854, 51.531, 'Asia/Qatar'],
  ['manama', 'المنامة', 'Manama', 26.2285, 50.586, 'Asia/Bahrain'],
  ['muscat', 'مسقط', 'Muscat', 23.588, 58.3829, 'Asia/Muscat'],
  ['sanaa', 'صنعاء', 'Sanaa', 15.3694, 44.191, 'Asia/Aden'],
  ['baghdad', 'بغداد', 'Baghdad', 33.3152, 44.3661, 'Asia/Baghdad'],
  ['basra', 'البصرة', 'Basra', 30.5085, 47.7804, 'Asia/Baghdad'],
  ['amman', 'عمّان', 'Amman', 31.9454, 35.9284, 'Asia/Amman'],
  ['jerusalem', 'القدس', 'Jerusalem', 31.7683, 35.2137, 'Asia/Jerusalem'],
  ['beirut', 'بيروت', 'Beirut', 33.8938, 35.5018, 'Asia/Beirut'],
  ['damascus', 'دمشق', 'Damascus', 33.5138, 36.2765, 'Asia/Damascus'],
  ['cairo', 'القاهرة', 'Cairo', 30.0444, 31.2357, 'Africa/Cairo'],
  ['alexandria', 'الإسكندرية', 'Alexandria', 31.2001, 29.9187, 'Africa/Cairo'],
  ['khartoum', 'الخرطوم', 'Khartoum', 15.5007, 32.5599, 'Africa/Khartoum'],
  ['tripoli', 'طرابلس', 'Tripoli', 32.8872, 13.1913, 'Africa/Tripoli'],
  ['tunis', 'تونس', 'Tunis', 36.8065, 10.1815, 'Africa/Tunis'],
  ['algiers', 'الجزائر', 'Algiers', 36.7538, 3.0588, 'Africa/Algiers'],
  ['casablanca', 'الدار البيضاء', 'Casablanca', 33.5731, -7.5898, 'Africa/Casablanca'],
  ['istanbul', 'إسطنبول', 'Istanbul', 41.0082, 28.9784, 'Europe/Istanbul'],
  ['tehran', 'طهران', 'Tehran', 35.6892, 51.389, 'Asia/Tehran'],
  ['karachi', 'كراتشي', 'Karachi', 24.8607, 67.0011, 'Asia/Karachi'],
  ['dhaka', 'دكا', 'Dhaka', 23.8103, 90.4125, 'Asia/Dhaka'],
  ['kualalumpur', 'كوالالمبور', 'Kuala Lumpur', 3.139, 101.6869, 'Asia/Kuala_Lumpur'],
  ['jakarta', 'جاكرتا', 'Jakarta', -6.2088, 106.8456, 'Asia/Jakarta'],
  ['london', 'لندن', 'London', 51.5072, -0.1276, 'Europe/London'],
  ['paris', 'باريس', 'Paris', 48.8566, 2.3522, 'Europe/Paris'],
  ['berlin', 'برلين', 'Berlin', 52.52, 13.405, 'Europe/Berlin'],
  ['newyork', 'نيويورك', 'New York', 40.7128, -74.006, 'America/New_York'],
  ['toronto', 'تورونتو', 'Toronto', 43.6532, -79.3832, 'America/Toronto'],
  ['losangeles', 'لوس أنجلوس', 'Los Angeles', 34.0522, -118.2437, 'America/Los_Angeles'],
  ['sydney', 'سيدني', 'Sydney', -33.8688, 151.2093, 'Australia/Sydney']
].map(function (c) { return { id: c[0], ar: c[1], en: c[2], lat: c[3], lon: c[4], tz: c[5] }; });

var METHOD_LIST = [
  ['kuwait', 'وزارة الأوقاف الكويتية', 'Kuwait Ministry of Awqaf'],
  ['ummalqura', 'أم القرى (مكة المكرمة)', 'Umm al-Qura (Makkah)'],
  ['mwl', 'رابطة العالم الإسلامي', 'Muslim World League'],
  ['egypt', 'الهيئة المصرية العامة للمساحة', 'Egyptian General Authority of Survey'],
  ['gulf', 'منطقة الخليج', 'Gulf Region'],
  ['uae', 'الإمارات العربية المتحدة', 'United Arab Emirates'],
  ['qatar', 'قطر', 'Qatar'],
  ['karachi', 'جامعة العلوم الإسلامية، كراتشي', 'University of Islamic Sciences, Karachi'],
  ['isna', 'أمريكا الشمالية (ISNA)', 'North America (ISNA)'],
  ['turkey', 'رئاسة الشؤون الدينية التركية', 'Turkey Diyanet'],
  ['singapore', 'سنغافورة وماليزيا', 'Singapore / Malaysia'],
  ['jafari', 'الجعفري (قم)', 'Jafari (Qom)'],
  ['tehran', 'معهد الجيوفيزياء، طهران', 'Tehran Institute of Geophysics'],
  ['custom', 'يدوي (أضبطها بنفسي)', 'Manual (set it myself)']
];

/* ---------- strings ---------- */
var I = {
ar: {
 app: 'مواقيت', t_times: 'المواقيت', t_qibla: 'القبلة', t_settings: 'الإعدادات',
 fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء', jumuah: 'الجمعة',
 current: 'الحالية', next: 'القادمة', nextPrayer: 'الصلاة القادمة: {0} الساعة {1}', remain: 'باقي {0}',
 elNow: 'حان وقت الأذان الآن', elDuration: '{0} مضت على الأذان', elLbl: 'أذان {0} الساعة {1}',
 h: 'ساعة', mnt: 'دقيقة', sec: 'ثانية', and: 'و',
 today: 'اليوم', tomorrow: 'غدا', yesterday: 'أمس', backToday: 'العودة إلى اليوم',
 prevDay: 'اليوم السابق', nextDay: 'اليوم التالي',
 swipeHint: 'اسحب بإصبع واحد في أي مكان من اليمين إلى اليسار للأيام السابقة، ومن اليسار إلى اليمين للأيام التالية. مع قارئ الشاشة استخدم ثلاثة أصابع.',
 loc: 'الموقع', locAuto: 'تلقائي حسب الموقع (GPS)', locCity: 'اختيار مدينة', locCoords: 'إحداثيات يدوية',
 city: 'المدينة', lat: 'خط العرض', lon: 'خط الطول', placeName: 'اسم المكان (اختياري)',
 refreshLoc: 'تحديث الموقع الآن', locDefault: 'الموقع غير محدد بعد', locWait: 'جاري تحديد الموقع…', locOk: 'تم تحديد الموقع: {0}', locFail: 'تعذر تحديد الموقع. تأكد من السماح للموقع في إعدادات الجهاز. المواقيت الآن لـ {0}.',
 chooseCity: 'تغيير الموقع: {0}',
 calc: 'طريقة الحساب', method: 'طريقة الحساب', asrCalc: 'حساب العصر', asr1: 'الجمهور (شافعي ومالكي وحنبلي)', asr2: 'الحنفي',
 customHelp: 'الإعدادات اليدوية: ابدأت بقيم الطريقة التي اخترتها سابقا، عدّلها كما تريد.',
 fajrAngle: 'زاوية الفجر (درجات تحت الأفق)', shurooqAngle: 'زاوية الشروق والغروب (الافتراضي ٠٫٨٣٣)',
 maghribMode: 'المغرب', mmMin: 'دقائق بعد الغروب', mmAngle: 'زاوية تحت الأفق', maghribVal: 'قيمة المغرب',
 ishaMode: 'العشاء', imMin: 'دقائق بعد المغرب', imAngle: 'زاوية تحت الأفق', ishaVal: 'قيمة العشاء',
 offsets: 'تعديل الدقائق لكل صلاة', offsetsHelp: 'زيادة أو نقصان بالدقائق حسب المذهب أو الاحتياط.', resetOffsets: 'إعادة كل التعديلات إلى صفر', resetDone: 'تمت إعادة كل التعديلات إلى صفر',
 plus: 'زيادة دقيقة', minus: 'نقصان دقيقة', minShort: 'د',
 display: 'العرض واللغة', lang: 'اللغة', langAuto: 'حسب الجهاز', langAr: 'العربية', langEn: 'English',
 clock: 'نظام الساعة', c12: '١٢ ساعة', c24: '٢٤ ساعة', hijriAdj: 'تعديل التاريخ الهجري (أيام)',
 alerts: 'الأذان والتنبيهات', alertsOn: 'تشغيل التنبيهات', alertSound: 'صوت تنبيه الصلوات: تكبيرتان أو أربع تكبيرات',
 as_t4: 'أربع تكبيرات', as_t2: 'تكبيرتان', as_takbeer: 'تكبير فقط', as_beep: 'نغمة هادئة', as_none: 'بدون صوت',
 alertsWhich: 'الصلوات التي ينبّه لها', notifPerm: 'السماح بإشعارات النظام', notifGranted: 'إشعارات النظام مسموحة', notifDenied: 'إشعارات النظام ممنوعة من إعدادات الجهاز', notifUnsupported: 'الجهاز لا يدعم الإشعارات هنا',
 test: 'جرّب الصوت', alertNote: 'تنبيه الأذان يعمل ما دام التطبيق مفتوحا أو شغّالا في الخلفية. آيفون لا يسمح لتطبيقات الويب بالعمل والشاشة مقفلة.',
 stopAdhan: 'إيقاف الأذان', nTest: 'اختبار التنبيه (يرن بعد دقيقة)', nTestSet: 'سيرن التنبيه بعد دقيقة، يمكنك إغلاق التطبيق وقفل الشاشة', nNotif: 'السماح بالإشعارات', nBatt: 'السماح للتطبيق بالعمل في الخلفية (البطارية)', nWarn: 'تنبيه: لكي يرن الأذان والتطبيق مغلق: {0}', nNo1: 'الإشعارات متوقفة', nNo2: 'البطارية تقيّد التطبيق', timeFor: 'حان الآن موعد صلاة {0}', timeForSun: 'حان الآن موعد {0}',
 qibla: 'القبلة', qiblaDir: 'اتجاه القبلة من موقعك: {0} درجة من الشمال. المسافة إلى الكعبة {1} كم.',
 qStart: 'تشغيل البوصلة', qStop: 'إيقاف البوصلة', qHint: 'أمسك الجهاز مستويا وأبعده عن المعادن والمغناطيس. عند التوجه الصحيح يهتز الجهاز ويصدر الصوت الذي اخترته. أثناء الدوران تسمع نقرات: كلما قرب الاتجاه أسرع صوتها، والنقر في الأذن اليمنى معناه لف يمينا.',
 qNoSensor: 'لا يوجد حساس بوصلة في هذا الجهاز أو المتصفح، أو لم يتم السماح له.', qDenied: 'لم يتم السماح باستخدام حساس الاتجاه. فعّله من إعدادات الجهاز.',
 selected: 'تم الاختيار', mzPerPrayerT: 'مؤذن {0}', mzDefault: 'المؤذن العام (الافتراضي)', mzRowHint: 'لاختيار مؤذن لصلاة معينة، افتح الصلاة من صفحة المواقيت.', backTimes: 'رجوع إلى المواقيت',
 qAligned: 'أنت باتجاه القبلة', qRight: 'لفّ يمينا {0} درجة', qLeft: 'لفّ يسارا {0} درجة', qWaiting: 'جاري قراءة الاتجاه…', qOff: 'البوصلة متوقفة',
 qs: 'القبلة', alignSound: 'صوت عند الوصول لاتجاه القبلة', as2_takbeer: 'تكبير', as2_adhan: 'أذان قصير', as2_chime: 'نغمة هادئة', as2_none: 'بدون صوت',
 compAdj: 'تصحيح البوصلة (درجات)', vibrate: 'اهتزاز عند الوصول', guide: 'نقرات توجيه صوتية أثناء الدوران',
 sounds: 'أصوات التطبيق', sfx: 'أصوات الأزرار والتنقل', volume: 'مستوى الصوت', tapSound: 'نغمة الأزرار', ts_soft: 'ناعمة', ts_drop: 'قطرة', ts_bell: 'جرس خفيف', preview: 'تجربة',
 about: 'عن التطبيق', aboutP1: 'مواقيت: مواقيت الصلاة واتجاه القبلة. تُحسب كل المواقيت داخل جهازك بدون إنترنت وبدون أي مفاتيح.',
 aboutP2: 'كيف تستخدمه: في تبويب المواقيت اسحب في أي مكان لتغيير اليوم. من الإعدادات اختر طريقة الحساب، أو اضبط الفجر والشروق والمغرب والعشاء يدويا، وعدّل الدقائق لكل صلاة.',
 aboutP3: 'التطبيق مصمم ليعمل مع قارئ الشاشة من أول عنصر، ويعرض الشيء نفسه نصا مكتوبا للمبصرين.',
 dev: 'المطوّر: محمد علي كمال', telegram: 'تيليجرام', github: 'جيت هب', email: 'البريد الإلكتروني', version: 'الإصدار {0}',
 settingsT: 'الإعدادات', back: 'رجوع إلى قائمة الإعدادات', menuHint: 'اختر قسما لفتحه',
 muezzinT: 'صوت المؤذن', mzPick: 'اختر المؤذن', mzFajrL: 'مؤذن الفجر', mzSame: 'نفس المؤذن', mzPlay: 'تشغيل', mzStop: 'إيقاف', mzNote: 'يُحمَّل صوت المؤذن عند أول استماع ثم يُحفظ في جهازك ويعمل بدون إنترنت. الاستماع هنا مقطع قصير فقط.',
 aboutBio: 'نبذة', devH: 'المطوّر', devName: 'محمد علي كمال', accH: 'حساباتي', verH: 'الإصدار',

 mz_afasy: 'مشاري العفاسي', mz_afasy_fajr: 'مشاري العفاسي (أذان الفجر)', mz_zahrani: 'منصور الزهراني', mz_qatami: 'ناصر القطامي', mz_filkawi: 'ياسر الفيلكاوي', mz_ali_mulla: 'علي ملا (أذان مكة)', mz_minshawi: 'محمد صديق المنشاوي', mz_azeez: 'عاقب عزيز', mz_cc0adhan: 'أذان هادئ (تسجيل حر)',
 mz_abdulbasit: 'عبد الباسط عبد الصمد', mz_abdulbasit_fajr: 'عبد الباسط عبد الصمد (أذان الفجر)', mz_haram: 'أذان الحرم المكي', mz_haram_fajr: 'أذان الحرم المكي (الفجر)', mz_madani: 'أذان المسجد النبوي', mz_madani_fajr: 'أذان المسجد النبوي (الفجر)',
 refMethod: 'مرجع الحساب: الزوايا القياسية للطريقة المختارة. تحقق من تقويم بلدك.', dayLabel: '{0}'
},
en: {
 app: 'Mawaqit', t_times: 'Prayer times', t_qibla: 'Qibla', t_settings: 'Settings',
 fajr: 'Fajr', sunrise: 'Shurooq (sunrise)', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', jumuah: 'Jumu\u02bfah',
 current: 'Current', next: 'Next', nextPrayer: 'Next: {0} at {1}', remain: '{0} remaining',
 elNow: 'Adhan time now', elDuration: 'Adhan was {0} ago', elLbl: '{0} adhan at {1}',
 h: 'hours', mnt: 'minutes', sec: 'seconds', and: 'and',
 today: 'Today', tomorrow: 'Tomorrow', yesterday: 'Yesterday', backToday: 'Back to today',
 prevDay: 'Previous day', nextDay: 'Next day',
 swipeHint: 'Swipe with one finger anywhere: right to left for the next days, left to right for the previous days. With a screen reader use three fingers.',
 loc: 'Location', locAuto: 'Automatic (GPS)', locCity: 'Choose a city', locCoords: 'Manual coordinates',
 city: 'City', lat: 'Latitude', lon: 'Longitude', placeName: 'Place name (optional)',
 refreshLoc: 'Update location now', locDefault: 'Location not set yet', locWait: 'Finding your location…', locOk: 'Location set: {0}', locFail: 'Could not get your location. Allow location in device settings. Times are for {0} for now.',
 chooseCity: 'Change location: {0}',
 calc: 'Calculation method', method: 'Calculation method', asrCalc: 'Asr calculation', asr1: 'Standard (Shafi, Maliki, Hanbali)', asr2: 'Hanafi',
 customHelp: 'Manual settings start from the method you chose before. Change them as you like.',
 fajrAngle: 'Fajr angle (degrees below horizon)', shurooqAngle: 'Sunrise and sunset angle (default 0.833)',
 maghribMode: 'Maghrib', mmMin: 'Minutes after sunset', mmAngle: 'Angle below horizon', maghribVal: 'Maghrib value',
 ishaMode: 'Isha', imMin: 'Minutes after Maghrib', imAngle: 'Angle below horizon', ishaVal: 'Isha value',
 offsets: 'Minute adjustment per prayer', offsetsHelp: 'Add or subtract minutes, for your school or for caution.', resetOffsets: 'Reset all adjustments to zero', resetDone: 'All adjustments reset to zero',
 plus: 'Add one minute', minus: 'Subtract one minute', minShort: 'min',
 display: 'Display and language', lang: 'Language', langAuto: 'Follow device', langAr: 'العربية', langEn: 'English',
 clock: 'Clock', c12: '12 hour', c24: '24 hour', hijriAdj: 'Hijri date adjustment (days)',
 alerts: 'Adhan and alerts', alertsOn: 'Alerts on', alertSound: 'Prayer alert sound: two or four takbeers',
 as_t4: 'Four takbeers', as_t2: 'Two takbeers', as_takbeer: 'Takbeer only', as_beep: 'Soft tone', as_none: 'Silent',
 alertsWhich: 'Prayers to alert for', notifPerm: 'Allow system notifications', notifGranted: 'System notifications allowed', notifDenied: 'System notifications are blocked in device settings', notifUnsupported: 'Notifications are not supported here',
 test: 'Test sound', alertNote: 'Adhan alerts work while the app is open or running in the background. iPhone does not let web apps run while the screen is locked.',
 stopAdhan: 'Stop adhan', nTest: 'Test alert (rings in 1 minute)', nTestSet: 'The alert will ring in one minute. You can close the app and lock the screen.', nNotif: 'Allow notifications', nBatt: 'Let the app run in the background (battery)', nWarn: 'To hear the adhan while the app is closed: {0}', nNo1: 'notifications are off', nNo2: 'battery restricts the app', timeFor: 'It is time for {0}', timeForSun: 'It is time for {0}',
 qibla: 'Qibla', qiblaDir: 'Qibla from your location: {0} degrees from north. Distance to the Kaaba {1} km.',
 qStart: 'Start compass', qStop: 'Stop compass', qHint: 'Hold the device flat and away from metal and magnets. When you face the right direction the device vibrates and plays your chosen sound. While turning you hear ticks: the closer, the faster. A tick in your right ear means turn right.',
 qNoSensor: 'No compass sensor in this device or browser, or access was not allowed.', qDenied: 'Motion sensor access was not allowed. Enable it in device settings.',
 selected: 'Selected', mzPerPrayerT: 'Muezzin for {0}', mzDefault: 'General muezzin (default)', mzRowHint: 'To choose a muezzin for one prayer, open that prayer from the times page.', backTimes: 'Back to prayer times',
 qAligned: 'You are facing the Qibla', qRight: 'Turn right {0} degrees', qLeft: 'Turn left {0} degrees', qWaiting: 'Reading direction…', qOff: 'Compass is off',
 qs: 'Qibla', alignSound: 'Sound when facing the Qibla', as2_takbeer: 'Takbeer', as2_adhan: 'Short adhan', as2_chime: 'Soft tone', as2_none: 'Silent',
 compAdj: 'Compass correction (degrees)', vibrate: 'Vibrate when facing the Qibla', guide: 'Audio ticks while turning',
 sounds: 'App sounds', sfx: 'Button and navigation sounds', volume: 'Volume', tapSound: 'Button tone', ts_soft: 'Soft', ts_drop: 'Drop', ts_bell: 'Light bell', preview: 'Preview',
 about: 'About', aboutP1: 'Mawaqit: prayer times and Qibla direction. All times are calculated on your device with no internet and no keys.',
 aboutP2: 'How to use: on the Prayer times tab swipe anywhere to change the day. In Settings pick a calculation method, or set Fajr, Shurooq, Maghrib and Isha by hand, and adjust minutes for each prayer.',
 aboutP3: 'Built to work with a screen reader from the first element, and shows the same things as written text for sighted users.',
 dev: 'Developer: Mohammad Ali Kamal', telegram: 'Telegram', github: 'GitHub', email: 'Email', version: 'Version {0}',
 settingsT: 'Settings', back: 'Back to settings menu', menuHint: 'Choose a section to open it',
 muezzinT: 'Muezzin voice', mzPick: 'Choose the muezzin', mzFajrL: 'Fajr muezzin', mzSame: 'Same muezzin', mzPlay: 'Play', mzStop: 'Stop', mzNote: 'A muezzin voice downloads the first time you listen, then is kept on your device and works offline. Listening here plays a short clip only.',
 aboutBio: 'About', devH: 'Developer', devName: 'Mohammad Ali Kamal', accH: 'My accounts', verH: 'Version',

 mz_afasy: 'Mishary Alafasy', mz_afasy_fajr: 'Mishary Alafasy (Fajr adhan)', mz_zahrani: 'Mansour Al-Zahrani', mz_qatami: 'Nasser Al-Qatami', mz_filkawi: 'Yasser Al-Filkawi', mz_ali_mulla: 'Ali Mulla (Makkah adhan)', mz_minshawi: 'Mohamed Siddiq El-Minshawi', mz_azeez: 'Aaqib Azeez', mz_cc0adhan: 'Calm adhan (free recording)',
 mz_abdulbasit: 'Abdul Basit Abdus Samad', mz_abdulbasit_fajr: 'Abdul Basit Abdus Samad (Fajr)', mz_haram: 'Masjid al-Haram adhan (Makkah)', mz_haram_fajr: 'Masjid al-Haram adhan (Fajr)', mz_madani: 'Masjid an-Nabawi adhan (Madinah)', mz_madani_fajr: 'Masjid an-Nabawi adhan (Fajr)',
 refMethod: '', dayLabel: '{0}'
}};

/* ---------- state ---------- */
var DEF = {
  lang: 'auto', method: 'kuwait', asr: 1,
  custom: { fajr: 18, shurooq: 0.833, maghribMode: 'min', maghribVal: 0, ishaMode: 'angle', ishaVal: 17.5 },
  offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  locMode: 'auto', city: 'kuwait', lat: 29.3759, lon: 47.9774, place: '', lastLoc: null,
  hour12: true, hijriAdj: 0,
  alertsOn: true, alertSound: 't4', alertFor: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true },
  muezzin: 'afasy', muezzinFajr: 'same', muezzinBy: { fajr: 'default', dhuhr: 'default', asr: 'default', maghrib: 'default', isha: 'default' }, alignSound: 'takbeer', vibrate: true, guide: true,
  compassAdj: 0, sfx: true, vol: 0.6, tapSound: 'soft'
};
var S = load();
function load() {
  var s;
  try { s = JSON.parse(localStorage.getItem('mq.settings') || '{}'); } catch (e) { s = {}; }
  var out = merge(JSON.parse(JSON.stringify(DEF)), s);
  if (out.alertSound === 'adhan') out.alertSound = 't4'; else if (out.alertSound === 'short') out.alertSound = 't2';
  return out;
}
function merge(a, b) { for (var k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } return a; }
function save() { try { localStorage.setItem('mq.settings', JSON.stringify(S)); } catch (e) {} nativeSync(); }
/* Native app bridge: real alarms scheduled by the app, Android (window.MQA) and iOS (webkit message handler), work when closed */
var NA = null, syncT = null, IOS = false, NATIVE_MZ = ['afasy', 'afasy_fajr', 'zahrani', 'qatami', 'filkawi', 'ali_mulla', 'minshawi', 'abdulbasit', 'abdulbasit_fajr', 'haram', 'haram_fajr', 'madani', 'madani_fajr', 'azeez', 'cc0adhan'];
if (window.MQA) NA = window.MQA;
else if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.MQA) {
  IOS = true;
  var mqh = window.webkit.messageHandlers.MQA;
  NA = {
    schedule: function (s) { try { mqh.postMessage({ cmd: 'schedule', json: s }); } catch (e) {} },
    testAlarm: function (s, tt, b) { try { mqh.postMessage({ cmd: 'testAlarm', s: s, t: tt, b: b }); } catch (e) {} },
    openSettings: function (w) { try { mqh.postMessage({ cmd: 'openSettings', w: w }); } catch (e) {} },
    heading: function (on) { try { mqh.postMessage({ cmd: on ? 'headingStart' : 'headingStop' }); } catch (e) {} },
    locate: function () { try { mqh.postMessage({ cmd: 'locate' }); } catch (e) {} },
    setLang: function (lang) { mqh.postMessage({ cmd: 'setLang', lang: lang }); },
    status: function () { try { return JSON.stringify(window.__mqStatus || { notif: true, battery: true }); } catch (e) { return '{"notif":true,"battery":true}'; } }
  };
}
function nativeSound(k) {
  var snd = S.alertSound;
  if (snd === 't4' || snd === 't2') { if (k === 'sunrise') return 'adhan_short'; var f = mzForPrayer(k), NM = IOS ? MZ : NATIVE_MZ; if (NM.indexOf(f) < 0) f = (k === 'fajr' ? 'afasy_fajr' : 'afasy'); if (snd === 't4' && MZ_NO_T4.indexOf(f) >= 0) snd = 't2'; return f + '_' + snd + '_v3'; }
  if (snd === 'short') return 'adhan_short'; if (snd === 'takbeer') return 'takbeer'; if (snd === 'beep') return 'beep'; return 'none';
}
function nativeSync() { if (!NA) return; clearTimeout(syncT); syncT = setTimeout(doSync, 500); }
function doSync() {
  try {
    var list = [], loc = getLoc(), now = Date.now();
    if (S.alertsOn) for (var o = 0; o < 30; o++) {
      var r = dayTimes(o, loc);
      PN.forEach(function (k) {
        var ms = r.t[k]; if (isNaN(ms) || ms <= now || !S.alertFor[k]) return;
        var nm = pName(k, r.y, r.m, r.d);
        list.push({ ms: ms, t: t('app'), b: k === 'sunrise' ? t('timeForSun', nm) : t('timeFor', nm), s: nativeSound(k) });
      });
    }
    NA.schedule(JSON.stringify(list));
  } catch (e) {}
}

function L() { if (S.lang === 'ar' || S.lang === 'en') return S.lang; if (IOS && window.__mqArabicDevice === true) return 'ar'; var n = (navigator.language || 'ar').toLowerCase(); return n.indexOf('en') === 0 ? 'en' : 'ar'; }
function t(k) { var s = I[L()][k]; if (s == null) s = I.ar[k] || k; for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]); return s; }
function nd(x) { x = String(x); if (L() !== 'ar') return x; return x.replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }).replace(/\./g, '٫'); }
function locTag() { return L() === 'ar' ? 'ar-u-nu-arab' : 'en-US'; }
function pName(k, y, m, d) { if (k === 'dhuhr' && y != null && new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay() === 5) return t('jumuah'); return t(k); }
function cityName(c) { return L() === 'ar' ? c.ar : c.en; }
function deviceTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuwait'; } catch (e) { return 'Asia/Kuwait'; } }

/* ---------- location ---------- */
var gpsMsg = '';
function cityById(id) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].id === id) return CITIES[i]; return CITIES[0]; }
function getLoc() {
  if (S.locMode === 'city') { var c = cityById(S.city); return { lat: c.lat, lon: c.lon, tz: c.tz, name: cityName(c) }; }
  if (S.locMode === 'coords') return { lat: +S.lat, lon: +S.lon, tz: deviceTz(), name: S.place || (nd(((+S.lat) || 0).toFixed(2)) + '، ' + nd(((+S.lon) || 0).toFixed(2))) };
  if (S.lastLoc) return { lat: S.lastLoc.lat, lon: S.lastLoc.lon, tz: deviceTz(), name: S.lastLoc.name && S.lastLoc.name[L()] || S.lastLoc.name && S.lastLoc.name.ar || '' };
  var k = cityById('kuwait');
  return { lat: k.lat, lon: k.lon, tz: k.tz, name: cityName(k), pending: true };
}
var gpsBusy = false;
function refreshGPS(manual) {
  if (S.locMode !== 'auto') return;
  if (!IOS && !navigator.geolocation) { gpsMsg = t('locFail', getLoc().name); rebuildLocStatus(); return; }
  if (gpsBusy) return; gpsBusy = true; gpsMsg = t('locWait'); rebuildLocStatus();
  if (IOS && NA && NA.locate) {
    window.__mqLocate = function (lat, lon, err) {
      if (err) { gpsBusy = false; gpsMsg = t('locFail', getLoc().name); rebuildLocStatus(); if (manual) announce(gpsMsg); return; }
      gotPos(lat, lon);
    };
    NA.locate();
    return;
  }
  navigator.geolocation.getCurrentPosition(function (p) {
    gotPos(p.coords.latitude, p.coords.longitude);
  }, function () {
    gpsBusy = false; gpsMsg = t('locFail', getLoc().name); rebuildLocStatus(); if (manual) announce(gpsMsg);
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: manual ? 0 : 600000 });
}
function gotPos(lat, lon) {
    gpsBusy = false;
    var old = S.lastLoc, moved = !old || PT.distanceKm(old.lat, old.lon, lat, lon) > 1;
    var best = null, bd = 1e9;
    CITIES.forEach(function (c) { var d = PT.distanceKm(lat, lon, c.lat, c.lon); if (d < bd) { bd = d; best = c; } });
    var name = (bd < 35) ? { ar: best.ar, en: best.en } : (old && !moved ? old.name : null);
    S.lastLoc = { lat: lat, lon: lon, ts: Date.now(), name: name || { ar: nd(lat.toFixed(2)) + '، ' + nd(lon.toFixed(2)), en: lat.toFixed(2) + ', ' + lon.toFixed(2) } };
    save(); gpsMsg = t('locOk', getLoc().name); invalidate(); renderAll(); rebuildLocStatus();
    if (!name && navigator.onLine) reverseGeocode(lat, lon);
}
function reverseGeocode(lat, lon) {
  var ctl = ('AbortController' in window) ? new AbortController() : null; if (ctl) setTimeout(function () { ctl.abort(); }, 6000);
  Promise.all(['ar', 'en'].map(function (lg) {
    return fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=' + lg + '&lat=' + lat + '&lon=' + lon, { signal: ctl && ctl.signal }).then(function (r) { return r.json(); }).then(function (j) { var a = j.address || {}; return a.city || a.town || a.village || a.state || j.name || null; });
  })).then(function (r) {
    if (r[0] || r[1]) { S.lastLoc.name = { ar: r[0] || r[1], en: r[1] || r[0] }; save(); renderAll(); rebuildLocStatus(); }
  }).catch(function () {});
}

/* ---------- calculation ---------- */
function hijriMonth(y, m, d) {
  try { var p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', timeZone: 'UTC' }).formatToParts(Date.UTC(y, m - 1, d, 12)); for (var i = 0; i < p.length; i++) if (p[i].type === 'month') return +p[i].value; } catch (e) {} return 0;
}
function nearJahra(loc) { return !!loc && Math.abs(loc.lat - 29.3375) <= 0.15 && Math.abs(loc.lon - 47.6581) <= 0.15; }
function params(y, m, d, loc) {
  var p;
  if (S.method === 'custom') {
    var c = S.custom;
    p = { fajr: +c.fajr, shurooq: +c.shurooq, maghrib: c.maghribMode === 'min' ? { min: +c.maghribVal } : { angle: +c.maghribVal }, isha: c.ishaMode === 'min' ? { min: +c.ishaVal } : { angle: +c.ishaVal }, roundUp: nearJahra(loc) };
  } else {
    var mm = PT.METHODS[S.method] || PT.METHODS.kuwait;
    p = { fajr: mm.fajr, shurooq: 0.833, maghrib: mm.maghrib || null, isha: mm.isha, adj: mm.adj || null, roundUp: !!mm.roundUp || nearJahra(loc) };
    if (mm.ramadanIsha && hijriMonth(y, m, d) === 9) p.isha = { min: mm.ramadanIsha };
  }
  p.asr = +S.asr === 2 ? 2 : 1; return p;
}
function tzParts(ms, tz) {
  var p = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(ms), o = {};
  p.forEach(function (x) { o[x.type] = +x.value; }); return { y: o.year, m: o.month, d: o.day };
}
var cache = {};
function invalidate() { cache = {}; }
function dayTimes(off, loc) {
  loc = loc || getLoc();
  var key = [off, loc.lat, loc.lon, loc.tz, S.method, S.asr, JSON.stringify(S.custom), JSON.stringify(S.offsets), tzParts(Date.now(), loc.tz).d].join('|');
  if (cache[key]) return cache[key];
  var tp = tzParts(Date.now(), loc.tz), u = new Date(Date.UTC(tp.y, tp.m - 1, tp.d + off));
  var y = u.getUTCFullYear(), m = u.getUTCMonth() + 1, d = u.getUTCDate();
  var clat = loc.lat, clon = loc.lon;
  // Use the actual location with the chosen method's angles, so areas such as
  // Al Jahra, Al Ahmadi and Al Wafra get their own times instead of Kuwait City's.
  var raw = PT.compute(y, m, d, clat, clon, params(y, m, d, loc)), out = {};
  PN.forEach(function (k) { out[k] = isNaN(raw[k]) ? NaN : raw[k] + (+S.offsets[k] || 0) * 60000; });
  var r = { y: y, m: m, d: d, t: out, tz: loc.tz }; cache[key] = r; return r;
}
function fmtTime(ms, tz) {
  if (isNaN(ms)) return '--';
  return new Intl.DateTimeFormat(locTag(), { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: !!S.hour12 }).format(ms);
}
function fmtDates(r) {
  var noon = Date.UTC(r.y, r.m - 1, r.d, 12), lg = L() === 'ar' ? 'ar' : 'en', nu = lg === 'ar' ? '-nu-arab' : '-nu-latn';
  var g = new Intl.DateTimeFormat(lg + '-u-ca-gregory' + nu, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(noon);
  var h = '';
  try { h = new Intl.DateTimeFormat(lg + '-u-ca-islamic-umalqura' + nu, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(noon + (+S.hijriAdj || 0) * 86400000); } catch (e) {}
  return { g: g, h: h };
}
function state(now) {
  var loc = getLoc(), today = dayTimes(0, loc), prev = dayTimes(-1, loc), nxtDay = dayTimes(1, loc);
  var ev = [];
  [prev, today, nxtDay].forEach(function (r) { PN.forEach(function (k) { if (!isNaN(r.t[k])) ev.push({ k: k, ms: r.t[k], r: r }); }); });
  ev.sort(function (a, b) { return a.ms - b.ms; });
  var cur = null, next = null;
  for (var i = 0; i < ev.length; i++) { if (ev[i].ms <= now) cur = ev[i]; else { next = ev[i]; break; } }
  return { loc: loc, today: today, cur: cur, next: next };
}

/* ---------- sound ---------- */
var AC = null, master = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, dur, o) {
  o = o || {}; var c = ac(); if (!c) return; var v = (o.vol == null ? 1 : o.vol) * S.vol * 0.35;
  var osc = c.createOscillator(), g = c.createGain(), now = c.currentTime + (o.at || 0), out = g;
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, now); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, now + dur);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), now + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  if (o.pan != null && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(c.destination); } else g.connect(c.destination);
  osc.start(now); osc.stop(now + dur + 0.05);
}
function tap(kind) {
  if (!S.sfx) return;
  var st = S.tapSound;
  if (kind === 'prev') { tone(520, 0.12, { to: 400 }); tone(400, 0.14, { at: 0.07, to: 330 }); return; }
  if (kind === 'next') { tone(400, 0.12, { to: 520 }); tone(520, 0.14, { at: 0.07, to: 640 }); return; }
  if (kind === 'tab') { tone(st === 'bell' ? 700 : 600, 0.09); return; }
  if (st === 'drop') tone(900, 0.14, { to: 480 });
  else if (st === 'bell') { tone(660, 0.22); tone(990, 0.18, { vol: 0.5 }); }
  else tone(540, 0.07);
}
function chime() { tone(660, 0.35); tone(880, 0.4, { at: 0.18 }); tone(1100, 0.5, { at: 0.38, vol: 0.8 }); }
var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
var P = null, curName = '', playCb = null, cutTimer = null, playing = null;
function player() { if (!P) { P = new Audio(); P.preload = 'auto'; P.setAttribute('playsinline', ''); P.setAttribute('webkit-playsinline', ''); P.addEventListener('ended', function () { if (curName) endPlay(); }); P.addEventListener('error', function () { if (curName) endPlay(); }); } return P; }
function endPlay() { clearTimeout(cutTimer); playing = null; $('#alert').hidden = true; var cb = playCb; playCb = null; if (cb) { try { cb(); } catch (e) {} } }
var unlocked = false;
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  ac();
  if (unlocked) return; unlocked = true;
  var a = player(); try { a.src = SILENT; curName = ''; var pr = a.play(); if (pr && pr.then) pr.then(function () { if (!playing) a.pause(); }).catch(function () { unlocked = false; }); } catch (e) { unlocked = false; }
}
function stopAudio() { clearTimeout(cutTimer); if (P) { try { P.pause(); } catch (e) {} } endPlay(); }
var MZ = ['haram', 'haram_fajr', 'madani', 'madani_fajr', 'abdulbasit', 'abdulbasit_fajr', 'ali_mulla', 'minshawi', 'afasy', 'afasy_fajr', 'zahrani', 'qatami', 'filkawi', 'azeez', 'cc0adhan'];
// afasy recordings open with only 2 takbirs; no clean 4-takbir Afasy source yet, so t4 falls back to t2 for those two voices
var MZ_NO_T4 = ['afasy', 'afasy_fajr'];
// removed muezzins (azeez, fakhri, masjid): fall back cleanly for anyone who had picked one
(function () { var ch = false; if (MZ.indexOf(S.muezzin) < 0) { S.muezzin = 'afasy'; ch = true; } if (S.muezzinFajr && S.muezzinFajr !== 'same' && MZ.indexOf(S.muezzinFajr) < 0) { S.muezzinFajr = 'same'; ch = true; } if (S.muezzinBy) Object.keys(S.muezzinBy).forEach(function (k) { var v = S.muezzinBy[k]; if (v && v !== 'default' && MZ.indexOf(v) < 0) { S.muezzinBy[k] = 'default'; ch = true; } }); if (ch) { try { save(); } catch (e) {} } })();
function mzForPrayer(k) {
  var id = S.muezzinBy && S.muezzinBy[k];
  if (!id || id === 'default') id = (k === 'fajr' && S.muezzinFajr && S.muezzinFajr !== 'same') ? S.muezzinFajr : S.muezzin;
  if (MZ.indexOf(id) < 0) id = 'afasy';
  return id;
}
function mzClip(k, kind) { var id = mzForPrayer(k); if (kind === 't4' && MZ_NO_T4.indexOf(id) >= 0) kind = 't2'; return 'm/' + id + '_' + kind + '_v3'; }
function playFile(n, vol, maxSec, cb) {
  stopAudio(); var a = player(); ac();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (curName !== n) { a.src = 'audio/' + n + '.mp3'; curName = n; try { a.load(); } catch (e) {} }
  try { a.currentTime = 0; } catch (e) {}
  a.muted = false; a.volume = Math.max(0.2, Math.min(1, vol == null ? 1 : vol));
  playing = n; playCb = cb || null;
  var pr = a.play(); if (pr && pr.catch) pr.catch(function () { if (playing === n) { /* blocked: fall back to a Web Audio tone so there is always a sound */ endPlay(); chime(); } });
  if (maxSec) cutTimer = setTimeout(function () { if (playing === n) stopAudio(); }, maxSec * 1000);
  return a;
}
function hap(pattern) {
  if (!S.vibrate) return;
  if (navigator.vibrate) { navigator.vibrate(pattern || [200, 80, 200]); return; }
  try { // iOS 18+ haptic through a switch input
    var l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;opacity:0;pointer-events:none;top:0;left:0';
    var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i); document.body.appendChild(l);
    l.click(); setTimeout(function () { l.click(); setTimeout(function () { l.remove(); }, 50); }, 120);
  } catch (e) {}
}
function announce(msg) { var l = $('#live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 60); }

/* ---------- Arabic VoiceOver order (builds 31-32) ----------
   The owner wants, in Arabic only, swipe-left to move to the NEXT element
   (e.g. المواقيت -> القبلة -> الإعدادات) and swipe-right to go back
   (المواقيت -> العشاء). VoiceOver's swipe-right always means "next in
   accessibility order", and in WKWebView that order follows the DOM, so in
   Arabic we reverse the DOM child order recursively and restore the exact
   visual order with flex `order` (converting block containers to flex
   columns). English is left completely untouched; switching language
   restores the original DOM order.

   Build 32 fix: dynamic containers (#settingsBody, #prayerBody, #carousel)
   have their innerHTML replaced on every render, but the container element
   itself survives — including its voRev flag. In build 31 voReverse then
   skipped reversing the fresh children at container level while still
   reversing their subtrees, scrambling sub-page order. Render sites now
   call voReset() after replacing content, and voReverse/voRestore also
   self-heal when none of the recorded reversed children remain. */
var voStyleDone = false;
function voEnsureStyle() {
  if (voStyleDone) return; voStyleDone = true;
  var st = document.createElement('style');
  st.textContent = '.vo-col:not([hidden]){display:flex;flex-direction:column}' +
    '.alertbar.vo-col:not([hidden]){flex-direction:row}';
  document.head.appendChild(st);
}
function voLeaf(el) {
  return /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SVG|OUTPUT|SCRIPT|STYLE)$/.test(el.tagName) ||
    el.getAttribute('aria-hidden') === 'true' ||
    el.getAttribute('role') === 'img' ||
    el.id === 'compass' || el.id === 'live';
}
function voClearKids(kids) {
  kids.forEach(function (k) { k.style.order = ''; k.style.alignSelf = ''; k.style.marginBottom = ''; });
}
/* Forget a container's reversed state after its content was replaced
   (innerHTML), so the fresh children get reversed on the next voApply. */
function voReset(el) {
  if (!el) return;
  delete el.dataset.voRev;
  el._voKids = null;
  el.classList.remove('vo-col');
}
/* True when the container was reversed before but every recorded child is
   gone, i.e. its content was fully replaced without a voReset. */
function voStale(el, kids) {
  if (!el.dataset.voRev || !el._voKids) return false;
  return !el._voKids.some(function (k) { return kids.indexOf(k) >= 0; });
}
function voReverse(el) {
  if (!el || voLeaf(el)) return;
  var kids = [].slice.call(el.children);
  kids.forEach(voReverse);
  if (el.dataset.voRev) {
    if (!voStale(el, kids)) return;
    voReset(el); voClearKids(kids);
  }
  if (kids.length < 2) return;
  var cs = getComputedStyle(el);
  var isFlex = cs.display === 'flex' || cs.display === 'inline-flex';
  /* Hidden flex containers (panels, alert bar) report display:none; the
     vo-col rule is :not([hidden]) so they keep their CSS layout when shown,
     and .alertbar keeps its row direction via the extra rule above. */
  if (!isFlex) el.classList.add('vo-col');
  var rtl = cs.direction === 'rtl', ta = cs.textAlign;
  var margins = kids.map(function (k) {
    var s = getComputedStyle(k);
    return { d: s.display, mt: parseFloat(s.marginTop) || 0, mb: parseFloat(s.marginBottom) || 0 };
  });
  kids.forEach(function (k, i) {
    k.style.order = String(i);
    if (!isFlex) {
      /* Block -> flex column: keep inline-level children at their original
         horizontal alignment instead of stretching them full width. */
      if (margins[i].d === 'inline' || margins[i].d === 'inline-block') {
        k.style.alignSelf = ta === 'center' ? 'center' :
          ta === 'right' || ta === 'end' ? (rtl ? 'flex-start' : 'flex-end') :
          ta === 'left' ? (rtl ? 'flex-end' : 'flex-start') : 'flex-start';
      }
      /* Flex items' margins do not collapse; reproduce the collapsed gap. */
      if (i < kids.length - 1 && margins[i].mb >= 0 && margins[i + 1].mt >= 0) {
        k.style.marginBottom = Math.max(0, Math.max(margins[i].mb, margins[i + 1].mt) - margins[i + 1].mt) + 'px';
      }
    }
  });
  kids.slice().reverse().forEach(function (k) { el.appendChild(k); });
  el._voKids = kids;
  el.dataset.voRev = '1';
}
function voRestore(el) {
  if (!el || voLeaf(el)) return;
  [].slice.call(el.children).forEach(voRestore);
  if (!el.dataset.voRev) return;
  var kids = [].slice.call(el.children);
  /* Content replaced since reversal: fresh children are already in logical
     order (their subtrees were restored above); just clear the state. */
  if (!voStale(el, kids)) kids.slice().reverse().forEach(function (k) { el.appendChild(k); });
  voClearKids(kids);
  voReset(el);
}
function voApply() { if (L() === 'ar') { voEnsureStyle(); voReverse(document.body); } }
function voSync() { if (L() === 'ar') voApply(); else voRestore(document.body); }

/* ---------- VoiceOver end-of-page wall (build 36) ----------
   In WKWebView, swiping past the last element wraps VoiceOver back to the
   first element of the page instead of stopping. The owner wants a wall:
   after the last word it must stop, not continue to the first.
   Two visually hidden, focusable sentinels sit at the logical start and
   end of the body («بداية الصفحة» / «نهاية الصفحة»), so they are the
   first/last stops on every page (hidden panels and the aria-hidden tab
   bar on inner pages drop out of the tree, the sentinels do not).
   VoiceOver landing on a focusable element fires focusin; if focus wraps
   from one sentinel straight to the other, we send it back to the
   sentinel it came from, so repeated swipes stay at the wall and keep
   announcing «نهاية الصفحة» (or «بداية الصفحة» going backwards).
   Arabic DOM reversal moves the sentinels with everything else, so the
   logical order and the swipe-left-advance sequence are unchanged. */
var voWallLast = null, voWallAt = 0, voWallBounce = false;
function voWallLabels() {
  var ar = L() === 'ar';
  var a = document.getElementById('vo-wall-start'), b = document.getElementById('vo-wall-end');
  if (a) { a.textContent = ar ? 'بداية الصفحة' : 'Start of page'; a.setAttribute('aria-label', a.textContent); }
  if (b) { b.textContent = ar ? 'نهاية الصفحة' : 'End of page'; b.setAttribute('aria-label', b.textContent); }
}
(function voWallInit() {
  function mk(id) {
    var d = document.createElement('div');
    d.id = id; d.className = 'sr'; d.setAttribute('tabindex', '0'); d.setAttribute('role', 'note');
    return d;
  }
  document.body.insertBefore(mk('vo-wall-start'), document.body.firstChild);
  document.body.appendChild(mk('vo-wall-end'));
  voWallLabels();
  document.addEventListener('focusin', function (e) {
    var id = e.target && e.target.id;
    if (id !== 'vo-wall-start' && id !== 'vo-wall-end') { voWallLast = null; return; }
    var now = Date.now();
    if (voWallBounce) { voWallBounce = false; voWallLast = id; voWallAt = now; return; }
    if (voWallLast && voWallLast !== id && now - voWallAt < 2500) {
      var back = document.getElementById(voWallLast);
      voWallBounce = true; voWallLast = back.id; voWallAt = now;
      setTimeout(function () { try { back.focus({ preventScroll: true }); } catch (err) { back.focus(); } }, 0);
      return;
    }
    voWallLast = id; voWallAt = now;
  }, true);
})();

/* ---------- main render ---------- */
var dayOffset = 0, settleTimer = null, building = false;
function pad() {}
var nativeLanguage;
function renderStatic() {
  var lg = L(); document.documentElement.lang = lg; document.documentElement.dir = lg === 'ar' ? 'rtl' : 'ltr';
  if (IOS && nativeLanguage !== lg) {
    try { NA.setLang(lg); nativeLanguage = lg; } catch (e) {}
  }
  document.documentElement.classList.toggle('ios-ar-device', IOS && window.__mqArabicDevice === true && lg === 'ar');
  document.title = t('app'); $('#appTitle').textContent = t('app'); voWallLabels();
  $('#lb-times').textContent = t('t_times'); $('#lb-qibla').textContent = t('t_qibla'); $('#lb-settings').textContent = t('t_settings');
  $('#todayBtn').textContent = t('backToday');
  $('#carousel').setAttribute('dir', lg === 'ar' ? 'rtl' : 'ltr');
  $('#tabs').setAttribute('dir', lg === 'ar' ? 'rtl' : 'ltr');
  $('#alertStop').textContent = t('stopAdhan');
  $('#qTitle').textContent = t('qibla'); $('#sTitle').textContent = t('t_settings');
  voSync();
  $('#apple-title') && 0;
}
function renderSlides(focusHead) {
  var car = $('#carousel'), loc = getLoc(), html = '';
  var st = state(Date.now());
  [0].forEach(function (rel) {
    var off = dayOffset + rel, r = dayTimes(off, loc), dt = fmtDates(r);
    var label = off === 0 ? t('today') : off === 1 ? t('tomorrow') : off === -1 ? t('yesterday') : '';
    html += '<section class="slide" dir="' + (L() === 'ar' ? 'rtl' : 'ltr') + '" data-off="' + off + '" data-rel="' + rel + '"' + (rel !== 0 ? ' aria-hidden="true"' : '') + ' aria-label="' + esc(dt.g) + '">';
    html += '<div class="dayhead"><h2 tabindex="-1">' + (label ? esc(label) + (L() === 'ar' ? '، ' : ', ') : '') + esc(dt.g) + '</h2><div class="h">' + esc(dt.h) + '</div></div><ul class="plist">';
    PN.forEach(function (k) {
      var isCur = off === 0 && st.cur && st.cur.k === k && st.cur.r.y === r.y && st.cur.r.d === r.d;
      var isNext = st.next && st.next.k === k && st.next.r.y === r.y && st.next.r.m === r.m && st.next.r.d === r.d;
      var cls = (isCur ? 'cur ' : '') + (isNext ? 'nx' : '');
      var sep = L() === 'ar' ? '، ' : ', ';
      var inner = '<span class="nm" aria-hidden="true">' + esc(pName(k, r.y, r.m, r.d)) + (isCur ? '<span class="tag">' + esc(t('current')) + '</span>' : isNext ? '<span class="tag2">' + esc(t('next')) + '</span>' : '') + '</span><span class="tm" aria-hidden="true">' + esc(fmtTime(r.t[k], r.tz)) + '</span>';
      var lbl = pName(k, r.y, r.m, r.d) + (isCur ? sep + t('current') : isNext ? sep + t('next') : '') + sep + fmtTime(r.t[k], r.tz);
      if (k === 'sunrise') { html += '<li class="' + cls + '"' + (isCur ? ' aria-current="true"' : '') + '><div class="srow" role="img" aria-label="' + esc(lbl) + '">' + inner + '</div></li>'; return; }
      html += '<li class="tap ' + cls + '"' + (isCur ? ' aria-current="true"' : '') + '><button type="button" class="pr" data-k="' + k + '" aria-label="' + esc(lbl) + '"' + (rel !== 0 ? ' tabindex="-1"' : '') + '>' + inner + '</button></li>';
    });
    html += '</ul></section>';
  });
  car.innerHTML = html; voReset(car); voApply(); recenter();
  $('#todayBtn').hidden = dayOffset === 0;
  if (focusHead) { var h = car.querySelector('.slide[data-rel="0"] h2'); if (h) h.focus({ preventScroll: true }); }
}
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function recenter() {
  var car = $('#carousel'), cur = car.querySelector('.slide[data-rel="0"]'); if (!cur) return;
  building = true; var d = cur.getBoundingClientRect().left - car.getBoundingClientRect().left; car.style.scrollSnapType = 'none'; car.scrollLeft += d; car.style.scrollSnapType = ''; setTimeout(function () { building = false; }, 60);
}
function settle() {
  if (building) return; var car = $('#carousel'), cr = car.getBoundingClientRect(), best = null, bd = 1e9;
  car.querySelectorAll('.slide').forEach(function (s) { var r = s.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - (cr.left + cr.width / 2)); if (d < bd) { bd = d; best = s; } });
  if (!best || bd > 30) return; var rel = +best.dataset.rel; if (rel !== 0) goDay(dayOffset + rel, true);
}
function goDay(o, focus) {
  var dir = o > dayOffset ? 'next' : 'prev'; dayOffset = o; tap(dir); renderSlides(focus); renderHero();
}
function renderHero() {
  var st = state(Date.now()), loc = st.loc;
  $('#cityBtn').textContent = loc.name || t('locDefault'); $('#cityBtn').setAttribute('aria-label', t('chooseCity', loc.name || ''));
  if (st.next) {
    $('#nextLabel').textContent = t('nextPrayer', pName(st.next.k, st.next.r.y, st.next.r.m, st.next.r.d), fmtTime(st.next.ms, st.next.r.tz));
  }
  lastSrMin = -1; tick();
}
function renderAll() { renderStatic(); renderSlides(false); renderHero(); nativeSync(); }

function elapsedAdhanText(ms) {
  var total = Math.floor(ms / 1000), mins = Math.floor(total / 60), secs = total % 60;
  if (!total) return t('elNow');
  if (L() !== 'ar') {
    var units = [];
    if (mins) units.push(mins + (mins === 1 ? ' minute' : ' minutes'));
    units.push(secs + (secs === 1 ? ' second' : ' seconds'));
    return t('elDuration', units.join(' and '));
  }
  var parts = [];
  if (mins) parts.push(mins === 1 ? 'دقيقة' : mins === 2 ? 'دقيقتان' : nd(mins) + (mins <= 10 ? ' دقائق' : ' دقيقة'));
  parts.push(secs === 1 ? 'ثانية' : secs === 2 ? 'ثانيتان' : nd(secs) + (secs >= 3 && secs <= 10 ? ' ثوانٍ' : ' ثانية'));
  return t('elDuration', parts.join(' و'));
}
var lastSrMin = -1;
function tick() {
  if (document.hidden) return;
  var now = Date.now(), st = state(now);
  var el = st.cur && st.cur.k !== 'sunrise' ? now - st.cur.ms : -1;
  if (el >= 0 && el < 30 * 60000) {
    var counter = $('#countVis'), txt = elapsedAdhanText(el), ekey = 'e' + st.cur.k + st.cur.ms;
    counter.classList.add('elapsed');
    if (counter.textContent !== txt) counter.textContent = txt;
    if (counter.getAttribute('aria-label') !== txt) counter.setAttribute('aria-label', txt);
    if (ekey !== lastSrMin) {
      lastSrMin = ekey;
      var cn = pName(st.cur.k, st.cur.r.y, st.cur.r.m, st.cur.r.d);
      $('#nextLabel').textContent = t('elLbl', cn, fmtTime(st.cur.ms, st.cur.r.tz));
      var ck = st.cur.k + st.cur.ms; if (ck !== lastCur) { lastCur = ck; renderSlides(false); }
    }
  } else if (st.next) {
    $('#countVis').classList.remove('elapsed');
    var s = Math.max(0, Math.floor((st.next.ms - now) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sc = s % 60;
    $('#countVis').textContent = nd(h + ':' + (m < 10 ? '0' : '') + m + ':' + (sc < 10 ? '0' : '') + sc);
    var key = Math.floor(s / 60);
    if (key !== lastSrMin) {
      lastSrMin = key; var parts = []; if (h) parts.push(nd(h) + ' ' + t('h')); if (m || !h) parts.push(nd(m) + ' ' + t('mnt'));
      var nm = pName(st.next.k, st.next.r.y, st.next.r.m, st.next.r.d);
      var lbl2 = t('nextPrayer', nm, fmtTime(st.next.ms, st.next.r.tz));
      $('#nextLabel').textContent = lbl2; $('#countVis').setAttribute('aria-label', t('remain', parts.join(' ' + t('and') + ' ')));
      // refresh highlight when the current prayer changed
      var curKey = st.cur ? st.cur.k + st.cur.ms : ''; if (curKey !== lastCur) { lastCur = curKey; renderSlides(false); }
    }
  }
  checkAlert(now, st);
}
var lastCur = '';
var firedAlerts = {};
function checkAlert(now, st) {
  if (!S.alertsOn || !st.cur) return; var c = st.cur;
  if (now - c.ms > 90000 || now < c.ms) return; if (firedAlerts[c.ms]) return; firedAlerts[c.ms] = 1;
  if (!S.alertFor[c.k]) return; fireAlert(c.k, c.r);
}
function fireAlert(k, r) {
  if (NA && r) return;
  var nm = pName(k, r && r.y, r && r.m, r && r.d), msg = k === 'sunrise' ? t('timeForSun', nm) : t('timeFor', nm);
  $('#alertText').textContent = msg; $('#alert').hidden = false;
  var snd = S.alertSound;
  if (snd === 't4' || snd === 't2') { if (k === 'sunrise') playFile('adhan-short', 1); else playFile(mzClip(k, snd), 1); } else if (snd === 'takbeer') playFile('takbeer', 1); else if (snd === 'beep') { chime(); } 
  if (snd === 'none' || snd === 'beep') setTimeout(function () { if (!playing) $('#alert').hidden = true; }, 12000);
  announce(msg);
  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(t('app'), { body: msg, tag: 'mq-' + k, lang: L() }); }).catch(function () {});
}

/* ---------- tabs ---------- */
/* On an inner page the tab bar is hidden from screen readers, so swiping past the last item stops there.
   Go back (top of the page) to reach the tab bar again. Sighted users can still tap the tabs. */
var tabsWasInner = null, tabsFix = 0;
function setTabsAccess() {
  var inner = !$('#p-prayer').hidden || (!$('#p-settings').hidden && !!sPage);
  var nav = $('#tabs');
  if (inner) nav.setAttribute('aria-hidden', 'true'); else nav.removeAttribute('aria-hidden');
  [].forEach.call(nav.querySelectorAll('button'), function (b) {
    if (inner) b.setAttribute('tabindex', '-1'); else b.tabIndex = 0;
  });
  return inner;
}
// VoiceOver on iOS keeps a stale accessibility tree after aria-hidden is removed, so the tab bar stayed unreachable.
// On restore, detach and re-insert the nav (forces a fresh tree) now and again shortly after.
function refreshTabsTree() {
  var nav = $('#tabs'); if (!nav || !nav.parentNode) return;
  if (!setTabsAccess()) {
    var par = nav.parentNode, nx = nav.nextSibling;
    par.removeChild(nav); par.insertBefore(nav, nx);
    setTabsAccess();
  }
}
function syncTabsAccess() {
  var inner = setTabsAccess();
  if (tabsWasInner === true && !inner) {
    refreshTabsTree();
    var my = ++tabsFix;
    setTimeout(function () { if (my === tabsFix) refreshTabsTree(); }, 150);
    setTimeout(function () { if (my === tabsFix) refreshTabsTree(); }, 600);
  }
  tabsWasInner = inner;
}
var TABS = ['times', 'qibla', 'settings'];
function showTab(id, focusTab) {
  $('#p-prayer').hidden = true; mzPrayer = null;
  TABS.forEach(function (n) { var sel = n === id; $('#t-' + n).setAttribute('aria-selected', sel); $('#t-' + n).tabIndex = 0; $('#p-' + n).hidden = !sel; });
  var tp = document.querySelector('header.top'); if (tp) tp.hidden = id !== 'times';
  if (id !== 'qibla') qStop(true); else qInit();
  if (id === 'settings') buildSettings(); syncTabsAccess(); if (focusTab) $('#t-' + id).focus();
  tap('tab');
}
TABS.forEach(function (n, i) {
  $('#t-' + n).addEventListener('click', function () { unlock(); showTab(n); });
  $('#t-' + n).addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowLeft' ? (document.dir === 'rtl' ? 1 : -1) : e.key === 'ArrowRight' ? (document.dir === 'rtl' ? -1 : 1) : 0; if (!d) return;
    var j = (i + d + 3) % 3; showTab(TABS[j], true);
  });
});

/* ---------- shared muezzin picker rows ---------- */
function mzPickerRows(g, list, cur, onPick) {
  list.forEach(function (o) {
    var id = o[0], nm = o[1];
    var r = el('<div class="row mzrow"><button type="button" class="btn opt mzs" role="radio" aria-checked="' + (cur === id) + '">' + esc(nm) + '</button>' + (id === 'default' ? '' : '<button type="button" class="btn mzp" aria-label="' + esc(t('mzPlay') + ': ' + nm) + '">' + esc(t('mzPlay')) + '</button>') + '</div>'); g.appendChild(r);
    var sb = r.querySelector('.mzs');
    sb.addEventListener('click', function () {
      tap(); onPick(id);
      [].forEach.call(g.querySelectorAll('.mzs'), function (x) { x.setAttribute('aria-checked', 'false'); });
      sb.setAttribute('aria-checked', 'true');
      announce(t('selected') + (L() === 'ar' ? '، ' : ', ') + nm);
    });
    var pb = r.querySelector('.mzp');
    if (pb) pb.addEventListener('click', function () {
      unlock();
      var reset = function () { pb.dataset.on = ''; pb.textContent = t('mzPlay'); pb.setAttribute('aria-label', t('mzPlay') + ': ' + nm); };
      if (playing === 'm/' + id + '_t2_v3' && pb.dataset.on === '1') { stopAudio(); return; }
      [].forEach.call(g.querySelectorAll('.mzp'), function (x) { x.dataset.on = ''; x.textContent = t('mzPlay'); });
      pb.dataset.on = '1'; pb.textContent = t('mzStop'); pb.setAttribute('aria-label', t('mzStop') + ': ' + nm);
      playFile('m/' + id + '_t2_v3', 1, 22, reset);
    });
  });
}

/* ---------- per-prayer muezzin page ---------- */
var mzPrayer = null;
function openMzPage(k) {
  mzPrayer = k;
  TABS.forEach(function (n) { $('#p-' + n).hidden = true; });
  $('#p-prayer').hidden = false; syncTabsAccess();
  var B = $('#prayerBody'); B.innerHTML = ''; voReset(B);
  var hd = el('<div class="subhead"><button type="button" class="btn" id="prayer-back">' + esc(t('backTimes')) + '</button><h2 id="prayer-h" tabindex="-1">' + esc(t('mzPerPrayerT', t(k))) + '</h2></div>'); B.appendChild(hd);
  hd.querySelector('button').addEventListener('click', function () { tap(); closeMzPage(); });
  var g = el('<section class="group" role="radiogroup" aria-label="' + esc(t('mzPick')) + '"></section>'); B.appendChild(g);
  var cur = (S.muezzinBy && S.muezzinBy[k]) || 'default';
  if (cur !== 'default' && MZ.indexOf(cur) < 0) cur = 'default';
  mzPickerRows(g, [['default', t('mzDefault')]].concat(MZ.map(function (id) { return [id, t('mz_' + id)]; })), cur, function (id) { if (!S.muezzinBy) S.muezzinBy = {}; S.muezzinBy[k] = id; save(); });
  voApply();
  window.scrollTo(0, 0);
  var h = $('#prayer-h'); if (h) h.focus({ preventScroll: true });
}
function closeMzPage() {
  var k = mzPrayer;
  $('#p-prayer').hidden = true; mzPrayer = null;
  showTab('times');
  window.scrollTo(0, 0);
  var b = k && document.querySelector('#carousel .slide[data-rel="0"] button.pr[data-k="' + k + '"]');
  if (b) b.focus({ preventScroll: true });
}
function mqBack() {
  if (!$('#p-prayer').hidden) { closeMzPage(); return true; }
  if (!$('#p-settings').hidden) {
    if (sPage) { var cur = sPage; buildSettings(null, null); var f = document.getElementById('m-' + cur); if (f) f.focus(); window.scrollTo(0, 0); }
    return true;
  }
  if (!$('#p-qibla').hidden) return true;
  return false;
}
window.__mqBack = mqBack;
function swipeDay(dir) {
  // dir = the way the fingers moved: 'left' or 'right' (or 'next'/'prev').
  // Arabic: fingers right-to-left = previous day, left-to-right = next day.
  // Other languages: fingers right-to-left = next day, left-to-right = previous day.
  if ($('#p-times').hidden || !$('#p-prayer').hidden) return false;
  var rtl = L() === 'ar', nx = dir === 'next' ? true : dir === 'prev' ? false : (rtl ? dir === 'right' : dir === 'left');
  goDay(dayOffset + (nx ? 1 : -1), true); return true;
}
window.__mqSwipe = swipeDay;
window.__mqSwipeDir = function (dir) { var rtl = L() === 'ar'; return dir === 'next' ? 1 : dir === 'prev' ? -1 : (rtl ? (dir === 'right' ? 1 : -1) : (dir === 'left' ? 1 : -1)); };
(function () {
  var x0 = 0, y0 = 0, t0 = 0, on = false;
  var host = document.getElementById('p-times');
  host.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { on = false; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); on = true; }, { passive: true });
  host.addEventListener('touchmove', function (e) { if (!on || !e.touches[0]) return; var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0; if (Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) && e.cancelable) e.preventDefault(); }, { passive: false });
  host.addEventListener('touchend', function (e) {
    if (!on) return; on = false; var c = e.changedTouches[0]; if (!c) return;
    var dx = c.clientX - x0, dy = c.clientY - y0;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4 || Date.now() - t0 > 900) return;
    swipeDay(dx < 0 ? 'left' : 'right');
  }, { passive: true });
})();

/* ---------- qibla ---------- */
var Q = { on: false, h: null, smooth: null, handler: null, tickT: null, alignedSince: 0, armed: true, lastSpoken: -999, lastSpokeT: 0, gotSensor: false, noSensorT: null, bearing: 0 };
function qInit() {
  var loc = getLoc(); Q.bearing = PT.qibla(loc.lat, loc.lon);
  var dist = Math.round(PT.distanceKm(loc.lat, loc.lon, PT.KAABA.lat, PT.KAABA.lon));
  $('#qInfo').textContent = t('qiblaDir', nd(Math.round(Q.bearing)), nd(dist)) + ' ' + (loc.name || '');
  $('#kaaba').style.transform = 'rotate(' + Q.bearing + 'deg)';
  $('#qStart').textContent = Q.on ? t('qStop') : t('qStart');
  if (!Q.on) $('#qStatus').textContent = t('qOff');
}
function qStart() {
  unlock(); var go = function () {
    Q.on = true; Q.h = null; Q.smooth = null; Q.isAl = false; Q.jump = 0; Q.armed = true; Q.gotSensor = false; Q.alignedSince = 0; Q.quietAfterAlign = false; Q.lastSpokeT = 0; Q.lastSpoken = 999;
    Q.handler = function (e) {
      var h = null;
      if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
      else if ((e.type === 'deviceorientationabsolute' || e.absolute === true) && e.alpha != null) h = PT.fix(360 - e.alpha, 360);
      if (h == null) return; Q.gotSensor = true; qHeading(h);
    };
    window.addEventListener('deviceorientationabsolute', Q.handler, true); window.addEventListener('deviceorientation', Q.handler, true);
    if (IOS && NA.heading) { window.__mqHeading = function (h) { if (Q.on) { Q.gotSensor = true; qHeading(h); } }; NA.heading(true); }
    $('#qStart').textContent = t('qStop'); $('#qStatus').textContent = t('qWaiting'); announce(t('qWaiting'));
    Q.noSensorT = setTimeout(function () { if (!Q.gotSensor) { $('#qStatus').textContent = t('qNoSensor'); announce(t('qNoSensor')); } }, 3500);
    qGuide();
  };
  if (IOS && NA.heading) go();
  else if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') go(); else { $('#qStatus').textContent = t('qDenied'); } }).catch(function () { $('#qStatus').textContent = t('qDenied'); });
  } else go();
}
function qStop(silent) {
  if (!Q.on && !Q.handler) return; if (IOS && NA.heading) NA.heading(false); Q.on = false; clearTimeout(Q.noSensorT); clearTimeout(Q.tickT);
  window.removeEventListener('deviceorientationabsolute', Q.handler, true); window.removeEventListener('deviceorientation', Q.handler, true); Q.handler = null;
  $('#compass').classList.remove('ok'); $('#qStart').textContent = t('qStart'); $('#qStatus').textContent = t('qOff'); $('#qStatus').classList.remove('ok');
  if (!silent) announce(t('qOff'));
}
function diffTo() { return ((Q.bearing - Q.smooth + 540) % 360) - 180; }
function qHeading(h) {
  h = PT.fix(h + (+S.compassAdj || 0), 360);
  if (Q.smooth == null) { Q.smooth = h; Q.disp = h; Q.buf = []; }
  else {
    // circular adaptive low-pass: calm when still, quick when turning
    var d = ((h - Q.smooth + 540) % 360) - 180, ad0 = Math.abs(d);
    if (ad0 > 100) { Q.jump = (Q.jump || 0) + 1; if (Q.jump < 2) return; } else Q.jump = 0;   // ignore single wild spikes
    var al = ad0 < 1.5 ? 0.2 : Math.min(0.95, 0.4 + ad0 / 25);   // quiet when still, near-instant when turning
    Q.smooth = PT.fix(Q.smooth + d * al, 360);
  }
  // continuous (unwrapped) display angle so the dial never spins the long way round
  var dd = ((Q.smooth - Q.disp) % 360 + 540) % 360 - 180; Q.disp += dd;
  $('#dial').style.transform = 'rotate(' + (-Q.disp).toFixed(1) + 'deg)';
  var df = diffTo(), ad = Math.abs(df), now = Date.now();
  var aligned = Q.isAl ? ad <= 6 : ad <= 3;   // hysteresis: enter within 3 degrees, leave beyond 6
  Q.isAl = aligned;
  var cp = $('#compass'), qs = $('#qStatus');
  cp.classList.toggle('ok', aligned); qs.classList.toggle('ok', aligned);
  var txt = aligned ? t('qAligned') : (df > 0 ? t('qRight', nd(Math.round(ad))) : t('qLeft', nd(Math.round(ad))));
  if (txt !== qs.textContent) qs.textContent = txt;
  if (aligned) {
    if (!Q.alignedSince) Q.alignedSince = now;
    if (Q.armed && now - Q.alignedSince > 400) { Q.armed = false; alignFire(); }
  } else {
    Q.alignedSince = 0;
    if (ad > 15) { Q.armed = true; Q.quietAfterAlign = false; }
    if (ad > 25 && playing) stopAudio();
    // Follow his turn closely: announce each whole-degree change, at most every 700ms,
    // and stay quiet after the alignment sound until he turns well away.
    if (!Q.quietAfterAlign && now - Q.lastSpokeT > 700 && Math.abs(ad - Math.abs(Q.lastSpoken)) >= 1) { Q.lastSpoken = df; Q.lastSpokeT = now; announce(qs.textContent); }
  }
}
function alignFire() {
  Q.quietAfterAlign = true;
  hap([250, 90, 250]); var s = S.alignSound;
  if (s === 'takbeer') playFile('takbeer', 1); else if (s === 'adhan') playFile('adhan-short', 1); else if (s === 'chime') chime();
  announce(t('qAligned'));
}
function qGuide() {
  clearTimeout(Q.tickT); if (!Q.on) return;
  var delay = 700;
  if (S.guide && Q.smooth != null) {
    var df = diffTo(), ad = Math.abs(df);
    if (ad > 4) { tone(380 + (1 - ad / 180) * 700, 0.06, { pan: df > 0 ? 0.85 : -0.85, vol: 0.9 }); delay = 140 + ad / 180 * 1100; }
    else delay = 400;
  }
  Q.tickT = setTimeout(qGuide, delay);
}
$('#qStart').addEventListener('click', function () { if (Q.on) qStop(); else qStart(); });

/* ---------- settings ---------- */
function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
var sid = 0;
var sPage = null;
function buildSettings(focusId, page) {
  if (page !== undefined) sPage = page; var P = sPage;
  var B = $('#settingsBody'), lg = L(); B.innerHTML = ''; voReset(B); sid = 0; var g;
  function group(title) { g = el('<section class="group" aria-labelledby="g' + (++sid) + '"><h3 id="g' + sid + '">' + esc(title) + '</h3></section>'); B.appendChild(g); return g; }
  function select(id, label, list, val, fn, note) {
    var r = el('<div class="row optrow" id="' + id + '" tabindex="-1"><span class="lab" id="' + id + 'l">' + esc(label) + '</span><div class="olist" role="radiogroup" aria-labelledby="' + id + 'l"></div>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</div>'); g.appendChild(r);
    var box = r.querySelector('.olist');
    list.forEach(function (o) {
      var b = el('<button type="button" class="btn opt" role="radio" aria-checked="' + (String(o[0]) === String(val)) + '">' + esc(o[1]) + '</button>'); box.appendChild(b);
      b.addEventListener('click', function () {
        tap();
        [].forEach.call(box.querySelectorAll('.opt'), function (x) { x.setAttribute('aria-checked', 'false'); });
        b.setAttribute('aria-checked', 'true');
        announce(t('selected') + (L() === 'ar' ? '، ' : ', ') + o[1]);
        fn(o[0]);
      });
    });
  }
  function toggle(id, label, val, fn) {
    var r = el('<div class="row"><label class="sw" for="' + id + '"><span>' + esc(label) + '</span><input type="checkbox" id="' + id + '"' + (val ? ' checked' : '') + '></label></div>'); g.appendChild(r);
    r.querySelector('input').addEventListener('change', function (e) { tap(); fn(e.target.checked); });
  }
  function num(id, label, val, fn, step) {
    var r = el('<div class="row"><label for="' + id + '">' + esc(label) + '</label><input type="number" inputmode="decimal" step="' + (step || 'any') + '" id="' + id + '" value="' + val + '"></div>'); g.appendChild(r);
    r.querySelector('input').addEventListener('change', function (e) { var v = parseFloat(e.target.value); if (!isNaN(v)) fn(v); });
  }
  var muteSteps = false;
  function stepper(id, label, val, min, max, stp, fmt, fn) {
    var r = el('<div class="row"><span class="lab" id="' + id + 'l">' + esc(label) + '</span><div class="step" role="group" aria-labelledby="' + id + 'l"><button type="button" id="' + id + 'm" aria-label="' + esc(t('minus') + ': ' + label) + '">−</button><output id="' + id + 'o" aria-live="' + (muteSteps ? 'off' : 'polite') + '">' + esc(fmt(val)) + '</output><button type="button" id="' + id + 'p" aria-label="' + esc(t('plus') + ': ' + label) + '">+</button></div></div>'); g.appendChild(r);
    var cur = val; function set(v) { v = Math.max(min, Math.min(max, Math.round(v * 100) / 100)); cur = v; r.querySelector('output').textContent = fmt(v); fn(v); }
    r.querySelector('#' + id + 'm').addEventListener('click', function () { tap(); set(cur - stp); });
    r.querySelector('#' + id + 'p').addEventListener('click', function () { tap(); set(cur + stp); });
  }
  function button(id, label, fn, fill) { var r = el('<div class="row"><button type="button" class="btn' + (fill ? ' fill' : '') + '" id="' + id + '">' + esc(label) + '</button></div>'); g.appendChild(r); r.querySelector('button').addEventListener('click', function () { unlock(); fn(); }); }
  function changed(focus, rebuild) { save(); invalidate(); renderSlides(false); renderHero(); if (Q.on || !$('#p-qibla').hidden) qInit(); if (rebuild) buildSettings(focus); }

  if (!P) {
    
    var ml = el('<nav class="smenu" aria-label="' + esc(t('settingsT')) + '"></nav>'); B.appendChild(ml);
    [['loc', t('loc')], ['calc', t('calc')], ['offsets', t('offsets')], ['alerts', t('alerts')], ['muezzin', t('muezzinT')], ['qibla', t('qs')], ['sounds', t('sounds')], ['display', t('display')], ['about', t('about')]].forEach(function (p) { var b = el('<button type="button" class="btn menu" id="m-' + p[0] + '"><span>' + esc(p[1]) + '</span><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'); ml.appendChild(b); b.addEventListener('click', function () { tap(); buildSettings(null, p[0]); var hh = $('#sub-h'); if (hh) hh.focus(); window.scrollTo(0, 0); }); });
    B.appendChild(el('<p class="hint" id="verLine">' + esc(t('verH') + ': ' + nd(VERSION)) + '</p>'));
    voApply();
    syncTabsAccess();
    if (focusId) { var f0 = document.getElementById(focusId); if (f0) f0.focus(); }
    return;
  }
  var pt = { loc: 'loc', calc: 'calc', offsets: 'offsets', alerts: 'alerts', muezzin: 'muezzinT', qibla: 'qs', sounds: 'sounds', display: 'display', about: 'about' };
  var hd = el('<div class="subhead"><button type="button" class="btn" id="sub-back">' + esc(t('back')) + '</button><h2 id="sub-h" tabindex="-1">' + esc(t(pt[P])) + '</h2></div>'); B.appendChild(hd);
  hd.querySelector('button').addEventListener('click', function () { tap(); var cur = P; buildSettings(null, null); var f = document.getElementById('m-' + cur); if (f) f.focus(); window.scrollTo(0, 0); });
  if (P === 'loc') {
  // location
  group(t('loc'));
  select('s-locmode', t('loc'), [['auto', t('locAuto')], ['city', t('locCity')], ['coords', t('locCoords')]], S.locMode, function (v) { S.locMode = v; changed('s-locmode', true); if (v === 'auto') refreshGPS(true); });
  if (S.locMode === 'city') select('s-city', t('city'), CITIES.map(function (c) { return [c.id, cityName(c)]; }), S.city, function (v) { S.city = v; changed(); });
  if (S.locMode === 'coords') { num('s-lat', t('lat'), S.lat, function (v) { S.lat = v; changed(); }); num('s-lon', t('lon'), S.lon, function (v) { S.lon = v; changed(); }); var r = el('<div class="row"><label for="s-place">' + esc(t('placeName')) + '</label><input type="text" id="s-place" value="' + esc(S.place) + '"></div>'); g.appendChild(r); r.querySelector('input').addEventListener('change', function (e) { S.place = e.target.value; changed(); }); }
  var ls = el('<p id="locStatus" class="hint" role="status"></p>'); g.appendChild(ls); rebuildLocStatus();
  if (S.locMode === 'auto') button('s-refloc', t('refreshLoc'), function () { refreshGPS(true); });
  }
  if (P === 'calc') {
  // calc
  group(t('calc'));
  select('s-method', t('method'), METHOD_LIST.map(function (m) { return [m[0], L() === 'ar' ? m[1] : m[2]]; }), S.method, function (v) {
    if (v === 'custom' && S.method !== 'custom') { var pp = params(1, 1, 1); S.custom.fajr = pp.fajr; S.custom.shurooq = 0.833; S.custom.maghribMode = pp.maghrib && pp.maghrib.angle != null ? 'angle' : 'min'; S.custom.maghribVal = pp.maghrib ? (pp.maghrib.angle != null ? pp.maghrib.angle : pp.maghrib.min) : 0; S.custom.ishaMode = pp.isha.min != null ? 'min' : 'angle'; S.custom.ishaVal = pp.isha.min != null ? pp.isha.min : pp.isha.angle; }
    S.method = v; changed('s-method', true);
  });
  select('s-asr', t('asrCalc'), [[1, t('asr1')], [2, t('asr2')]], S.asr, function (v) { S.asr = +v; changed(); });
  if (S.method === 'custom') {
    num('s-fajr', t('fajrAngle'), S.custom.fajr, function (v) { S.custom.fajr = v; changed(); });
    num('s-shur', t('shurooqAngle'), S.custom.shurooq, function (v) { S.custom.shurooq = v; changed(); });
    select('s-mm', t('maghribMode'), [['min', t('mmMin')], ['angle', t('mmAngle')]], S.custom.maghribMode, function (v) { S.custom.maghribMode = v; changed('s-mm', true); });
    num('s-mv', t('maghribVal'), S.custom.maghribVal, function (v) { S.custom.maghribVal = v; changed(); });
    select('s-im', t('ishaMode'), [['angle', t('imAngle')], ['min', t('imMin')]], S.custom.ishaMode, function (v) { S.custom.ishaMode = v; changed('s-im', true); });
    num('s-iv', t('ishaVal'), S.custom.ishaVal, function (v) { S.custom.ishaVal = v; changed(); });
  }
  }
  if (P === 'offsets') {
  // offsets
  group(t('offsets'));
  PN.forEach(function (k) { stepper('s-off-' + k, t(k), +S.offsets[k] || 0, -60, 60, 1, function (v) { return nd((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v)) + ' ' + t('minShort'); }, function (v) { S.offsets[k] = v; changed(); }); });
  button('s-offreset', t('resetOffsets'), function () { PN.forEach(function (k) { S.offsets[k] = 0; }); muteSteps = true; changed('s-offreset', true); announce(t('resetDone')); setTimeout(function () { muteSteps = false; var os = document.querySelectorAll('.step output'); for (var i = 0; i < os.length; i++) os[i].setAttribute('aria-live', 'polite'); }, 1500); });
  }
  if (P === 'alerts') {
  // alerts
  group(t('alerts'));
  toggle('s-alerts', t('alertsOn'), S.alertsOn, function (v) { S.alertsOn = v; save(); });
  select('s-asnd', t('alertSound'), [['t4', t('as_t4')], ['t2', t('as_t2')], ['takbeer', t('as_takbeer')], ['beep', t('as_beep')], ['none', t('as_none')]], S.alertSound, function (v) { S.alertSound = v; save(); });
  PN.forEach(function (k) { toggle('s-af-' + k, t('alertsWhich') + ': ' + t(k), S.alertFor[k], function (v) { S.alertFor[k] = v; save(); }); });
  if (NA) {
    button('s-atest', t('nTest'), function () { try { NA.testAlarm(nativeSound('dhuhr'), t('app'), t('timeFor', t('dhuhr'))); } catch (e) {} announce(t('nTestSet')); });
    button('s-nnotif', t('nNotif'), function () { NA.openSettings('notif'); });
    if (!IOS) button('s-nbatt', t('nBatt'), function () { NA.openSettings('battery'); });
    try { var ns = JSON.parse(NA.status()), bad = []; if (!ns.notif) bad.push(t('nNo1')); if (!ns.battery) bad.push(t('nNo2')); if (bad.length) g.appendChild(el('<p class="hint" role="status">' + esc(t('nWarn', bad.join('، '))) + '</p>')); } catch (e) {}
  } else button('s-atest', t('test'), function () { fireAlert('fajr', null); });
  var np = ('Notification' in window) ? (Notification.permission === 'granted' ? t('notifGranted') : Notification.permission === 'denied' ? t('notifDenied') : '') : t('notifUnsupported');
  if (!NA && 'Notification' in window && Notification.permission === 'default') button('s-notif', t('notifPerm'), function () { Notification.requestPermission().then(function () { buildSettings('s-notif'); }); });
  else if (!NA && Notification.permission === 'denied') g.appendChild(el('<p class="hint">' + esc(np) + '</p>'));
  }
  if (P === 'muezzin') {
  // muezzin
  group(t('muezzinT')); g.setAttribute('role', 'radiogroup');
  mzPickerRows(g, MZ.map(function (id) { return [id, t('mz_' + id)]; }), S.muezzin, function (id) { S.muezzin = id; save(); });
  B.appendChild(el('<p class="hint">' + esc(t('mzRowHint')) + '</p>'));
  }
  if (P === 'qibla') {
  // qibla
  group(t('qs'));
  select('s-align', t('alignSound'), [['takbeer', t('as2_takbeer')], ['adhan', t('as2_adhan')], ['chime', t('as2_chime')], ['none', t('as2_none')]], S.alignSound, function (v) { S.alignSound = v; save(); });
  button('s-atest2', t('test'), function () { alignFire(); });
  stepper('s-cadj', t('compAdj'), +S.compassAdj || 0, -30, 30, 1, function (v) { return nd((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v)); }, function (v) { S.compassAdj = v; save(); });
  toggle('s-vib', t('vibrate'), S.vibrate, function (v) { S.vibrate = v; save(); if (v) hap([150]); });
  toggle('s-guide', t('guide'), S.guide, function (v) { S.guide = v; save(); });
  }
  if (P === 'sounds') {
  // sounds
  group(t('sounds'));
  toggle('s-sfx', t('sfx'), S.sfx, function (v) { S.sfx = v; save(); });
  stepper('s-vol', t('volume'), Math.round(S.vol * 10), 1, 10, 1, function (v) { return nd(v * 10) + '٪'.replace('٪', L() === 'ar' ? '٪' : '%'); }, function (v) { S.vol = v / 10; save(); });
  select('s-tap', t('tapSound'), [['soft', t('ts_soft')], ['drop', t('ts_drop')], ['bell', t('ts_bell')]], S.tapSound, function (v) { S.tapSound = v; save(); });
  button('s-tapt', t('preview'), function () { var o = S.sfx; S.sfx = true; tap(); S.sfx = o; });
  }
  if (P === 'display') {
  // display
  group(t('display'));
  select('s-lang', t('lang'), [['auto', t('langAuto')], ['ar', 'العربية'], ['en', 'English']], S.lang, function (v) { S.lang = v; save(); invalidate(); renderAll(); buildSettings('s-lang'); qInit(); });
  select('s-clock', t('clock'), [['12', t('c12')], ['24', t('c24')]], S.hour12 ? '12' : '24', function (v) { S.hour12 = v === '12'; changed(); });
  stepper('s-hadj', t('hijriAdj'), +S.hijriAdj || 0, -3, 3, 1, function (v) { return nd((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v)); }, function (v) { S.hijriAdj = v; changed(); });
  }
  if (P === 'about') {
  // about
  group(t('about')); g.classList.add('about');
  g.appendChild(el('<h4>' + esc(t('aboutBio')) + '</h4>'));
  [t('aboutP1')].forEach(function (x) { g.appendChild(el('<p>' + esc(x) + '</p>')); });
  g.appendChild(el('<h4>' + esc(t('devH')) + '</h4>')); g.appendChild(el('<p>' + esc(t('devName')) + '</p>'));
  g.appendChild(el('<h4>' + esc(t('accH')) + '</h4>'));
  g.appendChild(el('<p><a href="https://t.me/Dr_Mohammad_Kamal" target="_blank" rel="noopener">' + esc(t('telegram')) + '</a></p>'));
  g.appendChild(el('<p><a href="https://github.com/MohammadAliKamal" target="_blank" rel="noopener">' + esc(t('github')) + '</a></p>'));
  g.appendChild(el('<p><a href="mailto:dr.mohammad.ali.kamal@gmail.com">' + esc(t('email')) + '</a></p>'));
  g.appendChild(el('<h4>' + esc(t('verH')) + '</h4>')); g.appendChild(el('<p>' + esc(nd(VERSION)) + '</p>'));
  }
  voApply();
  syncTabsAccess();
  if (focusId) { var f = document.getElementById(focusId); if (f) f.focus(); }
}
function rebuildLocStatus() { var e = $('#locStatus'); if (e) e.textContent = gpsMsg || (getLoc().pending ? t('locDefault') : getLoc().name); }

/* ---------- wiring ---------- */
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (b && !b.closest('#tabs') && !b.closest('#settingsBody') && !b.closest('.step')) { unlock(); if (b.id !== 'qStart' && b.id !== 'prevDay' && b.id !== 'nextDay') tap(); } }, true);
document.addEventListener('touchstart', unlock, { once: true, passive: true });
$('#alertStop').addEventListener('click', stopAudio);
$('#todayBtn').addEventListener('click', function () { goDay(0, true); announce(t('today')); });
$('#cityBtn').addEventListener('click', function () { showTab('settings'); setTimeout(function () { var f = $('#s-locmode'); if (f) f.focus(); }, 50); });
$('#carousel').addEventListener('scroll', function () { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 130); }, { passive: true });
$('#carousel').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button.pr'); if (b) openMzPage(b.dataset.k); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mqBack()) e.preventDefault(); });
window.addEventListener('keydown', function (e) { if (!$('#p-times').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement && document.activeElement.getAttribute('role') !== 'tab') { var rtl = L() === 'ar'; goDay(dayOffset + (e.key === 'ArrowRight' ? (rtl ? -1 : 1) : (rtl ? 1 : -1)), true); } });
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { qStop(true); return; }
  invalidate(); renderAll(); if (S.locMode === 'auto' && (!S.lastLoc || Date.now() - S.lastLoc.ts > 15 * 60000)) refreshGPS(false);
});
window.addEventListener('resize', function () { recenter(); });
if (window.matchMedia) { try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {}); } catch (e) {} }

renderAll();
setInterval(tick, 1000);
if (S.locMode === 'auto') refreshGPS(false);
if ('serviceWorker' in navigator) {
  var hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadCtl && !reloaded && !playing) { reloaded = true; location.reload(); } hadCtl = true; });
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
    var chk = function () { try { reg.update(); } catch (e) {} };
    chk(); document.addEventListener('visibilitychange', function () { if (!document.hidden) chk(); }); setInterval(chk, 600000);
  }).catch(function () {}); });
}
window.__mq = { state: function () { return state(Date.now()); }, S: S, goDay: goDay, fire: fireAlert, openMz: openMzPage, back: mqBack };
})();
