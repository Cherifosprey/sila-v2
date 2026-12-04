# SILA Mobile — analyse d'architecture et état des fonctionnalités natives

Document de référence pour les versions Android et iOS. Il décrit ce qui est
réellement implémenté dans ce dépôt, ce qui dépend de comptes développeurs, et les
points de conformité à traiter avant publication.

## 1. Compatibilité Capacitor avec le Next.js existant

| Élément | Analyse | Décision |
| --- | --- | --- |
| Next.js 16 App Router | Server Components, routes API, `cookies()` | Ne peut pas être exporté en statique : les routes API, les sessions et PostgreSQL disparaîtraient |
| Export statique `output: 'export'` | Incompatible avec les ~40 routes API et les Server Components dynamiques | Écarté |
| Interface client | 72 composants clients, données via `fetch('/api/...')` | Réutilisée à 100 %, sans réécriture |
| Backend | Next.js + PostgreSQL Neon + ChapChap + Sakitoo | Conservé tel quel, commun aux trois plateformes |
| Coquille native | Capacitor 8 charge l'origine Next.js et injecte le pont natif | Retenue |

**Conséquence :** la coquille native n'embarque ni PostgreSQL, ni les routes serveur,
ni les clés. Elle charge l'application servie par le backend commun et lui ajoute la
couche native. Le pont Capacitor est injecté au démarrage du document par Android
(`addDocumentStartJavaScript` sur l'origine configurée) et par iOS (`WKUserScript`
à `documentStart`), y compris pour une URL distante : les plugins natifs sont donc
disponibles dans la page Next.js.

L'URL ciblée n'est jamais codée en dur : `SILA_MOBILE_URL` est lue au `cap sync`
(test isolé ou production). Elle doit être en HTTPS ; une adresse HTTP locale
n'est acceptée qu'avec `SILA_MOBILE_DEBUG=1`.

**Architecture de production :** ce n'est pas un live reload. La build de
production charge une origine HTTPS publique, sans serveur de développement. Les
ressources embarquées (`www/`) fournissent la coquille locale, les icônes et la
page `offline.html` utilisée en `errorPath`. Aucune logique métier ni aucun secret
n'est embarqué ; le backend Next.js et PostgreSQL restent distants et communs aux
trois plateformes. Le débogage WebView est désactivé hors `SILA_MOBILE_DEBUG=1`,
le trafic en clair est interdit et la navigation est limitée aux domaines SILA.

## 2. Fonctionnalités natives

Implémentées dans `components/native/native-runtime.tsx` (aucun effet sur le web :
`window.Capacitor` y est absent) et dans les projets natifs.

| Fonction | Mise en œuvre | État |
| --- | --- | --- |
| Géolocalisation GPS | `navigator.geolocation` existant + permissions Android/iOS + autorisation WebView | Opérationnel (avant-plan) |
| Collecte GPS autorisée | Flux « Je bouge » existant, consentement horodaté local | Opérationnel (avant-plan) |
| Collecte en arrière-plan | Service de premier plan Android (`CollecteService`) et `CLLocationManager` iOS (`SilaPlugins.swift`), pilotés par le plugin `Collecte` | Code livré ; **à valider sur appareil physique** (voir §5) |
| Notifications push | Plugin `@capacitor/push-notifications`, jeton envoyé à `POST /api/mobile/appareils`, envoi serveur FCM/APNs (`lib/server/push.ts`) | Code prêt ; dépend des identifiants FCM/APNs (migration 010 appliquée) |
| Achats intégrés | Plugin `Achats` (Google Play Billing / StoreKit 2), vérification serveur et synchronisation Neon | Code prêt ; dépend des produits et identifiants marchands (§4) |
| Suppression de compte | `Paramètres → Compte` et page publique `/legal/suppression-compte` | Opérationnel |
| Permissions | Manifest Android + `Info.plist` iOS | Configuré |
| Connexion Internet | Plugin `@capacitor/network` + bandeau hors ligne | Opérationnel |
| Mode hors connexion | Service worker existant (pages déjà visitées) + page locale `offline.html` en `server.errorPath` | Opérationnel pour les pages en cache |
| Liens externes | Interception des liens hors domaine + plugin `Browser` | Opérationnel |
| Bouton retour Android | Plugin `App` : retour historique, double appui pour quitter | Opérationnel |
| Encoches et zones sûres | `viewport-fit=cover`, `env(safe-area-inset-*)`, `StatusBar.setOverlaysWebView(false)` | Opérationnel |
| Clavier mobile | `adjustResize` + plugin `Keyboard` (`resize: native`) | Opérationnel |
| Installation et démarrage | Icônes adaptatives, splash clair/sombre, `SplashScreen` masqué après montage | Opérationnel |
| Persistance des sessions | Cookie `sila_session` (`httpOnly`, `Secure`, 30 jours) conservé par le WebView dans le stockage privé de l'application, chiffré au repos par l'OS | Opérationnel, aucun jeton en JavaScript |

