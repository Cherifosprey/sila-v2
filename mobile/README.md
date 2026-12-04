# SILA Mobile — coquille native Capacitor (Android + iOS)

Ce dossier contient **uniquement la coquille native**. L'interface, les animations,
la navigation, la cartographie, le moteur de prévision, les comptes, les abonnements,
l'administration, les API et PostgreSQL restent dans l'application Next.js à la racine
du dépôt : **un seul backend commun aux trois plateformes** (web, Android, iOS).

```
mobile/
├── capacitor.config.ts     # URL de l'environnement ciblé, permissions, plugins
├── www/                    # page locale de secours (hors ligne) + coquille vide
├── assets/                 # sources 1024 px des icônes et du splash
├── android/                # projet Android complet (Gradle, SDK 36)
├── ios/                    # projet iOS complet (Xcode, SPM)
├── dist/                   # livrables réellement compilés (APK, AAB)
└── package.json            # dépendances de la coquille, séparées du web
```

## Pourquoi une coquille et pas un export statique

SILA est un Next.js avec Server Components, routes API et PostgreSQL. Un export
statique (`output: 'export'`) supprimerait les routes serveur, les cookies de session
et l'accès base : l'application ne fonctionnerait plus. La coquille native charge donc
l'origine Next.js déployée et y injecte le pont Capacitor, qui expose les plugins natifs
à la page. Aucun secret, aucune route serveur et aucune clé ne sont embarqués dans les
paquets. Détail complet : `docs/MOBILE-ARCHITECTURE.md`.

## Commandes

```bash
cd mobile
npm install                 # dépendances de la coquille (indépendantes du web)
SILA_MOBILE_URL=https://sila.gn npm run sync      # copie la config + branche les plugins
npm run open:android        # ouvre Android Studio
npm run open:ios            # ouvre Xcode (macOS)
npm run assets              # régénère icônes et splash depuis assets/
```

L'URL est lue à la synchronisation : `SILA_MOBILE_URL` (aucune adresse codée en dur).
Pour un environnement de test isolé, utilisez l'URL de l'environnement de test.

## Versions

| Élément | Valeur |
| --- | --- |
| Nom affiché | SILA |
| Identifiant (à valider avant publication) | `gn.sila.app` |
| Version | 1.0.0 |
| versionCode / build | 1 |
| Android minSdk / targetSdk | 24 / 36 |
| iOS minimum | 15.0 |

`SILA_VERSION_CODE` et `SILA_VERSION_NAME` surchargent les versions au build
(utilisé par les workflows GitHub Actions).

## Signature

- **Android** : `mobile/android/keystore.properties` (ignoré par git) ou secrets
  GitHub Actions `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Sans keystore, l'AAB est non signé.
  Un keystore **de développement** (`sila-upload-dev.jks`) a servi à valider la chaîne
  de signature ; il ne doit **jamais** être utilisé pour Google Play.
- **iOS** : certificat de distribution + profil de provisionnement fournis aux
  workflows par secrets. Aucun certificat n'est versionné.

## Livrables déjà compilés

| Fichier | Nature | Statut |
| --- | --- | --- |
| `dist/SILA-test.apk` | APK debug installable | compilé et signé (clé debug) |
| `dist/SILA-release.aab` | AAB release | compilé et signé (clé de **développement**, à reconstruire avec la vraie clé de téléversement) |

L'IPA iOS ne peut pas être produit sous Linux : voir
`store/GUIDE-APPLE-APP-STORE.md` et le workflow `.github/workflows/ios.yml`
(compilation réelle sur runner macOS avec certificats).
