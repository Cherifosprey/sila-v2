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

## Secrets

Ne jamais ajouter `.env.local` au depot. Seul `.env.example` (sans valeurs reelles) est versionne.
