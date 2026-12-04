-- Intégrations API (Sakitoo SMS, Chap Chap Pay).
-- Conserve le mode choisi par le super administrateur, le journal des tests,
-- des erreurs et des changements de mode. Aucune clé n'est stockée en base :
-- elles restent dans les variables d'environnement du serveur.

BEGIN;

-- Les codes SMS peuvent désormais être gérés par Sakitoo : on ne garde que
-- l'identifiant d'opération (otp_id), jamais le code.
ALTER TABLE codes_sms ADD COLUMN IF NOT EXISTS otp_id text;
ALTER TABLE codes_sms ADD COLUMN IF NOT EXISTS cree_le timestamptz NOT NULL DEFAULT now();
ALTER TABLE codes_sms ADD COLUMN IF NOT EXISTS fournisseur text;
ALTER TABLE codes_sms ADD COLUMN IF NOT EXISTS mode text;
ALTER TABLE codes_sms ALTER COLUMN code_hash DROP NOT NULL;

CREATE TABLE IF NOT EXISTS integrations_api (
  prestataire text PRIMARY KEY CHECK (prestataire IN ('sakitoo', 'chapchap')),
  mode        text NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'production')),
  maj_le      timestamptz NOT NULL DEFAULT now(),
  -- NULL tant que personne n'a choisi explicitement : la variable
  -- d'environnement (SAKITOO_MODE / CHAPCHAP_MODE) reste alors prioritaire.
  maj_par     text
);

CREATE TABLE IF NOT EXISTS integrations_journal (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prestataire text NOT NULL,
  type        text NOT NULL,                       -- test | erreur | mode | webhook | envoi | verification
  niveau      text NOT NULL DEFAULT 'info' CHECK (niveau IN ('info', 'succes', 'erreur')),
  message     text NOT NULL,
  detail      jsonb NOT NULL DEFAULT '{}'::jsonb,
  cree_le     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS integrations_journal_prestataire
  ON integrations_journal (prestataire, cree_le DESC);

INSERT INTO integrations_api (prestataire, mode)
VALUES ('sakitoo', 'test'), ('chapchap', 'test')
ON CONFLICT (prestataire) DO NOTHING;

COMMIT;
