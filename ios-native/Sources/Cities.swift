// Generated from app.js CITIES (same ids/coords/timezones).
import Foundation

public struct City: Identifiable, Hashable {
    public let id: String; public let nameAr: String; public let nameEn: String
    public let lat: Double; public let lon: Double; public let timeZoneID: String
    public var timeZone: TimeZone { TimeZone(identifier: timeZoneID) ?? .current }
}

public let allCities: [City] = [
    City(id: "kuwait", nameAr: "مدينة الكويت", nameEn: "Kuwait City", lat: 29.3759, lon: 47.9774, timeZoneID: "Asia/Kuwait"),
    City(id: "farwaniya", nameAr: "الفروانية", nameEn: "Al Farwaniyah", lat: 29.2775, lon: 47.9585, timeZoneID: "Asia/Kuwait"),
    City(id: "hawalli", nameAr: "حولي", nameEn: "Hawalli", lat: 29.3328, lon: 48.0286, timeZoneID: "Asia/Kuwait"),
    City(id: "salmiya", nameAr: "السالمية", nameEn: "Salmiya", lat: 29.3339, lon: 48.0764, timeZoneID: "Asia/Kuwait"),
    City(id: "ahmadi", nameAr: "الأحمدي", nameEn: "Al Ahmadi", lat: 29.0769, lon: 48.0838, timeZoneID: "Asia/Kuwait"),
    City(id: "jahra", nameAr: "الجهراء", nameEn: "Al Jahra", lat: 29.3375, lon: 47.6581, timeZoneID: "Asia/Kuwait"),
    City(id: "mubarakalkabeer", nameAr: "مبارك الكبير", nameEn: "Mubarak Al-Kabeer", lat: 29.213, lon: 48.083, timeZoneID: "Asia/Kuwait"),
    City(id: "wafra", nameAr: "الوفرة", nameEn: "Al Wafra", lat: 28.567, lon: 48.083, timeZoneID: "Asia/Kuwait"),
    City(id: "sabahalahmad", nameAr: "صباح الأحمد", nameEn: "Sabah Al-Ahmad", lat: 28.85, lon: 48.09, timeZoneID: "Asia/Kuwait"),
    City(id: "khairan", nameAr: "الخيران", nameEn: "Al Khairan", lat: 28.65, lon: 48.37, timeZoneID: "Asia/Kuwait"),
    City(id: "abdali", nameAr: "العبدلي", nameEn: "Al Abdali", lat: 30.0, lon: 47.7, timeZoneID: "Asia/Kuwait"),
    City(id: "makkah", nameAr: "مكة المكرمة", nameEn: "Makkah", lat: 21.4225, lon: 39.8262, timeZoneID: "Asia/Riyadh"),
    City(id: "madinah", nameAr: "المدينة المنورة", nameEn: "Madinah", lat: 24.4672, lon: 39.6111, timeZoneID: "Asia/Riyadh"),
    City(id: "riyadh", nameAr: "الرياض", nameEn: "Riyadh", lat: 24.7136, lon: 46.6753, timeZoneID: "Asia/Riyadh"),
    City(id: "jeddah", nameAr: "جدة", nameEn: "Jeddah", lat: 21.4858, lon: 39.1925, timeZoneID: "Asia/Riyadh"),
    City(id: "dammam", nameAr: "الدمام", nameEn: "Dammam", lat: 26.4207, lon: 50.0888, timeZoneID: "Asia/Riyadh"),
    City(id: "dubai", nameAr: "دبي", nameEn: "Dubai", lat: 25.2048, lon: 55.2708, timeZoneID: "Asia/Dubai"),
    City(id: "abudhabi", nameAr: "أبوظبي", nameEn: "Abu Dhabi", lat: 24.4539, lon: 54.3773, timeZoneID: "Asia/Dubai"),
    City(id: "doha", nameAr: "الدوحة", nameEn: "Doha", lat: 25.2854, lon: 51.531, timeZoneID: "Asia/Qatar"),
    City(id: "manama", nameAr: "المنامة", nameEn: "Manama", lat: 26.2285, lon: 50.586, timeZoneID: "Asia/Bahrain"),
    City(id: "muscat", nameAr: "مسقط", nameEn: "Muscat", lat: 23.588, lon: 58.3829, timeZoneID: "Asia/Muscat"),
    City(id: "sanaa", nameAr: "صنعاء", nameEn: "Sanaa", lat: 15.3694, lon: 44.191, timeZoneID: "Asia/Aden"),
    City(id: "baghdad", nameAr: "بغداد", nameEn: "Baghdad", lat: 33.3152, lon: 44.3661, timeZoneID: "Asia/Baghdad"),
    City(id: "basra", nameAr: "البصرة", nameEn: "Basra", lat: 30.5085, lon: 47.7804, timeZoneID: "Asia/Baghdad"),
    City(id: "amman", nameAr: "عمّان", nameEn: "Amman", lat: 31.9454, lon: 35.9284, timeZoneID: "Asia/Amman"),
    City(id: "jerusalem", nameAr: "القدس", nameEn: "Jerusalem", lat: 31.7683, lon: 35.2137, timeZoneID: "Asia/Jerusalem"),
    City(id: "beirut", nameAr: "بيروت", nameEn: "Beirut", lat: 33.8938, lon: 35.5018, timeZoneID: "Asia/Beirut"),
    City(id: "damascus", nameAr: "دمشق", nameEn: "Damascus", lat: 33.5138, lon: 36.2765, timeZoneID: "Asia/Damascus"),
    City(id: "cairo", nameAr: "القاهرة", nameEn: "Cairo", lat: 30.0444, lon: 31.2357, timeZoneID: "Africa/Cairo"),
    City(id: "alexandria", nameAr: "الإسكندرية", nameEn: "Alexandria", lat: 31.2001, lon: 29.9187, timeZoneID: "Africa/Cairo"),
    City(id: "khartoum", nameAr: "الخرطوم", nameEn: "Khartoum", lat: 15.5007, lon: 32.5599, timeZoneID: "Africa/Khartoum"),
    City(id: "tripoli", nameAr: "طرابلس", nameEn: "Tripoli", lat: 32.8872, lon: 13.1913, timeZoneID: "Africa/Tripoli"),
    City(id: "tunis", nameAr: "تونس", nameEn: "Tunis", lat: 36.8065, lon: 10.1815, timeZoneID: "Africa/Tunis"),
    City(id: "algiers", nameAr: "الجزائر", nameEn: "Algiers", lat: 36.7538, lon: 3.0588, timeZoneID: "Africa/Algiers"),
    City(id: "casablanca", nameAr: "الدار البيضاء", nameEn: "Casablanca", lat: 33.5731, lon: -7.5898, timeZoneID: "Africa/Casablanca"),
    City(id: "istanbul", nameAr: "إسطنبول", nameEn: "Istanbul", lat: 41.0082, lon: 28.9784, timeZoneID: "Europe/Istanbul"),
    City(id: "tehran", nameAr: "طهران", nameEn: "Tehran", lat: 35.6892, lon: 51.389, timeZoneID: "Asia/Tehran"),
    City(id: "karachi", nameAr: "كراتشي", nameEn: "Karachi", lat: 24.8607, lon: 67.0011, timeZoneID: "Asia/Karachi"),
    City(id: "dhaka", nameAr: "دكا", nameEn: "Dhaka", lat: 23.8103, lon: 90.4125, timeZoneID: "Asia/Dhaka"),
    City(id: "kualalumpur", nameAr: "كوالالمبور", nameEn: "Kuala Lumpur", lat: 3.139, lon: 101.6869, timeZoneID: "Asia/Kuala_Lumpur"),
    City(id: "jakarta", nameAr: "جاكرتا", nameEn: "Jakarta", lat: -6.2088, lon: 106.8456, timeZoneID: "Asia/Jakarta"),
    City(id: "london", nameAr: "لندن", nameEn: "London", lat: 51.5072, lon: -0.1276, timeZoneID: "Europe/London"),
    City(id: "paris", nameAr: "باريس", nameEn: "Paris", lat: 48.8566, lon: 2.3522, timeZoneID: "Europe/Paris"),
    City(id: "berlin", nameAr: "برلين", nameEn: "Berlin", lat: 52.52, lon: 13.405, timeZoneID: "Europe/Berlin"),
    City(id: "newyork", nameAr: "نيويورك", nameEn: "New York", lat: 40.7128, lon: -74.006, timeZoneID: "America/New_York"),
    City(id: "toronto", nameAr: "تورونتو", nameEn: "Toronto", lat: 43.6532, lon: -79.3832, timeZoneID: "America/Toronto"),
    City(id: "losangeles", nameAr: "لوس أنجلوس", nameEn: "Los Angeles", lat: 34.0522, lon: -118.2437, timeZoneID: "America/Los_Angeles"),
    City(id: "sydney", nameAr: "سيدني", nameEn: "Sydney", lat: -33.8688, lon: 151.2093, timeZoneID: "Australia/Sydney"),
]
