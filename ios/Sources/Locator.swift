import CoreLocation
import Foundation

/// Native one-shot location for the web app. Asking CoreLocation directly
/// keeps the permission prompt on the app name ("Mawaqit") instead of the
/// web view's file:// path, and uses NSLocationWhenInUseUsageDescription.
final class Locator: NSObject, CLLocationManagerDelegate {
    static let shared = Locator()
    private let manager = CLLocationManager()
    private var pending = false

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    func locate() {
        let status = manager.authorizationStatus
        if status == .notDetermined {
            pending = true
            manager.requestWhenInUseAuthorization()
            return
        }
        guard status == .authorizedWhenInUse || status == .authorizedAlways else {
            reply(lat: 0, lon: 0, err: "denied")
            return
        }
        pending = true
        manager.requestLocation()
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard pending else { return }
        let status = manager.authorizationStatus
        if status == .authorizedWhenInUse || status == .authorizedAlways {
            manager.requestLocation()
        } else if status != .notDetermined {
            pending = false
            reply(lat: 0, lon: 0, err: "denied")
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard pending, let loc = locations.last else { return }
        pending = false
        reply(lat: loc.coordinate.latitude, lon: loc.coordinate.longitude, err: nil)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard pending else { return }
        pending = false
        reply(lat: 0, lon: 0, err: "failed")
    }

    private func reply(lat: Double, lon: Double, err: String?) {
        let js: String
        if let err = err {
            js = "window.__mqLocate && window.__mqLocate(0, 0, \"\(err)\");"
        } else {
            js = String(format: "window.__mqLocate && window.__mqLocate(%.6f, %.6f, null);", lat, lon)
        }
        DispatchQueue.main.async {
            Notify.webView?.evaluateJavaScript(js, completionHandler: nil)
        }
    }
}
