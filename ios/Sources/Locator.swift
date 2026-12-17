import CoreLocation
import UIKit
import WebKit

/// Foreground-only GPS. The page owns the subscription and stops it in manual modes.
final class Locator: NSObject, CLLocationManagerDelegate {
    static let shared = Locator()
    private let manager = CLLocationManager()
    private var subscription: String?
    private var updating = false
    private var timeout: DispatchWorkItem?
    private var startedAt: Date?
    private var lastAcceptedAt = Date.distantPast

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
        manager.distanceFilter = 500
        NotificationCenter.default.addObserver(self, selector: #selector(becameActive(_:)),
                                               name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(becameActive(_:)),
                                               name: UIScene.didActivateNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(enteredBackground(_:)),
                                               name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    func start(_ id: String, lastFixMs: Double) {
        pause()
        subscription = id
        if lastFixMs.isFinite && lastFixMs > 0 {
            lastAcceptedAt = max(lastAcceptedAt, Date(timeIntervalSince1970: lastFixMs / 1000))
        }
        resume()
    }

    func stop(_ id: String) {
        guard subscription == id else { return }
        subscription = nil
        pause()
    }

    @objc private func becameActive(_ notification: Notification) { resume() }
    @objc private func enteredBackground(_ notification: Notification) { pause() }

    private func resume() {
        guard let id = subscription, !updating, UIApplication.shared.applicationState != .background else { return }
        switch manager.authorizationStatus {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .authorizedWhenInUse, .authorizedAlways:
            updating = true
            startedAt = Date()
            // Keep receiving readings until the first fresh fix even when the device is stationary.
            manager.distanceFilter = kCLDistanceFilterNone
            Notify.webView?.callAsyncJavaScript("if (window.__mqGPSAwait) window.__mqGPSAwait(id);",
                                               arguments: ["id": id], in: nil, in: .page, completionHandler: nil)
            let firstFixDeadline = DispatchWorkItem { [weak self] in
                self?.reply(error: "failed")
            }
            timeout = firstFixDeadline
            DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: firstFixDeadline)
            manager.startUpdatingLocation()
        default:
            reply(error: "denied")
        }
    }

    private func pause() {
        timeout?.cancel()
        timeout = nil
        updating = false
        startedAt = nil
        manager.stopUpdatingLocation()
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard subscription != nil else { return }
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            resume()
        case .notDetermined:
            break
        default:
            pause()
            reply(error: "denied")
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        let now = Date()
        guard updating, let start = startedAt, let loc = locations.last(where: {
            CLLocationCoordinate2DIsValid($0.coordinate) && $0.horizontalAccuracy >= 0 &&
            (-5.0..<30.0).contains(now.timeIntervalSince($0.timestamp)) &&
            $0.timestamp >= start.addingTimeInterval(-5) && $0.timestamp > lastAcceptedAt
        }) else { return }
        lastAcceptedAt = loc.timestamp
        manager.distanceFilter = 500
        timeout?.cancel()
        timeout = nil
        reply(location: loc)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard subscription != nil, let code = (error as? CLError)?.code else { return }
        // .locationUnknown is transient; keep waiting for a fix and use the deadline for the UI.
        if code == .denied {
            pause()
            reply(error: "denied")
        }
    }

    private func reply(location: CLLocation? = nil, error: String? = nil) {
        guard let id = subscription else { return }
        let args: [String: Any] = ["id": id, "lat": location?.coordinate.latitude ?? 0,
                                   "lon": location?.coordinate.longitude ?? 0,
                                   "ts": (location?.timestamp.timeIntervalSince1970 ?? 0) * 1000,
                                   "error": error.map { $0 as Any } ?? NSNull()]
        Notify.webView?.callAsyncJavaScript("if (window.__mqGPS) window.__mqGPS(id, lat, lon, ts, error);",
                                           arguments: args, in: nil, in: .page, completionHandler: nil)
    }
}
