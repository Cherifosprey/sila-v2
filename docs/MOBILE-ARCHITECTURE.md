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
(test isolé ou production).

## 2. Fonctionnalités natives

Implémentées dans `components/native/native-runtime.tsx` (aucun effet sur le web :
`window.Capacitor` y est absent) et dans les projets natifs.

| Fonction | Mise en œuvre | État |
| --- | --- | --- |
| Géolocalisation GPS | `navigator.geolocation` existant + permissions Android/iOS + autorisation WebView | Opérationnel (avant-plan) |
| Collecte GPS autorisée | Flux « Je bouge » existant, consentement horodaté local | Opérationnel (avant-plan) |
| Collecte en arrière-plan | **Non implémentée** : nécessite un service de premier plan Android, le mode `location` iOS et une justification de politique | Non livré (voir §5) |
| Notifications push | Plugin `@capacitor/push-notifications`, jeton envoyé à `POST /api/mobile/appareils` | Code prêt ; dépend de FCM/APNs et de la migration 010 |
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

**Plan d'intégration (non réalisé, dépend des comptes marchands) :**

1. Créer les produits d'abonnement dans App Store Connect et Play Console.
2. Ajouter StoreKit 2 et Google Play Billing dans la coquille (plugins dédiés).
3. Créer les routes serveur de vérification de reçu et de synchronisation des droits
   dans PostgreSQL Neon (`utilisateurs.offre`, table d'abonnements existante).
4. N'activer la vente intégrée qu'après validation des reçus côté serveur.

**Tant que ce plan n'est pas terminé, l'achat d'abonnement doit rester masqué dans les
applications mobiles** : proposer ChapChap Pay dans l'app exposait à un rejet
(Apple 3.1.1, Google Play Paiements). Voir `store/GUIDE-GOOGLE-PLAY.md` §5.

## 5. Collecte GPS en arrière-plan

Non livrée, volontairement :

- Android exige un service de premier plan (`FOREGROUND_SERVICE_LOCATION`) et une
  déclaration dans la Play Console, avec justification vidéo.
- iOS exige le mode `location`, une justification écrite et une revue renforcée.
- La politique de confidentialité actuelle précise que la collecte s'arrête quand
  l'application est fermée ; la modifier avant toute collecte en arrière-plan.

## 6. Ce qui reste à faire côté comptes développeurs

| Action | Responsable |
| --- | --- |
| Compte Google Play Console (25 USD) + validation d'identité | Client |
| Compte Apple Developer Program (99 USD/an) | Client |
| Création de la fiche SILA et validation de `gn.sila.app` | Client |
| Clé de téléversement Android définitive + Play App Signing | Client (le keystore ne doit jamais entrer dans git) |
| Certificat de distribution Apple + profil + clé App Store Connect | Client |
| Projet Firebase + `google-services.json` (FCM) | Client |
| Clé APNs (.p8) dans App Store Connect | Client |
| Application de la migration `010_appareils_push.sql` | Client (base Neon) |
| Validation juridique des documents de `store/` | Client |
