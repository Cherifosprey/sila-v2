import Foundation
import UIKit
import Capacitor
import CoreLocation
import StoreKit

// Plugins natifs SILA (iOS) : collecte GPS en arrière-plan et achats intégrés.
// Aucun secret, aucune clé et aucune route serveur ne sont embarqués ici.

// MARK: - Collecte GPS « Je bouge »

@objc(CollectePlugin)
public class CollectePlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {

    public let identifier = "CollectePlugin"
    public let jsName = "Collecte"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "demarrer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "etat", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recupererPoints", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "viderPoints", returnType: CAPPluginReturnPromise)
    ]

    private let gestionnaire = CLLocationManager()
    private let clePoints = "sila_collecte_points"
    private let cleActive = "sila_collecte_active"
    private let maxPoints = 4000

    override public func load() {
        gestionnaire.delegate = self
        gestionnaire.desiredAccuracy = kCLLocationAccuracyBest
        gestionnaire.distanceFilter = 10
        gestionnaire.activityType = .automotiveNavigation
        gestionnaire.pausesLocationUpdatesAutomatically = false
    }

    private func etatCourant() -> [String: Any] {
        let points = UserDefaults.standard.array(forKey: clePoints) as? [[String: Any]] ?? []
        return [
            "actif": UserDefaults.standard.bool(forKey: cleActive),
            "points": points.count
        ]
    }

    @objc func demarrer(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let statut = self.gestionnaire.authorizationStatus
            if statut == .denied || statut == .restricted {
                call.reject("PERMISSION_REFUSEE")
                return
            }
            if statut == .notDetermined {
                // « Toujours » est nécessaire pour continuer hors de l'application.
                self.gestionnaire.requestAlwaysAuthorization()
            }
            self.gestionnaire.allowsBackgroundLocationUpdates = true
            self.gestionnaire.showsBackgroundLocationIndicator = true
            self.gestionnaire.startUpdatingLocation()
            UserDefaults.standard.set(true, forKey: self.cleActive)
            call.resolve(self.etatCourant())
        }
    }

    @objc func arreter(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.gestionnaire.stopUpdatingLocation()
            self.gestionnaire.allowsBackgroundLocationUpdates = false
            UserDefaults.standard.set(false, forKey: self.cleActive)
            call.resolve(self.etatCourant())
        }
    }

    @objc func etat(_ call: CAPPluginCall) {
        call.resolve(etatCourant())
    }

    @objc func recupererPoints(_ call: CAPPluginCall) {
        let points = UserDefaults.standard.array(forKey: clePoints) as? [[String: Any]] ?? []
        UserDefaults.standard.set([], forKey: clePoints)
        call.resolve(["points": points])
    }

    @objc func viderPoints(_ call: CAPPluginCall) {
        UserDefaults.standard.set([], forKey: clePoints)
        call.resolve(etatCourant())
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard UserDefaults.standard.bool(forKey: cleActive) else { return }
        var points = UserDefaults.standard.array(forKey: clePoints) as? [[String: Any]] ?? []
        for location in locations {
            let point: [String: Any] = [
                "lat": location.coordinate.latitude,
                "lng": location.coordinate.longitude,
                "t": location.timestamp.timeIntervalSince1970 * 1000,
                "precision": location.horizontalAccuracy,
                "vitesse": location.speed >= 0 ? location.speed : NSNull()
            ]
            points.append(point)
            notifyListeners("position", data: point)
        }
        if points.count > maxPoints {
            points.removeFirst(points.count - maxPoints)
        }
        UserDefaults.standard.set(points, forKey: clePoints)
    }

    public func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // Signal momentanément indisponible : la collecte reprend automatiquement.
    }
}

// MARK: - Achats intégrés (StoreKit 2)

@objc(AchatsPlugin)
public class AchatsPlugin: CAPPlugin, CAPBridgedPlugin {

    public let identifier = "AchatsPlugin"
    public let jsName = "Achats"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "acheter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restaurer", returnType: CAPPluginReturnPromise)
    ]

    @objc func acheter(_ call: CAPPluginCall) {
        guard let produit = call.getString("produit"), !produit.isEmpty else {
            call.reject("PRODUIT_MANQUANT")
            return
        }
        Task {
            do {
                let produits = try await Product.products(for: [produit])
                guard let choisi = produits.first else {
                    call.reject("PRODUIT_INTROUVABLE")
                    return
                }
                let resultat = try await choisi.purchase()
                switch resultat {
                case .success(let verification):
                    guard case .verified(let transaction) = verification else {
                        call.reject("RECU_NON_VERIFIE")
                        return
                    }
                    await transaction.finish()
                    call.resolve([
                        "transactionId": String(transaction.id),
                        "produit": transaction.productID,
                        "plateforme": "ios",
                        "statut": "actif"
                    ])
                case .pending:
                    call.resolve(["statut": "en_attente"])
                case .userCancelled:
                    call.reject("ANNULE")
                @unknown default:
                    call.reject("ACHAT_ECHOUE")
                }
            } catch {
                call.reject("ACHAT_IMPOSSIBLE")
            }
        }
    }

    @objc func restaurer(_ call: CAPPluginCall) {
        Task {
            try? await AppStore.sync()
            var liste: [[String: String]] = []
            for await resultat in Transaction.currentEntitlements {
                if case .verified(let transaction) = resultat {
                    liste.append([
                        "transactionId": String(transaction.id),
                        "produit": transaction.productID
                    ])
                }
            }
            call.resolve(["achats": liste])
        }
    }
}

// MARK: - Contrôleur de pont (enregistrement des plugins locaux)

class SilaBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(CollectePlugin())
        bridge?.registerPluginInstance(AchatsPlugin())
    }
}
