-- Sila: schema PostgreSQL de depart.
-- Execution : pnpm db:migrate  (ou: psql "$DATABASE_URL" -f db/migrations/001_schema_initial.sql)
-- Les noms de colonnes suivent les types de lib/admin-data.ts.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE offre AS ENUM ('standard', 'ultime', 'pro', 'data');
CREATE TYPE statut_abonnement AS ENUM ('actif', 'en_attente', 'refuse', 'resilie');
CREATE TYPE statut_connexion AS ENUM ('reussie', 'code_invalide');
CREATE TYPE role_utilisateur AS ENUM ('utilisateur', 'admin');

CREATE TABLE utilisateurs (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom                text NOT NULL,
  telephone          text NOT NULL UNIQUE,            -- format +224 6XX XX XX XX
  commune            text,
  offre              offre NOT NULL DEFAULT 'standard',
  role               role_utilisateur NOT NULL DEFAULT 'utilisateur',
  inscrit_le         timestamptz NOT NULL DEFAULT now(),
  derniere_connexion timestamptz
);

CREATE TABLE vehicules (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id  uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  categorie       text NOT NULL,                      -- Automobile, Moto...
  marque          text NOT NULL,
  modele          text NOT NULL,
  annee           int,
  couleur         text,
  immatriculation text,
  usage           text
);

CREATE TABLE abonnements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  offre          offre NOT NULL,
  statut         statut_abonnement NOT NULL DEFAULT 'en_attente',
  montant_gnf    bigint NOT NULL DEFAULT 0,           -- ultime = 50 000, pro = 1 000 000
  debut          timestamptz NOT NULL DEFAULT now(),
  fin            timestamptz
);

CREATE TABLE connexions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  telephone      text NOT NULL,
  appareil       text,
  statut         statut_connexion NOT NULL,
  date           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE codes_sms (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telephone  text NOT NULL,
  code_hash  text NOT NULL,                           -- ne jamais stocker le code en clair
  expire_le  timestamptz NOT NULL,
  utilise    boolean NOT NULL DEFAULT false
);

CREATE TABLE evenements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  action         text NOT NULL,                       -- Inscription, Abonnement, Itineraire...
  detail         text,
  date           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ON abonnements (utilisateur_id);
CREATE INDEX ON abonnements (statut);
CREATE INDEX ON connexions (date DESC);
CREATE INDEX ON connexions (telephone);
CREATE INDEX ON evenements (date DESC);
CREATE INDEX ON codes_sms (telephone, expire_le);
CREATE INDEX ON utilisateurs (inscrit_le DESC);

-- ---------------------------------------------------------------------------
-- SILA INFOS : fil d'informations communautaires anonymes
-- Aucune identite n'est jamais exposee. auteur_hash est un identifiant interne
-- (HMAC d'un cookie aleatoire), utilise seulement pour lutter contre les abus.
-- Remplacer les fonctions de lib/infos-store.ts par des requetes sur ces tables.
-- ---------------------------------------------------------------------------

CREATE TABLE infos (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  categorie    text NOT NULL CHECK (categorie IN ('circulation','route-bloquee','accident','travaux','evenement','alerte','local')),
  texte        varchar(180) NOT NULL,
  lieu         text NOT NULL,
  auteur_hash  text NOT NULL,                       -- interne, jamais renvoye a l'API publique
  cree_le      timestamptz NOT NULL DEFAULT now(),
  expire_le    timestamptz NOT NULL,                -- fin de validite, prolongee par les confirmations
  masquee      boolean NOT NULL DEFAULT false       -- masquage automatique apres plusieurs signalements
);

CREATE TABLE infos_confirmations (
  info_id      uuid NOT NULL REFERENCES infos(id) ON DELETE CASCADE,
  auteur_hash  text NOT NULL,
  date         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (info_id, auteur_hash)                -- une confirmation par appareil
);

CREATE TABLE infos_signalements (
  info_id      uuid NOT NULL REFERENCES infos(id) ON DELETE CASCADE,
  auteur_hash  text NOT NULL,
  date         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (info_id, auteur_hash)
);

CREATE INDEX ON infos (expire_le DESC) WHERE NOT masquee;
CREATE INDEX ON infos (auteur_hash, cree_le DESC);  -- limite de publications par heure
