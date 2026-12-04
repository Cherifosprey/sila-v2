# SILA

Application mobile web (PWA) de trafic, d'itinéraires et de services pour Conakry, avec un espace administrateur.
Code source Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.

Ce ZIP ne contient **aucune clé secrète**. Toutes les connexions (PostgreSQL, SMS, paiement) sont à configurer par le développeur avec ses propres comptes.

---

## 1. Prérequis

- Node.js 20 ou plus (`node -v`)
- pnpm (`npm install -g pnpm`), ou npm
- PostgreSQL 14 ou plus, et le client `psql` pour les migrations

## 2. Installation

```bash
pnpm install          # ou : npm install
cp .env.example .env.local
pnpm dev              # http://localhost:3000
```

L'application fonctionne tout de suite en local, sans base de données. Les données affichées restent alors celles de démonstration (voir section 6).

Commandes utiles :

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | serveur de développement |
| `pnpm build` | build de production |
| `pnpm start` | lance le build de production |
| `pnpm typecheck` | vérification TypeScript |
| `pnpm db:migrate` | applique les migrations SQL |

## 3. Variables d'environnement

Toutes sont décrites dans `.env.example`. En local, mettez-les dans `.env.local`. Sur Vercel, ajoutez-les dans *Project Settings > Environment Variables*.

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | oui | URL publique du site |
| `DATABASE_URL` | dès que la base est branchée | connexion PostgreSQL |
| `SESSION_SECRET` | dès que les comptes sont branchés | signature des sessions |
| `INFOS_SECRET` | **oui en production** | hachage des auteurs anonymes de SILA INFOS (l'API renvoie une erreur sans lui) |
| `ADMIN_USER` / `ADMIN_PASSWORD` | **oui en production** | accès à `/admin`. Sans mot de passe, `/admin` renvoie 404 en production |
| `SMS_*` | à brancher | envoi des codes de connexion |
| `PAYMENT_*` | à brancher | paiement des abonnements |

Générer un secret : `openssl rand -base64 32`

## 4. Base de données PostgreSQL

```bash
# DATABASE_URL doit être défini (dans .env.local ou dans le shell)
pnpm db:migrate
```

Le script `scripts/migrate.sh` applique chaque fichier de `db/migrations/` une seule fois, dans l'ordre. Il enregistre ce qui a été fait dans la table `schema_migrations`.

| Migration | Contenu |
| --- | --- |
| `001_schema_initial.sql` | utilisateurs, véhicules, abonnements, connexions, codes SMS, événements, SILA INFOS |
| `002_collecte_gps.sql` | trajets, points GPS, mesures par section d'axe, consentements, vue `trafic_recent` |

Hébergeur au choix : Neon, Supabase, AWS RDS ou serveur propre. Ajoutez `?sslmode=require` à l'URL en production. Accédez à la base **uniquement côté serveur** (route handlers ou server actions), avec `pg` ou l'ORM de votre choix.

## 5. Déploiement sur Vercel

1. Créer un dépôt GitHub et y pousser le contenu de ce dossier.
2. Sur Vercel : *Add New > Project*, importer le dépôt. Le framework Next.js est détecté automatiquement.
3. Ajouter les variables d'environnement de la section 3, au minimum `INFOS_SECRET`, `ADMIN_USER` et `ADMIN_PASSWORD`.
4. Déployer.
5. Lancer `pnpm db:migrate` une fois, depuis un poste qui a accès à la base de production.

## 6. Ce qui fonctionne déjà et ce qu'il reste à brancher

**Fonctionne sans aucune connexion**

- Toutes les pages de l'application : accueil, trafic, axes, itinéraires, prévisions, services, véhicules, abonnements, notifications, profil, paramètres.
- La carte Leaflet avec les axes, les sections et les stations (OpenStreetMap).
- Le calcul d'itinéraires sur le réseau routier local (`lib/sila-route-planner.ts`).
- Le mode hors ligne et l'installation sur l'écran d'accueil (`public/sw.js`, `public/manifest.json`).
- La collecte GPS « Je bouge » : filtrage, rattachement aux axes, découpage en segments. Les données sont stockées sur le téléphone en attendant la synchronisation.
- Les états du trafic « données insuffisantes » et « information ancienne » (`lib/sila-fraicheur.ts`).
- L'export et la suppression des données locales, et l'historique du consentement (Paramètres).
- L'API SILA INFOS (`app/api/infos/`), avec un stockage en mémoire.
- L'espace administrateur `/admin`, protégé par `proxy.ts`.

**À brancher par le développeur**

| Sujet | Où | À faire |
| --- | --- | --- |
| Comptes et connexion SMS | `components/sila/sila-provider.tsx` (session actuelle dans `sessionStorage`) | Envoyer un code SMS, le vérifier côté serveur, poser un cookie de session HttpOnly. Tables `utilisateurs` et `codes_sms` |
| Données admin | `lib/admin-data.ts`, `lib/admin-extra.ts` | Remplacer le corps des fonctions par des requêtes SQL. Garder les signatures et les types : les pages admin n'ont pas à changer |
| Protection admin définitive | `proxy.ts` | Remplacer l'authentification Basic par une vérification de session `role = 'admin'` |
| SILA INFOS persistant | `lib/infos-store.ts` | Remplacer les fonctions par des requêtes sur les tables `infos*` |
| Synchronisation GPS | `lib/sila-collecte.ts` | Créer `POST /api/collecte` qui reçoit les trajets et segments dont `synchronise = false`, les insère, puis les marque comme synchronisés |
| Trafic collectif | `lib/sila-network.ts`, vue `trafic_recent` | Lire la vue au lieu des données de départ |
| Paiement | `app/abonnements/` | Intégrer Orange Money ou MTN MoMo, puis mettre à jour la table `abonnements` via un webhook signé |
| Statistiques réservées | `components/sila/stats/` | Vérifier l'offre de l'utilisateur côté serveur avant de renvoyer les données |

Un guide plus détaillé est dans `docs/DEVELOPPEUR.md`.

## 7. Structure

```
app/                 pages (App Router), dont app/admin/ et app/api/
components/sila/     composants de l'application et de l'admin
components/ui/       composants d'interface (shadcn/ui)
lib/                 logique métier : réseau routier, itinéraires, collecte, données admin
db/migrations/       migrations SQL PostgreSQL
scripts/migrate.sh   application des migrations
public/              icônes, images, manifeste PWA, service worker
proxy.ts             protection de /admin
```

## 8. Sécurité

- Ne jamais versionner `.env.local` : il est déjà exclu par `.gitignore`.
- Les en-têtes de sécurité sont définis dans `next.config.mjs`.
- Toute vérification de droits (admin, offre payante) doit être faite côté serveur.

## 9. Applications mobiles Android et iOS

Le dossier `mobile/` contient la coquille native Capacitor : elle charge cette
application Next.js et ajoute les fonctions natives (GPS, notifications, bouton retour,
zones sûres, clavier, liens externes). Le backend, la base PostgreSQL et les API
restent uniques et communs au web et au mobile.

```bash
cd mobile && npm install
SILA_MOBILE_URL=https://sila.gn npm run sync
```

- Architecture et limites : `docs/MOBILE-ARCHITECTURE.md`
- Commandes, versions, signature : `mobile/README.md`
- Préparation des stores : `store/` (fiches, données, captures, guides)
- Compilation automatisée : `.github/workflows/android.yml` et `ios.yml`
- Livrables déjà compilés : `mobile/dist/SILA-test.apk`, `mobile/dist/SILA-release.aab`
