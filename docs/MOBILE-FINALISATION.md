# SILA Mobile — état de finalisation, tests et configuration restante

Document opérationnel au 4 décembre 2026. Il distingue ce qui est **livré et
vérifié**, ce qui est **livré mais non testé sur appareil**, et ce qui **exige un
compte externe**. Aucune intégration n'est déclarée terminée sans ses identifiants
réels.

## 1. Fonctionnalités livrées

| Fonction | État | Vérification |
| --- | --- | --- |
| Suppression de compte (application + page web) | Livrée | Testée de bout en bout sur la base de test (code SMS, suppression, conservation comptable) |
| Migration `010_appareils_push.sql` | Appliquée | Table `appareils_push` présente |
| Migrations `011` (suppression) et `012` (achats mobiles) | Appliquées | Tables et colonne `paiements.utilisateur_id` nullable |
| Migration `013` (code SMS vérifié) | Appliquée | Connexion code + mot de passe réparée (code vérifié une seule fois) |
| Envoi push serveur FCM + APNs | Livré | Non testé : identifiants FCM/APNs absents |
| Collecte GPS en arrière-plan Android/iOS | Livrée | **Non testée sur appareil physique** |
| Achats Google Play Billing / StoreKit 2 | Livrés | Non testés : produits et identifiants marchands absents |
| Vérification serveur des reçus + restauration | Livrée | Non testée sans identifiants |
| Architecture Capacitor de production | Livrée | Configuration validée, build Android compilée |
| APK de test + AAB de release | Compilés | Voir §7 |

## 2. Suppression de compte

- Application : `Profil → Paramètres → Compte → Supprimer mon compte`.
- Web : `https://sila.gn/legal/suppression-compte` (page publique, sans connexion).
- API : `POST /api/auth/compte/suppression` puis `DELETE /api/auth/compte` ;
  `POST` / `PUT /api/compte/suppression` pour la page publique.
- Confirmations : code SMS envoyé au numéro du compte + saisie de « SUPPRIMER ».
- Données supprimées : profil, véhicules, abonnements, trajets, consentements,
  jetons push, achats mobiles, connexions, codes SMS, entreprise et demandes de
  flotte.
- Données conservées : reçus de paiement sans identité (`utilisateur_id = NULL`),
  mesures de trafic agrégées, trace interne non réversible dans
  `suppressions_compte`.
- Les comptes administrateurs ne peuvent pas être supprimés depuis l'application.

## 3. Collecte GPS en arrière-plan

- Android : `mobile/android/app/src/main/java/gn/sila/app/CollecteService.java`
  (service de premier plan `location`, notification permanente avec action
  « Arrêter ») et `CollectePlugin.java`.
- iOS : `mobile/ios/App/App/SilaPlugins.swift` (`CLLocationManager`,
  `allowsBackgroundLocationUpdates`, mode `location`).
- Web : flux `navigator.geolocation` inchangé.
- Consentement : la collecte ne démarre que sur activation explicite de
  « Je bouge » ; l'arrêt de « Je bouge » appelle `arreter` et coupe le service.
- À faire avant de déclarer la fonction opérationnelle : tests sur appareils
  physiques Android 12–15 et iOS 17–18 (précision, batterie, verrouillage,
  passage en arrière-plan, arrêt effectif), puis déclaration du service de
  premier plan dans Play Console.

## 4. Paiements mobiles — paramètres manquants

Produits à créer :

| Plateforme | Identifiant produit | Offre |
| --- | --- | --- |
| Google Play | `sila_ultime_mensuel` | Sila Ultime |
| Google Play | `sila_pro_mensuel` | Sila Pro |
| App Store | `gn.sila.ultime.mensuel` | Sila Ultime |
| App Store | `gn.sila.pro.mensuel` | Sila Pro |

Secrets / fichiers serveur (à saisir dans les secrets de l'application, jamais
dans le dépôt) :

| Variable | Origine |
| --- | --- |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Compte de service Google Cloud avec accès à l'API Android Publisher, téléchargé en JSON |
| `GOOGLE_PLAY_PACKAGE` | `gn.sila.app` (valeur par défaut) |
| `GOOGLE_PUBSUB_SECRET` | Chaîne aléatoire ajoutée à l'URL de notification Pub/Sub |
| `APPLE_IAP_PRIVATE_KEY` | Clé `.p8` « In-App Purchase » d'App Store Connect |
| `APPLE_IAP_KEY_ID` | Identifiant de la clé `.p8` |
| `APPLE_IAP_ISSUER_ID` | Issuer ID de l'API App Store Connect |
| `APPLE_BUNDLE_ID` | `gn.sila.app` (valeur par défaut) |
| `ACHATS_MOBILE_MODE` | Laisser `test` ; passer à `production` seulement après autorisation |

Fonctionnement : l'application ouvre l'achat du store, le serveur revérifie le
jeton auprès de Google/Apple, puis écrit `achats_mobile`, `abonnements` et
`utilisateurs.offre`. En mode test, tout achat réel est refusé côté serveur.

## 5. Notifications push — paramètres manquants

