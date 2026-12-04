-- Suppression de compte : conservation limitée des données nécessaires.
--
-- 1. Les paiements restent en base (obligation comptable) mais ne sont plus
--    rattachés à une personne : utilisateur_id devient nullable et est mis à
--    NULL à la suppression du compte. Aucune donnée d'identité n'y figure.
-- 2. suppressions_compte garde une trace non réversible de l'opération
--    (empreinte HMAC du téléphone + résumé agrégé), sans donnée personnelle.
--
-- Migration additive et idempotente : aucune donnée existante n'est modifiée.

BEGIN;

ALTER TABLE paiements ALTER COLUMN utilisateur_id DROP NOT NULL;

CREATE TABLE IF NOT EXISTS suppressions_compte (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telephone_hash text NOT NULL,                 -- HMAC-SHA256, jamais le numéro
  origine        text NOT NULL CHECK (origine IN ('application', 'web')),
  resume         jsonb NOT NULL DEFAULT '{}'::jsonb,
  supprime_le    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS suppressions_compte_date
  ON suppressions_compte (supprime_le DESC);

COMMIT;
