# Sila : guide pour le developpeur

Application Next.js (App Router). Aucun compte Vercel n'est necessaire.

## Lancer le projet

```bash
pnpm install        # ou: npm install
cp .env.example .env.local
pnpm dev            # http://localhost:3000
```

Node.js 20 ou plus est requis.

## Brancher PostgreSQL

1. Creer une base PostgreSQL (locale, serveur, ou hebergeur au choix).
2. Renseigner `DATABASE_URL` dans `.env.local`.
3. Creer les tables : `pnpm db:migrate`
4. Utiliser `pg` ou un ORM au choix, uniquement cote serveur (route handlers ou server actions).

## Etat actuel : ce qui est fictif

| Sujet | Aujourd'hui | A faire |
| --- | --- | --- |
| Comptes et session | Stockes dans le navigateur (`sessionStorage`, cle `sila-session`), voir `components/sila/sila-provider.tsx` | Vraie connexion par SMS, session cookie HttpOnly, table `utilisateurs` |
| Code SMS | Aucun envoi reel | Fournisseur SMS, table `codes_sms` (code hache, expiration, limite d'essais) |
| Espace `/admin` | Donnees d'exemple dans `lib/admin-data.ts`, **aucune protection** | Remplacer les corps des 5 fonctions par des requetes SQL, proteger la route |
| Blocage des statistiques (Standard) | Verifie seulement cote application (`components/sila/stats/`) | Verifier l'offre cote serveur avant de renvoyer toute donnee d'analyse |
| SILA INFOS (`/infos`) | Stockage en memoire dans `lib/infos-store.ts` (perdu au redemarrage), regles dans `lib/sila-infos.ts`, API dans `app/api/infos/` | Remplacer les fonctions de `infos-store.ts` par des requetes SQL (tables `infos`, `infos_confirmations`, `infos_signalements` dans `db/migrations/001_schema_initial.sql`), definir `INFOS_SECRET`, brancher une moderation si besoin |
| Abonnements et paiement | Choix de l'offre sans paiement reel | Integrer un paiement (Orange Money, MTN MoMo...) et mettre a jour `abonnements` |

## Brancher l'administrateur

`lib/admin-data.ts` expose cinq fonctions asynchrones. Gardez leurs signatures et leurs types, remplacez uniquement le corps :

- `getAdminStats()` : compteurs, abonnes par offre, inscriptions sur 7 jours.
- `getUtilisateurs()` : table `utilisateurs`.
- `getConnexions()` : table `connexions`.
- `getEvenements()` : table `evenements`.
- `getAbonnements()` : table `abonnements`, avec le statut `actif`, `en_attente` ou `refuse`.

Protection de `/admin` : exiger une session serveur dont `role = 'admin'` (verification dans `app/admin/page.tsx`, ou dans `proxy.ts`), et repondre 403 sinon. Ne jamais se fier a un controle fait seulement dans le navigateur.

## Offres

| Identifiant | Nom | Prix (GNF / mois) |
| --- | --- | --- |
| `standard` | Standard | 0 |
| `ultime` | Ultime | 50 000 |
| `pro` | Flotte Pro | 1 000 000 |
| `data` | Sila Data | sur devis |

Les statistiques et analyses (carburant en GNF, temps et argent economises) sont reservees aux offres payantes. Un compte Standard voit un ecran de blocage.

## Donnees cartographiques

- Les axes routiers sont dans `lib/sila-network.ts` (44 sections, 5 axes) et leurs trace dans `lib/sila-roads.ts`.
- Les stations TotalEnergies sont dans `lib/sila-osm.ts` (source : OpenStreetMap).

## Montee en charge (10 000 a 20 000 connexions simultanees)

- Mettre l'application derriere plusieurs instances Node.js et un reverse proxy.
- Utiliser un pool de connexions PostgreSQL (PgBouncer ou equivalent), avec un nombre de connexions limite.
- Mettre en cache les donnees de trafic partagees par tous les utilisateurs.
- Faire un test de charge (k6 ou Artillery) sur l'environnement final avant le lancement.

## Integrations API

Deux prestataires sont branches. Ils se pilotent depuis **Administration > Integrations API** (`/admin/integrations`) : statut, mode, presence des cles, test de connexion, dernier test, journal et statistiques. Aucune cle n'est affichee ni envoyee au navigateur.

### Sakitoo SMS — codes OTP

- Module : `lib/server/sakitoo.ts`. Le serveur demande un code (`POST /api/otp/send`) et le verifie aupres de Sakitoo (`POST /api/otp/verify`) : le code n'est jamais stocke en clair, seul l'`otp_id` l'est (`codes_sms`).
- Mode **test** (`SAKITOO_TEST_API_KEY`) : aucun SMS, aucun debit, code **000000** pour tout numero au format valide. Aucune liste locale de numeros n'est appliquee : Sakitoo seul accepte ou refuse le numero.
- Mode **production** : verrouille. `definirMode` refuse le passage en production et `cleSakitoo` n'utilise que la cle `sk_test_` ; une cle `sk_live_` est bloquee.
- Aucun repli local : sans cle de test, l'envoi echoue proprement.
- Inscription, connexion et recuperation de compte passent toutes par ce meme parcours OTP, sans mot de passe utilisateur.
- Seul le compte administrateur conserve un mot de passe (`ADMIN_PASSWORD` en production), demande apres l'OTP sur `/connexion-admin`.

### Chap Chap Pay — abonnements

- Module : `lib/server/chapchap.ts` (API E-Commerce, en-tete `CCP-Api-Key`).
- Le montant vient toujours du bareme serveur (`lib/admin-data.ts`), jamais du client.
- L'abonnement n'est active qu'apres confirmation du prestataire : webhook signe (`CCP-HMAC-Signature`, HMAC-SHA256 du corps brut) ou verification serveur du statut de l'operation. Le montant recu est compare au montant attendu, et l'activation est idempotente.
- URL du webhook a declarer dans le tableau de bord E-Commerce : `https://<domaine>/api/paiements/webhook`.
- Les modes test et production utilisent la meme variable `CHAPCHAP_API_KEY` : remplacez sa valeur par la cle de production avant d'activer ce mode.

### Modes et journalisation

Le mode effectif suit `SAKITOO_MODE` / `CHAPCHAP_MODE` tant qu'aucun administrateur ne l'a change ; ensuite il vient de la table `integrations_api`. Le passage en production exige un test reussi avec la cle de production et une confirmation explicite ; chaque changement est journalise dans `integrations_journal` avec son auteur. Une session ouverte dans un mode n'est pas valable dans l'autre.

## Secrets

Ne jamais ajouter `.env.local` au depot. Seul `.env.example` (sans valeurs reelles) est versionne.