| Élément | Origine |
| --- | --- |
| `mobile/android/app/google-services.json` | Console Firebase, application Android `gn.sila.app` |
| `GoogleService-Info.plist` (iOS) | Console Firebase, application iOS `gn.sila.app` |
| `FCM_SERVICE_ACCOUNT_JSON` | Compte de service Firebase (Cloud Messaging API v1) |
| `APNS_KEY_P8` | Clé APNs `.p8` créée dans le compte Apple Developer |
| `APNS_KEY_ID` | Identifiant de la clé APNs |
| `APNS_TEAM_ID` | Team ID Apple Developer |
| `APNS_TOPIC` | `gn.sila.app` |
| `APNS_ENV` | `sandbox` pour les tests, sinon `production` |

Le jeton d'appareil est enregistré par `POST /api/mobile/appareils` pour le
compte connecté. Les jetons invalides (404/410) sont supprimés automatiquement.
Les notifications de flotte existantes déclenchent un push après le commit.

## 6. Sécurité

- SMS : mode test Sakitoo (aucun SMS payant). Codes de test : `000000`.
- Paiement : ChapChap Pay bloqué hors mode test ; achats réels bloqués tant que
  `ACHATS_MOBILE_MODE` n'est pas `production`.
- Aucune clé privée dans les paquets compilés ni dans le dépôt.
- Sessions : cookie `sila_session` `httpOnly`, `Secure`, signé HMAC, lié au mode
  d'intégration ; aucun jeton dans `localStorage`.
- Aucun code de contournement : les codes SMS sont vérifiés auprès de Sakitoo,
  les reçus auprès des stores.
- WebView : débogage désactivé en production, trafic en clair interdit,
  navigation limitée aux domaines SILA.

## 7. Compilation et livraison

```bash
# Depuis la racine
docker exec sila-android sh -lc 'cd /app/mobile/android && ./gradlew assembleDebug bundleRelease --console=plain'
cp mobile/android/app/build/outputs/apk/debug/app-debug.apk mobile/dist/SILA-test.apk
cp mobile/android/app/build/outputs/bundle/release/app-release.aab mobile/dist/SILA-release.aab
```

Fichiers produits :

- `mobile/dist/SILA-test.apk` — APK de test, signé avec la clé de développement.
- `mobile/dist/SILA-release.aab` — AAB release **non signé** en l'absence de
  `keystore.properties` ; **ne pas téléverser sur Play** tel quel. Le workflow
  `android.yml` le signe avec les secrets `ANDROID_KEYSTORE_*`.
- `mobile/dist/SILA-Mobile.zip` — coquille Capacitor complète, sans keystore ni
  dépendances.

Le workflow `.github/workflows/android.yml` produit ces trois fichiers en
artifacts et dans une release **brouillon** lors d'un tag `v*`. Le workflow
`ios.yml` reste prêt pour produire `SILA.ipa` dès que les certificats Apple sont
disponibles.

> **URL embarquée dans l'APK livré** : `https://sila-v2-089e7540.base44.app`
> (valeur par défaut de `mobile/capacitor.config.ts`, surchargée par
> `SILA_MOBILE_URL`). `sila.gn` n'est pas encore servi : dès que le domaine est
> déployé, renseignez la variable de dépôt `SILA_TEST_URL` (ou `SILA_PROD_URL`)
> avec la nouvelle adresse puis lancez le workflow `android.yml` : `npx cap sync`
> réécrit `server.url` avant la compilation.

## 8. Étapes de configuration externes

### Firebase (FCM)

1. Créer un projet Firebase, ajouter l'application Android `gn.sila.app`.
2. Télécharger `google-services.json` dans `mobile/android/app/`.
3. Ajouter l'application iOS `gn.sila.app`, télécharger `GoogleService-Info.plist`
   et l'ajouter à la cible Xcode.
4. Générer un compte de service (Paramètres du projet → Comptes de service) et
   saisir `FCM_SERVICE_ACCOUNT_JSON`.
5. Créer la clé APNs dans Apple Developer, l'importer dans Firebase, et saisir
   les variables `APNS_*`.

### Google Play Console

1. Créer les deux abonnements `sila_ultime_mensuel` et `sila_pro_mensuel`.
2. Créer un compte de service dans Google Cloud, l'autoriser dans Play Console
   (Utilisateurs et autorisations), télécharger le JSON.
3. Activer les notifications temps réel (Pub/Sub) et configurer l'URL
   `https://sila.gn/api/paiements/google/webhook?jeton=<GOOGLE_PUBSUB_SECRET>`.
4. Déclarer le service de premier plan `location`.
5. Renseigner l'URL de suppression de compte :
   `https://sila.gn/legal/suppression-compte`.

### Apple Developer / App Store Connect

1. Créer les abonnements `gn.sila.ultime.mensuel` et `gn.sila.pro.mensuel`.
2. Créer une clé « In-App Purchase » `.p8` et relever Key ID et Issuer ID.
3. Renseigner l'URL de notification App Store Server Notifications V2 :
   `https://sila.gn/api/paiements/apple/webhook`.
4. Fournir le certificat de distribution, le profil et la clé App Store Connect
   pour produire `SILA.ipa`.

## 9. Limites connues

- Aucune fonctionnalité native (GPS arrière-plan, achats, push) n'a été testée
  sur appareil physique ni dans un sandbox de store.
- L'AAB livré est signé avec une clé de développement : il ne peut pas être
  publié tel quel.
- L'IPA ne peut pas être produite sans macOS et certificats Apple.
- Un achat réel est refusé tant que `ACHATS_MOBILE_MODE` reste `test`.
