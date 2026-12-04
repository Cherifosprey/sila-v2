# Guide de publication — Google Play

## 0. Ce qui est déjà fait dans ce dépôt

- Projet Android complet : `mobile/android` (Capacitor 8, `compileSdk`/`targetSdk` 36,
  `minSdk` 24, AGP 8.13, Gradle 8.14.3).
- Identifiant `gn.sila.app`, version 1.0.0 (versionCode 1).
- Permissions déclarées : Internet, état du réseau, position avant-plan, notifications.
- Signature configurée par `keystore.properties` ou secrets GitHub Actions.
- APK de test compilé : `mobile/dist/SILA-test.apk`.
- AAB de validation compilé : `mobile/dist/SILA-release.aab` (signé avec une clé de
  **développement** — à reconstruire avec votre clé de téléversement).
- Workflow `.github/workflows/android.yml` (build + artifacts + release privée).

## 1. Compte développeur (action client)

1. Créer un compte sur https://play.google.com/console (25 USD, une fois).
2. Vérifier l'identité (pièce d'identité, adresse).
3. Créer l'application : nom **SILA**, langue par défaut **Français**, type
   **Application**, **Gratuite**.

## 2. Clé de téléversement (action client, à faire une seule fois)

À exécuter sur un poste sûr, **jamais dans le dépôt** :

```bash
keytool -genkeypair -v \
  -keystore sila-upload.jks -alias sila \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=SILA, O=SILA SARLU, L=Conakry, C=GN"
```

Conserver `sila-upload.jks` et ses mots de passe dans un coffre-fort (1Password,
Bitwarden…). En cas de perte, la clé de téléversement peut être réinitialisée depuis
la Play Console ; la clé d'application, elle, reste chez Google (Play App Signing).

Ajouter les secrets GitHub (Settings → Secrets and variables → Actions) :

| Secret | Contenu |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 sila-upload.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | mot de passe du keystore |
| `ANDROID_KEY_ALIAS` | `sila` |
| `ANDROID_KEY_PASSWORD` | mot de passe de la clé |

Variables de dépôt : `SILA_TEST_URL` et `SILA_PROD_URL` (URL de l'environnement
Next.js correspondant). Les environnements GitHub `test` et `production` peuvent
exiger une approbation manuelle avant la production.

## 3. Activer Play App Signing

Play Console → votre application → **Intégrité de l'application** → **Signature de
l'application** → choisir **Utiliser Play App Signing**. Google conserve la clé
d'application ; votre `sila-upload.jks` ne sert qu'à signer les envois.

## 4. Générer les fichiers

Automatique :

```
Actions → « Android — APK de test et AAB de publication » → Run workflow
  environnement : test | production
  version_name   : 1.0.0
  version_code   : 1
```

Les fichiers sont dans **Artifacts** (`SILA-test.apk`, `SILA-release.aab`) et, pour un
tag `v1.0.0`, dans une **release GitHub privée en brouillon**.

Manuel (local, JDK 21 + SDK 36) :

```bash
cd mobile && SILA_MOBILE_URL=https://sila.gn npm ci && npx cap sync android
cd android && ./gradlew assembleDebug bundleRelease
```

## 5. Abonnements et politique de paiement

SILA Ultime et Sila Pro sont des abonnements numériques : dans l'application
Android, ils passent par **Google Play Billing**. ChapChap Pay reste autorisé sur
le web.

Le code est prêt : `AchatsPlugin.java` ouvre l'écran d'achat Google Play, puis
`POST /api/paiements/mobile/verifier` revérifie le jeton d'achat auprès de
l'Android Publisher API avant d'activer l'abonnement dans Neon. La restauration
(`POST /api/paiements/mobile/restaurer`) et les notifications Pub/Sub
(`/api/paiements/google/webhook`) sont également en place.

Il reste à créer les produits dans Play Console et à fournir les identifiants
serveur (voir `docs/MOBILE-FINALISATION.md` §4) :

- produits d'abonnement `sila_ultime_mensuel` et `sila_pro_mensuel` ;
- compte de service Google Play + `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` ;
- secret Pub/Sub `GOOGLE_PUBSUB_SECRET` et URL de notification.

Tant que ces éléments manquent, l'achat intégré renvoie « Google Play non
configuré » et rien n'est activé.

## 6. Fiche Play Console

Remplir avec `store/FICHE-GOOGLE-PLAY.md`, `store/DONNEES-ET-CONFIDENTIALITE.md` et
`store/INSTRUCTIONS-TEST.md` :

- Description courte et longue, icône 512, image de présentation 1024 × 500.
- Captures : minimum 2 téléphones (voir `store/CAPTURES-ECRAN.md`).
- Classification du contenu (questionnaire IARC).
- Sécurité des données.
- Politique de confidentialité : `https://sila.gn/legal/confidentialite`.
- Suppression de compte : URL publique `https://sila.gn/legal/suppression-compte`
  (page en place, voir `store/DONNEES-ET-CONFIDENTIALITE.md` §4).
- Autorisation de localisation : justifier « position pendant l'utilisation » et
  le type de service de premier plan `location` (déclaration Android 14).
- Test interne : ajouter les testeurs, publier en **Test interne**, valider, puis
  passer en production par paliers (10 % → 50 % → 100 %).

## 7. Mise à jour des versions suivantes

1. Incrémenter `versionCode` (obligatoire) et `versionName`.
2. Lancer le workflow Android (ou pousser un tag `v1.0.1`).
3. Récupérer l'AAB dans les artifacts, le téléverser dans Play Console.

## 8. Ce qui ne peut pas être fait ici

- Création du compte Play, validation d'identité, acceptation des accords.
- Téléversement de l'AAB (accès au compte requis).
- Validation de la fiche et passage en production (décision éditeur).
