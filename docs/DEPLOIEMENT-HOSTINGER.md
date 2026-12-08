# Mettre SILA V2 en ligne sur Hostinger (hébergement classique)

Cible : **hébergement web/cloud Hostinger** (formule Business ou Cloud, qui
autorisent Node.js) + **PostgreSQL sur Neon**. Pas de VPS, pas de Docker.

L'application est compatible : Node.js ≥ 20, aucune WebSocket entrante, aucun
worker permanent, aucune écriture disque au runtime.

---

## 1. Neon (base de données)

1. neon.tech → **New Project**, région **Europe (Frankfurt)**.
2. Copier la chaîne de connexion, en gardant `?sslmode=require` :
   ```
   postgresql://<user>:<password>@ep-xxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
3. Créer les tables, dans l'ordre, depuis l'**éditeur SQL de Neon** (ou en
   laissant l'assistant Base44 lancer `pnpm db:migrate` avec la chaîne en secret) :

   | Fichier | Contenu |
   | --- | --- |
   | `001_schema_initial.sql` | comptes, véhicules, abonnements, connexions, codes SMS, événements, SILA INFOS |
   | `002_collecte_gps.sql` | trajets, points GPS, mesures par axe, consentements |
   | `003_flotte_pro.sql` | flottes, transport, catalogue véhicules |
   | `004_catalogue_seed.sql` | catalogue (marques, modèles, catégories) |
   | `005_flotte_choix_entreprise.sql` | choix d'entreprise côté flotte |
   | `006_portail.sql` | portail Total / Agent (comptes, stations, journal) |
   | `007_comptes_et_acces.sql` | colonnes d'état du compte + **comptes de test** |
   | `008_paiements_chapchap.sql` | paiements ChapChap Pay |
   | `009_integrations_api.sql` | état et journal des intégrations |
   | `010_appareils_push.sql` | jetons push FCM / APNs |
   | `011_suppression_compte.sql` | suppression de compte |
   | `012_achats_mobile.sql` | achats Google Play / App Store |
   | `013_code_verifie.sql` | mémorisation de la vérification du code SMS |
   | `014_etablissements_et_verification.sql` | annuaire d’établissements réels, dossier et vérification des entreprises Flotte Pro |
   | `015_etablissements_seed.sql` | 231 établissements réels de Conakry (source OpenStreetMap, ODbL, extrait du 04/12/2026) |

   `007` ne sème les comptes que si la table `utilisateurs` est vide : sur une
   base déjà en service, il ne modifie aucune donnée.

---

## 2. Hostinger (site Node.js)

1. hPanel → **Sites → Ajouter un site → Node.js** (ou *Web app*).
2. **Connecter GitHub** → dépôt `Cherifosprey/sila-v2`, branche `main`.
3. Vérifier les commandes :

   | Étape | Commande |
   | --- | --- |
   | Install | `NODE_ENV=development npx pnpm@12.3.4 install --frozen-lockfile` |
   | Build | `npx pnpm@12.3.4 build` |
   | Start | `npx pnpm@12.3.4 start` |

   Garder Node **20** (20.9 minimum requis par Next.js) et le gestionnaire
   **pnpm**, à la racine du dépôt (`.`). La version pnpm
   est fixée dans `package.json`. `NODE_ENV=development` s'applique uniquement
   à la commande d'installation pour inclure TypeScript et les déclarations
   de types, même si l'hébergeur définit normalement `NODE_ENV=production` ;
   ne pas changer la valeur de production du serveur. `--frozen-lockfile`
   conserve les versions validées. Ne pas utiliser `--prod=false`, rejeté par
   pnpm 12.3.4. Si `pnpm` est déjà reconnu à la bonne version, le préfixe
   `npx pnpm@12.3.4` peut être remplacé par `pnpm`.

4. **Build Webpack obligatoire** : la glibc de Hostinger est trop ancienne pour
   les binaires natifs de Next (`GLIBC_2.29 not found`), donc Turbopack ne
   démarre pas. `package.json` lance déjà `next build --webpack` — ne pas le
   remplacer par `next build`.

5. **Variables d'environnement** (hPanel → *Node.js* → *Environment variables*) :

   | Variable | Obligatoire | Valeur |
   | --- | --- | --- |
   | `DATABASE_URL` | oui | chaîne Neon de l'étape 1 (`?sslmode=require`) |
   | `SESSION_SECRET` | oui | `openssl rand -base64 32` |
   | `SILA_SESSION_SECRET` | oui | `openssl rand -base64 32` (sessions flotte et portail) |
   | `INFOS_SECRET` | oui | `openssl rand -base64 32` |
   | `NEXT_PUBLIC_APP_URL` | oui | `https://ton-domaine.com` (sans slash final) |
   | `SAKITOO_MODE` | oui | `test` (aucun SMS, code `000000`) ou `production` |
   | `SAKITOO_TEST_API_KEY` | oui | clé de test Sakitoo |
   | `SAKITOO_LIVE_API_KEY` | si production | clé live Sakitoo |
   | `SAKITOO_BASE_URL` | oui | `https://www.sakitoosms.com` (valeur par défaut du code ; conserver l’URL déjà validée) |
   | `CHAPCHAP_MODE` | oui | `test` ou `production` |
   | `CHAPCHAP_API_KEY` | oui | clé API ChapChap Pay |
   | `CHAPCHAP_HMAC_KEY` | oui | clé HMAC des webhooks ChapChap |
   | `CHAPCHAP_BASE_URL` | oui | URL de l'API ChapChap Pay |
   | `ADMIN_USER` | non | `admin` |
   | `ADMIN_PASSWORD` | **oui en production** | mot de passe du back-office (`/connexion-admin`) et du super-admin du portail. En production, le mot de passe de démonstration semé en base est refusé : sans `ADMIN_PASSWORD`, `/admin` est fermé |
   | `RECETTE_PROTECTION` | non | `1` **uniquement sur un environnement de recette** : ferme tout le site derrière un mot de passe partagé. À retirer sur le site public |
   | `RECETTE_PASSWORD` | si `RECETTE_PROTECTION=1` | mot de passe partagé de la recette (identifiant libre dans la fenêtre du navigateur) |

   Les deux prestataires sont verrouillés en recette par le code serveur. Les clés doivent être des clés de test ; une valeur de mode ne suffit pas à transformer une clé de production.

   `SESSION_SECRET` est exigé en production. Aucune de ces valeurs ne doit être
   écrite dans le dépôt ni exposée au navigateur.

