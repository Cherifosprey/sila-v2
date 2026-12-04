# Guide de publication — Apple App Store

## 0. Ce qui est déjà fait dans ce dépôt

- Projet iOS complet : `mobile/ios` (Xcode, Swift Package Manager, Capacitor 8,
  iOS 15 minimum, bundle `gn.sila.app`, version 1.0.0 / build 1).
- Permissions : `NSLocationWhenInUseUsageDescription` (français), notifications
  distantes, schéma d'URL `sila`, orientations portrait sur iPhone.
- Manifeste de confidentialité : `mobile/ios/App/App/PrivacyInfo.xcprivacy`.
- `ITSAppUsesNonExemptEncryption = false`.
- Icônes et splash iOS générés depuis le logo SILA.
- Workflow `.github/workflows/ios.yml` (archive + IPA sur runner macOS).
- `mobile/ios/ExportOptions.plist` (export App Store Connect, signature manuelle).

## 1. Prérequis (action client)

1. Compte **Apple Developer Program** (99 USD/an) et validation d'identité.
2. Créer l'identifiant d'application dans https://developer.apple.com :
   `gn.sila.app`, nom **SILA**.
3. Créer l'application dans **App Store Connect** (même bundle).
4. Créer un certificat **Apple Distribution** (`.p12`) et un profil de
   provisionnement **App Store** pour `gn.sila.app`.
5. Créer une clé **App Store Connect API** (`.p8`, Key ID, Issuer ID) pour
   l'automatisation.

## 2. Secrets GitHub à ajouter

| Secret | Contenu |
| --- | --- |
| `APPLE_TEAM_ID` | identifiant d'équipe Apple (10 caractères) |
| `IOS_CERTIFICATE_P12_BASE64` | certificat de distribution encodé en base64 |
| `IOS_CERTIFICATE_PASSWORD` | mot de passe du `.p12` |
| `IOS_PROVISIONING_PROFILE_BASE64` | profil `.mobileprovision` en base64 |
| `IOS_PROVISIONING_PROFILE_NAME` | nom exact du profil |

Variables de dépôt : `SILA_TEST_URL`, `SILA_PROD_URL`.

Aucun certificat ni profil n'est versionné dans le dépôt.

## 3. Compilation de l'IPA

```
Actions → « iOS — Archive et IPA » → Run workflow
  environnement : test | production
  version_name   : 1.0.0
  version_code   : 1
```

Le runner macOS :

1. installe les dépendances de `mobile/` et exécute `cap sync ios` ;
2. importe le certificat et le profil dans un trousseau temporaire ;
3. `xcodebuild archive` puis `xcodebuild -exportArchive` ;
4. publie `SILA.ipa` et `SILA.xcarchive.zip` dans les artifacts.

**Aucun IPA n'est fourni dans ce dépôt** : la compilation et la signature iOS exigent
macOS et vos certificats, indisponibles dans cet environnement Linux. Le workflow
produit l'IPA réel dès que les secrets sont renseignés — il ne déclare un fichier que
si `xcodebuild` a réussi.

## 4. TestFlight

1. Téléverser l'IPA avec **Transporter** ou `xcrun altool` / `notarytool` (ou ajouter
   une étape `xcrun altool --upload-app` au workflow avec la clé API).
2. Attendre le traitement (10–30 min).
3. Ajouter les testeurs internes, puis externes (revue allégée).

## 5. Abonnements numériques (règle 3.1.1)

SILA Ultime doit passer par **In-App Purchase (StoreKit 2)** dans l'application iOS.

À faire avant soumission :

1. Créer le groupe d'abonnements et le produit (ex. `gn.sila.ultime.mensuel`).
2. Intégrer StoreKit 2 dans la coquille et vérifier les reçus côté serveur.
3. Synchroniser les droits dans PostgreSQL Neon.
4. Sinon, **ne pas proposer d'achat d'abonnement dans l'app iOS** (aucun lien de
   paiement externe : Apple l'interdit pour les contenus numériques).

ChapChap Pay reste utilisé sur le web.

## 6. Fiche App Store Connect

Utiliser `store/FICHE-APP-STORE.md` :

- Nom, sous-titre, texte promotionnel, description, mots-clés.
- Captures 6,9" et 6,5" obligatoires (voir `store/CAPTURES-ECRAN.md`).
- Icône 1024 × 1024 sans transparence (générée).
- Confidentialité de l'app (voir `store/DONNEES-ET-CONFIDENTIALITE.md`).
- Classification par âge.
- Conformité à l'exportation : aucune cryptographie non exemptée.
- Compte de démonstration obligatoire (voir `store/INSTRUCTIONS-TEST.md`).

## 7. Revue Apple — pièges à éviter

- **Connexion** : fournir un compte joignable ; l'OTP SMS doit fonctionner pendant la
  revue (activer temporairement le mode test Sakitoo, code `000000`).
- **Position** : justifier l'usage « Je bouge » (collecte pendant le trajet, y
  compris en arrière-plan, avec indicateur visible et arrêt immédiat) dans les
  notes de revue.
- **Abonnements** : aucun contournement du paiement intégré. StoreKit 2 est
  préparé (`AchatsPlugin.swift`) et les reçus sont vérifiés côté serveur ; créer
  les produits `gn.sila.ultime.mensuel` et `gn.sila.pro.mensuel` dans App Store
  Connect (voir `docs/MOBILE-FINALISATION.md` §4).
- **Suppression de compte** : en place dans l'application et sur
  `https://sila.gn/legal/suppression-compte`.
- **Liens externes** : les liens hors SILA s'ouvrent dans Safari, pas dans l'app.

## 8. Ce qui ne peut pas être fait ici

- Génération de l'IPA (macOS + certificats requis).
- Téléversement vers App Store Connect (compte requis).
- Soumission à la revue et publication (décision éditeur).
