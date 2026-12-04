# Données, confidentialité et sécurité — déclarations stores

Ce document sert à remplir la **Sécurité des données** (Google Play) et la
**Confidentialité de l'app** (App Store Connect). Il décrit le comportement réel du
code au moment de la préparation de la version 1.0.0.

## 1. Données traitées

| Donnée | Collectée | Transmise au serveur | Finalité | Liée au compte |
| --- | --- | --- | --- | --- |
| Numéro de téléphone | oui | oui (comptes, PostgreSQL Neon) | création de compte, connexion par SMS | oui |
| Nom, pays, ville, commune | oui | oui | profil, personnalisation | oui |
| Véhicules (marque, modèle, année, immatriculation) | oui | oui | gestion du garage | oui |
| Position précise | oui, après autorisation | **non** (reste sur l'appareil) | carte, distances, « Je bouge » | non |
| Trajets et mesures « Je bouge » | oui | **non** (stockage local) | estimation de trafic locale | non |
| Demandes de transport (Flotte) | oui | oui | mise en relation transporteur | oui |
| Messages avec un transporteur | oui | oui | suivi de la demande | oui |
| Jeton de notification push | oui (si autorisé) | oui, table `appareils_push` | envoi des notifications | oui |
| Données de paiement | non | non (ChapChap Pay, page hébergée) | abonnement sur le web | non |
| Mesure d'audience | Vercel Analytics, production web uniquement | oui, agrégée | statistiques d'usage | non |

Aucune donnée n'est vendue. Aucun suivi publicitaire. Aucun identifiant publicitaire.

## 2. Google Play — Sécurité des données

Réponses à saisir :

- **Collecte** : oui.
- **Chiffrement en transit** : oui (HTTPS uniquement, `usesCleartextTraffic=false`).
- **Suppression possible** : oui (voir §4).
- **Types de données** :
  - Informations personnelles → Nom, Numéro de téléphone.
  - Localisation → Position approximative et précise (collectée **sur l'appareil** ;
    Play considère la collecte dès lors que l'app y accède : déclarer « collectée »,
    « partagée : non », finalité « Fonctionnalité de l'app »).
  - Activité dans l'app → autres actions (demandes de transport, signalements).
  - Informations financières → **aucune** (les paiements se font hors application mobile).
  - Identifiants → identifiant d'appareil pour les notifications (jeton push).
- **Partage avec des tiers** : non.
- **Publicités** : non.

## 3. App Store — Confidentialité de l'app

- **Données liées à vous** : coordonnées (téléphone, nom), identifiants (compte),
  contenu utilisateur (demandes de transport), localisation précise (fonctionnalité).
- **Données non liées** : aucune.
- **Suivi** : non.
- **Manifeste de confidentialité** : `mobile/ios/App/App/PrivacyInfo.xcprivacy`
  (UserDefaults, horodatage de fichiers, espace disque — API à raison obligatoire).
- **Autorisations** : `NSLocationWhenInUseUsageDescription` et
  `NSLocationAlwaysAndWhenInUseUsageDescription` (collecte « Je bouge » en
  arrière-plan), `UIBackgroundModes: location`. Aucune autorisation caméra,
  photos, contacts, micro ou suivi.

## 4. Suppression de compte et de données

**Implémenté :**

- Dans l'application : `Paramètres → Compte → Supprimer mon compte`. Deux
  confirmations : code SMS envoyé au numéro du compte, puis saisie de « SUPPRIMER ».
  La session est effacée immédiatement.
- Sur le web, sans installer l'application :
  `https://sila.gn/legal/suppression-compte` (page publique exigée par Google Play).
- API : `POST /api/auth/compte/suppression` (envoi du code), `DELETE /api/auth/compte`
  (suppression depuis l'app), `POST`/`PUT /api/compte/suppression` (page publique).

**Données supprimées :** profil, véhicules, abonnements, trajets synchronisés,
consentements, jetons push, achats mobiles, journal de connexion, codes SMS,
entreprise de flotte, demandes de transport et notifications.

**Données conservées (limitées) :** reçus de paiement détachés de toute identité
(`utilisateur_id = NULL`) pour l'obligation comptable ; mesures de trafic agrégées,
sans lien avec une personne ; trace interne de la suppression dans
`suppressions_compte` (empreinte HMAC du téléphone + résumé agrégé, jamais le
numéro en clair).

**Comptes administrateurs :** la suppression est refusée depuis l'application
(opération d'exploitation réservée).

## 5. Position et consommation d'énergie

- Web : lecture GPS au premier plan uniquement (`navigator.geolocation`).
- Application native : « Je bouge » démarre un service de localisation de premier
  plan (Android) ou une session `CLLocationManager` en arrière-plan (iOS),
  uniquement après consentement explicite et autorisation système.
- Une notification permanente (Android) et l'indicateur de localisation (iOS)
  rendent la collecte visible ; elle s'arrête dès la désactivation de « Je bouge ».
- Android : autorisation « pendant l'utilisation » seulement — le service est
  démarré depuis l'application au premier plan, aucune autorisation permanente
  (`ACCESS_BACKGROUND_LOCATION`) n'est demandée.
- iOS : mode `location` déclaré et justifié dans la fiche App Store.
- Filtrage des points sur l'appareil (précision > 60 m, sauts > 400 m, vitesse > 140 km/h).
- État : code livré, **non validé sur appareil physique** (voir `docs/MOBILE-FINALISATION.md`).

## 6. Sécurité

- Aucune clé privée, aucun secret, aucune clé d'API dans les paquets mobiles.
- Session : cookie `sila_session` `httpOnly` + `Secure`, 30 jours, stocké dans le
  magasin privé du WebView (chiffré au repos par l'OS).
- Navigation limitée aux domaines SILA (`allowNavigation`), liens externes ouverts
  dans le navigateur du système.
- `allowBackup=false` sur Android : les cookies ne peuvent pas être extraits par sauvegarde ADB.
- Aucun trafic en clair (`usesCleartextTraffic=false`, ATS par défaut sur iOS).