6. **Déployer**, puis relier le domaine (hPanel → *Domaines*). HTTPS automatique.
7. Un `git push` sur `main` redéploie.

---

## 3. Vérifier

- `/` → accueil ; `/onboarding` → écran de connexion.
- `/api/auth/session` → `{"connecte":false}` tant qu'on n'est pas connecté.
- Connexion utilisateur (mode test Sakitoo) : n'importe quel numéro au format
  valide, code **000000**, **aucun mot de passe**. Le bac à sable Sakitoo
  n'envoie pas de SMS et n'applique pas de liste de numéros réservés.
- Connexion admin : `+224 123 45 67 89`, code OTP Sakitoo (**000000** en mode
  test) **puis** `ADMIN_PASSWORD`. Le numéro et le code seuls ne donnent jamais
  accès au back-office.

### Environnement de recette

Pour un déploiement de recette (test sur appareils réels avant la mise en
ligne publique), ajouter `RECETTE_PROTECTION=1` et `RECETTE_PASSWORD` : toutes
les pages et API répondent alors `401` sans le mot de passe partagé. Seul le webhook Chap Chap Pay (`/api/paiements/webhook`) reste
joignable, son authenticité étant vérifiée par signature. Les variables sont
sans effet si `RECETTE_PROTECTION` n'est pas exactement `1` : sur le site public,
retirer cette variable (ou la laisser vide).

---

### Vérification du build web

Le workflow `.github/workflows/web.yml` vérifie les types et compile Next.js avec Webpack, sans secrets de production. Les sources natives sont sauvegardées sur `mobile-backup`.

Les avertissements de chargement SWC liés à `GLIBC_2.29` ne sont pas la cause
de `TS2307` lorsque Next.js poursuit le build avec ses liaisons WASM. Corriger
l'erreur fatale effective du journal, sans changer Node ou pnpm pour ce motif.

---

## 4. Limites Hostinger

- 120 s maximum par requête (aucune route ne s'en approche).
- Pas de WebSocket entrant, pas de worker permanent — l'app n'en utilise pas.
- Pas de PostgreSQL sur l'hébergement : c'est le rôle de Neon.
- `Dockerfile` / `docker-compose.prod.yml` ne servent pas ici.
