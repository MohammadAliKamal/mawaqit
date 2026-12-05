import CoreLocation
import Foundation
import WebKit

/// Native compass heading for the Qibla page. The web view cannot ask for the
/// motion permission from a local file, so the app reads the heading itself
/// and hands each value to the page.
final class Heading: NSObject, CLLocationManagerDelegate {
    static let shared = Heading()
    private let manager = CLLocationManager()

    override init() {
        super.init()
        manager.delegate = self
        manager.headingFilter = 1
    }

    func start() {
        if CLLocationManager.authorizationStatus() == .notDetermined {
            manager.requestWhenInUseAuthorization()
        }
        guard CLLocationManager.headingAvailable() else { return }
        manager.startUpdatingHeading()
    }

    func stop() {
        manager.stopUpdatingHeading()
    }

    func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool {
        return false
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        let h = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
        let js = "window.__mqHeading && window.__mqHeading(\(h));"
        Notify.webView?.evaluateJavaScript(js, completionHandler: nil)
    }
}