Aucune donnée de session n'est écrite dans `localStorage` : le cookie reste
inaccessible au JavaScript de la page.

## 3. Identité et versions

- Nom : **SILA** — icônes et splash générés depuis `public/icon.svg` (glyphe blanc sur fond `#0B0B0F`).
- Identifiant proposé : **`gn.sila.app`** — à valider avant toute création de fiche store
  (il devient définitif après la première publication).
- Version 1.0.0, versionCode/build 1.

## 4. Abonnements numériques et règles des stores

SILA Ultime est un abonnement numérique consommé dans l'application. Les deux
plateformes imposent leur système de paiement :

| Plateforme | Règle | Conséquence pour SILA |
| --- | --- | --- |
| Apple App Store | Règle 3.1.1 : contenus et abonnements numériques via In-App Purchase (StoreKit 2) | ChapChap Pay interdit dans l'app iOS pour SILA Ultime |
| Google Play | Politique Paiements : contenus numériques via Google Play Billing | ChapChap Pay interdit dans l'app Android pour SILA Ultime |
| Web | Aucune obligation de facturation intégrée | ChapChap Pay conservé |

**Intégration préparée :**

1. Les plugins natifs `Achats` ouvrent l'écran d'achat du store (Billing 7 /
   StoreKit 2) et renvoient uniquement le jeton de transaction.
2. `POST /api/paiements/mobile/verifier` revérifie le reçu auprès de Google ou
   d'Apple, puis `synchroniserAchat` écrit `achats_mobile`, crée l'abonnement et
   met à jour `utilisateurs.offre` dans Neon.
3. `POST /api/paiements/mobile/restaurer` resynchronise les achats existants.
4. Les webhooks `/api/paiements/apple/webhook` et
   `/api/paiements/google/webhook` servent de déclencheurs et revérifient toujours
   la transaction avant d'agir.

**Il reste à créer les produits et à fournir les identifiants marchands** (voir
`docs/MOBILE-FINALISATION.md` §4). En mode test, un achat réel est refusé côté
serveur : aucune vente n'est activée sans autorisation explicite. ChapChap Pay
reste la voie de paiement du web.

## 5. Collecte GPS en arrière-plan

Code livré, non validé sur appareil physique :

- **Android** : `CollecteService` (service de premier plan, type `location`) +
  `CollectePlugin`. La notification permanente affiche « Collecte active » et
  propose « Arrêter ». Le service démarre depuis l'application au premier plan :
  seule l'autorisation « pendant l'utilisation » est nécessaire, aucune
  `ACCESS_BACKGROUND_LOCATION`. Les points sont conservés localement (max 4 000)
  et remis à la page au retour au premier plan.
- **iOS** : `CollectePlugin` (CoreLocation) avec `allowsBackgroundLocationUpdates`,
  `UIBackgroundModes: location` et `NSLocationAlwaysAndWhenInUseUsageDescription`.
  L'indicateur système reste visible ; `arreter` coupe la mise à jour.
- **Web** : `navigator.geolocation` au premier plan, inchangé.
- Le filtrage (précision > 60 m, sauts > 400 m, vitesse > 140 km/h) et le
  rattachement aux axes restent identiques pour toutes les sources.
- **Avant publication** : test sur appareils physiques (Android 12–15, iOS 17–18),
  vérification de la consommation batterie, déclaration du type de service de
  premier plan dans Play Console et justification dans la fiche App Store.
- La politique de confidentialité (`store/DONNEES-ET-CONFIDENTIALITE.md` §5) est
  déjà alignée sur cette collecte.

## 6. Ce qui reste à faire côté comptes développeurs

| Action | Responsable |
| --- | --- |
| Compte Google Play Console (25 USD) + validation d'identité | Client |
| Compte Apple Developer Program (99 USD/an) | Client |
| Création de la fiche SILA et validation de `gn.sila.app` | Client |
| Clé de téléversement Android définitive + Play App Signing | Client (le keystore ne doit jamais entrer dans git) |
| Certificat de distribution Apple + profil + clé App Store Connect | Client |
| Projet Firebase + `google-services.json` (FCM) + compte de service | Client |
| Clé APNs (.p8) dans App Store Connect | Client |
| ~~Application de la migration `010_appareils_push.sql`~~ | **Faite** sur la base de test |
| Produits d'abonnement Play Console / App Store Connect + identifiants serveur | Client |
| Validation juridique des documents de `store/` | Client |

La liste exacte des fichiers et secrets attendus figure dans
`docs/MOBILE-FINALISATION.md`.
